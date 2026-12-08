import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, flatShading: true, ...o })
const SPH = new THREE.SphereGeometry(1, 14, 10)
const rand = (a, b) => a + Math.random() * (b - a)

const scene = new THREE.Scene()
scene.background = new THREE.Color(0xb8d7bd)
scene.fog = new THREE.Fog(0xb8d7bd, 45, 110)

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 300)
camera.position.set(22, 16, 26)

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
controls.minDistance = 8
controls.maxDistance = 70
controls.maxPolarAngle = Math.PI * 0.49
controls.target.set(0, 1, 0)

scene.add(new THREE.HemisphereLight(0xdff0ff, 0x4a6a3a, 1.2))
const sun = new THREE.DirectionalLight(0xfff0cc, 2.4)
sun.position.set(24, 32, 18)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera.left = -38
sun.shadow.camera.right = 38
sun.shadow.camera.top = 38
sun.shadow.camera.bottom = -38
scene.add(sun)

/* ================= 造型工具 ================= */
function ell(parent, mat, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(SPH, mat)
  m.scale.set(sx, sy, sz)
  m.position.set(x, y, z)
  m.castShadow = true
  parent.add(m)
  return m
}
function box(parent, w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}
function cyl(parent, rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat)
  m.position.set(x, y, z)
  m.castShadow = true
  parent.add(m)
  return m
}
function cone(parent, r, h, mat, x = 0, y = 0, z = 0, seg = 8) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat)
  m.position.set(x, y, z)
  m.castShadow = true
  parent.add(m)
  return m
}

/* ================= 动物通用模型 ================= */
function makeQuadruped(o) {
  const {
    body = 0xb08a5a, head = body, leg = body, belly = body,
    ear = body, snout = body, tail = body, eye = 0x1a1a1a,
    size = 1, wool = false, mane = false, horns = false,
    floppyEars = false, curlyTail = false, longTail = false, spots = false
  } = o
  const g = new THREE.Group()
  const bodyMat = std(body)
  const legMat = std(leg)
  const headMat = std(head)
  const dark = std(eye, { roughness: 0.4 })

  ell(g, bodyMat, 0.52 * size, 0.4 * size, 0.82 * size, 0, 0.78 * size, 0)
  if (wool) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      ell(g, std(body, { roughness: 1 }), 0.24 * size, 0.22 * size, 0.24 * size,
        Math.cos(a) * 0.42 * size, 0.82 * size + Math.sin(a * 2) * 0.12 * size,
        Math.sin(a) * 0.58 * size - 0.12 * size)
    }
  }
  if (spots) {
    for (let i = 0; i < 5; i++) {
      ell(g, std(0x5a3a22), 0.1 * size, 0.08 * size, 0.11 * size,
        rand(-0.35, 0.35) * size, rand(0.85, 1.05) * size, rand(-0.5, 0.4) * size)
    }
  }
  ell(g, std(belly), 0.42 * size, 0.28 * size, 0.5 * size, 0, 0.62 * size, 0.18 * size)

  const headG = new THREE.Group()
  headG.position.set(0, 0.98 * size, 0.78 * size)
  g.add(headG)
  ell(headG, headMat, 0.32 * size, 0.3 * size, 0.36 * size)
  ell(headG, std(snout), 0.2 * size, 0.15 * size, 0.22 * size, 0, -0.1 * size, 0.34 * size)
  for (const s of [-1, 1]) {
    ell(headG, dark, 0.045 * size, 0.05 * size, 0.04 * size, s * 0.2 * size, 0.07 * size, 0.28 * size)
    if (floppyEars) {
      const e = ell(headG, std(ear), 0.09 * size, 0.18 * size, 0.07 * size, s * 0.3 * size, -0.02 * size, 0.02 * size)
      e.rotation.z = s * 0.35
    } else {
      cone(headG, 0.11 * size, 0.26 * size, std(ear), s * 0.2 * size, 0.34 * size, 0)
    }
  }
  if (horns) {
    for (const s of [-1, 1]) {
      const h = cone(headG, 0.07 * size, 0.32 * size, std(0xd8d0b8), s * 0.24 * size, 0.36 * size, -0.02 * size)
      h.rotation.z = s * 0.5
    }
  }
  if (mane) {
    ell(g, std(0x3a2a20), 0.22 * size, 0.42 * size, 0.24 * size, 0, 1.16 * size, 0.66 * size)
  }

  const legs = []
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pivot = new THREE.Group()
      pivot.position.set(sx * 0.32 * size, 0.65 * size, sz * 0.48 * size)
      g.add(pivot)
      cyl(pivot, 0.11 * size, 0.09 * size, 0.62 * size, legMat, 0, -0.31 * size, 0)
      legs.push({ pivot, phase: (sx * sz > 0 ? 0 : Math.PI) })
    }
  }

  const tailG = new THREE.Group()
  tailG.position.set(0, 0.9 * size, -0.78 * size)
  g.add(tailG)
  if (longTail) {
    const t = cyl(tailG, 0.06 * size, 0.03 * size, 0.9 * size, std(tail), 0, -0.35 * size, -0.1 * size)
    t.rotation.x = -0.5
  } else if (curlyTail) {
    ell(tailG, std(tail), 0.08 * size, 0.11 * size, 0.08 * size, 0, 0.08 * size, -0.05 * size)
  } else {
    const t = cyl(tailG, 0.07 * size, 0.04 * size, 0.44 * size, std(tail), 0, -0.16 * size, -0.14 * size)
    t.rotation.x = -0.75
  }

  g.userData.step = (dt, t, walk = 0) => {
    for (const l of legs) l.pivot.rotation.x = Math.sin(t * 7 + l.phase) * 0.42 * walk
    headG.rotation.x = Math.sin(t * 1.6) * 0.05
    tailG.rotation.z = Math.sin(t * (floppyEars ? 8 : 3)) * (floppyEars ? 0.4 : 0.12)
  }
  return g
}

