import * as THREE from 'three'
import { TennisMode } from '../mode.js'
import { HUB_ENTRIES } from '../catalog.js'
import { buildPlayer } from '../player.js'
import { buildRacket } from '../racket.js'
import { buildBall } from '../ball.js'

// ====== 全息击球台：单一核心场景 + 16 个语义化 3D 锚点 ======

// 环绕相机参数（正面斜 3/4 视角，一眼看清球员、球拍、轨迹与球网）
const HUB_ORBIT = {
  center: { x: 0, y: 1.5, z: -2.2 },
  radiusX: 14.5,
  radiusZ: 13.5,
  height: 5.8,
  speed: 0.045,
  angle: 0.52
}

// 16 个模块在“全息击球台”中的语义化 3D 锚点（pos: 圆点位置，target: 引出线指向的部位）
const ANCHOR_MAP = {
  // 球员挥拍与技术（球员面向 +Z，右手持拍在 -X 侧）
  forehand:     { pos: [-2.8, 2.25, -4.4], target: [-1.0, 1.32, -4.9] },
  backhand:     { pos: [2.6, 2.15, -4.6],  target: [0.9, 1.3, -5.2] },
  lab:          { pos: [0.0, 3.65, -5.3],  target: [0.0, 2.2, -5.3] },
  // 身体 / 步法 / 站位
  footwork:     { pos: [-2.2, 0.55, -6.9], target: [-0.4, 0.08, -6.0] },
  stance:       { pos: [2.2, 0.55, -6.9],  target: [0.4, 0.08, -6.0] },
  // 握拍与装备
  grip:         { pos: [-3.2, 1.1, -5.7],  target: [-0.95, 1.1, -5.2] },
  gear:         { pos: [-4.2, 2.0, -6.4],  target: [-1.5, 1.2, -5.4] },
  // 空中发球与旋转轨迹
  serve:        { pos: [-1.8, 4.6, -3.2],  target: [-0.2, 3.1, -4.6] },
  sliceserve:   { pos: [-4.2, 3.4, -2.1],  target: [-1.6, 2.6, -2.4] },
  topspinserve: { pos: [1.8, 4.8, -2.2],   target: [0.4, 3.2, -2.2] },
  spin:         { pos: [1.9, 3.1, 0.2],    target: [0.3, 2.1, 0.2] },
  model:        { pos: [-2.6, 2.55, 1.4],  target: [-0.4, 1.75, 1.4] },
  balllab:      { pos: [3.3, 1.55, 2.1],   target: [0.7, 1.0, 2.1] },
  // 球场 / 历史 / 录像
  court:        { pos: [-5.6, 0.9, 0.0],   target: [-4.1, 0.92, 0.0] },
  history:      { pos: [5.4, 1.35, -1.2],  target: [4.3, 0.2, -1.2] },
  matches:      { pos: [0.0, 3.9, 6.2],    target: [0.0, 2.3, 6.4] }
}

function hexOf(value) {
  return Number.parseInt(String(value || '#7dd3fc').replace('#', ''), 16)
}

// 击球循环中飞行网球的轨迹（抛物线：来球 → 右手持拍击球(-X侧) → 过网 → 落点弹起）
function sampleBallArc(u) {
  // u ∈ [0, 1]，0.42 为击球瞬间
  if (u < 0.42) {
    const k = u / 0.42
    const x = THREE.MathUtils.lerp(1.3, -0.95, k)
    const z = THREE.MathUtils.lerp(4.2, -4.9, k)
    const y = 1.15 + Math.sin(k * Math.PI) * 1.15
    return new THREE.Vector3(x, y, z)
  }
  const k = (u - 0.42) / 0.58
  if (k < 0.72) {
    const t = k / 0.72
    const x = THREE.MathUtils.lerp(-0.95, 0.8, t)
    const z = THREE.MathUtils.lerp(-4.9, 4.4, t)
    // 过网弧线
    const y = 1.32 * (1 - t) + 0.08 * t + Math.sin(t * Math.PI) * 1.65
    return new THREE.Vector3(x, Math.max(0.08, y), z)
  }
  const t = (k - 0.72) / 0.28
  const x = THREE.MathUtils.lerp(0.8, 1.45, t)
  const z = THREE.MathUtils.lerp(4.4, 7.2, t)
  const y = 0.08 + Math.sin(t * Math.PI) * 0.72
  return new THREE.Vector3(x, y, z)
}

