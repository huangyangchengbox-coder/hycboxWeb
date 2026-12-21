import * as THREE from 'three'

/**
 * 拍头轮廓（卵形）：拍尖一侧略宽（egg），喉部一侧略方、底部更平（flat < 1 的超椭圆指数）。
 * 返回逆时针闭合的 Vector2 数组（从拍尖开始），X 沿拍长、Y 沿拍宽。
 */
function headOutline(halfLen, halfWidth, { egg = 0.12, flat = 0.88, steps = 96 } = {}) {
  const pts = []
  let maxY = 0
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2
    const c = Math.cos(t)
    const s = Math.sin(t)
    const e = c >= 0 ? 1 : flat
    const x = halfLen * Math.sign(c) * Math.pow(Math.abs(c), e)
    const y = (1 + egg * c) * Math.sign(s) * Math.pow(Math.abs(s), e)
    pts.push(new THREE.Vector2(x, y))
    if (Math.abs(y) > maxY) maxY = Math.abs(y)
  }
  const k = halfWidth / maxY
  for (const p of pts) p.y *= k
  return pts
}

/**
 * 沿闭合轮廓生成变截面拍框：截面为椭圆（宽度沿轮廓法向，深度沿拍面法线 Z）。
 * 3/9 点最宽、拍尖次之、喉桥最窄，接近真实拍框的梁宽变化。
 * 同时返回内缘轮廓（拍线裁剪用）。
 */
