import * as THREE from 'three'

// ====== 模块级共享几何体池 ======
// 所有选手共用同一套身体部件几何体（shared 标记确保 disposeTree 不释放），
// 避免每建一个人物就重复分配几十个 BufferGeometry。
const sharedGeo = (make) => {
  const geo = make()
  geo.userData.shared = true
  return geo
}

const GEO = {
  // 腿：胶囊体替代圆柱，髋 / 膝处自然圆角衔接
  thigh: sharedGeo(() => new THREE.CapsuleGeometry(0.112, 0.036, 4, 12)),
  calf: sharedGeo(() => new THREE.CapsuleGeometry(0.078, 0.264, 4, 12)),
  foot: sharedGeo(() => new THREE.BoxGeometry(0.16, 0.11, 0.28)),
  // 躯干 / 头
  torso: sharedGeo(() => new THREE.BoxGeometry(0.52, 0.66, 0.28)),
  skull: sharedGeo(() => new THREE.SphereGeometry(0.2, 20, 16)),
  cap: sharedGeo(() => new THREE.SphereGeometry(0.206, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
  visor: sharedGeo(() => new THREE.BoxGeometry(0.28, 0.03, 0.22)),
  // 手臂：上臂 / 前臂胶囊体
  leftUpper: sharedGeo(() => new THREE.CapsuleGeometry(0.072, 0.136, 4, 12)),
  leftFore: sharedGeo(() => new THREE.CapsuleGeometry(0.062, 0.136, 4, 12)),
  rightUpper: sharedGeo(() => new THREE.CapsuleGeometry(0.076, 0.168, 4, 12)),
  rightFore: sharedGeo(() => new THREE.CapsuleGeometry(0.064, 0.172, 4, 12)),
  // 关节球：肩 / 肘 / 膝 / 腕
  shoulder: sharedGeo(() => new THREE.SphereGeometry(0.082, 14, 10)),
  elbow: sharedGeo(() => new THREE.SphereGeometry(0.068, 14, 10)),
  knee: sharedGeo(() => new THREE.SphereGeometry(0.084, 14, 10)),
  wrist: sharedGeo(() => new THREE.SphereGeometry(0.055, 12, 8))
}

/** 关节层级：根 → 腿 / 躯干枢轴 → 头 / 两肩 → 肘 → 球拍（左右手都有肘关节）。 */
export function buildPlayer({
  shirt = 0x2563eb,
  shorts = 0xf8fafc,
  skin = 0xffd1b3,
  shoe = 0x1e293b,
  facingNet = true
} = {}) {
  const group = new THREE.Group()
  // 只跟踪本人物独有的材质；几何体为模块级共享，不在此释放
  const disposables = []
  const track = (item) => {
    disposables.push(item)
    return item
  }

  const shirtMat = track(new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.5 }))
  const shortsMat = track(new THREE.MeshStandardMaterial({ color: shorts, roughness: 0.62 }))
  const skinMat = track(new THREE.MeshStandardMaterial({ color: skin, roughness: 0.6 }))
  const shoeMat = track(new THREE.MeshStandardMaterial({ color: shoe, roughness: 0.5 }))

  if (facingNet) group.rotation.y = Math.PI

  const legs = [-0.15, 0.15].map((x) => {
    const hip = new THREE.Group()
    hip.position.set(x, 0.76, 0)
    const thigh = new THREE.Mesh(GEO.thigh, shortsMat)
    thigh.position.y = -0.12
    thigh.castShadow = true
    hip.add(thigh)
    const calf = new THREE.Mesh(GEO.calf, skinMat)
    calf.position.y = -0.44
    calf.castShadow = true
    hip.add(calf)
    const knee = new THREE.Mesh(GEO.knee, skinMat)
    knee.position.y = -0.25
    hip.add(knee)
    const foot = new THREE.Mesh(GEO.foot, shoeMat)
    foot.position.set(0, -0.7, -0.05)
    foot.castShadow = true
    hip.add(foot)
    group.add(hip)
    return hip
  })

  const torsoPivot = new THREE.Group()
  torsoPivot.position.set(0, 0.76, 0)
  group.add(torsoPivot)
  const torso = new THREE.Mesh(GEO.torso, shirtMat)
  torso.position.y = 0.33
  torso.castShadow = true
  torsoPivot.add(torso)

  const head = new THREE.Group()
  head.position.set(0, 0.86, 0)
  const skull = new THREE.Mesh(GEO.skull, skinMat)
  skull.castShadow = true
  head.add(skull)
  const cap = new THREE.Mesh(GEO.cap, shirtMat)
  cap.rotation.x = -0.15
  head.add(cap)
  const visor = new THREE.Mesh(GEO.visor, shirtMat)
  visor.position.set(0, 0.05, -0.18)
  visor.rotation.x = 0.15
  head.add(visor)
  torsoPivot.add(head)

  // —— 左臂：肩 → 上臂 → 左肘 → 前臂（补齐左肘关节，便于双手反手 / 抛球动作） ——
  const leftShoulder = new THREE.Group()
  leftShoulder.position.set(-0.34, 0.58, 0)
  const leftShoulderBall = new THREE.Mesh(GEO.shoulder, skinMat)
  leftShoulderBall.castShadow = true
  leftShoulder.add(leftShoulderBall)
  const leftUpper = new THREE.Mesh(GEO.leftUpper, skinMat)
  leftUpper.rotation.z = Math.PI / 2
  leftUpper.position.set(-0.14, 0, -0.06)
  leftUpper.castShadow = true
  leftShoulder.add(leftUpper)
  const leftElbow = new THREE.Group()
  leftElbow.position.set(-0.28, 0, -0.06)
  leftShoulder.add(leftElbow)
  const leftElbowBall = new THREE.Mesh(GEO.elbow, skinMat)
  leftElbowBall.castShadow = true
  leftElbow.add(leftElbowBall)
  const leftFore = new THREE.Mesh(GEO.leftFore, skinMat)
  leftFore.rotation.z = Math.PI / 2
  leftFore.position.set(-0.13, 0, 0)
  leftFore.castShadow = true
  leftElbow.add(leftFore)
  const leftWrist = new THREE.Mesh(GEO.wrist, skinMat)
  leftWrist.position.set(-0.26, 0, 0)
  leftElbow.add(leftWrist)
  torsoPivot.add(leftShoulder)

  // —— 右臂（持拍手）：肩 → 上臂 → 肘 → 前臂 ——
  const rightShoulder = new THREE.Group()
  rightShoulder.position.set(0.34, 0.58, 0)
  torsoPivot.add(rightShoulder)
  const rightShoulderBall = new THREE.Mesh(GEO.shoulder, skinMat)
  rightShoulderBall.castShadow = true
  rightShoulder.add(rightShoulderBall)
  const upper = new THREE.Mesh(GEO.rightUpper, skinMat)
  upper.rotation.z = -Math.PI / 2
  upper.position.set(0.16, 0, 0)
  upper.castShadow = true
  rightShoulder.add(upper)

  const elbow = new THREE.Group()
  elbow.position.set(0.3, 0, 0)
  elbow.rotation.y = 0.22
  rightShoulder.add(elbow)
  const elbowBall = new THREE.Mesh(GEO.elbow, skinMat)
  elbowBall.castShadow = true
  elbow.add(elbowBall)
  const forearm = new THREE.Mesh(GEO.rightFore, skinMat)
  forearm.rotation.z = -Math.PI / 2
  forearm.position.set(0.15, 0, 0)
  forearm.castShadow = true
  elbow.add(forearm)
  const rightWrist = new THREE.Group()
  rightWrist.position.set(0.3, 0, 0)
  const rightWristBall = new THREE.Mesh(GEO.wrist, skinMat)
  rightWristBall.castShadow = true
  rightWrist.add(rightWristBall)
  elbow.add(rightWrist)

  return {
    group,
    legs,
    torsoPivot,
    head,
    leftShoulder,
    leftElbow,
    rightShoulder,
    elbow,
    rightWrist,
    dispose() {
      disposables.forEach((item) => item.dispose())
      group.removeFromParent()
    }
  }
}
