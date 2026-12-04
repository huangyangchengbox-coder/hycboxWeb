/**
 * 史前世界的地貌布景：远山、火山、河流、针叶林、树蕨、苏铁、岩石与浮尘。
 *
 * 全部用低多边形积木搭建，和动物模型同一套视觉语言；只作为背景，
 * 不参与拾取（拾取只看 bodies 里的 hit 球）。
 */
import * as THREE from 'three'

/** 固定种子，保证每次进场的地貌一致，不会每次刷新都换一座山。 */
let seed = 0x9e3779b9
function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
function range(a, b) {
  return a + rnd() * (b - a)
}

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.94,
    metalness: 0,
    flatShading: true,
    ...opts
  })
}

function box(w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function cone(radius, height, segments, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(radius, height, segments), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/** 沿曲线铺一条带状面（河面 / 河岸）。 */
function ribbon(points, width, y, material) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z))
  )
  const steps = 64
  const positions = []
  const indices = []
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const p = curve.getPoint(t)
    const tan = curve.getTangent(t)
    const nx = -tan.z
    const nz = tan.x
    const w = (typeof width === 'function' ? width(t) : width) / 2
    positions.push(p.x + nx * w, y, p.z + nz * w)
    positions.push(p.x - nx * w, y, p.z - nz * w)
    if (i < steps) {
      const a = i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  // 带状面由两条边生成，法线方向取决于曲线走向；双面渲染最稳。
  material.side = THREE.DoubleSide
  const mesh = new THREE.Mesh(geo, material)
  mesh.receiveShadow = true
  return mesh
}

const RIVER = [
  [-34, -1.2], [-26, -2.6], [-19, -3.5], [-14, -4.4], [-9, -5.4], [-4.5, -6.8],
  [0.5, -7.6], [6, -8.2], [12, -8.6], [19, -7.8], [26, -6.4], [34, -5.2]
]

function addRiver(group, ripples) {
  const bank = ribbon(RIVER, (t) => 5.4 + Math.sin(t * 3) * 0.5, 0.03, mat('#5a4a30'))
  const water = ribbon(
    RIVER,
    (t) => 3.4 + Math.sin(t * 4) * 0.35,
    0.1,
    mat('#2f6f7a', {
      roughness: 0.24,
      metalness: 0.15,
      transparent: true,
      opacity: 0.92,
      emissive: '#123a40',
      emissiveIntensity: 0.35
    })
  )
  const current = ribbon(
    RIVER,
    0.16,
    0.13,
    mat('#bfeef0', { transparent: true, opacity: 0.28, emissive: '#bfeef0', emissiveIntensity: 0.5 })
  )
  group.add(bank, water, current)

  for (let i = 0; i < 4; i += 1) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.5, 20),
      new THREE.MeshBasicMaterial({
        color: '#d8f4f2',
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    )
    ring.rotation.x = -Math.PI / 2
    const t = 0.18 + i * 0.2
    const p = new THREE.CatmullRomCurve3(RIVER.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoint(t)
    ring.position.set(p.x, 0.1, p.z)
    ring.userData.phase = i * 0.7
    group.add(ring)
    ripples.push(ring)
  }
}

function addMountain(group, x, z, height, radius, color, snow = false) {
  const body = cone(radius, height, 6 + Math.floor(rnd() * 3), mat(color), x, height / 2 - 0.3, z)
  body.rotation.y = rnd() * Math.PI
  body.scale.z = range(0.7, 1.15)
  group.add(body)
  if (snow) {
    const capH = height * 0.3
    const cap = cone(radius * 0.31, capH, 6, mat('#e6edf0'), x, height - capH / 2 - 0.3, z)
    cap.rotation.y = body.rotation.y
    cap.scale.z = body.scale.z
    group.add(cap)
  }
}

