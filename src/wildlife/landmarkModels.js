/**
 * 地标的方块模型。风格和园区里的动物、植物一致：低多边形 + 平面着色。
 * 每件地标都要在园区视角下一眼认出来，所以做得比动物略高、带明显轮廓。
 */
import * as THREE from 'three'

const M = (color, extra = {}) => new THREE.MeshStandardMaterial({
  color,
  roughness: 0.85,
  flatShading: true,
  ...extra
})

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function panelTexture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** 化石：半埋的石板 + 肋骨 + 头骨，斜插在地面上。 */
function buildFossil(opts) {
  const g = new THREE.Group()
  const stone = M(opts.stone || '#cfc6b4')
  const bone = M(opts.bone || '#f4efe2')
  const dirt = M('#8a7458')

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.05, 0.16, 9), dirt)
  base.position.y = 0.08
  base.receiveShadow = true
  g.add(base)

  const slab = box(1.34, 0.14, 0.94, stone, 0, 0.22, 0)
  slab.rotation.set(-0.16, 0.34, 0.05)
  g.add(slab)

  const spine = box(0.86, 0.06, 0.06, bone, 0, 0.32, 0)
  spine.rotation.set(-0.16, 0.34, 0.05)
  g.add(spine)

  for (let i = 0; i < 4; i += 1) {
    const rib = box(0.05, 0.05, 0.34 - i * 0.03, bone, -0.3 + i * 0.2, 0.33, 0)
    rib.rotation.set(-0.16, 0.34, 0.05)
    g.add(rib)
  }

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bone)
  skull.position.set(0.46, 0.4, 0.16)
  skull.scale.set(1.2, 0.8, 1)
  g.add(skull)

  g.userData.animate = (t) => {
    skull.rotation.y = Math.sin(t * 0.6) * 0.12
  }
  return g
}

/** 食物网木牌：两根柱子 + 一块画了食物链的牌子。 */
function buildBoard() {
  const g = new THREE.Group()
  const wood = M('#8d6e63')
  const woodLight = M('#b08a6a')

  g.add(box(0.13, 1.5, 0.13, wood, -0.72, 0.75, 0))
  g.add(box(0.13, 1.5, 0.13, wood, 0.72, 0.75, 0))
  g.add(box(1.82, 1.14, 0.09, woodLight, 0, 1.62, 0))

  const tex = panelTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f6ebd2'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#8d6e63'
    ctx.lineWidth = 12
    ctx.strokeRect(6, 6, w - 12, h - 12)
    ctx.fillStyle = '#3a2a18'
    ctx.textAlign = 'center'
    ctx.font = '600 42px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText('草原食物网', w / 2, 62)
    ctx.font = '600 30px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillStyle = '#7a3b12'
    ctx.fillText('非洲狮 · 斑鬣狗', w / 2, 128)
    ctx.fillStyle = '#5f5e5a'
    ctx.font = '26px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText('↑ 吃', w / 2, 166)
    ctx.fillStyle = '#7a3b12'
    ctx.font = '600 30px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText('平原斑马 · 角马', w / 2, 208)
    ctx.fillStyle = '#5f5e5a'
    ctx.font = '26px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText('↑ 吃', w / 2, 246)
    ctx.fillStyle = '#3b6d11'
    ctx.font = '600 30px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText('草（生产者）', w / 2, 288)
  })
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.06),
    new THREE.MeshBasicMaterial({ map: tex })
  )
  face.position.set(0, 1.62, 0.055)
  g.add(face)
  return g
}

