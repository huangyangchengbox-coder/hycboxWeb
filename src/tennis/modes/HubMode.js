import * as THREE from 'three'
import { TennisMode } from '../mode.js'
import { HUB_ENTRIES } from '../catalog.js'
import { buildRacket } from '../racket.js'

// ====== 布局常量 ======
const COLS = 4
const ROWS = 4
const TOTAL = COLS * ROWS
const COURT_W = 8.4
const COURT_D = 5.8
const GAP_X = 2.6
const GAP_Z = 2.4
const LABEL_W = 4.9
const LABEL_H = 1.42
const HOVER_LERP = 0.18 // hover 过渡平滑度

// ====== 全局共享材质（只创建一次） ======
const GLOBAL_MATS = {
  skin: new THREE.MeshStandardMaterial({ color: 0xf1c9a5, roughness: 0.8 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }),
  post: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 }),
  line: new THREE.MeshBasicMaterial({ color: 0xf4fff6, transparent: true, opacity: 0.82 }),
  string: new THREE.LineBasicMaterial({ color: 0xeafff2, transparent: true, opacity: 0.42 }),
  ground: new THREE.MeshStandardMaterial({ color: 0x060f12, roughness: 0.96 }),
  grid: new THREE.LineBasicMaterial({ color: 0x12302e, transparent: true, opacity: 0.28 }),
  scoreBoard: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }),
  scoreScreen: new THREE.MeshBasicMaterial({ color: 0x0b2a2e }),
  tvFrame: new THREE.MeshStandardMaterial({ color: 0x1b2630, roughness: 0.7 }),
  tvCabinet: new THREE.MeshStandardMaterial({ color: 0x1b2630, roughness: 0.7 })
}
// 共享材质不能被任一 HubMode 实例的 disposeTree 释放（否则下次进入要重编译 shader）
Object.values(GLOBAL_MATS).forEach((mat) => {
  mat.userData.shared = true
})

// ====== 共享几何体池 ======
// 16 块场地的底板 / 边框 / 白线 / 球网 / 人偶 / 网球都使用相同几何体，
// 按 key 复用并标记 shared，避免每次 build 重复创建数百个 BufferGeometry。
const _geoPool = new Map()
function pooledGeo(key, factory) {
  let geo = _geoPool.get(key)
  if (!geo) {
    geo = factory()
    geo.userData.shared = true
    _geoPool.set(key, geo)
  }
  return geo
}

// 人偶的 accent 材质按颜色缓存（同一块场地的选手 / 观众复用同一套材质）
const _figureMatCache = new Map()
function figureMats(accent) {
  let mats = _figureMatCache.get(accent)
  if (!mats) {
    const shirtMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.65, emissive: accent, emissiveIntensity: 0.04 })
    const racketMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.5, metalness: 0.12 })
    shirtMat.userData.shared = true
    racketMat.userData.shared = true
    mats = { shirtMat, racketMat }
    _figureMatCache.set(accent, mats)
  }
  return mats
}

// 网球缝线 / 点击盒 / 球网带共享材质
const SHARED_BALL_SEAM_MAT = new THREE.MeshBasicMaterial({ color: 0xf7ffe6 })
const SHARED_HITBOX_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
const SHARED_NET_MAT = new THREE.MeshBasicMaterial({ color: 0xf8fff8, transparent: true, opacity: 0.6 })
;[SHARED_BALL_SEAM_MAT, SHARED_HITBOX_MAT, SHARED_NET_MAT].forEach((mat) => {
  mat.userData.shared = true
})

// Hub 自动环绕相机参数（cameraPresets 与 onEnter 共用，避免交接跳变）
const HUB_ORBIT = {
  center: { x: 0, y: 0.4, z: 0 },
  radiusX: 42,
  radiusZ: 42,
  height: 34,
  speed: 0.018,
  angle: 0.6
}

function hexOf(value) {
  return Number.parseInt(String(value || '#ffffff').replace('#', ''), 16)
}

function courtPosition(entry) {
  const x = (entry.col - (COLS - 1) / 2) * (COURT_W + GAP_X)
  const z = (entry.row - (ROWS - 1) / 2) * (COURT_D + GAP_Z)
  return new THREE.Vector3(x, 0, z)
}