function addVolcano(group) {
  const x = 10.5
  const z = -14
  const h = 9
  group.add(cone(4.8, h, 8, mat('#5a4034'), x, h / 2 - 0.4, z))
  group.add(cone(4.1, h * 0.72, 8, mat('#6b4a38'), x, h * 0.36 - 0.4, z))
  const crater = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.35, 0.5, 12),
    mat('#2a1a14')
  )
  crater.position.set(x, h - 0.55, z)
  group.add(crater)
  const lava = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 16),
    new THREE.MeshBasicMaterial({ color: '#ff7a2a', transparent: true, opacity: 0.9 })
  )
  lava.rotation.x = -Math.PI / 2
  lava.position.set(x, h - 0.28, z)
  group.add(lava)
  const glow = new THREE.PointLight(0xff6a20, 1.6, 14, 1.6)
  glow.position.set(x, h + 0.4, z)
  group.add(glow)

  // 岩浆流：从火山口沿坡面向下淌，几块发光方块就够了。
  // 只有火山口一圈红光时，远看只是个黑锥子，认不出是火山。
  const flowMat = new THREE.MeshBasicMaterial({ color: '#ff7a2a', transparent: true, opacity: 0.92 })
  const flow = []
  for (let i = 0; i < 7; i += 1) {
    const k = i / 7
    const r = 0.9 + k * 3.4
    const a = -0.9 + k * 0.35
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.62 - k * 0.18, 0.24, 1.05), flowMat)
    seg.position.set(x + Math.cos(a) * r, h - 0.55 - k * (h - 1.4), z + Math.sin(a) * r)
    seg.rotation.y = -a + 0.4
    seg.rotation.z = 0.16
    group.add(seg)
    flow.push(seg)
  }

  const smoke = []
  for (let i = 0; i < 5; i += 1) {
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.9 + i * 0.18, 0),
      mat('#6a6058', { transparent: true, opacity: 0.26 - i * 0.03, depthWrite: false })
    )
    puff.position.set(x + range(-0.4, 0.4), h + 0.8 + i * 0.9, z + range(-0.3, 0.3))
    group.add(puff)
    smoke.push(puff)
  }
  return { lava, glow, smoke, flowMat }
}

function addConifer(group, x, z, height) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, height * 0.34, 6),
    mat('#4a3424')
  )
  trunk.position.set(x, height * 0.17, z)
  trunk.castShadow = true
  group.add(trunk)
  const layers = [
    { y: 0.34, r: 0.3, h: 0.36, c: '#2c4a2a' },
    { y: 0.56, r: 0.24, h: 0.32, c: '#355a30' },
    { y: 0.76, r: 0.17, h: 0.28, c: '#3f6a36' }
  ]
  layers.forEach((l) => {
    const c = cone(height * l.r, height * l.h, 6, mat(l.c), x, height * l.y + height * l.h / 2, z)
    c.rotation.y = rnd() * Math.PI
    group.add(c)
  })
}

function addTreeFern(group, x, z, height) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.2, height * 0.55, 6),
    mat('#5a4630')
  )
  trunk.position.set(x, height * 0.275, z)
  trunk.castShadow = true
  group.add(trunk)
  const crown = new THREE.Group()
  crown.position.set(x, height * 0.58, z)
  group.add(crown)
  const frondMat = mat('#4a7a3a')
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2
    const frond = box(height * 0.42, 0.06, 0.24, frondMat, 0, 0, 0)
    frond.position.set(Math.cos(a) * height * 0.2, 0.12, Math.sin(a) * height * 0.2)
    frond.rotation.y = -a
    frond.rotation.z = -0.32
    crown.add(frond)
  }
  const top = cone(0.28, 0.5, 6, mat('#5a8a42'), 0, 0.28, 0)
  crown.add(top)
}

function addCycad(group, x, z, height) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.38, height * 0.35, 7),
    mat('#6a5236')
  )
  trunk.position.set(x, height * 0.175, z)
  group.add(trunk)
  const leafMat = mat('#3f6a32')
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2
    const leaf = box(height * 0.55, 0.05, 0.16, leafMat, 0, 0, 0)
    leaf.position.set(Math.cos(a) * height * 0.24, height * 0.38, Math.sin(a) * height * 0.24)
    leaf.rotation.y = -a
    leaf.rotation.z = 0.3
    group.add(leaf)
  }
}

function addRock(group, x, z, size) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(size, 0),
    mat(rnd() > 0.5 ? '#6a6558' : '#585448')
  )
  rock.position.set(x, size * 0.45, z)
  rock.scale.set(1, range(0.55, 0.85), range(0.8, 1.2))
  rock.rotation.set(rnd(), rnd() * Math.PI, rnd() * 0.3)
  rock.castShadow = true
  rock.receiveShadow = true
  group.add(rock)
}