function makeBird(o) {
  const {
    body = 0xf2eee2, head = body, beak = 0xe8a92a, comb = null,
    wattle = false, neck = false, size = 1, tail = body
  } = o
  const g = new THREE.Group()
  const bodyMat = std(body)
  ell(g, bodyMat, 0.34 * size, 0.28 * size, 0.48 * size, 0, 0.5 * size, 0)
  let neckG = g
  if (neck) {
    neckG = new THREE.Group()
    neckG.position.set(0, 0.58 * size, 0.25 * size)
    g.add(neckG)
    cyl(neckG, 0.11 * size, 0.13 * size, 0.7 * size, bodyMat, 0, 0.32 * size, 0.06 * size)
  }
  const headY = neck ? 1.02 * size : 0.78 * size
  const headZ = neck ? 0.34 * size : 0.36 * size
  const hg = new THREE.Group()
  hg.position.set(0, headY, headZ)
  ;(neck ? neckG : g).add(hg)
  ell(hg, std(head), 0.2 * size, 0.19 * size, 0.22 * size)
  const b = cone(hg, 0.09 * size, 0.18 * size, std(beak), 0, -0.04 * size, 0.25 * size)
  b.rotation.x = Math.PI / 2
  for (const s of [-1, 1]) ell(hg, std(0x141414), 0.03 * size, 0.035 * size, 0.03 * size, s * 0.13 * size, 0.05 * size, 0.17 * size)
  if (comb) {
    for (let i = 0; i < 3; i++) ell(hg, std(comb), 0.05 * size, 0.09 * size, 0.05 * size, (i - 1) * 0.08 * size, 0.22 * size, 0)
  }
  if (wattle) {
    ell(hg, std(0xd23a2a), 0.05 * size, 0.09 * size, 0.05 * size, 0, -0.16 * size, 0.17 * size)
  }
  const tailG = new THREE.Group()
  tailG.position.set(0, 0.6 * size, -0.42 * size)
  g.add(tailG)
  for (let i = -1; i <= 1; i++) {
    const f = box(tailG, 0.08 * size, 0.04 * size, 0.34 * size, std(tail), i * 0.09 * size, 0.12 * size, -0.1 * size)
    f.rotation.x = -0.5
  }
  const legs = []
  for (const s of [-1, 1]) {
    const p = new THREE.Group()
    p.position.set(s * 0.13 * size, 0.34 * size, 0)
    g.add(p)
    cyl(p, 0.025 * size, 0.025 * size, 0.34 * size, std(beak), 0, -0.17 * size, 0)
    legs.push(p)
  }
  g.userData.step = (dt, t, walk = 0) => {
    legs.forEach((p, i) => { p.rotation.x = Math.sin(t * 9 + i * Math.PI) * 0.3 * walk })
    tailG.rotation.y = Math.sin(t * 2.2) * 0.14
    hg.rotation.x = Math.sin(t * 2.6) * 0.08
  }
  return g
}