// ====== Canvas 标签（科技感版本：扫描线 + 数据角标） ======
function makeLabel(entry, accentCss) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 112
  const ctx = canvas.getContext('2d')

  // 深色底 + 微妙网格
  ctx.fillStyle = 'rgba(3, 10, 14, 0.96)'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  // 扫描线纹理
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.06)'
  ctx.lineWidth = 1
  for (let y = 4; y < canvas.height; y += 6) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(canvas.width, y)
    ctx.stroke()
  }
  // 左侧霓虹色条
  ctx.fillStyle = accentCss
  ctx.fillRect(0, 0, 14, canvas.height)
  // 内层边框
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)'
  ctx.lineWidth = 1
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4)
  // 外发光边框（稍宽）
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
  ctx.lineWidth = 3
  ctx.strokeRect(0, 0, canvas.width, canvas.height)

  ctx.textBaseline = 'middle'
  ctx.font = '27px "Microsoft YaHei", sans-serif'
  ctx.fillText(entry.icon || '🎾', 30, 40)
  ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'
  ctx.fillStyle = '#eafef0'
  ctx.fillText(entry.short, 70, 43)
  ctx.font = '20px ui-monospace, Menlo, monospace'
  ctx.fillStyle = accentCss
  ctx.fillText(entry.en, 70, 82)

  // 右下角 court 编号 + 数据角标
  ctx.textAlign = 'right'
  ctx.font = 'bold 22px ui-monospace, Menlo, monospace'
  ctx.fillStyle = accentCss
  ctx.fillText(String(entry.court).padStart(2, '0'), canvas.width - 22, 38)
  ctx.font = 'bold 8px ui-monospace, Menlo, monospace'
  ctx.fillStyle = 'rgba(125, 211, 252, 0.6)'
  ctx.fillText(`T-${String(entry.court).padStart(2, '0')} · LIVE`, canvas.width - 22, 96)
  // 右上角三个小方格（信号标记）
  const signalX = canvas.width - 18
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < 2 ? accentCss : 'rgba(125, 211, 252, 0.3)'
    ctx.fillRect(signalX - i * 6, 8, 4, 4)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false
  }))
  sprite.scale.set(LABEL_W, LABEL_H, 1)
  return sprite
}

// ====== 人偶（共享材质 + 共享几何体 + accent 色的 shirt/racket） ======
function makeFigure(accent, seated = false) {
  const group = new THREE.Group()
  const { shirtMat, racketMat } = figureMats(accent)

  const torso = new THREE.Mesh(pooledGeo('fig-torso', () => new THREE.BoxGeometry(0.52, 0.78, 0.32)), shirtMat)
  torso.position.y = seated ? 1.15 : 1.35
  torso.castShadow = true
  group.add(torso)

  const head = new THREE.Mesh(pooledGeo('fig-head', () => new THREE.SphereGeometry(0.23, 16, 12)), GLOBAL_MATS.skin)
  head.position.y = seated ? 1.72 : 1.95
  head.castShadow = true
  group.add(head)

  const hips = new THREE.Mesh(pooledGeo('fig-hips', () => new THREE.BoxGeometry(0.48, 0.26, 0.34)), GLOBAL_MATS.dark)
  hips.position.y = seated ? 0.72 : 0.86
  group.add(hips)

  const armGeo = pooledGeo('fig-arm', () => new THREE.BoxGeometry(0.16, 0.66, 0.16))
  const legGeo = pooledGeo('fig-leg', () => new THREE.BoxGeometry(0.2, 0.74, 0.2))

  function arm(side) {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.36, (seated ? 1.42 : 1.62), 0)
    const mesh = new THREE.Mesh(armGeo, GLOBAL_MATS.skin)
    mesh.position.y = -0.33
    mesh.castShadow = true
    pivot.add(mesh)
    group.add(pivot)
    return pivot
  }

  function leg(side) {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.15, 0.76, 0)
    const mesh = new THREE.Mesh(legGeo, GLOBAL_MATS.dark)
    mesh.position.y = -0.37
    mesh.castShadow = true
    pivot.add(mesh)
    group.add(pivot)
    return pivot
  }

  const armL = arm(-1)
  const armR = arm(1)
  const legL = leg(-1)
  const legR = leg(1)

  if (seated) {
    legL.rotation.x = -Math.PI / 2.4
    legR.rotation.x = -Math.PI / 2.4
  }

  const racket = new THREE.Group()
  const hoop = new THREE.Mesh(pooledGeo('fig-hoop', () => new THREE.TorusGeometry(0.31, 0.035, 8, 24)), racketMat)
  hoop.position.y = -0.78
  racket.add(hoop)
  const handle = new THREE.Mesh(pooledGeo('fig-handle', () => new THREE.CylinderGeometry(0.045, 0.05, 0.46, 8)), GLOBAL_MATS.dark)
  handle.position.y = -0.42
  racket.add(handle)
  armR.add(racket)

  return { group, torso, head, armL, armR, legL, legR, racket, hoop, shirtMat }
}

