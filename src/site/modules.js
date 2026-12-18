/**
 * 站点一级导航 —— 全站唯一菜单数据源。
 *
 * 信息架构（7 个一级模块，6 枚门户脚印）：
 *   入口(星门/地球/知识穿越) · 宇宙 · 生命 · 知识 · 运动 · 游戏 · 实验室
 *
 * children 里的每一项都带一个可选的 `group` 字段，用于在菜单面板里分组。
 * 同一个 group 的项要写在相邻位置（sectionsOf 按出现顺序归组）。
 *
 * 新增页面时只在这里挂一条即可：门户脚印、模块菜单、搜索索引、后台导航都会自动同步。
 */
export const SITE_MODULES = [
  {
    id: 'home',
    name: '入口',
    en: 'ENTRY',
    icon: '🌌',
    route: '/portal',
    hint: '星门 · 地球 · 知识穿越',
    children: [
      { group: '门户', name: '星门门户', route: '/portal', desc: '月球静海基地，脚印入口总览' },
      { group: '门户', name: '经典地球', route: '/home', desc: '可旋转地球与首页入口卡片' },
      { group: '叙事', name: '知识穿越机', route: '/journey', desc: '宇宙 → 地球 → 人：大陆、生态、动物、身体结构' }
    ]
  },
  {
    id: 'cosmos',
    name: '宇宙',
    en: 'COSMOS',
    icon: '🪐',
    route: '/cosmos',
    hint: '天体 · 引力 · 光',
    children: [
      { group: '探索', name: '宇宙探索', route: '/cosmos', desc: '程序化天体、轨道运动、镜头飞行' },
      { group: '探索', name: '天气世界', route: '/weatherworld', desc: 'Elemental Serenity：昼夜四季与雨雪雷暴的 3D 自然生境，可切换天气与闪电' },
      { group: '探索', name: '极端天气', route: '/extremeweather', desc: '近景雷暴、海洋风暴、暴雨洪水、城市防灾与自然生境：一页切换的极端天气合集' },
      { group: '探索', name: '太阳系漫游', route: '/solarsystem', desc: '交互式 3D 太阳系：行星聚焦、比例切换、第一人称漫游' },
      { group: '观测', name: '天文三球仪', route: '/sky', desc: '地日月三球仪：月相、日食、四季、二十四节气' },
      { group: '观测', name: '旋转黑洞', route: '/kerr', desc: '克尔度规下的吸积盘与光线弯曲' }
    ]
  },
  {
    id: 'life',
    name: '生命',
    en: 'LIFE',
    icon: '🧬',
    route: '/life',
    hint: '微观 · 演化 · 动物',
    children: [
      { group: '演化', name: '演化长河', route: '/life', desc: '38 亿年 12 个关键节点，3D 时间轴' },
      { group: '演化', name: '演化机制', route: '/life?view=mechanism', desc: '自然选择、遗传漂变、内共生、同源与趋同' },
      { group: '演化', name: '大灭绝', route: '/life?view=extinction', desc: '五次大灭绝与复苏，含常见误区' },
      { group: '生命形态', name: '微观奇境', route: '/micro', desc: '原子、分子、DNA、细胞、病毒' },
      { group: '生命形态', name: '动物世界', route: '/wildlife', desc: '参数化生物几何、行为循环、生态标签' },
      { group: '生命形态', name: '蛇类大集合', route: '/snakeall', desc: '眼镜王蛇、竹叶青、眼镜蛇、五步蛇、银环蛇、王锦蛇、响尾蛇、乌梢蛇、玉米蛇、蟒蛇：10 种蛇 3D 总览，可环形/网格切换、聚焦看头部与花纹' },
      { group: '生命形态', name: '眼镜蛇对比', route: '/cobracompare', desc: '眼镜王蛇 vs 舟山眼镜蛇 3D 对照：兜帽形状、眼镜斑、横带与头后鳞片，可切视角、拖兜帽' },
      { group: '生命形态', name: '昆虫世界', route: '/insectworld', desc: '微距 3D 昆虫生境：点一只跟着看，昼夜切换，并可进入昆虫图谱' },
      { group: '生命形态', name: '山村小院', route: '/village', desc: '猪圈、鸡舍、池塘与屋前：与人类一起生活的家畜 3D 场景' },
      { group: '生命形态', name: '蚂蚁王国', route: '/antking', desc: '切开的蚁穴剖面：储粮室、育婴室、蚁后室与觅食搬运模拟' },
      { group: '生命形态', name: '野外蜂巢', route: '/beehive', desc: '树枝下悬挂的天然蜂巢：剖开外壳看六角巢房、蜜蜂和王台' },
      { group: '生命形态', name: '蜂巢世界', route: '/hiveworld', desc: '暗色蜂巢内部切面：三向剖切、分层展开、六角巢房与结构图例标注' },
      { group: '生命形态', name: '动物大迁徙', route: '/migration', desc: '3D 马拉河渡口现场 + 2D 全球十条迁徙路线时间轴' }
    ]
  },
  {
    id: 'knowledge',
    name: '知识',
    en: 'KNOWLEDGE',
    icon: '📚',
    route: '/library',
    hint: '典籍 · 数理化 · 光学',
    children: [
      { group: '典籍', name: '图书文献', route: '/library', desc: '本地书库在线阅读：蜻蜓图鉴、动物百科、网球、历史漫画；诗词古文沉浸式卷轴阅读' },
      { group: '数理化', name: '数学可视化', route: '/math', desc: '分形、曲面、变换与概率的交互可视化' },
      { group: '数理化', name: '化学世界', route: '/chem', desc: '元素周期表、分子结构、成键与反应' },
      { group: '数理化', name: '光谱实验', route: '/spectra', desc: '棱镜分光与焦散光路实验' },
      { group: '数理化', name: '公式像素', route: '/formula', desc: '从公式到像素的四个数值实验' }
    ]
  },
  {
    id: 'sport',
    name: '运动',
    en: 'SPORTS',
    icon: '🏃',
    route: '/sports',
    hint: '七大项目 · 网球 · 滑板',
    children: [
      { name: '运动科学', route: '/sports', desc: '网球、篮球、足球、羽毛球、乒乓球、游泳、田径的场地与物理' },
      { name: '网球世界', route: '/tennis', desc: '发球角度计算、挥拍骨架、旋转对比、球场规则' },
      { name: '滑板世界', route: '/skateboard', desc: '拖重心看受力矢量、Ollie 四阶段、四板型对比、轮咬警示' },
      { name: '运动数学', route: '/sportmath', desc: '投篮抛体、任意球弧线、百米分段、心率区间：公式 + 3D + 平面图' }
    ]
  },
  {
    id: 'games',
    name: '游戏',
    en: 'GAMES',
    icon: '🕹️',
    route: '/games',
    hint: '游戏大厅 · 站内展馆',
    children: [
      { group: '游戏', name: '游戏大厅', route: '/games', desc: '站内小游戏合集与 3D 场景索引' },
      { group: '站内展馆', name: '地形岛', route: '/terrain', desc: '四季地形与海况 3D 沙盘' },
      { group: '站内展馆', name: '盐线港口', route: '/saltline', desc: '港口吊机 3D 场景' }
    ]
  },
  {
    id: 'lab',
    name: '实验室',
    en: 'LAB',
    icon: '🔬',
    route: '/lab',
    hint: '五大学科交互实验室',
    children: [
      { group: '学科实验室', name: '数学实验室', route: '/lab?lab=math', desc: '函数图像、动态几何、导数、积分、概率模拟' },
      { group: '学科实验室', name: '物理实验室', route: '/lab?lab=physics', desc: '重力、抛体运动、电磁场、波动、光学和轨道运动' },
      { group: '学科实验室', name: '化学实验室', route: '/lab?lab=chem', desc: '3D 分子结构、原子模型、化学反应式和元素周期表' },
      { group: '学科实验室', name: '人体实验室', route: '/lab?lab=body', desc: '肌肉、骨骼、心脏、呼吸系统和人体运动机制' },
      { group: '学科实验室', name: '自然实验室', route: '/lab?lab=nature', desc: '行星运行、食物链、生态系统、动物分布和自然演化' },
      { group: '动效实验', name: '动效实验室', route: '/anime-lab', desc: 'Anime.js v5 官方示例合集：文字打乱、SVG 描边、错落网格、自动布局、滚动联动、拖拽与 Three.js，36 个示例离线可运行' },
      { group: '动效实验', name: '动效官网首屏', route: '/anime-home', desc: 'animejs.com 官网首页完整滚动视觉：滚动触发的大字打乱、文字切分、SVG 描边与各特性演示，离线运行' },
      { group: '动效实验', name: '动效模块导航', route: '/anime-menu', desc: 'animejs.com 官网全部滚动特效：首屏大字循环打乱显示模块名，8 大章节对应 7 大模块与全部模块，标题与链接点击直达子页面' }
    ]
  }
]

