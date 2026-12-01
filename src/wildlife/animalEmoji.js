/**
 * 动物缩略图用的表情。
 * 之前缩略图是画一块纯色椭圆，认不出是什么动物；
 * 这里按物种给一个对应表情，一眼就能分辨。
 */
const BY_ID = {
  elephant: '🐘',
  giraffe: '🦒',
  zebra: '🦓',
  cheetah: '🐆',
  hyena: '🐕',
  lion: '🦁',
  meerkat: '🦡',
  capybara: '🦫',
  jaguar: '🐆',
  'squirrel-monkey': '🐒',
  sloth: '🦥',
  boar: '🐗',
  'red-deer': '🦌',
  'brown-bear': '🐻',
  'snow-leopard': '🐆',
  'red-fox': '🦊',
  'arctic-fox': '🦊',
  fennec: '🦊',
  wolf: '🐺',
  'wild-camel': '🐫',
  reindeer: '🦌',
  yak: '🐂',
  ibex: '🐐',
  otter: '🦦',
  'polar-bear': '🐻‍❄️',
  walrus: '🦭',
  weddell: '🦭',
  toucan: '🦜',
  'eagle-owl': '🦉',
  flamingo: '🦩',
  egret: '🕊️',
  'golden-eagle': '🦅',
  emperor: '🐧',
  'blue-whale': '🐋',
  dolphin: '🐬',
  'great-white': '🦈',
  'green-turtle': '🐢',
  octopus: '🐙',
  jellyfish: '🪼',
  'nile-croc': '🐊',
  sidewinder: '🐍',
  'tree-frog': '🐸'
}

const BY_CATEGORY = {
  mammal: '🐾',
  bird: '🐦',
  reptile: '🦎',
  amphibian: '🐸',
  fish: '🐟',
  invertebrate: '🪸'
}

export function animalEmoji(idOrItem) {
  const id = typeof idOrItem === 'string' ? idOrItem : idOrItem?.id
  if (id && BY_ID[id]) return BY_ID[id]
  const category = typeof idOrItem === 'object' ? idOrItem?.category : ''
  return BY_CATEGORY[category] || '🐾'
}
