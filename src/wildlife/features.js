/**
 * 栏目清单。hidden 的条目不再出现在导航和下拉里，只作为场景 id 存在：
 * 它们由园区里的地标（landmarks.js）、蛇、月亮或档案下钻进入。
 */
export const SECTIONS = [
  { id: 'world', en: 'WORLD', name: '地球探索' },
  { id: 'habitats', en: 'HABITATS', name: '生态区域' },
  { id: 'animals', en: 'ANIMALS', name: '动物百科' },
  { id: 'plants', en: 'PLANTS', name: '植物图鉴' },
  { id: 'deep', en: 'DEEP OCEAN', name: '深海探索', hidden: true },
  { id: 'migration', en: 'MIGRATION', name: '迁徙路线', hidden: true },
  { id: 'food', en: 'FOOD WEB', name: '食物网', hidden: true },
  { id: 'night', en: 'NIGHT SAFARI', name: '夜间观察', hidden: true },
  { id: 'sounds', en: 'SOUNDS', name: '声音示意', hidden: true },
  { id: 'lifecycle', en: 'LIFE CYCLE', name: '生命周期', hidden: true },
  { id: 'conservation', en: 'IUCN', name: '保护专区', hidden: true },
  { id: 'prehistoric', en: 'PREHISTORIC', name: '史前世界', hidden: true },
  { id: 'insect', en: 'INSECTS', name: '昆虫视界', hidden: true },
  { id: 'lab', en: 'ECO LAB', name: '生态实验室', hidden: true },
  { id: 'snakes', en: 'SNAKES', name: '蛇族图鉴', hidden: true },
  { id: 'taxonomy', en: 'TAXONOMY', name: '分类速查', hidden: true }
]

export const MIGRATIONS = [
  {
    id: 'wildebeest',
    name: '角马大迁徙',
    summary: '东非塞伦盖蒂到马萨伊马拉的季节性移动，途中要过河。',
    months: '约 7–10 月北上，随后返回',
    risk: '渡河时有鳄鱼和急流',
    path: [[-3.2, 34.5], [-2.2, 34.8], [-1.5, 35.1], [-1.2, 35.4], [-1.6, 35.0], [-2.8, 34.6]]
  },
  {
    id: 'gray-whale',
    name: '灰鲸南北迁徙',
    summary: '东太平洋灰鲸在繁殖泻湖和北极索饵场之间往返。',
    months: '冬季南下繁殖，夏季北上觅食',
    risk: '航运、缠网和沿岸干扰',
    path: [[60, -165], [45, -140], [30, -120], [20, -110], [27, -114]]
  },
  {
    id: 'reindeer-mig',
    name: '驯鹿迁徙',
    summary: '环北极驯鹿在苔原产仔地和林线越冬地之间移动。',
    months: '春季北上，秋季南下',
    risk: '冰雪封路和栖息地破碎',
    path: [[66, 20], [70, 24], [74, 28], [71, 22], [67, 18]]
  }
]

export const FOOD_LINKS = [
  { id: 'grass', name: '草', role: '生产者', eats: [] },
  { id: 'zebra', name: '平原斑马', role: '初级消费者', eats: ['grass'] },
  { id: 'wildebeest-food', name: '角马', role: '初级消费者', eats: ['grass'] },
  { id: 'lion', name: '非洲狮', role: '顶级捕食者', eats: ['zebra', 'wildebeest-food'] },
  { id: 'hyena', name: '斑鬣狗', role: '捕食者 / 食腐', eats: ['zebra'] }
]

export const LIFE_STAGES = [
  { id: 'egg', name: '卵', text: '雌性绿海龟在出生的沙滩挖坑产卵，卵在沙中孵化。' },
  { id: 'hatch', name: '破壳', text: '幼龟在夜间爬向海面，这一小段路捕食者很多。' },
  { id: 'juvenile', name: '幼体', text: '幼龟在远海漂流，以浮游生物和小动物为食。' },
  { id: 'adult', name: '成体', text: '成体回到近岸海草床，转为以海草和藻类为主，再回到出生海滩繁殖。' }
]