/**
 * 按 `group` 把 children 切成有序分组，供菜单面板渲染。
 * 没有 group 的项会落进 title 为空的「无标题组」，面板里不显示分组标题。
 */
export function sectionsOf(children = []) {
  const out = []
  for (const child of children) {
    const title = child.group || ''
    let sec = out.find((s) => s.title === title)
    if (!sec) {
      sec = { title, items: [] }
      out.push(sec)
    }
    sec.items.push(child)
  }
  return out
}

/** 按 id 取一级模块。 */
export function moduleById(id) {
  return SITE_MODULES.find((m) => m.id === id) || null
}

/** 判断某个路由属于哪个一级模块，用于导航高亮与菜单定位。 */
export function moduleOfPath(path) {
  const clean = String(path || '').split('?')[0]
  for (const mod of SITE_MODULES) {
    if (mod.route.split('?')[0] === clean) return mod.id
    if (mod.children.some((child) => child.route.split('?')[0] === clean)) return mod.id
  }
  return ''
}

/** 全站前台页面总数（不含后台），菜单面板与首页统计用。 */
export const TOTAL_PAGES = SITE_MODULES.reduce((n, m) => n + m.children.length, 0)

/**
 * 门户页六枚脚印：从 SITE_MODULES 派生，位置与配色仍是门户视觉专用。
 * 只改这里的 keys，新增脚印就能自动出现在门户页。
 * 顺序即脚印沿 S 形从左到右的顺序：宇宙 → 生命 → 知识 → 运动 → 游戏 → 实验室。
 */
