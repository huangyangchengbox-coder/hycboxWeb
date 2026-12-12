/**
 * 动物园场景的低多边形积木。
 * 园区地面直接用七大洲四大洋的真实轮廓（regionShapes.js），
 * 地形道具由该区域的「地形特征」描述自动生成，围栏沿洲边缘摆放。
 */
import * as THREE from 'three'
import { REGION_OUTLINES, outlineToLocal, scatterInside } from './regionShapes.js'

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({
  color,
  roughness: 0.86,
  flatShading: true,
  ...extra
})

/** 每个场景各建一份材质，避免两个 WebGL 场景互相释放。 */
export function createZooPalette() {
  const P = {
    grass: mat(0x7cb342),
    grassDark: mat(0x5d942f),
    // 围栏外的底色：压暗偏灰，让近景空地退成背景，园区本身占满画面
    outer: mat(0x2b4426),
    path: mat(0xd7ccc8),
    wood: mat(0x8d6e63),
    woodLight: mat(0xa1887f),
    rock: mat(0x78909c),
    rockDark: mat(0x546e7a),
    sand: mat(0xdcc08a),
    snow: mat(0xeef5f8),
    ice: mat(0xb9dce9, { transparent: true, opacity: 0.9 }),
    water: mat(0x29b6f6, { transparent: true, opacity: 0.82, roughness: 0.25 }),
    deepWater: mat(0x1b7ea8, { transparent: true, opacity: 0.72, roughness: 0.3 }),
    leaves: mat(0x388e3c),
    leavesLight: mat(0x66bb6a),
    acacia: mat(0x689f38),
    bamboo: mat(0x4caf50),
    trunk: mat(0x6d4c41),
    reed: mat(0x8bc34a),
    white: mat(0xfff8f0),
    dark: mat(0x222222),
    reef: mat(0xff8a65),
    current: mat(0x4fc3f7, { transparent: true, opacity: 0.62 }),
    zone: {}
  }
  const zoneColors = {
    // 七大洲
    asia:         0x3a6b4a,
    africa:       0xd4b44a,
    europe:       0x6b8a78,
    'north-america': 0x8a9a58,
    'south-america': 0x2f8f4e,
    oceania:      0xb8a058,
    antarctica:   0xdbeaf2,
    // 四大洋
    pacific:      0x8ec7d8,
    atlantic:     0x6da0c0,
    indian:       0x5a8db0,
    arctic:       0xb9dce9
  }
  for (const [id, color] of Object.entries(zoneColors)) P.zone[id] = mat(color)
  return P
}

export function zooBox(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/** 木质围栏：立柱 + 两道横杆，正对中央步道的一侧留门。 */
export function buildFence(group, P, w, d, gate = 'front') {
  const hw = w / 2
  const hd = d / 2
  const step = 2.8
  const post = (x, z) => group.add(zooBox(0.24, 1.05, 0.24, P.wood, x, 0.53, z))
  const railX = (x1, x2, z) => {
    for (const y of [0.42, 0.82]) group.add(zooBox(x2 - x1, 0.11, 0.12, P.woodLight, (x1 + x2) / 2, y, z))
  }
  const railZ = (z1, z2, x) => {
    for (const y of [0.42, 0.82]) group.add(zooBox(0.12, 0.11, z2 - z1, P.woodLight, x, y, (z1 + z2) / 2))
  }
  const segments = (min, max) => {
    const out = []
    for (let v = min; v < max - 0.1; v += step) out.push([v, Math.min(v + step, max)])
    return out
  }
  for (const [a, b] of segments(-hw, hw)) {
    post(a, -hd); post(b, -hd)
    if (!(gate === 'front' && a < 0 && b > -step)) railX(a, b, -hd)
  }
  for (const [a, b] of segments(-hw, hw)) {
    post(a, hd); post(b, hd)
    railX(a, b, hd)
  }
  for (const [a, b] of segments(-hd, hd)) {
    post(-hw, a); post(-hw, b)
    railZ(a, b, -hw)
  }
  for (const [a, b] of segments(-hd, hd)) {
    post(hw, a); post(hw, b)
    railZ(a, b, hw)
  }
}

function pine(group, P, x, z, h = 3.6) {
  const trunk = zooBox(0.42, h * 0.5, 0.42, P.trunk, x, h * 0.25, z)
  group.add(trunk)
  const tiers = [
    [h * 0.95, h * 0.5, h * 0.26],
    [h * 0.74, h * 0.45, h * 0.48],
    [h * 0.54, h * 0.4, h * 0.7]
  ]
  for (const [y, size, offset] of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(size, h * 0.48, 6), P.leaves)
    cone.position.set(x + offset * 0.08, y, z)
    cone.castShadow = true
    group.add(cone)
  }
}

