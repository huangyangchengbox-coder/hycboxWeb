import * as THREE from 'three'

/**
 * 主页全息击球台的 16 个具象化入口图标。
 * 每个入口不再是抽象圆点，而是对应模块的 3D 小造型；
 * 脚步 / 站位入口直接把左右脚印铺在球场地面上，点击脚印即可进入模块。
 */

const basic = (color, opts = {}) => new THREE.MeshBasicMaterial({
  color,
  transparent: true,
  opacity: opts.opacity ?? 0.9,
  side: THREE.DoubleSide,
  depthWrite: opts.depthWrite ?? false
})
const lineMat = (color, opacity = 0.8) => new THREE.LineBasicMaterial({
  color,
  transparent: true,
  opacity,
  depthWrite: false
})

function markShared(obj) {
  obj.userData = obj.userData || {}
  obj.userData.shared = true
  return obj
}

/** 落地式地面光环（脚印同一套设计语言：描边 + 底光 + 呼吸脉动） */
function groundHalo(parent, colorHex, radius = 0.52) {
  const halo = new THREE.Group()
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius, radius + 0.045, 36),
    basic(colorHex, { opacity: 0.72 })
  )
  ring.rotation.x = -Math.PI / 2
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 36),
    basic(colorHex, { opacity: 0.12 })
  )
  glow.rotation.x = -Math.PI / 2
  glow.position.y = -0.003
  halo.add(ring, glow)
  halo.position.y = 0.02
  parent.add(halo)
  return halo
}

