/**
 * 七大洲 + 四大洋的简化地理轮廓（经纬度点集）。
 *
 * 这是动物世界与知识地理的唯一轮廓数据源：
 *   1. 地球贴图（WildlifeScene.earthTexture）把它投影成球面地图；
 *   2. 动物园园区（zooEnclosure.buildEnclosure）把它挤出成 3D 地面与围栏。
 *
 * 坐标为 [经度, 纬度]，单位度。轮廓是教学示意，不追求海岸线精度。
 * 点集按顺时针排列，首尾闭合。
 */

export const REGION_OUTLINES = {
  asia: {
    kind: 'continent',
    name: '亚洲',
    label: [100, 45],
    points: [
      [45, 60], [58, 70], [72, 73], [88, 76], [105, 77], [122, 73], [140, 72],
      [155, 69], [170, 62], [178, 65], [165, 60], [162, 54], [155, 50], [142, 45],
      [135, 43], [130, 42], [126, 40], [122, 32], [120, 25], [112, 22], [108, 21],
      [106, 12], [103, 1], [100, 6], [98, 9], [96, 16], [92, 21], [89, 22], [86, 21],
      [80, 16], [78, 9], [76, 10], [73, 17], [70, 22], [67, 24], [61, 25], [57, 26],
      [52, 29], [48, 30], [44, 13], [39, 21], [35, 28], [35, 36], [42, 41], [48, 45],
      [48, 53], [45, 60]
    ]
  },
  africa: {
    kind: 'continent',
    name: '非洲',
    label: [20, 5],
    points: [
      [-17, 21], [-16, 28], [-9, 31], [-6, 36], [0, 36], [10, 37], [19, 31], [25, 32],
      [30, 31], [33, 31], [35, 24], [38, 18], [43, 12], [48, 11], [51, 11], [48, 3],
      [42, -2], [40, -10], [35, -19], [33, -26], [28, -33], [22, -34], [17, -28],
      [12, -18], [9, -1], [12, 5], [9, 4], [4, 6], [-4, 5], [-9, 4], [-14, 10],
      [-17, 15], [-17, 21]
    ]
  },
  europe: {
    kind: 'continent',
    name: '欧洲',
    label: [18, 52],
    points: [
      [-9, 43], [-9, 37], [-6, 36], [0, 39], [4, 43], [9, 44], [13, 45], [19, 42],
      [16, 38], [19, 40], [24, 38], [27, 41], [33, 41], [38, 45], [44, 44], [50, 46],
      [58, 50], [62, 57], [58, 66], [44, 70], [30, 70], [20, 70], [12, 66], [6, 62],
      [8, 58], [4, 53], [0, 50], [-5, 49], [-8, 54], [-6, 58], [-2, 60], [3, 60],
      [-2, 58], [-5, 55], [-2, 52]
    ]
  },
  'north-america': {
    kind: 'continent',
    name: '北美洲',
    label: [-100, 45],
    points: [
      [-166, 66], [-156, 71], [-140, 70], [-125, 70], [-105, 70], [-90, 72], [-80, 68],
      [-78, 60], [-68, 58], [-56, 52], [-66, 45], [-70, 42], [-74, 39], [-76, 35],
      [-81, 25], [-84, 30], [-90, 29], [-95, 29], [-97, 26], [-93, 19], [-99, 16],
      [-104, 19], [-110, 24], [-114, 30], [-121, 35], [-124, 41], [-124, 48],
      [-131, 54], [-140, 60], [-152, 59], [-165, 62], [-166, 66]
    ]
  },
  'south-america': {
    kind: 'continent',
    name: '南美洲',
    label: [-60, -15],
    points: [
      [-81, -4], [-80, 2], [-76, 8], [-71, 12], [-62, 10], [-52, 5], [-50, 0],
      [-44, -2], [-38, -5], [-35, -8], [-39, -14], [-40, -20], [-48, -25], [-53, -32],
      [-57, -35], [-62, -39], [-65, -43], [-68, -50], [-72, -53], [-74, -45],
      [-73, -38], [-71, -30], [-70, -20], [-76, -14], [-79, -6], [-81, -4]
    ]
  },
  oceania: {
    kind: 'continent',
    name: '大洋洲',
    label: [134, -25],
    points: [
      [114, -22], [113, -26], [115, -34], [120, -34], [129, -32], [134, -32],
      [136, -35], [138, -34], [141, -38], [146, -39], [150, -37], [153, -31],
      [153, -25], [146, -19], [142, -11], [137, -12], [131, -12], [129, -15],
      [125, -14], [121, -19], [114, -22]
    ],
    // 附属岛屿：主岛之外的零散陆地，同样投影成地面
    islands: [
      { points: [[166, -46], [174, -41], [178, -37], [175, -40], [168, -44], [166, -46]] },
      { points: [[172, -41], [174, -46], [168, -47], [166, -44], [172, -41]] }
    ]
  },
  antarctica: {
    kind: 'continent',
    name: '南极洲',
    label: [0, -80],
    points: [
      [-180, -78], [-150, -77], [-120, -74], [-90, -73], [-60, -70], [-30, -70],
      [0, -69], [30, -69], [60, -67], [90, -66], [120, -66], [150, -70], [180, -78],
      [150, -85], [90, -87], [30, -86], [-30, -85], [-90, -84], [-150, -84], [-180, -78]
    ]
  },
  pacific: {
    kind: 'ocean',
    name: '太平洋',
    label: [-140, 0],
    // 地球贴图上的海域标注（与 3D 池子轮廓解耦：池子居中，海域按真实位置）
    sea: { cx: -140, cy: 0, rx: 68, ry: 42 },
    pin: [-140, 0],
    points: [
      [-60, 55], [-30, 60], [10, 62], [50, 58], [80, 50], [95, 35], [100, 15],
      [92, -10], [70, -32], [40, -45], [5, -48], [-30, -40], [-55, -25], [-70, -5],
      [-75, 20], [-70, 40], [-60, 55]
    ]
  },
  atlantic: {
    kind: 'ocean',
    name: '大西洋',
    label: [-30, 10],
    sea: { cx: -30, cy: 12, rx: 40, ry: 55 },
    pin: [-32, 20],
    points: [
      [-70, 60], [-40, 65], [-10, 62], [10, 55], [25, 45], [30, 30], [22, 12],
      [12, -5], [2, -20], [-12, -35], [-30, -48], [-45, -40], [-58, -25], [-65, -5],
      [-70, 15], [-75, 35], [-70, 60]
    ]
  },
  indian: {
    kind: 'ocean',
    name: '印度洋',
    label: [75, -20],
    sea: { cx: 75, cy: -18, rx: 45, ry: 32 },
    pin: [75, -22],
    points: [
      [40, 20], [60, 25], [80, 20], [95, 8], [100, -8], [92, -25], [78, -38],
      [60, -42], [45, -35], [35, -22], [30, -5], [33, 10], [40, 20]
    ]
  },
  arctic: {
    kind: 'ocean',
    name: '北冰洋',
    label: [0, 74],
    sea: { cx: 0, cy: 76, rx: 105, ry: 16 },
    pin: [0, 78],
    points: [
      [-80, 72], [-40, 76], [0, 78], [40, 76], [80, 72], [60, 66], [20, 64],
      [-20, 64], [-60, 66], [-80, 72]
    ]
  }
}

