/** 七大洲 + 四大洋的代表植物，与动物数据一一对应。
 *  形态（form）交给 plantModels.js 搭成方块积木，和动物共用同一套视觉语言。
 *  说明为科普示意，不替代植物志。
 */
import { HABITATS } from './habitats.js'

export const PLANT_CATEGORIES = [
  { id: 'tree', name: '乔木' },
  { id: 'shrub', name: '灌木' },
  { id: 'herb', name: '草本' },
  { id: 'aquatic', name: '水生' },
  { id: 'algae', name: '藻类' },
  { id: 'coral', name: '珊瑚' },
  { id: 'lichen', name: '地衣苔藓' }
]

function plant(partial) {
  return { source: '植物志与科普资料示意', ...partial }
}

export const PLANTS_BY_REGION = {
  asia: [
    plant({ id: 'bamboo', name: '毛竹', nameEn: 'Moso Bamboo', scientificName: 'Phyllostachys edulis', category: 'tree', emoji: '🎋', form: 'bamboo', color: '#4a9e3f', sub: '亚热带山地竹林', range: '中国长江以南山地', size: '秆高可达 20 m', lifespan: '竹鞭可存活数十年', summary: '禾本科竹亚科，生长极快，是亚洲山地森林的重要层片。', fact: '出笋旺季每天可长高 1 m 以上。' }),
    plant({ id: 'ginkgo', name: '银杏', nameEn: 'Ginkgo', scientificName: 'Ginkgo biloba', category: 'tree', emoji: '🍂', form: 'broadleaf', color: '#c9a83a', sub: '温带落叶林', range: '中国东南部，各地广泛栽培', size: '高达 35 m', lifespan: '可存活数千年', summary: '孑遗植物，被称为植物界的“活化石”。', fact: '雌雄异株，种子外种皮有特殊气味。' }),
    plant({ id: 'dove-tree', name: '珙桐', nameEn: 'Dove Tree', scientificName: 'Davidia involucrata', category: 'tree', emoji: '🌸', form: 'broadleaf', color: '#e8e0c0', sub: '亚热带山地林', range: '中国四川、湖北、贵州', size: '高达 20 m', lifespan: '百年以上', summary: '中国特有珍稀树种，白色苞片像停栖的白鸽。', fact: '被称为“中国鸽子树”。' }),
    plant({ id: 'asian-mangrove', name: '秋茄', nameEn: 'Kandelia Mangrove', scientificName: 'Kandelia obovata', category: 'shrub', emoji: '🌿', form: 'mangrove', color: '#4a7a52', sub: '东南沿海红树林', range: '中国南方海岸至东南亚', size: '高达 8 m', lifespan: '数十年', summary: '红树林主要树种之一，在潮间带固着生长。', fact: '采用胎生繁殖，幼苗落在泥滩上扎根。' })
  ],
  africa: [
    plant({ id: 'baobab', name: '猴面包树', nameEn: 'Baobab', scientificName: 'Adansonia digitata', category: 'tree', emoji: '🌳', form: 'succulent', color: '#8a7358', sub: '非洲稀树草原', range: '撒哈拉以南非洲', size: '高达 25 m', lifespan: '可存活数千年', summary: '粗大树干用于储水，是草原上最醒目的树种。', fact: '果实富含维生素 C，可供食用。' }),
    plant({ id: 'acacia', name: '伞形金合欢', nameEn: 'Umbrella Acacia', scientificName: 'Vachellia tortilis', category: 'tree', emoji: '🌳', form: 'acacia', color: '#6a8a42', sub: '东非稀树草原', range: '非洲东部和南部', size: '高达 15 m', lifespan: '数十年', summary: '伞状树冠为草原动物提供阴凉。', fact: '常与蚂蚁共生，由蚂蚁驱赶取食昆虫。' }),
    plant({ id: 'oil-palm', name: '油棕', nameEn: 'Oil Palm', scientificName: 'Elaeis guineensis', category: 'tree', emoji: '🌴', form: 'palm', color: '#4e8a3a', sub: '西非雨林边缘', range: '西非热带地区', size: '高达 30 m', lifespan: '结果期约 30 年', summary: '世界重要的油料树种，果穗产量很高。', fact: '单个果穗可重达 40 kg。' }),
    plant({ id: 'papyrus', name: '纸莎草', nameEn: 'Papyrus', scientificName: 'Cyperus papyrus', category: 'herb', emoji: '🌾', form: 'reed', color: '#7aab52', sub: '尼罗河湿地', range: '尼罗河流域、刚果盆地', size: '高达 4 m', lifespan: '多年生', summary: '古埃及用来造纸的湿地植物。', fact: '茎秆顶端呈放射状伞形。' })
  ],
  europe: [
    plant({ id: 'english-oak', name: '夏栎', nameEn: 'English Oak', scientificName: 'Quercus robur', category: 'tree', emoji: '🌳', form: 'broadleaf', color: '#5a7a3a', sub: '温带落叶林', range: '欧洲西部和中部', size: '高达 40 m', lifespan: '可存活千年', summary: '欧洲最具代表性的阔叶树之一。', fact: '橡子是松鼠、鸟类的重要食物。' }),
    plant({ id: 'olive', name: '油橄榄', nameEn: 'Olive', scientificName: 'Olea europaea', category: 'tree', emoji: '🫒', form: 'broadleaf', color: '#7a8a5a', sub: '地中海沿岸', range: '南欧地中海地区', size: '高达 12 m', lifespan: '可达千年', summary: '地中海气候的代表树种。', fact: '果实可榨取橄榄油。' }),
    plant({ id: 'lavender', name: '薰衣草', nameEn: 'Lavender', scientificName: 'Lavandula angustifolia', category: 'shrub', emoji: '🪻', form: 'shrub', color: '#8a7ac0', sub: '地中海丘陵', range: '地中海西部', size: '高约 60 cm', lifespan: '数年', summary: '花穗紫色的芳香灌木。', fact: '精油常用于香薰和日用香料。' }),
    plant({ id: 'norway-spruce', name: '欧洲云杉', nameEn: 'Norway Spruce', scientificName: 'Picea abies', category: 'tree', emoji: '🌲', form: 'conifer', color: '#3f6a48', sub: '北欧泰加林', range: '北欧和中欧山地', size: '高达 55 m', lifespan: '数百年', summary: '北方针叶林的主要树种。', fact: '球果下垂，像一串小灯笼。' })
  ],
  'north-america': [
    plant({ id: 'coast-redwood', name: '北美红杉', nameEn: 'Coast Redwood', scientificName: 'Sequoia sempervirens', category: 'tree', emoji: '🌲', form: 'conifer', color: '#6a4a32', sub: '加州海岸红杉林', range: '美国加州至俄勒冈海岸', size: '可达 115 m', lifespan: '可存活 2000 年', summary: '世界上最高的树种之一。', fact: '厚树皮让它能耐受林火。' }),
    plant({ id: 'sugar-maple', name: '糖枫', nameEn: 'Sugar Maple', scientificName: 'Acer saccharum', category: 'tree', emoji: '🍁', form: 'broadleaf', color: '#c86a2a', sub: '东北部落叶林', range: '加拿大东部和美国东北', size: '高达 40 m', lifespan: '数百年', summary: '秋叶变红，树液可制枫糖。', fact: '约 40 L 树液才能熬出 1 L 枫糖浆。' }),
    plant({ id: 'saguaro', name: '巨柱仙人掌', nameEn: 'Saguaro', scientificName: 'Carnegiea gigantea', category: 'shrub', emoji: '🌵', form: 'succulent', color: '#4f8a4a', sub: '索诺兰沙漠', range: '美国西南部和墨西哥西北', size: '高达 12 m', lifespan: '可达 200 年', summary: '北美沙漠的标志性巨型仙人掌。', fact: '手臂往往要几十年才长出来。' }),
    plant({ id: 'prairie-grass', name: '大须芒草', nameEn: 'Big Bluestem', scientificName: 'Andropogon gerardi', category: 'herb', emoji: '🌾', form: 'grass', color: '#b8a052', sub: '北美大草原', range: '北美中部平原', size: '高约 2 m', lifespan: '多年生', summary: '北美高草草原的基础物种。', fact: '根系可深达 2 m，帮助抗旱。' })
  ],
  'south-america': [
    plant({ id: 'giant-water-lily', name: '亚马逊王莲', nameEn: 'Giant Water Lily', scientificName: 'Victoria amazonica', category: 'aquatic', emoji: '🪷', form: 'lotus', color: '#5a9a72', sub: '亚马逊河静水', range: '亚马逊盆地', size: '叶盘直径可达 3 m', lifespan: '水生多年生', summary: '巨型浮叶植物，叶盘能承受很大重量。', fact: '花朵夜间开放，靠气味吸引甲虫授粉。' }),
    plant({ id: 'brazil-nut', name: '巴西栗', nameEn: 'Brazil Nut', scientificName: 'Bertholletia excelsa', category: 'tree', emoji: '🌰', form: 'broadleaf', color: '#6a5238', sub: '亚马逊雨林', range: '亚马逊流域', size: '高达 50 m', lifespan: '可达千年', summary: '雨林巨树，果实即巴西坚果。', fact: '需要特定蜂类为它授粉。' }),
    plant({ id: 'rubber-tree', name: '橡胶树', nameEn: 'Rubber Tree', scientificName: 'Hevea brasiliensis', category: 'tree', emoji: '🌳', form: 'broadleaf', color: '#4a7a42', sub: '亚马逊雨林', range: '亚马逊流域', size: '高达 30 m', lifespan: '割胶期约 30 年', summary: '乳胶的来源树种。', fact: '割开树皮后乳胶会缓慢流出。' }),
    plant({ id: 'bromeliad', name: '附生凤梨', nameEn: 'Bromeliad', scientificName: 'Bromeliaceae', category: 'herb', emoji: '🌺', form: 'shrub', color: '#c65a5a', sub: '雨林树干附生', range: '中南美洲热带雨林', size: '因种而异', lifespan: '数年', summary: '附生在树上的“空中花园”。', fact: '叶筒积水可供树栖动物饮用。' })
  ],
  oceania: [
    plant({ id: 'eucalyptus', name: '桉树', nameEn: 'Eucalyptus', scientificName: 'Eucalyptus regnans', category: 'tree', emoji: '🌳', form: 'broadleaf', color: '#5a8a6a', sub: '澳大利亚温带林', range: '澳大利亚东南部和塔斯马尼亚', size: '可达 100 m', lifespan: '数百年', summary: '澳大利亚最具代表性的树种。', fact: '叶片含有芳香油。' }),
    plant({ id: 'golden-wattle', name: '金合欢', nameEn: 'Golden Wattle', scientificName: 'Acacia pycnantha', category: 'shrub', emoji: '🌼', form: 'acacia', color: '#c8b23a', sub: '澳大利亚内陆', range: '澳大利亚大部分地区', size: '高达 9 m', lifespan: '数十年', summary: '澳大利亚的国花树种。', fact: '靠深根在干旱季节取水。' }),
    plant({ id: 'soft-tree-fern', name: '桫椤', nameEn: 'Soft Tree Fern', scientificName: 'Dicksonia antarctica', category: 'tree', emoji: '🌿', form: 'grass', color: '#4a7a3a', sub: '湿润森林', range: '澳大利亚东部、塔斯马尼亚', size: '高达 15 m', lifespan: '数十年', summary: '古老的蕨类“活化石”。', fact: '用孢子繁殖，不开花也不结种子。' }),
    plant({ id: 'kangaroo-paw', name: '袋鼠爪花', nameEn: 'Kangaroo Paw', scientificName: 'Anigozanthos manglesii', category: 'herb', emoji: '🌸', form: 'reed', color: '#b8483a', sub: '澳大利亚西南部', range: '西澳大利亚州', size: '高约 1 m', lifespan: '多年生', summary: '西澳特有花卉，花形像袋鼠的爪。', fact: '是西澳大利亚州的州花。' })
  ],
  antarctica: [
    plant({ id: 'antarctic-lichen', name: '南极地衣', nameEn: 'Antarctic Lichen', scientificName: 'Usnea antarctica', category: 'lichen', emoji: '🍀', form: 'crust', color: '#8a9a7a', sub: '南极岩石表面', range: '南极大陆沿岸', size: '直径数厘米', lifespan: '可存活数百年', summary: '极地最耐寒的生物之一。', fact: '能在 -20℃ 下进行光合作用。' }),
    plant({ id: 'antarctic-moss', name: '南极苔藓', nameEn: 'Antarctic Moss', scientificName: 'Bryum argenteum', category: 'lichen', emoji: '🌿', form: 'crust', color: '#6a8a5a', sub: '冰雪边缘', range: '南极无冰区', size: '高约 1–2 cm', lifespan: '多年生', summary: '南极少数的高等植物之一。', fact: '依靠季节性融雪水生存。' }),
    plant({ id: 'snow-algae', name: '雪藻', nameEn: 'Snow Algae', scientificName: 'Chlamydomonas nivalis', category: 'algae', emoji: '❄️', form: 'crust', color: '#c86a6a', sub: '雪面与海冰', range: '极地海域', size: '显微级', lifespan: '季节性', summary: '会让雪呈现红色的微小藻类。', fact: '所含虾青素可抵御强紫外线。' }),
    plant({ id: 'antarctic-hairgrass', name: '南极发草', nameEn: 'Antarctic Hairgrass', scientificName: 'Deschampsia antarctica', category: 'herb', emoji: '🌾', form: 'grass', color: '#a8a05a', sub: '南极半岛', range: '南极半岛及近海岛屿', size: '高约 10–20 cm', lifespan: '多年生', summary: '南极仅有的两种本土开花植物之一。', fact: '气候变暖使它的分布范围扩大。' })
  ],
  pacific: [
    plant({ id: 'giant-kelp', name: '巨藻', nameEn: 'Giant Kelp', scientificName: 'Macrocystis pyrifera', category: 'algae', emoji: '🌿', form: 'kelp', color: '#4a7a52', sub: '温带冷水海域', range: '北美西海岸等', size: '可长达 60 m', lifespan: '数年', summary: '世界上生长最快的藻类之一。', fact: '生长旺季每天可延长 60 cm。' }),
    plant({ id: 'staghorn-coral', name: '鹿角珊瑚', nameEn: 'Staghorn Coral', scientificName: 'Acropora cervicornis', category: 'coral', emoji: '🪸', form: 'coral', color: '#d88a72', sub: '热带浅海珊瑚礁', range: '太平洋热带海域', size: '分支可达数米', lifespan: '数十年', summary: '造礁珊瑚，为鱼类提供庇护。', fact: '与虫黄藻共生获取能量。' }),
    plant({ id: 'eelgrass', name: '大叶藻', nameEn: 'Eelgrass', scientificName: 'Zostera marina', category: 'aquatic', emoji: '🌱', form: 'seagrass', color: '#4a8a6a', sub: '浅海海草床', range: '北太平洋温带海岸', size: '叶长可达 1 m', lifespan: '多年生', summary: '海草床是许多海洋动物的育幼场。', fact: '能在水下开花并完成授粉。' }),
    plant({ id: 'coconut-palm', name: '椰子树', nameEn: 'Coconut Palm', scientificName: 'Cocos nucifera', category: 'tree', emoji: '🥥', form: 'palm', color: '#6a9a42', sub: '热带岛屿海岸', range: '太平洋热带岛屿', size: '高达 30 m', lifespan: '约 80 年', summary: '热带海岛的标志性树种。', fact: '果实能漂浮很远，借海流传播。' })
  ],
  atlantic: [
    plant({ id: 'sargassum', name: '马尾藻', nameEn: 'Sargassum', scientificName: 'Sargassum natans', category: 'algae', emoji: '🌿', form: 'kelp', color: '#8a8a42', sub: '马尾藻海', range: '北大西洋马尾藻海', size: '漂浮成片', lifespan: '多年生', summary: '漂浮藻类形成独特的海上生态系统。', fact: '为海龟和幼鱼提供庇护。' }),
    plant({ id: 'atlantic-kelp', name: '海带', nameEn: 'Kelp', scientificName: 'Laminaria digitata', category: 'algae', emoji: '🌿', form: 'kelp', color: '#5a7a42', sub: '北大西洋冷水海岸', range: '欧洲和北美大西洋岸', size: '长达数米', lifespan: '数年', summary: '大型褐藻，形成海底森林。', fact: '富含碘和褐藻胶。' }),
    plant({ id: 'saltmarsh-grass', name: '米草', nameEn: 'Cordgrass', scientificName: 'Spartina alterniflora', category: 'herb', emoji: '🌾', form: 'grass', color: '#9a9a52', sub: '大西洋潮间带', range: '北美和欧洲大西洋岸', size: '高约 2 m', lifespan: '多年生', summary: '盐沼先锋植物，能促淤造陆。', fact: '能耐受周期性的海水淹没。' }),
    plant({ id: 'atlantic-coral', name: '大西洋珊瑚', nameEn: 'Atlantic Coral', scientificName: 'Acropora palmata', category: 'coral', emoji: '🪸', form: 'coral', color: '#d88a5a', sub: '西大西洋珊瑚礁', range: '加勒比海和巴西沿岸', size: '群体数米', lifespan: '数十年', summary: '西大西洋礁区的构建者。', fact: '对海水升温非常敏感。' })
  ],
  indian: [
    plant({ id: 'indian-mangrove', name: '红树', nameEn: 'Indian Mangrove', scientificName: 'Rhizophora mucronata', category: 'tree', emoji: '🌳', form: 'mangrove', color: '#4a6a42', sub: '印度洋海岸红树林', range: '东非、南亚和东南亚海岸', size: '高达 25 m', lifespan: '数十年', summary: '海岸防护林，支柱根发达。', fact: '胎生幼苗可随水漂流到远处扎根。' }),
    plant({ id: 'indian-seagrass', name: '印度洋海草', nameEn: 'Indo-Pacific Seagrass', scientificName: 'Cymodocea rotundata', category: 'aquatic', emoji: '🌱', form: 'seagrass', color: '#5a9a6a', sub: '印度洋浅海', range: '印度洋热带海岸', size: '叶长数十厘米', lifespan: '多年生', summary: '为儒艮和海龟提供食物。', fact: '靠匍匐茎扩展成大片海草床。' }),
    plant({ id: 'indian-coral', name: '印度洋鹿角珊瑚', nameEn: 'Indian Staghorn Coral', scientificName: 'Acropora formosa', category: 'coral', emoji: '🪸', form: 'coral', color: '#e09070', sub: '印度洋珊瑚礁', range: '马尔代夫、红海等', size: '分支数米', lifespan: '数十年', summary: '印度洋礁区的主要造礁种。', fact: '白化后若水温恢复可缓慢恢复。' }),
    plant({ id: 'screw-pine', name: '露兜树', nameEn: 'Screw Pine', scientificName: 'Pandanus odorifer', category: 'tree', emoji: '🌴', form: 'palm', color: '#6a8a42', sub: '热带海岸', range: '印度洋沿岸岛屿', size: '高达 15 m', lifespan: '数十年', summary: '海岸防风树种，叶片螺旋排列。', fact: '叶片可用来编织席子。' })
  ],
  arctic: [
    plant({ id: 'arctic-moss', name: '北极苔藓', nameEn: 'Arctic Moss', scientificName: 'Hylocomium splendens', category: 'lichen', emoji: '🌿', form: 'crust', color: '#6a8060', sub: '北极苔原', range: '环北极地区', size: '高数厘米', lifespan: '多年生', summary: '苔原的主要地被，能保温保湿。', fact: '一年只能生长几毫米。' }),
    plant({ id: 'reindeer-lichen', name: '驯鹿地衣', nameEn: 'Reindeer Lichen', scientificName: 'Cladonia rangiferina', category: 'lichen', emoji: '🍀', form: 'coral', color: '#a8b8a0', sub: '北极苔原', range: '环北极地区', size: '高约 10 cm', lifespan: '数十年', summary: '驯鹿冬季的重要食物。', fact: '是真菌与藻类的共生体。' }),
    plant({ id: 'arctic-ice-algae', name: '北极冰藻', nameEn: 'Arctic Ice Algae', scientificName: 'Chlamydomonas spp.', category: 'algae', emoji: '❄️', form: 'crust', color: '#a8a0c8', sub: '海冰底部', range: '北冰洋', size: '显微级', lifespan: '季节性', summary: '冰下的初级生产者。', fact: '为磷虾等小动物提供食物。' }),
    plant({ id: 'arctic-willow', name: '北极柳', nameEn: 'Arctic Willow', scientificName: 'Salix arctica', category: 'shrub', emoji: '🌱', form: 'shrub', color: '#8a9a6a', sub: '北极苔原', range: '环北极地区', size: '高约 10–30 cm', lifespan: '数十年', summary: '世界上最小的柳树之一。', fact: '贴地生长以躲避寒风。' })
  ]
}

/** 扁平列表，附带所属区域，供图鉴和深链使用。 */
export function allPlants() {
  const out = []
  for (const [habitatId, list] of Object.entries(PLANTS_BY_REGION)) {
    const habitatName = HABITATS.find((item) => item.id === habitatId)?.name || habitatId
    for (const item of list) out.push({ ...item, habitatId, habitatName })
  }
  return out
}

export function plantCategoryName(id) {
  return PLANT_CATEGORIES.find((item) => item.id === id)?.name || id
}
