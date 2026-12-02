/**
 * 知识穿越机 · 分层数据。
 *
 * 一条由宏观到微观的航线：
 *   宇宙 → 地球 → 大陆 → 生态 → 动物 → 身体结构 → 具体知识模块
 *
 * 每一层都可以点，每一层都比上一层更近。最后的 anatomy 会桥接到站内已有的
 * 知识模块（/micro、/wildlife、/life、/chem、/math、/sky ...），所以穿越机本身
 * 不是终点，而是进入知识的一扇门。
 *
 * 坐标约定：lat 纬度（北正），lng 经度（东正），与地球贴图对齐。
 */

/** 大陆层。accent 是该大陆在地球/大陆景色里的主色。 */
export const CONTINENTS = [
  {
    id: 'asia',
    name: '亚洲',
    en: 'ASIA',
    lat: 34,
    lng: 100,
    accent: '#f4b942',
    blurb: '世界最大的大陆，从寒温带针叶林一路铺到热带雨林。',
    city: { id: 'shanghai', name: '上海', en: 'SHANGHAI', icon: '🌆' },
    ecosystems: [
      {
        id: 'forest',
        name: '温带森林',
        en: 'TEMPERATE FOREST',
        icon: '🌲',
        accent: '#4ade80',
        blurb: '四季分明，落叶与针叶混生，是大型猫科和鹿类的家园。',
        animals: [
          {
            id: 'tiger',
            name: '东北虎',
            en: 'SIBERIAN TIGER',
            latin: 'Panthera tigris altaica',
            icon: '🐅',
            blurb: '现存最大的猫科动物，独居，靠伏击捕食。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '支撑与杠杆：四肢骨如何承重与发力' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '爆发力的来源：快肌纤维与跳跃' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '供氧：从血液到线粒体' }
            ]
          },
          {
            id: 'deer',
            name: '梅花鹿',
            en: 'SIKA DEER',
            latin: 'Cervus nippon',
            icon: '🦌',
            blurb: '群居的鹿科动物，靠听觉与嗅觉预警。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '长腿与奔跑：反刍动物的骨骼适应' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '耐力奔跑的肌纤维类型' },
              { label: '神经', part: '神经系统', route: '/micro?mode=body', note: '警报反射：从耳到腿的反应链' }
            ]
          },
          {
            id: 'owl',
            name: '长耳鸮',
            en: 'LONG-EARED OWL',
            latin: 'Asio otus',
            icon: '🦉',
            blurb: '夜行猛禽，听觉定位极准。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '中空骨与轻量化飞行' },
              { label: '神经', part: '神经系统', route: '/micro?mode=body', note: '不对称耳孔与声源定位' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '高代谢率与飞行供能' }
            ]
          }
        ]
      },
      {
        id: 'grassland',
        name: '草原',
        en: 'GRASSLAND',
        icon: '🌾',
        accent: '#c9b458',
        blurb: '开阔的草本植被，食物链清晰，捕食者与猎物长期博弈。',
        animals: [
          {
            id: 'wolf',
            name: '灰狼',
            en: 'GRAY WOLF',
            latin: 'Canis lupus',
            icon: '🐺',
            blurb: '群居的顶级捕食者，协同围猎。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '长距离奔跑的骨架' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '持续追猎的慢肌纤维' },
              { label: '神经', part: '神经系统', route: '/micro?mode=body', note: '嗅觉与社会行为的神经基础' }
            ]
          },
          {
            id: 'antelope',
            name: '黄羊',
            en: 'MONGOLIAN GAZELLE',
            latin: 'Procapra gutturosa',
            icon: '🦌',
            blurb: '草原上的迁徙性有蹄类，善奔跑。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '弹跳与高速的四肢结构' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '快肌与逃逸冲刺' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '长跑中的氧气运输' }
            ]
          }
        ]
      },
      {
        id: 'desert',
        name: '沙漠',
        en: 'DESERT',
        icon: '🏜️',
        accent: '#e0a458',
        blurb: '水稀缺，昼夜温差大，生命把节水做到了极致。',
        animals: [
          {
            id: 'camel',
            name: '双峰驼',
            en: 'BACTRIAN CAMEL',
            latin: 'Camelus bactrianus',
            icon: '🐫',
            blurb: '耐旱，驼峰储存脂肪而非水。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '宽大脚掌与沙地承重' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '节水：浓缩尿液与体温调节' },
              { label: '消化', part: '消化系统', route: '/micro?mode=cell', note: '反刍与粗纤维分解' }
            ]
          }
        ]
      },
      {
        id: 'ocean',
        name: '近海',
        en: 'COASTAL SEA',
        icon: '🌊',
        accent: '#38bdf8',
        blurb: '陆架浅海，光照充足，浮游生物撑起整条食物链。',
        animals: [
          {
            id: 'dolphin',
            name: '中华白海豚',
            en: 'INDO-PACIFIC HUMPBACK DOLPHIN',
            latin: 'Sousa chinensis',
            icon: '🐬',
            blurb: '近岸小型海豚，靠回声定位。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '退化后肢与流线型身体' },
              { label: '神经', part: '神经系统', route: '/micro?mode=body', note: '回声定位的声学神经通路' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '潜水时的血流分配' }
            ]
          },
          {
            id: 'turtle',
            name: '绿海龟',
            en: 'GREEN SEA TURTLE',
            latin: 'Chelonia mydas',
            icon: '🐢',
            blurb: '洄游数千公里，回到出生海滩产卵。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '背甲与肩带的融合' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '长时间屏息的代谢策略' },
              { label: '神经', part: '神经系统', route: '/micro?mode=body', note: '地磁导航的感知基础' }
            ]
          }
        ]
      }
    ],
    figures: [
      {
        id: 'zhangheng',
        name: '张衡',
        en: 'ZHANG HENG',
        icon: '🔭',
        field: '天文 · 地震',
        module: '天文台',
        lat: 34.6,
        lng: 112.5,
        route: '/sky',
        note: '浑天仪与候风地动仪，把天与地都纳入观测。'
      },
      {
        id: 'lishizhen',
        name: '李时珍',
        en: 'LI SHIZHEN',
        icon: '🌿',
        field: '生物 · 医药',
        module: '动物百科',
        lat: 30.2,
        lng: 115.5,
        route: '/wildlife',
        note: '《本草纲目》，以形态与习性分类万物。'
      },
      {
        id: 'hualuogeng',
        name: '华罗庚',
        en: 'HUA LUOGENG',
        icon: '∑',
        field: '数学',
        module: '数学可视化',
        lat: 31.7,
        lng: 119.9,
        route: '/math',
        note: '数论与统筹法，把抽象带进日常。'
      }
    ]
  },
  {
    id: 'africa',
    name: '非洲',
    en: 'AFRICA',
    lat: 2,
    lng: 22,
    accent: '#e07a5f',
    blurb: '赤道穿过中部，草原与雨林并存，是大型动物的王国。',
    city: { id: 'nairobi', name: '内罗毕', en: 'NAIROBI', icon: '🏙️' },
    ecosystems: [
      {
        id: 'savanna',
        name: '热带草原',
        en: 'SAVANNA',
        icon: '🦁',
        accent: '#d99a4e',
        blurb: '旱雨两季分明，角马与狮群在这里演绎捕食与迁徙。',
        animals: [
          {
            id: 'lion',
            name: '非洲狮',
            en: 'AFRICAN LION',
            latin: 'Panthera leo',
            icon: '🦁',
            blurb: '群居的猫科，雌狮承担主要捕猎。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '力量型骨架与扑击' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '短距离爆发的快肌' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '冲刺时的供氧' }
            ]
          },
          {
            id: 'elephant',
            name: '非洲象',
            en: 'AFRICAN ELEPHANT',
            latin: 'Loxodonta africana',
            icon: '🐘',
            blurb: '陆地上最大的动物，象鼻是多功能的器官。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '巨型陆生动物如何支撑体重' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '象鼻的数万条肌肉束' },
              { label: '神经', part: '神经系统', route: '/micro?mode=body', note: '低频声波交流与记忆' }
            ]
          },
          {
            id: 'giraffe',
            name: '长颈鹿',
            en: 'GIRAFFE',
            latin: 'Giraffa camelopardalis',
            icon: '🦒',
            blurb: '最高的陆生动物，长颈带来独特的循环挑战。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '七节颈椎被拉长' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '高压泵血与低头不晕的机制' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '颈部肌肉与抬头' }
            ]
          }
        ]
      },
      {
        id: 'rainforest',
        name: '热带雨林',
        en: 'RAINFOREST',
        icon: '🌴',
        accent: '#3fa66a',
        blurb: '垂直分层的密林，物种密度全球最高。',
        animals: [
          {
            id: 'gorilla',
            name: '山地大猩猩',
            en: 'MOUNTAIN GORILLA',
            latin: 'Gorilla beringei beringei',
            icon: '🦍',
            blurb: '温和的植食性灵长类，家族群居。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '指关节行走的骨骼适应' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '上肢力量与攀爬' },
              { label: '神经', part: '神经系统', route: '/micro?mode=body', note: '工具使用与社会学习' }
            ]
          }
        ]
      }
    ],
    figures: [
      {
        id: 'lucy',
        name: '露西',
        en: 'LUCY · A.L. 288-1',
        icon: '🦴',
        field: '古人类 · 演化',
        module: '生命的故事',
        lat: 11.5,
        lng: 40.5,
        route: '/life',
        note: '320 万年前的南方古猿骨架，直立行走的证据就藏在这副髋骨里。'
      }
    ]
  },
  {
    id: 'europe',
    name: '欧洲',
    en: 'EUROPE',
    lat: 50,
    lng: 15,
    accent: '#7aa2f7',
    blurb: '温带海洋与大陆性气候交汇，近代科学的重要发源地。',
    city: { id: 'amsterdam', name: '阿姆斯特丹', en: 'AMSTERDAM', icon: '🌉' },
    ecosystems: [
      {
        id: 'woodland',
        name: '温带阔叶林',
        en: 'BROADLEAF WOODLAND',
        icon: '🌳',
        accent: '#6fbf73',
        blurb: '橡树与山毛榉为主，四季变化清晰。',
        animals: [
          {
            id: 'fox',
            name: '赤狐',
            en: 'RED FOX',
            latin: 'Vulpes vulpes',
            icon: '🦊',
            blurb: '适应力极强的犬科，城市与森林都能生存。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '轻盈骨架与敏捷转向' },
              { label: '神经', part: '神经系统', route: '/micro?mode=body', note: '敏锐听觉与嗅觉' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '夜行活动的代谢' }
            ]
          },
          {
            id: 'boar',
            name: '野猪',
            en: 'WILD BOAR',
            latin: 'Sus scrofa',
            icon: '🐗',
            blurb: '杂食，拱土觅食，家族群活动。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '强壮头骨与拱鼻' },
              { label: '消化', part: '消化系统', route: '/micro?mode=cell', note: '杂食性消化道' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '冲撞与掘土的力量' }
            ]
          }
        ]
      }
    ],
    figures: [
      {
        id: 'newton',
        name: '牛顿',
        en: 'ISAAC NEWTON',
        icon: '🍎',
        field: '物理 · 数学',
        module: '运动数学',
        lat: 52.9,
        lng: -0.6,
        route: '/sportmath',
        note: '万有引力与运动定律，让天体与地面遵循同一套公式。'
      },
      {
        id: 'mendeleev',
        name: '门捷列夫',
        en: 'DMITRI MENDELEEV',
        icon: '⚗️',
        field: '化学',
        module: '化学',
        lat: 59.9,
        lng: 30.3,
        route: '/chem',
        note: '元素周期表，把 118 位居民排进同一张网。'
      },
      {
        id: 'euler',
        name: '欧拉',
        en: 'LEONHARD EULER',
        icon: '∞',
        field: '数学',
        module: '数学可视化',
        lat: 47.6,
        lng: 7.6,
        route: '/math',
        note: '从分形到复分析，处处都有他的名字。'
      }
    ]
  },
  {
    id: 'namerica',
    name: '北美洲',
    en: 'NORTH AMERICA',
    lat: 45,
    lng: -100,
    accent: '#8ab4f8',
    blurb: '从北极苔原到热带雨林，气候带跨度极大。',
    city: { id: 'toronto', name: '多伦多', en: 'TORONTO', icon: '🌃' },
    ecosystems: [
      {
        id: 'taiga',
        name: '针叶林',
        en: 'TAIGA',
        icon: '🌲',
        accent: '#4b8f6a',
        blurb: '高纬度针叶林，冬季漫长，是北半球最大的森林带。',
        animals: [
          {
            id: 'bear',
            name: '美洲黑熊',
            en: 'AMERICAN BLACK BEAR',
            latin: 'Ursus americanus',
            icon: '🐻',
            blurb: '杂食，冬季冬眠，嗅觉极其灵敏。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '熊掌与直立行走' },
              { label: '消化', part: '消化系统', route: '/micro?mode=cell', note: '杂食与冬眠前的储能' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '冬眠时的心率下降' }
            ]
          }
        ]
      }
    ],
    figures: [
      {
        id: 'morgan',
        name: '摩尔根',
        en: 'THOMAS HUNT MORGAN',
        icon: '🧬',
        field: '遗传',
        module: 'DNA 与基因',
        lat: 42.4,
        lng: -71.1,
        route: '/micro?mode=dna',
        note: '果蝇实验把基因定位到染色体上。'
      }
    ]
  },
  {
    id: 'samerica',
    name: '南美洲',
    en: 'SOUTH AMERICA',
    lat: -15,
    lng: -60,
    accent: '#f28e8e',
    blurb: '亚马孙雨林与安第斯山脉，生物多样性极高。',
    city: { id: 'saopaulo', name: '圣保罗', en: 'SÃO PAULO', icon: '🏙️' },
    ecosystems: [
      {
        id: 'amazon',
        name: '亚马孙雨林',
        en: 'AMAZON',
        icon: '🦜',
        accent: '#2fa36b',
        blurb: '地球之肺，垂直分层复杂，物种数以百万计。',
        animals: [
          {
            id: 'macaw',
            name: '金刚鹦鹉',
            en: 'MACAW',
            latin: 'Ara ararauna',
            icon: '🦜',
            blurb: '色彩鲜艳的攀禽，喙能咬开硬壳果实。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '轻质骨与喙的结构' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '胸肌与飞行' },
              { label: '神经', part: '神经系统', route: '/micro?mode=body', note: '鸣叫与学习' }
            ]
          }
        ]
      }
    ],
    figures: [
      {
        id: 'darwin',
        name: '达尔文',
        en: 'CHARLES DARWIN',
        icon: '🐦',
        field: '演化 · 生物',
        module: '生命的故事',
        lat: -0.7,
        lng: -90.3,
        route: '/life',
        note: '在加拉帕戈斯的地雀喙上看出自然选择，把生命连成一棵树。'
      }
    ]
  },
  {
    id: 'oceania',
    name: '大洋洲',
    en: 'OCEANIA',
    lat: -25,
    lng: 135,
    accent: '#5ec8b0',
    blurb: '长期孤立的大陆，演化出许多独特的物种。',
    city: { id: 'sydney', name: '悉尼', en: 'SYDNEY', icon: '🌉' },
    ecosystems: [
      {
        id: 'outback',
        name: '内陆荒漠',
        en: 'OUTBACK',
        icon: '🦘',
        accent: '#d9a05b',
        blurb: '干旱贫瘠，物种以独特的方式适应缺水环境。',
        animals: [
          {
            id: 'kangaroo',
            name: '红大袋鼠',
            en: 'RED KANGAROO',
            latin: 'Osphranter rufus',
            icon: '🦘',
            blurb: '用跳跃代替奔跑，育儿袋哺育幼崽。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '弹跳的后肢与尾平衡' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '弹性肌腱储存能量' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '节水与低代谢' }
            ]
          },
          {
            id: 'koala',
            name: '考拉',
            en: 'KOALA',
            latin: 'Phascolarctos cinereus',
            icon: '🐨',
            blurb: '专食桉树叶，代谢缓慢，大部分时间在睡觉。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '树栖抓握的爪' },
              { label: '消化', part: '消化系统', route: '/micro?mode=cell', note: '盲肠发酵分解桉树叶' },
              { label: '神经', part: '神经系统', route: '/micro?mode=body', note: '低能量下的睡眠节律' }
            ]
          }
        ]
      }
    ],
    figures: [
      {
        id: 'florey',
        name: '弗洛里',
        en: 'HOWARD FLOREY',
        icon: '💉',
        field: '医学',
        module: '病毒与免疫',
        lat: -34.9,
        lng: 138.6,
        route: '/micro?mode=virus',
        note: '青霉素的规模化，让感染不再是不治之症。'
      }
    ]
  },
  {
    id: 'antarctica',
    name: '南极洲',
    en: 'ANTARCTICA',
    lat: -75,
    lng: 0,
    accent: '#a8d8f0',
    blurb: '最冷的大陆，冰盖之下藏着气候与生命的线索。',
    ecosystems: [
      {
        id: 'ice',
        name: '冰原',
        en: 'ICE SHELF',
        icon: '🐧',
        accent: '#8ecae6',
        blurb: '极端寒冷，生命集中在海岸与冰缘。',
        animals: [
          {
            id: 'penguin',
            name: '帝企鹅',
            en: 'EMPEROR PENGUIN',
            latin: 'Aptenodytes forsteri',
            icon: '🐧',
            blurb: '南极特有，雄性孵蛋，靠群体取暖过冬。',
            anatomy: [
              { label: '骨骼', part: '骨骼系统', route: '/micro?mode=body', note: '鳍状翅与直立骨骼' },
              { label: '肌肉', part: '肌肉系统', route: '/micro?mode=body', note: '潜水与御寒的肌肉' },
              { label: '心脏', part: '循环系统', route: '/micro?mode=cell', note: '低温下的血液循环' }
            ]
          }
        ]
      }
    ],
    figures: []
  }
]