/** 迁徙路标：立柱 + 两块指向不同的箭头牌。 */
function buildSignpost(opts) {
  const g = new THREE.Group()
  const wood = M('#8d6e63')
  const metal = M('#9aa0a6')

  g.add(box(0.14, 2.15, 0.14, wood, 0, 1.07, 0))
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.24, 4), metal)
  cap.position.y = 2.28
  cap.rotation.y = Math.PI / 4
  g.add(cap)

  const arrows = [
    { y: 1.9, rot: 0.42, label: opts.labelA || '迁徙方向' },
    { y: 1.46, rot: -0.66, label: opts.labelB || '繁殖地' }
  ]
  for (const item of arrows) {
    const tex = panelTexture(256, 64, (ctx, w, h) => {
      ctx.fillStyle = '#f2e2ba'
      ctx.fillRect(0, 0, w - 34, h)
      ctx.beginPath()
      ctx.moveTo(w - 34, 0)
      ctx.lineTo(w, h / 2)
      ctx.lineTo(w - 34, h)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#4a3418'
      ctx.font = '600 26px "PingFang SC", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(item.label, (w - 34) / 2, h / 2 + 1)
    })
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.3),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    )
    board.position.set(0.6, item.y, 0)
    board.rotation.y = item.rot
    g.add(board)
    const back = box(1.18, 0.3, 0.05, wood, 0.6, item.y, 0)
    back.rotation.y = item.rot
    g.add(back)
  }
  return g
}

/** 蚁丘：土堆 + 洞口 + 绕着爬的蚂蚁。 */
function buildMound() {
  const g = new THREE.Group()
  const dirt = M('#9c7a52')
  const dirtDark = M('#6b5236')

  const heap = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.62, 7), dirt)
  heap.position.y = 0.31
  heap.castShadow = true
  g.add(heap)
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 0.14, 8), dirtDark)
  rim.position.y = 0.07
  g.add(rim)

  const hole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.1, 0.3, 7),
    M('#241a10', { roughness: 1 })
  )
  hole.position.y = 0.5
  g.add(hole)

  const antMat = M('#2b1a0e')
  const ants = []
  for (let i = 0; i < 5; i += 1) {
    const ant = box(0.08, 0.05, 0.05, antMat)
    g.add(ant)
    ants.push(ant)
  }

  g.userData.animate = (t) => {
    ants.forEach((ant, i) => {
      const a = t * (0.9 + i * 0.12) + i * 1.35
      const r = 0.5 + (i % 3) * 0.16
      ant.position.set(Math.cos(a) * r, 0.24 + Math.sin(a * 2) * 0.06, Math.sin(a) * r)
      ant.rotation.y = -a
    })
  }
  return g
}

/** 生态沙盘：一张桌子，桌上三根代表草、鹿、狼的柱子。 */
function buildSandbox() {
  const g = new THREE.Group()
  const wood = M('#a1887f')
  const top = box(1.3, 0.1, 0.86, wood, 0, 0.78, 0)
  g.add(top)
  for (const [x, z] of [[-0.52, -0.32], [0.52, -0.32], [-0.52, 0.32], [0.52, 0.32]]) {
    g.add(box(0.09, 0.78, 0.09, wood, x, 0.39, z))
  }

  const bars = [
    { x: -0.4, h: 0.62, color: '#7cb342', name: '草' },
    { x: 0, h: 0.34, color: '#c48a3a', name: '鹿' },
    { x: 0.4, h: 0.18, color: '#6d7268', name: '狼' }
  ]
  const meshes = []
  for (const bar of bars) {
    const mesh = box(0.24, bar.h, 0.24, M(bar.color), bar.x, 0.83 + bar.h / 2, 0)
    g.add(mesh)
    meshes.push({ mesh, base: bar.h })
  }

  g.userData.animate = (t) => {
    meshes.forEach((item, i) => {
      const k = 1 + Math.sin(t * 0.8 + i * 1.7) * 0.16
      item.mesh.scale.y = k
      item.mesh.position.y = 0.83 + (item.base * k) / 2
    })
  }
  return g
}

