/**
 * 构建并上传 hycBoxWeb 静态资源（增量同步 + 并发上传）
 * 正式站只有一份：/opt/hycbox-web/ → https://hychyr.top/web/
 * --v2、--trial 也发布到同一目录，避免再拆出第二套页面。
 *
 * 用法：
 *   npm run build && set HYC_SSH_PASSWORD=xxx && npm run deploy
 *
 * 可选参数：
 *   --prune            上传成功后删除远端多余文件（默认保留，避免误删）
 *   HYC_DEPLOY_CONC=n  并发上传数，默认 12
 */
const { Client } = require('ssh2')
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const { HOST, PORT, USER, PASSWORD, PUBLIC_HOST } = require('./ssh-env.cjs')

const LOCAL_DIST = path.join(__dirname, '..', 'dist')
const REMOTE_DIR = '/opt/hycbox-web'
const PUBLIC_URL = `https://${PUBLIC_HOST}/web/`
const NGINX_CONF_LOCAL = path.join(__dirname, '..', '..', 'hycBoxServer', 'deploy', 'nginx-hychyr.top.conf')
const CONC = Math.max(1, Number(process.env.HYC_DEPLOY_CONC || 12))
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

function md5(file) {
  return crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex')
}

function shQuote(s) {
  return `'${String(s).replace(/'/g, `'\\''`)}'`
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
      if (!settled) {
        settled = true
        resolve()
      }
    })
    rs.pipe(ws)
  })
}

function uploadContent(conn, content, remotePath) {
  return new Promise((resolve, reject) => {
    conn.sftp((err, sftp) => {
      if (err) return reject(err)
      const ws = sftp.createWriteStream(remotePath)
      ws.on('close', resolve)
      ws.on('error', reject)
      ws.end(content)
    })
  })
}

function collectLocal() {
  const files = []
  const dirs = []
  const walk = (dir, rel) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const localPath = path.join(dir, entry.name)
      const relPath = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        dirs.push(relPath)
        walk(localPath, relPath)
      } else if (entry.isFile()) {
        const st = fs.statSync(localPath)
        files.push({
          local: localPath,
          rel: relPath,
          remote: `${REMOTE_DIR}/${relPath}`,
          size: st.size,
          hash: md5(localPath)
        })
      }
    }
  }
  walk(LOCAL_DIST, '')
  return { files, dirs }
}

async function remoteManifest(conn) {
  // 用内容哈希比对，不受上传后 mtime 变成“上传时间”的影响
  const out = await exec(conn, `cd ${shQuote(REMOTE_DIR)} && find . -type f -print0 | xargs -0 -r md5sum 2>/dev/null || true`, true)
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

async function pool(items, size, fn) {
  let cursor = 0
  let done = 0
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (true) {
      const i = cursor++
      if (i >= items.length) return
      await fn(items[i], i)
      done++
      if (done % 50 === 0 || done === items.length) {
        console.log(`  ${done}/${items.length}`)
      }
    }
  }))
}

async function pruneRemote(conn, keep) {
  const out = await exec(conn, `find ${shQuote(REMOTE_DIR)} -type f -printf '%P\\n' 2>/dev/null || true`, true)
  const stale = out.split('\n').map((s) => s.trim()).filter((s) => s && !keep.has(s))
  if (!stale.length) {
    console.log('远端无多余文件')
    return
  }
  console.log(`清理远端多余文件 ${stale.length} 个…`)
  for (let i = 0; i < stale.length; i += 100) {
    const batch = stale.slice(i, i + 100)
    const targets = batch.map((f) => shQuote(`${REMOTE_DIR}/${f}`)).join(' ')
    await exec(conn, `rm -f -- ${targets}`)
  }
}

async function syncNginx(conn) {
  if (!fs.existsSync(NGINX_CONF_LOCAL)) {
    console.log('未找到 nginx 配置文件，跳过同步')
    return
  }
  console.log('同步 nginx 配置（含 trial.hychyr.top）…')
  const content = fs.readFileSync(NGINX_CONF_LOCAL, 'utf8')
  await uploadContent(conn, content, '/etc/nginx/conf.d/hychyr.top.conf')
  await exec(conn, 'nginx -t && systemctl reload nginx')
}

async function main() {
  if (!fs.existsSync(LOCAL_DIST)) {
    throw new Error(`找不到 ${LOCAL_DIST}，请先 npm run build`)
  }

  const conn = new Client()
  await new Promise((resolve, reject) => {
    conn.on('keyboard-interactive', (n, i, l, p, f) => f(p.map(() => PASSWORD)))
    conn.on('ready', resolve).on('error', reject)
    conn.connect({ host: HOST, port: PORT, username: USER, password: PASSWORD, tryKeyboard: true, readyTimeout: 30000 })
  })

  try {
    console.log('SSH 连接成功（正式）\n')
    await exec(conn, `mkdir -p ${shQuote(REMOTE_DIR)}`)

    const { files, dirs } = collectLocal()
    console.log(`本地 dist：${files.length} 个文件`)
    if (dirs.length) {
      await exec(conn, `mkdir -p ${dirs.map((d) => shQuote(`${REMOTE_DIR}/${d}`)).join(' ')}`)
    }

    const remote = await remoteManifest(conn)
    const changed = files.filter((f) => remote.get(f.rel) !== f.hash)
    const localBytes = files.reduce((a, b) => a + b.size, 0)
    const changedBytes = changed.reduce((a, b) => a + b.size, 0)
    console.log(`远端 ${remote.size} 个文件；需上传 ${changed.length} 个（${(changedBytes / 1048576).toFixed(1)}MB / 共 ${(localBytes / 1048576).toFixed(1)}MB）`)
    console.log(`跳过未变化 ${files.length - changed.length} 个，并发 ${CONC}`)

    if (changed.length) {
      await new Promise((resolve, reject) => {
        conn.sftp(async (err, sftp) => {
          if (err) return reject(err)
          try {
            await pool(changed, CONC, (f) => uploadFile(sftp, f.local, f.remote))
            resolve()
          } catch (e) {
            reject(e)
          }
        })
      })
    }

    if (PRUNE) {
      await pruneRemote(conn, new Set(files.map((f) => f.rel)))
    } else {
      console.log('保留远端多余文件（需要清理可加 --prune）')
    }

    await syncNginx(conn)

    const hostHeader = PUBLIC_HOST
    await exec(conn, `curl -s -o /dev/null -w "web:%{http_code}\\n" -H "Host: ${hostHeader}" http://127.0.0.1/web/ || true`)
    await exec(conn, `curl -s -o /dev/null -w "api:%{http_code}\\n" -H "Host: ${hostHeader}" http://127.0.0.1/api/health || true`)

    console.log(`\n部署完成: ${PUBLIC_URL}`)
  } finally {
    conn.end()
  }
}

main().catch((e) => {
  console.error('部署失败:', e.message)
  process.exit(1)
})