function addHitbox(parent, list, modeId, size, pos = [0, 0, 0]) {
  const box = new THREE.Mesh(
    markShared(new THREE.BoxGeometry(size[0], size[1], size[2])),
    markShared(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  )
  box.position.set(pos[0], pos[1], pos[2])
  box.userData.modeId = modeId
  parent.add(box)
  list.push(box)
  return box
}

/** 鞋底轮廓（局部 +Y 为脚尖，平放后经 rotation.x=-π/2 朝 -Z） */
function shoeSoleShape() {
  const s = new THREE.Shape()
  s.moveTo(-0.055, -0.20)
  s.bezierCurveTo(-0.085, -0.20, -0.088, -0.07, -0.068, -0.015)
  s.bezierCurveTo(-0.105, 0.04, -0.105, 0.175, -0.045, 0.215)
  s.bezierCurveTo(-0.005, 0.235, 0.035, 0.23, 0.072, 0.195)
  s.bezierCurveTo(0.108, 0.145, 0.102, 0.04, 0.066, -0.015)
  s.bezierCurveTo(0.086, -0.07, 0.084, -0.20, 0.055, -0.20)
  s.bezierCurveTo(0.02, -0.218, -0.02, -0.218, -0.055, -0.20)
  return s
}

const SOLE_GEO = markShared(new THREE.ShapeGeometry(shoeSoleShape(), 20))
const SOLE_OUTLINE = markShared(new THREE.BufferGeometry().setFromPoints(shoeSoleShape().getPoints(32)))
const TREAD_GEO = markShared(new THREE.PlaneGeometry(0.115, 0.018))

/**
 * 单只 3D 脚印：鞋底轮廓 + 发光描边 + 横向鞋纹 + 左右脚标识。
 * @param {number} colorHex 主色
 * @param {'L'|'R'} side 左/右脚
 */
function makeFootprint(colorHex, side, scale = 1) {
  const g = new THREE.Group()
  const fillMat = basic(colorHex, { opacity: 0.72 })
  const edgeMat = lineMat(0xffffff, 0.95)
  const treadMat = basic(0xffffff, { opacity: 0.85 })
  const glow = new THREE.Mesh(SOLE_GEO, basic(colorHex, { opacity: 0.18 }))
  glow.rotation.x = -Math.PI / 2
  glow.scale.set(1.35, 1.35, 1)
  glow.position.y = -0.004
  g.add(glow)

  const sole = new THREE.Mesh(SOLE_GEO, fillMat)
  const outline = new THREE.LineLoop(SOLE_OUTLINE, edgeMat)
  sole.rotation.x = -Math.PI / 2
  outline.rotation.x = -Math.PI / 2
  outline.position.y = 0.004
  g.add(sole, outline)

  // 前掌两道 + 后跟一道鞋底纹路
  for (const [y, w] of [[0.145, 1.0], [0.08, 0.92], [-0.135, 0.72]]) {
    const t = new THREE.Mesh(TREAD_GEO, treadMat)
    t.rotation.x = -Math.PI / 2
    t.scale.x = w
    t.position.set(0, 0.008, -y)
    g.add(t)
  }

  // 左右脚标识小圆片：脚尖朝 -Z 时，左脚在 -X 侧微内扣
  const labelCanvas = document.createElement('canvas')
  labelCanvas.width = 64
  labelCanvas.height = 64
  const ctx = labelCanvas.getContext('2d')
  ctx.fillStyle = 'rgba(4, 16, 24, 0.75)'
  ctx.beginPath()
  ctx.arc(32, 32, 28, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 34px ui-monospace, Menlo, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(side, 32, 34)
  const tex = new THREE.CanvasTexture(labelCanvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const tag = new THREE.Mesh(
    markShared(new THREE.PlaneGeometry(0.11, 0.11)),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  )
  tag.rotation.x = -Math.PI / 2
  tag.position.set(0, 0.012, -0.02)
  g.add(tag)

  // 左脚镜像（保持鞋底左右对称），并支持放大展示
  const mirror = side === 'L' ? -1 : 1
  g.userData.baseScale = { x: mirror * scale, y: scale, z: scale }
  g.scale.set(mirror * scale, scale, scale)
  g.userData.mats = { fillMat, edgeMat, treadMat }
  return g
}

/** 轻量迷你球拍：椭圆拍框 + 网格拍线 + 八棱拍柄 */
function makeMiniRacket(colorHex, opts = {}) {
  const g = new THREE.Group()
  const len = opts.len ?? 0.48
  const wid = opts.wid ?? 0.32
  const frame = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.055, 8, 32),
    basic(colorHex, { opacity: 0.95 })
  )
  frame.scale.set(wid / 2, len / 2, 1)
  frame.position.y = 0.24
  g.add(frame)

  const strings = []
  for (let i = -2; i <= 2; i += 1) {
    const x = (i / 3) * wid * 0.44
    const half = (len / 2) * Math.sqrt(Math.max(0, 1 - (x / (wid / 2)) ** 2)) * 0.92
    strings.push(x, 0.24 - half, 0, x, 0.24 + half, 0)
  }
  for (let i = -3; i <= 3; i += 1) {
    const y = 0.24 + (i / 4) * len * 0.44
    const half = (wid / 2) * Math.sqrt(Math.max(0, 1 - ((y - 0.24) / (len / 2)) ** 2)) * 0.92
    strings.push(-half, y, 0, half, y, 0)
  }
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.Float32BufferAttribute(strings, 3))
  g.add(new THREE.LineSegments(sg, lineMat(0xe0f8ff, 0.65)))

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.042, 0.28, 8),
    basic(opts.handleColor ?? 0x0f172a, { opacity: 0.95 })
  )
  handle.position.y = -0.20
  g.add(handle)
  const throat = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.09, 0.05, 0), new THREE.Vector3(0, -0.06, 0),
      new THREE.Vector3(0.09, 0.05, 0), new THREE.Vector3(0, -0.06, 0)
    ]),
    lineMat(colorHex, 0.9)
  )
  g.add(throat)
  return g
}

