/**
 * 月面出舱 3D 模型：着陆器 + 宇航员。
 *
 * 沿用动物模型的做法：用基础几何体分件拼装，Group 做层级骨架，
 * 避免继续用 SVG 剪影。模型原点在月壤表面，y 轴向上，正面朝 +z。
 */
import * as THREE from 'three'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)

const standard = (color, opts = {}) => new THREE.MeshStandardMaterial({
  color, roughness: 0.86, metalness: 0.04, flatShading: true, ...opts
})

const MAT = {
  suit: standard(0xeef2f7, { flatShading: false, roughness: 0.8 }),
  suitSide: standard(0xc3cdd8, { flatShading: false, roughness: 0.82 }),
  pack: standard(0xa8b4c2, { flatShading: false, roughness: 0.85 }),
  boot: standard(0x788494),
  glass: standard(0x8e6b28, { metalness: 0.72, roughness: 0.14, emissive: 0x1b1204 }),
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
  mesh(forearm, new THREE.SphereGeometry(0.3, 12, 10), MAT.suitSide, [0, -1.03, 0])

  g.userData = { arm, forearm, legs }
  return g
}

/** 返回以月壤表面为原点的出舱宇航员（着陆器已去掉，只留宇航员）。 */
export function createMoonFigures() {
  const group = new THREE.Group()
  const astro = createAstronaut()
  // 保持和原「着陆器+宇航员」组合相同的世界位置：group 在 x=-13.8，astro 相对偏移 4.6
  astro.position.set(4.6, 0, 1.6)
  astro.rotation.y = -0.18
  group.add(astro)

  group.userData = {
    astro,
    update(t) {
      const { arm, forearm } = astro.userData
      const wave = Math.sin(t * 1.7)
      arm.rotation.z = 2.18 + wave * 0.16
      forearm.rotation.z = 0.35 + Math.sin(t * 1.7 + 0.8) * 0.18
      astro.position.y = Math.sin(t * 1.1) * 0.035
      astro.rotation.y = -0.18 + Math.sin(t * 0.45) * 0.04
    }
  }
  return group
}