/* ================= 场景建筑 ================= */
const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2), std(0x6f9b58, { roughness: 1 }))
ground.receiveShadow = true
scene.add(ground)

// 农舍
const house = new THREE.Group()
house.position.set(0, 0, -11)
scene.add(house)
box(house, 11, 0.3, 8, std(0x9a8f78), 0, 0.15, 0)
box(house, 9.4, 4.2, 6.6, std(0xe8dcc0), 0, 2.4, 0)
const roofL = box(house, 6.5, 0.3, 7.6, std(0x4e5c62), -2.5, 5.35, 0)
roofL.rotation.z = 0.62
const roofR = box(house, 6.5, 0.3, 7.6, std(0x4e5c62), 2.5, 5.35, 0)
roofR.rotation.z = -0.62
box(house, 0.8, 1.6, 0.8, std(0x9a8f78), 2.8, 6.1, -1.4)
box(house, 1.7, 2.6, 0.14, std(0x8b5a3c), 0, 1.6, 3.36)
for (const x of [-3.1, 3.1]) {
  box(house, 1.5, 1.3, 0.14, std(0x8b5a3c), x, 2.8, 3.36)
  box(house, 1.3, 1.1, 0.16, std(0xbfe3f0, { emissive: '#5f8ea0', emissiveIntensity: 0.28 }), x, 2.8, 3.44)
}
// 台阶
box(house, 3, 0.2, 1.2, std(0xb8ab90), 0, 0.2, 4)

// 炊烟
const smokeMat = std(0xf0eee8, { transparent: true, opacity: 0.6, depthWrite: false })
const smoke = []
for (let i = 0; i < 4; i++) {
  const p = new THREE.Mesh(SPH, smokeMat.clone())
  p.position.set(2.8, 7 + i * 0.6, -1.4)
  house.add(p)
  smoke.push(p)
}

function fence(cx, cz, w, d, mat = std(0x9a7048)) {
  const g = new THREE.Group()
  g.position.set(cx, 0, cz)
  scene.add(g)
  const nx = Math.max(2, Math.round(w / 2.2))
  const nz = Math.max(2, Math.round(d / 2.2))
  for (let i = 0; i <= nx; i++) box(g, 0.16, 1.3, 0.16, mat, -w / 2 + (i / nx) * w, 0.65, -d / 2)
  for (let i = 0; i <= nx; i++) box(g, 0.16, 1.3, 0.16, mat, -w / 2 + (i / nx) * w, 0.65, d / 2)
  for (let i = 1; i < nz; i++) box(g, 0.16, 1.3, 0.16, mat, -w / 2, 0.65, -d / 2 + (i / nz) * d)
  for (let i = 1; i < nz; i++) box(g, 0.16, 1.3, 0.16, mat, w / 2, 0.65, -d / 2 + (i / nz) * d)
  for (const y of [0.45, 1.05]) {
    box(g, w, 0.11, 0.11, mat, 0, y, -d / 2)
    box(g, w, 0.11, 0.11, mat, 0, y, d / 2)
    box(g, 0.11, 0.11, d, mat, -w / 2, y, 0)
    box(g, 0.11, 0.11, d, mat, w / 2, y, 0)
  }
  return g
}

// 猪圈
fence(-13, -2, 11, 9)
box(scene, 9, 0.12, 7, std(0x6b5a42), -13, 0.06, -2)
box(scene, 4.4, 1.3, 0.16, std(0x8b5a3c), -13, 1.55, -5.3)
box(scene, 3.2, 0.15, 2.6, std(0x4a4a48), -13, 0.24, 0.4)
box(scene, 3, 0.4, 0.7, std(0x9a7048), -13, 0.35, 1.6)

