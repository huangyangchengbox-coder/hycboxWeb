/**
 * 把 media-source/animal-refs 与 media-source/insects 同步到独立静态目录 /opt/hycbox-media。
 *
 * - 图片与索引都放在 media 下，前端运行时读取，新增/替换图片无需重新 build + deploy。
 * - 用 MD5 增量同步，只传变化文件。
 * - 昆虫索引的 sizeKB 会按压缩后的真实文件大小重算。
 * - 默认不删除远端多余文件；需要清理加 --prune。
 *
 * 用法：node deploy/sync-media.cjs
 */
const { Client } = require('ssh2')
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const { HOST, PORT, USER, PASSWORD } = require('./ssh-env.cjs')

const WEB_ROOT = path.join(__dirname, '..')
const ANIMAL_LOCAL = path.join(WEB_ROOT, 'media-source', 'animal-refs')
const INSECT_LOCAL = path.join(WEB_ROOT, 'media-source', 'insects')
const MEDIA_REMOTE = '/opt/hycbox-media'
const CONC = Math.max(1, Number(process.env.HYC_MEDIA_CONC || 12))
const PRUNE = process.argv.includes('--prune')

function exec(conn, cmd, quiet = false) {
  return new Promise((resolve, reject) => {
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err)
      let out = ''
      stream.on('close', (code) => {
        if (code === 0) resolve(out)
        else reject(new Error(out.slice(-800) || `exit ${code}`))
      }).on('data', (d) => {
        out += d
        if (!quiet) process.stdout.write(d)
      }).stderr.on('data', (d) => {
        if (!quiet) process.stderr.write(d)
      })
    })
  })
}