/** 便于按 id 取大陆。 */
export function continentById(id) {
  return CONTINENTS.find((item) => item.id === id) || CONTINENTS[0]
}

/** 全部代表人物，附带所属大陆 id。地球层浮标和搜索都用它。 */
export function allFigures() {
  return CONTINENTS.flatMap((cont) =>
    (cont.figures || []).map((fig) => ({ ...fig, continentId: cont.id, continentName: cont.name, accent: cont.accent }))
  )
}

/** 便于按 id 取代表人物。 */
export function figureById(id) {
  return allFigures().find((item) => item.id === id) || null
}

/** 便于按 id 取生态（跨大陆查找）。 */
export function ecosystemById(continent, ecoId) {
  return continent?.ecosystems?.find((item) => item.id === ecoId) || continent?.ecosystems?.[0]
}

/** 把一块大陆所有生态里的动物摊平，供大陆层的「动物」一栏直接用。 */
export function continentAnimals(continent) {
  const out = []
  for (const eco of continent?.ecosystems || []) {
    for (const a of eco.animals || []) {
      out.push({ ...a, ecoId: eco.id, ecoName: eco.name, accent: eco.accent })
    }
  }
  return out
}

/** 便于按 id 取动物（跨生态查找）。 */
export function animalById(ecosystem, animalId) {
  return ecosystem?.animals?.find((item) => item.id === animalId) || ecosystem?.animals?.[0]
}