// 鸡舍
const coop = new THREE.Group()
coop.position.set(9, 0, 2)
scene.add(coop)
box(coop, 3.6, 0.3, 3, std(0x8b5a3c), 0, 0.15, 0)
box(coop, 2.8, 1.8, 2.4, std(0xc9a878), 0, 1.2, 0)
for (const s of [-1, 1]) {
  const r = box(coop, 2.1, 0.16, 2.8, std(0x6d4b34), s * 0.76, 2.35, 0)
  r.rotation.z = s * 0.6
}
box(coop, 0.8, 0.9, 0.1, std(0x5a3c28), 0, 0.95, 1.24)
for (let i = 0; i < 3; i++) box(coop, 0.9, 0.08, 0.24, std(0x9a7048), 0, 0.14 + i * 0.18, 1.7 + i * 0.32)

// 狗窝
const doghouse = new THREE.Group()
doghouse.position.set(3.2, 0, -5.6)
scene.add(doghouse)
box(doghouse, 1.6, 0.12, 1.5, std(0x8b5a3c), 0, 0.06, 0)
box(doghouse, 1.3, 1.1, 1.2, std(0xb58a5c), 0, 0.62, 0)
const dhRoof = box(doghouse, 1.8, 0.12, 1.5, std(0x6d4b34), 0, 1.3, 0)
dhRoof.rotation.z = 0.05
box(doghouse, 0.6, 0.7, 0.08, std(0x3b2a20), 0, 0.45, 0.62)

// 池塘
const pond = new THREE.Mesh(new THREE.CircleGeometry(7, 48).rotateX(-Math.PI / 2), std(0x2f93a8, { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88, emissive: 0x0d3440, emissiveIntensity: 0.35 }))
pond.position.set(13, 0.06, -8)
pond.receiveShadow = true
scene.add(pond)
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2
  const r = 7.4 + rand(-0.3, 0.4)
  cyl(scene, 0.035, 0.05, rand(1.3, 2.4), std(0x4f9a45), 13 + Math.cos(a) * r, 0.8, -8 + Math.sin(a) * r)
}

// 羊圈 / 马厩 / 兔窝
fence(13, 5, 12, 9)
box(scene, 4.6, 1.4, 0.18, std(0x8b5a3c), 13, 1.55, 1.2)
const stable = new THREE.Group()
stable.position.set(-16, 0, 6)
scene.add(stable)
box(stable, 8, 0.2, 5, std(0x8b7458), 0, 0.1, 0)
for (const x of [-3.6, 3.6]) box(stable, 0.3, 2.8, 0.3, std(0x8b5a3c), x, 1.5, -2.2)
box(stable, 8, 0.24, 5.4, std(0x6d4b34), 0, 3, 0)
const hutch = new THREE.Group()
hutch.position.set(4.5, 0, 8)
scene.add(hutch)
box(hutch, 2.2, 0.2, 1.6, std(0x8b5a3c), 0, 0.1, 0)
box(hutch, 1.8, 1.2, 1.3, std(0xc9a878), 0, 0.8, 0)
for (const s of [-1, 1]) {
  const r = box(hutch, 1.2, 0.1, 1.5, std(0x6d4b34), s * 0.5, 1.55, 0)
  r.rotation.z = s * 0.6
}
box(hutch, 0.6, 0.6, 0.06, std(0x3b2a20), 0, 0.7, 0.68)

// 树、石径、草
for (const [x, z, s] of [[-24, -14, 1.3], [22, -16, 1.1], [-24, 14, 1.2], [24, 16, 1.4], [-6, 16, 1]]) {
  cyl(scene, 0.35 * s, 0.5 * s, 4 * s, std(0x7a5638), x, 2 * s, z)
  for (let k = 0; k < 4; k++) ell(scene, std(k % 2 ? 0x4e8a3e : 0x5d9c48), 1.5 * s, 0.9 * s, 1.3 * s, x + rand(-0.7, 0.7), 4.6 * s + k * 0.4, z + rand(-0.7, 0.7))
}
for (let i = 0; i < 9; i++) box(scene, 1.4, 0.08, 0.9, std(0xb8ab90), -1 + rand(-0.3, 0.3), 0.05, 5 + i * 1.05)

/* ================= 动物 ================= */
const animals = []
function addAnimal(info, model, pos, update) {
  model.position.set(...pos)
  model.userData.animal = info
  scene.add(model)
  animals.push({ model, update, phase: rand(0, 8) })
  return model
}

const PHOTO_EXTRA = '/media/extra/animal/'
const PHOTO_MAIN = '/media/animal/'
const photo = (name, dir = 'extra') => `${dir === 'extra' ? PHOTO_EXTRA : PHOTO_MAIN}${encodeURIComponent(name)}`

