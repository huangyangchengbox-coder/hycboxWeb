/**
 * 动物模型的 v2 手法增强：程序化纹理 + 枢轴错拍动画。
 *
 * 保留全站方块积木语言，只借鉴 insect_sonnet_v2.html 的两件事：
 *   - CanvasTexture 画背腹渐变 / 条纹 / 斑点，贴到 Box 上；
 *   - wing / fluke 用独立 pivot，左右带 phase lag，身体再做轻微 banking。
 *
 * 以独立模块 + creatures.js 路由的方式接入，不修改 boxCreatures.js。
 */
import * as THREE from 'three'

const SRGB = THREE.SRGBColorSpace
const geoCache = new Map()
const matCache = new Map()
const texCache = new Map()

function cached(map, key, make) {
  if (!map.has(key)) map.set(key, make())
  return map.get(key)
}

function boxGeo(w, h, d) {
  return cached(geoCache, `box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d))
}

function plain(color, roughness = 0.75) {
  return cached(matCache, `plain:${color}:${roughness}`, () =>
    new THREE.MeshStandardMaterial({ color, roughness, flatShading: true }))
}

function box(parent, w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(boxGeo(w, h, d), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (parent) parent.add(mesh)
  return mesh
}

/* ---------- 程序化纹理 ---------- */
function gradientTexture(top, bottom) {
  return cached(texCache, `grad:${top}:${bottom}`, () => {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    const grad = ctx.createLinearGradient(0, 0, 0, 256)
    grad.addColorStop(0, top)
    grad.addColorStop(0.48, top)
    grad.addColorStop(0.72, bottom)
    grad.addColorStop(1, bottom)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 64, 256)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = SRGB
    return texture
  })
}

function stripeTexture(base, mark) {
  return cached(texCache, `stripe:${base}:${mark}`, () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = base
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = mark
    ctx.lineWidth = 16
    ctx.lineCap = 'round'
    for (let i = -4; i < 12; i += 1) {
      ctx.beginPath()
      ctx.moveTo(i * 34, 0)
      ctx.bezierCurveTo(i * 34 + 28, 90, i * 34 - 24, 170, i * 34 + 14, 256)
      ctx.stroke()
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = SRGB
    return texture
  })
}

function spotTexture(base, mark) {
  return cached(texCache, `spot:${base}:${mark}`, () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = base
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = mark
    const spots = [
      [36, 44, 22], [128, 30, 17], [206, 66, 25], [74, 120, 19],
      [174, 132, 24], [28, 196, 18], [122, 200, 26], [218, 212, 20]
    ]
    spots.forEach(([x, y, r]) => {
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * 0.72, x * 0.02, 0, Math.PI * 2)
      ctx.fill()
    })
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = SRGB
    return texture
  })
}

function clownfishTexture(base) {
  return cached(texCache, `clownfish:${base}`, () => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = base
    ctx.fillRect(0, 0, 256, 128)
    for (const x of [46, 128, 210]) {
      ctx.fillStyle = '#241a16'
      ctx.fillRect(x - 15, 0, 30, 128)
      ctx.fillStyle = '#fdfbf2'
      ctx.fillRect(x - 11, 0, 22, 128)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = SRGB
    return texture
  })
}

function textured(kind, a, b) {
  const make = kind === 'stripe' ? stripeTexture
    : kind === 'spot' ? spotTexture
      : kind === 'clownfish' ? clownfishTexture
        : gradientTexture
  const texture = make(a, b)
  return cached(matCache, `tex:${kind}:${a}:${b}`, () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff, map: texture, roughness: 0.7, flatShading: true
    }))
}

/* ---------- 鸟类：枢轴错拍 + 身体 banking ---------- */
function makeEnhancedBird(o = {}) {
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const color = o.color || '#8a6230'
  const belly = o.belly || '#c8a06a'
  const dark = o.dark || '#2a2218'
  const beak = o.beak || '#e8b64a'
  const wide = !!o.wideWings
  const bodyMat = textured('gradient', color, belly)
  const wingMat = plain(color, 0.8)
  const tipMat = plain(dark, 0.8)

  const torso = box(body, 1.3, 1.5, 1.5, bodyMat, 0, 1.25, 0)
  box(torso, 0.9, 1.0, 0.55, plain(belly), 0, -0.12, 0.45)

  const head = new THREE.Group()
  head.position.set(0, 2.1, 0.25)
  body.add(head)
  box(head, 0.95, 0.9, 0.95, bodyMat)
  for (const side of [-1, 1]) {
    box(head, 0.18, 0.18, 0.1, plain('#ffffff'), side * 0.3, 0.15, 0.5)
    box(head, 0.09, 0.12, 0.11, plain('#15100a'), side * 0.3, 0.15, 0.56)
  }
  box(head, wide ? 0.5 : 0.42, 0.3, wide ? 0.62 : 0.5, plain(beak), 0, -0.1, 0.74)

  const pivots = []
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group()
    pivot.position.set(side * (wide ? 0.8 : 0.72), wide ? 1.6 : 1.35, 0)
    if (wide) {
      box(pivot, 1.8, 0.18, 1.1, wingMat, side * 0.9, 0, 0)
      box(pivot, 1.0, 0.16, 0.8, tipMat, side * 1.7, -0.05, -0.1)
    } else {
      box(pivot, 0.3, 0.9, 1.3, wingMat, side * 0.12, -0.1, 0)
    }
    body.add(pivot)
    pivots.push({ pivot, side, lag: side > 0 ? 0 : 0.55 })
  }

  for (const side of [-1, 1]) {
    box(body, 0.16, 0.6, 0.16, plain(beak), side * 0.32, 0.15, 0)
    box(body, 0.42, 0.12, 0.55, plain(beak), side * 0.32, 0.1, 0.18)
  }
  box(body, wide ? 1.0 : 0.8, 0.2, 0.9, plain(dark), 0, 1.05, -0.9)

  let acting = 0
  return {
    root,
    motion: 'swim',
    loopFly: true,
    update(t) {
      if (acting > 0) acting -= 1 / 60
      const flap = acting > 0 ? 22 : 3.2
      const amp = acting > 0 ? 0.85 : wide ? 0.4 : 0.3
      for (const wing of pivots) {
        wing.pivot.rotation.z = wing.side * (0.12 + Math.sin(t * flap - wing.lag) * amp)
      }
      body.rotation.z = Math.sin(t * 1.4) * 0.055
      head.rotation.y = Math.sin(t * 1.1) * 0.14
    },
    trigger() { acting = 1.1 }
  }
}

/* ---------- 鲸豚：背腹渐变 + 尾鳍枢轴 ---------- */
function makeEnhancedWhale(o = {}) {
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const color = o.color || '#6f8fa8'
  const belly = o.belly || '#e8eef2'
  const dark = o.dark || '#3a4a56'
  const dolphin = !!o.dolphin
  const skin = textured('gradient', color, belly)
  const darkMat = plain(dark, 0.65)

  // 三段收窄的躯干：避免整只鲸变成一个方箱
  box(body, dolphin ? 1.1 : 1.7, dolphin ? 0.9 : 1.25, dolphin ? 1.6 : 2.4, skin, 0, 0, 0)
  box(body, dolphin ? 0.85 : 1.3, dolphin ? 0.72 : 1.0, dolphin ? 0.9 : 1.2, skin, 0, 0.02, dolphin ? -1.2 : -1.75)
  box(body, dolphin ? 0.5 : 0.75, dolphin ? 0.45 : 0.6, dolphin ? 0.6 : 0.8, skin, 0, 0.04, dolphin ? -1.85 : -2.55)
  box(body, dolphin ? 0.8 : 1.2, dolphin ? 0.55 : 0.75, dolphin ? 0.8 : 1.0, skin, 0, -0.05, dolphin ? 1.2 : 1.95)
  box(body, dolphin ? 0.5 : 0.7, 0.25, dolphin ? 0.7 : 0.9, skin, 0, dolphin ? 0.55 : 0.8, dolphin ? -0.2 : -0.3)
  if (!dolphin) {
    for (const side of [-1, 1]) {
      box(body, 0.08, 0.5, 1.3, plain('#c8d4dc'), side * 0.62, -0.42, 1.0)
    }
  }

  for (const side of [-1, 1]) {
    const fin = new THREE.Group()
    fin.position.set(side * (dolphin ? 0.55 : 0.85), -0.25, dolphin ? 0.3 : 0.7)
    fin.rotation.z = side * 0.45
    box(fin, dolphin ? 0.7 : 0.9, 0.12, dolphin ? 0.45 : 0.6, darkMat, side * 0.4, 0, 0)
    body.add(fin)
    box(body, 0.1, 0.1, 0.1, plain('#15100a'), side * (dolphin ? 0.43 : 0.68), 0.18, dolphin ? 1.15 : 1.7)
  }

  const tail = new THREE.Group()
  tail.position.set(0, 0.04, dolphin ? -2.15 : -2.95)
  body.add(tail)
  box(tail, dolphin ? 0.9 : 1.3, 0.14, 0.5, darkMat)
  for (const side of [-1, 1]) {
    const fluke = new THREE.Group()
    fluke.position.set(side * 0.25, 0, -0.25)
    fluke.rotation.y = side * 0.35
    box(fluke, dolphin ? 0.7 : 1.0, 0.12, 0.5, darkMat, side * (dolphin ? 0.35 : 0.5), 0, -0.15)
    tail.add(fluke)
  }

  if (!dolphin) box(body, 0.12, 0.08, 0.12, plain('#cfe8f2'), 0, dolphin ? 0.62 : 0.88, 0.2)
  if (dolphin) box(body, 0.16, 0.12, 0.5, skin, 0, -0.02, 2.05)

  return {
    root,
    motion: 'swim',
    loopFly: false,
    update(t) {
      tail.rotation.y = Math.sin(t * 2.1) * 0.24
      body.rotation.z = Math.sin(t * 1.25) * 0.05
      body.position.y = Math.sin(t * 1.6) * 0.06
    },
    trigger() {}
  }
}

/* ---------- 鱼类：渐变体色 + 分段流线体 + 胸鳍/尾鳍枢轴 ---------- */
function makeEnhancedFish(o = {}) {
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const color = o.color || '#6a8fa8'
  const belly = o.belly || '#dfe9ee'
  const dark = o.dark || '#26333d'
  const kind = o.kind || 'generic'
  const skin = o.clownfish
    ? textured('clownfish', color, '#fdfbf2')
    : textured('gradient', color, belly)
  const darkMat = plain(dark, 0.65)
  const finMat = plain(color, 0.8)
  const length = kind === 'marlin' ? 3.6 : kind === 'tuna' ? 3.2 : 2.8

  // 小丑鱼用单一躯干，避免三段各自重复整张贴图变成密集条纹
  if (o.clownfish) {
    box(body, 1.15, 0.85, length * 0.78, skin, 0, 0, -0.1)
    box(body, 0.85, 0.6, 0.7, plain(color), 0, -0.02, length * 0.36)
  } else {
    // 三段收窄的流线躯干，替代原来一整块方箱
    box(body, 1.2, 0.9, length * 0.5, skin, 0, 0, 0)
    box(body, 0.9, 0.68, length * 0.28, skin, 0, 0.02, -length * 0.36)
    box(body, 0.55, 0.42, length * 0.18, skin, 0, 0.03, -length * 0.59)
    box(body, 0.85, 0.6, 0.7, skin, 0, -0.02, length * 0.34)
  }

  if (kind === 'marlin') {
    box(body, 0.16, 0.14, 1.2, darkMat, 0, -0.02, length * 0.34 + 0.85)
    box(body, 0.14, 0.95, 0.7, finMat, 0, 0.75, -0.1)
  } else if (kind === 'tuna') {
    box(body, 0.12, 0.6, 0.7, finMat, 0, 0.7, -0.2)
    for (let i = 0; i < 4; i += 1) {
      box(body, 0.1, 0.12, 0.16, finMat, 0, 0.12, -length * 0.48 - i * 0.18)
    }
  } else {
    box(body, 0.14, 0.55, 0.7, finMat, 0, 0.62, -0.1)
  }

  const fins = []
  for (const side of [-1, 1]) {
    const fin = new THREE.Group()
    fin.position.set(side * 0.55, -0.12, 0.35)
    fin.rotation.z = side * 0.25
    box(fin, 0.55, 0.08, 0.4, finMat, side * 0.28, 0, 0)
    body.add(fin)
    fins.push({ fin, side, lag: side > 0 ? 0 : 0.65 })
  }

  const tail = new THREE.Group()
  tail.position.set(0, 0.03, -length * 0.7)
  body.add(tail)
  box(tail, 0.12, 0.5, 0.45, darkMat)
  for (const side of [-1, 1]) {
    const fluke = new THREE.Group()
    fluke.position.set(side * 0.06, 0, -0.22)
    fluke.rotation.y = side * 0.3
    box(fluke, 0.12, kind === 'generic' ? 0.62 : 0.78, 0.6, finMat, side * 0.12, 0, -0.2)
    tail.add(fluke)
  }

  for (const side of [-1, 1]) {
    box(body, 0.09, 0.09, 0.09, plain('#ffffff'), side * 0.52, 0.16, length * 0.34 + 0.28)
    box(body, 0.06, 0.07, 0.07, plain('#15100a'), side * 0.54, 0.16, length * 0.34 + 0.35)
  }

  return {
    root,
    motion: 'swim',
    loopFly: false,
    update(t) {
      const speed = kind === 'tuna' || kind === 'marlin' ? 5.2 : 3.6
      tail.rotation.y = Math.sin(t * speed) * (kind === 'generic' ? 0.42 : 0.3)
      for (const item of fins) {
        item.fin.rotation.z = item.side * (0.22 + Math.sin(t * speed * 0.8 - item.lag) * 0.3)
      }
      body.rotation.z = Math.sin(t * 1.7) * 0.05
      body.position.y = Math.sin(t * 2.1) * 0.07
    },
    trigger() {}
  }
}

const FISH_IDS = new Set([
  'tuna-bluefin', 'blue-marlin', 'clownfish',
  'antarctic-fish', 'arctic-cod', 'coral-reef-fish'
])

const BIRD_IDS = new Set(['golden-eagle', 'bald-eagle', 'wandering-albatross', 'andean-condor'])
const WHALE_IDS = new Set([
  'blue-whale', 'gray-whale', 'beluga', 'bottlenose-dolphin', 'humpback-whale-pac', 'humpback-ind'
])

function createEnhancedAnimal(shape, color, id) {
  if (FISH_IDS.has(id)) {
    return makeEnhancedFish({
      color,
      kind: id === 'tuna-bluefin' ? 'tuna' : id === 'blue-marlin' ? 'marlin' : 'generic',
      clownfish: id === 'clownfish',
      belly: id === 'clownfish' ? '#f8e8c8' : '#dfe9ee'
    })
  }
  if (BIRD_IDS.has(id)) {
    return makeEnhancedBird({
      color,
      belly: id === 'bald-eagle' || id === 'wandering-albatross' ? '#f0f0ea' : '#c8a06a',
      wideWings: true
    })
  }
  if (WHALE_IDS.has(id)) {
    return makeEnhancedWhale({
      color,
      dolphin: shape === 'dolphin' || id === 'bottlenose-dolphin',
      belly: id === 'beluga' ? '#f8fbff' : '#e2ebf0'
    })
  }
  return null
}

/** 与 boxCritter 一致的归一化输出：底部对齐 y=0，固定高度。 */
export function v2AnimalCritter(shape, color, id = '', height = 2.0) {
  const inst = createEnhancedAnimal(shape, color, id)
  if (!inst) return null
  const inner = inst.root
  inner.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(inner)
  const h = Math.max(0.001, bounds.max.y - bounds.min.y)
  const scale = height / h

  const outer = new THREE.Group()
  const fit = new THREE.Group()
  fit.scale.setScalar(scale)
  fit.position.y = -bounds.min.y * scale
  fit.add(inner)
  outer.add(fit)
  outer.userData.animate = (t, seed = 0) => inst.update(t + seed * 0.13)
  outer.userData.trigger = () => inst.trigger?.()
  outer.userData.motion = inst.motion
  outer.userData.loopFly = !!inst.loopFly
  outer.userData.boxKind = 'animal-v2'
  outer.traverse((o) => { o.userData.fromCreatureCache = true })
  return outer
}

export function hasEnhancedAnimal(id) {
  return FISH_IDS.has(id) || BIRD_IDS.has(id) || WHALE_IDS.has(id)
}
