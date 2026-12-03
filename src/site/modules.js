/**
 * 站点一级导航。
 * children 里的 route 都对应 router 里已注册的页面。
 * 新增页面时在这里挂一条，顶部导航与搜索索引会自动同步。
 *
 * 一级模块：宇宙 / 生命 / 知识 / 运动 / 游戏 / 实验室。
 * 天文、数学、化学都是「知识」的二级入口；城市只留在管理员页面。
 */
export const SITE_MODULES = [
  {
    id: 'home',
    name: '主页',
    en: 'HOME',
    icon: '🌍',
    route: '/home',
    hint: '经典地球',
    // 主页就是经典地球本身，不再挂二级菜单；地形岛、盐线港口在「游戏大厅 · 站内展馆」里
    children: []
  },
  {
    id: 'journey',
    name: '知识穿越',
    en: 'JOURNEY',
    icon: '🚀',
    route: '/journey',
    hint: '宇宙 → 地球 → 人',
    children: []
  },
  {
    id: 'cosmos',
    name: '宇宙',
    en: 'COSMOS',
    icon: '🪐',
    route: '/cosmos',
    hint: '天体 · 引力 · 光',
    children: [
      { name: '宇宙探索', route: '/cosmos', desc: '程序化天体、轨道运动、镜头飞行' },
      { name: '太阳系漫游', route: '/solarsystem', desc: '交互式 3D 太阳系：行星聚焦、比例切换、第一人称漫游' }
    ]
  },
  {
    id: 'life',
    name: '生命演化',
    en: 'LIFE',
    icon: '🧬',
    route: '/micro',
    hint: '微观世界 · 38 亿年演化',
    children: [
      { name: '微观奇境', route: '/micro', desc: '原子、分子、DNA、细胞、病毒' },
      { name: '演化长河', route: '/life', desc: '38 亿年 12 个关键节点，3D 时间轴' },
      { name: '演化机制', route: '/life?view=mechanism', desc: '自然选择、遗传漂变、内共生、同源与趋同' },
      { name: '大灭绝', route: '/life?view=extinction', desc: '五次大灭绝与复苏，含常见误区' }
    ]
  },
  {
    id: 'animal',
    name: '动物',
    en: 'WILDLIFE',
    icon: '🦌',
    route: '/wildlife',
    hint: '形态 · 行为 · 生态',
    children: [
      { name: '动物世界', route: '/wildlife', desc: '参数化生物几何、行为循环、生态标签' }
    ]
  },
  {
    id: 'sport',
    name: '运动',
    en: 'SPORTS',
    icon: '🛹',
    route: '/sports',
    hint: '七大项目 · 网球 · 滑板 · 运动数学',
    children: [
      { name: '运动科学', route: '/sports', desc: '网球、篮球、足球、羽毛球、乒乓球、游泳、田径的场地与物理' },
      { name: '网球世界', route: '/tennis', desc: '发球角度计算、挥拍骨架、旋转对比、球场规则' },
      { name: '滑板世界', route: '/skateboard', desc: '拖重心看受力矢量、Ollie 四阶段、四板型对比、轮咬警示' },
      { name: '运动数学', route: '/sportmath', desc: '投篮抛体、任意球弧线、百米分段、心率区间：公式 + 3D + 平面图' }
    ]
  },
  {
    id: 'knowledge',
    name: '知识',
    en: 'KNOWLEDGE',
    icon: '📚',
    route: '/library',
    hint: '典籍 · 天文 · 数理化',
    children: [
      { name: '图书文献', route: '/library', desc: '本地书库在线阅读：蜻蜓图鉴、动物百科、网球、历史漫画；诗词古文沉浸式卷轴阅读' },
      { name: '天文', route: '/sky', desc: '地日月三球仪：月相、日食、四季、二十四节气' },
      { name: '数学', route: '/math', desc: '分形、曲面、变换与概率的交互可视化' },
      { name: '化学', route: '/chem', desc: '元素周期表、分子结构、成键与反应' }
    ]
  },
  {
    id: 'games',
    name: '游戏大厅',
    en: 'GAMES',
    icon: '🕹️',
    route: '/games',
    hint: '站内 3D 场景 + 小游戏',
    // 站内展馆是 iframe 页面，统一收在游戏大厅下，供导航高亮与菜单入口使用
    children: [
      { name: '地形岛', route: '/terrain', desc: '四季地形与海况 3D 沙盘' },
      { name: '光谱', route: '/spectra', desc: '棱镜分光与焦散光路实验' },
      { name: '公式像素', route: '/formula', desc: '从公式到像素的四个数值实验' },
      { name: '旋转黑洞', route: '/kerr', desc: '克尔度规下的吸积盘与光线弯曲' },
      { name: '盐线港口', route: '/saltline', desc: '港口吊机 3D 场景' }
    ]
  },
  {
    id: 'lab',
    name: '交互实验室',
    en: 'LAB',
    icon: '🔬',
    route: '/lab',
    hint: '数学 · 物理 · 化学 · 人体 · 自然',
    children: [
      { name: '数学交互实验室', route: '/lab?lab=math', desc: '函数图像、动态几何、导数、积分、概率模拟' },
      { name: '物理模拟实验室', route: '/lab?lab=physics', desc: '重力、抛体运动、电磁场、波动、光学和轨道运动' },
      { name: '化学分子实验室', route: '/lab?lab=chem', desc: '3D 分子结构、原子模型、化学反应式和元素周期表' },
      { name: '人体科学实验室', route: '/lab?lab=body', desc: '肌肉、骨骼、心脏、呼吸系统和人体运动机制' },
      { name: '自然世界实验室', route: '/lab?lab=nature', desc: '行星运行、食物链、生态系统、动物分布和自然演化' }
    ]
  }
]