// 狗：守在门前
addAnimal({
  name: '家犬', latin: 'Canis familiaris', photo: photo('家犬_Domestic Dog.jpg'),
  place: '🐕 屋门前 · 看家护院',
  desc: '狗是最早被人类驯化的动物之一，靠嗅觉和听觉守护庭院。它会摇尾巴表达友好，也喜欢在门口晒太阳。'
}, makeQuadruped({ body: 0xc08b4a, head: 0xd0a060, leg: 0xb07c40, ear: 0x9a6636, snout: 0xe0c49a, tail: 0xc08b4a, floppyEars: true, size: 1.05 }),
[2.6, 0, -4.2], (d, dt, t) => {
  d.model.rotation.y = 0.4 + Math.sin(t * 0.5 + d.phase) * 0.5
  d.model.userData.step(dt, t, 0.1)
})

// 猫：台阶上
addAnimal({
  name: '家猫', latin: 'Felis catus', photo: photo('家猫_Domestic Cat.jpg'),
  place: '🐈 门前台阶 · 晒太阳',
  desc: '猫喜欢在温暖的台阶或墙头打盹，夜里则变得活跃。柔软的脚掌让它走路无声，胡须能感知狭窄空间。'
}, makeQuadruped({ body: 0x6b6b6b, head: 0x777777, leg: 0x606060, ear: 0x8a8a8a, snout: 0x9a9a9a, tail: 0x6b6b6b, longTail: true, size: 0.72 }),
[-1.4, 0.28, 3.4], (d, dt, t) => {
  d.model.rotation.y = -0.3 + Math.sin(t * 0.3 + d.phase) * 0.4
  d.model.userData.step(dt, t, 0)
})

// 猪：猪圈
addAnimal({
  name: '家猪', latin: 'Sus scrofa domesticus', photo: photo('野猪_Wild Boar.jpg', 'main'),
  place: '🐖 猪圈 · 泥塘打滚',
  desc: '猪其实很爱干净，泥浴是为了降温并驱赶寄生虫。它的嗅觉灵敏，能用吻部翻拱地面寻找食物。实景参考图为野猪，家猪由其驯化而来。'
}, makeQuadruped({ body: 0xd8a8a0, head: 0xe0b0a8, leg: 0xc09088, snout: 0xe8c0b8, tail: 0xd8a8a0, curlyTail: true, size: 1.15 }),
[-13, 0, -1.4], (d, dt, t) => {
  const a = t * 0.35 + d.phase
  d.model.position.x = -13 + Math.cos(a) * 1.6
  d.model.position.z = -1.4 + Math.sin(a) * 1.1
  d.model.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
  d.model.userData.step(dt, t, 0.35)
})

// 鸡：院子里跑
;[0, 1, 2].forEach((i) => {
  addAnimal({
    name: '家鸡', latin: 'Gallus gallus domesticus', photo: photo('家鸡_Chicken.jpg'),
    place: '🐔 院子 · 四处觅食',
    desc: '鸡在天亮时打鸣，白天用爪子刨土找虫子与谷粒。家鸡由原鸡驯化而来，是人类最早饲养的禽类之一。'
  }, makeBird({ body: i === 1 ? 0xd8c8a8 : 0xf0ece0, head: i === 1 ? 0xc8b088 : 0xf4f0e6, comb: 0xd23a2a, wattle: true, beak: 0xe8a92a, size: 0.85 }),
  [5 + i * 1.5, 0, 5 - i * 1.2], (d, dt, t) => {
    const a = t * (0.6 + i * 0.1) + d.phase
    d.model.position.x = 5 + Math.cos(a) * (2.4 + i * 0.5)
    d.model.position.z = 4 - Math.sin(a) * (1.8 + i * 0.4)
    d.model.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
    d.model.userData.step(dt, t, 0.8)
  })
})

