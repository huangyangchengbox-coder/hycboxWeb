/**
 * 园区昆虫的 v2 造型。
 *
 * 造型与 insect_sonnet_v2.html 保持一致：翅脉贴图、渐变翅纹、条纹躯体、
 * 分节腹部、复眼、尾针、大颚等。几何与材质做全局缓存，重复摆放不会爆显存。
 * 只负责「长什么样 + 局部动作」，位置/行为仍由 ZooScene 的昆虫行为系统控制。
 */
import * as THREE from 'three'
import {
  enhancedInsectKind, ENHANCED_FLYING_INSECTS
} from './enhancedProfiles.js'

const SRGB = THREE.SRGBColorSpace
const SPHERE = new THREE.SphereGeometry(1, 16, 12)
const LEG = new THREE.CylinderGeometry(0.5, 0.35, 1, 5)
  .rotateZ(-Math.PI / 2).translate(0.5, 0, 0)
const geoCache = new Map()
const matCache = new Map()
const texCache = new Map()

function cached(map, key, make) {
  if (!map.has(key)) map.set(key, make())
  return map.get(key)
}

function std(color, opts = {}) {
  const key = `${color}|${JSON.stringify(opts)}`
  return cached(matCache, key, () => new THREE.MeshStandardMaterial({
    color, roughness: 0.6, ...opts
  }))
}

function ell(parent, material, sx, sy, sz, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(SPHERE, material)
  mesh.scale.set(sx, sy, sz)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  if (parent) parent.add(mesh)
  return mesh
}

function rod(parent, material, rTop, rBottom, len, x, y, z, rx = 0, rz = 0) {
  const key = `rod:${rTop}:${rBottom}:${len}`
  const geo = cached(geoCache, key, () =>
    new THREE.CylinderGeometry(rTop, rBottom, len, 6).translate(0, len / 2, 0))
  const mesh = new THREE.Mesh(geo, material)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, 0, rz)
  mesh.castShadow = true
  parent.add(mesh)
  return mesh
}

function addLegs(root, material, { y, zs, L, th, tilt }) {
  const legs = []
  zs.forEach((z, i) => {
    for (const side of [-1, 1]) {
      const outer = new THREE.Group()
      outer.position.set(0, y, z)
      const inner = new THREE.Group()
      inner.rotation.z = -side * tilt
      outer.add(inner)
      const mesh = new THREE.Mesh(LEG, material)
      mesh.scale.set(L * side, th, th)
      mesh.castShadow = true
      inner.add(mesh)
      root.add(outer)
      legs.push({ outer, inner, side, i, n: zs.length, tilt })
    }
  })
  return legs
}

function animLegs(legs, phase, amp) {
  for (const leg of legs) {
    const group = (leg.i + (leg.side > 0 ? 0 : 1)) % 2
    const base = leg.n === 3 ? [0.45, 0, -0.45][leg.i] : 0
    const a = phase + group * Math.PI
    leg.outer.rotation.y = -leg.side * (base + Math.sin(a) * amp)
    leg.inner.rotation.z = -leg.side * (leg.tilt - Math.max(0, Math.cos(a)) * 0.25 * (amp > 0 ? 1 : 0))
  }
}

function wingTexture(c1, c2, edge, spot = '#fff') {
  const key = `${c1}|${c2}|${edge}|${spot}`
  return cached(texCache, `wing:${key}`, () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')
    const grad = ctx.createRadialGradient(0, 150, 5, 0, 150, 290)
    grad.addColorStop(0, c1)
    grad.addColorStop(0.5, c2)
    grad.addColorStop(0.82, c2)
    grad.addColorStop(1, edge)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = 'rgba(30,12,8,.55)'
    ctx.lineWidth = 3
    for (let i = 0; i < 8; i += 1) {
      ctx.beginPath()
      ctx.moveTo(0, 150)
      ctx.lineTo(256, 10 + i * 34)
      ctx.stroke()
    }
    ctx.fillStyle = spot
    for (let k = -4; k <= 4; k += 1) {
      const a = k * 0.2
      ctx.beginPath()
      ctx.arc(Math.cos(a) * 222, 150 + Math.sin(a) * 222, 4.5, 0, 7)
      ctx.fill()
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = SRGB
    return texture
  })
}

