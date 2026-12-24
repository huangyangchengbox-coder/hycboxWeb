import * as THREE from 'three'
import { TennisMode } from '../mode.js'
import { HUB_ENTRIES } from '../catalog.js'
import { buildPlayer } from '../player.js'
import { buildRacket } from '../racket.js'
import { buildBall } from '../ball.js'
import { buildHubIcon } from '../hubicons.js'
import { BALL } from '../physics.js'

// ====== 多人全息训练场：放大球场 + 6 位不同动作的分身 + 10 个落地具象点位 ======
const TOSS_GAP = BALL.visualRadius + 0.01

const HUB_ORBIT = {
  center: { x: 0, y: 1.25, z: -1.2 },
  radiusX: 14.2,
  radiusZ: 13.2,
  height: 5.8,
  speed: 0.045,
  angle: 0.52
}

// 放大后的球场（双打宽 + 加长，给多位球员与地面点位留出空间）
const COURT_W = 10.97
const COURT_L = 21.0

// 场上 6 位分身：各自演示不同操作，人物本身即对应模块的点击入口
const CAST_MAP = {
  forehand: { pos: [0.3, 0, -8.4],  yaw: Math.PI * 0.88, shirt: 0xff8a4c, shorts: 0x1e293b, pose: 'forehand' },
  backhand: { pos: [4.0, 0, -7.2],  yaw: Math.PI * 1.12, shirt: 0x7dd3fc, shorts: 0x0f172a, pose: 'backhand' },
  serve:    { pos: [-3.6, 0, -9.2], yaw: Math.PI * 0.95, shirt: 0xf2fbf2, shorts: 0x334155, pose: 'serve' },
  footwork: { pos: [-2.8, 0, 0.8],  yaw: Math.PI,        shirt: 0x38bdf8, shorts: 0x0f172a, pose: 'footwork' },
  stance:   { pos: [3.6, 0, -4.0],  yaw: Math.PI,        shirt: 0x5ec8ff, shorts: 0x0f172a, pose: 'stance' },
  lab:      { pos: [-0.8, 0, -1.8], yaw: Math.PI,        shirt: 0xd9ff00, shorts: 0x1e293b, pose: 'volley' }
}

// 其余 10 个入口：与脚印同一套地面光环 + 具象造型（pos 为落地点，铺满整个放大球场）
const ANCHOR_MAP = {
  sliceserve:   [-4.4, 0.03, -8.4],
  topspinserve: [-2.2, 0.03, -8.0],
  grip:         [4.7, 0.03, -6.4],
  gear:         [-4.9, 0.03, -5.6],
  spin:         [1.4, 0.03, -1.0],
  model:        [-4.6, 0.03, -0.8],
  balllab:      [-4.4, 0.03, 4.4],
  court:        [2.8, 0.03, 2.4],
  history:      [1.8, 0.03, 5.4],
  matches:      [3.8, 0.03, 4.2]
}

// 脚印串 / 站位脚印落点（跟随对应分身铺开）
const FOOTPRINT_POS = [-2.0, 0.03, 2.0]
const STANCE_POS = [3.6, 0.03, -4.0]
const GROUND_ICONS = new Set(['footwork', 'stance'])

function hexOf(value) {
  return Number.parseInt(String(value || '#7dd3fc').replace('#', ''), 16)
}

// 击球点：与中央主示范球员 u=0.42 挥拍时拍头甜区世界坐标对齐
const HUB_CONTACT = { x: -1.06, y: 1.27, z: -5.38 }

// 击球循环中飞行网球的轨迹（来球 → 中央主示范击球 → 过网 → 落点弹起）
function sampleBallArc(u) {
  if (u < 0.42) {
    const k = u / 0.42
    const x = THREE.MathUtils.lerp(1.3, HUB_CONTACT.x, k)
    const z = THREE.MathUtils.lerp(5.6, HUB_CONTACT.z, k)
    const y = THREE.MathUtils.lerp(1.15, HUB_CONTACT.y, k) + Math.sin(k * Math.PI) * 1.35
    return new THREE.Vector3(x, y, z)
  }
  const k = (u - 0.42) / 0.58
  if (k < 0.72) {
    const t = k / 0.72
    const x = THREE.MathUtils.lerp(HUB_CONTACT.x, 0.9, t)
    const z = THREE.MathUtils.lerp(HUB_CONTACT.z, 5.6, t)
    const y = HUB_CONTACT.y * (1 - t) + 0.08 * t + Math.sin(t * Math.PI) * 1.85
    return new THREE.Vector3(x, Math.max(0.08, y), z)
  }
  const t = (k - 0.72) / 0.28
  const x = THREE.MathUtils.lerp(0.9, 1.55, t)
  const z = THREE.MathUtils.lerp(5.6, 8.8, t)
  const y = 0.08 + Math.sin(t * Math.PI) * 0.78
  return new THREE.Vector3(x, y, z)
}

