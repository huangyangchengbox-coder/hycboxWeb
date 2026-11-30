/**
 * 诗词古文 · 选集。
 * 纯文本内置（不依赖 /book-files/），供 LibraryView 的「诗词古文」沉浸式阅读区使用。
 * 字段说明：
 * - lines：按句切分，展示时每句一列竖排，逐句入场
 * - theme：视觉主题（纸面光晕与印章配色），见 PoetryGallery.vue
 * - note：简短赏析
 * - excerpt：长文仅收录节选
 */
export const POETRY = [
  {
    id: 'jing-ye-si',
    title: '静夜思',
    author: '李白',
    dynasty: '唐',
    genre: '五言绝句',
    theme: 'moon',
    lines: ['床前明月光，疑是地上霜。', '举头望明月，低头思故乡。'],
    note: '语言极简，以月光与霜的错觉写游子思乡；「举头」「低头」一抬一俯，把乡愁收在无声的动作里。'
  },
  {
    id: 'chun-xiao',
    title: '春晓',
    author: '孟浩然',
    dynasty: '唐',
    genre: '五言绝句',
    theme: 'spring',
    lines: ['春眠不觉晓，处处闻啼鸟。', '夜来风雨声，花落知多少。'],
    note: '写春睡初醒的听觉印象：鸟啼、风雨、落花，不着痕迹地由喜春转入惜春。'
  },
  {
    id: 'zhu-li-guan',
    title: '竹里馆',
    author: '王维',
    dynasty: '唐',
    genre: '五言绝句',
    theme: 'bamboo',
    lines: ['独坐幽篁里，弹琴复长啸。', '深林人不知，明月来相照。'],
    note: '幽篁独坐，弹琴长啸，无人知而明月相照，写出隐者清寂自适的心境。'
  },
  {
    id: 'jiang-xue',
    title: '江雪',
    author: '柳宗元',
    dynasty: '唐',
    genre: '五言绝句',
    theme: 'snow',
    lines: ['千山鸟飞绝，万径人踪灭。', '孤舟蓑笠翁，独钓寒江雪。'],
    note: '二十字写尽天地孤寒：千山万径皆绝，唯余一舟一翁一竿，孤高绝俗。'
  },
  {
    id: 'shan-ju-qiu-ming',
    title: '山居秋暝',
    author: '王维',
    dynasty: '唐',
    genre: '五言律诗',
    theme: 'autumn',
    lines: [
      '空山新雨后，天气晚来秋。',
      '明月松间照，清泉石上流。',
      '竹喧归浣女，莲动下渔舟。',
      '随意春芳歇，王孙自可留。'
    ],
    note: '雨后秋山，月照松林、泉流石上，浣女渔舟次第归来，诗中有画，画中有声。'
  },
  {
    id: 'deng-gao',
    title: '登高',
    author: '杜甫',
    dynasty: '唐',
    genre: '七言律诗',
    theme: 'river',
    lines: [
      '风急天高猿啸哀，渚清沙白鸟飞回。',
      '无边落木萧萧下，不尽长江滚滚来。',
      '万里悲秋常作客，百年多病独登台。',
      '艰难苦恨繁霜鬓，潦倒新停浊酒杯。'
    ],
    note: '前四句写秋江景象，后四句写身世飘零；八句皆对，沉郁顿挫，被誉为「古今七律第一」。'
  },
  {
    id: 'jin-se',
    title: '锦瑟',
    author: '李商隐',
    dynasty: '唐',
    genre: '七言律诗',
    theme: 'moon',
    lines: [
      '锦瑟无端五十弦，一弦一柱思华年。',
      '庄生晓梦迷蝴蝶，望帝春心托杜鹃。',
      '沧海月明珠有泪，蓝田日暖玉生烟。',
      '此情可待成追忆，只是当时已惘然。'
    ],
    note: '以锦瑟起兴，庄生、望帝、沧海、蓝田四组意象交织，追忆华年，怅惘难解。'
  },
  {
    id: 'wang-lu-shan-pu-bu',
    title: '望庐山瀑布',
    author: '李白',
    dynasty: '唐',
    genre: '七言绝句',
    theme: 'river',
    lines: ['日照香炉生紫烟，遥看瀑布挂前川。', '飞流直下三千尺，疑是银河落九天。'],
    note: '「挂前川」「三千尺」「银河落九天」层层夸张，把瀑布飞泻的雄奇写到极处。'
  },
  {
    id: 'qiang-jin-jiu',
    title: '将进酒',
    author: '李白',
    dynasty: '唐',
    genre: '乐府歌行',
    theme: 'dusk',
    lines: [
      '君不见，黄河之水天上来，奔流到海不复回。',
      '君不见，高堂明镜悲白发，朝如青丝暮成雪。',
      '人生得意须尽欢，莫使金樽空对月。',
      '天生我材必有用，千金散尽还复来。',
      '烹羊宰牛且为乐，会须一饮三百杯。',
      '岑夫子，丹丘生，将进酒，杯莫停。',
      '与君歌一曲，请君为我倾耳听。',
      '钟鼓馔玉不足贵，但愿长醉不复醒。',
      '古来圣贤皆寂寞，惟有饮者留其名。',
      '陈王昔时宴平乐，斗酒十千恣欢谑。',
      '主人何为言少钱，径须沽取对君酌。',
      '五花马，千金裘，呼儿将出换美酒，与尔同销万古愁。'
    ],
    note: '借酒抒怀：悲叹时光易逝，又高唱「天生我材必有用」，豪放中自有沉痛。'
  },
  {
    id: 'yin-jiu-qi-wu',
    title: '饮酒·其五',
    author: '陶渊明',
    dynasty: '东晋',
    genre: '五言古诗',
    theme: 'autumn',
    lines: [
      '结庐在人境，而无车马喧。',
      '问君何能尔？心远地自偏。',
      '采菊东篱下，悠然见南山。',
      '山气日夕佳，飞鸟相与还。',
      '此中有真意，欲辨已忘言。'
    ],
    note: '结庐人境而无车马之喧，采菊见山，于日常景物中得「此中有真意」的自足。'
  },
  {
    id: 'gui-qu-lai-xi',
    title: '归去来兮辞·节选',
    author: '陶渊明',
    dynasty: '东晋',
    genre: '辞',
    theme: 'bamboo',
    excerpt: true,
    lines: [
      '归去来兮，田园将芜胡不归？',
      '既自以心为形役，奚惆怅而独悲？',
      '悟已往之不谏，知来者之可追。',
      '实迷途其未远，觉今是而昨非。',
      '舟遥遥以轻飏，风飘飘而吹衣。',
      '问征夫以前路，恨晨光之熹微。'
    ],
    note: '辞官归田的宣言：写迷途知返的欣悦与归途的轻快，也写对田园的急切思念。'
  },
  {
    id: 'shui-diao-ge-tou',
    title: '水调歌头·明月几时有',
    author: '苏轼',
    dynasty: '宋',
    genre: '词',
    theme: 'moon',
    lines: [
      '明月几时有？把酒问青天。',
      '不知天上宫阙，今夕是何年。',
      '我欲乘风归去，又恐琼楼玉宇，高处不胜寒。',
      '起舞弄清影，何似在人间。',
      '转朱阁，低绮户，照无眠。',
      '不应有恨，何事长向别时圆？',
      '人有悲欢离合，月有阴晴圆缺，此事古难全。',
      '但愿人长久，千里共婵娟。'
    ],
    note: '中秋怀人：由问月、欲归天上，到承认「悲欢离合」之常，终以「千里共婵娟」相祝，旷达中含深情。'
  },
  {
    id: 'nian-nu-jiao',
    title: '念奴娇·赤壁怀古',
    author: '苏轼',
    dynasty: '宋',
    genre: '词',
    theme: 'river',
    lines: [
      '大江东去，浪淘尽，千古风流人物。',
      '故垒西边，人道是，三国周郎赤壁。',
      '乱石穿空，惊涛拍岸，卷起千堆雪。',
      '江山如画，一时多少豪杰。',
      '遥想公瑾当年，小乔初嫁了，雄姿英发。',
      '羽扇纶巾，谈笑间，樯橹灰飞烟灭。',
      '故国神游，多情应笑我，早生华发。',
      '人生如梦，一尊还酹江月。'
    ],
    note: '大江东去起笔，怀想周瑜功业，反照自身华发；豪放而苍凉，是豪放词的代表作。'
  },
  {
    id: 'sheng-sheng-man',
    title: '声声慢·寻寻觅觅',
    author: '李清照',
    dynasty: '宋',
    genre: '词',
    theme: 'autumn',
    lines: [
      '寻寻觅觅，冷冷清清，凄凄惨惨戚戚。',
      '乍暖还寒时候，最难将息。',
      '三杯两盏淡酒，怎敌他、晚来风急？',
      '雁过也，正伤心，却是旧时相识。',
      '满地黄花堆积，憔悴损，如今有谁堪摘？',
      '守着窗儿，独自怎生得黑？',
      '梧桐更兼细雨，到黄昏、点点滴滴。',
      '这次第，怎一个愁字了得！'
    ],
    note: '连用叠字写尽寻觅无着的凄冷；淡酒、过雁、黄花、细雨层层递进，愁绪到底。'
  },
  {
    id: 'qing-yu-an',
    title: '青玉案·元夕',
    author: '辛弃疾',
    dynasty: '宋',
    genre: '词',
    theme: 'dusk',
    lines: [
      '东风夜放花千树，更吹落、星如雨。',
      '宝马雕车香满路。',
      '凤箫声动，玉壶光转，一夜鱼龙舞。',
      '蛾儿雪柳黄金缕，笑语盈盈暗香去。',
      '众里寻他千百度，蓦然回首，那人却在，灯火阑珊处。'
    ],
    note: '极写元宵灯火之盛，收于「蓦然回首，那人却在，灯火阑珊处」；冷热对照，寄寓孤高。'
  },
  {
    id: 'yu-mei-ren',
    title: '虞美人·春花秋月何时了',
    author: '李煜',
    dynasty: '南唐',
    genre: '词',
    theme: 'river',
    lines: [
      '春花秋月何时了？往事知多少。',
      '小楼昨夜又东风，故国不堪回首月明中。',
      '雕栏玉砌应犹在，只是朱颜改。',
      '问君能有几多愁？恰似一江春水向东流。'
    ],
    note: '以春花秋月起兴，问「往事知多少」；末句以一江春水喻愁，亡国之痛绵延不尽。'
  },
  {
    id: 'huan-xi-sha',
    title: '浣溪沙·一曲新词酒一杯',
    author: '晏殊',
    dynasty: '宋',
    genre: '词',
    theme: 'autumn',
    lines: [
      '一曲新词酒一杯，去年天气旧亭台。',
      '夕阳西下几时回？',
      '无可奈何花落去，似曾相识燕归来。',
      '小园香径独徘徊。'
    ],
    note: '由新词旧亭台起兴，写花落燕归的循环与「无可奈何」的怅惘，圆转含情。'
  },
  {
    id: 'lou-shi-ming',
    title: '陋室铭',
    author: '刘禹锡',
    dynasty: '唐',
    genre: '铭',
    theme: 'ink',
    lines: [
      '山不在高，有仙则名。',
      '水不在深，有龙则灵。',
      '斯是陋室，惟吾德馨。',
      '苔痕上阶绿，草色入帘青。',
      '谈笑有鸿儒，往来无白丁。',
      '可以调素琴，阅金经。',
      '无丝竹之乱耳，无案牍之劳形。',
      '南阳诸葛庐，西蜀子云亭。',
      '孔子云：何陋之有？'
    ],
    note: '以山水起兴，写陋室之雅与主人之德；「惟吾德馨」点题，末引孔子语作结，简劲有力。'
  },
  {
    id: 'yue-yang-lou-ji',
    title: '岳阳楼记·节选',
    author: '范仲淹',
    dynasty: '宋',
    genre: '记',
    theme: 'river',
    excerpt: true,
    lines: [
      '至若春和景明，波澜不惊，上下天光，一碧万顷；',
      '沙鸥翔集，锦鳞游泳；',
      '岸芷汀兰，郁郁青青。',
      '而或长烟一空，皓月千里，浮光跃金，静影沉璧；',
      '渔歌互答，此乐何极！'
    ],
    note: '写洞庭春景与月夜渔歌之美；后文由「不以物喜，不以己悲」引出忧乐天下的怀抱，境界由此开阔。'
  },
  {
    id: 'chi-bi-fu',
    title: '赤壁赋·节选',
    author: '苏轼',
    dynasty: '宋',
    genre: '赋',
    theme: 'moon',
    excerpt: true,
    lines: [
      '白露横江，水光接天。',
      '纵一苇之所如，凌万顷之茫然。',
      '浩浩乎如冯虚御风，而不知其所止；',
      '飘飘乎如遗世独立，羽化而登仙。'
    ],
    note: '泛舟赤壁之下，白露横江、水光接天，写凌虚御风、羽化登仙的超然之感，为后文主客问答张本。'
  },
  {
    id: 'liang-zhou-ci',
    title: '凉州词',
    author: '王之涣',
    dynasty: '唐',
    genre: '七言绝句',
    theme: 'desert',
    lines: ['黄河远上白云间，一片孤城万仞山。', '羌笛何须怨杨柳，春风不度玉门关。'],
    note: '前两句以黄河、白云、孤城、万仞山写塞外苍茫；后两句借羌笛《折杨柳》翻出「春风不度玉门关」，怨而不怒，苍凉含蓄。'
  },
  {
    id: 'shi-zhi-sai-shang',
    title: '使至塞上',
    author: '王维',
    dynasty: '唐',
    genre: '五言律诗',
    theme: 'desert',
    lines: [
      '单车欲问边，属国过居延。',
      '征蓬出汉塞，归雁入胡天。',
      '大漠孤烟直，长河落日圆。',
      '萧关逢候骑，都护在燕然。'
    ],
    note: '出使途中所见，以征蓬、归雁自况；「大漠孤烟直，长河落日圆」用极简线条写塞外壮阔，被王国维誉为「千古壮观」。'
  },
  {
    id: 'chu-sai',
    title: '出塞',
    author: '王昌龄',
    dynasty: '唐',
    genre: '七言绝句',
    theme: 'desert',
    lines: ['秦时明月汉时关，万里长征人未还。', '但使龙城飞将在，不教胡马度阴山。'],
    note: '首句把眼前边关拉入千年历史，次句写征人未还之悲；后两句寄望良将，雄浑悲壮，明人推为唐人七绝的压卷之作。'
  }
]

