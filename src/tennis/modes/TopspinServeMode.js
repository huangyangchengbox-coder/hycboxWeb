import * as THREE from 'three'
import { SliceServeMode } from './SliceServeMode.js'
import { disposeTree } from '../mode.js'
import {
  topspinStageInfo,
  topspinCoords,
  TOPSPIN_STAGE_EDGES,
  TOPSPIN_STAGE_ANCHORS,
  GRIP_INFO
} from '../topspinguide.js'

/**
 * 上旋发球实验室。
 * 继承切削发球模式的 10 关键帧骨架姿态引擎、真实弹道求解、拖尾与相机系统；
 * 重写为上旋专项：
 *  - 受力点分析：球后下方接触点标记、沿球面向上的摩擦箭头、马格努斯力向下矢量
 *  - 拍面方向分析：接触前后拍面朝向（法线箭头连续内旋）+ 7→12 点钟刷球弧线
 *  - 握拍 3D 特写：八棱拍柄 + 手 + V 字虎口 + 棱编号，大陆式/东方式对比
 */

const DEG = Math.PI / 180
const COLORS = {
  topspin: 0x4ade80,
  flat: 0x38bdf8,
  magnus: 0xf43f5e,
  axis: 0xfacc15,
  brush: 0xfde047,
  contact: 0xff3b30,
  gripBevel: 0x94a3b8,
  gripActive: 0x4ade80
}

export class TopspinServeMode extends SliceServeMode {
  constructor(stage) {
    super(stage)
    this.id = 'topspinserve'
    this.serveKind = 'topspin' // 'topspin' | 'flat' | 'compare'
    this.gripKind = 'continental' // 'continental' | 'eastern'
    this.helpers = { clock: true, ribbon: true, normal: true, vectors: true, trajectory: true, brush: true, grip: false }

    // 覆盖父类的切削数据：重建为上旋坐标与图层
    this.buildGripModel()
    this.buildTopspinGuides()
    this.rebuild()
    this.applyFrame(0)
  }

  // ---------- 模式钩子（复用父类关键帧骨架与物理弹道） ----------

  serveKeyKind() {
    return this.serveKind === 'flat' ? 'flat' : 'topspin'
  }

  primaryTarget() {
    if (this.serveKind === 'flat') return this.C.bounceFlat
    return topspinCoords({ left: this.left, deuce: this.refDeuce() }).bounceSlice
  }

  trajectoryColor() {
    return this.serveKind === 'flat' ? COLORS.flat : COLORS.topspin
  }

  ribbonColor() {
    return this.serveKind === 'flat' ? COLORS.flat : COLORS.magnus
  }

  clockMarks() {
    const center = this.currentContact()
    return [
      { deg: 90, color: 0x4ade80, size: 0.07 },
      { deg: this.left ? 105 : 75, color: 0x38bdf8, size: 0.045 },
      { deg: this.left ? 135 : 45, color: 0x94a3b8, size: 0.04 }
    ]
  }

  stageInfo(idx) {
    return topspinStageInfo(idx, { left: this.left, deuce: this.deuce })
  }

  stageEdges() {
    return TOPSPIN_STAGE_EDGES
  }

  stageAnchors() {
    return TOPSPIN_STAGE_ANCHORS
  }

  // ---------- 上旋专属图层 ----------

