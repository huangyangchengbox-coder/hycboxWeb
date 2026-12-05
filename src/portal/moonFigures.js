/**
 * 月面出舱 3D 模型：插旗宇航员 + 五星红旗。
 *
 * 沿用动物模型的做法：用基础几何体分件拼装，Group 做层级骨架，
 * 避免继续用 SVG 剪影。模型原点在月壤表面，y 轴向上，正面朝 +z。
 */
import * as THREE from 'three'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)
const HAND_W = new THREE.Vector3()
const HAND_L = new THREE.Vector3()

const standard = (color, opts = {}) => new THREE.MeshStandardMaterial({
  color, roughness: 0.86, metalness: 0.04, flatShading: true, ...opts
})

const MAT = {
  suit: standard(0xeef2f7, { flatShading: false, roughness: 0.8 }),
  suitSide: standard(0xc3cdd8, { flatShading: false, roughness: 0.82 }),
  pack: standard(0xa8b4c2, { flatShading: false, roughness: 0.85 }),
  boot: standard(0x788494),
  glass: standard(0x8e6b28, { metalness: 0.72, roughness: 0.14, emissive: 0x1b1204 }),
  pole: standard(0xd8dce2, { metalness: 0.55, roughness: 0.32 }),
  finial: standard(0xf6d77a, { metalness: 0.7, roughness: 0.25, emissive: 0x3a2a06 }),
  flag: new THREE.MeshStandardMaterial({ color: 0xde2910, roughness: 0.82, side: THREE.DoubleSide }),
  star: new THREE.MeshStandardMaterial({ color: 0xffde00, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x4a3a00 }),
  panel: standard(0x33415a, { emissive: 0x0a1830 }),
  red: new THREE.MeshBasicMaterial({ color: 0xff6a5c }),
  blue: new THREE.MeshBasicMaterial({ color: 0x9fdcff }),
  shine: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }),
  shadow: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false })
}

function mesh(parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geometry, material)
  m.position.set(...pos)
  m.rotation.set(...rot)
  m.scale.set(...scale)
  parent.add(m)
  return m
}

function strut(parent, a, b, radius, material) {
  const start = Array.isArray(a) ? V(...a) : a
  const end = Array.isArray(b) ? V(...b) : b
  const dir = end.clone().sub(start)
  const len = dir.length()
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), material)
  m.position.copy(start).add(end).multiplyScalar(0.5)
  m.quaternion.setFromUnitVectors(UP, dir.normalize())
  parent.add(m)
  return m
}

/** 五角星平面（一个角朝上），用于五星红旗。 */
function starShape(outer, inner) {
  const shape = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer
    const a = -Math.PI / 2 + i * Math.PI / 5
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    i ? shape.lineTo(x, y) : shape.moveTo(x, y)
  }
  shape.closePath()
  return new THREE.ShapeGeometry(shape)
}

/**
 * 中国国旗：四分之一处一颗大星，右侧四颗小星环绕大星。
 * 旗面用分段平面，update 里做轻微飘动。
 */
