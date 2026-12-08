import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const SRGB = THREE.SRGBColorSpace
const rand = (a, b) => a + Math.random() * (b - a)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o })

/* ================= 基础场景 ================= */
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x9ecfe0)
scene.fog = new THREE.Fog(0x9ecfe0, 30, 95)

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 300)
camera.position.set(14, 9, 16)

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
renderer.setSize(innerWidth, innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
document.body.appendChild(renderer.domElement)

const controls = new OrbitControls(camera, renderer.domElement)
controls.enableDamping = true
controls.dampingFactor = 0.07
controls.minDistance = 5
controls.maxDistance = 46
controls.maxPolarAngle = Math.PI * 0.49
controls.target.set(0, 1.6, 0)

scene.add(new THREE.HemisphereLight(0xcfeaff, 0x3d5a2a, 1.15))
const sun = new THREE.DirectionalLight(0xfff3d0, 2.5)
sun.position.set(18, 26, 12)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera.left = -24
sun.shadow.camera.right = 24
sun.shadow.camera.top = 24
sun.shadow.camera.bottom = -24
scene.add(sun)

/* ================= 造型工具 ================= */
const SPH = new THREE.SphereGeometry(1, 16, 12)
function ell(parent, mat, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(SPH, mat)
  m.scale.set(sx, sy, sz)
  m.position.set(x, y, z)
  m.castShadow = true
  parent.add(m)
  return m
}
function rod(parent, mat, rt, rb, len, x, y, z, rx = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rt, rb, len, 6)
  g.translate(0, len / 2, 0)
  const m = new THREE.Mesh(g, mat)
  m.position.set(x, y, z)
  m.rotation.set(rx, 0, rz)
  m.castShadow = true
  parent.add(m)
  return m
}
function ellipseShape(rx, ry) {
  const s = new THREE.Shape()
  s.absellipse(rx, 0, rx, ry, 0, Math.PI * 2, false, 0)
  return s
}
function wingGeo(shape, k) {
  const g = new THREE.ShapeGeometry(shape, 16)
  g.computeBoundingBox()
  const b = g.boundingBox
  const uv = g.attributes.uv
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y))
  }
  g.scale(k, k, 1)
  g.rotateX(Math.PI / 2)
  return g
}
// 按实景照片生成翅纹：底色、翅尖斑、金属色斑块都可配置
function makeWingMat(opt = {}) {
  const { tint = '#dcecf5', edge = '#8fa7b5', tip = null, patch = null } = opt
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 96
  const x = cv.getContext('2d')

  const g = x.createLinearGradient(0, 0, 256, 0)
  g.addColorStop(0, tint)
  g.addColorStop(0.62, tint)
  g.addColorStop(1, edge)
  x.fillStyle = g
  x.fillRect(0, 0, 256, 96)

  if (patch) {
    x.globalAlpha = 0.7
    x.fillStyle = patch
    x.beginPath()
    x.ellipse(142, 48, 74, 31, 0, 0, Math.PI * 2)
    x.fill()
    x.globalAlpha = 1
  }
  if (tip) {
    x.fillStyle = tip
    x.fillRect(212, 0, 44, 96)
    x.globalAlpha = 0.4
    x.fillRect(205, 0, 9, 96)
    x.globalAlpha = 1
  }

  x.strokeStyle = 'rgba(60,52,40,.62)'
  x.lineWidth = 2
  for (let i = 0; i < 6; i++) {
    x.beginPath()
    x.moveTo(0, 48)
    x.lineTo(256, 8 + i * 16)
    x.stroke()
  }
  x.lineWidth = 1
  for (let i = 1; i < 14; i++) {
    x.beginPath()
    x.moveTo(i * 19, 0)
    x.lineTo(i * 19, 96)
    x.stroke()
  }

  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = SRGB
  return new THREE.MeshStandardMaterial({
    map: t, transparent: true, opacity: 0.86,
    side: THREE.DoubleSide, depthWrite: false, roughness: 0.25
  })
}
const veinMat = makeWingMat()

/* ================= 蜻蜓模型 ================= */
/**
 * 按实景照片配置外观：
 * color 腹部主色 / thorax 胸部 / head 头部 / eye 复眼
 * bands 腹节环纹色数组（-1 表示深色）/ tipColor 腹末色
 * wing 翅纹：{tint, edge, tip 翅尖斑, patch 金属色斑块}
 */
