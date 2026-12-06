/**
 * 昆虫「正在做的事」所需的场景道具：花丛、食物碎屑、叶片、蛛网、草丛、倒木。
 *
 * 这些道具和昆虫共用一套积木语言（flatShading + 纯色），尺寸按园区昆虫的
 * 视觉比例设定（昆虫模型归一化高度 1.0，道具约 0.5~1.8 高）。
 *
 * 几何 / 材质全部进共享缓存，并在 ZooScene 里标记 fromCreatureCache，
 * 避免切换园区时被 dispose 掉导致下次进场材质失效。
 */
import * as THREE from 'three'

const geoCache = new Map()
const matCache = new Map()

function boxGeo(w, h, d) {
  const key = `${w}|${h}|${d}`
  let g = geoCache.get(key)
  if (!g) {
    g = new THREE.BoxGeometry(w, h, d)
    g.userData.shared = true
    geoCache.set(key, g)
  }
  return g
}

function mat(color, opts = {}) {
  const key = `${color}|${opts.opacity ?? 1}`
  let m = matCache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.72,
      metalness: 0,
      flatShading: true,
      transparent: opts.opacity !== undefined,
      opacity: opts.opacity ?? 1
    })
    m.userData.sharedCoat = true
    matCache.set(key, m)
  }
  return m
}

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(boxGeo(w, h, d), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function sphere(r, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const key = `s|${r}`
  let g = geoCache.get(key)
  if (!g) {
    g = new THREE.SphereGeometry(r, 10, 8)
    g.userData.shared = true
    geoCache.set(key, g)
  }
  const mesh = new THREE.Mesh(g, material)
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  mesh.castShadow = true
  return mesh
}

/** 单朵花：茎 + 两片叶 + 五瓣花冠 + 花心。底部对齐 y=0。 */
export function flowerProp(petalColor = '#ff7a9a', coreColor = '#ffd166') {
  const g = new THREE.Group()
  const stem = mat('#4a8a3a')
  g.add(box(0.09, 1.15, 0.09, stem, 0, 0.575, 0))
  ;[1, -1].forEach((s) => {
    const leaf = box(0.42, 0.06, 0.2, stem, s * 0.2, 0.62, 0.02)
    leaf.rotation.z = s * 0.5
    g.add(leaf)
  })
  const petal = mat(petalColor)
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2
    const p = box(0.3, 0.07, 0.2, petal, Math.cos(a) * 0.2, 1.18, Math.sin(a) * 0.2)
    p.rotation.y = -a
    p.rotation.z = Math.cos(a) * 0.16
    g.add(p)
  }
  g.add(sphere(0.14, mat(coreColor), 0, 1.22, 0, 1, 0.7, 1))
  return g
}

/** 花丛：三朵花高低错落，用于蝴蝶 / 蜜蜂的采蜜点。 */
export function flowerClusterProp(petalColor = '#ff7a9a', coreColor = '#ffd166') {
  const g = new THREE.Group()
  const spots = [[0, 0, 0, 1], [0.55, 0, 0.35, 0.82], [-0.45, 0, 0.3, 0.72]]
  spots.forEach(([x, z, dz, k], i) => {
    const f = flowerProp(i === 1 ? '#ffd166' : petalColor, coreColor)
    f.position.set(x, 0, z + dz)
    f.scale.setScalar(k)
    g.add(f)
  })
  // 底部一丛贴地绿叶，别让花茎像插在空中。
  // 用几片交错的叶子而不是一整块方板——方板看着像花盆，叶子才像草地里的花丛。
  const leafDark = mat('#3f7a30')
  const leafLight = mat('#569a3c')
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.3
    const pad = box(0.42, 0.08, 0.26, i % 2 ? leafDark : leafLight, Math.cos(a) * 0.3, 0.06 + (i % 3) * 0.02, Math.sin(a) * 0.26 + 0.08)
    pad.rotation.y = a
    pad.rotation.z = Math.cos(a) * 0.12
    g.add(pad)
  }
  return g
}

/**
 * 食物碎屑：几块浅棕色碎屑 + 一片菜叶，蚂蚁搬运的目标。
 *
 * 碎屑刻意做得比蚂蚁小一圈：俯视时如果碎屑太大，会把围成一圈的蚂蚁整个盖住，
 * 看上去只剩「一堆积木」；小一点、亮一点，反而能和深色蚂蚁形成对比。
 */
export function foodCrumbProp() {
  const g = new THREE.Group()
  const crumb = mat('#c9a06a')
  const dark = mat('#a8763e')
  const leaf = mat('#6aa83a')
  g.add(box(0.34, 0.18, 0.28, crumb, 0, 0.09, 0))
  g.add(box(0.22, 0.15, 0.2, dark, 0.2, 0.075, 0.1))
  g.add(box(0.2, 0.13, 0.22, crumb, -0.18, 0.065, -0.08))
  g.add(box(0.16, 0.12, 0.16, dark, 0.02, 0.22, -0.04))
  const blade = box(0.4, 0.05, 0.24, leaf, 0.04, 0.06, 0.24)
  blade.rotation.y = 0.5
  g.add(blade)
  return g
}

