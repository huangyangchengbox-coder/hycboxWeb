import * as THREE from 'three'
import { buildCourt, SURFACES } from '../court.js'
import { buildBall } from '../ball.js'
import { TennisMode, disposeTree } from '../mode.js'
import { sliceStageInfo, sliceCoords, SLICE_STAGE_EDGES, SLICE_STAGE_ANCHORS } from '../sliceguide.js'
import { topspinCoords } from '../topspinguide.js'
import {
  SERVE_TIMING,
  SERVE_KEYFRAMES,
  createServeRig,
  applyServePose,
  anchorInParent,
  computeServeAnchors,
  solveServeFlight,
  pointsToCurve,
  sampleServePoints,
  tossPositionAt,
  tossCurve
} from '../servePose.js'

/**
 * 切削发球生物力学实验室。
 * 5 阶段动作分解、10 关键帧解剖学骨架、拍头实时拖尾、3D 时钟抛球盘、
 * 拍面法线、马格努斯矢量与旋转轴、切削/平击双轨对比、左右手持拍镜像、
 * 一区/二区战术落点；球飞行由 physics.js 的重力+阻力+马格努斯积分求解。
 *
 * 坐标约定：球员/球/图层全部放在 rotation.y = π 的 wrapper 内，内部沿用
 * 参考坐标（发球者 z=+11.95 面朝 -z）；刚体旋转保持手性，参考系 deuce
 * 映射到世界 ad 侧 —— 所以本模式的 courtSide（项目语义）与内部取反。
 */