function makeDragonfly(opt = {}) {
  const {
    color = 0x2aa6e8,
    thorax = 0x4a6a3a,
    head = 0x1a2a30,
    eye = 0x1c9fc0,
    slim = false,
    scale = 1,
    bands = null,
    tipColor = null,
    wing = {}
  } = opt
  const rk = slim ? 0.55 : 1
  const wk = slim ? 1.5 : 2.0
  const root = new THREE.Group()
  const bm = std(color, { roughness: 0.35, metalness: 0.3 })
  const dk = std(head, { roughness: 0.5 })
  const eyeMat = std(eye, { roughness: 0.15, metalness: 0.4 })
  const segCache = new Map()
  const segMat = (c) => {
    if (c === -1) return dk
    if (!segCache.has(c)) segCache.set(c, std(c, { roughness: 0.4, metalness: 0.15 }))
    return segCache.get(c)
  }
  const bandColors = bands || [color, color, -1]

  ell(root, std(thorax, { roughness: 0.55, metalness: slim ? 0.45 : 0.15 }), 0.16 * rk + 0.03, 0.17 * rk + 0.03, 0.28)
  ell(root, dk, 0.13 * rk + 0.02, 0.13 * rk + 0.02, 0.13, 0, 0, 0.3)
  for (const s of [-1, 1]) {
    const e = slim ? 0.085 : 0.1
    ell(root, eyeMat, e, e, e, s * (slim ? 0.13 : 0.08), 0.03, 0.36)
  }
  for (let i = 0; i < 10; i++) {
    const g = new THREE.CylinderGeometry((0.045 - i * 0.002) * rk, (0.043 - i * 0.002) * rk, 0.17, 8)
    g.rotateX(Math.PI / 2)
    const c = tipColor && i >= 8 ? tipColor : bandColors[i % bandColors.length]
    const m = new THREE.Mesh(g, segMat(c))
    m.position.z = -0.2 - i * 0.165
    m.castShadow = true
    root.add(m)
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) rod(root, dk, 0.008, 0.01, 0.2, s * 0.07, -0.1, 0.12 - k * 0.1, 0, -s * 0.7)
  }
  const wm = Object.keys(wing).length ? makeWingMat(wing) : veinMat
  const wg = wingGeo(ellipseShape(0.5, slim ? 0.09 : 0.13), wk)
  const pivots = []
  for (const s of [-1, 1]) {
    const a = new THREE.Group()
    a.position.set(s * 0.08, 0.14, 0.12)
    a.scale.x = s
    a.add(new THREE.Mesh(wg, wm))
    root.add(a)
    const b = new THREE.Group()
    b.position.set(s * 0.08, 0.14, -0.1)
    b.scale.x = s
    b.add(new THREE.Mesh(wg, wm))
    root.add(b)
    pivots.push({ p: a, s, o: 0 }, { p: b, s, o: Math.PI })
  }
  root.userData.flap = (ph, amp = 0.32) => {
    for (const w of pivots) w.p.rotation.z = w.s * (0.05 + Math.sin(ph + w.o) * amp)
  }
  root.scale.setScalar(scale)
  return root
}

/* ================= 环境 ================= */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2),
  std(0x4d7b3a, { roughness: 1 })
)
ground.receiveShadow = true
scene.add(ground)

// 池塘
const water = new THREE.Mesh(
  new THREE.CircleGeometry(10, 64).rotateX(-Math.PI / 2),
  std(0x2c94a8, { roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.86, emissive: 0x0d3340, emissiveIntensity: 0.35 })
)
water.position.set(0, 0.05, 0)
water.receiveShadow = true
scene.add(water)

const ripples = []
function addRipple(x, z) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.63, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })
  )
  m.position.set(x, 0.08, z)
  scene.add(m)
  ripples.push({ m, age: 0 })
}