// 首尾闭合的平滑挥拍关键帧（确保 u = 0 与 u = 1 无跳变）
const SWING_KEYS = [
  { t: 0.00, torsoY: -0.05, rShY: -0.25, rShZ: -0.30, lShY: -0.20, elbowY: 0.24, wristY: 0.05, lElbowY: 0.22, legL: 0.06, legR: 0.06 },
  { t: 0.24, torsoY: -0.58, rShY: -0.92, rShZ: -0.46, lShY: -0.48, elbowY: 0.34, wristY: -0.24, lElbowY: 0.42, legL: 0.14, legR: 0.22 },
  { t: 0.42, torsoY:  0.14, rShY:  0.08, rShZ: -0.08, lShY: -0.10, elbowY: 0.18, wristY: 0.03, lElbowY: 0.32, legL: 0.20, legR: 0.10 },
  { t: 0.68, torsoY:  0.52, rShY:  0.72, rShZ:  0.28, lShY:  0.22, elbowY: 0.42, wristY: 0.22, lElbowY: 0.56, legL: 0.14, legR: 0.04 },
  { t: 1.00, torsoY: -0.05, rShY: -0.25, rShZ: -0.30, lShY: -0.20, elbowY: 0.24, wristY: 0.05, lElbowY: 0.22, legL: 0.06, legR: 0.06 }
]

function sampleSwing(u) {
  let a = SWING_KEYS[0]
  let b = SWING_KEYS[SWING_KEYS.length - 1]
  for (let i = 0; i < SWING_KEYS.length - 1; i += 1) {
    if (u >= SWING_KEYS[i].t && u <= SWING_KEYS[i + 1].t) {
      a = SWING_KEYS[i]
      b = SWING_KEYS[i + 1]
      break
    }
  }
  const span = b.t - a.t || 1
  const raw = (u - a.t) / span
  // smoothstep 缓入缓出，消除拐点顿挫
  const k = raw * raw * (3 - 2 * raw)
  return {
    torsoY: THREE.MathUtils.lerp(a.torsoY, b.torsoY, k),
    rShY: THREE.MathUtils.lerp(a.rShY, b.rShY, k),
    rShZ: THREE.MathUtils.lerp(a.rShZ, b.rShZ, k),
    lShY: THREE.MathUtils.lerp(a.lShY, b.lShY, k),
    elbowY: THREE.MathUtils.lerp(a.elbowY, b.elbowY, k),
    wristY: THREE.MathUtils.lerp(a.wristY, b.wristY, k),
    lElbowY: THREE.MathUtils.lerp(a.lElbowY, b.lElbowY, k),
    legL: THREE.MathUtils.lerp(a.legL, b.legL, k),
    legR: THREE.MathUtils.lerp(a.legR, b.legR, k)
  }
}