function acacia(group, P, x, z) {
  group.add(zooBox(0.5, 3.4, 0.5, P.trunk, x, 1.7, z))
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(2.1, 7, 4), P.acacia)
  canopy.scale.set(1, 0.3, 1)
  canopy.position.set(x, 3.6, z)
  canopy.castShadow = true
  group.add(canopy)
  const small = new THREE.Mesh(new THREE.SphereGeometry(1.2, 6, 4), P.acacia)
  small.scale.set(1, 0.32, 1)
  small.position.set(x + 1.2, 4.0, z + 0.5)
  group.add(small)
}

function rock(group, P, x, z, size = 1, pale = false) {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), pale ? P.snow : P.rock)
  mesh.position.set(x, size * 0.5, z)
  mesh.rotation.set(0.2, x + z, 0.1)
  mesh.scale.set(1.1, 0.78, 0.9)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
}

function cactus(group, P, x, z, h = 1.8) {
  group.add(zooBox(0.42, h, 0.42, P.leaves, x, h / 2, z))
  group.add(zooBox(0.7, 0.32, 0.36, P.leaves, x - 0.42, h * 0.58, z))
  group.add(zooBox(0.32, 0.8, 0.36, P.leaves, x - 0.68, h * 0.78, z))
  group.add(zooBox(0.7, 0.3, 0.36, P.leaves, x + 0.42, h * 0.42, z))
  group.add(zooBox(0.32, 0.7, 0.36, P.leaves, x + 0.68, h * 0.6, z))
}

function palm(group, P, x, z, h = 3.4) {
  group.add(zooBox(0.34, h, 0.34, P.trunk, x, h / 2, z))
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.4, 4), P.leavesLight)
    leaf.position.set(x + Math.cos(a) * 0.9, h + 0.2, z + Math.sin(a) * 0.9)
    leaf.rotation.z = Math.cos(a) * 1.15
    leaf.rotation.x = -Math.sin(a) * 1.15
    leaf.castShadow = true
    group.add(leaf)
  }
}

function signTexture(name, en, color) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 192
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#8d6e63'
  ctx.fillRect(0, 0, 512, 192)
  ctx.fillStyle = '#f3e4c8'
  ctx.fillRect(16, 14, 480, 164)
  ctx.fillStyle = color
  ctx.fillRect(16, 14, 480, 14)
  ctx.fillStyle = '#2d2418'
  ctx.textAlign = 'center'
  ctx.font = 'bold 86px "Microsoft YaHei", sans-serif'
  ctx.fillText(name, 256, 118)
  ctx.fillStyle = '#6d5a43'
  ctx.font = 'bold 34px Arial, sans-serif'
  ctx.fillText(en, 256, 166)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** 一块园区牌子，站在围栏门口。 */
export function buildSign(group, habitat, P) {
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1.6),
    new THREE.MeshBasicMaterial({ map: signTexture(habitat.name, habitat.en, habitat.color), side: THREE.DoubleSide })
  )
  board.position.set(0, 2.05, -0.22)
  const left = zooBox(0.22, 1.9, 0.22, P.wood, -1.9, 0.95, 0)
  const right = zooBox(0.22, 1.9, 0.22, P.wood, 1.9, 0.95, 0)
  group.add(board, left, right)
}