// 首尾闭合的解剖学挥拍关键帧（中央主示范球员：准备 → 引拍 → 触球 → 随挥 → 还原）
const SWING_KEYS = [
  { t: 0.00, torsoX: 0.06, torsoY: -0.12, shX: 0.25, shZ: 0.30, elbowX: 1.00, wristX: 0.25, wristZ: 0.10, leftX: 0.45, leftZ: -0.15, leftElbowX: 0.85, legL: 0.08, legR: -0.06, kneeL: -0.22, kneeR: -0.22 },
  { t: 0.24, torsoX: 0.12, torsoY: -0.65, shX: -0.40, shZ: 0.75, elbowX: 0.75, wristX: -0.20, wristZ: 0.20, leftX: 0.90, leftZ: 0.20, leftElbowX: 0.60, legL: 0.16, legR: -0.14, kneeL: -0.35, kneeR: -0.30 },
  { t: 0.42, torsoX: 0.14, torsoY: 0.22, shX: 0.40, shZ: 0.95, elbowX: 0.25, wristX: 0.40, wristZ: 0.55, leftX: -0.15, leftZ: -0.45, leftElbowX: 0.50, legL: 0.30, legR: -0.22, kneeL: -0.24, kneeR: -0.16 },
  { t: 0.68, torsoX: 0.10, torsoY: 0.78, shX: 1.45, shZ: 0.15, elbowX: 0.75, wristX: 0.40, wristZ: -0.20, leftX: -0.30, leftZ: -0.55, leftElbowX: 0.60, legL: 0.28, legR: -0.20, kneeL: -0.20, kneeR: -0.20 },
  { t: 1.00, torsoX: 0.06, torsoY: -0.12, shX: 0.25, shZ: 0.30, elbowX: 1.00, wristX: 0.25, wristZ: 0.10, leftX: 0.45, leftZ: -0.15, leftElbowX: 0.85, legL: 0.08, legR: -0.06, kneeL: -0.22, kneeR: -0.22 }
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
  const k = raw * raw * (3 - 2 * raw)
  const out = {}
  for (const key of Object.keys(a)) {
    if (key === 't') continue
    out[key] = THREE.MathUtils.lerp(a[key], b[key], k)
  }
  return out
}

/** 把一套解剖学姿态参数写到 player 关节上。 */
function applyCastPose(p, q) {
  p.torsoPivot.rotation.set(q.torsoX || 0, q.torsoY || 0, q.torsoZ || 0)
  p.rightShoulder.rotation.set(q.shX || 0, q.shY || 0, q.shZ || 0)
  p.leftShoulder.rotation.set(q.leftX || 0, q.leftY || 0, q.leftZ || 0)
  p.elbow.rotation.set(q.elbowX || 0, q.elbowY || 0, 0)
  p.leftElbow.rotation.set(q.leftElbowX || 0, 0, 0)
  p.rightWrist.rotation.set(q.wristX || 0, q.wristY || 0, q.wristZ || 0)
  if (p.legs?.length >= 2) {
    p.legs[0].rotation.set(q.legL || 0, 0, q.legLZ || 0)
    p.legs[1].rotation.set(q.legR || 0, 0, q.legRZ || 0)
  }
  p.knees?.[0].rotation.set(q.kneeL || 0, 0, 0)
  p.knees?.[1].rotation.set(q.kneeR || 0, 0, 0)
}