/* ------------------------------------------------------------------ *
 * 大陆层：知识营地
 *
 * 每块大陆的地表上站着三样东西 + 一圈碑：
 *   中央   一只动物（3D，这块大陆最有代表性的一种）
 *   左侧   一位人物（3D 雕像，手中拿着他那一行的象征物）
 *   右侧   一座城市（3D 建筑群）
 *   后方   一圈知识碑，每一根对应站内一个一级模块
 *
 * 这样"所有模块"都能在大陆层直接进入，而且用的是场景里的实体，
 * 不再是排成一行的按钮。
 * ------------------------------------------------------------------ */

/**
 * 知识碑：对应站内六个一级模块。
 * 图书已改名为「知识」，天文 / 数学 / 化学都收在它下面作为二级入口。
 * 动物与城市由 3D 实体代表；城市已移到管理员页面，不再列入公开石碑。
 */
export const MODULE_STELES = [
  {
    id: 'cosmos', name: '宇宙', en: 'COSMOS', icon: '🌌', symbol: 'cosmos',
    route: '/cosmos', color: '#8b7bff', note: '天体 · 引力 · 光',
    desc: '从星云到黑洞，从大爆炸到遥远的系外行星。人类仰望星空，探索宇宙的起源与终局。',
    tags: ['星系', '恒星', '黑洞'],
    children: [
      { id: 'cosmos', name: '宇宙探索', icon: '🪐', route: '/cosmos', desc: '程序化天体、轨道运动、镜头飞行' },
      { id: 'solarsystem', name: '太阳系漫游', icon: '☀️', route: '/solarsystem', desc: '交互式 3D 太阳系：行星聚焦、比例切换、第一人称漫游' },
      { id: 'kerr', name: '旋转黑洞', icon: '🕳️', route: '/kerr', desc: '克尔度规下的吸积盘与光线弯曲' },
      { id: 'spectra', name: '光谱', icon: '🌈', route: '/spectra', desc: '光的分解与色彩实验' },
      { id: 'formula', name: '公式像素', icon: '🧮', route: '/formula', desc: '从公式到像素的四个数值实验' }
    ]
  },
  {
    id: 'life', name: '生命', en: 'LIFE', icon: '🧬', symbol: 'life',
    route: '/micro', color: '#6ee27a', note: '微观 · 38 亿年演化',
    desc: '从细胞到基因，从进化到生态。生命如何延续、适应，并不断演化。',
    tags: ['细胞', '基因', '进化'],
    children: [
      { id: 'micro', name: '微观奇境', icon: '🔬', route: '/micro', desc: '原子、分子、DNA、细胞、病毒' },
      { id: 'life', name: '演化长河', icon: '🌳', route: '/life', desc: '38 亿年 12 个关键节点，3D 时间轴' },
      { id: 'life-mechanism', name: '演化机制', icon: '🧬', route: '/life?view=mechanism', desc: '自然选择、遗传漂变、内共生、同源与趋同' },
      { id: 'life-extinction', name: '大灭绝', icon: '☄️', route: '/life?view=extinction', desc: '五次大灭绝与复苏，含常见误区' }
    ]
  },
  {
    id: 'knowledge', name: '知识', en: 'KNOWLEDGE', icon: '📚', symbol: 'books',
    route: '/library', color: '#d4a373', note: '典籍 · 天文 · 数理化',
    desc: '文字与故事的殿堂，也是仰望星空、推演数理的地方。知识被记录、传递、验证与再创造。',
    tags: ['阅读', '天文', '数理化'],
    children: [
      { id: 'library', name: '图书文献', icon: '📖', route: '/library', desc: '本地书库、诗词古文与卷轴阅读' },
      { id: 'astronomy', name: '天文', icon: '🔭', route: '/sky', desc: '月相、日食、四季与二十四节气' },
      { id: 'math', name: '数学', icon: '📐', route: '/math', desc: '分形、曲面与几何变换' },
      { id: 'chem', name: '化学', icon: '⚗️', route: '/chem', desc: '元素、成键与化学反应' }
    ]
  },
  {
    id: 'sport', name: '运动', en: 'SPORTS', icon: '🏃', symbol: 'sports',
    route: '/sports', color: '#ff8c42', note: '七大项目 · 网球 · 滑板 · 运动数学',
    desc: '突破身体的极限，追求速度、力量与协作，在竞技中认识自己。',
    tags: ['体能', '竞技', '健康'],
    children: [
      { id: 'sports', name: '运动科学', icon: '🏟️', route: '/sports', desc: '网球/篮球/足球/羽毛球/乒乓球/游泳/田径，场地与物理对比' },
      { id: 'tennis', name: '网球世界', icon: '🎾', route: '/tennis', desc: '发球角度计算、挥拍骨架、旋转对比、球场规则' },
      { id: 'skateboard', name: '滑板世界', icon: '🛹', route: '/skateboard', desc: '拖重心看受力矢量、Ollie 四阶段、四板型对比' },
      { id: 'sportmath', name: '运动数学', icon: '📐', route: '/sportmath', desc: '投篮抛体、任意球弧线、百米分段、心率区间' }
    ]
  },
  {
    id: 'games', name: '游戏', en: 'GAMES', icon: '🎲', symbol: 'games',
    route: '/games', color: '#ff5fa2', note: '3D 场景 · 小游戏 · 站内展馆',
    desc: '规则、策略与想象力的结合。在互动中学习，在挑战中成长。',
    tags: ['策略', '创意', '互动'],
    children: [
      { id: 'games', name: '游戏大厅', icon: '🕹️', route: '/games', desc: '三个 3D 小游戏与站内展馆合集' },
      { id: 'terrain', name: '地形岛', icon: '🏝️', route: '/terrain', desc: '交互式地形生成与地貌观察' },
      { id: 'saltline', name: '盐线港口', icon: '🚢', route: '/saltline', desc: '港口物流与盐线数据可视化' }
    ]
  },
  {
    id: 'lab', name: '实验室', en: 'LABORATORY', icon: '🔬', symbol: 'lab',
    route: '/lab', color: '#2ee6d6', note: '五科交互实验',
    desc: '提出假设、动手验证、记录数据，把理论变成可以触摸的现实。',
    tags: ['观察', '实验', '验证'],
    children: [
      { id: 'lab-math', name: '数学实验室', icon: '📐', route: '/lab?lab=math', desc: '函数图像、动态几何、导数、积分、概率' },
      { id: 'lab-physics', name: '物理实验室', icon: '⚡', route: '/lab?lab=physics', desc: '重力、抛体、电磁场、波动、光学、轨道' },
      { id: 'lab-chem', name: '化学实验室', icon: '⚗️', route: '/lab?lab=chem', desc: '3D 分子、原子模型、化学反应、元素周期表' },
      { id: 'lab-body', name: '人体实验室', icon: '🫀', route: '/lab?lab=body', desc: '肌肉、骨骼、心脏、呼吸与人体运动机制' },
      { id: 'lab-nature', name: '自然实验室', icon: '🌍', route: '/lab?lab=nature', desc: '行星运行、食物链、生态系统、动物分布' }
    ]
  }
]

