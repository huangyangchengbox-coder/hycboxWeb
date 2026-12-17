import { readFileSync, writeFileSync } from 'node:fs'

const SRC = '_src.html'
const OUT = 'index.html'
let h = readFileSync(SRC, 'utf8')

// 1) 删除外部统计 / 广告脚本
h = h.replace(/<script async src="https:\/\/www\.googletagmanager\.com[^>]*><\/script>\s*/g, '')
h = h.replace(/<script async type="text\/javascript" src="\/\/cdn\.carbonads\.com[^>]*><\/script>\s*/g, '')

// 2) 抽取 window.paths 对象，去掉 gtag 初始化（脚本依赖 window.paths fetch demo/sponsors）
const m = h.match(/<script>\s*(window\.paths\s*=\s*\{[\s\S]*?\};)/)
if (!m) { console.error('window.paths block not found'); process.exit(2) }
h = h.replace(/<script>\s*window\.paths[\s\S]*?<\/script>/, `<script>\n${m[1]}\n</script>`)

// 3) 保留 header/footer 的 DOM（官网脚本依赖 #site-header / #site-menu / #toggle-site-menu / #site-footer），
//    但注入样式彻底隐藏，菜单改由外层 WorldMenu 提供
const hideCSS = `<style id="hycbox-hide-site-chrome">
  #site-header, #site-footer, #toggle-site-menu { display: none !important; }
</style>`
h = h.replace('</head>', `${hideCSS}\n</head>`)

// 4) 根绝对路径 -> 相对路径
h = h.replace(/href="\/assets\//g, 'href="assets/')
h = h.replace(/src="\/assets\//g, 'src="assets/')
h = h.replace(/src="\/media\//g, 'src="media/')
h = h.replace(/href="\/media\//g, 'href="media/')

// 5) window.paths 根路径 -> 相对路径
h = h.replace("demos: '/documentation-demos'", "demos: 'documentation-demos'")
h = h.replace("'/assets/json/easings.json'", "'assets/json/easings.json'")
h = h.replace(/'\/sponsors\//g, "'sponsors/")

// 6) og/twitter 图片 -> 本地相对
h = h.replace(/content="https:\/\/animejs\.com\/media\//g, 'content="media/')

// 7) 文档内链改为 #（未搬文档，避免 404；脚本不依赖这些 href）
h = h.replace(/href="\/documentation\/[^"]*"/g, 'href="#"')
h = h.replace(/href="documentation\/[^"]*"/g, 'href="#"')

writeFileSync(OUT, h)

const checks = {
  '隐藏官网菜单样式已注入': h.includes('hycbox-hide-site-chrome'),
  'header DOM 保留(JS 依赖)': h.includes('id="site-header"'),
  'toggle 按钮保留(JS 依赖)': h.includes('id="toggle-site-menu"'),
  'footer DOM 保留(JS 依赖)': h.includes('id="site-footer"'),
  'GA 已移除': !h.includes('googletagmanager'),
  'CarbonAds 已移除': !h.includes('carbonads'),
  'window.paths 保留': h.includes('window.paths'),
  'home.js 保留': h.includes('assets/js/home.js'),
  '无 /assets 绝对路径': !/\/assets\//.test(h),
  '无 /media 绝对路径': !/\/media\//.test(h),
  '无 documentation 内链': !/href="\/?documentation\//.test(h)
}
for (const [k, v] of Object.entries(checks)) console.log((v ? 'OK  ' : 'FAIL') + '  ' + k)
if (Object.values(checks).some(v => !v)) process.exit(1)
console.log('written', OUT, h.length, 'chars')
