/**
 * 动物园场景的低多边形积木。
 * 参考 animal_zoo_argon.html：草地底座 + 十字石板路 + 四个分区 + 木质围栏，
 * 这里扩展到 8 个生态区，动物世界和大陆上的代表动物共用同一套造型语言。
 */
import * as THREE from 'three'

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
    zone: {}
  }
  const zoneColors = {
    ocean: 0x8ec7d8,
    savanna: 0xd4b44a,
    rainforest: 0x2f8f4e,
    polar: 0xdbeaf2,
    forest: 0x4f8a42,
    desert: 0xe0bb75,
    wetland: 0x6fae7a,
    mountain: 0x9aa8b2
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
  ctx.font = 'bold 74px "Microsoft YaHei", sans-serif'
  ctx.fillText(name, 256, 108)
  ctx.fillStyle = '#6d5a43'
  ctx.font = 'bold 30px Arial, sans-serif'
  ctx.fillText(en, 256, 154)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** 一块园区牌子，站在围栏门口。 */
export function buildSign(group, habitat, P) {
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 1.16),
    new THREE.MeshBasicMaterial({ map: signTexture(habitat.name, habitat.en, habitat.color), side: THREE.DoubleSide })
  )
  board.position.set(0, 1.55, -0.16)
  const left = zooBox(0.16, 1.4, 0.16, P.wood, -1.4, 0.7, 0)
  const right = zooBox(0.16, 1.4, 0.16, P.wood, 1.4, 0.7, 0)
  group.add(board, left, right)
}

/** 底座与十字石板路。 */
export function buildZooGround(P, half = 34) {
  const group = new THREE.Group()
  const base = zooBox(half * 2, 1, half * 2, P.grass, 0, -0.5, 0)
  base.castShadow = false
  group.add(base)
  group.add(zooBox(6, 0.14, half * 2, P.path, 0, 0.07, 0))
  group.add(zooBox(half * 2, 0.14, 6, P.path, 0, 0.07, 0))
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let i = 0; i < 3; i += 1) {
        const x = sx * (5 + i * 10)
        const z = sz * (half - 2)
        pine(group, P, x, z, 2.6 + i * 0.35)
      }
    }
  }
  return group
}

/** 一个生态园区：地面、围栏、牌子、主题道具。 */
export function buildEnclosure(habitat, P, w = 15, d = 13) {
  const group = new THREE.Group()
  const patch = zooBox(w, 0.2, d, P.zone[habitat.id], 0, 0.1, 0)
  patch.castShadow = false
  group.add(patch)
  buildFence(group, P, w, d, 'front')

  const sign = new THREE.Group()
  sign.position.set(0, 0, -d / 2 - 0.25)
  buildSign(sign, habitat, P)
  group.add(sign)

  const id = habitat.id
  if (id === 'ocean') {
    group.add(zooBox(w - 3.4, 0.22, d - 3.4, P.deepWater, 0, 0.24, 0))
    group.add(zooBox(w - 5, 0.1, d - 5, P.water, 0, 0.36, 0))
    rock(group, P, -6.2, -4.8, 1.1)
    rock(group, P, 6.2, 4.8, 0.9)
    for (let i = 0; i < 5; i += 1) {
      const weed = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.3 + (i % 2) * 0.5, 5), P.leaves)
      weed.position.set(-3 + i * 1.5, 0.9, 5.1)
      group.add(weed)
    }
  } else if (id === 'savanna') {
    acacia(group, P, -6.2, -4.9)
    acacia(group, P, 6.2, 4.9)
    rock(group, P, 6.3, -4.9, 0.8)
    for (let i = 0; i < 10; i += 1) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 4), P.sand)
      tuft.position.set(-6 + (i % 5) * 2.8, 0.45, -5 + Math.floor(i / 5) * 10)
      group.add(tuft)
    }
  } else if (id === 'rainforest') {
    palm(group, P, -6.3, -4.9, 4.2)
    palm(group, P, 6.2, -4.9, 3.8)
    palm(group, P, -6.2, 4.9, 3.4)
    pine(group, P, 6.2, 4.9, 2.8)
    for (let i = 0; i < 8; i += 1) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 4), P.leavesLight)
      bush.position.set(-5 + (i % 4) * 3.2, 0.5, -5 + Math.floor(i / 4) * 10)
      bush.scale.y = 0.6
      group.add(bush)
    }
  } else if (id === 'polar') {
    group.add(zooBox(w - 3, 0.18, 3.4, P.ice, 0, 0.3, 4.4))
    rock(group, P, -6.2, -4.8, 1.2, true)
    rock(group, P, 6.2, -4.8, 0.9, true)
    for (let i = 0; i < 4; i += 1) {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 4), P.snow)
      mound.position.set(-4 + i * 2.7, 0.24, -4.4)
      mound.scale.y = 0.35
      group.add(mound)
    }
  } else if (id === 'forest') {
    pine(group, P, -6.3, -4.9, 4)
    pine(group, P, 6.2, -4.9, 3.6)
    pine(group, P, -6.2, 4.9, 3.2)
    rock(group, P, 6.2, 4.9, 1)
  } else if (id === 'desert') {
    cactus(group, P, -6.3, -4.9, 2.2)
    cactus(group, P, 6.2, -4.9, 1.7)
    rock(group, P, 6.2, 4.9, 1.1)
    for (let i = 0; i < 3; i += 1) {
      const dune = new THREE.Mesh(new THREE.SphereGeometry(2.2, 7, 4), P.sand)
      dune.position.set(-4 + i * 4.2, 0.05, 4.8)
      dune.scale.set(1.3, 0.16, 0.7)
      group.add(dune)
    }
  } else if (id === 'wetland') {
    group.add(zooBox(w - 4, 0.16, d - 4, P.water, 0, 0.3, 0))
    for (let i = 0; i < 12; i += 1) {
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.2 + (i % 3) * 0.3, 5), P.reed)
      reed.position.set(-5.6 + (i % 6) * 2.1, 0.8, 4.8 - Math.floor(i / 6) * 9.6)
      group.add(reed)
    }
    for (let i = 0; i < 4; i += 1) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 8), P.leavesLight)
      pad.position.set(-3.4 + i * 2.2, 0.42, -5 + (i % 2) * 10)
      group.add(pad)
    }
  } else if (id === 'mountain') {
    rock(group, P, -6.2, -4.8, 1.8)
    rock(group, P, 6.2, -4.8, 1.5)
    rock(group, P, 6.2, 4.8, 1.2)
    for (let i = 0; i < 3; i += 1) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.8, 5), P.rockDark)
      peak.position.set(-3.8 + i * 3.8, 1.5, -5)
      peak.castShadow = true
      group.add(peak)
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.1, 5), P.snow)
      cap.position.set(-3.8 + i * 3.8, 2.6, -5)
      group.add(cap)
    }
  }
  return group
}