// 睡莲与荷叶
const lilySpots = []
for (let i = 0; i < 11; i++) {
  const a = (i / 11) * Math.PI * 2 + rand(-0.2, 0.2)
  const r = rand(3.2, 8.4)
  const x = Math.cos(a) * r
  const z = Math.sin(a) * r
  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(rand(0.8, 1.35), 24, 0.3, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2),
    std(0x2f8a3a, { roughness: 0.75, side: THREE.DoubleSide })
  )
  pad.position.set(x, 0.1, z)
  pad.rotation.y = rand(0, 6)
  pad.receiveShadow = true
  scene.add(pad)
  lilySpots.push({ x, y: 0.1, z })
  if (i % 4 === 0) {
    const flower = new THREE.Group()
    const pm = std(0xff8fc0, { roughness: 0.5 })
    for (let k = 0; k < 9; k++) {
      const a2 = (k / 9) * Math.PI * 2
      const p = new THREE.Mesh(SPH, pm)
      p.scale.set(0.32, 0.07, 0.16)
      p.position.x = 0.26
      p.rotation.z = 0.55
      const piv = new THREE.Group()
      piv.rotation.y = a2
      piv.add(p)
      flower.add(piv)
    }
    flower.add(ell(new THREE.Group(), std(0xffd23a), 0.13, 0.13, 0.13, 0, 0.14, 0))
    flower.position.set(x, 0.14, z)
    scene.add(flower)
  }
}

// 芦苇与水草
const reedMat = std(0x4f9a45, { roughness: 0.85 })
for (let i = 0; i < 46; i++) {
  const a = rand(0, Math.PI * 2)
  const r = rand(9.5, 12.5)
  const x = Math.cos(a) * r
  const z = Math.sin(a) * r
  rod(scene, reedMat, 0.025, 0.035, rand(1.4, 2.8), x, 0, z, rand(-0.14, 0.14), rand(-0.12, 0.12))
  const leaf = new THREE.Mesh(SPH, reedMat)
  leaf.scale.set(0.05, 0.55, 0.12)
  leaf.position.set(x, 1.4, z)
  leaf.rotation.z = rand(-0.5, 0.5)
  scene.add(leaf)
}

// 树枝（停歇环境）
const branch = new THREE.Group()
branch.position.set(0, 3.4, -7)
const bark = std(0x6b4b31, { roughness: 1 })
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 23, 10), bark)
trunk.rotation.z = Math.PI / 2
trunk.castShadow = true
branch.add(trunk)
for (let i = 0; i < 7; i++) {
  const s = i % 2 ? 1 : -1
  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, rand(2.2, 3.6), 6), bark)
  twig.position.set(-8 + i * 2.6, 0.25, s * 0.4)
  twig.rotation.set(s * 0.5, 0, rand(-0.6, 0.6))
  twig.castShadow = true
  branch.add(twig)
  for (let k = 0; k < 4; k++) {
    const leaf = new THREE.Mesh(SPH, std(k % 2 ? 0x3f8f3a : 0x57a847, { roughness: 0.8 }))
    leaf.scale.set(0.28, 0.06, 0.16)
    leaf.position.set(twig.position.x + rand(-0.8, 0.8), 0.3 + rand(0, 0.7), s * (0.7 + rand(0, 0.8)))
    leaf.rotation.set(rand(-0.4, 0.4), rand(0, 3), rand(-0.4, 0.4))
    branch.add(leaf)
  }
}
scene.add(branch)

// 石头点缀
for (let i = 0; i < 10; i++) {
  const a = rand(0, Math.PI * 2)
  const r = rand(11.5, 15)
  const s = new THREE.Mesh(SPH, std(0x7d8175, { roughness: 1 }))
  s.scale.set(rand(0.4, 1.1), rand(0.25, 0.6), rand(0.4, 1))
  s.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r)
  s.castShadow = true
  scene.add(s)
}

/* ================= 蜻蜓个体与活动 ================= */
const PHOTO_BASE = '/media/insects/dragonfly/'
const dragonflies = []

function addDragonfly(cfg) {
  const root = makeDragonfly(cfg.appearance || { color: cfg.color, slim: cfg.slim, scale: cfg.scale || 1 })
  const info = {
    name: cfg.name,
    latin: cfg.latin,
    photo: cfg.photo,
    act: cfg.act,
    desc: cfg.desc
  }
  root.userData.dragonfly = info
  scene.add(root)
  const d = { root, info, update: cfg.update, phase: rand(0, 8) }
  dragonflies.push(d)
  return d
}