/** 发球分身的动作参数（0~0.34 抛球+奖杯蓄力，0.34~0.56 蹬地挥拍，0.56~1 随挥还原） */
function servePose(u) {
  const toss = u < 0.34 ? u / 0.34 : u < 0.56 ? (0.56 - u) / 0.22 : 0
  const drive = u < 0.34 ? 0 : u < 0.56 ? (u - 0.34) / 0.22 : 1 - Math.min(1, (u - 0.56) / 0.44)
  const trophy = Math.max(0, 1 - Math.abs(u - 0.30) / 0.24)
  return {
    torsoX: -0.26 * trophy + 0.24 * drive + 0.06,
    torsoY: -0.45 * trophy + 0.35 * drive,
    shX: THREE.MathUtils.lerp(0.3, -0.35, trophy) * (1 - drive) + 2.55 * drive,
    shZ: 0.55 + 1.2 * trophy - 0.35 * drive,
    elbowX: 1.0 + 0.55 * trophy - 0.95 * drive,
    wristX: -0.2 * trophy + 0.2 * drive,
    leftX: 0.5 + 2.0 * Math.max(toss, trophy * 0.6) - 1.6 * drive,
    leftZ: -0.15, leftElbowX: 0.7 - 0.55 * Math.max(toss, trophy),
    legL: 0.14, legR: -0.12, kneeL: -0.22 - 0.22 * trophy + 0.1 * drive, kneeR: -0.20 - 0.2 * trophy
  }
}

/** 缓存抛球出手点（非持拍手）与击球点（拍面甜区前侧一个球半径），均在分身节点局部坐标系。 */
function serveTossAnchors(rec, u) {
  const p = rec.player
  const node = rec.node
  node.updateMatrixWorld(true)
  const sample = (uu) => {
    applyCastPose(p, servePose(uu))
    p.group.updateMatrixWorld(true)
    if (uu === 0.34) {
      return node.worldToLocal(p.leftElbow.localToWorld(new THREE.Vector3(0, -0.28, 0)))
    }
    const sweet = new THREE.Vector3()
    rec.racket.sweetSpot.getWorldPosition(sweet)
    // 球心贴在拍面出球侧（与拍面法线反向），避免球穿进拍线
    const normal = new THREE.Vector3(0, 0, 1)
      .applyQuaternion(rec.racket.hoopGroup.getWorldQuaternion(new THREE.Quaternion()))
      .normalize()
    return node.worldToLocal(sweet.addScaledVector(normal, -TOSS_GAP))
  }
  const anchors = { release: sample(0.34), strike: sample(0.56), scale: p.group.scale.x }
  applyCastPose(p, servePose(u))
  p.group.updateMatrixWorld(true)
  return anchors
}