// ====== 科技感全息标签 Sprite ======
function makeHotspotLabel(entry, accentCss) {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 92
  const ctx = canvas.getContext('2d')

  // 背景底板
  ctx.fillStyle = 'rgba(4, 14, 22, 0.86)'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // 顶部与底部扫描装饰线
  ctx.fillStyle = accentCss
  ctx.fillRect(0, 0, 8, canvas.height)
  ctx.fillStyle = 'rgba(125, 211, 252, 0.14)'
  ctx.fillRect(0, 0, canvas.width, 2)
  ctx.fillRect(0, canvas.height - 2, canvas.width, 2)

  // 编号角标
  ctx.font = 'bold 16px ui-monospace, Menlo, monospace'
  ctx.fillStyle = accentCss
  ctx.textBaseline = 'middle'
  ctx.fillText(String(entry.court).padStart(2, '0'), 20, 26)

  // 英文副标题
  ctx.font = '13px ui-monospace, Menlo, monospace'
  ctx.fillStyle = 'rgba(200, 240, 255, 0.7)'
  ctx.fillText(entry.en || '', 50, 26)

  // 中文主标题
  ctx.font = 'bold 30px "Microsoft YaHei", sans-serif'
  ctx.fillStyle = '#f2fbff'
  ctx.fillText(entry.short || entry.name, 20, 62)

  // 右侧指示箭头
  ctx.textAlign = 'right'
  ctx.font = 'bold 20px ui-monospace, Menlo, monospace'
  ctx.fillStyle = accentCss
  ctx.fillText('→', canvas.width - 18, 62)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.78
  })
  const sprite = new THREE.Sprite(mat)
  sprite.scale.set(2.35, 0.68, 1)
  return sprite
}

// ====== 简单粒子爆发（点击锚点反馈） ======
function createBurst(count = 42) {
  const positions = new Float32Array(count * 3)
  const velocities = new Float32Array(count * 3)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const mat = new THREE.PointsMaterial({
    color: 0x7dd3fc,
    size: 0.16,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const points = new THREE.Points(geo, mat)
  points.userData = { life: 0, maxLife: 0.65, velocities }
  return points
}

function triggerBurst(burst, origin, colorHex) {
  const pos = burst.geometry.attributes.position.array
  const vel = burst.userData.velocities
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = origin.x
    pos[i + 1] = origin.y
    pos[i + 2] = origin.z
    const theta = Math.random() * Math.PI * 2
    const phi = Math.random() * Math.PI
    const speed = 1.6 + Math.random() * 4.2
    vel[i] = Math.sin(phi) * Math.cos(theta) * speed
    vel[i + 1] = Math.abs(Math.cos(phi)) * speed * 0.8 + 0.4
    vel[i + 2] = Math.sin(phi) * Math.sin(theta) * speed
  }
  burst.geometry.attributes.position.needsUpdate = true
  burst.material.color.setHex(colorHex)
  burst.material.opacity = 1
  burst.userData.life = burst.userData.maxLife
}

function updateBurst(burst, dt) {
  if (burst.userData.life <= 0) return
  burst.userData.life = Math.max(0, burst.userData.life - dt)
  const pos = burst.geometry.attributes.position.array
  const vel = burst.userData.velocities
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] += vel[i] * dt
    pos[i + 1] += vel[i + 1] * dt
    pos[i + 2] += vel[i + 2] * dt
    vel[i + 1] -= 3.2 * dt
  }
  burst.geometry.attributes.position.needsUpdate = true
  burst.material.opacity = burst.userData.life / burst.userData.maxLife
}

export class HubMode extends TennisMode {
  constructor(stage) {
    super(stage)
    this.id = 'hub'
    this.time = 0
    this.cycleU = 0
    this.hovered = ''
    this.pendingPick = ''
    this.pickProgress = 0
    this.hotspots = new Map()
    this.hitboxes = []
    this.bursts = []
    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this.onPick = null
    this._pickRAF = null
    this._pendingPointer = null
    this._lastPickMode = ''
    this.build()
  }

  cameraPresets() {
    const x = HUB_ORBIT.center.x + Math.cos(HUB_ORBIT.angle) * HUB_ORBIT.radiusX
    const z = HUB_ORBIT.center.z + Math.sin(HUB_ORBIT.angle) * HUB_ORBIT.radiusZ
    return {
      overview: {
        pos: new THREE.Vector3(x, HUB_ORBIT.height, z),
        target: new THREE.Vector3(HUB_ORBIT.center.x, HUB_ORBIT.center.y, HUB_ORBIT.center.z)
      }
    }
  }

  onEnter() {
    this.stage.setSciBackground(true)
    this.stage.setShadows(false)
    this.stage.setOrbit(HUB_ORBIT)
    this.bindPointer()
  }