const VEIN_TEX = cached(texCache, 'vein', () => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'rgba(235,245,255,.38)'
  ctx.fillRect(0, 0, 256, 96)
  ctx.strokeStyle = 'rgba(90,80,60,.7)'
  ctx.lineWidth = 2
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath()
    ctx.moveTo(0, 48)
    ctx.lineTo(256, 8 + i * 16)
    ctx.stroke()
  }
  for (let i = 1; i < 14; i += 1) {
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(i * 19, 0)
    ctx.lineTo(i * 19, 96)
    ctx.stroke()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = SRGB
  return texture
})
const VEIN_MAT = new THREE.MeshStandardMaterial({
  map: VEIN_TEX, transparent: true, opacity: 0.8,
  side: THREE.DoubleSide, depthWrite: false, roughness: 0.2
})

const FORE_SHAPE = (() => {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.bezierCurveTo(0.15, 0.55, 0.6, 1.0, 1.1, 0.85)
  s.bezierCurveTo(1.2, 0.55, 1.0, 0.1, 0.55, -0.12)
  s.lineTo(0, 0)
  return s
})()
const HIND_SHAPE = (() => {
  const s = new THREE.Shape()
  s.moveTo(0, 0.05)
  s.bezierCurveTo(0.6, 0.1, 1.0, -0.15, 0.95, -0.65)
  s.bezierCurveTo(0.75, -1.0, 0.25, -0.85, 0, -0.2)
  s.lineTo(0, 0.05)
  return s
})()

function ellipseShape(rx, ry) {
  return cached(geoCache, `ellipse-shape:${rx}:${ry}`, () => {
    const s = new THREE.Shape()
    s.absellipse(rx, 0, rx, ry, 0, Math.PI * 2, false, 0)
    return s
  })
}

function wingGeo(shape, k, key) {
  return cached(geoCache, `wing:${key}:${k}`, () => {
    const geo = new THREE.ShapeGeometry(shape, 16)
    geo.computeBoundingBox()
    const box = geo.boundingBox
    const uv = geo.attributes.uv
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i += 1) {
      uv.setXY(i,
        (pos.getX(i) - box.min.x) / (box.max.x - box.min.x),
        (pos.getY(i) - box.min.y) / (box.max.y - box.min.y))
    }
    geo.scale(k, k, 1)
    geo.rotateX(Math.PI / 2)
    return geo
  })
}

/* ---------- 蝴蝶 / 蛾 ---------- */
const WING_COLORS = {
  monarch: ['#ffa826', '#e8600c', '#1a0d08', '#fff'],
  morpho: ['#7fd8ff', '#1f6fe0', '#06143a', '#cfeaff'],
  purple: ['#e3c8ff', '#8a4fe0', '#1c0a3a', '#f0e0ff']
}

function makeButterfly(kind) {
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const fat = kind === 'moth' ? 1.9 : 1
  const bm = std(fat > 1 ? 0x6a5a44 : 0x2a1a14, { roughness: 0.8 })
  const capsule = cached(geoCache, `capsule:${fat}`, () =>
    new THREE.CapsuleGeometry(0.035 * fat, 0.32, 4, 8))
  const torso = new THREE.Mesh(capsule, bm)
  torso.rotation.x = Math.PI / 2
  torso.castShadow = true
  body.add(torso)
  ell(body, bm, 0.05 * fat, 0.05 * fat, 0.055 * fat, 0, 0, 0.22)
  for (const side of [-1, 1]) {
    rod(body, bm, 0.005 * fat, 0.006 * fat, 0.32, side * 0.03, 0.04, 0.26, 1.1, -side * 0.35)
  }
  const colors = WING_COLORS[kind] || WING_COLORS.monarch
  const wingMat = cached(matCache, `butterfly:${kind}`, () =>
    new THREE.MeshStandardMaterial({
      map: wingTexture(colors[0], colors[1], colors[2], colors[3]),
      side: THREE.DoubleSide, roughness: 0.7
    }))
  const pivots = []
  for (const side of [-1, 1]) {
    const fore = new THREE.Group()
    fore.position.set(side * 0.03, 0.03, 0.08)
    fore.scale.x = side
    const foreMesh = new THREE.Mesh(wingGeo(FORE_SHAPE, 0.55, 'fore'), wingMat)
    foreMesh.castShadow = true
    fore.add(foreMesh)
    const hind = new THREE.Group()
    hind.position.set(side * 0.03, 0.03, 0)
    hind.scale.x = side
    const hindMesh = new THREE.Mesh(wingGeo(HIND_SHAPE, 0.55, 'hind'), wingMat)
    hindMesh.castShadow = true
    hind.add(hindMesh)
    root.add(fore, hind)
    pivots.push({ group: fore, side, lag: 0 }, { group: hind, side, lag: 0.35 })
  }
  return {
    root,
    update(t) {
      for (const wing of pivots) {
        wing.group.rotation.z = wing.side * (0.25 + Math.sin(t - wing.lag) * 0.85)
      }
    }
  }
}