const DEG = Math.PI / 180
const COLORS = {
  slice: 0xccff00,
  flat: 0x38bdf8,
  magnus: 0xf43f5e,
  axis: 0xfacc15,
  contact: 0xff3b30,
  toss: 0xfde047
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

function v3(p) {
  return new THREE.Vector3(p.x, p.y, p.z)
}

export class SliceServeMode extends TennisMode {
  constructor(stage) {
    super(stage)
    this.id = 'sliceserve'
    this.serveKind = 'slice' // 'slice' | 'flat' | 'compare'
    this.left = false
    this.deuce = true // 项目语义：true = 平分区（世界 +x）
    this.progress = 0
    this.playing = true
    this.speed = 0.5
    this.helpers = { clock: true, ribbon: true, normal: true, vectors: true, trajectory: true }
    this.stageIdx = -1

    this.wrapper = new THREE.Group()
    this.wrapper.rotation.y = Math.PI // 参考坐标 → 项目世界（发球侧在 -z）
    this.add(this.wrapper)

    this.court = buildCourt({ surface: 'hard' })
    this.add(this.court.group)

    this.buildPlayer()
    this.buildBalls()
    this.buildGuides()
    // 子类会重写 rebuild，并且用到子类自己的字段。父类构造期间调用会在品牌检查上抛错，场景直接出不来。
    if (new.target === SliceServeMode) {
      this.rebuild()
      this.applyFrame(0)
    }
  }

  // ---------- 场景构建 ----------

  buildPlayer() {
    const rig = (this.rig = createServeRig())
    this.wrapper.add(rig.root)
    this.stringMat = rig.stringMat
    // 兼容既有图层/拖尾对 player 的引用
    this.player = {
      root: rig.root,
      racket: rig.racketGroup,
      tipMarker: rig.tipMarker,
      throatMarker: rig.throatMarker
    }
    this.normalArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, -1),
      new THREE.Vector3(0, -0.44, 0),
      0.38,
      COLORS.flat,
      0.09,
      0.06
    )
    rig.racketGroup.add(this.normalArrow)
  }

  buildBalls() {
    this.ball = buildBall({ color: 0xd9ff00 })
    this.wrapper.add(this.ball.group)
    this.ghost = buildBall({ color: 0x38bdf8 })
    this.ghost.mesh.material.transparent = true
    this.ghost.mesh.material.opacity = 0.8
    this.ghost.mesh.castShadow = false
    this.ghost.group.visible = false
    this.wrapper.add(this.ghost.group)
    // 击球瞬间红光高亮环
    this.contactGlow = new THREE.Mesh(
      new THREE.RingGeometry(0.085, 0.15, 28),
      this.basic(COLORS.contact, { side: THREE.DoubleSide, transparent: true, opacity: 0 })
    )
    this.ball.group.add(this.contactGlow)
  }

  buildGuides() {
    // 目标热区 + 靶心环（参考坐标，进 wrapper）
    this.targetZone = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 2.3),
      this.basic(0xccff00, { transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    )
    this.targetZone.rotation.x = -Math.PI / 2
    this.wrapper.add(this.targetZone)
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.38, 30),
      this.basic(0xccff00, { side: THREE.DoubleSide })
    )
    this.targetRing.rotation.x = -Math.PI / 2
    this.wrapper.add(this.targetRing)

    // 图层分组（ribbon 顶点是世界坐标，必须挂在世界系；其余在 wrapper 内跟随参考坐标）
    this.groups = { clock: new THREE.Group(), ribbon: new THREE.Group(), vectors: new THREE.Group(), trajectory: new THREE.Group() }
    this.add(this.groups.ribbon)
    for (const key of ['clock', 'vectors', 'trajectory']) this.wrapper.add(this.groups[key])

    // 马格努斯力 + 旋转轴矢量（wrapper 内跟随球）
    this.axisArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.52, COLORS.axis, 0.11, 0.07)
    this.magnusArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 0.62, COLORS.magnus, 0.15, 0.1)
    this.groups.vectors.add(this.axisArrow, this.magnusArrow)

    // 拍头拖尾 ribbon（世界坐标构建）
    this.ribbonGeo = new THREE.BufferGeometry()
    this.ribbonMat = this.basic(COLORS.magnus, { side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    this.ribbonMesh = new THREE.Mesh(this.ribbonGeo, this.ribbonMat)
    this.ribbonMesh.frustumCulled = false
    this.groups.ribbon.add(this.ribbonMesh)
    this.ribbonPts = []
  }

  // ---------- 状态重建 ----------

  /** 参考系 deuce：项目 deuce（世界 +x）映射为参考 ad（刚体 π 旋转翻 x）。 */
  refDeuce() {
    return !this.deuce
  }

  /** 当前主球对应的关键帧/弹道类型（TopspinServeMode 覆盖为 topspin）。 */
  serveKeyKind() {
    return this.serveKind === 'flat' ? 'flat' : 'slice'
  }

  /** 当前模式需要展示的预测轨类型。 */
  displayedKinds() {
    return this.serveKind === 'compare' ? [this.serveKeyKind(), 'flat'] : [this.serveKeyKind()]
  }

  /** 当前模式的落点目标（参考坐标）。 */
  primaryTarget() {
    return this.serveKeyKind() === 'flat' ? this.C.bounceFlat : this.C.bounceSlice
  }

  /** 当前击球点（参考坐标）。 */
  currentContact() {
    const C = this.C
    return C ? C[`${this.serveKeyKind()}Contact`] : { x: 0, y: 2.65, z: 11.6 }
  }

  /** 以下钩子供 TopspinServeMode 覆写专属时钟盘、文案与阶段边界。 */
  clockMarks() {
    return [
      { deg: 90, color: 0x38bdf8, size: 0.045 },
      { deg: this.left ? 135 : 45, color: 0xccff00, size: 0.068 },
      { deg: this.left ? 155 : 25, color: 0xfacc15, size: 0.045 },
      { deg: this.left ? 180 : 0, color: 0xf43f5e, size: 0.055 }
    ]
  }

  stageInfo(idx) {
    return sliceStageInfo(idx, { left: this.left, deuce: this.deuce, flat: this.serveKind === 'flat' })
  }

  stageEdges() {
    return SLICE_STAGE_EDGES
  }

  stageAnchors() {
    return SLICE_STAGE_ANCHORS
  }

  rebuild() {
    const C = (this.C = sliceCoords({ left: this.left, deuce: this.refDeuce() }))
    const handSign = this.left ? -1 : 1
    // 站位沿用关键帧设计：右侧一区 +0.85 m（参考系），左右手与发球区镜像
    this.rootX = 0.85 * handSign * (this.refDeuce() ? 1 : -1)
    this.anchors = computeServeAnchors(this.rig, this.rootX, handSign, this.wrapper)
    C.sliceContact = this.anchors.slice.contactPos
    C.flatContact = this.anchors.flat.contactPos
    C.topspinContact = this.anchors.topspin.contactPos

    // 三种发球均由真实重力 + 阻力 + 马格努斯积分反解初速，落到各自战术目标
    const T = topspinCoords({ left: this.left, deuce: this.refDeuce() })
    this.flights = {
      slice: solveServeFlight({ from: C.sliceContact, kind: 'slice', target: C.bounceSlice, surface: SURFACES.hard }),
      flat: solveServeFlight({ from: C.flatContact, kind: 'flat', target: C.bounceFlat, surface: SURFACES.hard }),
      topspin: solveServeFlight({ from: C.topspinContact, kind: 'topspin', target: T.bounceSlice, surface: SURFACES.hard })
    }

    const primary = this.serveKeyKind()
    const target = this.primaryTarget()
    this.targetZone.position.set(target.x * 0.92, 0.008, target.z - 0.25)
    this.targetRing.position.set(target.x, 0.01, target.z)

    // 时钟盘：以真实拍面甜点击球点为中心
    const clock = this.groups.clock
    while (clock.children.length) {
      const child = clock.children[0]
      clock.remove(child)
      disposeTree(child)
    }
    const contact = this.currentContact()
    const center = new THREE.Vector3(contact.x, contact.y, contact.z)
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.5, 44),
      this.basic(0x94a3b8, { side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
    )
    ring.position.copy(center)
    clock.add(ring)
    for (const m of this.clockMarks()) {
      const rad = m.deg * DEG
      const pt = new THREE.Vector3(center.x + Math.cos(rad) * 0.48, center.y + Math.sin(rad) * 0.48, center.z)
      const dot = new THREE.Mesh(new THREE.SphereGeometry(m.size, 12, 10), this.basic(m.color))
      dot.position.copy(pt)
      clock.add(dot)
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([center, pt]),
        this.basic(m.color, { transparent: true, opacity: 0.65 })
      )
      clock.add(line)
    }

    // 轨迹预测线：直接来自真实积分采样点
    const traj = this.groups.trajectory
    // 先摘下上旋专属的刷球弧线（避免被清理逻辑 dispose 后重复挂载）
    if (this.brushPath) traj.remove(this.brushPath)
    while (traj.children.length) {
      const child = traj.children[0]
      traj.remove(child)
      disposeTree(child)
    }
    if (this.brushPath) traj.add(this.brushPath)
    const kinds = this.displayedKinds()
    const primaryFlight = this.flights[primary]
    const landIdx = primaryFlight.land
      ? primaryFlight.points.findIndex((p) => p.t >= primaryFlight.land.t)
      : primaryFlight.points.length - 1
    traj.add(this.tubeOf(pointsToCurve(primaryFlight.points.slice(0, landIdx + 1)), 0.025, primary === 'flat' ? COLORS.flat : this.trajectoryColor()))
    traj.add(this.tubeOf(pointsToCurve(primaryFlight.points.slice(Math.max(0, landIdx - 1)), 14), 0.022, 0xfacc15))
    if (kinds.includes('flat') && primary !== 'flat') {
      const flat = this.flights.flat
      const flatEnd = flat.land ? flat.points.findIndex((p) => p.t >= flat.land.t) : flat.points.length - 1
      const pts = pointsToCurve(flat.points.slice(0, flatEnd + 1), 32).getPoints(72)
      const dashed = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineDashedMaterial({ color: COLORS.flat, dashSize: 0.35, gapSize: 0.2 })
      )
      dashed.computeLineDistances()
      traj.add(dashed)
    }
    // 抛球轨迹（从出手点到击球点，真实重力抛物线）
    const anchor = this.anchors[primary]
    traj.add(this.tubeOf(
      tossCurve(anchor.releasePos, anchor.contactPos, SERVE_TIMING.release[primary], SERVE_TIMING.contact),
      0.012,
      COLORS.toss
    ))

    // 球颜色与可见性
    this.ball.setColor(primary === 'flat' ? 0x9fc8ff : 0xd9ff00)
    this.ghost.group.visible = this.serveKind === 'compare'
    this.ribbonMat.color.setHex(primary === 'flat' ? COLORS.flat : this.ribbonColor())
    this.normalArrow.setColor(new THREE.Color(primary === 'flat' ? COLORS.flat : this.trajectoryColor()))
  }

  trajectoryColor() {
    return COLORS.slice
  }

  ribbonColor() {
    return COLORS.magnus
  }

  tubeOf(curve, radius, color) {
    return new THREE.Mesh(new THREE.TubeGeometry(curve, 56, radius, 8, false), this.basic(color))
  }

  // ---------- 关键帧姿态引擎 ----------

  ballPositionAt(t, kind) {
    const { releasePos, contactPos } = this.anchors[kind]
    const releaseT = SERVE_TIMING.release[kind]
    const contactT = SERVE_TIMING.contact
    if (t <= releaseT) {
      applyServePose(this.rig, SERVE_KEYFRAMES[kind], t)
      return anchorInParent(this.rig, 'tossHandAnchor', this.wrapper)
    }
    if (t <= contactT) {
      return tossPositionAt(t, releasePos, contactPos, releaseT, contactT)
    }
    const dt = (t - contactT) * SERVE_TIMING.duration
    return sampleServePoints(this.flights[kind].points, dt)
  }

  applyFrame(t) {
    const kind = this.serveKeyKind()
    applyServePose(this.rig, SERVE_KEYFRAMES[kind], t)

    const pos = this.ballPositionAt(t, kind)
    this.ball.group.position.copy(pos)
    if (this.serveKind === 'compare') {
      this.ghost.group.position.copy(this.ballPositionAt(t, 'flat'))
    }
    if (t >= SERVE_TIMING.contact) {
      const dt = (t - SERVE_TIMING.contact) * SERVE_TIMING.duration
      const w = this.flights[kind].spin
      this.ball.mesh.rotation.set(w.x * dt, w.y * dt, w.z * dt)
    } else {
      this.ball.mesh.rotation.set(0, 0, 0)
    }

    // 击球瞬间：拍面高亮 + 红光环
    const isContact = t >= 0.63 && t <= 0.72
    this.contactGlow.material.opacity = isContact ? 0.92 : 0
    this.contactGlow.lookAt(this.camera.position)
    this.stringMat.color.setHex(isContact ? COLORS.contact : kind === 'flat' ? COLORS.flat : this.trajectoryColor())
    this.stringMat.opacity = isContact ? 1 : 0.85
    this.normalArrow.visible = this.helpers.normal && t >= 0.50 && t <= 0.78

    // 马格努斯矢量与旋转轴（参考系：上旋向下压，切削向左拐）
    const showVec = this.helpers.vectors && kind !== 'flat' && t >= SERVE_TIMING.contact && t <= 0.94
    this.axisArrow.visible = showVec
    this.magnusArrow.visible = showVec
    if (showVec) {
      const axisDir = kind === 'slice'
        ? new THREE.Vector3(-0.2, 0.98, 0).normalize()
        : new THREE.Vector3(-1, 0, 0)
      this.axisArrow.setDirection(axisDir)
      this.axisArrow.position.copy(pos).addScaledVector(axisDir, -0.25)
      this.magnusArrow.setDirection(kind === 'slice' ? new THREE.Vector3(-1, -0.12, 0).normalize() : new THREE.Vector3(0, -1, 0))
      this.magnusArrow.position.copy(pos)
    }

    this.updateRibbon(t)
    this.emitState(t)
  }

  /** 拍头拖尾：挥拍窗口 (0.34-0.90) 内采样 tip/throat 世界坐标构建丝带。 */
  updateRibbon(t) {
    if (t < 0.34 || t > 0.90 || !this.helpers.ribbon) {
      this.ribbonPts.length = 0
      this.ribbonGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3))
      return
    }
    this.rig.root.updateMatrixWorld(true)
    const tip = new THREE.Vector3()
    const throat = new THREE.Vector3()
    this.rig.tipMarker.getWorldPosition(tip)
    this.rig.throatMarker.getWorldPosition(throat)
    this.ribbonPts.push({ tip, base: throat, time: t })
    while (this.ribbonPts.length > 54 || (this.ribbonPts.length && Math.abs(t - this.ribbonPts[0].time) > 0.28)) {
      this.ribbonPts.shift()
    }
    if (this.ribbonPts.length < 2) return
    const verts = []
    for (let i = 0; i < this.ribbonPts.length - 1; i += 1) {
      const a = this.ribbonPts[i]
      const b = this.ribbonPts[i + 1]
      verts.push(
        a.base.x, a.base.y, a.base.z, a.tip.x, a.tip.y, a.tip.z, b.tip.x, b.tip.y, b.tip.z,
        a.base.x, a.base.y, a.base.z, b.tip.x, b.tip.y, b.tip.z, b.base.x, b.base.y, b.base.z
      )
    }
    this.ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
  }

  emitState(t) {
    let idx = this.stageEdges().findIndex((edge) => t < edge)
    if (idx === -1) idx = 4
    const info = this.stageInfo(idx)
    if (idx !== this.stageIdx || this.forceUI) {
      this.stageIdx = idx
      this.forceUI = false
      this.onData?.({
        stageIdx: idx,
        progress: t,
        mode: this.serveKind,
        left: this.left,
        deuce: this.deuce,
        playing: this.playing,
        speed: this.speed,
        info
      })
    } else {
      this.onData?.({ stageIdx: idx, progress: t, playing: this.playing })
    }
  }

  // ---------- 对外 API（View 调用） ----------

  setServeKind(kind) {
    this.serveKind = kind
    this.forceUI = true
    this.rebuild()
    this.applyFrame(this.progress)
  }

  setHandedness(left) {
    this.left = left
    this.forceUI = true
    this.ribbonPts.length = 0
    this.rebuild()
    this.applyFrame(this.progress)
  }

  setCourtSide(deuce) {
    this.deuce = deuce
    this.forceUI = true
    this.ribbonPts.length = 0
    this.rebuild()
    this.applyFrame(this.progress)
  }

  setPlaying(v) {
    this.playing = v
    this.emitState(this.progress)
  }

  setSpeed(v) {
    this.speed = v
  }

  setProgress(t) {
    this.progress = Math.max(0, Math.min(1, t))
    this.ribbonPts.length = 0
    this.applyFrame(this.progress)
  }

  stepFrame(dir) {
    this.setProgress(this.progress + dir * 0.01)
  }

  jumpStage(idx) {
    this.progress = this.stageAnchors()[idx] ?? 0.05
    this.forceUI = true
    this.ribbonPts.length = 0
    if (idx === 3) this.playing = false // 切击帧暂停逐帧观察
    this.applyFrame(this.progress)
  }

  jumpKeyframe(key) {
    this.playing = false
    this.forceUI = true
    this.ribbonPts.length = 0
    this.progress = key === 'trophy' ? SERVE_TIMING.trophy : SERVE_TIMING.contact
    this.applyFrame(this.progress)
  }

  toggleHelper(type) {
    this.helpers[type] = !this.helpers[type]
    if (type === 'normal') {
      this.normalArrow.visible = this.helpers.normal
    } else if (this.groups[type]) {
      this.groups[type].visible = this.helpers[type]
    }
  }

  onEnter() {
    this.setCamera('free', true)
    this.forceUI = true
    this.emitState(this.progress)
  }

  update(dt) {
    if (!this.playing) return
    this.progress += dt * 0.24 * this.speed
    if (this.progress > 1) {
      this.progress = 0
      this.ribbonPts.length = 0
    }
    this.applyFrame(this.progress)
  }

  cameraPresets() {
    const C = this.C
    // 参考坐标 → 世界（R_y(π)：x、z 取反）
    const W = (p) => new THREE.Vector3(-p.x, p.y, -p.z)
    const contact = W(this.currentContact())
    const bounce = W(this.serveKeyKind() === 'flat' ? C.bounceFlat : C.bounceSlice)
    const server = W({ x: this.rootX ?? 0.85, y: 0, z: 11.95 })
    const handSign = this.left ? -1 : 1
    return {
      free: {
        pos: server.clone().add(new THREE.Vector3(-3.8 * handSign, 4.0, -16.5)),
        target: new THREE.Vector3(-0.2, 1.4, -5.0)
      },
      server: {
        pos: server.clone().add(new THREE.Vector3(0.2 * handSign, 2.35, 3.1)),
        target: new THREE.Vector3(bounce.x * 0.35, 1.3, -1.5)
      },
      receiver: {
        pos: new THREE.Vector3(bounce.x, 1.65, 12.8),
        target: new THREE.Vector3(server.x, 1.65, -10.5)
      },
      contact: {
        pos: contact.clone().add(new THREE.Vector3(-1.15 * handSign, 0.2, 1.1)),
        target: contact.clone()
      },
      side: {
        pos: server.clone().add(new THREE.Vector3(-3.8 * handSign, 1.85, 0)),
        target: new THREE.Vector3(server.x, 1.65, server.z)
      },
      top: {
        pos: new THREE.Vector3(0, 23, -3),
        target: new THREE.Vector3(0, 0, -2)
      }
    }
  }

  defaultCamera() {
    return 'free'
  }

  dispose() {
    this.rig?.dispose()
    this.ball.dispose()
    this.ghost.dispose()
    this.court.dispose()
    super.dispose()
  }
}