/**
 * 每块大陆的"门面动物"。
 * form 决定用哪套程序化骨架；colors 决定皮毛/羽毛的配色。
 */
const FEATURE_BEASTS = {
  asia: {
    animalId: 'tiger',
    form: 'quadruped',
    scale: 1.85,
    colors: { body: '#e8933f', belly: '#f2e3cc', dark: '#2a1a10', stripe: '#241309' }
  },
  africa: {
    animalId: 'lion',
    form: 'quadruped',
    scale: 1.85,
    colors: { body: '#cfa25a', belly: '#eddcc0', dark: '#3a2410', mane: '#6b4118' }
  },
  europe: {
    animalId: 'fox',
    form: 'quadruped',
    scale: 1.5,
    colors: { body: '#d97332', belly: '#f4e8d6', dark: '#241209' }
  },
  namerica: {
    animalId: 'bear',
    form: 'quadruped',
    scale: 1.95,
    colors: { body: '#3d3630', belly: '#4d4239', dark: '#151210' }
  },
  samerica: {
    animalId: 'macaw',
    form: 'bird',
    scale: 1.6,
    colors: { body: '#3a78e0', belly: '#f2c53d', dark: '#16244a' }
  },
  oceania: {
    animalId: 'kangaroo',
    form: 'hopper',
    scale: 1.65,
    colors: { body: '#cb7042', belly: '#eccdb0', dark: '#3a1c0e' }
  },
  antarctica: {
    animalId: 'penguin',
    form: 'bird',
    scale: 1.7,
    colors: { body: '#202a38', belly: '#f2f6fa', dark: '#0c1118', upright: true }
  }
}