/* ---------- 蜜蜂 / 熊蜂 / 胡蜂 ---------- */
function makeBee(colorHex) {
  const root = new THREE.Group()
  const yellow = std(typeof colorHex === 'string' ? new THREE.Color(colorHex).getHex() : 0xffc414)
  const black = std(0x15110a, { roughness: 0.7 })
  const fuzz = std(0xb5822a, { roughness: 0.95 })
  const eye = std(0x2a1a10, { roughness: 0.2, metalness: 0.3 })
  for (let i = 0; i < 5; i += 1) {
    ell(root, i % 2 ? black : yellow,
      (0.16 - i * 0.012), (0.15 - i * 0.012), 0.1, 0, 0, -0.1 - i * 0.1)
  }
  ell(root, fuzz, 0.15, 0.15, 0.17, 0, 0.01, 0.06)
  ell(root, black, 0.11, 0.11, 0.1, 0, 0, 0.24)
  for (const side of [-1, 1]) {
    ell(root, eye, 0.045, 0.06, 0.05, side * 0.07, 0.03, 0.29)
    rod(root, black, 0.004, 0.005, 0.2, side * 0.04, 0.07, 0.3, 1.0, -side * 0.4)
  }
  const sting = new THREE.Mesh(
    cached(geoCache, 'bee-sting', () => new THREE.ConeGeometry(0.02, 0.1, 6).rotateX(-Math.PI / 2)),
    black)
  sting.position.z = -0.62
  root.add(sting)
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k += 1) {
      rod(root, black, 0.008, 0.01, 0.2, side * 0.07, -0.1, 0.12 - k * 0.1, 0, -side * 0.5)
        .rotation.x = 0.2 * (k - 1)
    }
  }
  const foreGeo = wingGeo(ellipseShape(0.5, 0.14), 0.8, 'bee-fore')
  const hindGeo = wingGeo(ellipseShape(0.35, 0.1), 0.8, 'bee-hind')
  const pivots = []
  for (const side of [-1, 1]) {
    const fore = new THREE.Group()
    fore.position.set(side * 0.06, 0.15, 0.08)
    fore.scale.x = side
    fore.add(new THREE.Mesh(foreGeo, VEIN_MAT))
    const hind = new THREE.Group()
    hind.position.set(side * 0.06, 0.14, -0.02)
    hind.scale.x = side
    hind.add(new THREE.Mesh(hindGeo, VEIN_MAT))
    root.add(fore, hind)
    pivots.push({ group: fore, side, k: 1 }, { group: hind, side, k: 0.8 })
  }
  return {
    root,
    update(t) {
      for (const wing of pivots) {
        wing.group.rotation.z = wing.side * (0.15 + Math.sin(t * 4) * 0.7 * wing.k)
      }
    }
  }
}

