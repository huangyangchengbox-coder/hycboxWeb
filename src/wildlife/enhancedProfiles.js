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
  }
}

export function enhancedAnimalProfile(id, shape = '') {
  const profile = ENHANCED_ANIMAL_PROFILES[id]
  return profile ? { type: profile.type, options: profile.options } : null
}

export function hasEnhancedAnimal(id) {
  return Object.prototype.hasOwnProperty.call(ENHANCED_ANIMAL_PROFILES, id)
}