function createChinaFlag() {
  const g = new THREE.Group()
  // 旗杆：插入月壤，顶端金球
  mesh(g, new THREE.CylinderGeometry(0.07, 0.09, 7.4, 10), MAT.pole, [0, 3.7, 0])
  mesh(g, new THREE.SphereGeometry(0.18, 14, 12), MAT.finial, [0, 7.5, 0])
  mesh(g, new THREE.CylinderGeometry(0.36, 0.5, 0.24, 14), standard(0x8b8f96), [0, 0.12, 0])

  // 旗面：宽 2.8 / 高 1.86（3:2），挂在旗杆右侧
  const clothGeo = new THREE.PlaneGeometry(2.8, 1.86, 16, 2)
  mesh(g, clothGeo, MAT.flag, [1.46, 6.35, 0])

  // 大星在旗面左上四分之一处，四颗小星沿弧线环绕（各倾斜指向大星）
  const big = new THREE.Mesh(starShape(0.36, 0.15), MAT.star)
  // 放到旗面最大摆幅之外，否则波浪把布推到星星前面时会闪烁消失
  big.position.set(0.52, 6.72, 0.3)
  g.add(big)
  const smalls = [[1.34, 7.02], [1.6, 6.78], [1.6, 6.46], [1.34, 6.22]]
  smalls.forEach(([sx, sy], i) => {
    const s = new THREE.Mesh(starShape(0.12, 0.05), MAT.star)
    s.position.set(sx, sy, 0.3)
    s.rotation.z = -i * 0.42
    g.add(s)
  })

  // 握杆的"拳头"：四道手指环套在杆上，由 createMoonFigures 每帧贴到掌心高度
  const grip = new THREE.Group()
  g.add(grip)
  ;[[0.2, 0.215], [0.215, 0.072], [0.2, -0.072], [0.165, -0.215]].forEach(([r, y], i) => {
    mesh(grip, new THREE.TorusGeometry(r, 0.072, 7, 14), i % 2 ? MAT.suitSide : MAT.suit,
      [0, y, 0], [Math.PI / 2, 0, 0])
  })
  // 拇指压在杆前
  mesh(grip, new THREE.SphereGeometry(0.115, 9, 8), MAT.suit, [0.115, 0.06, 0.2], [0, 0, 0.5], [1, 1.5, 0.85])
  g.userData.grip = grip

  const cloth = g.children.find((c) => c.geometry === clothGeo)
  const base = Float32Array.from(clothGeo.attributes.position.array)
  g.userData.update = (t) => {
    const pos = clothGeo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3]
      // 越靠旗尾摆幅越大
      const w = (bx + 1.4) / 2.8
      pos.setZ(i, Math.sin(t * 2.6 - bx * 1.7) * 0.22 * w)
    }
    pos.needsUpdate = true
    clothGeo.computeVertexNormals()
  }
  return g
}

function createAstronaut() {
  const g = new THREE.Group()
  mesh(g, new THREE.CircleGeometry(2.0, 32), MAT.shadow, [0, 0.04, 0.2], [-Math.PI / 2, 0, 0], [1, 0.55, 1])

  // 双腿：髋部作为骨架节点，小腿与月面靴挂在下面
  const legs = []
  ;[[-0.55, -0.05, false], [0.55, 0.12, true]].forEach(([x, tilt, side]) => {
    const hip = new THREE.Group()
    hip.position.set(x, 2.35, 0)
    hip.rotation.z = tilt
    g.add(hip)
    mesh(hip, new THREE.CylinderGeometry(0.33, 0.3, 1.15, 10), side ? MAT.suitSide : MAT.suit, [0, -0.58, 0])
    mesh(hip, new THREE.SphereGeometry(0.33, 12, 10), MAT.suitSide, [0, -1.15, 0])
    mesh(hip, new THREE.CylinderGeometry(0.28, 0.3, 1.05, 10), MAT.suit, [0, -1.68, 0])
    mesh(hip, new THREE.BoxGeometry(0.68, 0.42, 1.05), MAT.boot, [0, -2.32, 0.22])
    legs.push(hip)
  })

  // 躯干、生命维持背包、胸前控制台
  mesh(g, new THREE.CylinderGeometry(0.78, 0.95, 1.85, 12), MAT.suit, [0, 3.25, 0])
  mesh(g, new THREE.BoxGeometry(1.45, 1.5, 0.62), MAT.pack, [0, 3.3, -0.78])
  mesh(g, new THREE.BoxGeometry(0.72, 0.5, 0.1), MAT.panel, [0, 3.45, 0.82])
  mesh(g, new THREE.SphereGeometry(0.06, 8, 8), MAT.red, [-0.25, 3.5, 0.89])
  mesh(g, new THREE.SphereGeometry(0.06, 8, 8), MAT.blue, [0.02, 3.5, 0.89])
  mesh(g, new THREE.BoxGeometry(0.38, 0.22, 0.12), MAT.panel, [0.35, 3.28, 0.88])

  // 颈环、头盔、镀金面罩与高光
  mesh(g, new THREE.CylinderGeometry(0.42, 0.46, 0.28, 14), MAT.suitSide, [0, 4.25, 0])
  mesh(g, new THREE.SphereGeometry(0.78, 24, 18), MAT.suit, [0, 4.9, 0])
  mesh(g, new THREE.SphereGeometry(0.64, 24, 18), MAT.glass, [0.08, 4.88, 0.42], [0, 0, 0], [1, 0.82, 0.48])
  mesh(g, new THREE.SphereGeometry(0.18, 12, 10), MAT.shine, [-0.18, 5.12, 0.86], [0, 0, 0], [1, 0.45, 0.3])

  // 左臂自然下垂
  const left = new THREE.Group()
  left.position.set(-0.9, 3.95, 0)
  left.rotation.z = -0.18
  g.add(left)
  mesh(left, new THREE.CylinderGeometry(0.27, 0.25, 1.15, 10), MAT.suitSide, [0, -0.58, 0])
  mesh(left, new THREE.SphereGeometry(0.27, 12, 10), MAT.suit, [0, -1.15, 0])
  mesh(left, new THREE.CylinderGeometry(0.23, 0.25, 0.95, 10), MAT.suit, [0, -1.65, 0])
  mesh(left, new THREE.SphereGeometry(0.3, 12, 10), MAT.suitSide, [0, -2.15, 0])

  // 右臂挥手：肩关节 + 肘关节分层
  const arm = new THREE.Group()
  arm.position.set(0.9, 3.95, 0)
  arm.rotation.z = -0.35
  g.add(arm)
  mesh(arm, new THREE.CylinderGeometry(0.27, 0.25, 1.15, 10), MAT.suit, [0, -0.58, 0])
  mesh(arm, new THREE.SphereGeometry(0.27, 12, 10), MAT.suitSide, [0, -1.15, 0])
  const forearm = new THREE.Group()
  forearm.position.set(0, -1.15, 0)
  forearm.rotation.z = -1.35
  arm.add(forearm)
  mesh(forearm, new THREE.CylinderGeometry(0.22, 0.24, 1.0, 10), MAT.suit, [0, -0.5, 0])
  // 手套袖口；拳头本体在旗杆上（见 createChinaFlag 的 grip），由 update 每帧贴合掌心
  mesh(forearm, new THREE.CylinderGeometry(0.25, 0.23, 0.2, 12), MAT.suitSide, [0, -0.98, 0])
  const hand = new THREE.Object3D()
  hand.position.set(0, -1.06, 0)
  forearm.add(hand)

  g.userData = { arm, forearm, legs, hand }
  return g
}