// 鸭 / 鹅：池塘
addAnimal({
  name: '鸭', latin: 'Anas platyrhynchos domesticus', photo: photo('鸳鸯_Mandarin Duck.jpg'),
  place: '🦆 池塘 · 戏水觅食',
  desc: '鸭子的脚趾间有蹼，游泳时像桨一样划水。它们把尾脂腺的油脂涂在羽毛上，所以能长时间浮在水面而不湿透。实景参考为鸳鸯。'
}, makeBird({ body: 0x8a6a4a, head: 0x2f6f8f, beak: 0x4a6a7a, size: 0.9 }),
[12, 0.12, -7], (d, dt, t) => {
  const a = t * 0.5 + d.phase
  d.model.position.set(13 + Math.cos(a) * 3.2, 0.12, -8 + Math.sin(a) * 3.2)
  d.model.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
  d.model.userData.step(dt, t, 0.1)
})
addAnimal({
  name: '鹅', latin: 'Anser anser domesticus', photo: photo('大天鹅_Whooper Swan.jpg'),
  place: '🪿 池塘 · 白羽长颈',
  desc: '鹅的颈部很长，能在水下捞取水草。它们警觉性高，遇到陌生人会伸长脖子鸣叫。实景参考为大天鹅。'
}, makeBird({ body: 0xf4f2ea, head: 0xf8f6f0, beak: 0xe08a2a, neck: true, tail: 0xf4f2ea, size: 1.25 }),
[15, 0.12, -9], (d, dt, t) => {
  const a = -t * 0.32 + d.phase
  d.model.position.set(13 + Math.cos(a) * 4.4, 0.12, -8 + Math.sin(a) * 4.4)
  d.model.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a))
  d.model.userData.step(dt, t, 0.1)
})

// 牛：棚边
addAnimal({
  name: '牛', latin: 'Bos taurus', photo: photo('牛_Cattle.jpg'),
  place: '🐂 牛棚旁 · 反刍休息',
  desc: '牛是反刍动物，会把吃下的草料吐出来再次咀嚼。它们靠尾巴驱赶蚊蝇，喜欢在阴凉处安静休息。'
}, makeQuadruped({ body: 0x8a6a4a, head: 0x9a7a58, leg: 0x7a5a3a, snout: 0xc9a98a, tail: 0x5a4530, horns: true, size: 1.6 }),
[-13.5, 0, -9.5], (d, dt, t) => {
  d.model.rotation.y = 0.3 + Math.sin(t * 0.22 + d.phase) * 0.2
  d.model.userData.step(dt, t, 0.05)
})

// 马 / 驴：马厩
addAnimal({
  name: '马', latin: 'Equus caballus', photo: photo('马_Horse.jpg'),
  place: '🐎 马厩 · 梳理鬃毛',
  desc: '马擅长奔跑，休息时也会轮流让一条后腿放松。它们用耳朵和尾巴表达情绪，与人类建立了几千年的伙伴关系。'
}, makeQuadruped({ body: 0x7a5236, head: 0x8a6244, leg: 0x6b4630, snout: 0xa07a58, tail: 0x2e2119, mane: true, longTail: true, size: 1.5 }),
[-17, 0, 6], (d, dt, t) => {
  d.model.rotation.y = -0.2 + Math.sin(t * 0.28 + d.phase) * 0.22
  d.model.userData.step(dt, t, 0.08)
})
addAnimal({
  name: '驴', latin: 'Equus asinus', photo: photo('驴_Donkey.jpg'),
  place: '🫏 马厩旁 · 长耳朵',
  desc: '驴的耳朵比马长得多，能灵活转动收集声音。它耐力强、食量小，曾是山村最重要的运输伙伴。'
}, makeQuadruped({ body: 0x8a8378, head: 0x99928a, leg: 0x79736a, snout: 0xc2bbb0, tail: 0x54504a, size: 1.25 }),
[-13.5, 0, 7.2], (d, dt, t) => {
  d.model.rotation.y = 0.5 + Math.sin(t * 0.24 + d.phase) * 0.2
  d.model.userData.step(dt, t, 0.05)
})