/** 带白色接缝的网球 */
function makeTennisBall(colorHex = 0xd9ff00, radius = 0.22) {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), basic(colorHex, { opacity: 0.95 })))
  for (const rot of [[0, 0, 0], [0, Math.PI / 2, 0]]) {
    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.008, 0.011, 6, 36),
      basic(0xffffff, { opacity: 0.9 })
    )
    seam.rotation.set(rot[0], rot[1], rot[2])
    g.add(seam)
  }
  return g
}

function arcLine(points, colorHex, opacity = 0.85) {
  const geo = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p)))
  return new THREE.Line(geo, lineMat(colorHex, opacity))
}

/** 铺在球场地面上的脚步脚印串（点击任意脚印进入 footwork） */
function buildFootworkIcon(modeId, colorHex) {
  const g = new THREE.Group()
  const pickables = []
  const prints = []
  // 相对锚点中心的左右交替脚印，放大展示以便一眼认出是球场上的足迹
  const path = [
    { x: -1.42, z: -0.90, side: 'L', yaw: -2.02 },
    { x: -0.74, z: -0.34, side: 'R', yaw: -2.12 },
    { x: -0.06, z: 0.08, side: 'L', yaw: -2.22 },
    { x: 0.63, z: 0.52, side: 'R', yaw: -2.28 },
    { x: 1.32, z: 0.90, side: 'L', yaw: -2.32 }
  ]
  const pathPts = []
  path.forEach((p, i) => {
    const fp = makeFootprint(colorHex, p.side, 1.7)
    fp.position.set(p.x, 0.032, p.z)
    fp.rotation.y = p.yaw
    g.add(fp)
    prints.push(fp)
    pathPts.push([p.x, 0.024, p.z])
    addHitbox(g, pickables, modeId, [0.62, 0.34, 0.85], [p.x, 0.15, p.z])
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.31, 0.35, 28),
      basic(colorHex, { opacity: 0.55 })
    )
    halo.rotation.x = -Math.PI / 2
    halo.position.set(p.x, 0.02, p.z)
    g.add(halo)
    // 最后一步加一个击球到位光环
    if (i === path.length - 1) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.50, 28),
        basic(0xd9ff00, { opacity: 0.78 })
      )
      ring.rotation.x = -Math.PI / 2
      ring.position.set(p.x + 0.24, 0.028, p.z + 0.20)
      g.add(ring)
    }
  })
  // 移动轨迹线
  g.add(arcLine(pathPts, colorHex, 0.7))

  return {
    group: g,
    pickables,
    labelOffset: [0, 1.15, 0],
    animate(time, hover) {
      prints.forEach((fp, i) => {
        const wave = 0.5 + 0.5 * Math.sin(time * 4.2 - i * 0.75)
        const boost = hover ? 1 : 0.45
        const m = fp.userData.mats
        m.fillMat.opacity = 0.62 + wave * 0.26 * boost + hover * 0.12
        m.edgeMat.opacity = 0.78 + wave * 0.22 * boost
        m.treadMat.opacity = 0.68 + wave * 0.30 * boost
        const s = 1 + (hover ? 0.10 : 0) + wave * 0.04 * boost
        const b = fp.userData.baseScale
        fp.scale.set(b.x * s, b.y * s, b.z * s)
      })
    }
  }
}