/** 取某块大陆的门面动物（连同建模参数）。 */
export function featureBeast(continent) {
  const cfg = FEATURE_BEASTS[continent?.id]
  if (!cfg) return null
  const all = continentAnimals(continent)
  const animal = all.find((a) => a.id === cfg.animalId) || all[0] || null
  return animal ? { ...cfg, animal } : null
}

/** 人物手中拿的象征物，决定雕像的道具。 */
const FIGURE_CRAFT = {
  zhangheng: 'orb',
  lishizhen: 'book',
  hualuogeng: 'book',
  lucy: 'bone',
  newton: 'orb',
  mendeleev: 'book',
  euler: 'orb',
  morgan: 'flask',
  darwin: 'book',
  florey: 'flask'
}

export function figureCraft(id) {
  return FIGURE_CRAFT[id] || 'book'
}

/** 航线阶段。用于顶部进度条和文案。 */
export const STAGES = [
  { id: 'space', name: '宇宙', en: 'COSMOS' },
  { id: 'earth', name: '地球', en: 'EARTH' },
  { id: 'continent', name: '大陆', en: 'CONTINENT' },
  { id: 'ecosystem', name: '生态', en: 'ECOSYSTEM' },
  { id: 'animal', name: '动物', en: 'ANIMAL' },
  { id: 'anatomy', name: '结构', en: 'ANATOMY' }
]