/**
 * 每首诗的水墨载体（展示层，不入正文数据）：
 * scroll 宣纸卷轴 / bamboo 竹简 / stone 摩崖石刻 / silk 绢帛 /
 * fan 折扇 / lantern 灯影 / moon 月下素笺 / snow 雪笺
 */
const CARRIER_BY_ID = {
  'jing-ye-si': 'moon',
  'chun-xiao': 'fan',
  'zhu-li-guan': 'bamboo',
  'jiang-xue': 'snow',
  'shan-ju-qiu-ming': 'silk',
  'deng-gao': 'stone',
  'jin-se': 'silk',
  'wang-lu-shan-pu-bu': 'stone',
  'qiang-jin-jiu': 'silk',
  'yin-jiu-qi-wu': 'bamboo',
  'gui-qu-lai-xi': 'bamboo',
  'shui-diao-ge-tou': 'moon',
  'nian-nu-jiao': 'stone',
  'sheng-sheng-man': 'scroll',
  'qing-yu-an': 'lantern',
  'yu-mei-ren': 'scroll',
  'huan-xi-sha': 'fan',
  'lou-shi-ming': 'bamboo',
  'yue-yang-lou-ji': 'scroll',
  'chi-bi-fu': 'moon',
  'liang-zhou-ci': 'sand',
  'shi-zhi-sai-shang': 'sand',
  'chu-sai': 'sand'
}