/** 叶片：毛毛虫 / 瓢虫的落脚点，被啃出几个缺口。 */
export function leafProp(color = '#5a9a3a') {
  const g = new THREE.Group()
  const leaf = mat(color)
  g.add(box(1.0, 0.07, 0.62, leaf, 0, 0.04, 0))
  g.add(box(0.9, 0.09, 0.06, mat('#3a6a24'), 0, 0.07, 0))
  // 缺口：用深色小方块压在叶缘，视觉上像被啃掉
  ;[[0.34, 0.24], [-0.3, -0.2]].forEach(([x, z]) => {
    g.add(box(0.18, 0.1, 0.16, mat('#2e5a1e'), x, 0.06, z))
  })
  return g
}

/**
 * 蛛网：放射状丝 + 两圈环形丝。
 *
 * 园区的机位偏俯视，竖直的圆网在画面上会被压成一条线、几乎看不见，
 * 所以这里做成「铺在地面的一层片状网」——俯视时是个完整的网形，
 * 蜘蛛正好趴在网心，一眼就能读出「蜘蛛在守网」。
 */
export function webProp(radius = 0.95) {
  const g = new THREE.Group()
  const silk = mat('#eef4f6', { opacity: 0.55, roughness: 0.95 })
  const spokes = 8
  for (let i = 0; i < spokes; i += 1) {
    const a = (i / spokes) * Math.PI * 2
    const spoke = box(radius, 0.03, 0.03, silk, Math.cos(a) * radius * 0.5, 0.02, Math.sin(a) * radius * 0.5)
    // 让长边沿辐条方向：绕 Y 转 -a 后局部 +X 指向 (cos a, 0, sin a)
    spoke.rotation.y = -a
    g.add(spoke)
  }
  ;[0.45, 0.8].forEach((k) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * k, 0.022, 4, 20), silk)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.02
    ring.castShadow = false
    g.add(ring)
  })
  // 几根往外拉的地锚丝，让网看起来是绷在草茎之间而不是浮在地上
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    const anchor = box(radius * 0.55, 0.025, 0.025, silk, Math.cos(a) * radius * 1.2, 0.02, Math.sin(a) * radius * 1.2)
    anchor.rotation.y = -a
    g.add(anchor)
  }
  return g
}

/** 草丛：几片斜插的草叶 + 贴地的一圈枯叶，蚱蜢的活动区。 */
export function grassTuftProp(color = '#7fb03a') {
  const g = new THREE.Group()
  const alt = mat('#5a8a28')
  const dry = mat('#9aa24a')
  for (let i = 0; i < 9; i += 1) {
    const h = 0.6 + (i % 4) * 0.22
    const blade = box(0.13, h, 0.2, i % 2 ? mat(color) : alt, (i % 3 - 1) * 0.3, h / 2, (Math.floor(i / 3) - 1) * 0.26)
    blade.rotation.z = (i % 2 ? 1 : -1) * 0.26
    blade.rotation.y = i * 0.7
    g.add(blade)
  }
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    const pad = box(0.34, 0.06, 0.16, dry, Math.cos(a) * 0.3, 0.04, Math.sin(a) * 0.26)
    pad.rotation.y = a
    g.add(pad)
  }
  return g
}

/** 倒木：甲虫 / 锹甲的栖息木段。半径 0.24 → 顶面离地 0.48。 */
export function logProp() {
  const g = new THREE.Group()
  const bark = mat('#6a4a2e')
  const cut = mat('#c8a878')
  const trunk = new THREE.Mesh(
    (() => {
      const key = 'log|2'
      let geo = geoCache.get(key)
      if (!geo) {
        geo = new THREE.CylinderGeometry(0.24, 0.25, 1.35, 8)
        geo.userData.shared = true
        geoCache.set(key, geo)
      }
      return geo
    })(),
    bark
  )
  trunk.rotation.z = Math.PI / 2
  trunk.position.y = 0.24
  trunk.castShadow = true
  g.add(trunk)
  // 树皮上的纵向裂纹，让木段不是一根光溜溜的圆柱
  ;[[-0.42, 0.1], [0.06, -0.14], [0.44, 0.06]].forEach(([x, z], i) => {
    const groove = box(0.5, 0.05, 0.05, mat('#4e3520'), x, 0.24 + 0.2, z)
    groove.rotation.y = i * 0.5
    groove.rotation.z = (i - 1) * 0.12
    g.add(groove)
  })
  ;[1, -1].forEach((s) => {
    const cap = new THREE.Mesh(
      (() => {
        const key = 'logcap|2'
        let geo = geoCache.get(key)
        if (!geo) {
          geo = new THREE.CylinderGeometry(0.25, 0.25, 0.04, 8)
          geo.userData.shared = true
          geoCache.set(key, geo)
        }
        return geo
      })(),
      cut
    )
    cap.rotation.z = Math.PI / 2
    cap.position.set(s * 0.68, 0.24, 0)
    g.add(cap)
  })
  return g
}

export function clearInsectPropCaches() {
  // 几何与材质为共享单例，不释放
}
