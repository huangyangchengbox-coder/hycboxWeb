/**
 * 场景地标：探索模块的唯一入口。
 *
 * 这里不再有「探索」菜单。每个模块都对应园区里一件看得见、点得到的实物：
 * 海沟 → 深海、化石 → 史前、蚁丘 → 昆虫、路标 → 迁徙、木牌 → 食物网、
 * 沙盘 → 生态实验室、产卵坑 → 生命周期、山村小屋 → 山村家畜场景。
 * 夜间观察挂在天空的月亮上，
 * 蛇族图鉴挂在园区里的蛇身上（见 snakes.js 的 SNAKE_ZONES）。
 *
 * target 对应 WildlifeView 里 openLandmark 的分支；focus 是该模块的预选对象。
 */
import { pointInPolygon } from './regionShapes.js'

export const LANDMARKS = [
  // 七大洲
  {
    id: 'fossil-sinosauropteryx', region: 'asia', kind: 'fossil',
    name: '中华龙鸟化石', en: 'FOSSIL', target: 'prehistoric', focus: 'sinosauropteryx',
    hint: '辽西热河生物群，带羽毛的恐龙'
  },
  {
    id: 'fossil-archaeopteryx', region: 'europe', kind: 'fossil',
    name: '始祖鸟化石', en: 'FOSSIL', target: 'prehistoric', focus: 'archaeopteryx',
    hint: '德国索伦霍芬石灰岩'
  },
  {
    id: 'cottage-village', region: 'asia', kind: 'cottage',
    name: '山村小屋', en: 'VILLAGE', target: 'village',
    hint: '炊烟升起的地方，鸡犬相闻'
  },
  {
    id: 'hive-wild', region: 'europe', kind: 'beehive',
    name: '野外蜂巢', en: 'BEEHIVE', target: 'beehive',
    hint: '树上挂着蜂巢，蜜蜂绕着飞；点进去看内部切面',
    // 树比一般地标高，放在东缘会被右侧信息面板挡住，固定落在欧洲区中部空地（世界坐标）
    spot: [0, -6]
  },
  {
    id: 'sandbox-lab', region: 'europe', kind: 'sandbox',
    name: '生态沙盘', en: 'ECO LAB', target: 'lab',
    hint: '草、鹿、狼的简化推演'
  },
  {
    id: 'board-food', region: 'africa', kind: 'board',
    name: '草原食物网', en: 'FOOD WEB', target: 'food',
    hint: '谁吃谁，一眼看完'
  },
  {
    id: 'sign-wildebeest', region: 'africa', kind: 'signpost',
    name: '角马迁徙路标', en: 'MIGRATION', target: 'migration', focus: 'wildebeest',
    hint: '塞伦盖蒂到马萨伊马拉'
  },
  {
    id: 'mound-ant', region: 'africa', kind: 'mound',
    name: '蚁丘', en: 'INSECTS', target: 'insect',
    hint: '把蚂蚁放大来看'
  },
  {
    id: 'fossil-saber', region: 'north-america', kind: 'fossil',
    name: '剑齿虎化石', en: 'FOSSIL', target: 'prehistoric', focus: 'saber',
    hint: '拉布雷亚沥青坑'
  },
  {
    id: 'lens-insect', region: 'south-america', kind: 'lens',
    name: '放大镜', en: 'INSECTS', target: 'insect',
    hint: '雨林里的昆虫尺度'
  },
  {
    id: 'nest-oceania', region: 'oceania', kind: 'nest',
    name: '海龟产卵坑', en: 'LIFE CYCLE', target: 'lifecycle',
    hint: '雷恩岛，绿海龟最大的产卵场'
  },
  // 四大洋
  {
    id: 'trench-pacific', region: 'pacific', kind: 'trench',
    name: '海沟裂缝', en: 'DEEP OCEAN', target: 'deep',
    hint: '马里亚纳海沟一侧'
  },
  {
    id: 'nest-pacific', region: 'pacific', kind: 'nest',
    name: '海龟产卵坑', en: 'LIFE CYCLE', target: 'lifecycle',
    hint: '夏威夷的绿海龟产卵沙滩'
  },
  {
    id: 'sign-graywhale', region: 'pacific', kind: 'signpost',
    name: '灰鲸迁徙路标', en: 'MIGRATION', target: 'migration', focus: 'gray-whale',
    hint: '下加利福尼亚到北极索饵场'
  },
  {
    id: 'trench-atlantic', region: 'atlantic', kind: 'trench',
    name: '海沟裂缝', en: 'DEEP OCEAN', target: 'deep',
    hint: '波多黎各海沟'
  },
  {
    id: 'fossil-meg', region: 'atlantic', kind: 'fossil',
    name: '巨齿鲨牙齿', en: 'FOSSIL', target: 'prehistoric', focus: 'meg',
    hint: '一颗牙就有一个手掌大'
  },
  {
    id: 'trench-indian', region: 'indian', kind: 'trench',
    name: '海沟裂缝', en: 'DEEP OCEAN', target: 'deep',
    hint: '爪哇海沟'
  },
  {
    id: 'trench-arctic', region: 'arctic', kind: 'trench',
    name: '冰下海沟', en: 'DEEP OCEAN', target: 'deep',
    hint: '北冰洋的深海盆'
  },
  {
    id: 'fossil-mammoth', region: 'arctic', kind: 'fossil',
    name: '猛犸象化石', en: 'FOSSIL', target: 'prehistoric', focus: 'mammoth',
    hint: '冻土里保存的更新世长鼻类'
  },
  {
    id: 'sign-reindeer', region: 'arctic', kind: 'signpost',
    name: '驯鹿迁徙路标', en: 'MIGRATION', target: 'migration', focus: 'reindeer-mig',
    hint: '苔原产仔地和林线越冬地之间'
  }
]

/** 每个区域的地标，按 LANDMARKS 顺序排列。 */
export function landmarksFor(regionId) {
  return LANDMARKS.filter((item) => item.region === regionId)
}

/**
 * 沿洲轮廓等距取点，并向中心内缩 inset，让地标贴在围栏内侧。
 * 比随机撒点更稳定：不会互相叠在一起，也不会掉到洲外面。
 */
export function edgeSpots(poly, count, inset = 1.7) {
  if (!poly || !poly.length || count <= 0) return []
  const segLen = []
  let total = 0
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    segLen.push(len)
    total += len
  }
  if (total < 1e-6) return []
  const xs = poly.map((p) => p[0])
  const zs = poly.map((p) => p[1])
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2

  const out = []
  for (let i = 0; i < count; i += 1) {
    let rest = ((i + 0.5) / count) * total
    let idx = 0
    while (idx < segLen.length - 1 && rest > segLen[idx]) {
      rest -= segLen[idx]
      idx += 1
    }
    const a = poly[idx]
    const b = poly[(idx + 1) % poly.length]
    const t = segLen[idx] ? Math.min(1, rest / segLen[idx]) : 0
    const x = a[0] + (b[0] - a[0]) * t
    const z = a[1] + (b[1] - a[1]) * t
    const dx = cx - x
    const dz = cz - z
    const d = Math.hypot(dx, dz) || 1
    const nx = x + (dx / d) * inset
    const nz = z + (dz / d) * inset
    out.push(pointInPolygon(nx, nz, poly) ? { x: nx, z: nz } : { x, z })
  }
  return out
}