/** 根据分身角色驱动不同动作（正手 / 反手 / 发球 / 垫步 / 站位 / 截击） */
function animateCast(rec, time, u) {
  const p = rec.player
  const s = Math.sin(u * Math.PI * 2 + rec.phase)
  const c = Math.cos(u * Math.PI * 2 + rec.phase)
  const k = 0.5 + 0.5 * s // 0 = 引拍端，1 = 击球/随挥端

  switch (rec.pose) {
    case 'forehand':
      applyCastPose(p, sampleSwing((u + rec.phase / (Math.PI * 2)) % 1))
      break
    case 'backhand':
      applyCastPose(p, {
        torsoX: 0.12, torsoY: THREE.MathUtils.lerp(-0.72, 0.58, k),
        shX: THREE.MathUtils.lerp(0.15, 0.78, k), shZ: THREE.MathUtils.lerp(-0.28, 0.12, k),
        elbowX: THREE.MathUtils.lerp(1.15, 0.58, k), wristX: THREE.MathUtils.lerp(-0.1, 1.1, k),
        leftX: THREE.MathUtils.lerp(0.35, 0.92, k), leftZ: -0.18,
        leftElbowX: THREE.MathUtils.lerp(1.1, 0.62, k),
        legL: 0.12 + k * 0.14, legR: -0.14 - k * 0.08, legLZ: -0.1, legRZ: 0.1,
        kneeL: -0.34 + k * 0.1, kneeR: -0.30
      })
      break
    case 'serve': {
      applyCastPose(p, servePose(u))
      if (rec.tossBall) {
        // 悬停时人物会微缩放(1.05×)，锚点需同步重算，否则 u=0.34 出手处会跳变
        if (!rec._tossAnchors || rec._tossAnchors.scale !== p.group.scale.x) {
          rec._tossAnchors = serveTossAnchors(rec, u)
        }
        const A = rec._tossAnchors.release
        const B = rec._tossAnchors.strike
        const ball = rec.tossBall.group
        if (u <= 0.34) {
          // 托举 → 抛球出手：球跟着非持拍手一起上升，略高于掌心
          p.group.updateMatrixWorld(true)
          const hand = rec.node.worldToLocal(p.leftElbow.localToWorld(new THREE.Vector3(0, -0.28, 0)))
          ball.visible = true
          ball.position.set(hand.x, hand.y + 0.06 + (u / 0.34) * 0.10, hand.z)
        } else if (u <= 0.56) {
          // 离手后抛物线上升，在触球帧正好贴到拍面出球侧
          const k = (u - 0.34) / 0.22
          ball.visible = true
          ball.position.set(
            THREE.MathUtils.lerp(A.x, B.x, k),
            THREE.MathUtils.lerp(A.y + 0.16, B.y, k) + Math.sin(k * Math.PI) * 0.45,
            THREE.MathUtils.lerp(A.z, B.z, k)
          )
        } else {
          // 击出后短暂向前飞出并收起；落地高度即收起，避免球穿入地面
          const k = (u - 0.56) / 0.22
          const y = B.y + 0.6 * k - 2.9 * k * k
          ball.visible = k < 1 && y >= BALL.visualRadius
          ball.position.set(B.x - 0.16 * k * 4, y, B.z + 0.99 * k * 4)
        }
      }
      break
    }
    case 'footwork': {
      const step = Math.sin(time * 4.2 + rec.phase)
      applyCastPose(p, {
        torsoX: 0.18, torsoY: step * 0.28, torsoZ: step * 0.06,
        shX: 0.3 + step * 0.12, shZ: 0.38, elbowX: 1.05, wristX: 0.25,
        leftX: 0.35 - step * 0.12, leftZ: -0.4, leftElbowX: 0.85,
        legL: 0.16 + step * 0.28, legR: -0.14 - step * 0.28,
        legLZ: -0.1, legRZ: 0.1, kneeL: -0.32 - Math.abs(step) * 0.1, kneeR: -0.30
      })
      p.group.position.x = step * 0.12
      break
    }
    case 'stance':
      applyCastPose(p, {
        torsoX: 0.12 + c * 0.02, torsoY: -0.28, torsoZ: Math.sin(time * 2.2 + rec.phase) * 0.05,
        shX: 0.55, shZ: 0.45, elbowX: 0.95, wristX: 1.0, wristZ: 0.15,
        leftX: 0.65, leftZ: -0.15, leftElbowX: 0.7,
        legL: 0.12, legR: -0.08, legLZ: -0.24, legRZ: 0.24, kneeL: -0.36, kneeR: -0.32
      })
      break
    case 'volley':
      applyCastPose(p, {
        torsoX: 0.14 + s * 0.04, torsoY: -0.18 + k * 0.28,
        shX: 0.48 + k * 0.45, shZ: 0.28, elbowX: 1.15 - k * 0.32, wristX: 0.75 + k * 0.55,
        leftX: 0.55, leftZ: -0.3, leftElbowX: 0.75,
        legL: 0.24, legR: -0.18, legLZ: -0.08, legRZ: 0.08, kneeL: -0.28, kneeR: -0.22
      })
      break
    default:
      p.torsoPivot.rotation.y = s * 0.4
  }
}

// ====== 科技感全息标签 Sprite ======
function makeHotspotLabel(entry, accentCss) {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 92
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = 'rgba(4, 14, 22, 0.86)'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = accentCss
  ctx.fillRect(0, 0, 8, canvas.height)
  ctx.fillStyle = 'rgba(125, 211, 252, 0.14)'
  ctx.fillRect(0, 0, canvas.width, 2)
  ctx.fillRect(0, canvas.height - 2, canvas.width, 2)

  ctx.font = 'bold 16px ui-monospace, Menlo, monospace'
  ctx.fillStyle = accentCss
  ctx.textBaseline = 'middle'
  ctx.fillText(String(entry.court).padStart(2, '0'), 20, 26)

  ctx.font = '13px ui-monospace, Menlo, monospace'
  ctx.fillStyle = 'rgba(200, 240, 255, 0.7)'
  ctx.fillText(entry.en || '', 50, 26)

  ctx.font = 'bold 30px "Microsoft YaHei", sans-serif'
  ctx.fillStyle = '#f2fbff'
  ctx.fillText(entry.short || entry.name, 20, 62)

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
  sprite.scale.set(1.55, 0.44, 1)
  return sprite
}