/** 底座与十字石板路。 */
export function buildZooGround(P, halfX = 44, halfZ = 44) {
  const group = new THREE.Group()
  const base = zooBox(halfX * 2, 1, halfZ * 2, P.outer || P.grassDark, 0, -0.5, 0)
  base.castShadow = false
  group.add(base)
  group.add(zooBox(8, 0.14, halfZ * 2, P.path, 0, 0.07, 0))
  group.add(zooBox(halfX * 2, 0.14, 8, P.path, 0, 0.07, 0))
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let i = 0; i < 3; i += 1) {
        const x = sx * (halfX - 4 - i * 9)
        const z = sz * (halfZ - 3)
        pine(group, P, x, z, 2.6 + i * 0.35)
      }
    }
  }
  return group
}

/* ============================================================
 * 气候与地形标注：让园区里直接看得到地理知识
 * ========================================================== */

const CLIMATE_META = {
  polar: { label: '极地寒冷', accent: '#4a90b8', particle: 0xffffff },
  arid: { label: '干旱少雨', accent: '#b8862c', particle: 0xe8c98a },
  humid: { label: '湿热多雨', accent: '#2e8b57', particle: 0x9fd8ff },
  rainy: { label: '湿润多雨', accent: '#3a86b8', particle: 0x9fd8ff },
  marine: { label: '温和湿润', accent: '#3a9bb5', particle: 0xbfe4ff },
  temperate: { label: '四季分明', accent: '#6b8a4a', particle: 0xdcecc8 }
}

/** 以该区域第一条（最重要的）气候描述判定视觉风格。 */
function climateKind(habitat) {
  const text = String((habitat.climate || [])[0] || '')
  if (/极地|酷寒|冰原|严寒/.test(text)) return 'polar'
  if (/沙漠|干旱|干燥/.test(text)) return 'arid'
  if (/热带雨林|高温多雨|湿热/.test(text)) return 'humid'
  if (/季风|多雨|台风|飓风|气旋|湿润/.test(text)) return 'rainy'
  if (/海洋|温和/.test(text)) return 'marine'
  return 'temperate'
}

/** 长描述截成适合立在地形旁的短牌文字。 */
function shortLabel(text, max = 7) {
  const head = String(text || '').split(/[（(，,。]/)[0].trim()
  return head.length > max ? `${head.slice(0, max)}…` : head
}

/** 找到该地形类别对应的原始描述，作为标牌文字。 */
function terrainLabel(habitat, kind) {
  const rule = TERRAIN_RULES.find((item) => item.kind === kind)
  const text = (habitat.terrain || []).find((item) => rule?.test.test(item))
  return shortLabel(text || kind, 7)
}

/** 立一块始终朝向镜头的木牌。 */
function labelSprite(text, accent = '#8a6a3a', width = 2.8, height = 0.86) {
  const c = document.createElement('canvas')
  c.width = 320
  c.height = 96
  const ctx = c.getContext('2d')
  ctx.fillStyle = 'rgba(255, 251, 240, 0.95)'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, 10, c.height)
  ctx.strokeStyle = 'rgba(90, 70, 40, 0.38)'
  ctx.lineWidth = 3
  ctx.strokeRect(2, 2, c.width - 4, c.height - 4)
  ctx.font = 'bold 42px "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#2d3b40'
  ctx.fillText(text, c.width / 2 + 5, c.height / 2 + 2, c.width - 28)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false
  }))
  sprite.scale.set(width, height, 1)
  sprite.userData.isGeoSprite = true
  return sprite
}