function addFerns(group, x, z, scale) {
  const fernMat = mat('#4f7a3a')
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2
    const blade = box(0.06, scale, 0.3, fernMat, 0, 0, 0)
    blade.position.set(x + Math.cos(a) * scale * 0.2, scale * 0.45, z + Math.sin(a) * scale * 0.2)
    blade.rotation.y = -a
    blade.rotation.z = 0.55
    group.add(blade)
  }
}

function addDust(group, dust) {
  const count = 160
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i += 1) {
    const a = rnd() * Math.PI * 2
    const r = Math.sqrt(rnd()) * 17
    positions[i * 3] = Math.cos(a) * r
    positions[i * 3 + 1] = range(0.2, 7)
    positions[i * 3 + 2] = Math.sin(a) * r
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: '#ffe6b0',
      size: 0.06,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  )
  group.add(points)
  dust.push(points)
}

/**
 * 天穹：一张竖向渐变的贴图贴在反面球上。
 * 画布本身是透明的，不铺天的话远景会直接融进页面的深色背景，
 * 雾色和背景色对不上，地平线就会显出一条脏边。
 */
function addSky(group) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = 4
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, size)
  // 球面 UV 的 v=0 在天顶、v=0.5 正好是地平线
  g.addColorStop(0, '#171226')
  g.addColorStop(0.22, '#291c30')
  g.addColorStop(0.38, '#4a2c30')
  g.addColorStop(0.46, '#70432f')
  g.addColorStop(0.5, '#8a5535')
  g.addColorStop(0.56, '#3d2c20')
  g.addColorStop(1, '#2a2018')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 4, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(150, 24, 20),
    new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    })
  )
  sky.renderOrder = -1
  group.add(sky)
}