// 1. 黄蜻：池塘点水产卵
let dipCooldown = 0
const yellow = addDragonfly({
  name: '黄蜻', latin: 'Pantala flavescens', photo: 'Pantala_flavescens.webp',
  appearance: {
    color: 0xd9a441, thorax: 0x9a6b32, head: 0x6b4423, eye: 0x8c2f2f,
    bands: [0xd9a441, 0xd9a441, -1], scale: 1.15,
    wing: { tint: '#d8eccf', edge: '#8fae86', tip: '#a87022' }
  }, act: '💧 正在点水产卵',
  desc: '黄蜻是地球上分布最广的蜻蜓之一，能跨越印度洋迁飞数千公里。雌虫用腹端点触水面产卵，这就是“蜻蜓点水”的由来。',
  update: (d, dt, t) => {
    const a = t * 0.62 + d.phase
    const x = Math.cos(a) * 4.6
    const z = Math.sin(a) * 4.6
    const dip = Math.pow(Math.max(0, Math.sin(t * 1.25 + d.phase)), 6)
    const y = 1.35 - dip * 0.95
    d.root.position.set(x, y, z)
    d.root.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
    d.root.rotation.x = -0.12 + dip * 0.32
    d.root.userData.flap(d.phase + t * 26, 0.42)
    dipCooldown -= dt
    if (dip > 0.94 && dipCooldown <= 0) {
      addRipple(x, z)
      dipCooldown = 1.1
    }
  }
})

// 2. 碧伟蜓：空中巡猎
addDragonfly({
  name: '无斑碧伟蜓', latin: 'Anax immaculifrons', photo: 'Anax_immaculifrons.webp',
  appearance: {
    color: 0x2aa6e8, thorax: 0x1f8fb0, head: 0x163b46, eye: 0x2ec6e8,
    bands: [0x2aa6e8, 0x2aa6e8, -1], scale: 1.35,
    wing: { tint: '#dcecf5', edge: '#7f9bab', tip: '#5d6f78' }
  }, act: '🚀 空中巡猎',
  desc: '碧伟蜓是大型蜻蜓，复眼由数万只小眼组成，四片翅膀可独立控制，能悬停、急转甚至短距离倒飞，是空中的高效捕食者。',
  update: (d, dt, t) => {
    const a = t * 0.43 + d.phase
    const x = Math.cos(a) * 7.2
    const z = Math.sin(a) * 7.2
    d.root.position.set(x, 3.4 + Math.sin(t * 0.9 + d.phase) * 0.7, z)
    d.root.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
    d.root.rotation.x = 0.08
    d.root.userData.flap(d.phase + t * 34, 0.3)
  }
})

// 3. 红蜻：荷叶停歇
const lotus = lilySpots[2]
addDragonfly({
  name: '红蜻', latin: 'Crocothemis erythraea', photo: 'Crocothemis_erythraea.webp',
  appearance: {
    color: 0xc9512f, thorax: 0x8a5a2a, head: 0x4a2b1c, eye: 0xa33a2a,
    bands: [0xc9512f, 0xc9512f, -1], scale: 1.1,
    wing: { tint: '#f0d9b8', edge: '#a4763c', patch: '#e8a23a' }
  }, act: '☀️ 荷叶上晒翅停歇',
  desc: '红蜻雄虫体色鲜红，常停在水边的荷叶或石头上晒太阳。体温升高后更容易起飞巡域，是池塘边最常见的大型蜻类之一。',
  update: (d, dt, t) => {
    d.root.position.set(lotus.x, lotus.y + 0.28 + Math.sin(t * 1.4 + d.phase) * 0.025, lotus.z)
    d.root.rotation.y = 0.6 + Math.sin(t * 0.25 + d.phase) * 0.18
    d.root.rotation.x = 0.05
    d.root.userData.flap(d.phase + t * 2, 0.035)
  }
})

// 4. 黑丽翅蜻：树枝停歇
addDragonfly({
  name: '黑丽翅蜻', latin: 'Rhyothemis fuliginosa', photo: 'Rhyothemis_fuliginosa.webp',
  appearance: {
    color: 0x26303c, thorax: 0x1d2b36, head: 0x111820, eye: 0x1b6f9c,
    bands: [0x26303c, -1], tipColor: 0x1b6f9c, scale: 1.25,
    wing: { tint: '#123a6b', edge: '#081326', patch: '#18b6d8' }
  }, act: '🪵 枝头展翅停歇',
  desc: '黑丽翅蜻翅膀宽大、呈深色金属光泽，常停在水边树枝上，张开四翅像一朵小花。遇到阳光时会微微调整角度来吸收热量。',
  update: (d, dt, t) => {
    d.root.position.set(3.4, 3.72, -7.15)
    d.root.rotation.y = 1.52 + Math.sin(t * 0.3 + d.phase) * 0.1
    d.root.rotation.x = 0.02
    d.root.userData.flap(d.phase + t * 1.6, 0.03)
  }
})

