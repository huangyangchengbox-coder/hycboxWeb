/**
 * 详情面板参考图映射。
 *
 * 全部为实拍照片，来源 iNaturalist（CC 系列许可），只作形态对照，
 * 不代表站内方块模型的写实精度。
 * 图片与索引放在独立静态目录 /media/animal-refs/，由 npm run sync:media 上传；
 * 新增/替换照片无需重新 build + deploy。下面的 TABLE 只作为首屏兜底。
 *
 * ⚠️ 许可构成：共 137 张（含 14 张蛇），其中 99 张为 CC BY-NC 系列（署名-非商业性使用）。
 * 站点如需商用，必须先把这 99 张换成 CC0 / CC BY 素材。
 */
import { reactive } from 'vue'

// file: /media/animal-refs/ 下的文件名（不含扩展名）；ext 缺省 webp；kind 缺省 photo
const FALLBACK_TABLE = {
  'adelie-penguin': { file: 'adelie-penguin', kind: 'photo', credit: 'Seig / iNaturalist · CC BY' },
  'african-elephant': { file: 'african-elephant', kind: 'photo', credit: 'dhfischer / iNaturalist · CC BY' },
  'african-lion': { file: 'african-lion', kind: 'photo', credit: 'seasav / iNaturalist · CC BY-NC-ND' },
  'african-wild-dog': { file: 'african-wild-dog', kind: 'photo', credit: 'Simon Gorta / iNaturalist · CC BY-NC' },
  'alpine-ibex': { file: 'alpine-ibex', kind: 'photo', credit: 'Jacek Pietruszewski, bazı hakları saklıdır (CC BY), yükleyen: Jacek Pietruszewski / iNaturalist · CC BY' },
  'american-bison': { file: 'american-bison', kind: 'photo', credit: 'no rights reserved / iNaturalist · CC0' },
  'american-black-bear': { file: 'american-black-bear', kind: 'photo', credit: 'Craig K. Hunt / iNaturalist · CC BY-NC' },
  'american-lobster': { file: 'american-lobster', kind: 'photo', credit: 'Roger Rittmaster / iNaturalist · CC BY' },
  'amur-tiger': { file: 'amur-tiger', kind: 'photo', credit: 'Dave Pape / iNaturalist · CC BY' },
  'andean-condor': { file: 'andean-condor', kind: 'photo', credit: 'heikkih / iNaturalist · CC BY-NC' },
  'anglerfish-ind': { file: 'anglerfish-ind', kind: 'photo', credit: 'MARC MARTIN SOLA / iNaturalist · CC BY-NC' },
  'antarctic-fish': { file: 'antarctic-fish', kind: 'photo', credit: 'sandwich / iNaturalist · CC BY-NC-ND' },
  'antarctic-krill': { file: 'antarctic-krill', kind: 'photo', credit: 'Norkrill / iNaturalist · CC BY-NC-ND' },
  'arctic-cod': { file: 'arctic-cod', kind: 'photo', credit: 'Havforskningsinstituttet / iNaturalist · CC BY' },
  'arctic-fox': { file: 'arctic-fox', kind: 'photo', credit: 'Valerie / iNaturalist · CC BY-NC-ND' },
  'arctic-fox-na': { file: 'arctic-fox-na', kind: 'photo', credit: 'Valerie / iNaturalist · CC BY-NC-ND' },
  'arctic-wolf': { file: 'arctic-wolf', kind: 'photo', credit: 'Steven Vacher / iNaturalist · CC BY-NC-ND' },
  'asian-elephant': { file: 'asian-elephant', kind: 'photo', credit: 'Mousam Ray / iNaturalist · CC BY-NC' },
  'atlantic-puffin': { file: 'atlantic-puffin', kind: 'photo', credit: 'Paul Steeves / iNaturalist · CC BY-NC' },
  'bald-eagle': { file: 'bald-eagle', kind: 'photo', credit: 'Joe Zigmont / iNaturalist · CC BY-NC' },
  beluga: { file: 'beluga', kind: 'photo', credit: 'Fundación Caja Mediterráneo / iNaturalist · CC BY-NC-ND' },
  'bengal-tiger': { file: 'bengal-tiger', kind: 'photo', credit: 'Uday Agashe / iNaturalist · CC BY-NC' },
  bharal: { file: 'bharal', kind: 'photo', credit: 'Biray Pinar / iNaturalist · CC BY' },
  'blue-marlin': { file: 'blue-marlin', kind: 'photo', credit: 'Jon McIntyre / iNaturalist · CC BY-NC' },
  'blue-whale': { file: 'blue-whale', kind: 'photo', credit: 'David Slater / iNaturalist · CC BY' },
  'bottlenose-dolphin': { file: 'bottlenose-dolphin', kind: 'photo', credit: 'Frank Krasovec / iNaturalist · CC BY-NC' },
  'brown-throated-sloth': { file: 'brown-throated-sloth', kind: 'photo', credit: 'Fabrizio Migliore / iNaturalist · CC BY-NC' },
  capybara: { file: 'capybara', kind: 'photo', credit: 'Carlos Sanchez / iNaturalist · CC BY-NC' },
  cheetah: { file: 'cheetah', kind: 'photo', credit: 'Irene Domhoff / iNaturalist · CC BY-NC' },
  'clouded-leopard': { file: 'clouded-leopard', kind: 'photo', credit: 'Ian Dugdale / iNaturalist · CC BY' },
  clownfish: { file: 'clownfish', kind: 'photo', credit: 'Francois Libert / iNaturalist · CC BY-NC-SA' },
  'coconut-crab': { file: 'coconut-crab', kind: 'photo', credit: 'David Stanley / iNaturalist · CC BY' },
  'common-chimp': { file: 'common-chimp', kind: 'photo', credit: 'Scott Bowers / iNaturalist · CC BY-NC' },
  'common-octopus': { file: 'common-octopus', kind: 'photo', credit: 'Susanne Spindler / iNaturalist · CC BY-NC-ND' },
  'coral-reef-fish': { file: 'coral-reef-fish', kind: 'photo', credit: 'uwkwaj / iNaturalist · CC BY-NC' },
  coyote: { file: 'coyote', kind: 'photo', credit: 'Rob Keeney / iNaturalist · CC BY-NC' },
  dingo: { file: 'dingo', kind: 'photo', credit: 'Alec Karcz / iNaturalist · CC BY-NC' },
  dugong: { file: 'dugong', kind: 'photo', credit: 'Luis P. B. / iNaturalist · CC BY-NC' },
  echidna: { file: 'echidna', kind: 'photo', credit: 'deborod / iNaturalist · CC BY-NC' },
  'emperor-penguin': { file: 'emperor-penguin', kind: 'photo', credit: 'Martha de Jong-Lantink / iNaturalist · CC BY-NC-ND' },
  emu: { file: 'emu', kind: 'photo', credit: 'David Cook / iNaturalist · CC BY-NC' },
  'eurasian-beaver': { file: 'eurasian-beaver', kind: 'photo', credit: 'jamesbot / iNaturalist · CC BY-NC' },
  'eurasian-eagle-owl': { file: 'eurasian-eagle-owl', kind: 'photo', credit: 'Kim, Hyun-tae / iNaturalist · CC BY' },
  'eurasian-lynx': { file: 'eurasian-lynx', kind: 'photo', credit: 'Christoph Moning / iNaturalist · CC BY' },
  'european-brown-bear': { file: 'european-brown-bear', kind: 'photo', credit: 'Aleksey Levashkin / iNaturalist · CC BY-NC' },
  'european-wolf': { file: 'european-wolf', kind: 'photo', credit: 'Brian Starzomski / iNaturalist · CC BY-NC' },
  'frilled-lizard': { file: 'frilled-lizard', kind: 'photo', credit: 'Travis W. Reeder / iNaturalist · CC BY-NC' },
  'giant-anteater': { file: 'giant-anteater', kind: 'photo', credit: 'Andy Jones / iNaturalist · CC BY-NC' },
  'giant-clam': { file: 'giant-clam', kind: 'photo', credit: 'uwkwaj / iNaturalist · CC BY-NC' },
  'giant-squid': { file: 'giant-squid', kind: 'photo', credit: 'Christopher Caine / iNaturalist · CC BY-NC' },
  giraffe: { file: 'giraffe', kind: 'photo', credit: 'Oumarou HAMADOU / iNaturalist · CC BY-NC' },
  'golden-eagle': { file: 'golden-eagle', kind: 'photo', credit: 'Jef-B / iNaturalist · CC BY-NC' },
  'golden-snub-nosed': { file: 'golden-snub-nosed', kind: 'photo', credit: 'Jack Hynes / iNaturalist · CC BY-SA' },
  'gray-whale': { file: 'gray-whale', kind: 'photo', credit: 'aidanm23 / iNaturalist · CC BY-NC' },
  'gray-wolf-na': { file: 'gray-wolf-na', kind: 'photo', credit: 'Brian Starzomski / iNaturalist · CC BY-NC' },
  'great-white-shark': { file: 'great-white-shark', kind: 'photo', credit: 'Ken Bondy / iNaturalist · CC BY-NC-SA' },
  'greater-rhea': { file: 'greater-rhea', kind: 'photo', credit: 'Martin Arregui / iNaturalist · CC BY-NC' },
  'green-sea-turtle': { file: 'green-sea-turtle', kind: 'photo', credit: 'MARC MARTIN SOLA / iNaturalist · CC BY-NC' },
  'grizzly-bear': { file: 'grizzly-bear', kind: 'photo', credit: 'ungerlord / iNaturalist · CC BY-NC' },
  'harp-seal': { file: 'harp-seal', kind: 'photo', credit: 'Karen Kohn / iNaturalist · CC BY-NC-ND' },
  hippopotamus: { file: 'hippopotamus', kind: 'photo', credit: 'Mathias D\'haen / iNaturalist · CC BY-NC' },
  'humpback-ind': { file: 'humpback-ind', kind: 'photo', credit: 'Wayne and Pam Osborn / iNaturalist · CC BY-NC' },
  'humpback-whale-pac': { file: 'humpback-whale-pac', kind: 'photo', credit: 'Wayne and Pam Osborn / iNaturalist · CC BY-NC' },
  jaguar: { file: 'jaguar', kind: 'photo', credit: 'Charles J. Sharp / iNaturalist · CC BY-SA' },
  'jellyfish-pac': { file: 'jellyfish-pac', kind: 'photo', credit: 'Bianca Bahlert / iNaturalist · CC BY-NC' },
  'king-penguin': { file: 'king-penguin', kind: 'photo', credit: 'meta4 / iNaturalist · CC BY-NC' },
  koala: { file: 'koala', kind: 'photo', credit: 'jirau / iNaturalist · CC BY-SA' },
  kookaburra: { file: 'kookaburra', kind: 'photo', credit: 'Elliot Blythman / iNaturalist · CC BY-NC' },
  'leopard-seal': { file: 'leopard-seal', kind: 'photo', credit: 'Jerome Viard / iNaturalist · CC BY-NC' },
  lionfish: { file: 'lionfish', kind: 'photo', credit: '808_Diver / iNaturalist · CC BY-NC' },
  llama: { file: 'llama', kind: 'photo', credit: 'Mattia / iNaturalist · CC BY-NC' },
  manatee: { file: 'manatee', kind: 'photo', credit: 'U.S. Fish and Wildlife Service Headquarters / iNaturalist · CC BY' },
  'manta-ray': { file: 'manta-ray', kind: 'photo', credit: 'Programa Marino del Golfo de California / iNaturalist · CC BY-NC' },
  'manta-ray-ind': { file: 'manta-ray-ind', kind: 'photo', credit: 'salty_borg / iNaturalist · CC BY-NC' },
  'mediterranean-monk': { file: 'mediterranean-monk', kind: 'photo', credit: 'Fábio Olmos / iNaturalist · CC BY' },
  moose: { file: 'moose', kind: 'photo', credit: 'mikaelsoderberg / iNaturalist · CC BY' },
  'mountain-gorilla': { file: 'mountain-gorilla', kind: 'photo', credit: 'Daniel Branch / iNaturalist · CC BY-NC' },
  'mountain-hare': { file: 'mountain-hare', kind: 'photo', credit: 'Andrew / iNaturalist · CC BY' },
  'mountain-lion': { file: 'mountain-lion', kind: 'photo', credit: 'pfaucher / iNaturalist · CC BY-NC' },
  narwhal: { file: 'narwhal', kind: 'photo', credit: 'пресс-служба ПАО "Газпром нефть" / iNaturalist · CC BY-SA' },
  'nile-croc': { file: 'nile-croc', kind: 'photo', credit: '116916927065934112165 / iNaturalist · CC BY' },
  'olive-ridley': { file: 'olive-ridley', kind: 'photo', credit: 'Sage Ono / iNaturalist · CC BY-NC' },
  ostrich: { file: 'ostrich', kind: 'photo', credit: 'quiteaquail / iNaturalist · CC BY-NC' },
  panda: { file: 'panda', kind: 'photo', credit: 'Joachim S. Müller / iNaturalist · CC BY-NC-SA' },
  'plains-zebra': { file: 'plains-zebra', kind: 'photo', credit: 'simben / iNaturalist · CC BY-NC-ND' },
  platypus: { file: 'platypus', kind: 'photo', credit: 'Josh Lennon, all rights reserved / iNaturalist · CC BY-NC' },
  'poison-dart-frog': { file: 'poison-dart-frog', kind: 'photo', credit: 'H. Zell / iNaturalist · CC BY-SA' },
  'polar-bear': { file: 'polar-bear', kind: 'photo', credit: 'Peter K / iNaturalist · CC BY-NC' },
  'portuguese-man-o-war': { file: 'portuguese-man-o-war', kind: 'photo', credit: 'Jan Ebr &amp; Ivana Ebrová / iNaturalist · CC BY' },
  pronghorn: { file: 'pronghorn', kind: 'photo', credit: 'Aidan Campos / iNaturalist · CC BY-NC' },
  raccoon: { file: 'raccoon', kind: 'photo', credit: 'Kat Halsey / iNaturalist · CC BY-NC' },
  'red-crowned-crane': { file: 'red-crowned-crane', kind: 'photo', credit: 'naturepower2021 / iNaturalist · CC BY-NC' },
  'red-deer': { file: 'red-deer', kind: 'photo', credit: 'Jon J. Laysell / iNaturalist · CC BY-NC' },
  'red-eyed-tree-frog': { file: 'red-eyed-tree-frog', kind: 'photo', credit: 'Luke Padon / iNaturalist · CC BY' },
  'red-fox': { file: 'red-fox', kind: 'photo', credit: 'Joanne Muis Redwood / iNaturalist · CC BY-NC' },
  'red-kangaroo': { file: 'red-kangaroo', kind: 'photo', credit: 'Nik Borrow / iNaturalist · CC BY-NC' },
  'red-panda': { file: 'red-panda', kind: 'photo', credit: 'pfaucher / iNaturalist · CC BY-NC' },
  'reef-shark': { file: 'reef-shark', kind: 'photo', credit: 'Mark Rosenstein / iNaturalist · CC BY-NC' },
  reindeer: { file: 'reindeer', kind: 'photo', credit: 'Bering Land Bridge National Preserve / iNaturalist · CC BY' },
  'rhino-black': { file: 'rhino-black', kind: 'photo', credit: 'Chris Fisher / iNaturalist · CC BY-NC' },
  'right-whale': { file: 'right-whale', kind: 'photo', credit: 'FWC Fish and Wildlife Research Institute / iNaturalist · CC BY-NC-ND' },
  'savanna-baboon': { file: 'savanna-baboon', kind: 'photo', credit: 'Biray Pinar / iNaturalist · CC BY' },
  'scarlet-macaw': { file: 'scarlet-macaw', kind: 'photo', credit: 'Matthew Patchett / iNaturalist · CC BY-NC' },
  'sea-horse': { file: 'sea-horse', kind: 'photo', credit: 'Stefan / iNaturalist · CC BY-NC' },
  'sea-otter': { file: 'sea-otter', kind: 'photo', credit: 'Marshal Hedin / iNaturalist · CC BY-SA' },
  'snow-leopard': { file: 'snow-leopard', kind: 'photo', credit: 'Tambako The Jaguar / iNaturalist · CC BY-ND' },
  'southern-right-whale': { file: 'southern-right-whale', kind: 'photo', credit: 'martinmoscovich / iNaturalist · CC BY-NC' },
  'spectacled-bear': { file: 'spectacled-bear', kind: 'photo', credit: '*snowwhite* / iNaturalist · CC BY-NC-SA' },
  'spotted-hyena': { file: 'spotted-hyena', kind: 'photo', credit: 'Darren Obbard / iNaturalist · CC BY' },
  'squirrel-monkey': { file: 'squirrel-monkey', kind: 'photo', credit: 'Ingmar van der Brugge / iNaturalist · CC BY-NC-ND' },
  takin: { file: 'takin', kind: 'photo', credit: 'Rinzy Wangchuk, bazı hakları saklıdır (CC BY-NC), yükleyen: Rinzy Wangchuk / iNaturalist · CC BY-NC' },
  'tasmanian-devil': { file: 'tasmanian-devil', kind: 'photo', credit: 'Brett Vercoe / iNaturalist · CC BY-NC' },
  'tibetan-antelope': { file: 'tibetan-antelope', kind: 'photo', credit: '中国物种信息系统（CSIS） / iNaturalist · CC BY-NC-SA' },
  'toco-toucan': { file: 'toco-toucan', kind: 'photo', credit: 'Paul Steeves / iNaturalist · CC BY-NC' },
  tuatara: { file: 'tuatara', kind: 'photo', credit: 'digitaltrails / iNaturalist · CC BY-NC-SA' },
  'tuna-bluefin': { file: 'tuna-bluefin', kind: 'photo', credit: 'Sylvain Le Bris / iNaturalist · CC BY-NC' },
  walrus: { file: 'walrus', kind: 'photo', credit: 'Charles Young / iNaturalist · CC BY-NC-ND' },
  'wandering-albatross': { file: 'wandering-albatross', kind: 'photo', credit: 'Jonathan Newman / iNaturalist · CC BY-NC' },
  warthog: { file: 'warthog', kind: 'photo', credit: 'Bernard DUPONT / iNaturalist · CC BY-SA' },
  'weddell-seal': { file: 'weddell-seal', kind: 'photo', credit: 'MS Roald Amundsen / iNaturalist · CC BY-NC' },
  'whale-shark': { file: 'whale-shark', kind: 'photo', credit: 'Simon Pierce / iNaturalist · CC BY-NC' },
  'wild-boar': { file: 'wild-boar', kind: 'photo', credit: 'Nathalie Hausser / iNaturalist · CC BY-NC-ND' },
  wombat: { file: 'wombat', kind: 'photo', credit: 'Nathan Ruser / iNaturalist · CC BY' },

  // 蛇族图鉴：D:\ai\animal_zoo_real\snake，iNaturalist 实拍，speciesId 与 snakes.js 对齐
  'king-cobra': { file: 'king-cobra', kind: 'photo', credit: '(c) Puttaraju Kenchappa, some rights reserved (CC BY-NC), uploaded by Puttaraju Kenchappa / iNaturalist · CC BY-NC' },
  'naja-atra': { file: 'naja-atra', kind: 'photo', credit: '(c) Ioannis Magouras, some rights reserved (CC BY), uploaded by Ioannis Magouras / iNaturalist · CC BY' },
  'banded-krait': { file: 'banded-krait', kind: 'photo', credit: '(c) 藜梓柠, some rights reserved (CC BY-NC), uploaded by 藜梓柠 / iNaturalist · CC BY-NC' },
  'golden-krait': { file: 'golden-krait', kind: 'photo', credit: '(c) Robinp24, some rights reserved (CC BY-NC), uploaded by Robinp24 / iNaturalist · CC BY-NC' },
  acutus: { file: 'acutus', kind: 'photo', credit: '(c) 藜梓柠, some rights reserved (CC BY-NC), uploaded by 藜梓柠 / iNaturalist · CC BY-NC' },
  brevicaudus: { file: 'brevicaudus', kind: 'photo', credit: '(c) Kim, Hyun-tae, some rights reserved (CC BY), uploaded by Kim, Hyun-tae / iNaturalist · CC BY' },
  bamboo: { file: 'bamboo', kind: 'photo', credit: '(c) ksnaiab_陈天乐, some rights reserved (CC BY-NC), uploaded by ksnaiab_陈天乐 / iNaturalist · CC BY-NC' },
  python: { file: 'python', kind: 'photo', credit: '由 JIN Pin-Tsen 所上傳的 (c) JIN Pin-Tsen，保留部份權利CC BY-NC / iNaturalist · CC BY-NC' },
  'king-rat': { file: 'king-rat', kind: 'photo', credit: '(c) mamahunter, some rights reserved (CC BY-NC), uploaded by mamahunter / iNaturalist · CC BY-NC' },
  'beauty-rat': { file: 'beauty-rat', kind: 'photo', credit: '(c) Dan Schofield, some rights reserved (CC BY), uploaded by Dan Schofield / iNaturalist · CC BY' },
  'green-snake': { file: 'green-snake', kind: 'photo', credit: '(c) Thomas Brown, some rights reserved (CC BY) / iNaturalist · CC BY' },
  'sea-krait': { file: 'sea-krait', kind: 'photo', credit: '(c) Sanjaya Kanishka, some rights reserved (CC BY-NC), uploaded by Sanjaya Kanishka / iNaturalist · CC BY-NC' },
  'black-mamba': { file: 'black-mamba', kind: 'photo', credit: '(c) Wynand Uys, some rights reserved (CC BY), uploaded by Wynand Uys / iNaturalist · CC BY' },
  'tree-boa': { file: 'tree-boa', kind: 'photo', credit: '(c) Dick Culbert, some rights reserved (CC BY) / iNaturalist · CC BY' },
}