// 每首诗对应的粒子显字特效
export const EFFECT_BY_ID = {
  'jing-ye-si': 'beam',
  'chun-xiao': 'petal',
  'zhu-li-guan': 'fog',
  'jiang-xue': 'ice',
  'shan-ju-qiu-ming': 'cloud',
  'deng-gao': 'dust',
  'jin-se': 'ink',
  'wang-lu-shan-pu-bu': 'tide',
  'qiang-jin-jiu': 'ink',
  'lou-shi-ming': 'firefly',
  'shui-diao-ge-tou': 'beam',
  'nian-nu-jiao': 'tide',
  'sheng-sheng-man': 'fog',
  'qing-yu-an': 'firefly',
  'huan-xi-sha': 'petal',
  'yue-yang-lou-ji': 'cloud',
  'chi-bi-fu': 'tide',
  'yin-jiu-qi-wu': 'fog',
  'gui-qu-lai-xi': 'cloud',
  'yu-mei-ren': 'ink',
  'liang-zhou-ci': 'sand',
  'shi-zhi-sai-shang': 'sand',
  'chu-sai': 'sand'
}

/** 带载体的完整选集（组件使用） */
export const POEMS = POETRY.map((poem) => ({
  ...poem,
  carrier: CARRIER_BY_ID[poem.id] || 'scroll'
}))
