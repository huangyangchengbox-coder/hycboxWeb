/** 七大洲 + 四大洋，共十一个地理区域。
 * 每个区域包含地形特征、气候类型和代表性动物。
 * 保护等级来自 IUCN 公开类别，请以 iucnredlist.org 最新评估为准。
 * 图片为站内示意图，不是摄影作品。
 */

export const CATEGORIES = [
  { id: 'mammal', name: '哺乳类' },
  { id: 'bird', name: '鸟类' },
  { id: 'reptile', name: '爬行类' },
  { id: 'amphibian', name: '两栖类' },
  { id: 'fish', name: '鱼类' },
  { id: 'invertebrate', name: '无脊椎' }
]

export const DIETS = [
  { id: 'carnivore', name: '肉食' },
  { id: 'herbivore', name: '草食' },
  { id: 'omnivore', name: '杂食' }
]

const note = '保护等级来自 IUCN 公开类别，请以 iucnredlist.org 最新评估为准。'

function animal(partial) {
  return {
    credit: '站内示意图，非摄影作品',
    source: 'IUCN Red List',
    ...partial
  }
}

function continent(partial) {
  return {
    kind: 'continent',
    ...partial
  }
}

function ocean(partial) {
  return {
    kind: 'ocean',
    ...partial
  }
}

