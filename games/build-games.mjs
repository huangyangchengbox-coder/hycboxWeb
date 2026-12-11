/**
 * 游戏厅的小游戏构建脚本。
 *
 * 处理本仓库内的游戏源码：games/<id>/src + 页面模板，用 esbuild 打包，
 * 输出到 public/minigames/<id>/，随 Vite 一起发布。
 *
 * 两种产出形态：
 *   - 默认：JS/CSS 内联进单个 HTML（体积小、无额外请求）。
 *   - 声明 externalJs / staticDir：JS 单独产出，静态资源（FBX、HDR、贴图）
 *     从 games/<id>/static/ 平铺到输出目录，运行时按相对路径取。
 *
 * 注意：输出目录不能叫 public/games，否则和前端路由 /games 撞车，nginx 会返回 403。
 *
 * 用法：node games/build-games.mjs [--dev]
 */
import * as esbuild from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const outRoot = path.join(root, 'public', 'minigames')
const dev = process.argv.includes('--dev')

// Windows 下 trash/safe-delete 偶尔会拒绝删除目录；构建产物会被覆盖，
// 清理失败不应阻断整个前端构建。
function clearDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true })
  } catch (error) {
    console.warn(`[build-games] 跳过清理 ${path.relative(root, dir)}：${error.message}`)
  }
}

const GAMES = [
  {
    id: 'pelican-bike',
    entry: path.join(here, 'pelican-bike', 'src', 'main.js'),
    template: path.join(here, 'pelican-bike', 'index.template.html'),
    // 模板里 <script>/*APP_JS*/</script> 的位置
    inject(html, js) {
      return html.replace('<!--OG_IMAGE-->', '').replace('/*APP_JS*/', () => js)
    }
  },
  {
    id: 'cf-transport-ship',
    entry: path.join(here, 'cf-transport-ship', 'src', 'main.js'),
    template: path.join(here, 'cf-transport-ship', 'src', 'index.html'),
    inject(html, js) {
      const css = fs.readFileSync(path.join(here, 'cf-transport-ship', 'src', 'style.css'), 'utf8')
      return html.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js)
    }
  },
  {
    id: 'qq-speed',
    entry: path.join(here, 'qq-speed', 'src', 'main.js'),
    template: path.join(here, 'qq-speed', 'src', 'index.html'),
    inject(html, js) {
      return html.replace('<!--APP_SCRIPT-->', () => `<script>${js}</script>`)
    }
  },
  {
    // 元素沙盒：带 15MB 的 FBX / HDR / 贴图，不适合内联成单文件。
    // JS 单独产出 app.js（模板里已写死 <script src="./app.js">），
    // static/ 下的资源平铺到输出目录，运行时用 ./models、./hdri 等相对路径取。
    id: 'elemental-casting',
    entry: path.join(here, 'elemental-casting', 'src', 'main.js'),
    template: path.join(here, 'elemental-casting', 'index.template.html'),
    staticDir: path.join(here, 'elemental-casting', 'static'),
    externalJs: 'app.js',
    inject(html) {
      const css = fs.readFileSync(path.join(here, 'elemental-casting', 'src', 'ui', 'styles.css'), 'utf8')
      return html.replace('/*__CSS__*/', () => css)
    }
  }
]

async function buildGame(game) {
  const result = await esbuild.build({
    entryPoints: [game.entry],
    bundle: true,
    format: 'iife',
    minify: !dev,
    write: false,
    target: ['es2020'],
    legalComments: 'none',
    logLevel: 'warning',
    // three / lil-gui 从 hycBoxWeb 的 node_modules 解析
    absWorkingDir: root
  })

  const js = result.outputFiles[0].text
  const template = fs.readFileSync(game.template, 'utf8')
  // 内联进 <script> 时必须转义闭合标签；独立文件用原文
  const html = game.inject(template, js.replace(/<\/script/gi, '<\\/script'))

  const outDir = path.join(outRoot, game.id)
  clearDir(outDir)
  fs.mkdirSync(outDir, { recursive: true })

  if (game.externalJs) {
    // 独立 JS 文件不受内联 <script> 的 </script> 转义限制
    fs.writeFileSync(path.join(outDir, game.externalJs), js)
  }
  if (game.staticDir) {
    fs.cpSync(game.staticDir, outDir, { recursive: true })
  }
  fs.writeFileSync(path.join(outDir, 'index.html'), html)
  console.log(`${game.id.padEnd(18)} dist ${(html.length / 1024).toFixed(0)} KB html + ${(js.length / 1024).toFixed(0)} KB js`)
}

// 清掉旧产物，避免换过 id 的目录残留；清理失败时继续覆盖生成
clearDir(outRoot)

for (const game of GAMES) {
  await buildGame(game)
}
