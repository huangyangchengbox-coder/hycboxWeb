import * as THREE from 'three'

// ====== 模块级共享几何体池 ======
// 所有选手共用同一套身体部件几何体（shared 标记确保 disposeTree 不释放），
// 避免每建一个人物就重复分配几十个 BufferGeometry。
const sharedGeo = (make) => {
  const geo = make()
  geo.userData.shared = true
  return geo
}

// 肢体胶囊体统一沿 -Y 从关节向下延伸，便于用解剖学角度驱动：
// 肩/髋 +X = 向前抬臂/抬腿（人物局部正面为 -Z）；肘 +X = 屈肘；膝 -X = 屈膝。
const limbGeo = (radius, totalLen) =>
  sharedGeo(() => new THREE.CapsuleGeometry(radius, Math.max(0.02, totalLen - radius * 2), 4, 12))

const GEO = {
  thigh: limbGeo(0.105, 0.40),
  calf: limbGeo(0.072, 0.36),
  foot: sharedGeo(() => new THREE.BoxGeometry(0.16, 0.09, 0.28)),
  pelvis: sharedGeo(() => new THREE.BoxGeometry(0.36, 0.14, 0.22)),
  torso: sharedGeo(() => new THREE.BoxGeometry(0.46, 0.58, 0.24)),
  skull: sharedGeo(() => new THREE.SphereGeometry(0.185, 20, 16)),
  cap: sharedGeo(() => new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
  visor: sharedGeo(() => new THREE.BoxGeometry(0.26, 0.028, 0.20)),
  upperArm: limbGeo(0.068, 0.30),
  forearm: limbGeo(0.058, 0.28),
  shoulder: sharedGeo(() => new THREE.SphereGeometry(0.075, 14, 10)),
  elbow: sharedGeo(() => new THREE.SphereGeometry(0.060, 14, 10)),
  knee: sharedGeo(() => new THREE.SphereGeometry(0.080, 14, 10)),
  wrist: sharedGeo(() => new THREE.SphereGeometry(0.052, 12, 8))
}

// 球拍挂载基准：拍轴(+X) → 沿前臂方向(-Y)，拍面法线(+Z) → 人物正前方(-Z)
const RACKET_MOUNT_QUAT = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 0, -1)
  )
)

