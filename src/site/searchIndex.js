/**
 * 全站搜索索引。
 *
 * 设计目标：
 * - 数据来自各个 catalog / 诗文 / 书目 / 导航配置，避免维护第二份清单。
 * - 首次唤起搜索时才动态 import，不拖慢首屏。
 * - 每个条目带 category 与 path（含深链 query），命中后直接跳到对应内容。
 */

let cached = null

const CATEGORY_LABEL = {
  module: '模块',
  page: '页面',
  poem: '诗词',
  book: '图书',
  knowledge: '知识点'
}

function item(id, title, category, path, subtitle = '', desc = '', keywords = []) {
  return {
    id: `${category}:${id}`,
    title,
    subtitle,
    desc,
    category,
    categoryLabel: CATEGORY_LABEL[category] || category,
    path,
    keywords: [title, subtitle, desc, ...keywords].filter(Boolean).join(' ').toLowerCase()
  }
}

/** 把各 catalog 的 MODES 转成知识点条目。 */
function modesToItems(modes, path, prefix, makePath = (m) => `${path}?mode=${m.id}`) {
  return modes.map((m) => item(`${prefix}-${m.id}`, m.name, 'knowledge', makePath(m), m.en || '', m.hint || ''))
}

async function build() {
  // 只在搜索首次打开时加载这些纯数据模块
  const [
    mods,
    tennis,
    cosmos,
    chem,
    mathviz,
    micro,
    skywatch,
    skateboard,
    sports,
    games,
    city,
    life,
    poetry,
    manifest,
    lab
  ] = await Promise.all([
    import('./modules.js'),
    import('../tennis/catalog.js'),
    import('../cosmos/catalog.js'),
    import('../chem/catalog.js'),
    import('../mathviz/catalog.js'),
    import('../micro/catalog.js'),
    import('../skywatch/catalog.js'),
    import('../skateboard/catalog.js'),
    import('../sports/catalog.js'),
    import('../games/catalog.js'),
    import('../city/catalog.js'),
    import('../life/catalog.js'),
    import('../books/poetry.js'),
    import('../books/manifest.js'),
    import('../lab/catalog.js')
  ])

  const [chemGuide, mathGuide, wildlifeFeatures, journey] = await Promise.all([
    import('../chem/guide.js'),
    import('../mathviz/guide.js'),
    import('../wildlife/features.js'),
    import('../journey/catalog.js')
  ])

  const out = []

  // 导航模块 + 页面（深链子项）
  for (const mod of mods.SITE_MODULES) {
    out.push(item(mod.id, mod.name, 'module', mod.route, mod.en, mod.hint, [mod.icon]))
    for (const child of mod.children) {
      out.push(item(`page-${child.route}`, child.name, 'page', child.route, '', child.desc || ''))
    }
  }

  // 交互实验室：5 大实验室 + 各实验
  for (const l of lab.LABS || []) {
    out.push(item(`lab-${l.id}`, l.name, 'knowledge', `/lab?lab=${l.id}`, l.en || '', l.desc || '', [l.icon]))
    for (const e of l.experiments || []) {
      out.push(item(`lab-exp-${e.id}`, e.name, 'knowledge', `/lab?lab=${l.id}&exp=${e.id}`, '', e.desc || '', [e.formula]))
    }
  }

  // 后台页面（需登录，但索引仍可见；点击后路由守卫会引导登录）
  for (const p of [
    { id: 'cockpit', name: '小区数据仓', path: '/cockpit', desc: '小区多维数据驾驶舱' },
    { id: 'nation-cockpit', name: '物流中国仓', path: '/nation-cockpit', desc: '全国物流数据驾驶舱' },
    { id: 'cameras', name: '摄像头监控', path: '/cameras', desc: '萤石摄像头实时预览' },
    { id: 'publish', name: '发布管理', path: '/publish', desc: '应用发布与上架' },
    { id: 'hub-entries', name: '首页入口', path: '/hub-entries', desc: '首页入口配置' },
    { id: 'ai-image', name: 'Agnes AI 图片', path: '/ai-image', desc: 'AI 图片生成' },
    { id: 'ai-video', name: 'Agnes AI 视频', path: '/ai-video', desc: 'AI 视频生成' },
    { id: 'ai-cloudflare', name: 'Cloudflare Workers AI', path: '/ai-cloudflare', desc: '云端大模型对话' },
    { id: 'ai-nvidia-nim', name: 'NVIDIA NIM AI', path: '/ai-nvidia-nim', desc: 'NVIDIA NIM 大模型对话' }
  ]) {
    out.push(item(`admin-${p.id}`, p.name, 'page', p.path, '', p.desc))
  }

  // 网球 17 个模式
  out.push(...modesToItems(tennis.MODES, '/tennis', 'tennis'))

  // 宇宙 7 个模式 + 34 个天体
  out.push(...modesToItems(cosmos.MODES, '/cosmos', 'cosmos'))
  for (const o of cosmos.COSMIC_OBJECTS || []) {
    out.push(item(`cosmos-obj-${o.id}`, o.name, 'knowledge', `/cosmos?mode=${o.mode}&obj=${o.id}`, o.nameEn || o.kind || '', o.summary || '', [o.kind]))
  }

  // 化学 7 个模式 + 速查手册
  out.push(...modesToItems(chem.MODES, '/chem', 'chem'))
  for (const g of chemGuide.CHEM_GUIDE || []) {
    out.push(item(`chem-guide-${g.id}`, g.title, 'knowledge', '/chem?mode=guide', g.topic || '', g.one || '', [g.formula]))
  }

  // 数学可视化 7 个模式 + 速查手册
  out.push(...modesToItems(mathviz.MODES, '/math', 'math'))
  for (const g of mathGuide.MATH_GUIDE || []) {
    out.push(item(`math-guide-${g.id}`, g.title, 'knowledge', '/math?mode=guide', g.topic || '', g.one || '', [g.formula]))
  }

  // 微观 10 个模式
  out.push(...modesToItems(micro.MODES, '/micro', 'micro'))

  // 天象 6 个模式
  out.push(...modesToItems(skywatch.MODES, '/sky', 'sky'))

  // 滑板 6 个模式 + 6 个预设
  out.push(...modesToItems(skateboard.MODES, '/skateboard', 'skate'))
  for (const p of skateboard.PRESETS || []) {
    out.push(item(`skate-preset-${p.id}`, p.name, 'knowledge', '/skateboard', '', p.desc || ''))
  }

  // 运动科学 9 个项目
  for (const s of sports.SPORTS || []) {
    out.push(item(`sport-${s.id}`, s.name, 'knowledge', `/sports?game=${s.id}`, s.en || '', s.tag || '', [s.venue]))
  }

  // 游戏大厅 8 个游戏
  for (const g of games.GAMES || []) {
    out.push(item(`game-${g.id}`, g.name, 'knowledge', g.route || `/games?play=${g.id}`, g.en || '', g.tag || ''))
  }

  // 城市 6 张网
  for (const n of city.NETS || []) {
    out.push(item(`city-net-${n.id}`, n.name, 'knowledge', '/city', n.en || '', n.tag || '', [n.icon]))
  }

  // 生命演化：里程碑 / 机制 / 大灭绝
  for (const m of life.MILESTONES || []) {
    out.push(item(`life-ms-${m.id}`, m.title, 'knowledge', '/life?view=timeline', m.en || '', m.text || '', [m.label]))
  }
  for (const m of life.MECHANISMS || []) {
    out.push(item(`life-mech-${m.id}`, m.title, 'knowledge', '/life?view=mechanism', m.en || '', m.text || ''))
  }
  for (const m of life.EXTINCTIONS || []) {
    out.push(item(`life-ext-${m.id}`, m.name, 'knowledge', '/life?view=extinction', '', m.note || m.cause || ''))
  }
  for (const m of life.HEREDITY || []) {
    out.push(item(`life-heredity-${m.id}`, m.title, 'knowledge', '/life?view=heredity', m.en || '', m.text || ''))
  }
  for (const m of life.ECOLOGY || []) {
    out.push(item(`life-ecology-${m.id}`, m.title, 'knowledge', '/life?view=ecology', m.en || '', m.text || ''))
  }
  // 动物分类速查
  for (const t of wildlifeFeatures.TAXONOMY_RANKS || []) {
    out.push(item(`taxo-rank-${t.id}`, `${t.rank}（${t.en}）`, 'knowledge', '/wildlife?section=taxonomy', t.example || '', t.note || ''))
  }
  for (const t of wildlifeFeatures.TAXONOMY_CLASSES || []) {
    out.push(item(`taxo-class-${t.id}`, t.name, 'knowledge', '/wildlife?section=taxonomy', t.key || '', t.feat || ''))
  }

  // 知识穿越：大陆 → 生态 → 动物 → 身体结构（结构直达对应知识模块）
  for (const c of journey.CONTINENTS || []) {
    out.push(item(`journey-cont-${c.id}`, c.name, 'knowledge', `/journey?cont=${c.id}`, c.en || '', c.blurb || ''))
    for (const eco of c.ecosystems || []) {
      out.push(item(`journey-eco-${c.id}-${eco.id}`, `${eco.name}`, 'knowledge', `/journey?cont=${c.id}&eco=${eco.id}`, `${c.name} · ${eco.en || ''}`, eco.blurb || ''))
      for (const a of eco.animals || []) {
        out.push(item(`journey-animal-${a.id}`, a.name, 'knowledge', `/journey?cont=${c.id}&eco=${eco.id}&animal=${a.id}`, a.en || '', a.blurb || '', [a.latin]))
        for (const an of a.anatomy || []) {
          out.push(item(`journey-anatomy-${a.id}-${an.label}`, `${a.name}·${an.label}`, 'knowledge', an.route, an.part || '', an.note || ''))
        }
      }
    }
    // 代表人物：搜「牛顿」「露西」会落到地球上的那个光点
    for (const f of c.figures || []) {
      out.push(
        item(
          `journey-figure-${f.id}`,
          f.name,
          'knowledge',
          `/journey?figure=${f.id}`,
          `代表人物 · ${c.name} · ${f.field || ''}`,
          `${f.note || ''}（${f.module || ''}）`,
          [f.en, f.field, f.module]
        )
      )
    }
  }

  // 运动数学 5 套主题（深链用 theme）
  for (const t of [
    { id: 'projectile', name: '投篮抛体', desc: '出手角度与初速度的抛物线' },
    { id: 'freekick', name: '任意球弧线', desc: '马格努斯力造成的香蕉球' },
    { id: 'sprint', name: '百米分段', desc: '起跑、加速、途中跑与冲刺' },
    { id: 'heart', name: '心率区间', desc: '有氧与无氧阈值' }
  ]) {
    out.push(item(`sportmath-${t.id}`, t.name, 'knowledge', `/sportmath?theme=${t.id}`, '', t.desc))
  }

  // 诗词 23 首
  for (const p of poetry.POETRY || []) {
    out.push(item(`poem-${p.id}`, p.title, 'poem', `/library?poem=${p.id}`, `${p.dynasty} · ${p.author}`, p.note || '', [p.genre, ...(p.lines || [])]))
  }

  // 书目
  for (const b of manifest.BOOK_SHELF || []) {
    out.push(item(`book-${b.id}`, b.title, 'book', `/library?book=${b.id}`, b.author || '', b.format ? b.format.toUpperCase() : ''))
  }

  // 去重（同 id 保留一条）
  const seen = new Set()
  return out.filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)))
}