  buildTopspinGuides() {
    // 接触点标记（挂球组，不随 mesh 自转）
    this.contactDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 12, 10),
      this.basic(COLORS.contact, { transparent: true, opacity: 0.55 })
    )
    this.contactDot.position.set(0, -0.45 * 0.115, 0.89 * 0.115)
    this.ball.group.add(this.contactDot)

    // 摩擦方向箭头：沿球面向上（接触窗口显示）
    this.brushArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0.78, 0.63).normalize(),
      new THREE.Vector3(),
      0.4,
      COLORS.brush,
      0.1,
      0.07
    )
    this.groups.vectors.add(this.brushArrow)

    // 7→12 点钟刷球弧线（定位在击球点，阶段 4 高亮）
    this.brushPath = this.#brushCurve()
    this.groups.trajectory.add(this.brushPath)

    // 拍面朝向历史（接触前朝后下 → 接触后朝前上）：两条小法线示意
    this.faceBefore = new THREE.ArrowHelper(new THREE.Vector3(0, -0.4, -0.9).normalize(), new THREE.Vector3(), 0.34, 0x38bdf8, 0.08, 0.055)
    this.faceAfter = new THREE.ArrowHelper(new THREE.Vector3(0, 0.55, 0.83).normalize(), new THREE.Vector3(), 0.34, 0x4ade80, 0.08, 0.055)
    this.groups.vectors.add(this.faceBefore, this.faceAfter)
  }

  /** 刷球弧线：以击球点为球心、半径略大于球，从后下 7 点扫到顶上 12 点。 */
  #brushCurve() {
    const pts = []
    const R = 0.17
    for (let a = -78; a <= 102; a += 6) {
      const rad = a * DEG
      // 在 y-z 平面：a=90° 是正上，a=-90° 是正下；背面偏 +z
      pts.push(new THREE.Vector3(0.02, Math.sin(rad) * R, Math.cos(rad) * R * 0.62 + 0.055))
    }
    const curve = new THREE.CatmullRomCurve3(pts)
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 40, 0.014, 8, false),
      this.basic(COLORS.brush)
    )
    mesh.visible = false
    return mesh
  }

  rebuild() {
    super.rebuild()
    // brushPath 不在 groups.trajectory 的清理列表里，这里重新定位到真实击球点
    if (this.brushPath) this.brushPath.position.copy(this.currentContact())
  }

  applyFrame(t) {
    super.applyFrame(t)
    const pos = this.ball.group.position
    const flat = this.serveKind === 'flat'
    const isContact = t >= 0.63 && t <= 0.72

    // 受力点标记：阶段 4 前后显示
    this.contactDot.visible = this.helpers.brush && t >= 0.52 && t <= 0.76
    this.contactDot.material.opacity = isContact ? 1 : 0.55
    this.contactDot.scale.setScalar(isContact ? 1.6 : 1)

    // 刷球弧线：阶段 4 高亮
    this.brushPath.visible = this.helpers.brush && t >= 0.56 && t <= 0.74

    // 摩擦方向箭头（接触窗口）
    const showBrush = this.helpers.vectors && !flat && t >= 0.56 && t <= 0.72
    this.brushArrow.visible = showBrush
    if (showBrush) {
      this.brushArrow.position.copy(pos)
      this.brushArrow.setDirection(new THREE.Vector3(0, 0.78, 0.63).normalize())
    }

    // 拍面朝向历史：接触前（蓝·朝后下）与接触后（绿·朝前上）
    const showFace = this.helpers.brush && t >= 0.50 && t <= 0.76
    this.faceBefore.visible = showFace && t < 0.68
    this.faceAfter.visible = showFace && t >= 0.68
    if (showFace) {
      this.faceBefore.position.copy(pos)
      this.faceAfter.position.copy(pos)
    }
  }

  // ---------- 握拍 3D 特写 ----------

  #labelSprite(text, color, scale = 1) {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    ctx.font = '700 34px "Segoe UI", "Microsoft YaHei", sans-serif'
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 64, 32)
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false })
    )
    sprite.scale.set(0.34 * scale, 0.17 * scale, 1)
    return sprite
  }

  buildGripModel() {
    const root = (this.gripRoot = new THREE.Group())
    // 世界系：场地右后角（不随 wrapper π 旋转，避免镜像混淆）
    root.position.set(9.2, 1.32, 7.4)
    root.rotation.y = -0.85 // 面向场内
    this.add(root)
    root.visible = false

    const assembly = (this.gripAssembly = new THREE.Group())
    root.add(assembly)

    const gripMat = this.std(0x64748b, { roughness: 0.85 })
    // 拍柄：八棱柱，轴沿 -z（水平握持），截面八边形在 x-y 平面
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.72, 8, 1), gripMat)
    handle.rotation.x = Math.PI / 2
    handle.position.z = -0.36
    assembly.add(handle)

    // 棱编号标签（截面端面上方一圈）
    this.bevelSprites = []
    for (let n = 1; n <= 8; n += 1) {
      const rad = (n - 1) * 45 * DEG
      const sprite = this.#labelSprite(String(n), '#e2e8f0', 0.8)
      sprite.position.set(Math.sin(rad) * 0.135, Math.cos(rad) * 0.135, 0.06)
      assembly.add(sprite)
      this.bevelSprites.push(sprite)
    }

    // 拍颈 + 拍面示意（薄板，展示"拍面朝向"）
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.22), this.std(0x0f172a))
    neck.position.z = -0.82
    assembly.add(neck)
    this.facePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.5, 0.02),
      this.basic(0x4ade80, { transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    )
    this.facePlate.position.z = -0.98
    assembly.add(this.facePlate)
    // 东方式警示描边（切换握拍时显示：拍面天生朝下）
    this.faceWarn = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.52, 0.022),
      this.basic(0xf43f5e, { transparent: true, opacity: 0 })
    )
    this.faceWarn.position.z = -0.978
    assembly.add(this.faceWarn)

    // 手：掌块 + 四指环绕 + 拇指
    const skinMat = this.std(0xf1c27d, { roughness: 0.5 })
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.3), skinMat)
    palm.position.set(0.05, 0.1, -0.42)
    assembly.add(palm)
    for (let i = 0; i < 4; i += 1) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 4, 8), skinMat)
      finger.rotation.x = Math.PI / 2
      finger.position.set(-0.02 - (i % 2) * 0.02, -0.09 + i * 0.06, -0.34)
      assembly.add(finger)
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.2, 4, 8), skinMat)
    thumb.rotation.z = Math.PI / 2.3
    thumb.position.set(-0.02, 0.02, -0.5)
    assembly.add(thumb)

    // V 字虎口（两条黄色小柱呈 V 形，指示 V 字落点）
    this.vGroup = new THREE.Group()
    for (const sx of [-1, 1]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), this.basic(0xfacc15))
      bar.rotation.z = 0.5 * sx
      bar.position.set(0.055 * sx, 0.17, -0.5)
      this.vGroup.add(bar)
    }
    assembly.add(this.vGroup)
    this.vLabel = this.#labelSprite('V 字虎口', '#facc15')
    this.vLabel.position.set(0, 0.42, -0.5)
    assembly.add(this.vLabel)

    // 当前棱高亮球（setGripKind 时移动）
    this.bevelHighlight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), this.basic(COLORS.gripActive))
    assembly.add(this.bevelHighlight)

    // 说明标签
    this.gripTitle = this.#labelSprite('大陆式握拍 · 2 号棱', '#4ade80', 1.3)
    this.gripTitle.position.set(0, 0.78, -0.55)
    assembly.add(this.gripTitle)

    this.setGripKind(this.gripKind)
  }

  setGripKind(kind) {
    this.gripKind = kind
    const info = GRIP_INFO.grips[kind]
    if (!info) return
    // 旋转截面：让目标棱朝上偏右（教学视角）
    // 棱 n 的截面角 = (n-1)*45°（1 号棱朝上）。大陆式 2 号棱 → 柄顺时针转 45°，东方式 3 号 → 90°
    const bevelIdx = info.bevel - 1
    this.gripAssembly.rotation.z = -bevelIdx * 45 * DEG * 0.85
    // V 字角度：东方式更贴右斜下
    this.vGroup.rotation.z = -info.vAngle * 0.5
    this.vGroup.position.y = -info.vAngle * 0.1
    // 高亮球 + 标签
    const rad = bevelIdx * 45 * DEG
    this.bevelHighlight.position.set(Math.sin(rad) * 0.135, Math.cos(rad) * 0.135, 0.06)
    this.gripTitle.material.map.dispose()
    const newTitle = this.#labelSprite(kind === 'continental' ? '大陆式握拍 · V 字对 2 号棱 ✓' : '东方式正手 · V 字对 3 号棱 ✗', kind === 'continental' ? '#4ade80' : '#f43f5e', 1.15)
    newTitle.position.copy(this.gripTitle.position)
    assemblySwap(this.gripAssembly, this.gripTitle, newTitle)
    this.gripTitle = newTitle
    // 警示面：东方式时拍面天生朝下 → 红色描边 + 拍面下倾
    this.faceWarn.material.opacity = kind === 'eastern' ? 0.75 : 0
    this.facePlate.rotation.x = kind === 'eastern' ? 0.5 : 0
    this.faceWarn.rotation.x = this.facePlate.rotation.x
    this.forceUI = true
    this.emitState(this.progress)
  }

  // ---------- 对外 API 覆盖 ----------

  setServeKind(kind) {
    this.serveKind = kind
    this.forceUI = true
    this.rebuild()
    this.applyFrame(this.progress)
  }

  setGripVisible(on) {
    this.helpers.grip = on
    this.gripRoot.visible = on
    if (on) this.setCamera('grip', true)
    else this.setCamera(this.lastCamId || 'free', true)
    this.forceUI = true
    this.emitState(this.progress)
  }

  cameraPresets() {
    const presets = super.cameraPresets()
    // 握拍特写机位（世界系：模型在 (9.2, 1.32, 7.4)）
    presets.grip = {
      pos: new THREE.Vector3(9.2, 1.85, 9.4),
      target: new THREE.Vector3(9.2, 1.25, 7.4)
    }
    return presets
  }
}

function assemblySwap(parent, oldChild, newChild) {
  parent.remove(oldChild)
  parent.add(newChild)
}