/** 等距圆柱投影：经度 → 画布 x，纬度 → 画布 y（0 在北）。 */
export function projectToCanvas(lon, lat, width, height) {
  return [((lon + 180) / 360) * width, ((90 - lat) / 180) * height]
}

/**
 * 把海岸线的尖角与深凹口收一收，让园区轮廓饱满、铺得开。
 *
 * 只用于 3D 园区（outlineToLocal 的唯一调用点），不动地球贴图上的示意轮廓：
 *   1. 相对质心的半径夹到 [0.74, 1.17] × 平均半径 —— 外凸缩回、深凹填平；
 *   2. 和相邻点做一次轻度平均，磨掉锯齿；
 *   3. 洲际走向、半岛的大方向仍在，只是不再瘦长扭曲。
 *
 * @param {number[][]} points 经纬度点集
 * @returns {number[][]} 收整后的点集
 */
function regularizeOutline(points) {
  const n = points.length
  if (n < 6) return points
  let cx = 0
  let cy = 0
  for (const [lon, lat] of points) { cx += lon; cy += lat }
  cx /= n
  cy /= n

  const radii = points.map(([lon, lat]) => Math.hypot(lon - cx, lat - cy))
  const mean = radii.reduce((a, b) => a + b, 0) / n || 1
  const lo = mean * 0.74
  const hi = mean * 1.17

  const clamped = points.map(([lon, lat], i) => {
    const r = radii[i] || 1
    const target = Math.min(hi, Math.max(lo, r))
    const k = target / r
    return [cx + (lon - cx) * k, cy + (lat - cy) * k]
  })

  // 首尾是同一个点，平滑时用环形索引会让起点被「自己」拉住，最后再把末点同步回来
  return clamped.map(([lon, lat], i) => {
    const a = clamped[(i - 1 + n) % n]
    const b = clamped[(i + 1) % n]
    return [lon * 0.64 + (a[0] + b[0]) * 0.18, lat * 0.64 + (a[1] + b[1]) * 0.18]
  })
}

/**
 * 把经纬度轮廓投影成局部平面坐标（x 向东，z 向南）。
 * 普通区域保持真实纵横比（1 度经度与 1 度纬度等长）；
 * 极地这类经度跨度远大于纬度的区域会塌成细条，短边按比例拉伸到 maxRatio 以内，
 * 否则园区里放不下动物（scatterInside 会因 minEdge 过滤而返回空）。
 *
 * 园区不是地图：先做一次轮廓收整（尖角/凹口变缓），再做归一化，保证每个洲都能铺满画面。
 *
 * @param {number[][]} points 经纬度点集
 * @param {number} targetSize 目标最长边长度
 * @param {number} maxRatio 园区允许的最大长宽比
 * @returns {{ poly: number[][], width: number, depth: number, scale: number }}
 */