  build() {
    // —— 1. 深空科技地面与全息网格 ——
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(36, 64),
      new THREE.MeshBasicMaterial({ color: 0x03090e })
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.02
    this.group.add(floor)

    const grid = new THREE.GridHelper(44, 44, 0x0e4f5c, 0x082730)
    grid.position.y = -0.005
    if (Array.isArray(grid.material)) {
      grid.material.forEach((m) => { m.transparent = true; m.opacity = 0.35 })
    } else {
      grid.material.transparent = true
      grid.material.opacity = 0.35
    }
    this.group.add(grid)

    // —— 2. 单座全息主球场（缩小比例至 0.62，聚焦在画面中央） ——
    const cw = 8.23 * 0.92
    const cl = 14.8
    const courtBase = new THREE.Mesh(
      new THREE.PlaneGeometry(cw, cl),
      new THREE.MeshBasicMaterial({
        color: 0x072b36,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide
      })
    )
    courtBase.rotation.x = -Math.PI / 2
    courtBase.position.y = 0.004
    this.group.add(courtBase)

    // 发光白线框
    const lineMat = new THREE.LineBasicMaterial({ color: 0x45f0ff, transparent: true, opacity: 0.78 })
    const linePts = [
      // 外框
      -cw / 2, 0.015, -cl / 2,  cw / 2, 0.015, -cl / 2,
      cw / 2, 0.015, -cl / 2,   cw / 2, 0.015, cl / 2,
      cw / 2, 0.015, cl / 2,    -cw / 2, 0.015, cl / 2,
      -cw / 2, 0.015, cl / 2,   -cw / 2, 0.015, -cl / 2,
      // 中线（球网）
      -cw / 2 - 0.5, 0.015, 0,  cw / 2 + 0.5, 0.015, 0,
      // 发球线
      -cw / 2, 0.015, -cl * 0.27,  cw / 2, 0.015, -cl * 0.27,
      -cw / 2, 0.015, cl * 0.27,   cw / 2, 0.015, cl * 0.27,
      // 中央发球线
      0, 0.015, -cl * 0.27,        0, 0.015, cl * 0.27
    ]
    const lineGeo = new THREE.BufferGeometry()
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3))
    this.group.add(new THREE.LineSegments(lineGeo, lineMat))

    // 半透明发光球网
    const netMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(cw + 1.0, 0.92, 16, 4),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.28
      })
    )
    netMesh.position.set(0, 0.46, 0)
    this.group.add(netMesh)

    const netTape = new THREE.Mesh(
      new THREE.BoxGeometry(cw + 1.0, 0.05, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xe0f8ff, transparent: true, opacity: 0.85 })
    )
    netTape.position.set(0, 0.92, 0)
    this.group.add(netTape)

    // 底部双层旋转能量环
    this.stageRings = []
    for (let i = 0; i < 2; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(5.6 + i * 2.2, 5.72 + i * 2.2, 64),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0x38f2ff : 0xd9ff00,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: i === 0 ? 0.35 : 0.16,
          depthWrite: false
        })
      )
      ring.rotation.x = -Math.PI / 2
      ring.position.y = 0.02 + i * 0.01
      this.group.add(ring)
      this.stageRings.push(ring)
    }

    // —— 3. 中央主角：球员 + 高精度球拍 + 网球 + 轨迹线 ——
    this.player = buildPlayer({ shirt: 0x0ea5e9, shorts: 0x0f172a })
    this.player.group.position.set(0, 0, -5.6)
    this.player.group.rotation.y = Math.PI // 面向球网 (+Z)
    this.group.add(this.player.group)

    this.racket = buildRacket({
      frameColor: 0x38bdf8,
      accent: 0xd9ff00,
      detail: 'high'
    })
    this.racket.group.position.set(0.02, 0, 0)
    this.racket.group.rotation.y = -Math.PI / 2
    this.player.rightWrist.add(this.racket.group)

    // 飞行网球
    this.ball = buildBall({ radius: 0.13, color: 0xd9ff00, seam: 0xffffff })
    this.group.add(this.ball.group)

    // 发光完整轨迹线
    const arcPts = []
    for (let i = 0; i <= 80; i += 1) {
      arcPts.push(sampleBallArc(i / 80))
    }
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts)
    const arcLine = new THREE.Line(
      arcGeo,
      new THREE.LineBasicMaterial({ color: 0xd9ff00, transparent: true, opacity: 0.55 })
    )
    this.group.add(arcLine)

    // 击球点全息准星环（在 u = 0.42 时闪烁扩散）
    this.contactRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.36, 32),
      new THREE.MeshBasicMaterial({
        color: 0xd9ff00,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        depthWrite: false
      })
    )
    this.contactRing.position.set(-0.95, 1.32, -4.9)
    this.group.add(this.contactRing)

    // —— 4. 场边装饰性巨幕（对应比赛视频锚点） ——
    const screenFrame = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 2.8, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x0b1f2c })
    )
    screenFrame.position.set(0, 2.35, 6.8)
    this.group.add(screenFrame)
    const screenGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 2.4),
      new THREE.MeshBasicMaterial({ color: 0xff6b9a, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    )
    screenGlow.position.set(0, 2.35, 6.72)
    this.group.add(screenGlow)

    // —— 5. 创建 16 个语义化 3D 锚点 ——
    const dotGeo = new THREE.SphereGeometry(0.16, 16, 12)
    const ringGeo = new THREE.RingGeometry(0.24, 0.30, 24)
    const hitGeo = new THREE.SphereGeometry(0.72, 10, 8)
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })

    HUB_ENTRIES.forEach((entry) => {
      const cfg = ANCHOR_MAP[entry.mode] || ANCHOR_MAP[entry.id] || { pos: [0, 2.5, 0], target: [0, 1, 0] }
      const colorHex = hexOf(entry.color)
      const node = new THREE.Group()
      node.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2])
      this.group.add(node)

      // 发光核心圆点
      const dotMat = new THREE.MeshBasicMaterial({ color: colorHex })
      const dot = new THREE.Mesh(dotGeo, dotMat)
      node.add(dot)

      // 脉冲准星环
      const ringMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
        depthWrite: false
      })
      const ring = new THREE.Mesh(ringGeo, ringMat)
      node.add(ring)

      // 细引出线：从锚点指向对应部位
      const tetherGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(
          cfg.target[0] - cfg.pos[0],
          cfg.target[1] - cfg.pos[1],
          cfg.target[2] - cfg.pos[2]
        )
      ])
      const tetherMat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.32
      })
      const tether = new THREE.Line(tetherGeo, tetherMat)
      node.add(tether)

      // 科技感标签卡片（放在圆点上方）
      const label = makeHotspotLabel(entry, entry.color || '#7dd3fc')
      label.position.set(0, 0.72, 0)
      node.add(label)

      // 不可见点击热区
      const hitbox = new THREE.Mesh(hitGeo, hitMat)
      hitbox.userData.modeId = entry.mode
      node.add(hitbox)
      this.hitboxes.push(hitbox)

      this.hotspots.set(entry.mode, {
        entry,
        node,
        dot,
        ring,
        ringMat,
        tetherMat,
        label,
        hoverLerp: 0,
        phase: Math.random() * Math.PI * 2,
        worldPos: new THREE.Vector3(cfg.pos[0], cfg.pos[1], cfg.pos[2])
      })
    })

    // —— 6. 粒子爆发池 ——
    for (let i = 0; i < 3; i += 1) {
      const b = createBurst(42)
      this.group.add(b)
      this.bursts.push(b)
    }
  }

  update(dt) {
    this.time += dt
    // 悬停某一点时平滑进入子弹时间慢放（0.2×），否则 1× 慢节奏循环
    const speed = this.hovered ? 0.045 : 0.17
    this.cycleU = (this.cycleU + dt * speed) % 1
    const u = this.cycleU

    // —— 更新球员挥拍姿态（闭合关键帧插值，无跳变 + 下半身重心与左肘配合） ——
    const pose = sampleSwing(u)
    this.player.torsoPivot.rotation.y = pose.torsoY
    this.player.rightShoulder.rotation.y = pose.rShY
    this.player.rightShoulder.rotation.z = pose.rShZ
    this.player.leftShoulder.rotation.y = pose.lShY
    this.player.elbow.rotation.y = pose.elbowY
    this.player.rightWrist.rotation.y = pose.wristY
    if (this.player.leftElbow) {
      this.player.leftElbow.rotation.y = pose.lElbowY
    }
    if (this.player.legs?.length >= 2) {
      this.player.legs[0].rotation.x = pose.legL
      this.player.legs[1].rotation.x = pose.legR
    }

    // —— 更新飞行网球与自转 ——
    const ballPos = sampleBallArc(u)
    this.ball.group.position.copy(ballPos)
    this.ball.group.rotation.x += dt * 10
    this.ball.group.rotation.z += dt * 4

    // —— 击球点全息准星闪烁 ——
    const hitDist = Math.abs(u - 0.42)
    const hitFlash = Math.max(0, 1 - hitDist / 0.08)
    this.contactRing.lookAt(this.stage.camera.position)
    this.contactRing.scale.setScalar(0.9 + hitFlash * 1.45)
    this.contactRing.material.opacity = 0.25 + hitFlash * 0.72

    // —— 底部能量环缓慢旋转 ——
    if (this.stageRings?.length) {
      this.stageRings[0].rotation.z += dt * 0.08
      this.stageRings[1].rotation.z -= dt * 0.05
    }

    // —— 更新 16 个锚点的脉冲、朝向与 hover 平滑过渡 ——
    this.hotspots.forEach((rec, modeId) => {
      const target = modeId === this.hovered ? 1 : 0
      rec.hoverLerp += (target - rec.hoverLerp) * Math.min(1, dt * 10)
      const h = rec.hoverLerp
      const pulse = 1 + Math.sin(this.time * 3.2 + rec.phase) * 0.14

      rec.ring.lookAt(this.stage.camera.position)
      rec.ring.scale.setScalar((1 + h * 0.65) * pulse)
      rec.ringMat.opacity = 0.42 + h * 0.52
      rec.dot.scale.setScalar(1 + h * 0.45)
      rec.tetherMat.opacity = 0.24 + h * 0.66
      rec.label.material.opacity = 0.68 + h * 0.32
      rec.label.scale.set(2.35 * (1 + h * 0.22), 0.68 * (1 + h * 0.22), 1)
    })

    // —— pendingPick 转场动画 ——
    if (this.pendingPick) {
      this.pickProgress += dt * 2.4
      if (this.pickProgress >= 1) {
        const pickedMode = this.pendingPick
        this.pendingPick = ''
        this.pickProgress = 0
        this.onPick?.(pickedMode)
        return
      }
    }

    // —— 粒子爆发 ——
    this.bursts.forEach((b) => updateBurst(b, dt))
  }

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
    this.hovered = modeId
  }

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
      if (this.pendingPick) return
      if (dx * dx + dy * dy > 36 || elapsed > 500) return
      const modeId = this.pick(event)
      if (!modeId) return
      this.triggerPick(modeId)
    }

    this._schedPick = (event) => {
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
    const rec = this.hotspots.get(modeId)
    if (!rec) return
    const burst = this.bursts.find((b) => b.userData.life <= 0) || this.bursts[0]
    triggerBurst(burst, rec.worldPos, hexOf(rec.entry.color))
    this.pendingPick = modeId
    this.pickProgress = 0
    this.stage.stopOrbit()
    // 相机平滑推向被点击的锚点，营造“钻入模块”的转场感
    const dir = this.stage.camera.position.clone().sub(rec.worldPos).normalize()
    this.stage.camGoal.copy(rec.worldPos).addScaledVector(dir, 3.2)
    this.stage.targetGoal.copy(rec.worldPos)
    this.stage.camBlend = 1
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
    this.player?.dispose?.()
    this.racket?.dispose?.()
    this.ball?.dispose?.()
    super.dispose()
  }
}