export function buildPrehistoricScenery() {
  const group = new THREE.Group()
  const ripples = []
  const dust = []

  addSky(group)

  // 地面：外圈远景苔原一直铺到雾里，中央是踩踏空地。
  // 半径必须远大于雾距，否则会在画面里看到圆盘的边缘弧线。
  const ground = new THREE.Mesh(new THREE.CircleGeometry(140, 64), mat('#5a5636'))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.05
  ground.receiveShadow = true
  group.add(ground)

  const clearing = new THREE.Mesh(new THREE.CircleGeometry(11, 48), mat('#6b6540'))
  clearing.rotation.x = -Math.PI / 2
  clearing.position.y = 0.005
  clearing.receiveShadow = true
  group.add(clearing)

  // 中景草地：一圈深浅不一的色块，把「空地」和「远景」接起来
  for (let i = 0; i < 26; i += 1) {
    const a = rnd() * Math.PI * 2
    const r = range(7, 34)
    const patch = new THREE.Mesh(
      new THREE.CircleGeometry(range(2.4, 6.5), 14),
      mat(rnd() > 0.5 ? '#615c38' : '#4e5530')
    )
    patch.rotation.x = -Math.PI / 2
    patch.position.set(Math.cos(a) * r, 0.012, Math.sin(a) * r)
    patch.scale.y = range(0.55, 1)
    group.add(patch)
  }

  addRiver(group, ripples)

  // 中景山：压低，让天际线露出来
  addMountain(group, -15, -23, 7.2, 7.5, '#4a4a3a', true)
  addMountain(group, -8, -25, 8.6, 8.5, '#43443a', true)
  addMountain(group, 2, -26, 7.6, 8, '#474838', true)
  addMountain(group, 18, -24, 6.2, 6.5, '#4a4438', true)
  addMountain(group, -21, -16, 5, 5.5, '#4e4c34')
  addMountain(group, 7, -19, 4.2, 5, '#4e4c34')

  // 更远的一道山脊：压到地平线附近，只当背景剪影
  for (let i = 0; i < 9; i += 1) {
    const x = -78 + i * 19 + range(-4, 4)
    addMountain(group, x, range(-84, -64), range(15, 24), range(12, 18), '#454640', rnd() > 0.35)
  }
  // 左右两侧也要有山，否则转动视角时会看到空的一侧
  for (let i = 0; i < 6; i += 1) {
    addMountain(group, (rnd() > 0.5 ? 1 : -1) * range(40, 70), range(-34, 6), range(10, 18), range(10, 15), '#464740', rnd() > 0.5)
  }

  // 远景针叶林带：山脚下一条深色林线
  for (let i = 0; i < 26; i += 1) {
    const a = range(-2.4, -0.7)
    const r = range(24, 40)
    addConifer(group, Math.cos(a) * r, Math.sin(a) * r, range(3.6, 6.4))
  }

  // 近处丘陵
  addMountain(group, -12, -9, 3.6, 5.2, '#4e4c30')
  addMountain(group, 15, -10, 4.2, 5.8, '#514e32')
  addMountain(group, 9, -6, 2.4, 3.6, '#555232')

  // 低垂的夕阳：给远景一个暖色光源，也让画面不只剩雾色。
  // 位置要避开主峰，否则会被山尖挡掉一半。
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 20, 14),
    new THREE.MeshBasicMaterial({ color: '#ffd7a0', fog: false })
  )
  sun.position.set(-26, 12, -40)
  group.add(sun)
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(5.4, 20, 14),
    new THREE.MeshBasicMaterial({
      color: '#ff9d4a',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      fog: false
    })
  )
  halo.position.copy(sun.position)
  group.add(halo)

  const volcano = addVolcano(group)

  // 针叶林：左右两侧成片，中间留出动物站位
  for (let i = 0; i < 9; i += 1) {
    const x = -17 + i * 1.6 + range(-0.4, 0.4)
    const z = range(-11, -5)
    addConifer(group, x, z, range(3.2, 5.2))
  }
  for (let i = 0; i < 8; i += 1) {
    const x = 10 + i * 1.3 + range(-0.3, 0.3)
    const z = range(-12, -4)
    addConifer(group, x, z, range(2.8, 4.6))
  }
  for (let i = 0; i < 5; i += 1) {
    addConifer(group, range(-6, 6), range(-13, -9), range(3.4, 5.6))
  }

  // 树蕨与苏铁：靠近河岸，形成史前植被层次
  addTreeFern(group, -11, -2.6, 3.4)
  addTreeFern(group, -5.5, -9.6, 4.0)
  addTreeFern(group, 4.5, -4.4, 3.2)
  addTreeFern(group, 13.5, -5.2, 3.8)
  addCycad(group, -8, -7.8, 2.2)
  addCycad(group, 7.5, -6.6, 2.0)
  addCycad(group, 2.2, -10.2, 2.4)

  // 岩石与蕨类
  for (let i = 0; i < 26; i += 1) {
    const a = rnd() * Math.PI * 2
    const r = range(6.5, 30)
    addRock(group, Math.cos(a) * r, Math.sin(a) * r, range(0.35, 1.3))
  }
  for (let i = 0; i < 26; i += 1) {
    const a = rnd() * Math.PI * 2
    const r = range(5.5, 22)
    addFerns(group, Math.cos(a) * r, Math.sin(a) * r, range(0.6, 1.3))
  }
  // 前景压边：镜头下方那一片最容易空成一块色块，用蕨类和碎石收一下
  for (let i = 0; i < 14; i += 1) {
    const x = range(-16, 16)
    const z = range(6, 14)
    addFerns(group, x, z, range(0.7, 1.4))
  }
  for (let i = 0; i < 8; i += 1) {
    addRock(group, range(-17, 17), range(5, 13), range(0.3, 0.8))
  }

  addDust(group, dust)

  group.userData.animate = (t) => {
    ripples.forEach((ring, i) => {
      const k = ((t * 0.35 + ring.userData.phase) % 1)
      ring.scale.setScalar(1 + k * 2.2)
      ring.material.opacity = 0.35 * (1 - k)
    })
    volcano.lava.material.opacity = 0.72 + Math.sin(t * 2.2) * 0.18
    volcano.glow.intensity = 1.4 + Math.sin(t * 2.2) * 0.35
    volcano.flowMat.opacity = 0.78 + Math.sin(t * 1.7) * 0.14
    volcano.smoke.forEach((puff, i) => {
      puff.position.y += 0.0025
      puff.position.x += Math.sin(t * 0.4 + i) * 0.0015
      if (puff.position.y > 15) puff.position.y = 8.5
    })
    if (dust[0]) dust[0].rotation.y = t * 0.012
  }

  return group
}