/** 放大镜：立着的镜圈 + 镜片 + 镜下的昆虫。 */
function buildLens() {
  const g = new THREE.Group()
  const metal = M('#b0bec5')
  const handle = box(0.09, 0.95, 0.09, M('#8d6e63'), 0, 0.48, 0)
  handle.rotation.z = 0.22
  g.add(handle)

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 8, 18), metal)
  ring.position.set(-0.14, 1.28, 0)
  ring.rotation.set(0.12, 0.3, 0.22)
  ring.castShadow = true
  g.add(ring)

  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 18),
    new THREE.MeshStandardMaterial({
      color: '#cfe8f5',
      transparent: true,
      opacity: 0.36,
      roughness: 0.15,
      side: THREE.DoubleSide
    })
  )
  glass.position.copy(ring.position)
  glass.rotation.copy(ring.rotation)
  g.add(glass)

  const antMat = M('#2b1a0e')
  const ant = box(0.16, 0.08, 0.1, antMat, -0.2, 0.12, 0.3)
  g.add(ant)
  g.add(box(0.07, 0.06, 0.07, antMat, -0.06, 0.12, 0.34))

  g.userData.animate = (t) => {
    ant.position.x = -0.2 + Math.sin(t * 1.1) * 0.24
    ant.position.z = 0.3 + Math.cos(t * 0.9) * 0.1
  }
  return g
}

/** 海沟：地面裂开的一道暗缝，缝里浮出几点生物光。 */
function buildTrench() {
  const g = new THREE.Group()
  const rock = M('#546e7a')
  const dark = new THREE.MeshStandardMaterial({ color: '#04121c', roughness: 1 })

  const crack = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.86), dark)
  crack.rotation.x = -Math.PI / 2
  crack.position.y = 0.03
  g.add(crack)

  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2
    const piece = box(0.34, 0.16 + (i % 3) * 0.06, 0.26, rock,
      Math.cos(angle) * 1.02, 0.1, Math.sin(angle) * 0.46)
    piece.rotation.y = angle
    g.add(piece)
  }

  const glowMat = new THREE.MeshBasicMaterial({ color: '#7af0ff', transparent: true, opacity: 0.9 })
  const dots = []
  for (let i = 0; i < 4; i += 1) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), glowMat)
    dot.position.set(-0.5 + i * 0.34, 0.2, (i % 2 ? 0.16 : -0.16))
    g.add(dot)
    dots.push({ dot, phase: i * 0.9 })
  }

  g.userData.animate = (t) => {
    dots.forEach(({ dot, phase }) => {
      const k = (t * 0.28 + phase) % 1
      dot.position.y = 0.08 + k * 0.9
      dot.material.opacity = 0.15 + (1 - k) * 0.8
    })
  }
  return g
}

/** 海龟产卵坑：沙堆 + 三个蛋 + 两道爬痕。 */
function buildNest() {
  const g = new THREE.Group()
  const sand = M('#e6d3a3')
  const sandDark = M('#cbb27c')

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.92, 0.18, 10), sandDark)
  ring.position.y = 0.09
  ring.receiveShadow = true
  g.add(ring)

  const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 9), M('#a98f60'))
  pit.position.y = 0.16
  g.add(pit)

  const eggMat = M('#f7f3e6')
  const eggs = []
  for (let i = 0; i < 3; i += 1) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), eggMat)
    egg.position.set(-0.14 + i * 0.14, 0.26, i % 2 ? 0.08 : -0.06)
    egg.scale.y = 1.25
    g.add(egg)
    eggs.push(egg)
  }

  for (const z of [-0.3, 0.3]) {
    const track = box(1.5, 0.03, 0.1, sand, 0.85, 0.02, z)
    g.add(track)
  }

  g.userData.animate = (t) => {
    eggs.forEach((egg, i) => {
      egg.position.y = 0.26 + Math.sin(t * 1.6 + i) * 0.015
    })
  }
  return g
}