// 5. 丽蟌（豆娘）：水草旁悬停
addDragonfly({
  name: '丽蟌', latin: 'Mnais andersoni', photo: 'Mnais_andersoni.webp',
  appearance: {
    color: 0x1f4a3a, thorax: 0x2e8a5a, head: 0x16271f, eye: 0x63d5a0,
    slim: true, bands: [0x1f4a3a, -1], tipColor: 0xd8e6e0, scale: 1.1,
    wing: { tint: '#c9976a', edge: '#5d3f24', patch: '#4fd08a' }
  }, act: '🌿 水草旁轻盈悬停',
  desc: '豆娘与蜻蜓同属蜻蜓目但分属不同亚目。停歇时豆娘会把翅膀合拢竖在背上，复眼也分得更开；飞行轻盈，常在水草间悬停。',
  update: (d, dt, t) => {
    const a = t * 0.8 + d.phase
    d.root.position.set(-5.6 + Math.cos(a) * 0.9, 1.65 + Math.sin(t * 1.8 + d.phase) * 0.22, 3.8 + Math.sin(a) * 0.9)
    d.root.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
    d.root.rotation.x = Math.sin(t * 1.1) * 0.08
    d.root.userData.flap(d.phase + t * 20, 0.26)
  }
})

// 6. 极光蜻：橙黄腹节带黑环、琥珀翅尖，枝头晾翅
addDragonfly({
  name: '极光蜻', latin: 'Trithemis aurora', photo: 'Trithemis_aurora.webp',
  appearance: {
    color: 0xe8a028, thorax: 0xb8791d, head: 0x5a3218, eye: 0xc4422a,
    bands: [0xe8a028, 0xe8a028, -1], scale: 1.15,
    wing: { tint: '#e8f0e2', edge: '#9aa98c', tip: '#b87a1f' }
  }, act: '☀️ 枝头晾翅',
  desc: '极光蜻雄虫腹部橙黄带黑色环纹，复眼红褐色，翅尖有琥珀色斑。常停在水边枝梢，展开四翅吸收阳光。',
  update: (d, dt, t) => {
    d.root.position.set(-3.4, 3.74, -6.95)
    d.root.rotation.y = 1.42 + Math.sin(t * 0.35 + d.phase) * 0.12
    d.root.rotation.x = 0.04
    d.root.userData.flap(d.phase + t * 2.2, 0.035)
  }
})

// 7. 白条蜻：蓝腹黑尖、深色翅痣，低空巡域
addDragonfly({
  name: '白条蜻', latin: 'Orthetrum albistylum', photo: 'Orthetrum_albistylum.webp',
  appearance: {
    color: 0x3fa9d8, thorax: 0x4f9fc0, head: 0x1e3d4c, eye: 0x4fc9e8,
    bands: [0x3fa9d8, 0x3fa9d8, -1], tipColor: 0x14222b, scale: 1.2,
    wing: { tint: '#e2eef4', edge: '#8399a6', tip: '#33434f' }
  }, act: '🌊 低空巡域',
  desc: '白条蜻雄虫腹部蓝灰色、末端黑色，翅端有明显深色翅痣。常在水面低空巡逻，驱赶入侵的其他雄虫。',
  update: (d, dt, t) => {
    const a = t * 0.55 + d.phase
    const x = Math.cos(a) * 6.1
    const z = Math.sin(a) * 6.1
    d.root.position.set(x, 1.95 + Math.sin(t * 1.3 + d.phase) * 0.4, z)
    d.root.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
    d.root.userData.flap(d.phase + t * 30, 0.34)
  }
})