/** 气候粒子：雪、沙尘、雨、海雾，按区域轮廓范围飘落。 */
function climateParticles(poly, kind) {
  const meta = CLIMATE_META[kind]
  const xs = poly.map((p) => p[0])
  const zs = poly.map((p) => p[1])
  const minX = Math.min(...xs), maxX = Math.max(...xs)
  const minZ = Math.min(...zs), maxZ = Math.max(...zs)
  const count = 96
  const positions = new Float32Array(count * 3)
  const phases = new Float32Array(count)
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = minX + Math.random() * (maxX - minX)
    positions[i * 3 + 1] = Math.random() * 5.5
    positions[i * 3 + 2] = minZ + Math.random() * (maxZ - minZ)
    phases[i] = Math.random()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: meta.particle,
    size: kind === 'arid' ? 0.09 : 0.13,
    transparent: true,
    opacity: kind === 'arid' ? 0.42 : 0.52,
    depthWrite: false
  }))
  const fall = kind === 'polar' ? 0.45
    : kind === 'arid' ? 0.1
      : kind === 'humid' || kind === 'rainy' ? 2.4 : 0.2
  const drift = kind === 'arid' ? 1.1 : 0.25
  const animate = (t, dt) => {
    const arr = geo.attributes.position.array
    for (let i = 0; i < count; i += 1) {
      arr[i * 3 + 1] -= fall * dt
      arr[i * 3] += drift * dt * (phases[i] > 0.5 ? 1 : -1)
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 5.5
      if (arr[i * 3] < minX) arr[i * 3] = maxX
      else if (arr[i * 3] > maxX) arr[i * 3] = minX
    }
    geo.attributes.position.needsUpdate = true
  }
  return { points, animate }
}

/* ============================================================
 * 地形分类：把「地形特征」描述翻译成可搭建的地形块
 * ========================================================== */

const TERRAIN_RULES = [
  { kind: 'peak', test: /山脉|山|屋脊|高原|峰|岭/ },
  { kind: 'dune', test: /沙漠|荒漠|戈壁|沙/ },
  { kind: 'jungle', test: /雨林|丛林|热带/ },
  { kind: 'taiga', test: /森林|泰加|针叶|林区/ },
  { kind: 'plain', test: /平原|草原|稀树|莽原|草/ },
  { kind: 'icefield', test: /冰盖|冰原|冰川|极地|冰雪|海冰/ },
  { kind: 'basin', test: /盆地|湖|河谷|三角洲|湾|湿地|沼/ },
  { kind: 'seafloor', test: /海沟|海隆|海岭|海台|海山|海底|洋中脊|海盆|洋盆/ },
  { kind: 'islands', test: /群岛|岛|半岛|礁/ },
  { kind: 'canyon', test: /瀑布|峡谷|裂谷/ },
  { kind: 'current', test: /洋流|海流/ }
]

/** 依据地形描述，算出这块园区该搭哪些地形。 */
export function terrainPlan(habitat) {
  // 「白令海」「罗斯海」这类描述没有陆地关键词，
  // 不能落到 plain（会长出热带稀树草原的金合欢）。
  const polar = habitat.id === 'arctic' || /南极|北极|极地/.test(habitat.name || '')
  const fallbackFor = (text) => {
    if (habitat.kind === 'ocean' || /海|洋/.test(text)) return polar ? 'icefield' : 'seafloor'
    return 'plain'
  }
  const plan = []
  for (const text of habitat.terrain || []) {
    const hit = TERRAIN_RULES.filter((rule) => rule.test.test(text)).map((rule) => rule.kind)
    if (hit.length) plan.push(...hit)
    else plan.push(fallbackFor(text))
  }
  // 去重但保持数量感
  const seen = new Set()
  const kinds = []
  for (const kind of plan) {
    if (seen.has(kind)) continue
    seen.add(kind)
    kinds.push(kind)
  }
  return kinds.length ? kinds : ['plain']
}

/** 单个地形块。 */
// 地形块的占地半径（园区局部坐标，scale=1）：高而占地大的地形要让动物避开，
// 否则撒点撒进山体内部，动物会只露个头甚至整个埋掉。扁平的沙丘/平原/湖泊不需要避让。
const TERRAIN_FOOTPRINT = {
  peak: 3.0,
  jungle: 3.2,
  taiga: 3.0,
  icefield: 2.9,
  seafloor: 2.6,
  canyon: 2.8
}