/** 山村小屋：白墙黛瓦 + 木门木窗 + 烟囱，通往山村模块。 */
function buildCottage() {
  const g = new THREE.Group()
  const wall = M('#e8ddc4')
  const wood = M('#8b5a3c')
  const tile = M('#4c5a63')
  const stone = M('#9a8d78')

  // 台基
  g.add(box(1.9, 0.12, 1.5, stone, 0, 0.06, 0))
  // 墙体
  g.add(box(1.62, 1.02, 1.24, wall, 0, 0.63, 0))
  // 双坡屋顶
  const roofL = box(1.12, 0.09, 1.5, tile, -0.44, 1.34, 0)
  roofL.rotation.z = 0.58
  g.add(roofL)
  const roofR = box(1.12, 0.09, 1.5, tile, 0.44, 1.34, 0)
  roofR.rotation.z = -0.58
  g.add(roofR)
  // 烟囱
  g.add(box(0.2, 0.42, 0.2, stone, 0.52, 1.62, -0.3))
  // 门
  g.add(box(0.38, 0.62, 0.06, wood, 0, 0.43, 0.65))
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M('#e8c34a'))
  knob.position.set(0.12, 0.44, 0.69)
  g.add(knob)
  // 窗
  for (const x of [-0.52, 0.52]) {
    g.add(box(0.32, 0.3, 0.05, wood, x, 0.78, 0.64))
    g.add(box(0.26, 0.24, 0.06, M('#bfe3f0', { emissive: '#5f8ea0', emissiveIntensity: 0.25 }), x, 0.78, 0.675))
  }
  // 篱笆
  for (const x of [-0.9, 0.9]) {
    g.add(box(0.06, 0.42, 0.06, wood, x, 0.21, 0.88))
  }
  g.add(box(1.86, 0.05, 0.05, wood, 0, 0.28, 0.88))

  // 炊烟
  const smokeMat = M('#e8e6df', { transparent: true, opacity: 0.55, depthWrite: false })
  const puffs = []
  for (let i = 0; i < 3; i += 1) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.09 + i * 0.035, 8, 6), smokeMat.clone())
    p.position.set(0.52, 1.86 + i * 0.22, -0.3)
    g.add(p)
    puffs.push(p)
  }
  g.userData.animate = (t) => {
    puffs.forEach((p, i) => {
      const k = ((t * 0.35 + i * 0.33) % 1)
      p.position.y = 1.86 + k * 0.7
      p.position.x = 0.52 + k * 0.22
      p.scale.setScalar(0.6 + k * 0.9)
      p.material.opacity = 0.5 * (1 - k)
    })
  }
  return g
}