/* ---------- 蜻蜓 ---------- */
function makeDragonfly(colorHex) {
  const root = new THREE.Group()
  const main = std(typeof colorHex === 'string' ? new THREE.Color(colorHex).getHex() : 0x2aa6e8,
    { roughness: 0.35, metalness: 0.3 })
  const dark = std(0x1a2a30, { roughness: 0.5 })
  const eye = std(0x1c9fc0, { roughness: 0.15, metalness: 0.4 })
  const thorax = std(0x4a6a3a)
  ell(root, thorax, 0.19, 0.2, 0.28, 0, 0, 0)
  ell(root, dark, 0.15, 0.15, 0.13, 0, 0, 0.3)
  for (const side of [-1, 1]) ell(root, eye, 0.1, 0.1, 0.1, side * 0.08, 0.03, 0.36)
  for (let i = 0; i < 10; i += 1) {
    const geo = cached(geoCache, `df-seg:${i}`, () =>
      new THREE.CylinderGeometry(0.045 - i * 0.002, 0.043 - i * 0.002, 0.17, 8).rotateX(Math.PI / 2))
    const mesh = new THREE.Mesh(geo, i % 3 === 2 ? dark : main)
    mesh.position.z = -0.2 - i * 0.165
    mesh.castShadow = true
    root.add(mesh)
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k += 1) {
      rod(root, dark, 0.008, 0.01, 0.2, side * 0.07, -0.1, 0.12 - k * 0.1, 0, -side * 0.7)
    }
  }
  const wingGeoInst = wingGeo(ellipseShape(0.5, 0.13), 2, 'dragonfly')
  const pivots = []
  for (const side of [-1, 1]) {
    for (const [z, offset] of [[0.12, 0], [-0.1, Math.PI]]) {
      const pivot = new THREE.Group()
      pivot.position.set(side * 0.08, 0.14, z)
      pivot.scale.x = side
      pivot.add(new THREE.Mesh(wingGeoInst, VEIN_MAT))
      root.add(pivot)
      pivots.push({ group: pivot, side, offset })
    }
  }
  return {
    root,
    update(t) {
      for (const wing of pivots) {
        wing.group.rotation.z = wing.side * (0.05 + Math.sin(t * 3 + wing.offset) * 0.32)
      }
    }
  }
}

/* ---------- 瓢虫 ---------- */
function makeLadybug(colorHex) {
  const root = new THREE.Group()
  const red = std(typeof colorHex === 'string' ? new THREE.Color(colorHex).getHex() : 0xe0201a,
    { roughness: 0.22, metalness: 0.1 })
  const black = std(0x120c0c, { roughness: 0.5 })
  const shellGeo = cached(geoCache, 'ladybug-shell', () =>
    new THREE.SphereGeometry(0.5, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2))
  const shell = new THREE.Mesh(shellGeo, red)
  shell.scale.set(1, 0.85, 1.2)
  shell.position.y = 0.15
  shell.castShadow = true
  root.add(shell)
  const ring = new THREE.Mesh(
    cached(geoCache, 'ladybug-ring', () => new THREE.TorusGeometry(0.503, 0.012, 6, 24, Math.PI)),
    black)
  ring.rotation.y = Math.PI / 2
  shell.add(ring)
  const spots = [[0.5, 1.0], [0.5, -1.0], [0.9, 0.45], [0.9, -0.45], [0.9, 2.3], [0.9, -2.3]]
  for (const [theta, psi] of spots) {
    const dot = new THREE.Mesh(SPHERE, black)
    dot.scale.setScalar(0.1)
    dot.position.set(Math.sin(theta) * Math.sin(psi) * 0.5,
      Math.cos(theta) * 0.5, Math.sin(theta) * Math.cos(psi) * 0.5)
    shell.add(dot)
  }
  ell(root, black, 0.5, 0.06, 0.6, 0, 0.15, 0)
  ell(root, black, 0.26, 0.15, 0.18, 0, 0.2, 0.55)
  for (const side of [-1, 1]) ell(root, std(0xffffff), 0.07, 0.04, 0.06, side * 0.14, 0.27, 0.62)
  ell(root, black, 0.15, 0.12, 0.14, 0, 0.12, 0.72)
  const legs = addLegs(root, black, { y: 0.14, zs: [0.3, 0.05, -0.2], L: 0.32, th: 0.05, tilt: 0.85 })
  root.scale.setScalar(0.5)
  return {
    root,
    update(t) { animLegs(legs, t * 7, 0.35) }
  }
}