export const SOUNDS = [
  { id: 'lion', name: '狮吼', note: '合成示意，不是野外录音', freq: 140, type: 'sawtooth' },
  { id: 'elephant', name: '象的低频', note: '合成示意，不是野外录音', freq: 55, type: 'sine' },
  { id: 'whale', name: '鲸歌示意', note: '合成示意，不是野外录音', freq: 220, type: 'sine' },
  { id: 'dolphin', name: '海豚咔嗒', note: '合成示意，不是超声波录音', freq: 880, type: 'square' },
  { id: 'owl', name: '夜间鸟鸣', note: '合成示意，不是野外录音', freq: 440, type: 'triangle' }
]

/** 动物 id → 可试听的合成音。没有列在这里的动物，档案里不出现试听按钮。 */
export const SOUND_BY_ANIMAL = {
  'african-lion': 'lion',
  'asian-elephant': 'elephant',
  'african-elephant': 'elephant',
  'blue-whale': 'whale',
  'humpback-whale-pac': 'whale',
  'bottlenose-dolphin': 'dolphin',
  'eurasian-eagle-owl': 'owl'
}

export const THREATS = {
  CR: '种群极小，盗猎、栖息地丧失或干旱都可能造成不可逆下降。',
  EN: '数量明显下降，常见压力包括盗猎、航运和栖息地破碎。',
  VU: '面临海冰减少、猎物下降或栖息地退缩等压力。',
  NT: '目前未达易危，但气候变化和人类活动正在接近阈值。'
}

export const SPECIALS = {
  deep: {
    name: '深海',
    summary: '无光层示意。发光是艺术化荧光，不是实测影像。',
    fog: '#02040a',
    creatures: [
      { id: 'angler', name: '鮟鱇鱼', shape: 'fish', color: '#203040', glow: '#b7ff6a', height: 1.8, size: '体长约 0.2–1 m', text: '头顶诱饵发出光，引诱猎物。' },
      { id: 'glow-jelly', name: '发光水母', shape: 'round', color: '#7af0ff', glow: '#7af0ff', height: 1.5, size: '伞径约 0.1–0.4 m', text: '深海中的生物发光示意。' },
      { id: 'squid', name: '巨型乌贼', shape: 'round', color: '#c45a4a', glow: '#88aaff', height: 2.4, size: '体长可达 13 m', text: '深海头足类，体型巨大，这里是缩小示意。' },
      { id: 'vent', name: '热泉管虫', shape: 'tall', color: '#e07040', glow: '#ffb060', height: 2.0, size: '管高约 0.3–2 m', text: '深海热泉附近靠化学能生存的群落示意。' }
    ]
  },
  prehistoric: {
    name: '史前',
    summary: '不同地质时代不能当成同一片草原。这里只作并置示意，并标明时代。',
        fog: '#5a4030',
        fogRange: [24, 120],
        maxDistance: 42,
        ambient: 1.05,
        sun: 1.95,
        camera: { pos: [0, 6.8, 19], target: [0, 2.6, -1.6] },
    creatures: [
      { id: 'trex', name: '暴龙', shape: 'tall', color: '#8a5a3a', height: 3.4, size: '体长约 12 m', text: '白垩纪晚期的大型兽脚类，不是和猛犸象同时代。', at: [-2.4, 0.8], rot: 1.15 },
      { id: 'mammoth', name: '真猛犸象', shape: 'quad', color: '#6a5344', height: 2.9, size: '肩高约 3.5 m', text: '更新世冰河时期的长鼻类。', at: [4.4, -1.4], rot: -1.0 },
      { id: 'saber', name: '剑齿虎', shape: 'quad', color: '#c4a06a', height: 2.0, size: '体长约 2.7 m', text: '更新世的猫科动物，以长犬齿著称。', at: [-3.6, 4.6], rot: 1.0 },
      { id: 'meg', name: '巨齿鲨', shape: 'shark', color: '#7a8794', height: 2.6, size: '体长约 18 m', text: '中新世到上新世的巨型鲨鱼，早已灭绝。', at: [-9.4, -5.3], y: -0.5, rot: 1.5 },
      { id: 'archaeopteryx', name: '始祖鸟', shape: 'bird', color: '#8a7a5a', height: 1.5, size: '体长约 0.5 m', text: '侏罗纪晚期，长着羽毛却还有牙齿和长尾。化石出自德国索伦霍芬石灰岩。', at: [5.6, -3.2], y: 1.5, rot: -0.6 },
      { id: 'sinosauropteryx', name: '中华龙鸟', shape: 'quad', color: '#b08a5a', height: 1.7, size: '体长约 1 m', text: '白垩纪早期的小型兽脚类，化石出自辽宁西部，是第一批确认带羽毛的恐龙之一。', at: [-1.2, -5.0], rot: 0.45 }
    ]
  },
  insect: {
    name: '昆虫',
    summary: '把蚂蚁、蜜蜂和蜘蛛放大来看。这是昆虫尺度，不是原子或细胞。',
    fog: '#102018',
    creatures: [
      { id: 'ant', name: '蚂蚁', shape: 'quad', color: '#3a2418', height: 1.2, size: '体长约 0.5–2 cm（放大示意）', text: '社会性昆虫，分工包括觅食和育幼。' },
      { id: 'bee', name: '蜜蜂', shape: 'bird', color: '#e6b422', height: 1.3, size: '体长约 1.2 cm（放大示意）', text: '采集花蜜并为植物传粉。' },
      { id: 'spider', name: '蜘蛛', shape: 'round', color: '#4a4038', height: 1.3, size: '体长约 2 cm（放大示意）', text: '用丝结网捕食昆虫。蜘蛛不属于昆虫，这里一并放在小型节肢动物尺度里比较。' }
    ]
  }
}