// 图标与配色对齐参考页 moon_footer_max.html；脚印从宇航员脚下向右前方铺开，越近越大
const FOOTPRINT_STYLE = {
  cosmos: { name: '宇宙', icon: '🪐', color: '#a18cd1', x: 35, y: 73, s: 0.72 },
  life: { name: '生命', icon: '🧬', color: '#38ef7d', x: 44, y: 81, s: 0.82 },
  knowledge: { name: '知识', icon: '📖', color: '#ffd200', x: 50, y: 74, s: 0.9 },
  sport: { name: '运动', icon: '⚡', color: '#ff416c', x: 57, y: 82, s: 0.99 },
  games: { name: '游戏', icon: '🎮', color: '#00f2fe', x: 65, y: 76, s: 1.08 },
  lab: { name: '实验室', icon: '⚗️', color: '#00c6ff', x: 74, y: 86, s: 1.18 }
}
export const PORTAL_STEPS = Object.entries(FOOTPRINT_STYLE).map(([id, style]) => {
  const mod = moduleById(id)
  return { key: id, ...style, route: mod?.route || `/${id}`, count: mod?.children.length || 0 }
})

/**
 * 后台导航：管理页不面向普通用户，不放进 SITE_MODULES，单独作为唯一数据源。
 * 用 `group` 分成三组，AdminLayout 每组渲染一个下拉，避免一排 7 个按钮。
 */
export const ADMIN_MENU = [
  { group: '数据驾驶舱', id: 'cockpit', name: '小区数据仓', route: '/cockpit', desc: '小区多维数据驾驶舱' },
  { group: '数据驾驶舱', id: 'nation-cockpit', name: '物流中国仓', route: '/nation-cockpit', desc: '全国物流数据驾驶舱' },
  { group: '内容运营', id: 'publish', name: '发布管理', route: '/publish', desc: '应用发布与上架' },
  { group: '内容运营', id: 'hub-entries', name: '首页入口', route: '/hub-entries', desc: '首页入口配置' },
  { group: '内容运营', id: 'ai-image', name: 'AI 生图', route: '/ai-image', desc: 'Agnes AI 图片生成' },
  { group: '内容运营', id: 'ai-video', name: 'AI 生视频', route: '/ai-video', desc: 'Agnes AI 视频生成' },
  { group: '系统工具', id: 'city', name: '城市', route: '/city', desc: '六张网 · 3D 智慧城市（管理员页面）' },
  { group: '系统工具', id: 'cameras', name: '摄像头', route: '/cameras', desc: '萤石摄像头实时预览' }
]