/** 开放站位的一对脚印 + 重心转移箭头（铺在球场另一侧） */
function buildStanceIcon(modeId, colorHex) {
  const g = new THREE.Group()
  const pickables = []
  const left = makeFootprint(colorHex, 'L', 1.7)
  const right = makeFootprint(colorHex, 'R', 1.7)
  left.position.set(-0.34, 0.032, -0.02)
  left.rotation.y = Math.PI - 0.42
  right.position.set(0.36, 0.032, 0.04)
  right.rotation.y = Math.PI + 0.48
  g.add(left, right)
  addHitbox(g, pickables, modeId, [0.62, 0.34, 0.82], [-0.34, 0.15, -0.02])
  addHitbox(g, pickables, modeId, [0.62, 0.34, 0.82], [0.36, 0.15, 0.04])

  // 站位轴线与重心箭头（朝球网 +Z）
  g.add(arcLine([[-0.78, 0.025, 0.62], [0.78, 0.025, 0.62]], 0xd9ff00, 0.8))
  g.add(arcLine([[0, 0.025, 0.88], [0, 0.025, -0.62]], 0xd9ff00, 0.8))
  g.add(arcLine([[-0.15, 0.025, -0.42], [0, 0.025, -0.62], [0.15, 0.025, -0.42]], 0xd9ff00, 0.9))
  return {
    group: g,
    pickables,
    labelOffset: [0, 1.15, 0],
    animate(time, hover) {
      const p = 0.5 + 0.5 * Math.sin(time * 3)
      left.userData.mats.fillMat.opacity = right.userData.mats.fillMat.opacity = 0.45 + (hover ? 0.35 : 0.14) * p
    }
  }
}