export const HABITATS = [
  // ========== 七大洲 ==========
  continent({
    id: 'asia',
    en: 'ASIA',
    name: '亚洲',
    emoji: '🐘',
    summary: '世界上最大的洲，从阿拉伯半岛的干旱沙漠到西伯利亚的泰加林，从印度的季风平原到青藏高原的冰雪高山，孕育了最丰富的大型哺乳动物。',
    terrain: ['喜马拉雅山脉（世界屋脊，珠穆朗玛峰 8848m）', '青藏高原（平均海拔 4000m 以上）', '西伯利亚平原（世界最大平原之一）', '长江中下游平原（水网密布的鱼米之乡）', '印度河-恒河平原（南亚次大陆核心农业区）', '阿拉伯高原（荒漠覆盖的古老地块）', '马来群岛（世界最大群岛）'],
    climate: ['温带大陆性气候（冬寒夏暖，降水集中夏季）', '亚热带季风气候（四季分明，雨热同期）', '热带季风气候（终年高温，有明显旱季雨季）', '温带海洋性气候（朝鲜半岛、日本北部）', '热带沙漠气候（阿拉伯半岛、中亚）', '高山气候（青藏高原，气温垂直变化剧烈）'],
    color: '#3a6b4a',
    fog: '#102018',
    ground: '#2a4a35',
    lat: 45,
    lon: 100,
    animals: [
      animal({ id: 'panda', name: '大熊猫', nameEn: 'Giant Panda', scientificName: 'Ailuropoda melanoleuca', category: 'mammal', diet: 'herbivore', activity: '独居、树栖', sub: '岷山、邛崃山系', range: '中国四川、陕西、甘肃高山竹林', size: '体长约 1.5–1.8 m', lifespan: '野生约 20 年', status: 'VU 易危', shape: 'quad', color: '#f4f4f4', summary: '以竹为主食的熊科动物，中国特有种，活化石。', fact: '一天要吃 12–16 小时竹子。' }),
      animal({ id: 'amur-tiger', name: '东北虎', nameEn: 'Amur Tiger', scientificName: 'Panthera tigris altaica', category: 'mammal', diet: 'carnivore', activity: '独居、晨昏', sub: '长白山、锡霍特山', range: '中国东北、俄罗斯远东温带针叶林', size: '雄性体长可达 3.7 m（含尾）', lifespan: '野生约 10–15 年', status: 'EN 濒危', shape: 'quad', color: '#e0a040', summary: '现存体型最大的虎亚种，喜在雪林中捕食。', fact: '野生种群仅约 500–600 只。' }),
      animal({ id: 'asian-elephant', name: '亚洲象', nameEn: 'Asian Elephant', scientificName: 'Elephas maximus', category: 'mammal', diet: 'herbivore', activity: '群居、昼行', sub: '云南南部、西双版纳', range: '南亚、东南亚热带雨林和季风林', size: '肩高约 2.5–3 m', lifespan: '约 60 年', status: 'EN 濒危', shape: 'quad', color: '#998a7a', summary: '现存两种象之一，雌象通常没有长象牙。', fact: '是印度国兽。' }),
      animal({ id: 'snow-leopard', name: '雪豹', nameEn: 'Snow Leopard', scientificName: 'Panthera uncia', category: 'mammal', diet: 'carnivore', activity: '独居、晨昏', sub: '青藏高原、帕米尔高原', range: '中亚高山地带', size: '体长约 1–1.3 m', lifespan: '野生约 10–12 年', status: 'VU 易危', shape: 'quad', color: '#d5d8de', summary: '高山岩壁上的独居猫科，以岩羊等有蹄类为食。', fact: '长尾帮助在陡坡上保持平衡。' }),
      animal({ id: 'bengal-tiger', name: '孟加拉虎', nameEn: 'Bengal Tiger', scientificName: 'Panthera tigris tigris', category: 'mammal', diet: 'carnivore', activity: '独居、晨昏', sub: '孙德尔本斯红树林', range: '印度、孟加拉国的热带森林', size: '雄性体长约 2.9–3.9 m', lifespan: '野生约 8–10 年', status: 'EN 濒危', shape: 'quad', color: '#d07a30', summary: '数量最多的虎亚种，但仍面临栖息地丧失。', fact: '孙德尔本斯的老虎会游泳并捕食鱼类。' }),
      animal({ id: 'golden-snub-nosed', name: '金丝猴', nameEn: 'Golden Snub-nosed Monkey', scientificName: 'Rhinopithecus roxellana', category: 'mammal', diet: 'herbivore', activity: '群居、树栖', sub: '神农架、梵净山', range: '中国陕西、甘肃、湖北的温带森林', size: '体长约 51–83 cm', lifespan: '约 20–25 年', status: 'EN 濒危', shape: 'quad', color: '#d4a855', summary: '中国特有的珍稀灵长类，身披金色长毛。', fact: '能在海拔 3000m 以上的雪山森林生活。' }),
      animal({ id: 'red-crowned-crane', name: '丹顶鹤', nameEn: 'Red-crowned Crane', scientificName: 'Grus japonensis', category: 'bird', diet: 'omnivore', activity: '群居、迁徙', sub: '扎龙湿地', range: '中国东北、日本北海道繁殖，长江中下游越冬', size: '身高约 1.5 m', lifespan: '约 30 年', status: 'EN 濒危', shape: 'bird', color: '#f7f7f7', summary: '头顶有鲜红色皮肤的大型涉禽，东亚文化中的瑞兽。', fact: '全球野生种群仅约 2500 只。' }),
      animal({ id: 'bharal', name: '岩羊', nameEn: 'Blue Sheep', scientificName: 'Pseudois nayaur', category: 'mammal', diet: 'herbivore', activity: '群居', sub: '喜马拉雅高海拔', range: '中国西部、尼泊尔、印度高山', size: '肩高约 70–90 cm', lifespan: '约 15 年', status: 'LC 无危', shape: 'quad', color: '#9a8b78', summary: '蓝灰色的山羊，能在近乎垂直的岩壁行走。', fact: '是雪豹的主要猎物之一。' }),
      animal({ id: 'clouded-leopard', name: '云豹', nameEn: 'Clouded Leopard', scientificName: 'Neofelis nebulosa', category: 'mammal', diet: 'carnivore', activity: '独居、树栖', sub: '云南、东南亚雨林', range: '中国南部到印度尼西亚的热带森林', size: '体长约 70–108 cm', lifespan: '野生约 11 年', status: 'VU 易危', shape: 'quad', color: '#a89060', summary: '树栖性最强的猫科之一，斑纹如云朵。', fact: '能头朝下从树上爬下来。' }),
      animal({ id: 'takin', name: '扭角羚', nameEn: 'Takin', scientificName: 'Budorcas taxicolor', category: 'mammal', diet: 'herbivore', activity: '群居', sub: '横断山脉', range: '中国西部和东南亚高山森林', size: '肩高约 1 m', lifespan: '约 15 年', status: 'VU 易危', shape: 'quad', color: '#f0c080', summary: '传说中"六不像"的大型有蹄类，角呈扭转状。', fact: '中国国家一级保护动物。' }),
      animal({ id: 'tibetan-antelope', name: '藏羚羊', nameEn: 'Tibetan Antelope', scientificName: 'Pantholops hodgsonii', category: 'mammal', diet: 'herbivore', activity: '群居、迁徙', sub: '可可西里、羌塘', range: '青藏高原高寒草原', size: '肩高约 80 cm', lifespan: '约 10 年', status: 'NT 近危', shape: 'quad', color: '#d8c8a8', summary: '青藏高原特有的有蹄类，雄性长着细长笔直的角。', fact: '每年夏季雌羊会长途迁徙到产羔地。' }),
      animal({ id: 'red-panda', name: '小熊猫', nameEn: 'Red Panda', scientificName: 'Ailurus fulgens', category: 'mammal', diet: 'herbivore', activity: '独居、树栖', sub: '喜马拉雅东段', range: '中国西南、尼泊尔、不丹的竹林', size: '体长约 50–64 cm', lifespan: '约 12 年', status: 'EN 濒危', shape: 'quad', color: '#c0561e', summary: '红褐色的小型食肉目，主食竹子。', fact: '尾巴有环纹，在树上行走时用来保持平衡。' })
    ]
  }),
  continent({
    id: 'africa',
    en: 'AFRICA',
    name: '非洲',
    emoji: '🦁',
    summary: '人类起源地，热带草原上奔跑着地球上最壮观的大型动物群。撒哈拉沙漠以北与以南是截然不同的两个世界。',
    terrain: ['撒哈拉沙漠（世界最大沙漠，约 910 万平方公里）', '东非高原（平均海拔 1200m，非洲屋脊埃塞俄比亚高原在此）', '刚果盆地（世界最大热带雨林之一）', '乞力马扎罗山（非洲最高峰 5895m）', '尼罗河谷地（非洲母亲河，全长 6670km）', '好望角（非洲大陆最南端）', '东非大裂谷（世界最长裂谷，绵延 6000km）'],
    climate: ['热带草原气候（萨瓦纳，有明显旱季雨季）', '热带雨林气候（刚果盆地，终年高温多雨）', '热带沙漠气候（撒哈拉，极度干旱）', '地中海气候（北非沿海、好望角附近）', '热带高山气候（乞力马扎罗山，山顶有冰川）'],
    color: '#c4a15a',
    fog: '#3a2a14',
    ground: '#8a6a32',
    lat: 5,
    lon: 20,
    animals: [
      animal({ id: 'african-lion', name: '非洲狮', nameEn: 'African Lion', scientificName: 'Panthera leo', category: 'mammal', diet: 'carnivore', activity: '群居、多在清晨和夜间活动', sub: '塞伦盖蒂草原', range: '撒哈拉以南非洲的零散种群', size: '雄狮体重约 150–250 kg', lifespan: '野生约 10–14 年', status: 'VU 易危', shape: 'quad', color: '#c48a3a', summary: '草原上的群居猫科动物，雌狮承担主要捕猎。', fact: '狮群通常由有亲缘关系的雌狮组成。' }),
      animal({ id: 'african-elephant', name: '非洲象', nameEn: 'African Savanna Elephant', scientificName: 'Loxodonta africana', category: 'mammal', diet: 'herbivore', activity: '群居、昼行', sub: '马赛马拉', range: '非洲东部和南部草原', size: '肩高约 3–4 m', lifespan: '约 60–70 年', status: 'EN 濒危', shape: 'quad', color: '#8d8a84', summary: '现存最大的陆生动物，家族群由雌象带领。', fact: '象鼻有数万块肌肉，可取食和喝水。' }),
      animal({ id: 'giraffe', name: '长颈鹿', nameEn: 'Giraffe', scientificName: 'Giraffa camelopardalis', category: 'mammal', diet: 'herbivore', activity: '群居、昼行', sub: '稀树草原', range: '非洲稀树草原', size: '身高约 4.3–5.7 m', lifespan: '野生约 25 年', status: 'VU 易危', shape: 'tall', color: '#d7a15a', summary: '最高的陆生动物，以树冠叶片为食。', fact: '颈部和人类一样是七节颈椎，只是每节很长。' }),
      animal({ id: 'plains-zebra', name: '平原斑马', nameEn: 'Plains Zebra', scientificName: 'Equus quagga', category: 'mammal', diet: 'herbivore', activity: '群居、昼行', sub: '草地', range: '非洲东部和南部', size: '肩高约 1.2–1.4 m', lifespan: '约 20–25 年', status: 'NT 近危', shape: 'quad', color: '#f2f2f2', summary: '条纹可能帮助混淆捕食者视线和调节体温。', fact: '每匹斑马的条纹图案都不相同。' }),
      animal({ id: 'cheetah', name: '猎豹', nameEn: 'Cheetah', scientificName: 'Acinonyx jubatus', category: 'mammal', diet: 'carnivore', activity: '昼行、多独居', sub: '草地', range: '非洲东部和南部', size: '体长约 1.1–1.5 m', lifespan: '野生约 10–12 年', status: 'VU 易危', shape: 'quad', color: '#e0b15a', summary: '陆地上短距离冲刺最快的动物。', fact: '爪子更像跑鞋，不能完全缩回。' }),
      animal({ id: 'spotted-hyena', name: '斑鬣狗', nameEn: 'Spotted Hyena', scientificName: 'Crocuta crocuta', category: 'mammal', diet: 'carnivore', activity: '群居、夜行', sub: '稀树草原', range: '撒哈拉以南非洲', size: '肩高约 70–90 cm', lifespan: '野生约 12–25 年', status: 'LC 无危', shape: 'quad', color: '#a89068', summary: '既捕猎也食腐，氏族由雌性主导。', fact: '咬合力很强，能咬碎骨头。' }),
      animal({ id: 'mountain-gorilla', name: '山地大猩猩', nameEn: 'Mountain Gorilla', scientificName: 'Gorilla beringei beringei', category: 'mammal', diet: 'herbivore', activity: '群居、昼行', sub: '维龙加山脉', range: '卢旺达、乌干达、刚果东部的山地森林', size: '雄性身高约 1.7–1.9 m', lifespan: '野生约 35–40 年', status: 'EN 濒危', shape: 'quad', color: '#2a2a2a', summary: '现存最大的灵长类，性格温和的素食者。', fact: '全世界仅约 1000 只野生个体。' }),
      animal({ id: 'common-chimp', name: '黑猩猩', nameEn: 'Common Chimpanzee', scientificName: 'Pan troglodytes', category: 'mammal', diet: 'omnivore', activity: '群居、树栖', sub: '西非和中非雨林', range: '非洲西部到中部的雨林', size: '体长约 63–94 cm', lifespan: '野生约 40–50 年', status: 'EN 濒危', shape: 'quad', color: '#3a3a3a', summary: '与人类亲缘关系最近的灵长类，会使用工具。', fact: '种群数量在 30 年间减少了约 70%。' }),
      animal({ id: 'hippopotamus', name: '河马', nameEn: 'Hippopotamus', scientificName: 'Hippopotamus amphibius', category: 'mammal', diet: 'herbivore', activity: '群居、夜行觅食', sub: '河流和湖泊', range: '撒哈拉以南非洲的淡水水域', size: '肩高约 1.5 m', lifespan: '野生约 40 年', status: 'VU 易危', shape: 'quad', color: '#7a6a5a', summary: '半水生的大型偶蹄类，白天泡在水里，晚上上岸吃草。', fact: '是非洲最危险的动物之一。' }),
      animal({ id: 'rhino-black', name: '黑犀牛', nameEn: 'Black Rhinoceros', scientificName: 'Diceros bicornis', category: 'mammal', diet: 'herbivore', activity: '独居或母子', sub: '稀树草原和灌木丛', range: '东非和南部非洲', size: '体长约 3.7–3.8 m', lifespan: '野生约 35–50 年', status: 'CR 极危', shape: 'quad', color: '#2a2a2a', summary: '双角犀牛，用嘴咬食灌木。', fact: '过去 60 年种群减少了约 98%。' }),
      animal({ id: 'ostrich', name: '非洲鸵鸟', nameEn: 'Common Ostrich', scientificName: 'Struthio camelus', category: 'bird', diet: 'omnivore', activity: '群居', sub: '稀树草原和沙漠', range: '非洲撒哈拉以南的开阔地带', size: '身高约 2.1–2.8 m', lifespan: '约 30–40 年', status: 'LC 无危', shape: 'bird', color: '#1a1a1a', summary: '现存最大的鸟类，不能飞但奔跑极快。', fact: '卵是鸟类中最大的，重量约 1.4 kg。' }),
      animal({ id: 'nile-croc', name: '尼罗鳄', nameEn: 'Nile Crocodile', scientificName: 'Crocodylus niloticus', category: 'reptile', diet: 'carnivore', activity: '伏击', sub: '河流', range: '非洲河流与湖泊', size: '体长通常 3.5–5 m', lifespan: '约 70–100 年', status: 'LC 无危', shape: 'snake', color: '#5c6a3a', summary: '大型鳄类，在水边伏击猎物。', fact: '可以长时间潜伏，只露出眼睛和鼻孔。' }),
      animal({ id: 'savanna-baboon', name: '草原狒狒', nameEn: 'Savanna Baboon', scientificName: 'Papio cynocephalus', category: 'mammal', diet: 'omnivore', activity: '群居、昼行', sub: '稀树草原', range: '东非和南部非洲', size: '体长约 50–85 cm', lifespan: '约 15–20 年', status: 'LC 无危', shape: 'quad', color: '#c4a882', summary: '生活在地面的大型猴子，群居有复杂社会结构。', fact: '晚上爬到树上睡觉以躲避捕食者。' }),
      animal({ id: 'african-wild-dog', name: '非洲野犬', nameEn: 'African Wild Dog', scientificName: 'Lycaon pictus', category: 'mammal', diet: 'carnivore', activity: '群居、晨昏', sub: '奥卡万戈、塞伦盖蒂', range: '撒哈拉以南非洲的稀树草原', size: '肩高约 60–75 cm', lifespan: '野生约 10 年', status: 'EN 濒危', shape: 'quad', color: '#c46a2a', summary: '身披三色斑块的群居猎手，捕猎成功率很高。', fact: '每只个体的斑纹都独一无二。' }),
      animal({ id: 'warthog', name: '疣猪', nameEn: 'Warthog', scientificName: 'Phacochoerus africanus', category: 'mammal', diet: 'herbivore', activity: '群居、昼行', sub: '稀树草原', range: '撒哈拉以南非洲', size: '肩高约 65–85 cm', lifespan: '约 15 年', status: 'LC 无危', shape: 'quad', color: '#7a6a58', summary: '脸上长着疣和獠牙的野猪，奔跑速度很快。', fact: '常倒退着钻进洞穴躲避捕食者。' })
    ]
  }),
  continent({
    id: 'europe',
    en: 'EUROPE',
    name: '欧洲',
    emoji: '🦅',
    summary: '面积最小的大洲之一，但地形和气候多样性丰富——从地中海的阳光海岸到北欧的极光苔原，从阿尔卑斯的雪峰到波罗的海的海岛。',
    terrain: ['阿尔卑斯山脉（欧洲屋脊，勃朗峰 4808m）', '北欧平原（欧洲最大平原，波德平原延伸至此）', '斯堪的纳维亚山脉（横跨挪威、瑞典）', '巴尔干半岛（多山的半岛，喀斯特地貌发育）', '地中海沿岸（众多小岛和半岛）', '伏尔加河（欧洲最长河流，3530km）'],
    climate: ['温带海洋性气候（西欧、不列颠群岛，终年温和湿润）', '温带大陆性气候（东欧，冬寒夏暖）', '地中海气候（南欧，夏干冬湿）', '极地气候（斯瓦尔巴群岛，终年严寒）', '高山气候（阿尔卑斯山，海拔垂直变化）'],
    color: '#8aa8b8',
    fog: '#152028',
    ground: '#4a5a64',
    lat: 52,
    lon: 15,
    animals: [
      animal({ id: 'european-brown-bear', name: '欧洲棕熊', nameEn: 'European Brown Bear', scientificName: 'Ursus arctos arctos', category: 'mammal', diet: 'omnivore', activity: '独居、季节性冬眠', sub: '喀尔巴阡山、阿尔卑斯山', range: '斯堪的纳维亚、东欧山地、巴尔干', size: '体重约 80–400 kg', lifespan: '野生约 25–30 年', status: 'LC 无危', shape: 'quad', color: '#6a4a28', summary: '欧洲现存最大的陆地食肉动物。', fact: '主要吃浆果、坚果和鱼类。' }),
      animal({ id: 'european-wolf', name: '灰狼', nameEn: 'Gray Wolf', scientificName: 'Canis lupus', category: 'mammal', diet: 'carnivore', activity: '群居', sub: '喀尔巴阡山森林', range: '东欧、伊比利亚、意大利、斯堪的纳维亚', size: '体长约 1–1.6 m', lifespan: '野生约 6–8 年', status: 'LC 无危', shape: 'quad', color: '#9a9a9a', summary: '以家庭群协作捕猎有蹄类。', fact: '嚎叫用来联络和宣示领地。' }),
      animal({ id: 'red-fox', name: '赤狐', nameEn: 'Red Fox', scientificName: 'Vulpes vulpes', category: 'mammal', diet: 'omnivore', activity: '多夜行、独居', sub: '落叶林和农田', range: '欧亚大陆、北非和北美', size: '体长约 45–90 cm', lifespan: '野生约 3–5 年', status: 'LC 无危', shape: 'quad', color: '#d06a2a', summary: '适应力很强的中型犬科动物。', fact: '尾巴帮助平衡和保暖。' }),
      animal({ id: 'red-deer', name: '马鹿', nameEn: 'Red Deer', scientificName: 'Cervus elaphus', category: 'mammal', diet: 'herbivore', activity: '群居、晨昏', sub: '温带森林', range: '欧洲、西亚和中亚', size: '肩高约 1.1–1.5 m', lifespan: '约 10–15 年', status: 'LC 无危', shape: 'quad', color: '#8a5a32', summary: '雄鹿在繁殖季会鸣叫并角斗。', fact: '角每年脱落并重新生长。' }),
      animal({ id: 'wild-boar', name: '野猪', nameEn: 'Wild Boar', scientificName: 'Sus scrofa', category: 'mammal', diet: 'omnivore', activity: '群居、夜行', sub: '落叶林', range: '欧亚大陆和北非', size: '体长约 0.9–2 m', lifespan: '约 10–14 年', status: 'LC 无危', shape: 'quad', color: '#5c4636', summary: '用吻部拱土寻找根茎和昆虫。', fact: '是家猪的野生祖先。' }),
      animal({ id: 'eurasian-eagle-owl', name: '雕鸮', nameEn: 'Eurasian Eagle-Owl', scientificName: 'Bubo bubo', category: 'bird', diet: 'carnivore', activity: '夜行', sub: '针叶林和山地', range: '欧洲和亚洲山地与森林', size: '体长约 60–75 cm', lifespan: '野生约 20 年', status: 'LC 无危', shape: 'bird', color: '#6a5344', summary: '大型猫头鹰，捕食鼠类、鸟类和小型兽类。', fact: '耳羽是羽毛，不是耳朵。' }),
      animal({ id: 'golden-eagle', name: '金雕', nameEn: 'Golden Eagle', scientificName: 'Aquila chrysaetos', category: 'bird', diet: 'carnivore', activity: '昼行、独居或成对', sub: '山地', range: '北半球山地', size: '翼展约 1.8–2.3 m', lifespan: '野生约 20–30 年', status: 'LC 无危', shape: 'bird', color: '#8a6230', summary: '大型猛禽，在山地上升气流中滑翔。', fact: '巢可以连续使用很多年。' }),
      animal({ id: 'mountain-hare', name: '雪兔', nameEn: 'Mountain Hare', scientificName: 'Lepus timidus', category: 'mammal', diet: 'herbivore', activity: '晨昏活跃', sub: '阿尔卑斯、比利牛斯山', range: '北欧、中欧山地和西伯利亚', size: '体长约 45–65 cm', lifespan: '野生约 3–4 年', status: 'LC 无危', shape: 'quad', color: '#f7f7f7', summary: '冬季毛色变白以躲避捕食者。', fact: '不会挖洞，依靠伪装躲避。' }),
      animal({ id: 'eurasian-beaver', name: '欧亚河狸', nameEn: 'Eurasian Beaver', scientificName: 'Castor fiber', category: 'mammal', diet: 'herbivore', activity: '夜行', sub: '河流和湖泊', range: '欧洲和亚洲温带水域', size: '体长约 73–107 cm', lifespan: '约 25 年', status: 'LC 无危', shape: 'quad', color: '#7a5a3a', summary: '修筑水坝改变湿地环境的"生态工程师"。', fact: '在水中能用尾巴快速转向。' }),
      animal({ id: 'mediterranean-monk', name: '地中海僧海豹', nameEn: 'Mediterranean Monk Seal', scientificName: 'Monachus monachus', category: 'mammal', diet: 'carnivore', activity: '群居', sub: '爱琴海和亚得里亚海', range: '地中海和东大西洋岛屿', size: '体长约 2.5–3 m', lifespan: '约 30 年', status: 'CR 极危', shape: 'whale', color: '#5a6a7a', summary: '世界上最濒危的海洋哺乳动物之一。', fact: '野生种群仅剩约 700 只。' }),
      animal({ id: 'eurasian-lynx', name: '猞猁', nameEn: 'Eurasian Lynx', scientificName: 'Lynx lynx', category: 'mammal', diet: 'carnivore', activity: '独居、夜行', sub: '斯堪的纳维亚、喀尔巴阡', range: '欧洲和西伯利亚森林', size: '体长约 80–130 cm', lifespan: '野生约 15 年', status: 'LC 无危', shape: 'quad', color: '#b09070', summary: '耳尖有黑色簇毛的中型猫科，善攀爬也会游泳。', fact: '脚掌宽大，像雪鞋一样在雪地上行走。' }),
      animal({ id: 'alpine-ibex', name: '阿尔卑斯羱羊', nameEn: 'Alpine Ibex', scientificName: 'Capra ibex', category: 'mammal', diet: 'herbivore', activity: '群居', sub: '阿尔卑斯山', range: '欧洲高山岩壁', size: '肩高约 90 cm', lifespan: '约 15 年', status: 'LC 无危', shape: 'quad', color: '#a89878', summary: '雄性长着粗大的弯角，能在陡峭岩壁上行走。', fact: '能攀上近乎垂直的水坝去舔食盐分。' })
    ]
  }),
  continent({
    id: 'north-america',
    en: 'NORTH AMERICA',
    name: '北美洲',
    emoji: '🦅',
    summary: '落基山脉纵贯南北，大平原一望无际，五大湖是地球上最大的淡水湖群。从阿拉斯加的冰原到墨西哥的热带雨林，动物区系复杂多样。',
    terrain: ['落基山脉（北美洲脊梁，绵延 4800km）', '阿巴拉契亚山脉（古老的褶皱山脉）', '大平原（世界最广阔的平原之一）', '五大湖（苏必利尔湖、密歇根湖、休伦湖、伊利湖、安大略湖）', '大峡谷（科罗拉多河切割出的壮丽峡谷）', '阿拉斯加冰原（北美洲最大冰川群）', '死亡谷（北美最低点，-86m）'],
    climate: ['温带大陆性气候（美国中部大平原，冬寒夏热）', '亚热带湿润气候（美国东南部，温暖湿润）', '极地气候（阿拉斯加北部、格陵兰岛）', '地中海气候（加州沿海，夏干冬湿）', '热带沙漠气候（美国西南部、墨西哥北部）', '寒带针极气候（加拿大北部、阿拉斯加）'],
    color: '#a89070',
    fog: '#221a12',
    ground: '#8a6a48',
    lat: 45,
    lon: -100,
    animals: [
      animal({ id: 'grizzly-bear', name: '棕熊（北美灰熊）', nameEn: 'Brown Bear / Grizzly', scientificName: 'Ursus arctos horribilis', category: 'mammal', diet: 'omnivore', activity: '独居、季节性冬眠', sub: '黄石公园、阿拉斯加', range: '阿拉斯加、加拿大西部、美国西北部', size: '雄性体重可达 270–450 kg', lifespan: '野生约 20–25 年', status: 'LC 无危', shape: 'quad', color: '#8a5a28', summary: '北美最强大的陆地食肉动物之一。', fact: '主要靠吃鲑鱼和浆果积累脂肪。' }),
      animal({ id: 'american-bison', name: '美洲野牛', nameEn: 'American Bison', scientificName: 'Bison bison', category: 'mammal', diet: 'herbivore', activity: '群居、迁徙', sub: '大平原', range: '北美草原，现在主要在保护区', size: '雄性体重约 450–1000 kg', lifespan: '约 15–25 年', status: 'NT 近危', shape: 'quad', color: '#3a2a1a', summary: '曾经有数千万头的草原霸主，现在仅几千头野生。', fact: '美国国兽。' }),
      animal({ id: 'gray-wolf-na', name: '灰狼', nameEn: 'Gray Wolf', scientificName: 'Canis lupus', category: 'mammal', diet: 'carnivore', activity: '群居', sub: '黄石、阿拉斯加', range: '阿拉斯加、加拿大、美国北部', size: '体长约 1–1.6 m', lifespan: '野生约 6–8 年', status: 'LC 无危', shape: 'quad', color: '#8a8e92', summary: '黄石公园重新引入后，恢复了生态平衡。', fact: '是家犬的野生祖先。' }),
      animal({ id: 'mountain-lion', name: '美洲狮', nameEn: 'Mountain Lion', scientificName: 'Puma concolor', category: 'mammal', diet: 'carnivore', activity: '独居、晨昏', sub: '落基山、安第斯山', range: '加拿大到南美南部的广阔区域', size: '体长约 1.5–2.75 m', lifespan: '野生约 8–13 年', status: 'LC 无危', shape: 'quad', color: '#c4a87a', summary: '美洲分布最广的大型猫科。', fact: '能跳跃 6 米高。' }),
      animal({ id: 'moose', name: '驼鹿', nameEn: 'Moose', scientificName: 'Alces alces', category: 'mammal', diet: 'herbivore', activity: '独居或母子', sub: '北方森林、沼泽', range: '阿拉斯加、加拿大、美国北部', size: '肩高约 1.7–2.3 m', lifespan: '野生约 15–20 年', status: 'LC 无危', shape: 'quad', color: '#6a5230', summary: '现存最大的鹿科动物。', fact: '游泳能力很强，能在水下 6 米觅食。' }),
      animal({ id: 'bald-eagle', name: '白头海雕', nameEn: 'Bald Eagle', scientificName: 'Haliaeetus leucocephalus', category: 'bird', diet: 'carnivore', activity: '昼行、成对', sub: '五大湖沿岸、阿拉斯加', range: '加拿大、美国全境', size: '翼展约 1.8–2.3 m', lifespan: '野生约 20–30 年', status: 'LC 无危', shape: 'bird', color: '#1a1a1a', summary: '美国的国鸟和象征，以鱼为主食。', fact: '曾经濒临灭绝，现在恢复良好。' }),
      animal({ id: 'raccoon', name: '浣熊', nameEn: 'Raccoon', scientificName: 'Procyon lotor', category: 'mammal', diet: 'omnivore', activity: '夜行', sub: '森林、城市', range: '加拿大南部、美国、墨西哥', size: '体长约 40–70 cm', lifespan: '野生约 2–3 年', status: 'LC 无危', shape: 'quad', color: '#8a8a8a', summary: '戴着"黑眼罩"的杂食动物，很聪明。', fact: '前爪灵巧，能打开瓶盖。' }),
      animal({ id: 'pronghorn', name: '叉角羚', nameEn: 'Pronghorn', scientificName: 'Antilocapra americana', category: 'mammal', diet: 'herbivore', activity: '群居', sub: '大平原、沙漠', range: '北美西部开阔地带', size: '肩高约 80–105 cm', lifespan: '野生约 7–10 年', status: 'LC 无危', shape: 'quad', color: '#e6c878', summary: '北美最古老的有蹄类之一，奔跑速度极快。', fact: '是西半球跑得最快的陆地动物。' }),
      animal({ id: 'manatee', name: '北美海牛', nameEn: 'West Indian Manatee', scientificName: 'Trichechus manatus', category: 'mammal', diet: 'herbivore', activity: '独居或小群', sub: '佛罗里达浅海和河流', range: '美国东南部、加勒比海、墨西哥湾', size: '体长约 3–4 m', lifespan: '约 50–60 年', status: 'VU 易危', shape: 'whale', color: '#7a7060', summary: '以海草为主食的大型水生哺乳动物。', fact: '性格温和，被称为"海中牛"。' }),
      animal({ id: 'arctic-fox-na', name: '北极狐', nameEn: 'Arctic Fox', scientificName: 'Vulpes lagopus', category: 'mammal', diet: 'omnivore', activity: '独居或家族', sub: '阿拉斯加、加拿大北部', range: '北极苔原', size: '体长约 50–75 cm', lifespan: '约 3–6 年', status: 'LC 无危', shape: 'quad', color: '#f7f7f7', summary: '冬季毛色变白，能在严寒中生活。', fact: '尾巴比身体更有助于保暖。' }),
      animal({ id: 'coyote', name: '郊狼', nameEn: 'Coyote', scientificName: 'Canis latrans', category: 'mammal', diet: 'omnivore', activity: '晨昏、适应力强', sub: '北美草原与城市边缘', range: '北美大陆', size: '体长约 75–100 cm', lifespan: '野生约 10 年', status: 'LC 无危', shape: 'quad', color: '#a89a7a', summary: '适应力极强的犬科，城市边缘也常见。', fact: '会与狼和家犬杂交。' }),
      animal({ id: 'american-black-bear', name: '美洲黑熊', nameEn: 'American Black Bear', scientificName: 'Ursus americanus', category: 'mammal', diet: 'omnivore', activity: '独居、晨昏', sub: '落基山脉、阿巴拉契亚', range: '北美洲森林', size: '体长约 1.3–1.9 m', lifespan: '约 20 年', status: 'LC 无危', shape: 'quad', color: '#2a2420', summary: '北美最常见的大型熊类，善爬树和游泳。', fact: '冬眠时心率可从每分钟 40 次降到 8 次。' })
    ]
  }),
  continent({
    id: 'south-america',
    en: 'SOUTH AMERICA',
    name: '南美洲',
    emoji: '🦜',
    summary: '亚马逊雨林是地球之肺，安第斯山脉贯穿大陆西部。这里的动物大多是新热带界特有——有袋类、美洲豹、巨嘴鸟，与其他大陆截然不同。',
    terrain: ['亚马逊平原（世界最大热带雨林，约 550 万平方公里）', '安第斯山脉（世界最长山脉，绵延 8900km）', '巴西高原（世界最大高原之一）', '加拉帕戈斯群岛（达尔文进化论圣地）', '的喀喀湖（世界海拔最高的淡水湖之一）', '伊瓜苏瀑布（世界最壮观瀑布群之一）'],
    climate: ['热带雨林气候（亚马逊盆地，终年高温多雨）', '热带草原气候（巴西高原南部）', '地中海气候（智利中部）', '温带海洋性气候（智利南部、阿根廷南部）', '高山气候（安第斯山脉，气温从热带到极地）', '热带沙漠气候（智利北部阿塔卡马沙漠，世界最干）'],
    color: '#2f7a45',
    fog: '#0a2014',
    ground: '#1a4528',
    lat: -15,
    lon: -55,
    animals: [
      animal({ id: 'jaguar', name: '美洲豹', nameEn: 'Jaguar', scientificName: 'Panthera onca', category: 'mammal', diet: 'carnivore', activity: '独居、晨昏', sub: '亚马逊雨林', range: '中美洲到亚马孙', size: '体长约 1.1–1.8 m', lifespan: '野生约 12–15 年', status: 'NT 近危', shape: 'quad', color: '#e0b04a', summary: '美洲最大的猫科动物，喜在水边伏击。', fact: '咬合力足以咬穿龟甲。' }),
      animal({ id: 'brown-throated-sloth', name: '褐喉树懒', nameEn: 'Brown-throated Sloth', scientificName: 'Bradypus variegatus', category: 'mammal', diet: 'herbivore', activity: '独居、树栖', sub: '林冠层', range: '中美洲和南美洲北部', size: '体长约 40–70 cm', lifespan: '约 20–30 年', status: 'LC 无危', shape: 'round', color: '#8a7a55', summary: '动作极慢，以树叶为食。', fact: '毛发上常有绿藻，有助于隐蔽。' }),
      animal({ id: 'squirrel-monkey', name: '松鼠猴', nameEn: 'Common Squirrel Monkey', scientificName: 'Saimiri sciureus', category: 'mammal', diet: 'omnivore', activity: '群居、昼行', sub: '林冠层', range: '亚马孙雨林', size: '体长约 25–35 cm', lifespan: '约 15–20 年', status: 'LC 无危', shape: 'quad', color: '#e6c36a', summary: '小型灵长类，在林冠中成群觅食果实和昆虫。', fact: '尾巴不能卷握，主要用来平衡。' }),
      animal({ id: 'toco-toucan', name: '巨嘴鸟', nameEn: 'Toco Toucan', scientificName: 'Ramphastos toco', category: 'bird', diet: 'omnivore', activity: '昼行、树栖', sub: '林冠层', range: '南美洲中部和东部林地', size: '体长约 55–65 cm', lifespan: '约 15–20 年', status: 'LC 无危', shape: 'bird', color: '#f2a01e', summary: '大嘴用于取食果实和调节体温。', fact: '喙虽大，但是中空的，并不沉重。' }),
      animal({ id: 'red-eyed-tree-frog', name: '红眼树蛙', nameEn: 'Red-eyed Tree Frog', scientificName: 'Agalychnis callidryas', category: 'amphibian', diet: 'carnivore', activity: '夜行、树栖', sub: '林下层', range: '中美洲雨林', size: '体长约 5–7 cm', lifespan: '约 5 年', status: 'LC 无危', shape: 'round', color: '#3aaa4a', summary: '夜间活动的树蛙，以昆虫为食。', fact: '突然睁开红眼可以吓退捕食者。' }),
      animal({ id: 'capybara', name: '水豚', nameEn: 'Capybara', scientificName: 'Hydrochoerus hydrochaeris', category: 'mammal', diet: 'herbivore', activity: '群居、半水生', sub: '沼泽', range: '南美洲湿地', size: '体长约 1–1.3 m', lifespan: '约 8–10 年', status: 'LC 无危', shape: 'quad', color: '#a07848', summary: '最大的啮齿动物，喜欢待在水边。', fact: '脚趾有蹼，便于游泳。' }),
      animal({ id: 'greater-rhea', name: '大美洲鸵', nameEn: 'Greater Rhea', scientificName: 'Rhea americana', category: 'bird', diet: 'omnivore', activity: '群居', sub: '潘帕斯草原', range: '南美洲中部开阔草原', size: '身高约 1.2–1.8 m', lifespan: '约 15 年', status: 'NT 近危', shape: 'bird', color: '#b8b0a0', summary: '不能飞但奔跑迅速的大型鸟类。', fact: '一次能产 15–20 枚卵。' }),
      animal({ id: 'andean-condor', name: '安第斯神鹫', nameEn: 'Andean Condor', scientificName: 'Vultur gryphus', category: 'bird', diet: 'carnivore', activity: '昼行、独行', sub: '安第斯山脉', range: '南美洲西部高山', size: '翼展可达 3 m', lifespan: '约 60–70 年', status: 'VU 易危', shape: 'bird', color: '#2a2a2a', summary: '现存翼展最大的飞行鸟类，食腐。', fact: '能利用上升气流滑翔数小时而不拍翅。' }),
      animal({ id: 'poison-dart-frog', name: '箭毒蛙', nameEn: 'Poison Dart Frog', scientificName: 'Dendrobatidae', category: 'amphibian', diet: 'carnivore', activity: '昼行、树栖', sub: '雨林地面', range: '中美洲和南美北部雨林', size: '体长约 1.5–6 cm', lifespan: '约 3–15 年', status: 'LC 无危', shape: 'round', color: '#f0c030', summary: '颜色鲜艳，皮肤分泌神经性毒素。', fact: '原住民曾用它的毒涂在箭头上。' }),
      animal({ id: 'llama', name: '大羊驼', nameEn: 'Llama', scientificName: 'Lama glama', category: 'mammal', diet: 'herbivore', activity: '群居', sub: '安第斯高原', range: '安第斯山脉高原地带', size: '肩高约 1.7–1.8 m', lifespan: '约 15–25 年', status: 'NE 未评估', shape: 'quad', color: '#d8c8a8', summary: '南美驼科动物，能在高海拔地区背负重物。', fact: '性情温和，但被惹恼时会吐口水。' }),
      animal({ id: 'giant-anteater', name: '大食蚁兽', nameEn: 'Giant Anteater', scientificName: 'Myrmecophaga tridactyla', category: 'mammal', diet: 'insect', activity: '独居、昼行或夜行', sub: '稀树草原和雨林', range: '中美洲到南美南部', size: '体长约 1.8–2.4 m', lifespan: '约 14 年', status: 'VU 易危', shape: 'quad', color: '#c4a06a', summary: '用长舌头一天能吃掉 35000 只蚂蚁和白蚁。', fact: '爪子很长，能扒开白蚁丘。' }),
      animal({ id: 'scarlet-macaw', name: '绯红金刚鹦鹉', nameEn: 'Scarlet Macaw', scientificName: 'Ara macao', category: 'bird', diet: 'omnivore', activity: '群居、昼行', sub: '亚马孙雨林', range: '中美洲到南美亚马孙', size: '体长约 80–90 cm', lifespan: '约 50 年', status: 'LC 无危', shape: 'bird', color: '#d02a20', summary: '鲜红羽色配蓝黄飞羽的大型鹦鹉。', fact: '会结成终生伴侣，寿命很长。' }),
      animal({ id: 'spectacled-bear', name: '眼镜熊', nameEn: 'Spectacled Bear', scientificName: 'Tremarctos ornatus', category: 'mammal', diet: 'omnivore', activity: '独居、树栖', sub: '安第斯山云雾林', range: '南美洲安第斯山脉', size: '体长约 1.2–2 m', lifespan: '约 20 年', status: 'VU 易危', shape: 'quad', color: '#2a2420', summary: '南美洲唯一的熊类，眼周有浅色环纹。', fact: '是现存与已灭绝短面熊亲缘最近的熊类。' })
    ]
  }),
  continent({
    id: 'oceania',
    en: 'OCEANIA',
    name: '大洋洲',
    emoji: '🐨',
    summary: '世界上最小的大陆，但独特的有袋类动物让这里成为进化奇迹。袋鼠、考拉、鸭嘴兽，都是地球上独一份。',
    terrain: ['澳大利亚中部沙漠（维多利亚大沙漠、辛普森沙漠）', '大分水岭（澳大利亚东部山脉）', '大堡礁（世界最大珊瑚礁系统，绵延 2600km）', '新西兰南阿尔卑斯山（大洋洲最高峰库克山 3724m）', '巴布亚新几内亚高地（热带雨林覆盖的山脉）'],
    climate: ['热带沙漠气候（澳大利亚中部，极度干旱）', '热带草原气候（澳大利亚北部、巴布亚新几内亚）', '亚热带湿润气候（澳大利亚东南部）', '温带海洋性气候（新西兰，终年温和湿润）', '地中海气候（澳大利亚西南部、南部）', '热带雨林气候（巴布亚新几内亚低地）'],
    color: '#d4b478',
    fog: '#3a2a16',
    ground: '#a88a48',
    lat: -25,
    lon: 135,
    animals: [
      animal({ id: 'red-kangaroo', name: '红袋鼠', nameEn: 'Red Kangaroo', scientificName: 'Osphranter rufus', category: 'mammal', diet: 'herbivore', activity: '群居、晨昏', sub: '澳大利亚中部和内陆', range: '澳大利亚中部干旱草原和沙漠', size: '身高约 1.5–2 m', lifespan: '野生约 23 年', status: 'LC 无危', shape: 'quad', color: '#c47a40', summary: '现存最大的有袋动物，跳跃前进。', fact: '能跳过 9 米远、3 米高。' }),
      animal({ id: 'koala', name: '考拉', nameEn: 'Koala', scientificName: 'Phascolarctos cinereus', category: 'mammal', diet: 'herbivore', activity: '独居、夜行', sub: '澳大利亚东部树林', range: '澳大利亚东部尤加利树林', size: '体长约 60–85 cm', lifespan: '野生约 13–18 年', status: 'VU 易危', shape: 'round', color: '#8a8a8a', summary: '以尤加利叶为食的树栖有袋动物。', fact: '每天大部分时间在睡觉，因为尤加利叶营养低且含毒素。' }),
      animal({ id: 'platypus', name: '鸭嘴兽', nameEn: 'Platypus', scientificName: 'Ornithorhynchus anatinus', category: 'mammal', diet: 'carnivore', activity: '夜行、半水生', sub: '澳大利亚东部河流', range: '澳大利亚东部温带水域', size: '体长约 50–60 cm', lifespan: '约 17 年', status: 'NT 近危', shape: 'quad', color: '#7a5a3a', summary: '卵生、哺乳的单孔目动物，哺乳动物中的异类。', fact: '雄性后腿有刺，能注入毒素。' }),
      animal({ id: 'echidna', name: '针鼹', nameEn: 'Short-beaked Echidna', scientificName: 'Tachyglossus aculeatus', category: 'mammal', diet: 'carnivore', activity: '独居', sub: '澳大利亚全境', range: '澳大利亚和新几内亚', size: '体长约 30–45 cm', lifespan: '约 45–50 年', status: 'LC 无危', shape: 'quad', color: '#6a5238', summary: '有刺的卵生哺乳动物，吃蚂蚁和白蚁。', fact: '也是单孔目，和鸭嘴兽亲缘最近。' }),
      animal({ id: 'tasmanian-devil', name: '袋獾', nameEn: 'Tasmanian Devil', scientificName: 'Sarcophilus harrisii', category: 'mammal', diet: 'carnivore', activity: '独居、夜行', sub: '塔斯马尼亚丛林', range: '澳大利亚塔斯马尼亚岛', size: '体长约 50–80 cm', lifespan: '约 5–8 年', status: 'EN 濒危', shape: 'quad', color: '#1a1a1a', summary: '现存最大的有袋类食肉动物，叫声尖厉。', fact: '面临一种罕见的传染性癌症的威胁。' }),
      animal({ id: 'emu', name: '鸸鹋', nameEn: 'Emu', scientificName: 'Dromaius novaehollandiae', category: 'bird', diet: 'omnivore', activity: '群居', sub: '澳大利亚中部草原', range: '澳大利亚全境', size: '身高约 1.5–1.9 m', lifespan: '约 10 年', status: 'LC 无危', shape: 'bird', color: '#6a5238', summary: '现存第二大鸟类，能快速奔跑。', fact: '是澳大利亚国鸟，出现在国徽上。' }),
      animal({ id: 'kookaburra', name: '笑翠鸟', nameEn: 'Laughing Kookaburra', scientificName: 'Dacelo novaeguineae', category: 'bird', diet: 'carnivore', activity: '昼行、家族群居', sub: '澳大利亚东部树林', range: '澳大利亚东部和新几内亚', size: '体长约 40–45 cm', lifespan: '约 15–20 年', status: 'LC 无危', shape: 'bird', color: '#9a8a60', summary: '叫声像人在笑，捕食蛇、蜥蜴和小哺乳动物。', fact: '家族成员会一起抚养幼鸟。' }),
      animal({ id: 'frilled-lizard', name: '褶伞蜥', nameEn: 'Frilled Lizard', scientificName: 'Chlamydosaurus kingii', category: 'reptile', diet: 'carnivore', activity: '昼行、树栖', sub: '澳大利亚北部稀树草原', range: '澳大利亚北部和新几内亚南部', size: '体长约 80–90 cm', lifespan: '约 20 年', status: 'LC 无危', shape: 'snake', color: '#a89060', summary: '脖子上有大皮褶，遇到危险时展开吓唬敌人。', fact: '能用后腿快速奔跑。' }),
      animal({ id: 'giant-clam', name: '大砗磲', nameEn: 'Giant Clam', scientificName: 'Tridacna gigas', category: 'invertebrate', diet: 'omnivore', activity: '固定不动', sub: '大堡礁', range: '热带印度洋-太平洋珊瑚礁', size: '壳长可达 1.2 m', lifespan: '约 100 年', status: 'VU 易危', shape: 'round', color: '#3a6a8a', summary: '世界最大的双壳类软体动物，与虫黄藻共生。', fact: '能产生养殖珍珠。' }),
      animal({ id: 'tuatara', name: '楔齿蜥', nameEn: 'Tuatara', scientificName: 'Sphenodon punctatus', category: 'reptile', diet: 'carnivore', activity: '夜行', sub: '新西兰沿海小岛屿', range: '新西兰北方岛屿', size: '体长约 60–80 cm', lifespan: '约 100 年', status: 'EN 濒危', shape: 'snake', color: '#6a5a3a', summary: '仅存的喙头目爬行动物，被誉为"活化石"。', fact: '第三只眼（顶眼）在头顶感光。' }),
      animal({ id: 'wombat', name: '袋熊', nameEn: 'Common Wombat', scientificName: 'Vombatus ursinus', category: 'mammal', diet: 'herbivore', activity: '独居、夜行', sub: '塔斯马尼亚、澳洲东南', range: '澳大利亚东南部', size: '体长约 90–115 cm', lifespan: '约 15 年', status: 'LC 无危', shape: 'quad', color: '#8a7a62', summary: '矮壮的穴居有袋类，粪便是立方体的。', fact: '用门牙啃出地道，育儿袋朝后开口。' }),
      animal({ id: 'dingo', name: '澳洲野犬', nameEn: 'Dingo', scientificName: 'Canis dingo', category: 'mammal', diet: 'carnivore', activity: '群居或独居', sub: '澳大利亚内陆', range: '澳大利亚', size: '体长约 1.1–1.2 m', lifespan: '野生约 10 年', status: 'VU 易危', shape: 'quad', color: '#c8a878', summary: '澳洲的野生犬科，常单独或成对活动。', fact: '几乎不吠叫，多用嚎叫沟通。' })
    ]
  }),
  continent({
    id: 'antarctica',
    en: 'ANTARCTICA',
    name: '南极洲',
    emoji: '🐧',
    summary: '地球上最冷、最干、风最大的大陆。98% 被冰雪覆盖，是全球最大的淡水资源库。这里没有陆地哺乳动物，但海洋生物多样。',
    terrain: ['南极冰盖（世界最大冰盖，面积约 1400 万平方公里）', '南极高原（平均海拔 3000m 以上）', '东南极冰盖（更厚更古老）', '西南极冰盖（海洋性冰盖，更不稳定）', '罗斯海（南极最有生产力的海域）', '威德尔海', '文森峰（南极洲最高峰 4892m）'],
    climate: ['极地冰原气候（终年酷寒，年平均气温 -25°C，最低 -89.2°C）', '南极点是全球最冷的地方', '风力极强，平均风速 19 km/h，极端可达 320 km/h', '降水量极少，内陆近乎沙漠'],
    color: '#e0eaf0',
    fog: '#c8d8e0',
    ground: '#eaf0f5',
    lat: -85,
    lon: 0,
    animals: [
      animal({ id: 'emperor-penguin', name: '帝企鹅', nameEn: 'Emperor Penguin', scientificName: 'Aptenodytes forsteri', category: 'bird', diet: 'carnivore', activity: '群居、海中捕食', sub: '南极冰盖沿岸', range: '南极沿岸海域', size: '身高约 1.1–1.3 m', lifespan: '约 20 年', status: 'NT 近危', shape: 'bird', color: '#1d1d1d', summary: '最高的企鹅，在南极冰上繁殖。', fact: '不生活在北极。' }),
      animal({ id: 'adelie-penguin', name: '阿德利企鹅', nameEn: 'Adélie Penguin', scientificName: 'Pygoscelis adeliae', category: 'bird', diet: 'carnivore', activity: '群居', sub: '南极沿岸', range: '南极半岛周边海域', size: '体长约 46–75 cm', lifespan: '约 10–20 年', status: 'NT 近危', shape: 'bird', color: '#1a1a1a', summary: '体型较小的企鹅，主要吃磷虾。', fact: '用小石头筑巢。' }),
      animal({ id: 'weddell-seal', name: '韦德尔海豹', nameEn: 'Weddell Seal', scientificName: 'Leptonychotes weddellii', category: 'mammal', diet: 'carnivore', activity: '在冰下潜水', sub: '南极近岸冰区', range: '南极近岸冰区', size: '体长约 2.5–3.5 m', lifespan: '约 20 年', status: 'LC 无危', shape: 'whale', color: '#6a625c', summary: '能在南极冰层下长时间潜水。', fact: '用牙齿维持冰上的呼吸孔。' }),
      animal({ id: 'leopard-seal', name: '豹海豹', nameEn: 'Leopard Seal', scientificName: 'Hydrurga leptonyx', category: 'mammal', diet: 'carnivore', activity: '独居', sub: '南极冰缘', range: '南极和亚南极海域', size: '体长约 2.5–3.6 m', lifespan: '约 26 年', status: 'LC 无危', shape: 'whale', color: '#6a7a8a', summary: '企鹅和其他海豹的捕食者。', fact: '游泳速度很快。' }),
      animal({ id: 'wandering-albatross', name: '漂泊信天翁', nameEn: 'Wandering Albatross', scientificName: 'Diomedea exulans', category: 'bird', diet: 'carnivore', activity: '滑翔、远洋', sub: '南冰洋', range: '南冰洋和亚南极岛屿', size: '翼展可达 3.5 m', lifespan: '约 40–50 年', status: 'VU 易危', shape: 'bird', color: '#f7f7f7', summary: '现存翼展最大的飞行鸟类，能连续数天滑翔。', fact: '可以连续飞行环绕地球半圈而不着陆。' }),
      animal({ id: 'antarctic-krill', name: '南极磷虾', nameEn: 'Antarctic Krill', scientificName: 'Euphausia superba', category: 'invertebrate', diet: 'omnivore', activity: '大群聚集', sub: '南冰洋表层', range: '环绕南极的南冰洋', size: '体长约 4–6 cm', lifespan: '约 6–10 年', status: 'LC 无危', shape: 'round', color: '#f0b4b0', summary: '南极食物链的基础，支撑了几乎所有大型动物。', fact: '单个磷虾群可重达数万吨。' }),
      animal({ id: 'southern-right-whale', name: '南露脊鲸', nameEn: 'Southern Right Whale', scientificName: 'Eubalaena australis', category: 'mammal', diet: 'carnivore', activity: '独居或母子', sub: '亚南极海域', range: '南半球温带和亚极地海域', size: '体长可达 17 m', lifespan: '约 70 年', status: 'LC 无危', shape: 'whale', color: '#2a2a2a', summary: '性情温和的大型须鲸，是合法捕鲸的保护对象。', fact: '头顶有老茧，个体可据此识别。' }),
      animal({ id: 'antarctic-fish', name: '南极鱼', nameEn: 'Antarctic Toothfish', scientificName: 'Dissostichus mawsoni', category: 'fish', diet: 'carnivore', activity: '独居', sub: '南极深海', range: '南冰洋深海 50–3000m', size: '体长约 1.5–2.1 m', lifespan: '约 30–50 年', status: 'LC 无危', shape: 'fish', color: '#6a7a6a', summary: '南极海域顶级捕食者之一，寿命很长。', fact: '在 -1.9°C 的水中仍能生存，血液有抗冻糖蛋白。' }),
      animal({ id: 'king-penguin', name: '王企鹅', nameEn: 'King Penguin', scientificName: 'Aptenodytes patagonicus', category: 'bird', diet: 'carnivore', activity: '群居', sub: '南乔治亚岛、亚南极群岛', range: '亚南极海域', size: '身高约 70–100 cm', lifespan: '约 20 年', status: 'LC 无危', shape: 'bird', color: '#2a2a30', summary: '体型仅次于帝企鹅，颈部有橙黄色斑块。', fact: '繁殖周期长达一年多。' })
    ]
  }),
  // ========== 四大洋 ==========
  ocean({
    id: 'pacific',
    en: 'PACIFIC',
    name: '太平洋',
    emoji: '🐋',
    summary: '地球上面积最大、最深的海洋。跨越东西半球和南北回归线，海底有马里亚纳海沟（最深 10924m）。环太平洋的火山带被称为"火环"。',
    terrain: ['马里亚纳海沟（世界最深，10924m）', '东太平洋海隆（快速扩张的洋中脊）', '中太平洋海盆（广阔平坦）', '夏威夷-皇帝海山链（海底火山链）', '珊瑚三角区（印尼、马来西亚、菲律宾交汇处，海洋生物多样性最高）'],
    climate: ['热带西太平洋是台风发源地', '东太平洋厄尔尼诺/拉尼娜现象影响全球气候', '北太平洋暖流给北美西海岸带来温和冬季'],
    color: '#0c3d66',
    fog: '#071826',
    ground: '#0a3048',
    lat: 0,
    lon: -160,
    animals: [
      animal({ id: 'blue-whale', name: '蓝鲸', nameEn: 'Blue Whale', scientificName: 'Balaenoptera musculus', category: 'mammal', diet: 'carnivore', activity: '远洋、结群或独行', sub: '开阔海域', range: '除北极冰区外的各大洋', size: '体长可达约 30 m', lifespan: '约 70–90 年', status: 'EN 濒危', shape: 'whale', color: '#6f8fa8', summary: '已知最大的动物，以磷虾为食。', fact: '喷出的水柱是呼吸时带起的水汽。' }),
      animal({ id: 'bottlenose-dolphin', name: '宽吻海豚', nameEn: 'Common Bottlenose Dolphin', scientificName: 'Tursiops truncatus', category: 'mammal', diet: 'carnivore', activity: '群居、昼行', sub: '近海和远洋', range: '温带和热带近海', size: '体长约 2–4 m', lifespan: '约 40–50 年', status: 'LC 无危', shape: 'dolphin', color: '#9eb4c4', summary: '聪明的群居鲸类，用回声定位捕食。', fact: '每个个体的背鳍边缘形状不同。' }),
      animal({ id: 'great-white-shark', name: '大白鲨', nameEn: 'Great White Shark', scientificName: 'Carcharodon carcharias', category: 'fish', diet: 'carnivore', activity: '独行、远洋', sub: '开阔海域', range: '温带近海', size: '体长通常 3.5–5 m', lifespan: '约 70 年', status: 'VU 易危', shape: 'shark', color: '#8d97a1', summary: '大型掠食鲨，主要捕食海豹和鱼类。', fact: '牙齿会不断替换。' }),
      animal({ id: 'green-sea-turtle', name: '绿海龟', nameEn: 'Green Sea Turtle', scientificName: 'Chelonia mydas', category: 'reptile', diet: 'herbivore', activity: '洄游', sub: '珊瑚礁', range: '热带和亚热带海域', size: '甲长约 0.8–1.2 m', lifespan: '可超过 70 年', status: 'EN 濒危', shape: 'turtle', color: '#6f8f62', summary: '成体主要以海草和藻类为食。', fact: '雌龟常回到出生海滩产卵。' }),
      animal({ id: 'common-octopus', name: '普通章鱼', nameEn: 'Common Octopus', scientificName: 'Octopus vulgaris', category: 'invertebrate', diet: 'carnivore', activity: '独居、夜行', sub: '珊瑚礁', range: '热带和温带浅海', size: '臂展约 1 m', lifespan: '约 1–2 年', status: 'LC 无危', shape: 'round', color: '#c46a4a', summary: '软体动物，能改变体色并挤压进狭缝。', fact: '血液呈蓝色，因为含血蓝蛋白。' }),
      animal({ id: 'humpback-whale-pac', name: '座头鲸', nameEn: 'Humpback Whale', scientificName: 'Megaptera novaeangliae', category: 'mammal', diet: 'carnivore', activity: '迁徙', sub: '远洋和近岸', range: '全球海域，长距离迁徙', size: '体长约 12–16 m', lifespan: '约 45–50 年', status: 'LC 无危', shape: 'whale', color: '#3a3a3a', summary: '以独特的"鲸歌"闻名。', fact: '一次迁徙可达 8000 公里。' }),
      animal({ id: 'jellyfish-pac', name: '海月水母', nameEn: 'Moon Jelly', scientificName: 'Aurelia aurita', category: 'invertebrate', diet: 'carnivore', activity: '随流漂浮', sub: '开阔海域', range: '近岸海域', size: '伞径通常 10–40 cm', lifespan: '数月到约 1 年', status: 'NE 未评估', shape: 'round', color: '#d7e7f2', summary: '常见水母，伞缘有短触手，捕食浮游生物。', fact: note }),
      animal({ id: 'manta-ray', name: '蝠鲼', nameEn: 'Giant Manta Ray', scientificName: 'Mobula birostris', category: 'fish', diet: 'carnivore', activity: '远洋', sub: '热带和亚热带暖水', range: '全球热带和亚热带海域', size: '翼展可达 9 m', lifespan: '约 40 年', status: 'VU 易危', shape: 'shark', color: '#3a3a3a', summary: '世界最大的鱼类之一，性情温和。', fact: '能在海中做优美的翻跃动作。' }),
      animal({ id: 'clownfish', name: '小丑鱼', nameEn: 'Clownfish', scientificName: 'Amphiprioninae', category: 'fish', diet: 'omnivore', activity: '群居', sub: '珊瑚礁和海葵', range: '太平洋和印度洋热带珊瑚礁', size: '体长约 8–11 cm', lifespan: '约 6–10 年', status: 'LC 无危', shape: 'fish', color: '#f08040', summary: '与海葵共生，躲避天敌。', fact: '全部是先雄性出生，群体中最大的会变成雌性。' }),
      animal({ id: 'tuna-bluefin', name: '蓝鳍金枪鱼', nameEn: 'Bluefin Tuna', scientificName: 'Thunnus thynnus', category: 'fish', diet: 'carnivore', activity: '群居、长距离迁徙', sub: '开阔海域', range: '温带和亚热带大洋', size: '体长可达 3 m', lifespan: '约 15–40 年', status: 'EN 濒危', shape: 'fish', color: '#3a4a6a', summary: '商业价值最高的鱼类之一，面临过度捕捞。', fact: '游泳速度可达 70 km/h。' }),
      animal({ id: 'sea-otter', name: '海獭', nameEn: 'Sea Otter', scientificName: 'Enhydra lutris', category: 'mammal', diet: 'carnivore', activity: '独居或小群', sub: '北太平洋海藻林', range: '北太平洋沿岸', size: '体长约 1–1.5 m', lifespan: '约 15–20 年', status: 'EN 濒危', shape: 'whale', color: '#5a4a3a', summary: '仰躺在水面上，用石头敲开贝壳。', fact: '会使用工具，常抱着幼崽漂浮。' })
    ]
  }),
  ocean({
    id: 'atlantic',
    en: 'ATLANTIC',
    name: '大西洋',
    emoji: '🐟',
    summary: 'S 形的大洋，被大西洋中脊从中分隔。连接着北极冰盖和南极，从加勒比海的温暖珊瑚礁到比斯开湾的暴风海域。',
    terrain: ['大西洋中脊（长约 16000km 的海底山脉）', '百慕大海台（传说中的百慕大三角）', '加勒比海盆（温暖的珊瑚海）', '墨西哥湾（世界最繁忙的油轮航线之一）', '马尾藻海（没有海岸的海，被洋流包围）'],
    climate: ['墨西哥湾暖流给欧洲西部带来暖冬', '飓风多发于西大西洋加勒比海和墨西哥湾', '北大西洋涛动影响欧洲和北美气候'],
    color: '#1a4a6a',
    fog: '#0a1824',
    ground: '#163a5a',
    lat: 10,
    lon: -30,
    animals: [
      animal({ id: 'right-whale', name: '北大西洋露脊鲸', nameEn: 'North Atlantic Right Whale', scientificName: 'Eubalaena glacialis', category: 'mammal', diet: 'carnivore', activity: '远洋和近岸', sub: '温带大陆架', range: '北美东岸到冰岛', size: '体长可达 16 m', lifespan: '约 70 年', status: 'CR 极危', shape: 'whale', color: '#2a2a2a', summary: '世界上最濒危的大型鲸类之一。', fact: '现存个体不足 360 头。' }),
      animal({ id: 'gray-whale', name: '灰鲸', nameEn: 'Gray Whale', scientificName: 'Eschrichtius robustus', category: 'mammal', diet: 'carnivore', activity: '长距离迁徙', sub: '北冰洋到墨西哥下加利福尼亚', range: '北太平洋，曾在大西洋灭绝', size: '体长约 12–15 m', lifespan: '约 55–70 年', status: 'LC 无危', shape: 'whale', color: '#9a8a7a', summary: '每年迁徙可达 16000 公里。', fact: '现在主要种群在东太平洋。' }),
      animal({ id: 'blue-marlin', name: '蓝枪鱼', nameEn: 'Blue Marlin', scientificName: 'Makaira nigricans', category: 'fish', diet: 'carnivore', activity: '远洋', sub: '热带和亚热带远洋', range: '大西洋和太平洋', size: '体长可达 4–5 m', lifespan: '约 27 年', status: 'VU 易危', shape: 'fish', color: '#1a3a5a', summary: '著名的运动钓鱼目标。', fact: '是海明威《老人与海》中的主角。' }),
      animal({ id: 'american-lobster', name: '美洲龙虾', nameEn: 'American Lobster', scientificName: 'Homarus americanus', category: 'invertebrate', diet: 'omnivore', activity: '夜行', sub: '北大西洋沿岸', range: '加拿大到美国马萨诸塞沿岸', size: '体长可达 64 cm', lifespan: '约 100 年', status: 'LC 无危', shape: 'round', color: '#8a4a28', summary: '顶级海鲜，北大西洋特有。', fact: '有两个大螯，一个用于碾碎，一个用于撕裂。' }),
      animal({ id: 'sea-horse', name: '海马', nameEn: 'Short-snouted Seahorse', scientificName: 'Hippocampus hippocampus', category: 'fish', diet: 'carnivore', activity: '固定在海草上', sub: '地中海和大西洋沿岸', range: '东大西洋和地中海', size: '体长约 15 cm', lifespan: '约 5 年', status: 'LC 无危', shape: 'round', color: '#e0c070', summary: '独特的直立游泳鱼类，由雄性孵化幼崽。', fact: '是雄性怀孕生子。' }),
      animal({ id: 'coral-reef-fish', name: '珊瑚礁鱼群', nameEn: 'Coral Reef Fish Community', scientificName: 'Various', category: 'fish', diet: 'carnivore', activity: '群居', sub: '加勒比海珊瑚礁', range: '加勒比海和热带大西洋', size: '多样', lifespan: '多样', status: 'LC 无危', shape: 'fish', color: '#e06030', summary: '珊瑚礁上的复杂食物网。', fact: '珊瑚礁只占世界海洋 0.1%，却支持了约 25% 的海洋物种。' }),
      animal({ id: 'portuguese-man-o-war', name: '僧帽水母', nameEn: 'Portuguese Man of War', scientificName: 'Physalia physalis', category: 'invertebrate', diet: 'carnivore', activity: '海面漂浮', sub: '热带和亚热带表层', range: '大西洋、印度洋、太平洋', size: '触手可伸展 30 m', lifespan: '约 1 年', status: 'LC 无危', shape: 'round', color: '#607090', summary: '不是真正的水母，而是水螅体群落。', fact: '毒刺仍能在脱离身体后蛰人。' }),
      animal({ id: 'whale-shark', name: '鲸鲨', nameEn: 'Whale Shark', scientificName: 'Rhincodon typus', category: 'fish', diet: 'carnivore', activity: '远洋', sub: '热带和暖温带大洋', range: '全球热带大洋', size: '体长可达 18.8 m', lifespan: '约 80 年', status: 'EN 濒危', shape: 'shark', color: '#2a2a2a', summary: '世界上最大的鱼类，滤食浮游生物。', fact: '性格温和，可以与人类一起游泳。' }),
      animal({ id: 'atlantic-puffin', name: '北极海鹦', nameEn: 'Atlantic Puffin', scientificName: 'Fratercula arctica', category: 'bird', diet: 'carnivore', activity: '群居、海上生活', sub: '北大西洋岛屿', range: '北大西洋沿岸和岛屿', size: '体长约 28–30 cm', lifespan: '约 20 年', status: 'VU 易危', shape: 'bird', color: '#2a2a2a', summary: '黑白羽色配彩色大嘴的海鸟，善潜水捕鱼。', fact: '一生大部分时间在海上度过。' })
    ]
  }),
  ocean({
    id: 'indian',
    en: 'INDIAN',
    name: '印度洋',
    emoji: '🐠',
    summary: '被亚洲、非洲、大洋洲和南极洲包围的大洋。拥有红海、波斯湾、孟加拉湾和马六甲海峡等战略要地。2004 年印度洋海啸造成巨大灾难。',
    terrain: ['印度洋中脊（洋中脊分成三支）', '马达加斯加海盆', '红海（世界最年轻的裂谷海，仍在扩张）', '波斯湾（世界主要产油区）', '孟加拉湾（世界最大的海湾）', '安达曼海', '苏门答腊海沟'],
    climate: ['热带气旋多发（北印度洋叫气旋，南印度洋叫旋风）', '季风气候明显，南亚雨季受孟加拉湾影响', '厄尔尼诺现象减弱印度洋季风'],
    color: '#1a3a5a',
    fog: '#0a1a24',
    ground: '#153048',
    lat: -10,
    lon: 75,
    animals: [
      animal({ id: 'humpback-ind', name: '座头鲸（印度洋）', nameEn: 'Humpback Whale', scientificName: 'Megaptera novaeangliae', category: 'mammal', diet: 'carnivore', activity: '迁徙', sub: '马达加斯加、阿曼湾', range: '全球海域', size: '体长约 12–16 m', lifespan: '约 45–50 年', status: 'LC 无危', shape: 'whale', color: '#3a3a3a', summary: '冬季在温暖海域繁殖，夏季前往极地觅食。', fact: '不同种群有不同的鲸歌方言。' }),
      animal({ id: 'dugong', name: '儒艮', nameEn: 'Dugong', scientificName: 'Dugong dugon', category: 'mammal', diet: 'herbivore', activity: '独居或母子', sub: '红海、东非沿岸', range: '印度洋-太平洋沿岸浅海', size: '体长约 3–4 m', lifespan: '约 70 年', status: 'VU 易危', shape: 'whale', color: '#8a8070', summary: '被误认为"美人鱼"的海草食者。', fact: '鳍状肢末端还有退化的指甲。' }),
      animal({ id: 'coconut-crab', name: '椰子蟹', nameEn: 'Coconut Crab', scientificName: 'Birgus latro', category: 'invertebrate', diet: 'omnivore', activity: '夜行', sub: '印度洋岛屿', range: '印度洋到西太平洋的热带岛屿', size: '足展可达 1 m', lifespan: '约 40–60 年', status: 'VU 易危', shape: 'round', color: '#8a5a28', summary: '世界最大的陆地蟹类，能爬椰子树吃椰子。', fact: '能夹碎坚硬的椰子壳。' }),
      animal({ id: 'reef-shark', name: '灰礁鲨', nameEn: 'Grey Reef Shark', scientificName: 'Carcharhinus amblyrhynchos', category: 'fish', diet: 'carnivore', activity: '群居', sub: '珊瑚礁', range: '印度洋-西太平洋热带珊瑚礁', size: '体长约 1.5–2.6 m', lifespan: '约 25 年', status: 'NT 近危', shape: 'shark', color: '#7a8088', summary: '珊瑚礁海域的中小型掠食者。', fact: '有时会围成圈游向猎物。' }),
      animal({ id: 'giant-squid', name: '大王乌贼', nameEn: 'Giant Squid', scientificName: 'Architeuthis dux', category: 'invertebrate', diet: 'carnivore', activity: '独居、深海', sub: '深海', range: '全球深海', size: '体长可达 13 m（含触须）', lifespan: '约 5 年', status: 'LC 无危', shape: 'round', color: '#8a3a3a', summary: '传说中的"海怪"，直到 2012 年才被在自然栖息地拍到。', fact: '有动物界最大的眼睛，直径可达 25 cm。' }),
      animal({ id: 'olive-ridley', name: '丽龟', nameEn: 'Olive Ridley Sea Turtle', scientificName: 'Lepidochelys olivacea', category: 'reptile', diet: 'omnivore', activity: '洄游', sub: '近海', range: '热带和亚热带海域', size: '甲长约 60–70 cm', lifespan: '约 50 年', status: 'VU 易危', shape: 'turtle', color: '#6a6a5a', summary: '以"集体产卵"壮观景象闻名。', fact: '每年数百万只雌龟同时上岸产卵。' }),
      animal({ id: 'anglerfish-ind', name: '鮟鱇鱼', nameEn: 'Deep-sea Anglerfish', scientificName: 'Lophiiformes', category: 'fish', diet: 'carnivore', activity: '独居、深海', sub: '深海', range: '全球深海', size: '体长约 20 cm', lifespan: '约 5 年', status: 'NE 未评估', shape: 'fish', color: '#203040', summary: '头顶有发光诱饵，引诱猎物靠近。', fact: '有些深海鮟鱇鱼的雄性寄生在雌性身上。' }),
      animal({ id: 'manta-ray-ind', name: '蝠鲼（印度洋）', nameEn: 'Reef Manta Ray', scientificName: 'Mobula alfredi', category: 'fish', diet: 'carnivore', activity: '远洋和珊瑚礁', sub: '热带和亚热带', range: '印度洋-西太平洋', size: '翼展可达 5 m', lifespan: '约 30 年', status: 'VU 易危', shape: 'shark', color: '#3a3a3a', summary: '珊瑚礁海域常见的温和巨型鱼类。', fact: '每年会回到固定的清洁站让小鱼清除寄生虫。' }),
      animal({ id: 'lionfish', name: '狮子鱼', nameEn: 'Red Lionfish', scientificName: 'Pterois volitans', category: 'fish', diet: 'carnivore', activity: '独居、夜行', sub: '珊瑚礁', range: '印度洋-太平洋，已入侵加勒比海', size: '体长约 30–38 cm', lifespan: '约 10 年', status: 'LC 无危', shape: 'fish', color: '#c04030', summary: '长着华丽鳍条的毒鱼，背鳍刺含毒。', fact: '在加勒比海成为入侵物种，缺乏天敌。' })
    ]
  }),
  ocean({
    id: 'arctic',
    en: 'ARCTIC',
    name: '北冰洋',
    emoji: '❄️',
    summary: '世界上最小、最冷、最浅的大洋。被欧亚大陆和北美环绕，中心覆盖着永久海冰。气候变暖导致海冰减少，直接影响北极熊等冰上生物。',
    terrain: ['北极海冰盖（中心永久冰，边缘季节性融化）', '洋盆深度 4000m 以上，边缘陆架广阔', '格陵兰岛（世界最大岛屿）', '斯瓦尔巴群岛', '白令海（连接北极和太平洋）', '巴伦支海（受大西洋暖流影响，冰最少）', '北冰洋洋中脊'],
    climate: ['极地气候，年平均气温 -30°C 左右', '冬季极夜，夏季极昼', '全年大部分时间被海冰覆盖', '因纽特人和萨米人世代在此生活'],
    color: '#a8c0d0',
    fog: '#0c1822',
    ground: '#c0d0d8',
    lat: 80,
    lon: 0,
    animals: [
      animal({ id: 'polar-bear', name: '北极熊', nameEn: 'Polar Bear', scientificName: 'Ursus maritimus', category: 'mammal', diet: 'carnivore', activity: '独行、依赖海冰', sub: '北极海冰区', range: '环北极海冰区', size: '雄性体重约 350–700 kg', lifespan: '约 20–30 年', status: 'VU 易危', shape: 'quad', color: '#f4f7fb', summary: '只生活在北极，以海豹为主要食物。', fact: '不分布在南极。' }),
      animal({ id: 'arctic-fox', name: '北极狐', nameEn: 'Arctic Fox', scientificName: 'Vulpes lagopus', category: 'mammal', diet: 'omnivore', activity: '独居或家族', sub: '北极冰原', range: '北极苔原', size: '体长约 50–75 cm', lifespan: '约 3–6 年', status: 'LC 无危', shape: 'quad', color: '#f7f7f7', summary: '冬季毛色变白，能在严寒中生活。', fact: '尾巴比身体更有助于保暖。' }),
      animal({ id: 'reindeer', name: '驯鹿', nameEn: 'Reindeer', scientificName: 'Rangifer tarandus', category: 'mammal', diet: 'herbivore', activity: '群居、迁徙', sub: '北极苔原', range: '环北极苔原和泰加林', size: '肩高约 0.8–1.5 m', lifespan: '约 12–15 年', status: 'VU 易危', shape: 'quad', color: '#8a7358', summary: '会进行长距离季节迁徙。', fact: '雌雄都长角。' }),
      animal({ id: 'walrus', name: '海象', nameEn: 'Walrus', scientificName: 'Odobenus rosmarus', category: 'mammal', diet: 'carnivore', activity: '群居', sub: '极地海域', range: '北极浅海', size: '雄性体长约 3 m', lifespan: '约 30–40 年', status: 'VU 易危', shape: 'quad', color: '#b08968', summary: '用长牙支撑身体和翻找海底贝类。', fact: '属于北极，不在南极。' }),
      animal({ id: 'narwhal', name: '独角鲸', nameEn: 'Narwhal', scientificName: 'Monodon monoceros', category: 'mammal', diet: 'carnivore', activity: '小群', sub: '冰缘', range: '加拿大北部、格陵兰、斯瓦尔巴', size: '体长约 4–5 m', lifespan: '约 50 年', status: 'NT 近危', shape: 'whale', color: '#3a3a3a', summary: '雄性有一颗可长达 2.6m 的长牙（实际是犬齿）。', fact: '长牙用于破冰、求偶和争斗。' }),
      animal({ id: 'beluga', name: '白鲸', nameEn: 'Beluga Whale', scientificName: 'Delphinapterus leucas', category: 'mammal', diet: 'carnivore', activity: '群居', sub: '北极沿岸和河口', range: '环北极近海', size: '体长约 3–5 m', lifespan: '约 35–50 年', status: 'LC 无危', shape: 'whale', color: '#f0f0f0', summary: '全身白色的小型鲸类，面部表情丰富。', fact: '能发出丰富的声音，被称为"海中金丝雀"。' }),
      animal({ id: 'harp-seal', name: '竖琴海豹', nameEn: 'Harp Seal', scientificName: 'Pagophilus groenlandicus', category: 'mammal', diet: 'carnivore', activity: '群居', sub: '冰缘', range: '北大西洋和北极', size: '体长约 1.6–1.9 m', lifespan: '约 30 年', status: 'LC 无危', shape: 'whale', color: '#f0f0f0', summary: '幼崽有可爱的白色毛皮。', fact: '毛皮很快变成深色，帮助成年个体吸收热量。' }),
      animal({ id: 'arctic-cod', name: '北极鳕鱼', nameEn: 'Arctic Cod', scientificName: 'Boreogadus saida', category: 'fish', diet: 'carnivore', activity: '群居', sub: '冰下', range: '北极冰缘海域', size: '体长约 30 cm', lifespan: '约 7 年', status: 'LC 无危', shape: 'fish', color: '#6a7a6a', summary: '北极海域食物链的重要环节。', fact: '能在 -1.8°C 的水中生存。' }),
      animal({ id: 'arctic-wolf', name: '北极狼', nameEn: 'Arctic Wolf', scientificName: 'Canis lupus arctos', category: 'mammal', diet: 'carnivore', activity: '群居', sub: '格陵兰、加拿大北极群岛', range: '北极高纬度地区', size: '体长约 1–1.6 m', lifespan: '野生约 7–10 年', status: 'LC 无危', shape: 'quad', color: '#f2f4f7', summary: '生活在极地雪原的白色狼亚种。', fact: '能忍受数月极夜与零下数十度的严寒。' })
    ]
  })
]

export function allAnimals() {
  return HABITATS.flatMap((region) => region.animals.map((item) => ({ ...item, habitatId: region.id, habitatName: region.name })))
}

export function findAnimal(id) {
  return allAnimals().find((item) => item.id === id) || null
}

export function findHabitat(id) {
  return HABITATS.find((item) => item.id === id) || null
}