/* ---------- 甲虫：独角仙 / 锹甲 ---------- */
function makeBeetle(colorHex, stag) {
  const root = new THREE.Group()
  const shellColor = typeof colorHex === 'string' ? new THREE.Color(colorHex).getHex() : 0x5a2e14
  const shell = std(shellColor, { roughness: 0.22, metalness: 0.35 })
  const dark = std(0x24130a, { roughness: 0.35, metalness: 0.3 })
  ell(root, shell, 0.6, 0.45, 0.95, 0, 0.55, -0.2)
  ell(root, dark, 0.45, 0.38, 0.42, 0, 0.55, 0.72)
  ell(root, dark, 0.28, 0.22, 0.3, 0, 0.45, 1.05)
  if (stag) {
    // 锹甲：一对分叉大颚，取代独角仙的独角
    for (const side of [-1, 1]) {
      rod(root, dark, 0.03, 0.075, 0.55, side * 0.13, 0.5, 1.15, 1.0, -side * 0.42)
      rod(root, dark, 0.01, 0.025, 0.26, side * 0.27, 0.7, 1.58, 0.55, side * 0.35)
    }
  } else {
    rod(root, dark, 0.03, 0.09, 0.75, 0, 0.5, 1.15, 1.0, 0)
    rod(root, dark, 0.012, 0.03, 0.35, 0, 0.955, 1.83, 0.3, 0)
    rod(root, dark, 0.012, 0.07, 0.5, 0, 0.7, 0.75, 0.35, 0)
  }
  for (const side of [-1, 1]) {
    rod(root, dark, 0.01, 0.012, 0.3, side * 0.1, 0.5, 1.25, 1.2, -side * 0.5)
  }
  const legs = addLegs(root, dark, { y: 0.4, zs: [0.55, 0.1, -0.35], L: 0.6, th: 0.09, tilt: 0.95 })
  root.scale.setScalar(0.6)
  return {
    root,
    update(t) { animLegs(legs, t * 4, 0.3) }
  }
}

/* ---------- 毛毛虫 ---------- */
function makeCaterpillar(colorHex) {
  const root = new THREE.Group()
  const base = typeof colorHex === 'string' ? new THREE.Color(colorHex) : new THREE.Color('#6fae3a')
  const light = std(base.getHex(), { roughness: 0.6 })
  const dark = std(base.clone().multiplyScalar(0.65).getHex(), { roughness: 0.6 })
  const orange = std(0xff9a2a, { roughness: 0.5 })
  const segments = []
  const count = 8
  for (let i = 0; i < count; i += 1) {
    const radius = 0.19 * (1 - i * 0.04)
    const mesh = ell(root, i % 2 ? dark : light, radius, radius * 0.95, radius * 1.05)
    mesh.position.set(0, radius, -(i + 1) * 0.22)
    segments.push({ mesh, z: -(i + 1) * 0.22 })
  }
  const head = new THREE.Group()
  head.position.set(0, 0.2, 0.12)
  root.add(head)
  ell(head, orange, 0.2, 0.19, 0.2)
  for (const side of [-1, 1]) {
    ell(head, std(0x111111), 0.055, 0.055, 0.055, side * 0.12, 0.06, 0.15)
    rod(head, dark, 0.04, 0.06, 0.55, side * 0.08, 0.16, 0.12, 0.7, -side * 0.3)
  }
  return {
    root,
    update(t) {
      segments.forEach((seg, i) => {
        seg.mesh.position.y = 0.19 + Math.sin(t * 5 - i * 0.5) * 0.025
      })
      head.rotation.y = Math.sin(t * 1.6) * 0.12
    }
  }
}