// 8. 天使蜻：淡蓝腹部，荷叶上方悬停
addDragonfly({
  name: '天使蜻', latin: 'Libellula angelina', photo: 'Libellula_angelina.webp',
  appearance: {
    color: 0x8fd0e6, thorax: 0x5d9fb5, head: 0x24414d, eye: 0x6fd8e8,
    bands: [0x8fd0e6, 0x8fd0e6, -1], scale: 1.05,
    wing: { tint: '#e6f2f5', edge: '#8ba4ae', patch: '#9ec7d8' }
  }, act: '🪷 荷叶上方悬停',
  desc: '天使蜻体色淡雅，翅基部带浅色斑。它喜欢在挺水植物上方悬停，发现猎物后迅速俯冲捕捉。',
  update: (d, dt, t) => {
    const a = t * 0.9 + d.phase
    d.root.position.set(-2.4 + Math.cos(a) * 1.1, 2.35 + Math.sin(t * 2 + d.phase) * 0.2, 3.3 + Math.sin(a) * 1.1)
    d.root.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
    d.root.userData.flap(d.phase + t * 36, 0.4)
  }
})

// 9. 豆娘：小型淡蓝，水草间快速振翅
addDragonfly({
  name: '豆娘', latin: 'Aciagrion approximans', photo: 'Aciagrion_approximans.webp',
  appearance: {
    color: 0x6fc8e8, thorax: 0x3f9fc0, head: 0x1a3240, eye: 0x60d8f0,
    slim: true, bands: [0x6fc8e8, -1], scale: 0.8,
    wing: { tint: '#e4f2f6', edge: '#8faeb8' }
  }, act: '🌾 水草间悬停',
  desc: '这类豆娘体型纤细，腹部淡蓝色，复眼向两侧分开。它们飞行速度不如蜻蜓快，却能在水草间灵巧悬停。',
  update: (d, dt, t) => {
    const a = t * 1.35 + d.phase
    d.root.position.set(6.4 + Math.cos(a) * 0.75, 1.45 + Math.sin(t * 2.4 + d.phase) * 0.18, 5.1 + Math.sin(a) * 0.75)
    d.root.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
    d.root.userData.flap(d.phase + t * 26, 0.3)
  }
})

// 10. 黑翅豆娘：宽大深色翅，停歇时合拢在背上
addDragonfly({
  name: '黑翅豆娘', latin: 'Atrocalopteryx atrata', photo: 'Atrocalopteryx_atrata.webp',
  appearance: {
    color: 0x1d2228, thorax: 0x253039, head: 0x11161a, eye: 0x4a8fa8,
    slim: true, bands: [0x1d2228, -1], scale: 1.05,
    wing: { tint: '#24313d', edge: '#0d141b', patch: '#3c5a6b' }
  }, act: '🪵 合翅停歇',
  desc: '黑翅豆娘翅膀宽大、呈黑色金属光泽，停歇时四翅合拢竖在背上，与大多数蜻蜓展翅停歇的姿势明显不同。',
  update: (d, dt, t) => {
    d.root.position.set(-6.2, 3.73, -7.05)
    d.root.rotation.y = 1.5 + Math.sin(t * 0.28 + d.phase) * 0.08
    d.root.rotation.x = 0.03
    // 停歇时翅膀合拢：只做极小幅度开合
    d.root.userData.flap(d.phase + t * 1.2, 0.02)
  }
})

// 11. 褐蜻：岸边石头晒翅
addDragonfly({
  name: '褐蜻', latin: 'Orthetrum brunneum', photo: 'Orthetrum_brunneum.webp',
  appearance: {
    color: 0x63b9d8, thorax: 0x8a9a70, head: 0x2c3a30, eye: 0x5fc4d8,
    bands: [0x63b9d8, 0x63b9d8, -1], scale: 1.05,
    wing: { tint: '#e6eff2', edge: '#8fa3a8', tip: '#5c6f72' }
  }, act: '🪨 岸边晒翅',
  desc: '褐蜻胸部偏黄褐、腹部蓝灰，常停在池塘边的石头或裸地上晒太阳，是比较耐旱的一种蜻蜓。',
  update: (d, dt, t) => {
    d.root.position.set(8.6, 0.66 + Math.sin(t * 1.2 + d.phase) * 0.02, 5.4)
    d.root.rotation.y = -0.8 + Math.sin(t * 0.22 + d.phase) * 0.16
    d.root.rotation.x = 0.06
    d.root.userData.flap(d.phase + t * 2, 0.03)
  }
})