// 羊 / 山羊：羊圈
addAnimal({
  name: '绵羊', latin: 'Ovis aries', photo: photo('绵羊_Sheep.jpg'),
  place: '🐑 羊圈 · 啃食青草',
  desc: '绵羊的羊毛会不断生长，需要定期剪毛。它们喜欢成群活动，落单时会紧张地鸣叫。'
}, makeQuadruped({ body: 0xf0ece0, head: 0xc9c2b0, leg: 0xb8b0a0, snout: 0xd8d0c0, wool: true, size: 1.05 }),
[12, 0, 4.5], (d, dt, t) => {
  const a = t * 0.28 + d.phase
  d.model.position.x = 12 + Math.cos(a) * 2
  d.model.position.z = 4.5 + Math.sin(a) * 1.4
  d.model.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
  d.model.userData.step(dt, t, 0.3)
})
addAnimal({
  name: '山羊', latin: 'Capra hircus', photo: photo('山羊_Goat.jpg'),
  place: '🐐 羊圈 · 攀爬玩耍',
  desc: '山羊喜欢攀高，常爬上石头或矮墙。它们的角向后弯曲，胡须和长毛能适应山区多变的气候。'
}, makeQuadruped({ body: 0x9a8268, head: 0xa89074, leg: 0x88725a, snout: 0xc2ae92, horns: true, size: 0.98 }),
[15.5, 0, 6.2], (d, dt, t) => {
  const a = -t * 0.35 + d.phase
  d.model.position.x = 15.5 + Math.cos(a) * 1.6
  d.model.position.z = 6.2 + Math.sin(a) * 1.2
  d.model.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a))
  d.model.userData.step(dt, t, 0.5)
})

// 兔：兔窝旁
addAnimal({
  name: '家兔', latin: 'Oryctolagus cuniculus', photo: photo('家兔_Rabbit.jpg'),
  place: '🐇 兔窝 · 蹦跳吃草',
  desc: '兔子靠后腿跳跃前进，大门齿会不断生长，需要啃咬干草来磨牙。它们耳朵上的血管还能帮助散热。'
}, makeQuadruped({ body: 0xe8e4dc, head: 0xf0ece6, leg: 0xdcd8d0, snout: 0xf6f2ec, tail: 0xffffff, size: 0.55 }),
[5.8, 0, 8], (d, dt, t) => {
  const a = t * 0.7 + d.phase
  const hop = Math.abs(Math.sin(t * 3.4 + d.phase)) * 0.16
  d.model.position.set(5.8 + Math.cos(a) * 1.3, hop, 8 + Math.sin(a) * 0.9)
  d.model.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
  d.model.userData.step(dt, t, 0.6)
})

/* ================= 视角 ================= */
const VIEWS = {
  all: { pos: [22, 16, 26], target: [0, 1, 0] },
  yard: { pos: [3, 8, 15], target: [1, 1, -2] },
  pigsty: { pos: [-24, 7, 6], target: [-13, 1, -2] },
  pond: { pos: [25, 7, 2], target: [13, 0.8, -8] },
  pen: { pos: [26, 8, 13], target: [13, 1, 4] }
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

/* ================= 详情 ================= */
const detail = document.getElementById('detail')
const dImg = document.getElementById('dImg')
const dName = document.getElementById('dName')
const dLatin = document.getElementById('dLatin')
const dPlace = document.getElementById('dPlace')
const dDesc = document.getElementById('dDesc')
document.getElementById('dClose').addEventListener('click', () => detail.classList.remove('show'))
function showDetail(info) {
  dImg.src = info.photo
  dImg.alt = info.name + ' 实景照片'
  dName.textContent = info.name
  dLatin.textContent = info.latin
  dPlace.textContent = info.place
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
  const hits = raycaster.intersectObjects(animals.map((a) => a.model), true)
  if (!hits.length) return
  let o = hits[0].object
  while (o && !o.userData.animal) o = o.parent
  if (o) showDetail(o.userData.animal)
})

/* ================= 动画 ================= */
const clock = new THREE.Clock()
function animate() {
  requestAnimationFrame(animate)
  const dt = Math.min(clock.getDelta(), 0.05)
  const t = clock.elapsedTime

  for (const a of animals) a.update(a, dt, t)

  smoke.forEach((p, i) => {
    const k = (t * 0.18 + i / smoke.length) % 1
    p.position.y = 7 + k * 2.2
    p.position.x = 2.8 + k * 0.9
    p.scale.setScalar(0.6 + k * 1.4)
    p.material.opacity = 0.55 * (1 - k)
  })

  if (tween) {
    tween.t = Math.min(1, tween.t + dt / 1.0)
    const k = tween.t < 0.5 ? 2 * tween.t * tween.t : 1 - Math.pow(-2 * tween.t + 2, 2) / 2
    camera.position.lerpVectors(tween.fromPos, tween.toPos, k)
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k)
    if (tween.t >= 1) { tween = null; controls.enabled = true }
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