function terrainPiece(group, P, kind, x, z, scale = 1) {
  if (kind === 'peak') {
    const height = 2.8 * scale
    const peak = new THREE.Mesh(new THREE.ConeGeometry(1.7 * scale, height, 5), P.rockDark)
    peak.position.set(x, height / 2, z)
    peak.castShadow = true
    peak.receiveShadow = true
    group.add(peak)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68 * scale, height * 0.38, 5), P.snow)
    cap.position.set(x, height * 0.79, z)
    group.add(cap)
    const spur = new THREE.Mesh(new THREE.ConeGeometry(1.0 * scale, height * 0.55, 5), P.rock)
    spur.position.set(x + 1.9 * scale, height * 0.27, z + 0.8 * scale)
    spur.castShadow = true
    group.add(spur)
  } else if (kind === 'dune') {
    for (let i = 0; i < 3; i += 1) {
      const dune = new THREE.Mesh(new THREE.SphereGeometry(1.9 * scale, 7, 4), P.sand)
      dune.position.set(x + i * 1.9 * scale - 1.9 * scale, 0.12, z + (i % 2) * 1.5)
      dune.scale.set(1.35, 0.17, 0.72)
      dune.receiveShadow = true
      group.add(dune)
    }
  } else if (kind === 'jungle') {
    palm(group, P, x, z, 4.4 * scale)
    palm(group, P, x + 2.2 * scale, z + 1.1 * scale, 3.6 * scale)
    for (let i = 0; i < 3; i += 1) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.72 * scale, 6, 4), P.leavesLight)
      bush.position.set(x - 1.6 * scale + i * 1.7 * scale, 0.42 * scale, z + 1.9 * scale)
      bush.scale.y = 0.62
      bush.castShadow = true
      group.add(bush)
    }
  } else if (kind === 'taiga') {
    pine(group, P, x, z, 4.2 * scale)
    pine(group, P, x + 1.9 * scale, z + 0.9 * scale, 3.4 * scale)
    pine(group, P, x - 1.7 * scale, z + 1.3 * scale, 3.0 * scale)
  } else if (kind === 'plain') {
    acacia(group, P, x, z)
    for (let i = 0; i < 6; i += 1) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.26 * scale, 0.85 * scale, 4), P.sand)
      tuft.position.set(x - 2.4 * scale + (i % 3) * 1.6 * scale, 0.42 * scale, z - 1.4 * scale + Math.floor(i / 3) * 2.2 * scale)
      group.add(tuft)
    }
  } else if (kind === 'icefield') {
    const berg = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 * scale, 0), P.snow)
    berg.position.set(x, 1.15 * scale, z)
    berg.rotation.set(0.3, x, 0.15)
    berg.scale.set(1, 1.25, 0.9)
    berg.castShadow = true
    group.add(berg)
    for (let i = 0; i < 3; i += 1) {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(1.05 * scale, 6, 4), P.snow)
      mound.position.set(x - 2.2 * scale + i * 2.2 * scale, 0.22 * scale, z + 1.7 * scale)
      mound.scale.y = 0.34
      mound.receiveShadow = true
      group.add(mound)
    }
  } else if (kind === 'basin') {
    const lake = new THREE.Mesh(new THREE.CylinderGeometry(2.3 * scale, 2.3 * scale, 0.12, 14), P.water)
    lake.position.set(x, 0.24, z)
    lake.receiveShadow = true
    group.add(lake)
    for (let i = 0; i < 6; i += 1) {
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4 + (i % 3) * 0.4, 5), P.reed)
      reed.position.set(x - 2 * scale + (i % 3) * 1.7 * scale, 0.7 * scale, z + 1.9 * scale + Math.floor(i / 3) * 1.2 * scale)
      group.add(reed)
    }
  } else if (kind === 'seafloor') {
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(2.3 * scale, 1.9 * scale, 5), P.rockDark)
    ridge.position.set(x, 0.7 * scale, z)
    ridge.castShadow = true
    group.add(ridge)
    const trench = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * scale, 1.5 * scale, 0.6, 10), P.deepWater)
    trench.position.set(x + 3.4 * scale, 0.18 * scale, z + 1.4 * scale)
    group.add(trench)
  } else if (kind === 'islands') {
    for (let i = 0; i < 3; i += 1) {
      const isle = new THREE.Mesh(new THREE.CylinderGeometry(1.0 * scale, 1.25 * scale, 0.5, 8), P.sand)
      isle.position.set(x + i * 2.3 * scale - 2.3 * scale, 0.22 * scale, z + (i % 2) * 1.6 * scale)
      isle.castShadow = true
      group.add(isle)
      rock(group, P, x + i * 2.3 * scale - 2.3 * scale, z + (i % 2) * 1.6 * scale, 0.6 * scale)
    }
  } else if (kind === 'canyon') {
    const gap = new THREE.Mesh(new THREE.BoxGeometry(4.2 * scale, 0.5, 1.5 * scale), P.rockDark)
    gap.position.set(x, 0.16, z)
    group.add(gap)
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(4.4 * scale, 1.5 * scale, 1.0 * scale), P.rock)
      wall.position.set(x, 0.72 * scale, z + side * 1.3 * scale)
      wall.castShadow = true
      group.add(wall)
    }
  } else if (kind === 'current') {
    for (let i = 0; i < 3; i += 1) {
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.52 * scale, 1.5 * scale, 4), P.current)
      arrow.rotation.z = -Math.PI / 2
      arrow.position.set(x + i * 2.1 * scale - 2.1 * scale, 0.34 * scale, z)
      group.add(arrow)
    }
  }
}