// ====== 网球 ======
function makeBall(color, radius = 0.16) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: color, emissiveIntensity: 0.16 })
  const sphere = new THREE.Mesh(
    pooledGeo(`hub-ball-${radius}`, () => new THREE.SphereGeometry(radius, 14, 10)),
    mat
  )
  sphere.castShadow = true
  group.add(sphere)
  const seam = new THREE.Mesh(
    pooledGeo(`hub-seam-${radius}`, () => new THREE.TorusGeometry(radius * 0.98, radius * 0.05, 6, 18)),
    SHARED_BALL_SEAM_MAT
  )
  seam.rotation.y = Math.PI / 2.6
  group.add(seam)
  return { group, mat, seamMat: SHARED_BALL_SEAM_MAT }
}

// ====== 球拍道具 ======
function makeRacketProp(color) {
  const group = new THREE.Group()
  // 复用参数化球拍（lite 材质，避免在 Hub 里多编译一套 clearcoat 着色器）
  const racket = buildRacket({ frameColor: color, accent: color, lite: true })
  // 竖立摆放：拍身沿 +Y，底盖落在 y = -0.125，整体高约 2.15（与旧道具一致）
  racket.group.rotation.z = Math.PI / 2
  racket.group.scale.setScalar(2.15 / 0.685)
  racket.group.position.y = -0.125
  group.add(racket.group)
  return group
}

// ====== 电视场景 ======
function makeTvScene(accent) {
  const group = new THREE.Group()

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.8), GLOBAL_MATS.tvCabinet)
  cabinet.position.set(-1.25, 0.25, -0.7)
  group.add(cabinet)

  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 0.18), GLOBAL_MATS.tvFrame)
  tvFrame.position.set(-1.25, 1.35, -0.7)
  group.add(tvFrame)

  const screenMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.9 })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.08), screenMat)
  screen.position.set(-1.25, 1.35, -0.59)
  group.add(screen)

  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.55, 10), GLOBAL_MATS.tvCabinet)
  stand.position.set(-1.25, 0.62, -0.7)
  group.add(stand)

  const viewer = makeFigure(accent, true)
  viewer.group.position.set(1.35, 0, 0.85)
  viewer.group.rotation.y = -0.62
  group.add(viewer.group)

  return { group, screenMat, viewer }
}

// ====== 计分板 ======
function makeScoreBoard() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'rgba(3, 14, 16, 0.96)'
  ctx.fillRect(0, 0, 256, 96)
  ctx.strokeStyle = '#d8f34a'
  ctx.lineWidth = 3
  ctx.strokeRect(3, 3, 250, 90)
  ctx.font = 'bold 34px ui-monospace, Menlo, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#f4fff6'
  ctx.fillText('15 : 30', 128, 48)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }))
  sprite.scale.set(1.8, 0.68, 1)
  return sprite
}

// ====== 抛物线（发球数学模型） ======
function makeParabola(color) {
  const points = []
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40
    points.push(new THREE.Vector3(-3.2 + t * 6.4, 0.32 + Math.sin(Math.PI * t) * 2.2, 1.4 - t * 2.8))
  }
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.62 })
  )
  return { line, points }
}