/* ---------- 蚱蜢 ---------- */
function makeGrasshopper(colorHex) {
  const root = new THREE.Group()
  const base = typeof colorHex === 'string' ? new THREE.Color(colorHex) : new THREE.Color('#7fb03a')
  const body = std(base.getHex(), { roughness: 0.5 })
  const body2 = std(base.clone().multiplyScalar(0.72).getHex(), { roughness: 0.5 })
  const wing = std(base.clone().lerp(new THREE.Color('#c8a83a'), 0.5).getHex(), { roughness: 0.6 })
  const dark = std(0x140e08, { roughness: 0.4 })
  ell(root, body, 0.15, 0.16, 0.62, 0, 0.2, -0.55)
  ell(root, body2, 0.19, 0.2, 0.3, 0, 0.22, 0)
  ell(root, body, 0.16, 0.2, 0.2, 0, 0.27, 0.36)
  const wings = []
  for (const side of [-1, 1]) {
    ell(root, dark, 0.065, 0.085, 0.085, side * 0.12, 0.35, 0.42)
    rod(root, dark, 0.004, 0.008, 0.5, side * 0.05, 0.4, 0.5, 1.2, -side * 0.25)
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.05, 0.42, 0)
    ell(pivot, wing, 0.1, 0.025, 0.72, side * 0.1, 0, -0.45)
    root.add(pivot)
    wings.push({ pivot, side })
    const hip = new THREE.Group()
    hip.position.set(side * 0.18, 0.14, -0.1)
    hip.rotation.x = 0.7
    ell(hip, body2, 0.07, 0.1, 0.36, 0, 0, -0.33)
    const knee = new THREE.Group()
    knee.position.set(0, 0, -0.68)
    hip.add(knee)
    const tibia = new THREE.Mesh(
      cached(geoCache, 'hopper-tibia', () =>
        new THREE.CylinderGeometry(0.015, 0.03, 1, 5).rotateX(Math.PI / 2).translate(0, 0, 0.5)),
      dark)
    tibia.scale.set(1, 1, 0.85)
    tibia.castShadow = true
    knee.add(tibia)
    root.add(hip)
  }
  root.scale.setScalar(0.8)
  return {
    root,
    update(t) {
      const bob = Math.sin(t * 3) * 0.02
      root.children[0].position.y = 0.2 + bob
      for (const wing of wings) wing.pivot.rotation.z = -wing.side * 0.3 + Math.sin(t * 45) * 0.05
    }
  }
}

/* ---------- 蚂蚁 ---------- */
function makeAnt(colorHex) {
  const root = new THREE.Group()
  const body = std(typeof colorHex === 'string' ? new THREE.Color(colorHex).getHex() : 0x3a1a0e,
    { roughness: 0.35, metalness: 0.1 })
  ell(root, body, 0.22, 0.2, 0.32, 0, 0.28, -0.42)
  ell(root, body, 0.06, 0.06, 0.06, 0, 0.27, -0.2)
  ell(root, body, 0.14, 0.13, 0.22, 0, 0.27, -0.02)
  ell(root, body, 0.16, 0.14, 0.16, 0, 0.27, 0.3)
  for (const side of [-1, 1]) {
    rod(root, body, 0.01, 0.012, 0.3, side * 0.07, 0.3, 0.4, 1.0, -side * 0.4)
    rod(root, body, 0.012, 0.02, 0.14, side * 0.06, 0.22, 0.42, 2.0, -side * 0.3)
  }
  const legs = addLegs(root, body, { y: 0.26, zs: [0.12, -0.02, -0.16], L: 0.42, th: 0.04, tilt: 0.75 })
  const crumb = ell(root, std(0xf5ecc8, { roughness: 0.8 }), 0.14, 0.12, 0.14, 0, 0.42, 0.52)
  crumb.visible = false
  root.scale.setScalar(0.5)
  return {
    root,
    crumb,
    update(t) { animLegs(legs, t * 9, 0.5) }
  }
}

function createInsect(shape, color, id) {
  const kind = enhancedInsectKind(shape, color, id)
  switch (kind) {
    case 'monarch': return makeButterfly('monarch')
    case 'morpho': return makeButterfly('morpho')
    case 'purple': return makeButterfly('purple')
    case 'bee': return makeBee(color)
    case 'dragonfly': return makeDragonfly(color)
    case 'ladybug': return makeLadybug(color)
    case 'stag': return makeBeetle(color, true)
    case 'beetle': return makeBeetle(color, false)
    case 'caterpillar': return makeCaterpillar(color)
    case 'grasshopper': return makeGrasshopper(color)
    case 'ant': return makeAnt(color)
    default: return makeBee(color)
  }
}

/** 与 boxCritter 相同的归一化输出：底部对齐 y=0，固定目标高度。 */
export function v2InsectCritter(shape, color, id = '', height = 2.0) {
  const inst = createInsect(shape, color, id)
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
  outer.userData.motion = 'walk'
  outer.userData.boxKind = 'insect-v2'
  outer.userData.loopFly = ENHANCED_FLYING_INSECTS.has(shape)
  outer.traverse((o) => { o.userData.fromCreatureCache = true })
  return outer
}

export function clearV2InsectCaches() {
  // 几何 / 材质 / 纹理为全站共享单例，不随场景销毁
}
