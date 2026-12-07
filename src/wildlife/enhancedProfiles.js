/**
 * 增强造型的单一配置源。
 *
 * insectV2Models.js / animalEnhancements.js / creatures.js 都从这里取映射，
 * 新增一个增强物种时只改本文件，不再翻多个模块的 switch / Set。
 */

/** 园区昆虫走 v2 造型的骨架 id。 */
export const ENHANCED_INSECT_SHAPES = new Set([
  'monarch', 'butterfly', 'bee', 'dragonfly',
  'ladybug', 'beetle', 'stag', 'caterpillar', 'grasshopper', 'ant'
])

/** 飞行类昆虫：影响 loopFly 标记与园区悬空行为。 */
export const ENHANCED_FLYING_INSECTS = new Set([
  'monarch', 'butterfly', 'bee', 'dragonfly'
])

/** 把园区 shape/color/id 映射成 v2 昆虫造型种类。 */
export function enhancedInsectKind(shape, color = '', id = '') {
  switch (shape) {
    case 'monarch': return 'monarch'
    case 'butterfly':
      return /#2a6fd6|#4de0ff|#8af0ff/i.test(color) ? 'morpho' : 'purple'
    case 'bee': return 'bee'
    case 'dragonfly': return 'dragonfly'
    case 'ladybug': return 'ladybug'
    case 'stag': return 'stag'
    case 'beetle': return id === 'stag' ? 'stag' : 'beetle'
    case 'caterpillar': return 'caterpillar'
    case 'grasshopper': return 'grasshopper'
    case 'ant': return 'ant'
    default: return 'bee'
  }
}

/**
 * 增强动物配置：type 决定用哪个工厂，options(color, shape) 产出工厂参数。
 * 只收录「原本缺少纹理或枢轴动画」的物种，其他动物继续用 boxCreatures.js。
 */
export const ENHANCED_ANIMAL_PROFILES = {
  /* 鸟类：双翼错拍 */
  'golden-eagle': {
    type: 'bird',
    options: (color) => ({ color, belly: '#c8a06a', wideWings: true })
  },
  'bald-eagle': {
    type: 'bird',
    options: (color) => ({ color, belly: '#f0f0ea', wideWings: true })
  },
  'wandering-albatross': {
    type: 'bird',
    options: (color) => ({ color, belly: '#f0f0ea', wideWings: true })
  },
  'andean-condor': {
    type: 'bird',
    options: (color) => ({ color, belly: '#c8a06a', wideWings: true })
  },

  /* 鲸豚：背腹渐变 + 尾柄枢轴 */
  'blue-whale': {
    type: 'whale',
    options: (color) => ({ color, belly: '#e2ebf0', dolphin: false })
  },
  'gray-whale': {
    type: 'whale',
    options: (color) => ({ color, belly: '#e2ebf0', dolphin: false })
  },
  beluga: {
    type: 'whale',
    options: (color) => ({ color, belly: '#f8fbff', dolphin: false })
  },
  'bottlenose-dolphin': {
    type: 'whale',
    options: (color) => ({ color, belly: '#e2ebf0', dolphin: true })
  },
  'humpback-whale-pac': {
    type: 'whale',
    options: (color) => ({ color, belly: '#e2ebf0', dolphin: false })
  },
  'humpback-ind': {
    type: 'whale',
    options: (color) => ({ color, belly: '#e2ebf0', dolphin: false })
  },

  /* 鱼类：渐变体色 + 分段流线体 + 鳍枢轴 */
  'tuna-bluefin': {
    type: 'fish',
    options: (color) => ({ color, belly: '#dfe9ee', kind: 'tuna' })
  },
  'blue-marlin': {
    type: 'fish',
    options: (color) => ({ color, belly: '#dfe9ee', kind: 'marlin' })
  },
  clownfish: {
    type: 'fish',
    options: (color) => ({ color, belly: '#f8e8c8', clownfish: true })
  },
  'antarctic-fish': {
    type: 'fish',
    options: (color) => ({ color, belly: '#dfe9ee', kind: 'generic' })
  },
  'arctic-cod': {
    type: 'fish',
    options: (color) => ({ color, belly: '#dfe9ee', kind: 'generic' })
  },
  'coral-reef-fish': {
    type: 'fish',
    options: (color) => ({ color, belly: '#dfe9ee', kind: 'generic' })
  },

  /* 猫科：程序化皮毛纹理 + 长尾枢轴 */
  jaguar: {
    type: 'cat',
    options: (color) => ({ color: color || '#c9963f', mark: '#2a1a12', belly: '#f0dcae', kind: 'jaguar' })
  },
  'snow-leopard': {
    type: 'cat',
    options: (color) => ({ color: color || '#d8dde2', mark: '#5b6670', belly: '#f0f4f6', kind: 'snow' })
  },
  cheetah: {
    type: 'cat',
    options: (color) => ({ color: color || '#d8a44a', mark: '#2a1a12', belly: '#f4e6c8', kind: 'cheetah' })
  },
  'clouded-leopard': {
    type: 'cat',
    options: (color) => ({ color: color || '#c8a86a', mark: '#5a4020', belly: '#e8d8b0', kind: 'cloud' })
  },

  /* 犬科：长吻 + 立耳 + 蓬松尾枢轴 */
  'european-wolf': {
    type: 'canid',
    options: (color) => ({ color: color || '#8a8e92', belly: '#d9dde0', kind: 'wolf' })
  },
  'gray-wolf-na': {
    type: 'canid',
    options: (color) => ({ color: color || '#8a8e92', belly: '#d0d4d6', kind: 'wolf' })
  },
  'arctic-wolf': {
    type: 'canid',
    options: (color) => ({ color: color || '#f2f4f7', belly: '#ffffff', kind: 'arctic-wolf' })
  },
  'red-fox': {
    type: 'canid',
    options: (color) => ({ color: color || '#d06a2a', belly: '#f8f0e4', tailTip: '#f8f0e4', kind: 'fox' })
  },
  'arctic-fox-na': {
    type: 'canid',
    options: (color) => ({ color: color || '#f7f7f7', belly: '#ffffff', tailTip: '#ffffff', kind: 'arctic-fox' })
  },
  coyote: {
    type: 'canid',
    options: (color) => ({ color: color || '#a89a7a', belly: '#e0d4b8', kind: 'coyote' })
  },
  'african-wild-dog': {
    type: 'canid',
    options: (color) => ({
      color: color || '#b86a2a', mark: '#2a1a10', belly: '#f0d8b0',
      patches: true, kind: 'wild-dog'
    })
  },
  dingo: {
    type: 'canid',
    options: (color) => ({ color: color || '#c8a878', belly: '#f0e0c0', kind: 'dingo' })
  },
  fennec: {
    type: 'canid',
    options: (color) => ({ color: color || '#e6c98a', belly: '#fbf1d8', kind: 'fennec' })
  }
}

export function enhancedAnimalProfile(id, shape = '') {
  const profile = ENHANCED_ANIMAL_PROFILES[id]
  return profile ? { type: profile.type, options: profile.options } : null
}

export function hasEnhancedAnimal(id) {
  return Object.prototype.hasOwnProperty.call(ENHANCED_ANIMAL_PROFILES, id)
}