/** 判断某个路由属于哪个一级模块，用于导航高亮。 */
export function moduleOfPath(path) {
  const clean = String(path || '').split('?')[0]
  for (const mod of SITE_MODULES) {
    if (mod.route === clean) return mod.id
    if (mod.children.some((child) => child.route.split('?')[0] === clean)) return mod.id
  }
  return ''
}

/**
 * 门户页六枚脚印：从 SITE_MODULES 派生，位置与配色仍是门户视觉专用。
 * 只改这里的 keys，新增脚印就能自动出现在门户页。
 */
const FOOTPRINT_STYLE = {
  cosmos: { name: '宇宙', icon: '🪐', color: '#7aa2ff', x: 24, y: 80 },
  life: { name: '生命', icon: '🌱', color: '#6be08a', x: 37, y: 89 },
  knowledge: { name: '知识', icon: '📚', color: '#ffd166', x: 50, y: 80 },
  sport: { name: '运动', icon: '🏃', color: '#ff8a5c', x: 63, y: 89 },
  games: { name: '游戏', icon: '🎮', color: '#c58bff', x: 76, y: 80 },
  lab: { name: '实验室', icon: '🔬', color: '#5fe3e0', x: 89, y: 89 }
}
export const PORTAL_STEPS = Object.entries(FOOTPRINT_STYLE).map(([id, style]) => {
  const mod = SITE_MODULES.find((item) => item.id === id)
  return { key: id, ...style, route: mod?.route || `/${id}` }
})

/**
 * 后台导航：从 SITE_MODULES 派生管理相关入口。
 * 管理页不在 SITE_MODULES 里（它们不面向普通用户），单独列在这里作为唯一数据源。
 */
export const ADMIN_MENU = [
  { id: 'cockpit', name: '小区数据仓', route: '/cockpit', desc: '小区多维数据驾驶舱' },
  { id: 'nation-cockpit', name: '物流中国仓', route: '/nation-cockpit', desc: '全国物流数据驾驶舱' },
  { id: 'city', name: '城市', route: '/city', desc: '六张网 · 3D 智慧城市（管理员页面）' },
  { id: 'cameras', name: '摄像头', route: '/cameras', desc: '萤石摄像头实时预览' },
  { id: 'hub-entries', name: '首页入口', route: '/hub-entries', desc: '首页入口配置' },
  { id: 'publish', name: '发布管理', route: '/publish', desc: '应用发布与上架' },
  { id: 'ai-image', name: 'AI 生图', route: '/ai-image', desc: 'Agnes AI 图片生成' },
  { id: 'ai-video', name: 'AI 生视频', route: '/ai-video', desc: 'Agnes AI 视频生成' }
]