const MEDIA_BASE = '/media/'
const table = reactive({ ...FALLBACK_TABLE })

const indexUrl = `${MEDIA_BASE}animal-refs/index.json`

/**
 * 运行时读取 media 上的索引，覆盖首屏兜底表。
 * 新增照片只要同步到 media 并写进 index.json，前端无需重新构建。
 */
export async function loadAnimalRefs() {
  const res = await fetch(indexUrl, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`animal refs index ${res.status}`)
  const data = await res.json()
  Object.keys(table).forEach((key) => { if (!(key in data)) delete table[key] })
  Object.assign(table, data)
  return table
}

// 尽早发起请求；Vue 的响应式会在索引到达后触发详情面板重渲染
loadAnimalRefs().catch(() => {})

export function animalRef(id) {
  if (!id) return null
  const row = table[id]
  if (!row) return null
  const version = row.v ? `?v=${row.v}` : ''
  return {
    src: `${MEDIA_BASE}animal-refs/${row.file}.${row.ext || 'webp'}${version}`,
    credit: row.credit,
    kind: row.kind || 'photo'
  }
}

export function hasAnimalRef(id) {
  return Boolean(id && table[id])
}

export const ANIMAL_REF_IDS = Object.keys(FALLBACK_TABLE)

// 商用前需替换的物种（CC BY-NC 系列）
export const NON_COMMERCIAL_REF_IDS = ["african-lion","african-wild-dog","american-black-bear","andean-condor","anglerfish-ind","antarctic-fish","antarctic-krill","arctic-fox","arctic-fox-na","arctic-wolf","asian-elephant","atlantic-puffin","bald-eagle","beluga","bengal-tiger","blue-marlin","bottlenose-dolphin","brown-throated-sloth","capybara","cheetah","clownfish","common-chimp","common-octopus","coral-reef-fish","coyote","dingo","dugong","echidna","emperor-penguin","emu","eurasian-beaver","european-brown-bear","european-wolf","frilled-lizard","giant-anteater","giant-clam","giant-squid","giraffe","golden-eagle","gray-whale","gray-wolf-na","great-white-shark","greater-rhea","green-sea-turtle","grizzly-bear","harp-seal","hippopotamus","humpback-ind","humpback-whale-pac","jellyfish-pac","king-penguin","kookaburra","leopard-seal","lionfish","llama","manta-ray","manta-ray-ind","mountain-gorilla","mountain-lion","olive-ridley","ostrich","panda","plains-zebra","platypus","polar-bear","pronghorn","raccoon","red-crowned-crane","red-deer","red-fox","red-kangaroo","red-panda","reef-shark","rhino-black","right-whale","scarlet-macaw","sea-horse","southern-right-whale","spectacled-bear","squirrel-monkey","takin","tasmanian-devil","tibetan-antelope","toco-toucan","tuatara","tuna-bluefin","walrus","wandering-albatross","weddell-seal","whale-shark","wild-boar","king-cobra","banded-krait","golden-krait","acutus","bamboo","python","king-rat","sea-krait"]