/** 其余 14 个模块的具象 3D 图标（局部坐标，由锚点定位） */
function buildObjectIcon(modeId, colorHex) {
  const g = new THREE.Group()
  const halo = groundHalo(g, colorHex, 0.52)
  const spin = new THREE.Group()
  spin.position.y = 0.16
  g.add(spin)

  switch (modeId) {
    case 'forehand':
    case 'backhand': {
      const r = makeMiniRacket(colorHex)
      r.rotation.z = modeId === 'forehand' ? -0.55 : 0.55
      spin.add(r)
      const sweep = modeId === 'forehand'
        ? [[-0.45, -0.05, 0], [-0.1, 0.38, 0], [0.42, 0.18, 0]]
        : [[0.45, -0.05, 0], [0.1, 0.38, 0], [-0.42, 0.18, 0]]
      g.add(arcLine(sweep, 0xd9ff00, 0.85))
      break
    }
    case 'serve':
    case 'sliceserve':
    case 'topspinserve': {
      spin.add(makeTennisBall(colorHex, 0.2))
      const trail = modeId === 'topspinserve'
        ? [[-0.5, -0.35, 0], [-0.18, 0.42, 0], [0.12, 0.5, 0], [0.45, -0.28, 0]]
        : modeId === 'sliceserve'
          ? [[-0.5, 0.25, 0], [0, 0.05, 0], [0.5, -0.3, 0]]
          : [[-0.5, -0.2, 0], [0, 0.32, 0], [0.5, -0.12, 0]]
      g.add(arcLine(trail, colorHex, 0.72))
      break
    }
    case 'lab': {
      const r = makeMiniRacket(colorHex, { len: 0.34, wid: 0.23 })
      r.rotation.z = 0.55
      r.position.x = -0.12
      spin.add(r)
      const ball = makeTennisBall(0xd9ff00, 0.13)
      ball.position.set(0.25, 0.22, 0)
      spin.add(ball)
      break
    }
    case 'spin': {
      spin.add(makeTennisBall(colorHex, 0.16))
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.018, 6, 36), basic(colorHex, { opacity: 0.85 }))
      ring.rotation.x = 0.6
      spin.add(ring)
      g.add(arcLine([[0.34, 0.28, 0.18], [0.42, 0.1, 0.26], [0.3, -0.1, 0.2]], 0xd9ff00, 0.95))
      break
    }
    case 'grip': {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8), basic(0x64748b, { opacity: 0.95 }))
      handle.position.y = -0.12
      spin.add(handle)
      for (let i = 0; i < 4; i += 1) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.13, 4, 8), basic(0xf1c27d, { opacity: 0.95 }))
        finger.rotation.z = Math.PI / 2
        finger.position.set(0.02, 0.05 + i * 0.095, 0.04)
        spin.add(finger)
      }
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 4, 8), basic(0xf1c27d, { opacity: 0.95 }))
      thumb.rotation.z = -0.5
      thumb.position.set(-0.12, 0.16, 0.05)
      spin.add(thumb)
      break
    }
    case 'balllab': {
      const ball = makeTennisBall(colorHex, 0.28)
      spin.add(ball)
      const cut = new THREE.Mesh(new THREE.RingGeometry(0.29, 0.32, 32), basic(0xffffff, { opacity: 0.7 }))
      spin.add(cut)
      break
    }
    case 'model': {
      g.add(arcLine([[-0.45, -0.25, 0], [0.45, -0.25, 0]], 0x94a3b8, 0.75))
      g.add(arcLine([[-0.45, -0.25, 0], [-0.45, 0.38, 0]], 0x94a3b8, 0.75))
      g.add(arcLine([[-0.45, -0.23, 0], [-0.2, 0.22, 0], [0.1, 0.3, 0], [0.4, -0.23, 0]], colorHex, 0.95))
      const dot = makeTennisBall(0xd9ff00, 0.07)
      dot.position.set(0.1, 0.3, 0)
      g.add(dot)
      break
    }
    case 'court': {
      const pts = []
      const w = 0.34, h = 0.5
      for (const [x1, z1, x2, z2] of [
        [-w, -h, w, -h], [w, -h, w, h], [w, h, -w, h], [-w, h, -w, -h],
        [-w, 0, w, 0], [-w, -h * 0.45, w, -h * 0.45], [-w, h * 0.45, w, h * 0.45]
      ]) pts.push(x1, z1, 0, x2, z2, 0)
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
      g.add(new THREE.LineSegments(geo, lineMat(colorHex, 0.95)))
      break
    }
    case 'history': {
      const old = makeMiniRacket(colorHex, { len: 0.36, wid: 0.24, handleColor: 0x8b5a2b })
      old.rotation.z = -0.4
      spin.add(old)
      break
    }
    case 'gear': {
      const r = makeMiniRacket(colorHex, { len: 0.34, wid: 0.24 })
      r.rotation.z = 0.35
      r.position.x = -0.08
      spin.add(r)
      g.add(arcLine([[0.22, -0.35, 0], [0.22, 0.35, 0]], 0xe0f8ff, 0.8))
      for (let i = -2; i <= 2; i += 1) {
        g.add(arcLine([[0.17, i * 0.14, 0], [0.27, i * 0.14, 0]], 0xe0f8ff, 0.8))
      }
      break
    }
    case 'matches': {
      const tv = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.04), basic(0x0b1f2c, { opacity: 0.95 }))
      spin.add(tv)
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.32), basic(colorHex, { opacity: 0.45 }))
      screen.position.z = 0.025
      spin.add(screen)
      const play = new THREE.Mesh(new THREE.CircleGeometry(0.1, 3), basic(0xffffff, { opacity: 0.95 }))
      play.rotation.z = -Math.PI / 2
      play.position.z = 0.03
      spin.add(play)
      break
    }
    default: {
      spin.add(makeTennisBall(colorHex, 0.2))
    }
  }

  const pickables = []
  addHitbox(g, pickables, modeId, [1.0, 1.1, 0.8], [0, 0.35, 0])
  return {
    group: g,
    pickables,
    labelOffset: [0, 0.96, 0],
    animate(time, hover) {
      const s = 1 + (hover ? 0.18 : 0) + Math.sin(time * 2 + 0.4) * (hover ? 0.04 : 0.015)
      spin.scale.setScalar(s)
      halo.scale.setScalar(1 + Math.sin(time * 2.4) * 0.06 + hover * 0.18)
      if (hover) spin.rotation.y += 0.012
    }
  }
}

export function buildHubIcon(modeId, colorHex) {
  if (modeId === 'footwork') return buildFootworkIcon(modeId, colorHex)
  if (modeId === 'stance') return buildStanceIcon(modeId, colorHex)
  return buildObjectIcon(modeId, colorHex)
}