function frameGeometry(outline, halfW, halfD, radial = 8) {
  const n = outline.length
  const pos = new Float32Array(n * radial * 3)
  const idx = []
  const inner = []
  for (let i = 0; i < n; i += 1) {
    const p = outline[i]
    const a = outline[(i - 1 + n) % n]
    const b = outline[(i + 1) % n]
    const tx = b.x - a.x
    const ty = b.y - a.y
    const len = Math.hypot(tx, ty) || 1
    const nx = ty / len
    const ny = -tx / len
    const t = (i / n) * Math.PI * 2
    const s2 = Math.sin(t) ** 2
    const w = halfW * (1 + 0.16 * s2) * (1 - 0.1 * Math.max(0, -Math.cos(t)))
    const d = halfD * (1 + 0.1 * s2)
    inner.push(new THREE.Vector2(p.x - nx * w, p.y - ny * w))
    for (let j = 0; j < radial; j += 1) {
      const phi = (j / radial) * Math.PI * 2
      const o = (i * radial + j) * 3
      pos[o] = p.x + nx * Math.cos(phi) * w
      pos[o + 1] = p.y + ny * Math.cos(phi) * w
      pos[o + 2] = Math.sin(phi) * d
    }
  }
  for (let i = 0; i < n; i += 1) {
    const i2 = (i + 1) % n
    for (let j = 0; j < radial; j += 1) {
      const j2 = (j + 1) % radial
      const a = i * radial + j
      const b = i2 * radial + j
      const c = i2 * radial + j2
      const d = i * radial + j2
      idx.push(a, b, c, a, c, d)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return { geo, inner }
}

/** 直线与内缘多边形的交点范围；alongX=true 表示直线为 y=value（沿拍长方向），否则 x=value。 */
function extentAt(inner, value, alongX) {
  const n = inner.length
  let lo = Infinity
  let hi = -Infinity
  for (let i = 0; i < n; i += 1) {
    const a = inner[i]
    const b = inner[(i + 1) % n]
    const va = alongX ? a.y : a.x
    const vb = alongX ? b.y : b.x
    if ((va - value) * (vb - value) > 0) continue
    const pa = alongX ? a.x : a.y
    const pb = alongX ? b.x : b.y
    if (va === vb) {
      lo = Math.min(lo, pa, pb)
      hi = Math.max(hi, pa, pb)
      continue
    }
    const k = (value - va) / (vb - va)
    const p = pa + (pb - pa) * k
    if (p < lo) lo = p
    if (p > hi) hi = p
  }
  return hi > lo ? [lo, hi] : null
}

/** 拍线：竖线（mains）沿拍长 X、横线（crosses）沿拍宽 Y，端点裁剪到拍框内缘。 */
function stringSegments(inner, mains, crosses) {
  const pts = []
  let minX = Infinity
  let maxX = -Infinity
  let maxY = 0
  for (const p of inner) {
    if (p.x < minX) minX = p.x
    if (p.x > maxX) maxX = p.x
    if (Math.abs(p.y) > maxY) maxY = Math.abs(p.y)
  }
  const spanY = maxY * 2 * 0.94
  for (let i = 0; i < mains; i += 1) {
    const y = -spanY / 2 + (spanY * (i + 0.5)) / mains
    const ext = extentAt(inner, y, true)
    if (ext) pts.push(ext[0], y, 0, ext[1], y, 0)
  }
  const spanX = (maxX - minX) * 0.94
  const cx = (maxX + minX) / 2
  for (let i = 0; i < crosses; i += 1) {
    const x = cx - spanX / 2 + (spanX * (i + 0.5)) / crosses
    const ext = extentAt(inner, x, false)
    if (ext) pts.push(x, ext[0], 0, x, ext[1], 0)
  }
  return pts
}

/** 两点之间的锥形杆（拍喉）：from 端半径 rFrom、to 端半径 rTo，Z 向可压扁。 */
function beamBetween(from, to, rFrom, rTo, zScale, material, track) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  const geo = track(new THREE.CylinderGeometry(rTo, rFrom, len, 8))
  geo.scale(1, 1, zScale)
  const mesh = new THREE.Mesh(geo, material)
  mesh.position.set((from.x + to.x) / 2, (from.y + to.y) / 2, 0)
  mesh.rotation.z = Math.atan2(-dx, dy)
  return mesh
}

/** 八棱柱（拍柄 / 底盖 / 收口胶带）：棱面正对 ±Z / ±Y，轴向 +X。 */
function octPrism(rHead, rButt, len, material, track) {
  const geo = track(new THREE.CylinderGeometry(rHead, rButt, len, 8))
  geo.rotateY(Math.PI / 8)
  const mesh = new THREE.Mesh(geo, material)
  mesh.rotation.z = -Math.PI / 2
  return mesh
}

/**
 * 参数化球拍（常见现代拍造型）。1 单位 = 1 米，真实拍长约 68–69 cm。
 * headArea 用平方英寸（95–110），pattern 是 [竖线, 横线] 条数。
 * 原点在拍柄末端，拍身沿 +X 延伸，拍面在 XY 平面、法线朝 Z。
 */
export function buildRacket({
  headArea = 100,
  pattern = [16, 19],
  frameColor = 0x14212e,
  accent = 0xd8f34a,
  thickness = 0.022,
  length = 0.685,
  showSweet = false,
  lite = false
} = {}) {
  const group = new THREE.Group()
  const disposables = []
  const track = (item) => {
    disposables.push(item)
    return item
  }

  // 拍头尺寸：长轴沿拍长（X）≈1.17、短轴沿拍宽（Y）≈0.93
  const inches = Math.sqrt(headArea / Math.PI)
  const halfLen = inches * 0.0254 * 1.17
  const halfWidth = inches * 0.0254 * 0.93
  const hoopCenter = length - halfLen
  const halfW = thickness / 2
  const halfD = halfW * 0.95

  const frameMat = track(lite
    ? new THREE.MeshStandardMaterial({ color: frameColor, metalness: 0.6, roughness: 0.3 })
    : new THREE.MeshPhysicalMaterial({
      color: frameColor,
      metalness: 0.72,
      roughness: 0.18,
      clearcoat: 0.35,          // MeshPhysicalMaterial 才支持 clearcoat
      clearcoatRoughness: 0.12
    }))
  const accentMat = track(new THREE.MeshStandardMaterial({
    color: accent,
    metalness: 0.28,
    roughness: 0.24,
    emissive: accent,
    emissiveIntensity: 0.05
  }))
  const gripMat = track(new THREE.MeshStandardMaterial({
    color: 0x2b2f36,
    roughness: 0.86,
    metalness: 0.02
  }))
  // ★ 拍线保持 LineBasicMaterial（LineSegments 只能用 Line 材质），
  // 但 opacity 改回 1（真实拍线不是透明的），颜色用略带米白的真丝色
  const stringMat = track(new THREE.LineBasicMaterial({ color: 0xf7f4e8, transparent: false }))

  // —— 拍柄：底盖 + 八棱握把 + 收口胶带 ——
  const handleLen = Math.min(0.215, Math.max(0.16, length * 0.29))
  const buttLen = 0.014
  const butt = octPrism(0.0165, 0.018, buttLen, gripMat, track)
  butt.position.x = buttLen / 2
  group.add(butt)
  const gripBodyLen = handleLen - buttLen
  const grip = octPrism(0.0152, 0.0158, gripBodyLen, gripMat, track)
  grip.position.x = buttLen + gripBodyLen / 2
  group.add(grip)
  const tape = octPrism(0.0162, 0.0162, 0.014, accentMat, track)
  tape.position.x = handleLen - 0.007
  group.add(tape)

  // —— 拍喉：喉座 + 两根分叉的喉杆（开放式 V 形喉）——
  const throatBlock = octPrism(0.0125, 0.015, 0.05, accentMat, track)
  throatBlock.position.x = handleLen + 0.02
  group.add(throatBlock)

  const outline = headOutline(halfLen, halfWidth)
  const { geo: frameGeo, inner } = frameGeometry(outline, halfW, halfD)
  const hoopGroup = new THREE.Group()
  hoopGroup.position.x = hoopCenter
  group.add(hoopGroup)
  hoopGroup.add(new THREE.Mesh(track(frameGeo), frameMat))

  const attach = outline[Math.round(((Math.PI - 0.62) / (Math.PI * 2)) * outline.length) % outline.length]
  for (const side of [-1, 1]) {
    group.add(beamBetween(
      new THREE.Vector2(handleLen + 0.028, side * 0.0055),
      new THREE.Vector2(hoopCenter + attach.x, side * attach.y),
      halfW * 0.92,
      halfW * 0.8,
      1.12,
      frameMat,
      track
    ))
  }

  // —— 拍线 ——
  const [mains, crosses] = pattern
  const stringGeo = track(new THREE.BufferGeometry())
  stringGeo.setAttribute('position', new THREE.Float32BufferAttribute(stringSegments(inner, mains, crosses), 3))
  const strings = new THREE.LineSegments(stringGeo, stringMat)
  hoopGroup.add(strings)

  // —— 甜区（略偏向拍尖）——
  const sweetOffset = halfLen * 0.06
  const sweet = new THREE.Mesh(
    track(new THREE.CircleGeometry(1, 48)),
    track(new THREE.MeshStandardMaterial({
      color: 0xd8f34a,
      emissive: 0xd8f34a,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.4,
      metalness: 0.1
    }))
  )
  sweet.scale.set(halfLen * 0.34, halfWidth * 0.38, 1)
  sweet.position.set(sweetOffset, 0, 0)
  sweet.visible = showSweet
  hoopGroup.add(sweet)

  const sweetSpot = new THREE.Object3D()
  sweetSpot.position.set(sweetOffset, 0, 0)
  hoopGroup.add(sweetSpot)

  return {
    group,
    strings,
    hoopGroup,
    sweet,
    sweetSpot,
    sweetOffset,
    head: { rx: halfLen, ry: halfWidth },
    length,
    hoopCenter,
    setPocket(z) {
      strings.position.z = z
      const stretch = 1 + Math.abs(z) * 1.8
      strings.scale.set(stretch, stretch, 1)
    },
    setSweet(on) {
      sweet.visible = on
    },
    dispose() {
      disposables.forEach((item) => item.dispose())
      group.removeFromParent()
    }
  }
}

/** 甜区偏移造成的出球速度损失（教学示意口径，8 cm 内基本无损）。 */
export function sweetSpotFactor(offsetMeters, headRx = 0.11) {
  const k = Math.min(1, offsetMeters / (headRx * 1.05))
  return Math.max(0.42, 1 - 0.62 * k * k)
}