/** 分类学速查：界门纲目科属种七个等级，以及六大类的特征对比。 */
export const TAXONOMY_RANKS = [
  { id: 'kingdom', rank: '界', en: 'Kingdom', example: '动物界', note: '最宽的层次，动植物、真菌各成其界' },
  { id: 'phylum', rank: '门', en: 'Phylum', example: '脊索动物门', note: '按身体构型的大类，如脊索、节肢' },
  { id: 'class', rank: '纲', en: 'Class', example: '哺乳纲', note: '哺乳、鸟、爬行、两栖、鱼都在这一层' },
  { id: 'order', rank: '目', en: 'Order', example: '食肉目', note: '同一目的动物生活方式相近' },
  { id: 'family', rank: '科', en: 'Family', example: '猫科', note: '猫、狮子、老虎都属猫科' },
  { id: 'genus', rank: '属', en: 'Genus', example: '豹属', note: '亲缘很近的一小群物种' },
  { id: 'species', rank: '种', en: 'Species', example: '虎', note: '能自然交配产生可育后代的基本单位' }
]

export const TAXONOMY_CLASSES = [
  { id: 'mammal', name: '哺乳类', key: '哺乳纲', feat: '体表有毛，胎生，用乳汁喂养幼崽' },
  { id: 'bird', name: '鸟类', key: '鸟纲', feat: '有羽毛，恒温，大多能飞' },
  { id: 'reptile', name: '爬行类', key: '爬行纲', feat: '鳞片覆盖，卵生，变温' },
  { id: 'amphibian', name: '两栖类', key: '两栖纲', feat: '幼体水生、成体可陆生，皮肤湿润' },
  { id: 'fish', name: '鱼类', key: '鱼纲（传统分法）', feat: '用鳃呼吸，大多有鳞和鳍' },
  { id: 'invertebrate', name: '无脊椎', key: '多个门', feat: '没有脊椎骨，占动物物种的绝大多数' }
]
