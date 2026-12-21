import * as THREE from 'three'
import { BALL } from './physics.js'

/** 程序化生成毛毡 bumpMap：网格底纹 + 随机小毛点 + 互锁缝线暗纹。 */
function buildFeltBumpTexture(radius = 64) {
  const size = radius * 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  // 底：中灰
  ctx.fillStyle = '#666'
  ctx.fillRect(0, 0, size, size)
  // 随机毛点（用噪点模拟毛毡纤维）
  const rng = Math.random
  for (let i = 0; i < size * size * 0.025; i += 1) {
    const x = rng() * size
    const y = rng() * size
    const shade = 90 + rng() * 80
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`
    ctx.fillRect(x, y, 1.4, 1.4)
  }
  // 细网格（球拍纤维经纬线的感觉）
  ctx.strokeStyle = '#777'
  ctx.lineWidth = 1
  for (let i = 0; i < size; i += 8) {
    ctx.beginPath()
    ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke()
  }
  // 中心一条缝线（从 -X 极到 +X 极的弧形）
  ctx.strokeStyle = '#999'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(size * 0.02, size * 0.5)
  ctx.bezierCurveTo(size * 0.2, size * 0.2, size * 0.55, size * 0.8, size * 0.98, size * 0.5)
  ctx.stroke()

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.LinearSRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** 程序化生成缝线 bumpMap（两条互锁弧形，模拟真实网球缝线）。 */
function buildSeamBumpTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, size, size)
  // 两条互锁的弧形
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.moveTo(size * 0.1, size * 0.5)
  ctx.bezierCurveTo(size * 0.3, size * 0.2, size * 0.7, size * 0.8, size * 0.9, size * 0.5)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(size * 0.1, size * 0.5)
  ctx.bezierCurveTo(size * 0.3, size * 0.8, size * 0.7, size * 0.2, size * 0.9, size * 0.5)
  ctx.stroke()
  // 缝线的交叉点（真实网球缝线是双线互锁）
  ctx.fillStyle = '#fff'
  for (let i = 20; i < size; i += 12) {
    ctx.fillRect(i, size * 0.5 - 3, 6, 6)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.LinearSRGBColorSpace
  return tex
}

// 模块级纹理缓存：毛毡 / 缝线 bumpMap 只生成一次，所有球共享（避免切模式重建 16 次 canvas 纹理）
let _feltBumpCache = null
let _seamBumpCache = null
function getFeltBumpTexture() {
  if (!_feltBumpCache) {
    _feltBumpCache = buildFeltBumpTexture(64)
    _feltBumpCache.userData.shared = true
  }
  return _feltBumpCache
}
function getSeamBumpTexture() {
  if (!_seamBumpCache) {
    _seamBumpCache = buildSeamBumpTexture()
    _seamBumpCache.userData.shared = true
  }
  return _seamBumpCache
}

// 缝线几何体缓存：只依赖半径，多个球 / 多次切模式复用（shared，不随单个球释放）
const _seamGeoCache = new Map()

/**
 * 标准网球单条闭合缝线：球面上按纬度摆动 2 个周期的闭合曲线（把球面分成两个全等瓣）。
 * 采样后生成 CatmullRom 闭合曲线，再用 TubeGeometry 贴合球面（略高于表面 0.2%）。
 */
function seamGeometry(radius) {
  const key = radius.toFixed(4)
  let geo = _seamGeoCache.get(key)
  if (geo) return geo
  const samples = 160
  const pts = []
  const tilt = 0.62
  for (let i = 0; i < samples; i += 1) {
    const t = (i / samples) * Math.PI * 2
    const lat = Math.sin(t * 2) * tilt
    const lon = t
    const cosLat = Math.cos(lat)
    const r = radius * 1.002
    pts.push(new THREE.Vector3(
      r * cosLat * Math.cos(lon),
      r * Math.sin(lat),
      r * cosLat * Math.sin(lon)
    ))
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal')
  geo = new THREE.TubeGeometry(curve, 160, radius * 0.034, 8, true)
  geo.userData.shared = true
  _seamGeoCache.set(key, geo)
  return geo
}

/** 带缝线的网球，返回 { group, mesh, dispose, setColor }。 */
export function buildBall({ radius = BALL.visualRadius, color = 0xd9ff00, seam = 0xf7ffe6 } = {}) {
  const group = new THREE.Group()

  // ★ 毛毡 bumpMap（球主体）：共享缓存纹理
  const feltBump = getFeltBumpTexture()
  const geo = new THREE.SphereGeometry(radius, 32, 24)
  // 毛毡质感：MeshPhysicalMaterial + sheen 模拟绒毛逆光泛白
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.88,      // 真实毛毡非常粗糙
    metalness: 0,          // 织物，不是金属
    sheen: 0.6,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(0xf4ffcc),
    bumpMap: feltBump,
    bumpScale: 0.012
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)

  // ★ 缝线：单条闭合缝线管，挂在球体 mesh 下随球自转（共享缓存纹理与几何体）
  const seamBump = getSeamBumpTexture()
  const seamGeo = seamGeometry(radius)
  const seamMat = new THREE.MeshStandardMaterial({
    color: seam,
    roughness: 0.6,
    metalness: 0.1,
    bumpMap: seamBump,
    bumpScale: 0.004
  })
  const seamMesh = new THREE.Mesh(seamGeo, seamMat)
  mesh.add(seamMesh)

  return {
    group,
    mesh,
    radius,
    setColor(value) {
      mat.color.setHex(value)
    },
    dispose() {
      geo.dispose()
      mat.dispose()
      // feltBump / seamBump / seamGeo 是模块级共享缓存，不随单个球 dispose
      seamMat.dispose()
      group.removeFromParent()
    }
  }
}

/** 地面投影圆斑。 */
export function buildBlob(radius = BALL.visualRadius * 1.15) {
  const geo = new THREE.CircleGeometry(radius, 20)
  const mat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.012
  return {
    mesh,
    update(x, y, z) {
      mesh.position.set(x, 0.012, z)
      const k = Math.max(0.4, Math.min(1.25, 1.25 - y * 0.12))
      mesh.scale.setScalar(k)
      mat.opacity = 0.34 * k
    },
    dispose() {
      geo.dispose()
      mat.dispose()
      mesh.removeFromParent()
    }
  }
}

/** 一条按时间生长的轨迹线。 */
export function buildTrail({ max = 420, color = 0xeaff66, opacity = 0.72, width = 1 } = {}) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3))
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  const line = new THREE.Line(geo, mat)
  line.frustumCulled = false
  line.linewidth = width

  return {
    line,
    /** 用轨迹点数组填充；start 为起点偏移，避免调用方每帧 slice 出新数组。 */
    fill(points, index, start = 0) {
      const attr = geo.attributes.position
      const count = Math.min(index + 1, max, points.length - start)
      for (let i = 0; i < count; i += 1) {
        const point = points[i + start]
        attr.setXYZ(i, point.x, point.y, point.z)
      }
      attr.needsUpdate = true
      geo.setDrawRange(0, Math.max(0, count))
    },
    clear() {
      geo.setDrawRange(0, 0)
    },
    dispose() {
      geo.dispose()
      mat.dispose()
      line.removeFromParent()
    }
  }
}

/** 落地 / 击球光环。 */
export function buildRings(count = 6, inner = 0.08, outer = 0.16) {
  const rings = []
  for (let i = 0; i < count; i += 1) {
    const geo = new THREE.RingGeometry(inner, outer, 32)
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      // 透明面不写深度，避免裁掉环后面的球 / 轨迹线
      depthWrite: false
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.visible = false
    rings.push({ mesh, geo, mat })
  }

  return {
    meshes: rings.map((item) => item.mesh),
    reset() {
      rings.forEach((item) => {
        item.mesh.visible = false
      })
    },
    /** k 为整体尺寸系数（近距离视角钳制用），默认 1 不影响远景。 */
    show(slot, { x, y, z, vertical, color, p, max, k = 1 }) {
      const item = rings[slot]
      if (!item) return
      item.mesh.visible = true
      item.mesh.position.set(x, y, z)
      item.mesh.rotation.set(vertical ? 0 : -Math.PI / 2, 0, 0)
      item.mesh.scale.setScalar(k * (1 + p * max))
      item.mat.color.setHex(color)
      item.mat.opacity = (1 - p) * 0.8
    },
    dispose() {
      rings.forEach((item) => {
        item.geo.dispose()
        item.mat.dispose()
        item.mesh.removeFromParent()
      })
    }
  }
}