/** 野外蜂巢：一棵完整的树，横枝下挂竖椭圆蜂巢，一群蜜蜂绕巢飞。 */
function buildBeehive() {
  const g = new THREE.Group()
  const bark = M('#6b4b2f')
  const barkLight = M('#876342')
  const leafDark = M('#356b32')
  const leaf = M('#4c8f43')
  const leafLight = M('#63a94e')
  const wax = M('#c7943f')
  const waxDark = M('#a87a2d')
  const beeMat = M('#2c1c08')
  const stripeMat = M('#f0b91e')

  // 根部土堆
  const dirt = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 0.14, 9), M('#7a6342'))
  dirt.position.y = 0.07
  dirt.receiveShadow = true
  g.add(dirt)

  // 树干：略斜，给横枝留出伸展方向
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.28, 2.5, 7), bark)
  trunk.position.set(0, 1.32, 0)
  trunk.rotation.z = 0.06
  trunk.castShadow = true
  g.add(trunk)

  // 两根上举的分叉
  const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 1.2, 6), bark)
  forkL.position.set(0.3, 2.5, 0)
  forkL.rotation.z = -0.55
  forkL.castShadow = true
  g.add(forkL)
  const forkR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 1.15, 6), barkLight)
  forkR.position.set(0.55, 2.42, 0.08)
  forkR.rotation.z = -0.95
  forkR.castShadow = true
  g.add(forkR)

  // 挂蜂巢的横枝，从树干向一侧长长伸出，越过树冠外缘
  const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 3.6, 6), barkLight)
  limb.position.set(-1.85, 2.58, 0.05)
  limb.rotation.z = Math.PI / 2 - 0.06
  limb.castShadow = true
  g.add(limb)

  // 低多边形树冠：全部收在树干另一侧，蜂巢这一侧完全留空、不遮挡
  const crowns = [
    [0.72, 3.08, -0.18, 0.6, leafDark],
    [0.66, 3.2, 0.12, 0.72, leaf],
    [0.42, 3.52, -0.05, 0.66, leafLight],
    [0.95, 2.78, -0.22, 0.56, leafDark],
    [0.5, 2.88, 0.42, 0.6, leaf]
  ]
  crowns.forEach(([x, y, z, r, mat]) => {
    const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat)
    tuft.position.set(x, y, z)
    tuft.scale.set(1.1, 0.82, 0.95)
    tuft.castShadow = true
    g.add(tuft)
  })

  // 蜂巢垂直挂在横枝末端正下方，与横枝同一纵深（不朝相机偏移），俯视角下就是"挂在树枝上"
  const HX = -3.2
  const HY = 1.68
  const HZ = 0.05
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.5, 6), bark)
  stalk.position.set(HX, HY + 0.78, HZ)
  g.add(stalk)

  const hive = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), wax)
  hive.position.set(HX, HY, HZ)
  hive.scale.set(0.78, 1.12, 0.7)
  hive.castShadow = true
  g.add(hive)

  // 层叠的蜡带
  for (let i = 0; i < 4; i += 1) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.46 - i * 0.03, 0.024, 5, 14), waxDark)
    band.rotation.x = Math.PI / 2
    band.position.set(HX, HY - 0.38 + i * 0.22, HZ)
    band.scale.set(0.78, 0.7, 1)
    g.add(band)
  }

  // 巢门
  const door = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), M('#3a2409'))
  door.position.set(HX, HY - 0.3, HZ + 0.4)
  door.scale.z = 0.4
  g.add(door)

  // 拾取用的隐形命中体：材质 visible=false 不影响 raycast，但不会画出来
  const hitMat = new THREE.MeshBasicMaterial({ visible: false })
  const hiveHit = new THREE.Mesh(new THREE.SphereGeometry(0.72, 8, 8), hitMat)
  hiveHit.position.set(HX, HY, HZ)
  g.add(hiveHit)
  g.userData.hiveHit = hiveHit

  // 绕巢飞行的蜜蜂：两条不同半径的轨道，高度错开
  const bees = []
  const beeHits = []
  for (let i = 0; i < 8; i += 1) {
    const bee = new THREE.Group()
    bee.add(box(0.16, 0.09, 0.22, beeMat))
    const stripe = box(0.17, 0.1, 0.075, stripeMat)
    stripe.position.z = -0.05
    bee.add(stripe)
    // 命中体挂在蜜蜂身上，跟着动画一起飞；点蜜蜂单独进昆虫世界
    const beeHit = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), hitMat)
    bee.add(beeHit)
    beeHits.push(beeHit)
    g.add(bee)
    bees.push(bee)
  }
  g.userData.beeHits = beeHits

  g.userData.animate = (t) => {
    bees.forEach((bee, i) => {
      const a = t * 1.25 + i * (Math.PI * 2 / bees.length)
      const rx = 1.0 + (i % 3) * 0.15
      const rz = 0.6 + (i % 2) * 0.2
      bee.position.set(HX + Math.cos(a) * rx, HY + Math.sin(a * 1.7 + i) * 0.36 + (i % 2) * 0.12, HZ + Math.sin(a) * rz)
      bee.rotation.y = -a + Math.PI / 2
    })
  }
  return g
}

const BUILDERS = {
  cottage: buildCottage,
  fossil: buildFossil,
  board: buildBoard,
  signpost: buildSignpost,
  mound: buildMound,
  sandbox: buildSandbox,
  lens: buildLens,
  trench: buildTrench,
  nest: buildNest,
  beehive: buildBeehive
}

/** 按地标类型建模型；未识别的类型退回一个石堆，避免整块区域消失。 */
export function landmarkModel(kind, opts = {}) {
  const build = BUILDERS[kind] || buildFossil
  const group = build(opts)
  group.userData.landmarkKind = kind
  return group
}