/* ============================================================
 * 园区：轮廓地面 + 轮廓围栏 + 自动地形
 * ========================================================== */

/** 沿轮廓边缘围栏：在每条边上放立柱与横杆。 */
function fenceAlongOutline(group, P, poly) {
  for (let i = 0; i < poly.length; i += 1) {
    const [x1, z1] = poly[i]
    const [x2, z2] = poly[(i + 1) % poly.length]
    const len = Math.hypot(x2 - x1, z2 - z1)
    if (len < 0.8) continue
    group.add(zooBox(0.32, 1.35, 0.32, P.wood, x1, 0.68, z1))
    const angle = -Math.atan2(z2 - z1, x2 - x1)
    for (const y of [0.54, 1.02]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.18, 0.18), P.woodLight)
      rail.position.set((x1 + x2) / 2, y, (z1 + z2) / 2)
      rail.rotation.y = angle
      rail.castShadow = true
      group.add(rail)
    }
  }
}

/** 用轮廓点生成水平地面。 */
function shapeGround(poly, material) {
  const shape = new THREE.Shape()
  poly.forEach(([x, z], index) => {
    if (index === 0) shape.moveTo(x, -z)
    else shape.lineTo(x, -z)
  })
  shape.closePath()
  const geo = new THREE.ShapeGeometry(shape)
  geo.rotateX(-Math.PI / 2)
  const mesh = new THREE.Mesh(geo, material)
  mesh.position.y = 0.12
  mesh.receiveShadow = true
  return mesh
}

/**
 * 一个地理区域园区：轮廓地面 + 轮廓围栏 + 牌子 + 自动地形。
 * 返回的 group 上带 userData.poly（局部坐标多边形），供动物摆位使用。
 */