/** 首次调用时构建并缓存索引。 */
export async function loadIndex() {
  if (!cached) cached = build()
  return cached
}

/** 计算匹配得分：标题命中权重最高，正文/关键词次之。 */
function score(entry, query) {
  const q = query.trim().toLowerCase()
  if (!q) return 0
  const title = entry.title.toLowerCase()
  const sub = (entry.subtitle || '').toLowerCase()
  const kw = entry.keywords || ''
  let s = 0
  if (title === q) s += 100
  else if (title.startsWith(q)) s += 70
  else if (title.includes(q)) s += 50
  if (sub.includes(q)) s += 24
  if (kw.includes(q)) s += 12
  // 字符子序列匹配（支持 "wg" 命中 "网球" 之外的英文缩写场景）
  if (!s && q.length >= 2) {
    let i = 0
    for (const ch of title + ' ' + kw) {
      if (ch === q[i]) i++
      if (i === q.length) { s += 6; break }
    }
  }
  return s
}

/** 搜索：返回按相关度排序的条目，最多 limit 条。 */
export async function search(query, { category = 'all', limit = 30 } = {}) {
  const index = await loadIndex()
  const q = String(query || '').trim()
  if (!q) return []
  const scored = []
  for (const entry of index) {
    if (category !== 'all' && entry.category !== category) continue
    const s = score(entry, q)
    if (s > 0) scored.push({ entry, s })
  }
  scored.sort((a, b) => b.s - a.s || a.entry.title.localeCompare(b.entry.title, 'zh'))
  return scored.slice(0, limit).map((x) => x.entry)
}

export const CATEGORIES = [
  { id: 'all', label: '全部' },
  { id: 'module', label: '模块' },
  { id: 'page', label: '页面' },
  { id: 'knowledge', label: '知识点' },
  { id: 'poem', label: '诗词' },
  { id: 'book', label: '图书' }
]

export async function indexSize() {
  return (await loadIndex()).length
}
