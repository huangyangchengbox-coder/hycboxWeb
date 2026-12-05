/**
 * 园区昆虫：分布在七大洲（大洋没有陆生昆虫，只有少量水面昆虫示意）。
 *
 * 每条记录复用动物详情面板的字段结构，并额外带：
 *   insect: 'fly' | 'crawl'   飞行的悬空盘旋，爬行的贴地活动
 *   shape:  对应 boxCreatures.js 的积木昆虫骨架 id
 *
 * 这里只描述「园区里能看到、能点开」的常见昆虫，不是完整的昆虫分类学清单。
 */

const note = '园区昆虫为方块积木示意，非摄影作品，体型作了放大以便观察。'

function insect(partial) {
  return {
    credit: note,
    source: 'IUCN Red List / 常见昆虫图鉴',
    category: 'invertebrate',
    diet: 'herbivore',
    activity: '昼行',
    status: 'LC 无危',
    ...partial
  }
}

export const INSECTS_BY_REGION = {
  asia: [
    insect({ id: 'monarch', name: '帝王蝶', nameEn: 'Monarch Butterfly', scientificName: 'Danaus plexippus', shape: 'monarch', color: '#ff7a1a', insect: 'fly', activity: '昼行、迁徙', sub: '农田、草地', range: '亚洲东部至东南亚，广布温带与热带', size: '翅展约 8–10 cm（放大示意）', lifespan: '约 2–6 周', status: 'LC 无危', summary: '橙黑相间的大蝴蝶，以长距离迁徙闻名。', fact: '北美的种群会飞越数千公里到墨西哥越冬。' }),
    insect({ id: 'bee', name: '蜜蜂', nameEn: 'Honey Bee', scientificName: 'Apis mellifera', shape: 'bee', color: '#e6b422', insect: 'fly', activity: '群居、昼行', sub: '花丛、果园', range: '亚洲各地广泛分布', size: '体长约 1.2 cm（放大示意）', lifespan: '工蜂约 1–2 个月', summary: '采集花蜜并为植物传粉的社会性昆虫。', fact: '通过「8 字舞」告诉同伴蜜源的方向和距离。' }),
    insect({ id: 'ladybug', name: '七星瓢虫', nameEn: 'Seven-spot Ladybird', scientificName: 'Coccinella septempunctata', shape: 'ladybug', color: '#c82a20', insect: 'crawl', diet: 'carnivore', activity: '昼行', sub: '农田、林缘', range: '亚洲温带地区广泛分布', size: '体长约 5–8 mm（放大示意）', summary: '红色鞘翅带黑斑的甲虫，是著名的益虫。', fact: '一只瓢虫一天能吃掉上百只蚜虫。' })
  ],
  africa: [
    insect({ id: 'dragonfly', name: '蜻蜓', nameEn: 'Dragonfly', scientificName: 'Anisoptera spp.', shape: 'dragonfly', color: '#2a9db5', insect: 'fly', diet: 'carnivore', activity: '昼行', sub: '河流、湿地', range: '非洲撒哈拉以南湿地', size: '翅展约 6–10 cm（放大示意）', summary: '飞行最快的昆虫之一，在水边捕食小虫。', fact: '复眼由成千上万个小眼组成，几乎能 360° 观察。' }),
    insect({ id: 'grasshopper', name: '蚱蜢', nameEn: 'Grasshopper', scientificName: 'Orthoptera spp.', shape: 'grasshopper', color: '#7fb03a', insect: 'crawl', activity: '昼行', sub: '稀树草原、草地', range: '非洲草原广泛分布', size: '体长约 2–5 cm（放大示意）', summary: '后腿强壮的跳跃昆虫，以植物为食。', fact: '后腿弹跳可达自身长度许多倍。' }),
    insect({ id: 'ant', name: '蚂蚁', nameEn: 'Ant', scientificName: 'Formicidae spp.', shape: 'ant', color: '#3a2418', insect: 'crawl', diet: 'omnivore', activity: '群居、昼行', sub: '草原、蚁丘', range: '非洲大陆广泛分布', size: '体长约 0.5–2 cm（放大示意）', summary: '高度社会化的昆虫，分工明确、善于协作搬运。', fact: '能举起自身体重几十倍的物体。' })
  ],
  europe: [
    insect({ id: 'butterfly', name: '紫斑蝶', nameEn: 'Butterfly', scientificName: 'Lepidoptera spp.', shape: 'butterfly', color: '#6a4b8a', insect: 'fly', activity: '昼行', sub: '草甸、花园', range: '欧洲温带地区广泛分布', size: '翅展约 4–7 cm（放大示意）', summary: '色彩艳丽的长翅目昆虫，是完全变态发育的代表。', fact: '蝴蝶与蛾同属鳞翅目，翅膀上覆盖细小鳞片。' }),
    insect({ id: 'beetle', name: '锹甲', nameEn: 'Stag Beetle', scientificName: 'Lucanus cervus', shape: 'stag', color: '#5a3218', insect: 'crawl', activity: '夜行、晨昏', sub: '阔叶林、林缘', range: '欧洲西南部至中部', size: '体长约 3–8 cm（放大示意）', status: 'NT 近危', summary: '雄虫有大颚状上颚，外形像鹿角。', fact: '雄虫会用大颚互相角力争夺配偶。' })
  ],
  'north-america': [
    insect({ id: 'monarch', name: '帝王蝶', nameEn: 'Monarch Butterfly', scientificName: 'Danaus plexippus', shape: 'monarch', color: '#ff7a1a', insect: 'fly', activity: '昼行、迁徙', sub: '草地、乳草丛', range: '北美洲广泛分布', size: '翅展约 8–10 cm（放大示意）', summary: '北美最著名的蝴蝶，以跨世代迁徙闻名。', fact: '整个迁徙要经历 3–4 代蝴蝶才能完成往返。' }),
    insect({ id: 'caterpillar', name: '毛毛虫', nameEn: 'Caterpillar', scientificName: 'Lepidoptera larva', shape: 'caterpillar', color: '#6fae3a', insect: 'crawl', activity: '昼行', sub: '树叶、灌丛', range: '北美洲广泛分布', size: '体长约 3–5 cm（放大示意）', summary: '蝴蝶与蛾的幼虫阶段，身体分节、以植物为食。', fact: '会经历多次蜕皮，最后化蛹再羽化为成虫。' }),
    insect({ id: 'ladybug', name: '瓢虫', nameEn: 'Ladybird', scientificName: 'Coccinellidae spp.', shape: 'ladybug', color: '#c82a20', insect: 'crawl', diet: 'carnivore', activity: '昼行', sub: '农田、花园', range: '北美洲广泛分布', size: '体长约 5–8 mm（放大示意）', summary: '圆形鞘翅的益虫，主要捕食蚜虫。', fact: '遇到危险会装死并释放难闻的气味。' })
  ],
  'south-america': [
    insect({ id: 'butterfly', name: '闪蝶', nameEn: 'Morpho Butterfly', scientificName: 'Morpho spp.', shape: 'butterfly', color: '#2a6fd6', wing: '#4de0ff', wing2: '#8af0ff', insect: 'fly', activity: '昼行', sub: '雨林林冠层', range: '中南美洲热带雨林', size: '翅展可达 10–15 cm（放大示意）', summary: '翅膀有金属蓝色光泽的巨型蝴蝶。', fact: '蓝色来自翅膀鳞片的微观结构色，会随观察角度变化。' }),
    insect({ id: 'beetle', name: '甲虫', nameEn: 'Beetle', scientificName: 'Coleoptera spp.', shape: 'beetle', color: '#7a4a2a', insect: 'crawl', diet: 'omnivore', activity: '昼行、夜行', sub: '雨林地表', range: '亚马孙雨林', size: '体长约 2–8 cm（放大示意）', summary: '鞘翅目昆虫，是地球上种类最多的动物类群。', fact: '已描述的甲虫超过 35 万种，占已知物种约四分之一。' }),
    insect({ id: 'spider', name: '捕鸟蛛', nameEn: 'Tarantula', scientificName: 'Theraphosidae spp.', shape: 'spider', color: '#4a4038', insect: 'crawl', diet: 'carnivore', activity: '夜行', sub: '雨林地表', range: '南美洲热带雨林', size: '体长可达 8–12 cm（放大示意）', summary: '体型巨大的蜘蛛，多毛、夜行，捕食小型动物。', fact: '蜘蛛属于蛛形纲，有八条腿，并不是昆虫。' })
  ],
  oceania: [
    insect({ id: 'dragonfly', name: '蜻蜓', nameEn: 'Dragonfly', scientificName: 'Anisoptera spp.', shape: 'dragonfly', color: '#2a9db5', insect: 'fly', diet: 'carnivore', activity: '昼行', sub: '河流、湿地', range: '澳大利亚湿地广泛分布', size: '翅展约 7–11 cm（放大示意）', summary: '水边常见的捕食性昆虫，飞行技巧高超。', fact: '能在空中悬停、急停和倒飞。' }),
    insect({ id: 'grasshopper', name: '蚱蜢', nameEn: 'Grasshopper', scientificName: 'Orthoptera spp.', shape: 'grasshopper', color: '#7fb03a', insect: 'crawl', activity: '昼行', sub: '草原、灌丛', range: '澳大利亚内陆广泛分布', size: '体长约 2–5 cm（放大示意）', summary: '善于跳跃的植食昆虫，是草原食物链的重要一环。', fact: '后足的「膝」关节能瞬间释放弹跳能量。' })
  ],
  antarctica: [
    insect({ id: 'beetle', name: '南极甲虫', nameEn: 'Antarctic Beetle', scientificName: 'Coleoptera spp.', shape: 'beetle', color: '#8a8f96', insect: 'crawl', diet: 'omnivore', activity: '昼行', sub: '苔藓、地衣带', range: '南极半岛及亚南极岛屿', size: '体长约 3–6 mm（放大示意）', status: 'LC 无危', summary: '少数能在南极严寒中生存昆虫之一，靠抗冻蛋白存活。', fact: '体内含有天然「防冻液」，能在零下低温中活动。' })
  ]
}

/** 把昆虫记录补上 habitatId / habitatName，供详情面板复用动物字段。 */
export function insectsForZone(habitatId, habitatName) {
  return (INSECTS_BY_REGION[habitatId] || []).map((item) => ({
    ...item,
    habitatId,
    habitatName
  }))
}