/** 返回以月壤表面为原点的出舱场景：宇航员 + 他插下的中国国旗。 */
export function createMoonFigures() {
  const group = new THREE.Group()
  const astro = createAstronaut()
  // 保持和原「着陆器+宇航员」组合相同的世界位置：group 在 x=-13.8，astro 相对偏移 4.6
  astro.position.set(4.6, 0, 1.6)
  astro.rotation.y = -0.18
  group.add(astro)

  // 国旗杆对准右掌（手世界坐标 6.899 / z2.018），略后移 0.12 让手掌在前包住杆，杆从上下穿出
  const flag = createChinaFlag()
  flag.position.set(6.899, 0, 1.9)
  group.add(flag)

  group.userData = {
    astro,
    flag,
    update(t) {
      const { arm, forearm, hand } = astro.userData
      // 插旗定格：右臂上举扶住旗杆，前臂向上折起让手掌正好落在杆上，只留呼吸微动
      arm.rotation.z = 1.7 + Math.sin(t * 0.9) * 0.012
      forearm.rotation.z = 1.15 + Math.sin(t * 0.9 + 0.6) * 0.012
      astro.position.y = Math.sin(t * 1.1) * 0.02
      astro.rotation.y = -0.18 + Math.sin(t * 0.45) * 0.02

      // 旗杆底座钉在月壤不动，杆身微倾让轴线穿过掌心：
      // 呼吸带来的手臂位移由这里吸收，任何角度手都套在杆上。
      group.updateMatrixWorld(true)
      hand.getWorldPosition(HAND_W)
      group.worldToLocal(HAND_L.copy(HAND_W))
      const dx = HAND_L.x - flag.position.x
      const dz = HAND_L.z - flag.position.z
      const h = Math.max(0.4, HAND_L.y)
      flag.rotation.z = -Math.asin(THREE.MathUtils.clamp(dx / h, -1, 1))
      flag.rotation.x = Math.asin(THREE.MathUtils.clamp(dz / h, -1, 1))
      flag.userData.grip.position.y = HAND_L.y

      flag.userData.update?.(t)
    }
  }
  return group
}