function shQuote(s) {
  return `'${String(s).replace(/'/g, `'\\''`)}'`
}

function md5(file) {
  return crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex')
}

function md5Buffer(buf) {
  return crypto.createHash('md5').update(buf).digest('hex')
}

function uploadBuffer(sftp, buf, remotePath) {
  return new Promise((resolve, reject) => {
    const ws = sftp.createWriteStream(remotePath)
    ws.on('error', reject)
    ws.on('close', resolve)
    ws.end(buf)
  })
}

function uploadFile(sftp, localPath, remotePath) {
  return new Promise((resolve, reject) => {
    const rs = fs.createReadStream(localPath)
    const ws = sftp.createWriteStream(remotePath)
    let settled = false
    const fail = (e) => {
      if (settled) return
      settled = true
      rs.destroy()
      ws.destroy()
      reject(e)
    }
    rs.on('error', fail)
    ws.on('error', fail)
    ws.on('close', () => {
      if (!settled) { settled = true; resolve() }
    })
    rs.pipe(ws)
  })
}

async function pool(items, size, fn) {
  let cursor = 0
  let done = 0
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (true) {
      const i = cursor++
      if (i >= items.length) return
      await fn(items[i], i)
      done++
      if (done % 50 === 0 || done === items.length) console.log(`  ${done}/${items.length}`)
    }
  }))
}

// 从 animalRefs.js 里取出 TABLE 字面量，避免为了生成索引而引入 Vue 运行时
function readAnimalTable() {
  const src = fs.readFileSync(path.join(WEB_ROOT, 'src', 'wildlife', 'animalRefs.js'), 'utf8')
  const m = src.match(/(?:const TABLE|const FALLBACK_TABLE) = (\{[\s\S]*?\n\})/)
  if (!m) throw new Error('无法从 animalRefs.js 解析 TABLE')
  return new Function(`return ${m[1]}`)()
}

function buildAnimalIndex() {
  const table = readAnimalTable()
  const index = {}
  for (const [id, row] of Object.entries(table)) {
    const ext = row.ext || 'webp'
    const p = path.join(ANIMAL_LOCAL, `${row.file}.${ext}`)
    index[id] = {
      file: row.file,
      ext,
      kind: row.kind || 'photo',
      credit: row.credit,
      // 内容版本：同名替换后 URL 变化，绕过 30 天强缓存
      v: fs.existsSync(p) ? md5(p).slice(0, 8) : ''
    }
  }
  return Buffer.from(JSON.stringify(index, null, 2) + '\n')
}

function buildInsectIndexes() {
  const out = []
  for (const group of fs.readdirSync(INSECT_LOCAL, { withFileTypes: true })) {
    if (!group.isDirectory()) continue
    const indexPath = path.join(INSECT_LOCAL, group.name, 'index.json')
    if (!fs.existsSync(indexPath)) continue
    const list = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
    for (const item of list) {
      const name = path.basename((item.src || '').split('?')[0])
      const p = path.join(INSECT_LOCAL, group.name, name)
      if (name && fs.existsSync(p)) {
        item.sizeKB = Number((fs.statSync(p).size / 1024).toFixed(1))
        const sep = item.src.includes('?') ? '&' : '?'
        item.src = `${item.src}${sep}v=${md5(p).slice(0, 8)}`
      }
    }
    out.push({
      rel: `insects/${group.name}/index.json`,
      buf: Buffer.from(JSON.stringify(list, null, 2) + '\n')
    })
  }
  return out
}

function collect() {
  const jobs = []
  const dirs = new Set(['animal-refs', 'insects'])

  jobs.push({ rel: 'animal-refs/index.json', buf: buildAnimalIndex() })
  for (const name of fs.readdirSync(ANIMAL_LOCAL)) {
    const p = path.join(ANIMAL_LOCAL, name)
    if (fs.statSync(p).isFile()) jobs.push({ rel: `animal-refs/${name}`, file: p })
  }

  for (const group of fs.readdirSync(INSECT_LOCAL, { withFileTypes: true })) {
    if (!group.isDirectory()) continue
    dirs.add(`insects/${group.name}`)
    const dir = path.join(INSECT_LOCAL, group.name)
    for (const name of fs.readdirSync(dir)) {
      if (name === 'index.json') continue // 索引用下面重算版本后的生成版
      const p = path.join(dir, name)
      if (!fs.statSync(p).isFile()) continue
      jobs.push({ rel: `insects/${group.name}/${name}`, file: p })
    }
  }
  for (const item of buildInsectIndexes()) jobs.push(item)

  return { jobs, dirs: [...dirs] }
}

async function remoteManifest(conn) {
  const out = await exec(conn, `cd ${shQuote(MEDIA_REMOTE)} && find animal-refs insects -type f -print0 2>/dev/null | xargs -0 -r md5sum 2>/dev/null || true`, true)
  const map = new Map()
  for (const line of out.split('\n')) {
    if (!line.trim()) continue
    const escaped = line.startsWith('\\')
    const body = escaped ? line.slice(1) : line
    const m = body.match(/^([0-9a-f]{32})\s{2}(.*)$/)
    if (!m) continue
    let rel = m[2]
    if (escaped) rel = rel.replace(/\\n/g, '\n').replace(/\\\\/g, '\\')
    if (rel.startsWith('./')) rel = rel.slice(2)
    map.set(rel, m[1])
  }
  return map
}

async function prune(conn, keep) {
  const out = await exec(conn, `cd ${shQuote(MEDIA_REMOTE)} && find animal-refs insects -type f -printf '%P\\n' 2>/dev/null || true`, true)
  const stale = out.split('\n').map((s) => s.trim()).filter((s) => s && !keep.has(s))
  if (!stale.length) { console.log('media 无多余文件'); return }
  console.log(`清理 media 多余文件 ${stale.length} 个…`)
  for (let i = 0; i < stale.length; i += 100) {
    const targets = stale.slice(i, i + 100).map((f) => shQuote(`${MEDIA_REMOTE}/${f}`)).join(' ')
    await exec(conn, `rm -f -- ${targets}`)
  }
}

async function main() {
  const { jobs, dirs } = collect()
  const conn = new Client()
  await new Promise((resolve, reject) => {
    conn.on('keyboard-interactive', (n, i, l, p, f) => f(p.map(() => PASSWORD)))
    conn.on('ready', resolve).on('error', reject)
    conn.connect({ host: HOST, port: PORT, username: USER, password: PASSWORD, tryKeyboard: true, readyTimeout: 30000 })
  })

  try {
    console.log('SSH 连接成功\n')
    await exec(conn, `mkdir -p ${dirs.map((d) => shQuote(`${MEDIA_REMOTE}/${d}`)).join(' ')}`)
    const remote = await remoteManifest(conn)
    const changed = jobs.filter((j) => {
      const hash = j.buf ? md5Buffer(j.buf) : md5(j.file)
      return remote.get(j.rel) !== hash
    })
    const bytes = jobs.reduce((a, b) => a + (b.buf ? b.buf.length : fs.statSync(b.file).size), 0)
    const changedBytes = changed.reduce((a, b) => a + (b.buf ? b.buf.length : fs.statSync(b.file).size), 0)
    console.log(`media 待同步 ${jobs.length} 个文件（${(bytes / 1048576).toFixed(1)}MB）`)
    console.log(`需上传 ${changed.length} 个（${(changedBytes / 1048576).toFixed(1)}MB），跳过 ${jobs.length - changed.length} 个，并发 ${CONC}`)
    if (process.env.HYC_MEDIA_DEBUG) changed.forEach((j) => console.log(`  change ${j.rel}`))

    if (changed.length) {
      await new Promise((resolve, reject) => {
        conn.sftp((err, sftp) => {
          if (err) return reject(err)
          pool(changed, CONC, (j) => (
            j.buf
              ? uploadBuffer(sftp, j.buf, `${MEDIA_REMOTE}/${j.rel}`)
              : uploadFile(sftp, j.file, `${MEDIA_REMOTE}/${j.rel}`)
          )).then(resolve).catch(reject)
        })
      })
    }

    if (PRUNE) await prune(conn, new Set(jobs.map((j) => j.rel)))
    else console.log('保留 media 多余文件（需要清理可加 --prune）')

    console.log(`\nmedia 同步完成: https://hychyr.top/media/`)
  } finally {
    conn.end()
  }
}

main().catch((e) => {
  console.error('media 同步失败:', e.message)
  process.exit(1)
})