// ====== 简单粒子爆发（点击点位反馈） ======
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
    this.casts = []
    this.hitboxes = []
    this.bursts = []
    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this.onPick = null
    this.lastHitPoint = null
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
      new THREE.CircleGeometry(44, 64),
      new THREE.MeshBasicMaterial({ color: 0x03090e })
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.02
    this.group.add(floor)

    const grid = new THREE.GridHelper(54, 54, 0x0e4f5c, 0x082730)
    grid.position.y = -0.005
    if (Array.isArray(grid.material)) {
      grid.material.forEach((m) => { m.transparent = true; m.opacity = 0.35 })
    } else {
      grid.material.transparent = true
      grid.material.opacity = 0.35
    }
    this.group.add(grid)

    // —— 2. 放大的全息主球场 ——
    const cw = COURT_W
    const cl = COURT_L
    const courtBase = new THREE.Mesh(
      new THREE.PlaneGeometry(cw, cl),
      new THREE.MeshBasicMaterial({
        color: 0x072b36,
        transparent: true,
        opacity: 0.60,
        side: THREE.DoubleSide
      })
    )
    courtBase.rotation.x = -Math.PI / 2
    courtBase.position.y = 0.004
    this.group.add(courtBase)

    // 发光白线框
    const lineMat = new THREE.LineBasicMaterial({ color: 0x45f0ff, transparent: true, opacity: 0.88 })
    const linePts = [
      -cw / 2, 0.015, -cl / 2,  cw / 2, 0.015, -cl / 2,
      cw / 2, 0.015, -cl / 2,   cw / 2, 0.015, cl / 2,
      cw / 2, 0.015, cl / 2,    -cw / 2, 0.015, cl / 2,
      -cw / 2, 0.015, cl / 2,   -cw / 2, 0.015, -cl / 2,
      -cw / 2 - 0.6, 0.015, 0,  cw / 2 + 0.6, 0.015, 0,
      -cw / 2, 0.015, -cl * 0.27,  cw / 2, 0.015, -cl * 0.27,
      -cw / 2, 0.015, cl * 0.27,   cw / 2, 0.015, cl * 0.27,
      0, 0.015, -cl * 0.27,        0, 0.015, cl * 0.27
    ]
    const lineGeo = new THREE.BufferGeometry()
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3))
    this.group.add(new THREE.LineSegments(lineGeo, lineMat))

    // 半透明发光球网
    const netMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(cw + 1.2, 0.92, 20, 4),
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
      new THREE.BoxGeometry(cw + 1.2, 0.05, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xe0f8ff, transparent: true, opacity: 0.85 })
    )
    netTape.position.set(0, 0.92, 0)
    this.group.add(netTape)

    // 底部双层旋转能量环
    this.stageRings = []
    for (let i = 0; i < 2; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(7.0 + i * 2.4, 7.14 + i * 2.4, 64),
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

    // —— 3. 中央主示范球员 + 高精度球拍 + 飞行网球 + 轨迹线 ——
    this.player = buildPlayer({ shirt: 0x0ea5e9, shorts: 0x0f172a })
    this.player.group.position.set(0, 0, -6.0)
    this.player.group.rotation.y = Math.PI
    this.group.add(this.player.group)

    this.racket = buildRacket({ frameColor: 0x38bdf8, accent: 0xd9ff00, detail: 'high' })
    this.racket.group.position.set(0, 0, 0)
    this.player.racketMount.add(this.racket.group)

    this.ball = buildBall({ radius: 0.13, color: 0xd9ff00, seam: 0xffffff })
    this.group.add(this.ball.group)

    const arcPts = []
    for (let i = 0; i <= 80; i += 1) arcPts.push(sampleBallArc(i / 80))
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts)
    this.group.add(new THREE.Line(
      arcGeo,
      new THREE.LineBasicMaterial({ color: 0xd9ff00, transparent: true, opacity: 0.55 })
    ))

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
    this.contactRing.position.set(HUB_CONTACT.x, HUB_CONTACT.y, HUB_CONTACT.z)
    this.group.add(this.contactRing)

    // 场外装饰巨幕（比赛录像氛围）
    const screenFrame = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 2.8, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x0b1f2c })
    )
    screenFrame.position.set(0, 2.35, 10.4)
    this.group.add(screenFrame)
    const screenGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 2.4),
      new THREE.MeshBasicMaterial({ color: 0xff6b9a, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    )
    screenGlow.position.set(0, 2.35, 10.32)
    this.group.add(screenGlow)

    // —— 4. 场上 6 位不同操作的分身 + 10 个落地具象点位 ——
    const dotGeo = new THREE.SphereGeometry(0.085, 12, 10)
    const ringGeo = new THREE.RingGeometry(0.42, 0.48, 32)
    const castHitGeo = new THREE.BoxGeometry(0.72, 1.75, 0.55)
    const iconHitGeo = new THREE.BoxGeometry(0.32, 0.28, 0.36)
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    const groundRingMat = () => new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    })

    HUB_ENTRIES.forEach((entry) => {
      const colorHex = hexOf(entry.color)
      const cfg = CAST_MAP[entry.mode]
      const node = new THREE.Group()
      const label = makeHotspotLabel(entry, entry.color || '#7dd3fc')
      let worldPos

      if (cfg) {
        node.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2])
        this.group.add(node)

        const player = buildPlayer({ shirt: cfg.shirt, shorts: cfg.shorts, facingNet: false })
        player.group.rotation.y = cfg.yaw
        node.add(player.group)
        const racket = buildRacket({
          frameColor: colorHex,
          accent: 0xd9ff00,
          lite: true,
          detail: 'low'
        })
        racket.group.position.set(0, 0, 0)
        player.racketMount.add(racket.group)

        let tossBall = null
        if (cfg.pose === 'serve') {
          tossBall = buildBall({ radius: BALL.visualRadius, color: 0xd9ff00, seam: 0xffffff })
          node.add(tossBall.group)
        }

        // 脚下地面光环 + 准星（与脚印同一设计语言）
        const ringMat = groundRingMat()
        ringMat.color.setHex(colorHex)
        const ring = new THREE.Mesh(ringGeo, ringMat)
        ring.rotation.x = -Math.PI / 2
        ring.position.y = 0.025
        node.add(ring)
        const dot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: colorHex }))
        dot.position.y = 0.04
        node.add(dot)

        // 人物点击热区
        const hitbox = new THREE.Mesh(castHitGeo, hitMat)
        hitbox.position.y = 0.90
        hitbox.userData.modeId = entry.mode
        node.add(hitbox)
        this.hitboxes.push(hitbox)

        // 脚步 / 站位分身额外铺上可点击的场上脚印（与人物共享同一入口）
        let footIcon = null
        if (GROUND_ICONS.has(entry.mode)) {
          const fpPos = entry.mode === 'footwork' ? FOOTPRINT_POS : STANCE_POS
          footIcon = buildHubIcon(entry.mode, colorHex)
          footIcon.group.position.set(fpPos[0], fpPos[1], fpPos[2])
          this.group.add(footIcon.group)
          footIcon.pickables?.forEach((box) => this.hitboxes.push(box))
          // 脚印串的独立地面标签（人物头顶另有标签，这里略低并半透明）
          const footLabel = makeHotspotLabel(entry, entry.color || '#7dd3fc')
          footLabel.position.set(fpPos[0] + 0.95, fpPos[1] + 0.85, fpPos[2] + 0.65)
          this.group.add(footLabel)
          footIcon.extraLabel = footLabel
        }

        // 标签挂在人物头顶（不随人物 yaw 旋转）
        label.position.set(cfg.pos[0], 2.32, cfg.pos[2])
        this.group.add(label)

        const cast = {
          modeId: entry.mode,
          node,
          player,
          racket,
          tossBall,
          pose: cfg.pose,
          phase: Math.random() * Math.PI * 2
        }
        this.casts.push(cast)
        // 按首帧姿态初始化抛球位置，避免入场第一帧球从旧坐标跳到手上
        if (cfg.pose === 'serve') animateCast(cast, 0, 0)
        worldPos = new THREE.Vector3(cfg.pos[0], 1.0, cfg.pos[2])
        this.hotspots.set(entry.mode, {
          entry,
          node,
          cast,
          icon: footIcon,
          dot,
          ring,
          ringMat,
          tetherMat: null,
          label,
          hoverLerp: 0,
          phase: cast.phase,
          worldPos
        })
        return
      }

      // —— 落地具象点位（脚印 / 站位 / 其余 10 个具象图标） ——
      let pos = ANCHOR_MAP[entry.mode]
      if (entry.mode === 'footwork') pos = FOOTPRINT_POS
      if (entry.mode === 'stance') pos = STANCE_POS
      node.position.set(pos[0], pos[1], pos[2])
      this.group.add(node)

      const icon = buildHubIcon(entry.mode, colorHex)
      node.add(icon.group)
      icon.pickables?.forEach((box) => this.hitboxes.push(box))

      const dot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: colorHex }))
      dot.position.y = 0.02
      node.add(dot)
      const ringMat = groundRingMat()
      ringMat.color.setHex(colorHex)
      const ring = new THREE.Mesh(ringGeo, ringMat)
      ring.rotation.x = -Math.PI / 2
      ring.position.y = 0.022
      ring.scale.setScalar(0.62)
      node.add(ring)

      // 补充中心热区，避免图标缝隙漏点
      const hitbox = new THREE.Mesh(iconHitGeo, hitMat)
      hitbox.position.y = 0.22
      hitbox.userData.modeId = entry.mode
      node.add(hitbox)
      this.hitboxes.push(hitbox)

      const off = icon.labelOffset || [0, 0.96, 0]
      label.position.set(pos[0] + off[0], pos[1] + off[1], pos[2] + off[2])
      this.group.add(label)

      worldPos = new THREE.Vector3(pos[0], 0.2, pos[2])
      this.hotspots.set(entry.mode, {
        entry,
        node,
        icon,
        cast: null,
        dot,
        ring,
        ringMat,
        tetherMat: null,
        label,
        hoverLerp: 0,
        phase: Math.random() * Math.PI * 2,
        worldPos
      })
    })

    // —— 5. 粒子爆发池 ——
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

    // —— 中央主示范球员挥拍姿态 ——
    applyCastPose(this.player, sampleSwing(u))

    // —— 飞行网球与自转 ——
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

    // —— 更新 6 位分身的不同操作 ——
    this.casts.forEach((cast) => animateCast(cast, this.time, u))

    // —— 更新 16 个入口的脉冲、标签与具象动画 ——
    const cam = this.stage.camera.position
    this.hotspots.forEach((rec, modeId) => {
      const target = modeId === this.hovered ? 1 : 0
      rec.hoverLerp += (target - rec.hoverLerp) * Math.min(1, dt * 10)
      const h = rec.hoverLerp
      const pulse = 1 + Math.sin(this.time * 3.2 + rec.phase) * 0.12

      rec.ring.scale.setScalar((rec.cast ? 1 : 0.62) * (1 + h * 0.45) * pulse)
      rec.ringMat.opacity = (rec.cast ? 0.38 : 0.45) + h * 0.48
      rec.dot.scale.setScalar(1 + h * 0.45)
      rec.label.material.opacity = (rec.cast ? 0.68 : 0.38) + h * (rec.cast ? 0.32 : 0.62)
      rec.label.scale.set(1.55 * (1 + h * 0.22), 0.44 * (1 + h * 0.22), 1)
      if (rec.cast) {
        rec.cast.player.group.scale.setScalar(1 + h * 0.05)
        if (rec.icon) {
          rec.icon.animate?.(this.time, h)
          if (rec.icon.extraLabel) {
            rec.icon.extraLabel.material.opacity = 0.46 + h * 0.54
            rec.icon.extraLabel.scale.set(1.55 * (1 + h * 0.22), 0.44 * (1 + h * 0.22), 1)
          }
        }
      } else {
        // 竖直具象图标面向相机；地面脚印保持与球场同向
        if (!GROUND_ICONS.has(modeId)) {
          rec.icon.group.rotation.y = Math.atan2(cam.x - rec.worldPos.x, cam.z - rec.worldPos.z)
        }
        rec.icon.animate?.(this.time, h)
      }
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
    this.lastHitPoint = hit ? hit.point.clone() : null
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

    this._onPointerMove = (event) => this._schedPick(event)

    canvas.addEventListener('pointerdown', this._onPointerDown)
    canvas.addEventListener('pointerup', this._onPointerUp)
    canvas.addEventListener('pointermove', this._onPointerMove)
  }

  triggerPick(modeId) {
    const rec = this.hotspots.get(modeId)
    if (!rec) return
    const burst = this.bursts.find((b) => b.userData.life <= 0) || this.bursts[0]
    // 从实际点击的那只脚印 / 人物 / 图标位置爆开
    triggerBurst(burst, this.lastHitPoint || rec.worldPos, hexOf(rec.entry.color))
    this.pendingPick = modeId
    this.pickProgress = 0
    this.stage.stopOrbit()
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
    this.casts.forEach((cast) => {
      cast.player?.dispose?.()
      cast.racket?.dispose?.()
      cast.tossBall?.dispose?.()
    })
    super.dispose()
  }
}