export function outlineToLocal(points, targetSize = 14, maxRatio = 2.6) {
  const shaped = regularizeOutline(points)
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const [lon, lat] of shaped) {
    if (lon < minX) minX = lon
    if (lon > maxX) maxX = lon
    if (lat < minY) minY = lat
    if (lat > maxY) maxY = lat
  }
  const spanX = Math.max(maxX - minX, 0.001)
  const spanY = Math.max(maxY - minY, 0.001)
  const scale = targetSize / Math.max(spanX, spanY)
  // 只拉伸短边，长边仍是 targetSize；ratio 已合格的区域不受影响
  const xScale = spanY > spanX * maxRatio ? spanY / (spanX * maxRatio) : 1
  const zScale = spanX > spanY * maxRatio ? spanX / (spanY * maxRatio) : 1
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const poly = shaped.map(([lon, lat]) => [(lon - cx) * scale * xScale, -(lat - cy) * scale * zScale])
  return {
    poly,
    width: spanX * scale * xScale,
    depth: spanY * scale * zScale,
    scale
  }
}

/** 射线法判定点是否落在多边形内部。 */
export function pointInPolygon(x, z, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [xi, zi] = poly[i]
    const [xj, zj] = poly[j]
    const hit = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + Number.EPSILON) + xi
    if (hit) inside = !inside
  }
  return inside
}

/** 点到多边形边界的最短距离。 */
export function distanceToEdge(x, z, poly) {
  let best = Infinity
  for (let i = 0; i < poly.length; i += 1) {
    const [x1, z1] = poly[i]
    const [x2, z2] = poly[(i + 1) % poly.length]
    const dx = x2 - x1
    const dz = z2 - z1
    const len2 = dx * dx + dz * dz
    let t = len2 > 0 ? ((x - x1) * dx + (z - z1) * dz) / len2 : 0
    t = Math.max(0, Math.min(1, t))
    const px = x1 + t * dx
    const pz = z1 + t * dz
    const d = Math.hypot(x - px, z - pz)
    if (d < best) best = d
  }
  return best
}

/**
 * 在轮廓内部均匀撒点，用于摆放动物或地形。
 * minEdge / maxEdge 按「离边界的距离」筛选：动物放内侧、地形贴外圈。
 * 返回 [{ x, z }]，均落在多边形内，并按到中心的距离从近到远排序。
 */
export function scatterInside(poly, count, options = {}) {
  const { margin = 1.4, seed = 1, minEdge = 0, maxEdge = Infinity, avoid = [] } = options
  // 避让圆：山体、树林这类占地的地形块，动物不能站进去（否则会埋在山里只露个头）
  const blocked = (x, z) => avoid.some((c) => Math.hypot(c.x - x, c.z - z) < c.r)
  const xs = poly.map((p) => p[0])
  const zs = poly.map((p) => p[1])
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minZ = Math.min(...zs)
  const maxZ = Math.max(...zs)
  const cx = (minX + maxX) / 2
  const cz = (minZ + maxZ) / 2

  let rand = seed
  const random = () => {
    rand = (rand * 9301 + 49297) % 233280
    return rand / 233280
  }

  const picks = []
  const wanted = Math.max(count, 1)
  let guard = 0
  while (picks.length < wanted && guard < wanted * 300) {
    guard += 1
    const x = minX + random() * (maxX - minX)
    const z = minZ + random() * (maxZ - minZ)
    if (!pointInPolygon(x, z, poly)) continue
    const edge = distanceToEdge(x, z, poly)
    if (edge < minEdge || edge > maxEdge) continue
    if (blocked(x, z)) continue
    if (picks.some((p) => Math.hypot(p.x - x, p.z - z) < margin)) continue
    picks.push({ x, z })
  }

  // 采样不足时放宽间距再试一轮
  if (picks.length < wanted) {
    guard = 0
    while (picks.length < wanted && guard < wanted * 460) {
      guard += 1
      const x = minX + random() * (maxX - minX)
      const z = minZ + random() * (maxZ - minZ)
      if (!pointInPolygon(x, z, poly)) continue
      const edge = distanceToEdge(x, z, poly)
      if (edge < minEdge || edge > maxEdge) continue
      if (blocked(x, z)) continue
      if (picks.some((p) => Math.hypot(p.x - x, p.z - z) < margin * 0.5)) continue
      picks.push({ x, z })
    }
  }

  return picks.sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))
}

/** 轮廓的边界长度（用于围栏立柱数量）。 */
export function outlinePerimeter(poly) {
  let sum = 0
  for (let i = 0; i < poly.length; i += 1) {
    const [x1, z1] = poly[i]
    const [x2, z2] = poly[(i + 1) % poly.length]
    sum += Math.hypot(x2 - x1, z2 - z1)
  }
  return sum
}