/** 关节层级：根 → 髋 → 膝 → 脚；躯干枢轴 → 头 / 两肩 → 肘 → 腕 → 球拍挂载点。 */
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

  // 人物局部 -Z 为正面；facingNet 时整体转 180° 面向 +Z（球网）
  if (facingNet) group.rotation.y = Math.PI

  const legs = []
  const knees = []
  for (const x of [-0.14, 0.14]) {
    const hip = new THREE.Group()
    hip.position.set(x, 0.78, 0)
    const thigh = new THREE.Mesh(GEO.thigh, shortsMat)
    thigh.position.y = -0.20
    thigh.castShadow = true
    hip.add(thigh)

    const knee = new THREE.Group()
    knee.position.set(0, -0.40, 0)
    const kneeBall = new THREE.Mesh(GEO.knee, skinMat)
    kneeBall.castShadow = true
    knee.add(kneeBall)
    const calf = new THREE.Mesh(GEO.calf, skinMat)
    calf.position.y = -0.18
    calf.castShadow = true
    knee.add(calf)
    const foot = new THREE.Mesh(GEO.foot, shoeMat)
    foot.position.set(0, -0.33, -0.06)
    foot.castShadow = true
    knee.add(foot)

    hip.add(knee)
    hip.userData.knee = knee
    group.add(hip)
    legs.push(hip)
    knees.push(knee)
  }

  const torsoPivot = new THREE.Group()
  torsoPivot.position.set(0, 0.78, 0)
  group.add(torsoPivot)
  const pelvis = new THREE.Mesh(GEO.pelvis, shortsMat)
  pelvis.position.y = 0.01
  pelvis.castShadow = true
  torsoPivot.add(pelvis)
  const torso = new THREE.Mesh(GEO.torso, shirtMat)
  torso.position.y = 0.32
  torso.castShadow = true
  torsoPivot.add(torso)

  const head = new THREE.Group()
  head.position.set(0, 0.82, 0)
  const skull = new THREE.Mesh(GEO.skull, skinMat)
  skull.castShadow = true
  head.add(skull)
  const cap = new THREE.Mesh(GEO.cap, shirtMat)
  cap.rotation.x = -0.15
  head.add(cap)
  const visor = new THREE.Mesh(GEO.visor, shirtMat)
  visor.position.set(0, 0.04, -0.16)
  visor.rotation.x = 0.15
  head.add(visor)
  torsoPivot.add(head)

  // —— 左臂（非持拍手）：肩 → 上臂 → 肘 → 前臂（自然下垂） ——
  const leftShoulder = new THREE.Group()
  leftShoulder.position.set(-0.27, 0.56, 0)
  const leftShoulderBall = new THREE.Mesh(GEO.shoulder, skinMat)
  leftShoulderBall.castShadow = true
  leftShoulder.add(leftShoulderBall)
  const leftUpper = new THREE.Mesh(GEO.upperArm, skinMat)
  leftUpper.position.y = -0.15
  leftUpper.castShadow = true
  leftShoulder.add(leftUpper)
  const leftElbow = new THREE.Group()
  leftElbow.position.set(0, -0.30, 0)
  const leftElbowBall = new THREE.Mesh(GEO.elbow, skinMat)
  leftElbowBall.castShadow = true
  leftElbow.add(leftElbowBall)
  const leftFore = new THREE.Mesh(GEO.forearm, skinMat)
  leftFore.position.y = -0.14
  leftFore.castShadow = true
  leftElbow.add(leftFore)
  const leftWrist = new THREE.Mesh(GEO.wrist, skinMat)
  leftWrist.position.y = -0.28
  leftElbow.add(leftWrist)
  leftShoulder.add(leftElbow)
  torsoPivot.add(leftShoulder)

  // —— 右臂（持拍手）：肩 → 上臂 → 肘 → 前臂 → 腕 → 球拍挂载点 ——
  const rightShoulder = new THREE.Group()
  rightShoulder.position.set(0.27, 0.56, 0)
  torsoPivot.add(rightShoulder)
  const rightShoulderBall = new THREE.Mesh(GEO.shoulder, skinMat)
  rightShoulderBall.castShadow = true
  rightShoulder.add(rightShoulderBall)
  const upper = new THREE.Mesh(GEO.upperArm, skinMat)
  upper.position.y = -0.15
  upper.castShadow = true
  rightShoulder.add(upper)

  const elbow = new THREE.Group()
  elbow.position.set(0, -0.30, 0)
  rightShoulder.add(elbow)
  const elbowBall = new THREE.Mesh(GEO.elbow, skinMat)
  elbowBall.castShadow = true
  elbow.add(elbowBall)
  const forearm = new THREE.Mesh(GEO.forearm, skinMat)
  forearm.position.y = -0.14
  forearm.castShadow = true
  elbow.add(forearm)

  const rightWrist = new THREE.Group()
  rightWrist.position.set(0, -0.28, 0)
  const rightWristBall = new THREE.Mesh(GEO.wrist, skinMat)
  rightWristBall.castShadow = true
  rightWrist.add(rightWristBall)
  elbow.add(rightWrist)

  const racketMount = new THREE.Group()
  racketMount.quaternion.copy(RACKET_MOUNT_QUAT)
  rightWrist.add(racketMount)

  return {
    group,
    legs,
    knees,
    torsoPivot,
    head,
    leftShoulder,
    leftElbow,
    rightShoulder,
    elbow,
    rightWrist,
    racketMount,
    dispose() {
      disposables.forEach((item) => item.dispose())
      group.removeFromParent()
    }
  }
}