export function buildEnclosure(habitat, P, size = 20) {
  const group = new THREE.Group()
  const outline = REGION_OUTLINES[habitat.id]
  const isOcean = habitat.kind === 'ocean'

  if (!outline) {
    // 没有轮廓数据时退回矩形园区
    const patch = zooBox(size * 0.9, 0.2, size * 0.7, P.zone[habitat.id], 0, 0.1, 0)
    patch.castShadow = false
    group.add(patch)
    buildFence(group, P, size * 0.9, size * 0.7, 'front')
    group.userData.poly = null
    return group
  }

  const { poly, width, depth } = outlineToLocal(outline.points, size)
  const radius = Math.max(width, depth) / 2
  group.userData.poly = poly
  group.userData.width = width
  group.userData.depth = depth
  group.userData.radius = radius

  // 底座垫在轮廓下方并略微外扩，让洲的形状边界一眼可辨
  const basePoly = poly.map(([x, z]) => [x * 1.06, z * 1.06])
  const base = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShape(basePoly)),
    P.rockDark
  )
  base.geometry.rotateX(-Math.PI / 2)
  base.position.y = -0.06
  base.receiveShadow = true
  group.add(base)

  group.add(shapeGround(poly, P.zone[habitat.id] || P.grass))

  // 海洋区域加一层水面
  if (isOcean) {
    const sea = new THREE.Mesh(
      new THREE.ShapeGeometry(makeShape(poly)),
      P.water
    )
    sea.geometry.rotateX(-Math.PI / 2)
    sea.position.y = 0.2
    sea.receiveShadow = true
    group.add(sea)
    const deep = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 5), P.deepWater)
    deep.scale.set(1.5, 0.12, 1.2)
    deep.position.y = 0.3
    group.add(deep)
  }

  fenceAlongOutline(group, P, poly)

  // 牌子放在轮廓上方（北侧）
  const signZ = -Math.max(depth / 2 + 1.1, 2)
  const sign = new THREE.Group()
  sign.position.set(0, 0, signZ)
  buildSign(sign, habitat, P)
  group.add(sign)

  // 气候粒子：保留视觉氛围，不在园区里立气候文字牌
  const climate = climateKind(habitat)

  // ---- 自动地形：贴着洲的外圈摆，把中心留给动物 ----
  // 单独成组：聚焦单只动物时把山体/树林收起来，否则放大后的岩石会挡住主角
  const terrain = new THREE.Group()
  group.add(terrain)
  group.userData.terrain = terrain
  const kinds = terrainPlan(habitat)
  const polar = habitat.id === 'arctic' || habitat.id === 'antarctica'
  const spots = scatterInside(poly, kinds.length * 2, {
    margin: 2.4,
    minEdge: 0.4,
    maxEdge: 3.4,
    seed: hashSeed(habitat.id)
  })
  // 极地园区放大后动植物密铺，地形块退成贴边的背景：自身尺寸收小、位置不变，不抢动物的视觉空间
  const terrainScale = polar ? 0.5 : (isOcean ? 0.9 : 1)
  // 记录占地的地形块，交给 ZooScene 撒点时避开（局部坐标，调用方再乘园区缩放）
  const blocks = []
  const recordBlock = (kind, spot, scale) => {
    const r = TERRAIN_FOOTPRINT[kind]
    if (!r) return
    blocks.push({ x: spot.x, z: spot.z, r: r * scale })
  }
  kinds.forEach((kind, index) => {
    const spot = spots[index % Math.max(spots.length, 1)]
    if (!spot) return
    terrainPiece(terrain, P, kind, spot.x, spot.z, terrainScale)
    recordBlock(kind, spot, terrainScale)
    // 每种地形立一块名牌（雨林/泰加林较高，牌子相应抬高）
    const tag = labelSprite(terrainLabel(habitat, kind), habitat.color, polar ? 1.9 : 2.5, polar ? 0.58 : 0.76)
    tag.position.set(spot.x, polar ? 1.6 : (kind === 'jungle' || kind === 'taiga' ? 5.2 : 3.9), spot.z)
    terrain.add(tag)
    // 每种地形再补一块，形成地貌群
    const extra = spots[(index + kinds.length) % Math.max(spots.length, 1)]
    if (extra && extra !== spot) {
      const extraScale = polar ? 0.4 : 0.8
      terrainPiece(terrain, P, kind, extra.x, extra.z, extraScale)
      recordBlock(kind, extra, extraScale)
    }
  })
  group.userData.terrainBlocks = blocks

  const fx = climateParticles(poly, climate)
  if (fx) {
    group.add(fx.points)
    group.userData.climateFx = fx
  }

  // 海洋补珊瑚
  if (isOcean) {
    const reefSpots = scatterInside(poly, 4, {
      margin: 2.2,
      minEdge: 1.2,
      maxEdge: 4.5,
      seed: hashSeed(habitat.id) + 7
    })
    reefSpots.slice(0, 3).forEach((spot) => {
      const coral = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), P.reef)
      coral.position.set(spot.x, 0.55, spot.z)
      coral.castShadow = true
      group.add(coral)
    })
  }

  return group
}

function makeShape(poly) {
  const shape = new THREE.Shape()
  poly.forEach(([x, z], index) => {
    if (index === 0) shape.moveTo(x, -z)
    else shape.lineTo(x, -z)
  })
  shape.closePath()
  return shape
}

function hashSeed(text) {
  let h = 7
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 100003
  return h
}