// ====== 粒子爆发（点击场地时用） ======
function makeBurst() {
  const count = 120
  const positions = new Float32Array(count * 3)
  const velocities = new Float32Array(count * 3)
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = 0
    positions[i * 3 + 1] = 0
    positions[i * 3 + 2] = 0
    // 向外发散 + 向上
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1) * 0.6 // 更偏向半球
    const spd = 6 + Math.random() * 6
    velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * spd
    velocities[i * 3 + 1] = Math.cos(phi) * spd + 3
    velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.userData.velocities = velocities
  const mat = new THREE.PointsMaterial({
    color: 0xd8f34a,
    size: 0.22,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const pts = new THREE.Points(geo, mat)
  pts.visible = false
  pts.userData.life = 0 // 0 = 不活跃
  pts.userData.emissive = mat.color.getHex()
  return pts
}

function triggerBurst(burst, origin, emissiveHex) {
  const posAttr = burst.geometry.attributes.position
  const vel = burst.geometry.userData.velocities
  for (let i = 0; i < posAttr.count; i += 1) {
    posAttr.setXYZ(i, origin.x, origin.y + 0.3, origin.z)
    vel[i * 3] *= 0.9 + Math.random() * 0.2
    vel[i * 3 + 1] *= 0.9 + Math.random() * 0.2
    vel[i * 3 + 2] *= 0.9 + Math.random() * 0.2
  }
  posAttr.needsUpdate = true
  burst.material.color.setHex(emissiveHex)
  burst.userData.life = 1
  burst.visible = true
}

function updateBurst(burst, dt) {
  if (burst.userData.life <= 0) return
  const posAttr = burst.geometry.attributes.position
  const vel = burst.geometry.userData.velocities
  const life = burst.userData.life
  burst.userData.life -= dt * 1.8
  // 阻尼 + 重力
  for (let i = 0; i < posAttr.count; i += 1) {
    vel[i * 3] *= 0.98
    vel[i * 3 + 1] -= 14 * dt
    vel[i * 3 + 2] *= 0.98
    posAttr.array[i * 3] += vel[i * 3] * dt
    posAttr.array[i * 3 + 1] += vel[i * 3 + 1] * dt
    posAttr.array[i * 3 + 2] += vel[i * 3 + 2] * dt
  }
  posAttr.needsUpdate = true
  burst.material.opacity = Math.max(0, burst.userData.life) * 0.9
  if (burst.userData.life <= 0) burst.visible = false
}

/**
 * 赛博网球中枢：16 块迷你场地 + 条件更新 + 霓虹边缘 + 相位波浪 + 点击爆发粒子。
 */
export class HubMode extends TennisMode {
  constructor(stage) {
    super(stage)
    this.id = 'hub'
    this.time = 0
    this.waveTime = 0 // 波浪时钟（不同步于 this.time，让波浪有自己的节奏）
    this.courts = new Map()
    this.hitboxes = []
    this.hovered = ''
    this.onPick = null
    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()

    // 过渡相关
    this.pendingPick = ''
    this.pickProgress = 0 // 0 → 1 过渡进度
    this.pickEmissive = 0xd8f34a

    // Raycaster 节流
    this._pickRAF = null
    this._lastPickMode = ''

    // 粒子爆发（3 个池子，避免频繁 dispose）
    this.bursts = [makeBurst(), makeBurst(), makeBurst()]

    this.build()
    this.bindPointer()
  }

  onEnter() {
    super.onEnter()
    this.stage.setSciBackground(true)
    // 总览模式下 16 块场地都超出阴影相机范围，关闭 2048² 阴影贴图渲染
    this.stage.setShadows(false)
    this.stage.setOrbit({
      center: new THREE.Vector3(HUB_ORBIT.center.x, HUB_ORBIT.center.y, HUB_ORBIT.center.z),
      radiusX: HUB_ORBIT.radiusX,
      radiusZ: HUB_ORBIT.radiusZ,
      height: HUB_ORBIT.height,
      speed: HUB_ORBIT.speed,
      angle: HUB_ORBIT.angle
    })
  }

  build() {
    // 深色地面
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(72, 56),
      GLOBAL_MATS.ground
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.12
    ground.receiveShadow = true
    this.add(ground)

    // 科技网格
    const grid = new THREE.GridHelper(72, 36, 0x1a443f, 0x0a221f)
    grid.position.y = -0.1
    grid.material.transparent = true
    grid.material.opacity = 0.34
    this.add(grid)

    // 中心十字准星（科技感）
    const crossMat = new THREE.LineBasicMaterial({ color: 0xd8f34a, transparent: true, opacity: 0.18 })
    const crossH = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-40, 0.02, 0),
        new THREE.Vector3(40, 0.02, 0)
      ]),
      crossMat
    )
    const crossV = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.02, -32),
        new THREE.Vector3(0, 0.02, 32)
      ]),
      crossMat
    )
    this.add(crossH)
    this.add(crossV)

    // 粒子爆发
    this.bursts.forEach((b) => this.add(b))

    HUB_ENTRIES.forEach((entry) => this.buildCourt(entry))
  }

  buildCourt(entry) {
    const accent = hexOf(entry.color)
    const group = new THREE.Group()
    group.position.copy(courtPosition(entry))
    this.add(group)

    // 场地底板（深色科幻风 + accent 发射）
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x0d302d,
      roughness: 0.82,
      emissive: accent,
      emissiveIntensity: 0.06
    })
    const base = new THREE.Mesh(pooledGeo('court-base', () => new THREE.BoxGeometry(COURT_W, 0.12, COURT_D)), baseMat)
    base.receiveShadow = true
    group.add(base)

    // 霓虹光管边框（更亮、更细、更未来）
    const borderMat = new THREE.LineBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.9
    })
    const border = new THREE.LineSegments(
      pooledGeo('court-border', () => new THREE.EdgesGeometry(new THREE.BoxGeometry(COURT_W, 0.14, COURT_D))),
      borderMat
    )
    group.add(border)

    // 场地内白线（共享材质 + 按尺寸复用几何体）
    const addLine = (w, d, x, z, y = 0.07) => {
      const mesh = new THREE.Mesh(
        pooledGeo(`court-line-${w}-${d}`, () => new THREE.BoxGeometry(w, 0.012, d)),
        GLOBAL_MATS.line
      )
      mesh.position.set(x, y, z)
      group.add(mesh)
      return mesh
    }
    addLine(COURT_W - 0.5, 0.045, 0, COURT_D / 2 - 0.45)
    addLine(COURT_W - 0.5, 0.045, 0, -COURT_D / 2 + 0.45)
    addLine(0.045, COURT_D - 0.9, -COURT_W / 2 + 0.45, 0)
    addLine(0.045, COURT_D - 0.9, COURT_W / 2 - 0.45, 0)
    addLine(COURT_W - 1.8, 0.04, 0, COURT_D / 4)
    addLine(COURT_W - 1.8, 0.04, 0, -COURT_D / 4)
    addLine(0.04, COURT_D / 2, 0, COURT_D / 4)
    addLine(0.04, COURT_D / 2, 0, -COURT_D / 4)

    // 网
    const net = new THREE.Mesh(
      pooledGeo('court-net', () => new THREE.BoxGeometry(COURT_W - 0.3, 0.05, 0.05)),
      SHARED_NET_MAT
    )
    net.position.y = 0.52
    group.add(net)
    ;[-1, 1].forEach((side) => {
      const post = new THREE.Mesh(pooledGeo('court-post', () => new THREE.CylinderGeometry(0.045, 0.045, 0.6, 8)), GLOBAL_MATS.post)
      post.position.set(side * (COURT_W / 2 - 0.18), 0.3, 0)
      group.add(post)
    })

    // 四角霓虹灯珠（hover 时会亮）
    const cornerMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.6
    })
    const cornerGeo = pooledGeo('court-corner', () => new THREE.SphereGeometry(0.09, 10, 8))
    const corners = []
    ;[
      [1, 1], [1, -1], [-1, 1], [-1, -1]
    ].forEach(([sx, sz]) => {
      const c = new THREE.Mesh(cornerGeo, cornerMat)
      c.position.set(sx * (COURT_W / 2 - 0.05), 0.09, sz * (COURT_D / 2 - 0.05))
      group.add(c)
      corners.push(c)
    })

    // 透明点击盒
    const hit = new THREE.Mesh(
      pooledGeo('court-hit', () => new THREE.BoxGeometry(COURT_W, 3.2, COURT_D)),
      SHARED_HITBOX_MAT
    )
    hit.position.y = 1.6
    hit.userData.modeId = entry.mode
    group.add(hit)
    this.hitboxes.push(hit)

    // 标签
    const label = makeLabel(entry, entry.color)
    label.position.set(0, 3.55, -COURT_D / 2 + 0.1)
    group.add(label)

    // 相位波浪：空间相关，让 16 块场地像一片呼吸的网格
    const wavePhase = (entry.row * COLS + entry.col) / TOTAL
    const rec = {
      entry,
      group,
      baseMat,
      border,
      borderMat,
      cornerMat,
      corners,
      label,
      labelTargetScale: 1,
      // hover 用的 emissive 平滑追踪
      emissiveTarget: 0.06,
      // 波浪基准相位
      phase: wavePhase,
      figure: null,
      ball: null,
      balls: [],
      rackets: [],
      screenMat: null,
      parabola: null
    }

    this.buildSceneActor(rec, accent)
    this.courts.set(entry.mode, rec)
  }

  buildSceneActor(rec, accent) {
    const { entry, group } = rec

    if (entry.scene === 'tv') {
      const tv = makeTvScene(accent)
      group.add(tv.group)
      rec.screenMat = tv.screenMat
      rec.viewer = tv.viewer
      return
    }

    if (entry.scene === 'balllab') {
      const ball = makeBall(accent, 0.55)
      ball.group.position.y = 1.05
      group.add(ball.group)
      rec.ball = ball
      const ringMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
      const ring = new THREE.Mesh(pooledGeo('hub-ring', () => new THREE.TorusGeometry(0.78, 0.018, 8, 40)), ringMat)
      ring.position.y = 1.05
      ring.rotation.x = Math.PI / 2
      group.add(ring)
      rec.rings = [ring]
      return
    }

    if (entry.scene === 'spin') {
      rec.balls = [0xff5d5d, 0xd9ff00, 0x7dd3fc].map((color, index) => {
        const ball = makeBall(color, 0.2)
        ball.group.position.set(-2.2 + index * 2.2, 1.1, 0.8 - index * 0.8)
        group.add(ball.group)
        return ball
      })
      return
    }

    if (entry.scene === 'model') {
      const parabola = makeParabola(accent)
      group.add(parabola.line)
      const ball = makeBall(accent, 0.19)
      group.add(ball.group)
      rec.parabola = parabola
      rec.ball = ball
      return
    }

    if (entry.scene === 'court') {
      const board = makeScoreBoard()
      board.position.set(0, 2.1, -1.9)
      group.add(board)
      rec.board = board
      return
    }

    if (entry.scene === 'gear' || entry.scene === 'grip' || entry.scene === 'history') {
      const count = entry.scene === 'history' ? 3 : 1
      rec.rackets = Array.from({ length: count }, (_, index) => {
        const racket = makeRacketProp(accent)
        racket.scale.setScalar(entry.scene === 'history' ? 0.6 + index * 0.28 : 1.25)
        racket.position.set((index - (count - 1) / 2) * 1.6, 0.1, entry.scene === 'grip' ? 0.4 : 0)
        group.add(racket)
        return racket
      })
      if (entry.scene === 'grip') {
        const fist = new THREE.Mesh(
          pooledGeo('hub-fist', () => new THREE.SphereGeometry(0.32, 14, 10)),
          GLOBAL_MATS.skin
        )
        fist.position.set(0, 0.72, 0.4)
        group.add(fist)
        rec.fist = fist
      }
      return
    }

    const figure = makeFigure(accent)
    figure.group.position.set(0, 0, -1.05)
    figure.group.rotation.y = 0.22
    group.add(figure.group)
    rec.figure = figure

    const ball = makeBall(accent, 0.15)
    ball.group.position.set(-2.6, 0.9, 0.6)
    group.add(ball.group)
    rec.ball = ball
  }

  cameraPresets() {
    return {
      hub: {
        // 与 HUB_ORBIT 起始角一致，进入 hub 时相机不会跳变
        pos: new THREE.Vector3(
          HUB_ORBIT.center.x + Math.cos(HUB_ORBIT.angle) * HUB_ORBIT.radiusX,
          HUB_ORBIT.height,
          HUB_ORBIT.center.z + Math.sin(HUB_ORBIT.angle) * HUB_ORBIT.radiusZ
        ),
        target: new THREE.Vector3(HUB_ORBIT.center.x, HUB_ORBIT.center.y, HUB_ORBIT.center.z)
      }
    }
  }

  defaultCamera() {
    return 'hub'
  }

  // ====== 动画（去掉了每帧 rotation.set(0,0,0) 的无意义 reset） ======
  animateCourt(rec, u, isHovered, globalU) {
    const sway = Math.sin(u * Math.PI * 2)
    const { entry, figure, ball } = rec

    // 场地本身的"呼吸"：emissive 随全局波浪 + hover 脉冲
    const wavePulse = 0.06 + Math.sin(globalU * Math.PI * 2 + rec.phase * Math.PI * 2) * 0.03
    rec.baseMat.emissiveIntensity += (rec.emissiveTarget + wavePulse - rec.baseMat.emissiveIntensity) * HOVER_LERP
    rec.borderMat.opacity = 0.7 + Math.sin(globalU * Math.PI * 2 + rec.phase * Math.PI * 2) * 0.2
    rec.cornerMat.opacity = 0.4 + Math.abs(Math.sin(globalU * Math.PI * 2 + rec.phase * Math.PI * 2)) * 0.6
    // 标签 hover scale 过渡
    const targetLabelScale = isHovered ? 1.08 : 1
    rec.label.scale.x += (LABEL_W * targetLabelScale - rec.label.scale.x) * HOVER_LERP
    rec.label.scale.y += (LABEL_H * targetLabelScale - rec.label.scale.y) * HOVER_LERP

    if (figure) {
      switch (entry.scene) {
        case 'forehand':
          figure.torso.rotation.y = -0.7 + sway * 0.7
          figure.armR.rotation.y = -1.3 + sway * 1.5
          figure.armR.rotation.z = 0.2 + sway * 0.24
          figure.armL.rotation.set(0, 0, 0)
          figure.legL.rotation.set(0, 0, 0)
          figure.legR.rotation.set(0, 0, 0)
          break
        case 'backhand':
          figure.torso.rotation.y = 0.7 - sway * 0.7
          figure.armL.rotation.y = 1.1 - sway * 1.2
          figure.armR.rotation.y = 0.7 - sway * 1.0
          figure.legL.rotation.set(0, 0, 0)
          figure.legR.rotation.set(0, 0, 0)
          break
        case 'serve':
        case 'topspin':
          figure.armR.rotation.x = -2.5 + Math.max(0, sway) * 2.6
          figure.armR.rotation.z = 0.1 + sway * 0.2
          figure.torso.rotation.x = -0.12 + sway * 0.14
          figure.armL.rotation.set(0, 0, 0)
          figure.legL.rotation.set(0, 0, 0)
          figure.legR.rotation.set(0, 0, 0)
          break
        case 'slice':
          figure.torso.rotation.y = -0.5 + sway * 0.5
          figure.armR.rotation.y = -1.8 + sway * 1.1
          figure.armR.rotation.x = -0.5
          figure.armL.rotation.set(0, 0, 0)
          figure.legL.rotation.set(0, 0, 0)
          figure.legR.rotation.set(0, 0, 0)
          break
        case 'footwork':
          figure.group.position.x = sway * 2.1
          figure.legL.rotation.x = sway * 0.6
          figure.legR.rotation.x = -sway * 0.6
          figure.torso.rotation.z = sway * 0.1
          figure.armL.rotation.set(0, 0, 0)
          figure.armR.rotation.set(0, 0, 0)
          break
        case 'stance':
          figure.torso.rotation.y = sway * 0.9
          figure.legL.rotation.y = -0.35 - sway * 0.2
          figure.legR.rotation.y = 0.35 + sway * 0.2
          figure.armL.rotation.set(0, 0, 0)
          figure.armR.rotation.set(0, 0, 0)
          break
        case 'lab':
          figure.torso.rotation.y = sway * 0.8
          figure.armR.rotation.y = sway > 0 ? -1.2 + sway * 1.2 : 1.2 + sway * 1.2
          figure.armL.rotation.set(0, 0, 0)
          figure.legL.rotation.set(0, 0, 0)
          figure.legR.rotation.set(0, 0, 0)
          break
        default:
          figure.torso.rotation.y = sway * 0.35
          figure.armL.rotation.set(0, 0, 0)
          figure.armR.rotation.set(0, 0, 0)
          figure.legL.rotation.set(0, 0, 0)
          figure.legR.rotation.set(0, 0, 0)
      }
    }

    if (ball) {
      if (entry.scene === 'serve' || entry.scene === 'topspin') {
        const toss = u < 0.42 ? Math.sin((u / 0.42) * Math.PI) : 0
        ball.group.position.set(0.4 + sway * 0.5, 0.7 + toss * 2.5, 0.4 + u * 1.2)
      } else if (entry.scene === 'footwork' || entry.scene === 'stance') {
        ball.group.position.set(sway * 2.4, 0.85, 1.1)
      } else {
        const reverse = entry.scene === 'backhand' || entry.scene === 'slice'
        const x = reverse ? 2.8 - u * 5.6 : -2.8 + u * 5.6
        ball.group.position.set(x, 0.45 + Math.sin(Math.PI * u) * 1.25, 0.7)
      }
      ball.group.rotation.x += 0.16
      ball.group.rotation.y += 0.1
    }

    if (rec.balls?.length) {
      rec.balls.forEach((item, index) => {
        const phase = (u + index / 3) % 1
        const arc = Math.sin(Math.PI * phase) * (1.1 + index * 0.35)
        item.group.position.set(-2.4 + phase * 4.8, 0.5 + arc, 1 - index * 0.9)
        item.group.rotation.z += 0.12 + index * 0.05
      })
    }

    if (rec.parabola) {
      const index = Math.floor(u * (rec.parabola.points.length - 1))
      const point = rec.parabola.points[index]
      rec.ball.group.position.copy(point)
    }

    if (rec.rings) {
      rec.rings.forEach((ring, index) => {
        ring.rotation.z += 0.02 + index * 0.01
        ring.scale.setScalar(1 + Math.sin(u * Math.PI * 2 + index) * 0.08)
      })
    }

    if (rec.rackets?.length) {
      rec.rackets.forEach((racket, index) => {
        racket.rotation.y = sway * 0.5 + index * 0.32
        racket.rotation.z = Math.sin(u * Math.PI * 2 + index) * 0.12
      })
    }

    if (rec.fist) {
      rec.fist.rotation.y = sway * 0.6
    }

    if (rec.screenMat) {
      const light = 0.52 + 0.34 * Math.abs(Math.sin(u * Math.PI * 5))
      rec.screenMat.opacity = light
      if (rec.viewer) {
        rec.viewer.head.rotation.y = Math.sin(u * Math.PI * 2) * 0.12
      }
    }

    if (rec.board) {
      rec.board.position.y = 2.1 + Math.sin(u * Math.PI * 2) * 0.08
    }
  }

  // ====== 主 update：波浪时间 + 条件更新 + 粒子 ======
  update(dt) {
    this.time += dt
    this.waveTime += dt * 0.25 // 波浪比场地动作慢，更柔和
    const globalU = (Math.sin(this.waveTime * Math.PI * 2 * 0.6) + 1) / 2

    // pendingPick 过渡动画
    if (this.pendingPick) {
      this.pickProgress += dt * 2.5 // 0.4s 过渡
      if (this.pickProgress >= 1) {
        const pickedMode = this.pendingPick
        this.pendingPick = ''
        this.pickProgress = 0
        // 若 onPick 没切走（或未接线），恢复场地 scale，避免永久缩小
        this.courts.forEach((rec) => rec.group.scale.setScalar(1))
        this.onPick?.(pickedMode)
        return
      }
      const k = this.pickProgress
      // ease-out
      const e = 1 - Math.pow(1 - k, 2)
      // ★ P0-6: 只改 scale，完全不碰材质 opacity
      // 之前 obj.material.opacity *= (1 - e*0.7) 是指数衰减，永久污染 GLOBAL_MATS
      this.courts.forEach((rec, modeId) => {
        if (modeId === pickedMode) {
          rec.group.scale.setScalar(1 + e * 0.2)
        } else {
          rec.group.scale.setScalar(1 - e * 0.3)
        }
      })
    }

    // 条件更新：只做需要的场地（hover 场地 + 视锥内）
    // hub 相机较高，几乎所有场地都在视锥里，所以简化为：hover 做完整动画，
    // 其他场地做轻量动画（省掉 pose 里的 reset 已经够了；这里全部都跑，保留视觉连贯性）
    this.courts.forEach((rec, modeId) => {
      const u = (this.time * 0.3 + rec.phase) % 1
      this.animateCourt(rec, u, modeId === this.hovered, globalU)
    })

    // 粒子爆发
    this.bursts.forEach((b) => updateBurst(b, dt))
  }

  // ====== Raycaster（节流 + 只在 pointermove 时 rAF 一次） ======
  pick(event) {
    const rect = this.stage.canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return ''
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.stage.camera)
    const hit = this.raycaster.intersectObjects(this.hitboxes, false)[0]
    return hit?.object.userData.modeId || ''
  }

  setHover(modeId) {
    if (modeId === this.hovered) return
    // 平滑 lerp，原来直接 set 是生硬的
    this.courts.forEach((rec, id) => {
      rec.emissiveTarget = id === modeId ? 0.55 : 0.06
    })
    this.hovered = modeId
  }

  // ====== 指针绑定（rAF 节流） ======
  bindPointer() {
    const canvas = this.stage.canvas
    this._down = null

    this._onPointerDown = (event) => {
      this._down = { x: event.clientX, y: event.clientY, t: performance.now() }
    }

    this._onPointerUp = (event) => {
      if (!this._down) return
      const dx = event.clientX - this._down.x
      const dy = event.clientY - this._down.y
      const elapsed = performance.now() - this._down.t
      this._down = null
      if (this.pendingPick) return // 过渡中忽略新点击
      if (dx * dx + dy * dy > 36 || elapsed > 500) return
      const modeId = this.pick(event)
      if (!modeId) return
      this.triggerPick(modeId)
    }

    this._schedPick = (event) => {
      // 记录最新一次指针位置：rAF 回调里用最新坐标，避免捕获首个事件导致 hover 停在旧位置
      this._pendingPointer = event
      if (this._pickRAF != null) return
      this._pickRAF = requestAnimationFrame(() => {
        this._pickRAF = null
        const ev = this._pendingPointer
        this._pendingPointer = null
        if (!ev) return
        const modeId = this.pick(ev)
        if (modeId !== this._lastPickMode) {
          this._lastPickMode = modeId
          canvas.style.cursor = modeId ? 'pointer' : 'grab'
          this.setHover(modeId)
        }
      })
    }

    this._onPointerMove = (event) => {
      this._schedPick(event)
    }

    canvas.addEventListener('pointerdown', this._onPointerDown)
    canvas.addEventListener('pointerup', this._onPointerUp)
    canvas.addEventListener('pointermove', this._onPointerMove)
  }

  triggerPick(modeId) {
    const rec = this.courts.get(modeId)
    if (!rec) return
    // 发射粒子
    const burst = this.bursts.find((b) => b.userData.life <= 0) || this.bursts[0]
    triggerBurst(burst, rec.group.position, hexOf(rec.entry.color))
    // 开始过渡
    this.pendingPick = modeId
    this.pickProgress = 0
    this.pickEmissive = hexOf(rec.entry.color)
    // 停止环绕，让动画过渡更干净
    this.stage.stopOrbit()
  }

  unbindPointer() {
    const canvas = this.stage.canvas
    canvas.removeEventListener('pointerdown', this._onPointerDown)
    canvas.removeEventListener('pointerup', this._onPointerUp)
    canvas.removeEventListener('pointermove', this._onPointerMove)
    canvas.style.cursor = ''
    if (this._pickRAF != null) {
      cancelAnimationFrame(this._pickRAF)
      this._pickRAF = null
    }
  }

  dispose() {
    this.unbindPointer()
    this.stage.stopOrbit()
    this.stage.setSciBackground(false)
    this.stage.setShadows(true)
    super.dispose()
  }
}