// 12. 节日蜻：沿枝梢快速巡飞
addDragonfly({
  name: '节日蜻', latin: 'Trithemis festiva', photo: 'Trithemis_festiva.webp',
  appearance: {
    color: 0x2f8fd8, thorax: 0x276a96, head: 0x152c3a, eye: 0x3fb8e0,
    bands: [0x2f8fd8, 0x2f8fd8, -1], scale: 1.1,
    wing: { tint: '#dcebf2', edge: '#8098a5', tip: '#3f5560' }
  }, act: '🚁 沿枝梢巡飞',
  desc: '节日蜻腹部蓝色，翅尖有深色斑，活跃在水边枝条间，常沿同一段枝梢反复巡飞。',
  update: (d, dt, t) => {
    const a = t * 1.05 + d.phase
    d.root.position.set(Math.cos(a) * 4.4, 4.3 + Math.sin(t * 1.7 + d.phase) * 0.35, -5.4 + Math.sin(a) * 2.2)
    d.root.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
    d.root.userData.flap(d.phase + t * 38, 0.36)
  }
})

/* ================= 视角切换 ================= */
const VIEWS = {
  all: { pos: [14, 9, 16], target: [0, 1.6, 0] },
  pond: { pos: [-1.5, 4.6, 12.5], target: [0, 0.7, 0] },
  branch: { pos: [-8.5, 5.2, 5.5], target: [0.5, 3.4, -7] }
}
let tween = null
function setView(name) {
  const v = VIEWS[name]
  if (!v) return
  tween = {
    t: 0,
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toPos: new THREE.Vector3(...v.pos),
    toTarget: new THREE.Vector3(...v.target)
  }
  controls.enabled = false
  document.querySelectorAll('#views button').forEach((b) => b.classList.toggle('on', b.dataset.view === name))
}
document.querySelectorAll('#views button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)))

/* ================= 点击详情 ================= */
const detail = document.getElementById('detail')
const dImg = document.getElementById('dImg')
const dName = document.getElementById('dName')
const dLatin = document.getElementById('dLatin')
const dAct = document.getElementById('dAct')
const dDesc = document.getElementById('dDesc')
document.getElementById('dClose').addEventListener('click', () => detail.classList.remove('show'))

function showDetail(info) {
  dImg.src = PHOTO_BASE + info.photo
  dImg.alt = info.name + ' 实物照片'
  dName.textContent = info.name
  dLatin.textContent = info.latin
  dAct.textContent = info.act
  dDesc.textContent = info.desc
  detail.classList.add('show')
}

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
let down = null
renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY } })
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
  pointer.x = (e.clientX / innerWidth) * 2 - 1
  pointer.y = -(e.clientY / innerHeight) * 2 + 1
  raycaster.setFromCamera(pointer, camera)
  const hits = raycaster.intersectObjects(dragonflies.map((d) => d.root), true)
  if (!hits.length) return
  let o = hits[0].object
  while (o && !o.userData.dragonfly) o = o.parent
  if (o) showDetail(o.userData.dragonfly)
})

/* ================= 动画循环 ================= */
const clock = new THREE.Clock()
function animate() {
  requestAnimationFrame(animate)
  const dt = Math.min(clock.getDelta(), 0.05)
  const t = clock.elapsedTime

  for (const d of dragonflies) d.update(d, dt, t)

  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i]
    r.age += dt
    const k = r.age / 1.6
    r.m.scale.setScalar(1 + k * 5)
    r.m.material.opacity = 0.55 * (1 - k)
    if (k >= 1) {
      scene.remove(r.m)
      r.m.geometry.dispose()
      r.m.material.dispose()
      ripples.splice(i, 1)
    }
  }

  if (tween) {
    tween.t = Math.min(1, tween.t + dt / 0.95)
    const k = tween.t < 0.5 ? 2 * tween.t * tween.t : 1 - Math.pow(-2 * tween.t + 2, 2) / 2
    camera.position.lerpVectors(tween.fromPos, tween.toPos, k)
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k)
    if (tween.t >= 1) {
      tween = null
      controls.enabled = true
    }
  }
  controls.update()
  renderer.render(scene, camera)
}
animate()

const loading = document.getElementById('loading')
loading.style.opacity = '0'
setTimeout(() => loading.remove(), 650)

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
})
