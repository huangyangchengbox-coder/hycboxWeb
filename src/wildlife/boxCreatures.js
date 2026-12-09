/**
 * 方块积木（Box / Voxel Low-Poly）动物造型库。
 *
 * 造型与互动动画直接照抄自 animal_zoo_argon.html：
 *   - 材质库 M、createBox 工具原样保留；
 *   - 东北虎 / 大熊猫 / 长颈鹿 / 非洲狮 / 非洲象 五个 class 的
 *     积木结构与 update / trigger 动画逐行移植；
 *   - 页面中其余物种沿用同一套 createBox 积木语言补齐，
 *     保证动物世界与知识大陆的全站动物风格统一。
 *
 * 对外统一出口 boxCritter(shape, color, id) 返回一个 THREE.Group：
 *   已按固定高度归一化、底部对齐 y=0，并带 userData.animate / trigger。
 */
import * as THREE from 'three'

/* ------------------------------------------------------------------ *
 * 几何 / 材质缓存：全站动物共享，绝不随单个场景 dispose
 * ------------------------------------------------------------------ */
const geoCache = new Map()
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

const matCache = new Map()
function mat(color, opts = {}) {
  const roughness = opts.roughness ?? 0.7
  const key = `${color}|${roughness}|${opts.opacity ?? 1}|${opts.flat === false ? 0 : 1}`
  let m = matCache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0,
      flatShading: opts.flat !== false,
      transparent: opts.opacity !== undefined,
      opacity: opts.opacity ?? 1
    })
    // WildlifeScene.dispose 会跳过带 sharedCoat 的材质
    m.userData.sharedCoat = true
    matCache.set(key, m)
  }
  return m
}

/** 参考页统一材质库（Low-Poly 风格） */
const M = {
  orange: mat(0xff8c1a, { roughness: 0.6 }),
  white: mat(0xfff8f0, { roughness: 0.8 }),
  black: mat(0x222222, { roughness: 0.9 }),
  pink: mat(0xff85a2, { roughness: 0.5 }),
  eyeGold: mat(0xffcc00, { roughness: 0.2 }),
  eyeWhite: mat(0xffffff, { roughness: 0.2 }),
  giraffeYellow: mat(0xf4c430, { roughness: 0.7 }),
  giraffeBrown: mat(0x8b4513, { roughness: 0.8 }),
  lionGold: mat(0xe6a145, { roughness: 0.7 }),
  lionMane: mat(0x7a3b12, { roughness: 0.9 }),
  elephantGrey: mat(0x8e9aaf, { roughness: 0.7 }),
  water: mat(0x29b6f6, { roughness: 0.2, opacity: 0.85 }),
  bamboo: mat(0x4caf50, { roughness: 0.6 })
}

/** 工具函数：快速创建积木（照抄参考页） */
function createBox(w, h, d, material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new THREE.Mesh(boxGeo(w, h, d), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  return mesh
}

const lerp = THREE.MathUtils.lerp

/* ================================================================== *
 * 1. 东北虎 —— 完整保留原版精细设计
 * ================================================================== */
function makeTiger(o = {}) {
  const orange = o.body || M.orange
  const white = o.belly || M.white
  const black = o.stripe || M.black
  const root = new THREE.Group()
  root.position.set(0, 2.2, 0)
  root.scale.set(0.7, 0.7, 0.7)
  const baseY = 2.2
  let acting = false
  let actionTimer = 0

  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  // 躯干与肚皮
  const torso = createBox(3.2, 3.0, 6.5, orange)
  torso.add(createBox(2.8, 0.6, 6.0, white, 0, -1.4, 0))
  torso.add(createBox(3.0, 2.2, 1.0, white, 0, -0.3, 3.0))
  ;[-2.2, -1.0, 0.2, 1.4, 2.5].forEach((sz, idx) => {
    const h = idx % 2 === 0 ? 2.2 : 1.6
    torso.add(createBox(3.3, h, 0.35, black, 0, (3 - h) / 2 + 0.05, sz))
  })
  bodyGroup.add(torso)

  // 头部与王字
  const head = new THREE.Group()
  head.position.set(0, 1.2, 3.2)
  bodyGroup.add(head)
  head.add(createBox(3.0, 2.8, 2.6, orange, 0, 0.5, 1.0))

  const cheekL = createBox(0.8, 2.0, 2.0, white, 1.4, 0.1, 0.9)
  const cheekR = createBox(0.8, 2.0, 2.0, white, -1.4, 0.1, 0.9)
  cheekL.add(createBox(0.85, 0.2, 1.0, black, 0, 0.2, 0.2))
  cheekR.add(createBox(0.85, 0.2, 1.0, black, 0, 0.2, 0.2))
  head.add(cheekL, cheekR)

  const wang = new THREE.Group()
  wang.position.set(0, 1.3, 2.31)
  wang.add(
    createBox(1.2, 0.2, 0.1, black, 0, 0.4, 0),
    createBox(0.9, 0.2, 0.1, black, 0, 0, 0),
    createBox(1.4, 0.2, 0.1, black, 0, -0.4, 0),
    createBox(0.25, 1.0, 0.1, black, 0, 0, 0)
  )
  head.add(wang)

  head.add(
    createBox(1.8, 1.0, 1.2, orange, 0, 0.1, 2.6),
    createBox(1.85, 0.8, 1.22, white, 0, -0.2, 2.65),
    createBox(0.7, 0.4, 0.4, M.pink, 0, 0.5, 3.25)
  )
  const jaw = new THREE.Group()
  jaw.position.set(0, -0.5, 2.0)
  jaw.add(
    createBox(1.4, 0.5, 1.4, white, 0, -0.2, 0.6),
    createBox(0.15, 0.4, 0.15, M.eyeWhite, 0.5, 0.2, 1.1),
    createBox(0.15, 0.4, 0.15, M.eyeWhite, -0.5, 0.2, 1.1)
  )
  head.add(jaw)

  ;[0.85, -0.85].forEach((ex) => {
    head.add(
      createBox(0.5, 0.5, 0.2, M.eyeGold, ex, 0.7, 2.35),
      createBox(0.25, 0.35, 0.24, M.black, ex, 0.7, 2.37)
    )
  })
  ;[1, -1].forEach((dir) => {
    const ear = new THREE.Group()
    ear.position.set(dir * 1.2, 2.0, 0.5)
    ear.add(
      createBox(0.8, 0.9, 0.4, orange, 0, 0.3, 0),
      createBox(0.82, 0.92, 0.2, black, 0, 0.3, -0.15),
      createBox(0.4, 0.4, 0.22, white, 0, 0.3, -0.16),
      createBox(0.5, 0.6, 0.42, M.pink, 0, 0.25, 0.02)
    )
    ear.rotation.z = -dir * 0.25
    head.add(ear)
  })

  const makeLeg = (lx, lz) => {
    const leg = new THREE.Group()
    leg.position.set(lx, -1.0, lz)
    leg.add(
      createBox(1.1, 1.8, 1.3, orange, 0, -0.6, 0),
      createBox(1.15, 0.25, 0.8, black, 0, -0.4, 0),
      createBox(0.9, 1.5, 1.0, orange, 0, -1.8, -0.1),
      createBox(1.1, 0.6, 1.4, white, 0, -2.3, 0.15)
    )
    return leg
  }
  const legFL = makeLeg(1.1, 2.2)
  const legFR = makeLeg(-1.1, 2.2)
  const legBL = makeLeg(1.1, -2.2)
  const legBR = makeLeg(-1.1, -2.2)
  bodyGroup.add(legFL, legFR, legBL, legBR)

  // 多段式虎尾
  const tail = new THREE.Group()
  tail.position.set(0, 0.8, -3.2)
  bodyGroup.add(tail)
  const tailSegs = []
  let parent = tail
  for (let i = 0; i < 6; i += 1) {
    const seg = new THREE.Group()
    seg.position.set(0, 0, i === 0 ? 0 : -0.65)
    seg.add(createBox(0.5 - i * 0.03, 0.5 - i * 0.03, 0.75, i % 2 === 1 ? black : orange, 0, 0, -0.35))
    parent.add(seg)
    tailSegs.push(seg)
    parent = seg
  }

  return {
    root,
    update(t) {
      const k = t * 5
      if (!acting) {
        legFL.rotation.x = Math.sin(k) * 0.45
        legBR.rotation.x = Math.sin(k) * 0.45
        legFR.rotation.x = Math.sin(k + Math.PI) * 0.45
        legBL.rotation.x = Math.sin(k + Math.PI) * 0.45
        bodyGroup.position.y = Math.abs(Math.cos(k)) * 0.25
        jaw.rotation.x = lerp(jaw.rotation.x, 0, 0.1)
        bodyGroup.rotation.x = lerp(bodyGroup.rotation.x, 0, 0.1)
        root.position.y = baseY
      } else {
        actionTimer += 1 / 60
        root.position.y = baseY + Math.sin(actionTimer * Math.PI / 0.9) * 2.2
        bodyGroup.rotation.x = -0.4
        jaw.rotation.x = 0.65 + Math.sin(actionTimer * 45) * 0.1
        head.rotation.z = Math.cos(actionTimer * 35) * 0.08
        legFL.rotation.x = -0.8
        legFR.rotation.x = -0.8
        if (actionTimer > 0.9) { acting = false; head.rotation.z = 0 }
      }
      tailSegs.forEach((seg, i) => {
        seg.rotation.y = Math.sin(t * 5 - i * 0.5) * 0.2
        seg.rotation.x = 0.12
      })
    },
    trigger() { acting = true; actionTimer = 0 }
  }
}

/* ================================================================== *
 * 2. 国宝大熊猫 —— 坐姿啃竹子 + 挥手互动
 * ================================================================== */
function makePanda(o = {}) {
  const white = o.body || M.white
  const black = o.patch || M.black
  const root = new THREE.Group()
  root.position.set(0, 1.8, 0)
  root.rotation.y = Math.PI / 4
  let acting = false
  let actionTimer = 0

  const body = new THREE.Group()
  root.add(body)
  const torso = createBox(3.4, 3.2, 3.0, white, 0, 0, 0)
  torso.add(createBox(3.5, 1.1, 3.1, black, 0, 0.9, 0))
  body.add(torso)

  const head = new THREE.Group()
  head.position.set(0, 2.3, 0.3)
  body.add(head)
  head.add(createBox(2.8, 2.4, 2.4, white))
  ;[0.65, -0.65].forEach((ex) => {
    const patch = createBox(0.75, 0.85, 0.2, black, ex, 0.1, 1.15)
    patch.rotation.z = ex > 0 ? -0.2 : 0.2
    patch.add(createBox(0.25, 0.25, 0.1, M.eyeWhite, 0, 0.1, 0.08))
    head.add(patch)
  })
  ;[1.1, -1.1].forEach((ex) => {
    head.add(createBox(0.8, 0.8, 0.5, black, ex, 1.3, -0.1))
  })
  head.add(
    createBox(1.2, 0.8, 0.8, white, 0, -0.4, 1.3),
    createBox(0.5, 0.35, 0.3, black, 0, -0.2, 1.7)
  )

  ;[1.1, -1.1].forEach((lx) => {
    const leg = createBox(1.1, 1.1, 2.0, black, lx, -1.1, 1.4)
    leg.add(createBox(0.42, 0.34, 0.08, M.pink, 0, -0.1, 1.02))
    body.add(leg)
  })

  const armL = new THREE.Group()
  armL.position.set(1.8, 0.8, 0.5)
  armL.add(createBox(0.9, 1.8, 1.0, black, 0, -0.6, 0.4))
  armL.rotation.x = -0.8

  const armR = new THREE.Group()
  armR.position.set(-1.8, 0.8, 0.5)
  const armRBox = createBox(0.9, 1.8, 1.0, black, 0, -0.6, 0.4)
  // 竹子只有真熊猫拿；棕熊/北极熊/黑熊握着竹子会一眼认错物种
  if (o.bamboo !== false) {
    const bamboo = createBox(0.25, 2.8, 0.25, M.bamboo, 0.5, -0.8, 0.9)
    bamboo.rotation.z = -0.5
    armRBox.add(bamboo)
  }
  armR.add(armRBox)
  armR.rotation.x = -1.1
  armR.rotation.z = -0.3
  body.add(armL, armR)

  return {
    root,
    update(t) {
      if (!acting) {
        head.rotation.z = Math.sin(t * 4) * 0.06
        head.rotation.x = 0.15 + Math.abs(Math.sin(t * 6)) * 0.1
        armR.rotation.x = -1.1 + Math.sin(t * 6) * 0.08
        armL.rotation.x = lerp(armL.rotation.x, -0.6, 0.1)
        armL.rotation.z = lerp(armL.rotation.z, 0, 0.1)
        body.position.y = 0
      } else {
        actionTimer += 1 / 60
        body.position.y = Math.abs(Math.sin(actionTimer * 12)) * 0.8
        armL.rotation.x = -2.5
        armL.rotation.z = -0.4 + Math.sin(actionTimer * 20) * 0.5
        head.rotation.y = Math.sin(actionTimer * 15) * 0.3
        if (actionTimer > 1.2) { acting = false; head.rotation.y = 0 }
      }
    },
    trigger() { acting = true; actionTimer = 0 }
  }
}

/* ================================================================== *
 * 3. 长颈鹿 —— 超长脖子 + 斑点 + 低头互动
 * ================================================================== */
function makeGiraffe(o = {}) {
  const yellow = o.body || M.giraffeYellow
  const brown = o.patch || M.giraffeBrown
  const root = new THREE.Group()
  root.position.set(0, 5.0, 0)
  root.rotation.y = -0.6
  let acting = false
  let actionTimer = 0

  // 躯干：比旧版更瘦，肩部抬高做出长颈鹿的斜坡背线
  const body = createBox(2.05, 2.0, 3.6, yellow)
  const shoulder = createBox(2.1, 2.3, 1.5, yellow, 0, 0.2, 1.15)
  body.add(shoulder)
  // 网状斑：侧面三列两行，深浅交错，避免旧版只有四块大方斑
  const patchZ = [-1.15, -0.25, 0.65]
  ;[1, -1].forEach((s) => {
    patchZ.forEach((pz, i) => {
      body.add(createBox(0.08, 0.6, 0.6, brown, s * 1.05, 0.42 - (i % 2) * 0.62, pz))
      body.add(createBox(0.08, 0.44, 0.44, brown, s * 1.05, -0.3 + (i % 2) * 0.2, pz + 0.45))
    })
  })
  body.add(
    createBox(1.5, 0.08, 0.55, brown, 0, 1.02, -0.5),
    createBox(1.5, 0.08, 0.55, brown, 0, 1.02, 0.6)
  )
  root.add(body)

  const makeLeg = (lx, lz) => {
    const leg = new THREE.Group()
    leg.position.set(lx, -1.0, lz)
    leg.add(
      createBox(0.52, 4.6, 0.52, yellow, 0, -1.9, 0),
      createBox(0.56, 0.5, 0.56, brown, 0, -0.35, 0),
      createBox(0.58, 0.42, 0.58, brown, 0, -4.0, 0)
    )
    return leg
  }
  const legs = [makeLeg(0.72, 1.25), makeLeg(-0.72, 1.25), makeLeg(0.72, -1.3), makeLeg(-0.72, -1.3)]
  legs.forEach((l) => body.add(l))

  const neckPivot = new THREE.Group()
  neckPivot.position.set(0, 1.0, 1.35)
  neckPivot.rotation.x = 0.18
  body.add(neckPivot)

  // 脖子：更长更细，沿长度分四段斑，背侧加鬃毛
  const neck = createBox(0.82, 7.2, 0.92, yellow, 0, 3.3, 0)
  for (let i = 0; i < 4; i += 1) {
    neck.add(createBox(0.86, 0.72, 0.72, brown, 0, 0.6 + i * 1.55, 0.02))
  }
  neck.add(createBox(0.3, 6.4, 0.16, brown, 0, 0.2, -0.5))
  neckPivot.add(neck)

  const head = new THREE.Group()
  head.position.set(0, 7.0, 0.18)
  neckPivot.add(head)
  head.add(
    createBox(1.0, 0.95, 1.55, yellow, 0, 0, 0.42),
    createBox(0.78, 0.66, 0.9, brown, 0, -0.08, 1.35),
    createBox(0.16, 0.62, 0.16, brown, 0.28, 0.72, 0.05),
    createBox(0.16, 0.62, 0.16, brown, -0.28, 0.72, 0.05),
    createBox(0.16, 0.16, 0.16, M.black, 0.28, 0.9, 0.05),
    createBox(0.16, 0.16, 0.16, M.black, -0.28, 0.9, 0.05),
    createBox(0.22, 0.3, 0.3, brown, 0.52, 0.34, -0.1),
    createBox(0.22, 0.3, 0.3, brown, -0.52, 0.34, -0.1),
    createBox(0.2, 0.2, 0.2, M.black, 0.52, 0.16, 0.52),
    createBox(0.2, 0.2, 0.2, M.black, -0.52, 0.16, 0.52)
  )

  return {
    root,
    update(t) {
      if (!acting) {
        neckPivot.rotation.x = lerp(neckPivot.rotation.x, 0.35 + Math.sin(t * 2) * 0.06, 0.08)
        neckPivot.rotation.z = Math.cos(t * 1.5) * 0.05
      } else {
        actionTimer += 1 / 60
        neckPivot.rotation.x = lerp(neckPivot.rotation.x, 1.45, 0.15)
        head.rotation.x = -0.6
        if (actionTimer > 1.3) { acting = false; head.rotation.x = 0 }
      }
    },
    trigger() { acting = true; actionTimer = 0 }
  }
}

/* ================================================================== *
 * 4. 非洲狮 —— 威武鬃毛 + 草原漫步
 * ================================================================== */
function makeLion(o = {}) {
  const gold = o.body || M.lionGold
  const maneMat = o.mane || M.lionMane
  const root = new THREE.Group()
  root.position.set(0, 2.1, 0)
  root.scale.set(0.75, 0.75, 0.75)
  let acting = false
  let actionTimer = 0

  const body = createBox(2.8, 2.6, 5.2, gold)
  body.add(createBox(2.5, 0.7, 4.8, M.white, 0, -1.1, 0))       // 肚皮
  body.add(createBox(2.6, 0.5, 1.0, M.white, 0, -0.5, 2.5))      // 前胸
  root.add(body)

  const head = new THREE.Group()
  head.position.set(0, 1.0, 2.6)
  body.add(head)

  // 鬃毛：12 段积木围成一圈，比一整块方板更像毛。
  // 下半圈（颈部）加大加厚、上半圈收窄，才不是一顶「头盔」。
  const mane = new THREE.Group()
  mane.position.set(0, 0.16, -0.1)
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2
    const ny = Math.sin(a)
    const thick = ny < 0 ? 0.42 : 0
    const r = 1.14 + thick
    const seg = createBox(0.72, 0.7 + thick, 1.28, maneMat, Math.cos(a) * r, ny * r, 0)
    seg.rotation.z = a
    mane.add(seg)
  }
  head.add(mane)

  const face = createBox(2.1, 1.9, 1.7, gold, 0, 0.06, 1.0)
  // 吻部与口鼻
  face.add(
    createBox(1.15, 0.72, 0.72, M.white, 0, -0.36, 0.95),
    createBox(0.44, 0.3, 0.24, M.black, 0, -0.1, 1.42),
    createBox(0.5, 0.1, 0.16, M.black, 0, -0.6, 1.38)
  )
  // 眼睛：眼窝 + 眼白 + 瞳孔 + 高光 + 眉。眼窝让白底色的兽也能看出眼睛位置。
  ;[0.62, -0.62].forEach((x) => {
    face.add(createBox(0.4, 0.34, 0.1, maneMat, x, 0.34, 0.8))
    face.add(createBox(0.32, 0.28, 0.12, M.eyeWhite, x, 0.34, 0.84))
    face.add(createBox(0.18, 0.22, 0.12, M.black, x, 0.34, 0.9))
    face.add(createBox(0.07, 0.07, 0.1, M.eyeWhite, x - x * 0.22, 0.41, 0.92))
    face.add(createBox(0.46, 0.13, 0.18, maneMat, x, 0.58, 0.82))
  })
  // 耳朵：圆耳贴在鬃毛上缘
  ;[0.86, -0.86].forEach((x) => {
    const tilt = x > 0 ? -0.26 : 0.26
    const ear = createBox(0.56, 0.6, 0.36, gold, x, 1.2, -0.12)
    ear.rotation.z = tilt
    const inner = createBox(0.32, 0.34, 0.16, maneMat, x * 1.04, 1.2, 0.06)
    inner.rotation.z = tilt
    face.add(ear, inner)
  })
  head.add(face)

  const makeLeg = (lx, lz) => {
    const l = new THREE.Group()
    l.position.set(lx, -1.0, lz)
    l.add(createBox(0.9, 1.5, 0.9, gold, 0, -0.5, 0))            // 大腿
    l.add(createBox(0.68, 0.85, 0.7, gold, 0, -1.55, 0.04))       // 小腿
    l.add(createBox(0.76, 0.3, 0.84, maneMat, 0, -1.98, 0.08))    // 掌
    return l
  }
  const legFL = makeLeg(0.9, 1.8)
  const legFR = makeLeg(-0.9, 1.8)
  const legBL = makeLeg(0.9, -1.8)
  const legBR = makeLeg(-0.9, -1.8)
  body.add(legFL, legFR, legBL, legBR)

  const tail = new THREE.Group()
  tail.position.set(0, 0.3, -2.5)
  tail.add(createBox(0.26, 0.28, 1.9, gold, 0, 0.1, -0.95))
  tail.add(createBox(0.62, 0.66, 0.6, maneMat, 0, 0.34, -1.9))    // 尾球
  body.add(tail)

  return {
    root,
    update(t) {
      const k = t * 4
      if (!acting) {
        head.rotation.y = Math.sin(t * 1.5) * 0.25
        head.rotation.z = 0
        root.position.y = 2.1
        legFL.rotation.x = Math.sin(k) * 0.3
        legBR.rotation.x = Math.sin(k) * 0.3
        legFR.rotation.x = Math.sin(k + Math.PI) * 0.3
        legBL.rotation.x = Math.sin(k + Math.PI) * 0.3
        tail.rotation.y = Math.sin(t * 1.1) * 0.18
      } else {
        actionTimer += 1 / 60
        head.rotation.z = Math.sin(actionTimer * 45) * 0.25
        root.position.y = 2.1 + Math.sin(actionTimer * Math.PI / 0.8) * 1.5
        if (actionTimer > 0.8) acting = false
      }
    },
    trigger() { acting = true; actionTimer = 0 }
  }
}

/* ================================================================== *
 * 5. 大象 —— 非洲大象（巨耳凹背长牙）vs 亚洲象（小耳双穹顶拱背短牙）
 * ================================================================== */
function makeElephant(o = {}) {
  const grey = o.body || M.elephantGrey
  const dark = mat(o.dark || '#4e4842')
  const asian = !!o.asian
  const root = new THREE.Group()
  root.position.set(0, 3.2, 0)
  root.rotation.y = -Math.PI / 4
  let acting = false
  let actionTimer = 0
  const drops = []

  const body = createBox(4.0, 3.6, 5.6, grey)
  // 腹部收窄 + 臀部收窄，让侧影不是一块方砖
  body.add(
    createBox(3.65, 1.0, 4.5, grey, 0, -1.55, 0.1),
    createBox(3.45, 2.7, 1.5, grey, 0, -0.25, -2.55)
  )
  // 亚洲象拱背、非洲象微凹背
  if (asian) {
    body.add(createBox(3.4, 0.7, 3.6, grey, 0, 1.9, 0.1))
  } else {
    body.add(createBox(3.6, 0.5, 1.8, grey, 0, 1.7, 1.6))
    body.add(createBox(3.5, 0.45, 1.7, grey, 0, 1.65, -1.6))
  }
  root.add(body)
  ;[[1.35, 1.95], [-1.35, 1.95], [1.35, -1.95], [-1.35, -1.95]].forEach((p) => {
    body.add(createBox(1.25, 3.0, 1.25, grey, p[0], -2.0, p[1]))
    body.add(createBox(1.3, 0.28, 1.32, dark, p[0], -3.38, p[1] + 0.04))
  })
  // 象尾
  body.add(createBox(0.22, 1.4, 0.22, grey, 0, -0.3, -2.95))
  body.add(createBox(0.32, 0.45, 0.32, dark, 0, -1.1, -3.0))

  const head = new THREE.Group()
  head.position.set(0, asian ? 1.0 : 0.85, asian ? 3.1 : 2.95)
  if (asian) head.scale.setScalar(1.16)
  body.add(head)
  head.add(
    createBox(2.9, 2.7, 2.3, grey, 0, 0, 0.5),
    createBox(0.28, 0.28, 0.18, M.eyeWhite, 1.44, 0.25, 1.0),
    createBox(0.16, 0.2, 0.2, M.black, 1.5, 0.25, 1.03),
    createBox(0.28, 0.28, 0.18, M.eyeWhite, -1.44, 0.25, 1.0),
    createBox(0.16, 0.2, 0.2, M.black, -1.5, 0.25, 1.03)
  )
  // 亚洲象标志性双穹顶额头
  if (asian) {
    head.add(
      createBox(1.05, 0.72, 1.3, grey, 0.68, 1.48, 0.45),
      createBox(1.05, 0.72, 1.3, grey, -0.68, 1.48, 0.45)
    )
  }
  const tuskLen = asian ? 1.15 : 1.95
  ;[0.88, -0.88].forEach((tx) => {
    const tusk = createBox(0.28, 0.28, tuskLen, M.white, tx, -0.82, 1.45 + tuskLen * 0.35)
    tusk.rotation.x = asian ? -0.22 : -0.34
    head.add(tusk)
  })

  // 非洲象巨型蒲扇耳 vs 亚洲象小圆耳（亚洲象耳朵仍应明显大于头宽的一半）
  const earW = asian ? 1.28 : 2.35
  const earH = asian ? 1.85 : 2.95
  const earX = asian ? 0.56 : 1.08
  const earL = new THREE.Group()
  earL.position.set(1.45, 0.2, 0.18)
  const earR = new THREE.Group()
  earR.position.set(-1.45, 0.2, 0.18)
  ;[earL, earR].forEach((ear, i) => {
    const side = i === 0 ? 1 : -1
    ear.add(createBox(earW, earH, 0.28, grey, side * earX, 0, 0))
    // 亚洲象的小扇形耳：外缘再补两级窄片，避免一个大方片
    if (asian) {
      ear.add(
        createBox(earW * 0.72, earH * 0.56, 0.3, grey, side * (earX + earW * 0.3), earH * 0.28, 0.02),
        createBox(earW * 0.5, earH * 0.42, 0.3, grey, side * (earX + earW * 0.48), -earH * 0.3, 0.02)
      )
    }
    // 耳内暗色，增加层次
    ear.add(createBox(earW * 0.42, earH * 0.5, 0.12, dark, side * (earX + earW * 0.08), -earH * 0.05, 0.15))
  })
  head.add(earL, earR)

  const trunk = new THREE.Group()
  trunk.position.set(0, -0.2, asian ? 1.95 : 1.7)
  head.add(trunk)
  const trunkSegs = []
  let parent = trunk
  for (let i = 0; i < 6; i += 1) {
    const seg = new THREE.Group()
    seg.position.set(0, i === 0 ? 0 : -0.6, 0)
    const s = 1.0 - i * 0.075
    seg.add(createBox(s, 0.7, s, grey, 0, -0.3, 0))
    parent.add(seg)
    trunkSegs.push(seg)
    parent = seg
  }

  function spawnWater() {
    root.updateMatrixWorld(true)
    const v = new THREE.Vector3()
    trunkSegs[5].getWorldPosition(v)
    root.worldToLocal(v)
    const drop = createBox(0.32, 0.32, 0.32, M.water, v.x, v.y, v.z, false)
    drop.userData.vel = new THREE.Vector3((Math.random() - 0.5) * 3.5, 4 + Math.random() * 2.5, (Math.random() - 0.5) * 3.5)
    drop.userData.life = 0
    root.add(drop)
    drops.push(drop)
  }

  return {
    root,
    update(t, dt) {
      const earSpeed = acting ? 18 : 3
      earL.rotation.y = -0.3 + Math.sin(t * earSpeed) * 0.25
      earR.rotation.y = 0.3 - Math.sin(t * earSpeed) * 0.25
      if (!acting) {
        trunkSegs.forEach((seg, i) => {
          seg.rotation.x = Math.sin(t * 2.5 - i * 0.4) * 0.15 + 0.08
          seg.rotation.z = Math.cos(t * 2 - i * 0.3) * 0.08
        })
      } else {
        actionTimer += dt
        trunkSegs.forEach((seg) => { seg.rotation.x = lerp(seg.rotation.x, -0.42, 0.2) })
        if (Math.random() > 0.2) spawnWater()
        if (actionTimer > 1.4) acting = false
      }
      for (let i = drops.length - 1; i >= 0; i -= 1) {
        const p = drops[i]
        p.position.addScaledVector(p.userData.vel, dt)
        p.userData.vel.y -= 14 * dt
        p.userData.life += dt
        if (p.userData.life > 1.5) {
          root.remove(p)
          drops.splice(i, 1)
        }
      }
    },
    trigger() { acting = true; actionTimer = 0 }
  }
}

/* ================================================================== *
 * 以下为沿用同一套 createBox 积木语言补齐的物种
 * ================================================================== */

/** 通用四足：支持条纹 / 斑点 / 鬃毛 / 角 / 驼峰 / 长毛 / 獠牙 / 蓬松尾 */
function makeQuadruped(o = {}) {
  const bodyMat = mat(o.color || '#b98a58')
  const bellyMat = mat(o.belly || '#f2e6d2')
  const dark = mat(o.dark || '#2a1a10')
  const hornMat = mat(o.hornColor || '#6a4a28')
  const hoofMat = mat(o.hoof || o.dark || '#2a1a10')
  const irisMat = mat(o.iris || '#d8a12a', { roughness: 0.2 })
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  /* ---- 躯干：前胸更厚、腰腹略收、后臀圆一点，避免一根方柱 ---- */
  const torsoY = o.low ? 2.02 : 2.45
  const torso = new THREE.Group()
  torso.position.y = torsoY
  if (o.slender) torso.scale.x = 0.86
  if (o.robust) torso.scale.x = 1.1
  g.add(torso)

  torso.add(createBox(2.15, 1.62, 2.9, bodyMat))
  torso.add(createBox(2.34, 1.9, 1.35, bodyMat, 0, 0.06, 1.02))    // 前胸
  torso.add(createBox(2.2, 1.78, 1.3, bodyMat, 0, 0.02, -1.06))    // 后臀
  torso.add(createBox(1.86, 0.52, 2.6, bellyMat, 0, -0.72, 0.05))  // 肚皮
  torso.add(createBox(1.42, 0.4, 0.86, bellyMat, 0, -0.56, 1.3))   // 前胸浅色
  torso.add(createBox(1.5, 0.34, 0.9, bellyMat, 0, -0.5, -1.3))    // 后腹浅色

  if (o.stripe) {
    // 斑马纹：每道纹是一圈略大于该段躯干的环（只探出 0.03，避免变成黑色描边），
    // 再加正面竖纹 —— 环垂直于 Z 轴，从正面根本看不见，胸前必须单独补。
    ;[
      { z: -1.5, w: 2.24, h: 2.02 },
      { z: -0.9, w: 2.24, h: 2.02 },
      { z: -0.3, w: 2.19, h: 1.72 },
      { z: 0.32, w: 2.38, h: 1.98 },
      { z: 0.94, w: 2.38, h: 1.98 },
      { z: 1.5, w: 2.38, h: 1.98 }
    ].forEach((s) => {
      torso.add(createBox(s.w, s.h, 0.2, dark, 0, -0.02, s.z))
    })
    // 胸前竖纹：贴在胸盒正面（z ≈ 1.7），与两侧环纹接上
    ;[-0.82, -0.3, 0.22, 0.74].forEach((x) => {
      torso.add(createBox(0.2, 1.9, 0.06, dark, x, 0.02, 1.7))
    })
  }
  if (o.spots) {
    // 斑点：体侧 + 背脊 + 胸前三个面都铺，只贴两侧的话正面看就是一只纯色兽。
    const dot = (i) => 0.13 + ((i * 7) % 5) * 0.022
    for (let i = 0; i < 24; i += 1) {
      const side = i % 2 ? 1 : -1
      const z = -1.52 + Math.floor(i / 2) * 0.28
      const y = 0.46 - (i % 4) * 0.36
      const s = dot(i)
      torso.add(createBox(0.14, s, s * 1.1, dark, side * 1.09, y, z))
    }
    for (let i = 0; i < 9; i += 1) {
      const s = dot(i + 3)
      torso.add(createBox(s * 1.1, 0.12, s, dark, (i % 3 - 1) * 0.6, 0.85, -1.3 + i * 0.34))
    }
    for (let i = 0; i < 6; i += 1) {
      const s = dot(i + 5)
      torso.add(createBox(s, s, 0.1, dark, -0.85 + i * 0.34, 0.34 - (i % 2) * 0.5, 1.71))
    }
  }
  if (o.bodyBars) {
    // 体侧竖条纹（虎/貘/袋獾那类）：从背脊垂下的短竖条，两侧对称，
    // 顶端再压一条脊线把两侧连起来，否则侧面看像贴了几片黑纸。
    const n = o.bodyBars
    for (let i = 0; i < n; i += 1) {
      const z = -1.28 + (i / Math.max(1, n - 1)) * 2.56
      const h = 1.34 - (i % 3) * 0.26
      const y = 0.34 - (1.34 - h) / 2
      torso.add(createBox(0.1, h, 0.18, dark, 1.1, y, z))
      torso.add(createBox(0.1, h, 0.18, dark, -1.1, y, z))
      torso.add(createBox(0.22, 0.1, 0.18, dark, 0, 0.8, z))
    }
  }
  if (o.hump) {
    torso.add(createBox(1.56, 0.86, 1.35, bodyMat, 0, 1.06, 0.58))
    torso.add(createBox(1.3, 0.62, 0.9, bodyMat, 0, 0.9, -0.62))
  }
  if (o.shaggy) {
    // 牦牛/野牛的长毛：沿体侧垂下一排毛片
    for (let i = 0; i < 6; i += 1) {
      const w = 2.4 - Math.abs(i - 2.5) * 0.06
      torso.add(createBox(w, 0.98, 0.2, bodyMat, 0, -0.52, -1.4 + i * 0.56))
    }
    torso.add(createBox(1.9, 0.7, 0.22, bodyMat, 0, -0.62, 1.4))
  }
  if (o.dorsalMane) {
    // 背脊鬃毛：疣猪/狒狒/野牛那道立起来的脊毛
    const maneMat = mat(o.dorsalMane === true ? (o.dark || '#2a1a10') : o.dorsalMane)
    for (let i = 0; i < 7; i += 1) {
      const h = 0.44 + (i > 1 && i < 5 ? 0.18 : 0)
      torso.add(createBox(0.24, h, 0.3, maneMat, 0, 0.78 + h / 2, -1.5 + i * 0.5))
    }
  }
  if (o.rumpPatch) {
    // 臀斑：鹿类跑起来才显眼的白色屁股
    torso.add(createBox(1.66, 0.92, 0.1, bellyMat, 0, 0.02, -1.72))
  }
  if (o.throatPatch) {
    torso.add(createBox(0.94, 0.52, 0.12, bellyMat, 0, 0.34, 1.7))
  }

  /* ---- 头：颅骨 + 吻部 + 眉弓 + 分种耳朵 ---- */
  const head = new THREE.Group()
  head.position.set(0, 0.86, 1.62)
  torso.add(head)

  const neck = createBox(1.06, 1.16, 1.0, bodyMat, 0, -0.44, -0.44)
  neck.rotation.x = 0.3
  head.add(neck)

  // 吻部长度按物种给：犬科/狒狒长吻，猫科/熊类短吻
  const snout = o.snout ?? 0.88
  head.add(createBox(1.32, 1.2, 1.2, bodyMat, 0, 0.26, 0.14))
  head.add(createBox(0.92, 0.7, snout, bellyMat, 0, -0.06, 0.48 + snout / 2))
  head.add(createBox(0.34, 0.24, 0.2, dark, 0, 0.07, 0.48 + snout - 0.04))   // 鼻头
  head.add(createBox(0.6, 0.1, 0.14, dark, 0, -0.3, 0.48 + snout - 0.06))    // 嘴线
  ;[0.62, -0.62].forEach((x) => {
    head.add(createBox(0.26, 0.62, 0.72, bodyMat, x, -0.04, 0.44)) // 腮
  })

  // 面部花纹：眼罩（浣熊/貉）、鼻梁白斑（鹿/羚）、吻侧竖纹（獾）
  if (o.mask) {
    const maskMat = mat(o.mask === true ? '#1a1a1a' : o.mask)
    head.add(createBox(1.36, 0.32, 0.1, maskMat, 0, 0.42, 0.71))
    head.add(createBox(1.4, 0.1, 0.09, bellyMat, 0, 0.61, 0.7))   // 眼罩上方的白边
  }
  if (o.blaze) {
    head.add(createBox(0.32, 0.86, 0.08, bellyMat, 0, 0.34, 0.75))
    head.add(createBox(0.26, 0.62, 0.07, bellyMat, 0, 0.02, 0.48 + snout + 0.01))
  }
  if (o.faceBars) {
    ;[0.26, -0.26].forEach((x) => {
      head.add(createBox(0.15, 0.66, 0.06, dark, x, -0.05, 0.48 + snout + 0.01))
    })
  }
  if (o.cheekRuff) {
    // 络腮毛：猞猁/狒狒那圈往外炸开的颊毛
    ;[0.8, -0.8].forEach((x) => {
      const r = createBox(0.34, 0.94, 0.6, o.cheekRuff === true ? bodyMat : mat(o.cheekRuff), x, -0.02, 0.46)
      r.rotation.z = x > 0 ? -0.26 : 0.26
      head.add(r)
    })
  }
  if (o.beard) {
    head.add(createBox(0.42, 0.5, 0.32, o.beard === true ? dark : mat(o.beard), 0, -0.62, 0.82))
  }

  // 眼睛：深色眼窝 + 眼白 + 虹膜 + 瞳孔 + 高光。眼窝是关键——
  // 白色动物（斑马/北极狐）没有眼窝时眼白会直接消失在毛色里，只剩两个黑点。
  ;[0.4, -0.4].forEach((x) => {
    head.add(createBox(0.38, 0.36, 0.08, dark, x, 0.42, 0.72))
    head.add(createBox(0.3, 0.28, 0.1, M.eyeWhite, x, 0.42, 0.77))
    head.add(createBox(0.19, 0.2, 0.06, irisMat, x, 0.42, 0.83))
    head.add(createBox(0.13, 0.16, 0.06, M.black, x, 0.42, 0.86))
    head.add(createBox(0.06, 0.06, 0.05, M.eyeWhite, x - x * 0.22, 0.49, 0.88))
    head.add(createBox(0.34, 0.11, 0.16, dark, x, 0.63, 0.76))   // 眉弓
  })

  const ears = o.ears || (o.bigEars ? 'big' : (o.horns || o.antlers || o.bushyTail ? 'pointed' : 'round'))
  if (ears === 'long') {
    // 兔/长耳：两片竖起的窄板，微微外撇
    ;[0.42, -0.42].forEach((x) => {
      const tilt = x > 0 ? -0.12 : 0.12
      const ear = createBox(0.3, 1.28, 0.18, bodyMat, x, 1.3, -0.02)
      ear.rotation.z = tilt
      const inner = createBox(0.16, 0.98, 0.07, M.pink, x * 1.05, 1.32, 0.08)
      inner.rotation.z = tilt
      head.add(ear, inner)
    })
  } else if (ears === 'tiny') {
    ;[0.6, -0.6].forEach((x) => {
      head.add(createBox(0.26, 0.26, 0.14, bodyMat, x, 0.86, -0.04))
    })
  } else if (ears === 'big') {
    ;[0.74, -0.74].forEach((x) => {
      const tilt = x > 0 ? -0.16 : 0.16
      const ear = createBox(0.52, 0.82, 0.16, bodyMat, x, 1.06, -0.02)
      ear.rotation.z = tilt
      const inner = createBox(0.3, 0.52, 0.07, bellyMat, x * 1.03, 1.06, 0.08)
      inner.rotation.z = tilt
      head.add(ear, inner)
    })
  } else if (ears === 'pointed') {
    ;[0.6, -0.6].forEach((x) => {
      const tilt = x > 0 ? -0.2 : 0.2
      const base = createBox(0.32, 0.44, 0.16, bodyMat, x, 0.92, -0.04)
      base.rotation.z = tilt
      const tip = createBox(0.2, 0.36, 0.13, bodyMat, x * 1.16, 1.26, -0.04)
      tip.rotation.z = tilt * 1.3
      head.add(base, tip)
    })
  } else {
    ;[0.66, -0.66].forEach((x) => {
      const tilt = x > 0 ? -0.22 : 0.22
      const ear = createBox(0.4, 0.44, 0.16, bodyMat, x, 0.87, -0.06)
      ear.rotation.z = tilt
      const inner = createBox(0.24, 0.26, 0.07, bellyMat, x * 1.05, 0.87, 0.02)
      inner.rotation.z = tilt
      head.add(ear, inner)
    })
  }
  if (o.earTufts) {
    // 猞猁/松鼠耳尖那撮黑毛
    ;[0.6, -0.6].forEach((x) => {
      const t = createBox(0.1, 0.36, 0.1, dark, x * 1.2, 1.5, -0.04)
      t.rotation.z = x > 0 ? -0.26 : 0.26
      head.add(t)
    })
  }

  if (o.mane) {
    // 鬃毛用一圈积木围出头型轮廓，比一整块方板更像毛
    const maneMat = mat(o.mane)
    const ring = new THREE.Group()
    ring.position.set(0, 0.26, 0.0)
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2
      const seg = createBox(0.44, 0.52, 0.36, maneMat, Math.cos(a) * 0.88, Math.sin(a) * 0.88, -0.2)
      seg.rotation.z = a
      ring.add(seg)
    }
    head.add(ring)
  }
  if (o.antlers) {
    // 鹿角：一根主枝 + 前后两个分叉，和牛科的实心角完全不同
    ;[0.4, -0.4].forEach((x) => {
      const s = x > 0 ? 1 : -1
      const beam = createBox(0.13, 1.12, 0.13, hornMat, x, 1.3, -0.02)
      beam.rotation.z = s * 0.28
      const t1 = createBox(0.1, 0.58, 0.1, hornMat, x * 1.72, 1.74, 0.14)
      t1.rotation.z = s * 0.8
      const t2 = createBox(0.1, 0.48, 0.1, hornMat, x * 1.5, 1.96, -0.2)
      t2.rotation.z = s * 0.34
      head.add(beam, t1, t2)
    })
  } else if (o.horns === 'curved') {
    // 山羊/羱羊：向后弯的角，三段积木逐段加大倾角
    ;[0.42, -0.42].forEach((x) => {
      const s = x > 0 ? 1 : -1
      for (let i = 0; i < 3; i += 1) {
        const seg = createBox(0.17 - i * 0.025, 0.54, 0.17 - i * 0.025, hornMat,
          x + s * i * 0.1, 1.04 + i * 0.34, -0.06 - i * 0.24)
        seg.rotation.x = -0.34 - i * 0.3
        seg.rotation.z = s * (0.14 + i * 0.08)
        head.add(seg)
      }
    })
  } else if (o.horns === 'lyre') {
    // 藏羚/叉角羚：细长竖琴形，先外撇再内收
    ;[0.44, -0.44].forEach((x) => {
      const s = x > 0 ? 1 : -1
      for (let i = 0; i < 3; i += 1) {
        const seg = createBox(0.12, 0.5, 0.12, hornMat, x + s * i * 0.11, 1.06 + i * 0.36, -0.02 + i * 0.02)
        seg.rotation.z = s * (0.3 - i * 0.16)
        head.add(seg)
      }
    })
  } else if (o.horns) {
    ;[0.44, -0.44].forEach((x) => {
      const horn = createBox(0.17, 1.2, 0.17, hornMat, x, 1.06, -0.08)
      horn.rotation.z = x > 0 ? 0.25 : -0.25
      const tip = createBox(0.15, 0.68, 0.15, hornMat, x * 1.55, 1.58, -0.02)
      tip.rotation.z = x > 0 ? 0.62 : -0.62
      head.add(horn, tip)
    })
  }
  if (o.tusks) {
    ;[0.4, -0.4].forEach((x) => {
      const tusk = createBox(0.19, 0.74, 0.19, M.white, x, -0.52, 1.1)
      tusk.rotation.x = -0.18
      head.add(tusk)
    })
  }
  if (o.saberTeeth) {
    ;[0.32, -0.32].forEach((x) => {
      const tooth = createBox(0.16, 1.05, 0.16, M.white, x, -0.92, 1.12)
      tooth.rotation.x = -0.14
      head.add(tooth)
    })
  }

  /* ---- 四肢：大腿 / 小腿 / 蹄三段，站姿略微外八 ---- */
  const legs = []
  ;[[0.78, 1.05], [-0.78, 1.05], [0.78, -1.05], [-0.78, -1.05]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.98, z)
    if (o.low) { leg.position.y = 1.54; leg.scale.y = 0.78 }
    leg.add(createBox(0.66, 1.12, 0.8, bodyMat, 0, -0.5, 0))
    leg.add(createBox(0.5, 1.02, 0.6, bodyMat, 0, -1.46, 0.03))
    leg.add(createBox(0.58, 0.24, 0.72, hoofMat, 0, -1.86, 0.07))
    if (o.stripe) {
      // 斑马的腿也有横纹，缺了会显得只有身子是斑马
      leg.add(createBox(0.7, 0.16, 0.84, dark, 0, -0.2, 0))
      leg.add(createBox(0.55, 0.14, 0.65, dark, 0, -1.1, 0.03))
      leg.add(createBox(0.55, 0.14, 0.65, dark, 0, -1.6, 0.03))
    }
    if (o.socks) {
      // 黑袜：狼/狐/鹿的深色小腿
      leg.add(createBox(0.54, 0.72, 0.64, dark, 0, -1.58, 0.03))
    }
    g.add(leg)
    legs.push(leg)
  })

  /* ---- 尾巴：按物种换形态 ---- */
  const tail = new THREE.Group()
  tail.position.set(0, 0.2, -1.66)
  torso.add(tail)
  const tailBase = createBox(0.24, 0.26, 1.0, bodyMat, 0, 0.06, -0.5)
  tailBase.rotation.x = 0.16
  tail.add(tailBase)
  const tailKind = o.tail || (o.bushyTail ? 'bushy' : 'plain')
  if (tailKind === 'bushy') {
    tail.add(createBox(0.64, 0.64, 0.92, bellyMat, 0, 0.26, -1.16))
    tail.add(createBox(0.5, 0.5, 0.42, bellyMat, 0, 0.36, -1.62))
  } else if (tailKind === 'ringed') {
    // 浣熊：粗尾 + 四五道环纹
    tail.add(createBox(0.46, 0.46, 0.92, bodyMat, 0, 0.22, -1.14))
    for (let i = 0; i < 4; i += 1) {
      tail.add(createBox(0.49, 0.49, 0.15, dark, 0, 0.22, -0.8 - i * 0.3))
    }
    tail.add(createBox(0.4, 0.4, 0.28, dark, 0, 0.26, -1.66))
  } else if (tailKind === 'flat') {
    // 河狸：桨状扁尾
    const paddle = createBox(0.86, 0.14, 1.36, dark, 0, 0.02, -1.16)
    paddle.rotation.x = 0.12
    tail.add(paddle)
  } else if (tailKind === 'long') {
    // 猴：细长上卷，几段逐段翘起
    for (let i = 0; i < 4; i += 1) {
      const seg = createBox(0.18, 0.18, 0.62, bodyMat, 0, 0.08 + i * 0.26, -1.06 - i * 0.16)
      seg.rotation.x = -0.42 + i * 0.34
      tail.add(seg)
    }
    tail.add(createBox(0.16, 0.16, 0.3, dark, 0, 0.86, -1.32))
  } else if (tailKind === 'tufted') {
    tail.add(createBox(0.14, 0.14, 0.86, bodyMat, 0, 0.14, -1.1))
    tail.add(createBox(0.3, 0.3, 0.34, dark, 0, 0.18, -1.62))
  } else {
    tail.add(createBox(0.2, 0.22, 0.72, bodyMat, 0, 0.18, -1.2))
    tail.add(createBox(0.34, 0.36, 0.3, dark, 0, 0.24, -1.56))
  }

  let acting = false
  let timer = 0
  // 小跑步态：左前与右后同相，右前与左后反相
  const phase = [0, Math.PI, Math.PI, 0]
  return {
    root,
    update(t) {
      if (!acting) {
        const k = t * 3.2
        legs.forEach((leg, i) => { leg.rotation.x = Math.sin(k + phase[i]) * 0.3 })
        head.rotation.y = Math.sin(t * 0.8) * 0.13
        head.rotation.x = Math.sin(t * 1.4) * 0.05
        tail.rotation.y = Math.sin(t * 1.7) * 0.22
        torso.position.y = torsoY + Math.sin(k * 2) * 0.035
        root.position.y = 0
      } else {
        timer += 1 / 60
        root.position.y = Math.abs(Math.sin(timer * Math.PI / 0.8)) * 1.2
        head.rotation.x = -0.28
        if (timer > 0.8) { acting = false; head.rotation.x = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 鸟类：企鹅直立 / 巨嘴鸟大喙 / 猫头鹰大眼 / 涉禽长腿 / 猛禽展翼 */
function makeBird(o = {}) {
  const bodyMat = mat(o.color || '#e6b54a')
  const bellyMat = mat(o.belly || '#f7f2e6')
  const dark = mat(o.dark || '#2a2218')
  const beakMat = mat(o.beak || '#f2a01e')
  const legMat = mat(o.legColor || '#d08a3a')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const upright = !!o.upright
  // 走禽（鸵鸟/鸸鹋/美洲鸵/鹤）：细长脖子 + 长腿，这是它们的辨识核心
  const longNeck = !!o.longNeck
  // 走禽比例：躯干要够大（占全身约 1/4），否则会变成「小方块 + 细杆脖子」。
  // 腿 2.3 / 躯干 1.5 / 脖 1.85 / 头 0.78 —— 接近真实鸵鸟、鹤的体块分布。
  const neckH = longNeck ? 1.85 : 0
  const torsoW = upright ? 1.5 : longNeck ? 1.7 : 1.3
  const torsoH = upright ? 2.2 : longNeck ? 1.5 : 1.5
  const torsoD = upright ? 1.3 : longNeck ? 2.1 : 1.5
  const torsoY = upright ? 1.5 : longNeck ? 1.3 : 1.25
  const torsoTop = torsoY + torsoH / 2
  const torso = createBox(torsoW, torsoH, torsoD, bodyMat, 0, torsoY, 0)
  torso.add(
    createBox(
      upright ? 1.15 : longNeck ? 1.35 : 1.0,
      upright ? 1.7 : longNeck ? 1.15 : 1.1,
      upright ? 0.7 : longNeck ? 1.5 : 1.2,
      bellyMat,
      0,
      upright ? -0.1 : -0.15,
      upright ? 0.42 : 0.45
    )
  )
  g.add(torso)

  const head = new THREE.Group()
  // 非 longNeck 保持原来的 2.1 基准；longNeck 从躯干顶面起算，避免脖子与躯干脱节。
  const headBase = longNeck ? torsoTop : 2.1
  head.position.set(0, (upright ? 2.85 : headBase) + neckH, 0.25)
  g.add(head)
  if (longNeck) {
    // 脖子是裸露皮肤，不用羽毛色；略加粗，避免远看像根细杆
    const neckMat = mat(o.neckColor || o.legColor || o.color || '#e6b54a')
    const neckBottom = torsoTop - 0.2
    const neckTop = headBase + neckH + 0.15
    g.add(createBox(0.36, neckTop - neckBottom, 0.38, neckMat, 0, (neckTop + neckBottom) / 2, 0.16))
  }
  head.add(createBox(longNeck ? 0.78 : 0.95, longNeck ? 0.74 : 0.9, longNeck ? 0.82 : 0.95, bodyMat, 0, 0, 0))
  // 丹顶鹤的红色头顶：一块就够，是它最直接的辨识点
  if (o.crown) {
    head.add(createBox(0.4, 0.16, 0.4, mat(o.crown), 0, longNeck ? 0.42 : 0.5, 0.02))
  }
  if (o.bigEyes) {
    ;[0.3, -0.3].forEach((x) => {
      head.add(createBox(0.4, 0.4, 0.14, M.eyeWhite, x, 0.1, 0.48))
      head.add(createBox(0.2, 0.24, 0.15, M.eyeGold, x, 0.1, 0.56))
      head.add(createBox(0.09, 0.16, 0.16, M.black, x, 0.1, 0.64))
      head.add(createBox(0.2, 0.45, 0.2, bodyMat, x * 1.5, 0.62, -0.1))
    })
  } else {
    // 长颈鸟的头更小，五官要贴到新的表面上，否则会悬空
    const fz = longNeck ? 0.42 : 0.5
    ;[0.3, -0.3].forEach((x) => {
      head.add(createBox(0.2, 0.2, 0.1, M.eyeWhite, x, 0.15, fz))
      head.add(createBox(0.1, 0.14, 0.11, M.black, x, 0.15, fz + 0.06))
    })
  }
  const beakLen = o.bigBeak ? 1.6 : 0.5
  const beakZ = (longNeck ? 0.4 : 0.48) + beakLen / 2
  head.add(createBox(o.bigBeak ? 0.55 : 0.42, o.bigBeak ? 0.5 : 0.3, beakLen, beakMat, 0, -0.1, beakZ))
  if (o.bigBeak) head.add(createBox(0.5, 0.12, 1.5, M.black, 0, -0.32, 0.48 + beakLen / 2))

  const wings = []
  ;[1, -1].forEach((s) => {
    const w = new THREE.Group()
    w.position.set(s * (upright ? 0.8 : longNeck ? 0.86 : 0.72), upright ? 1.6 : longNeck ? 1.4 : 1.35, 0)
    if (o.wideWings) {
      w.add(createBox(1.8, 0.2, 1.1, bodyMat, s * 0.9, 0, 0))
      w.add(createBox(1.0, 0.18, 0.8, dark, s * 1.7, -0.05, -0.1))
    } else {
      w.add(createBox(0.28, upright ? 1.3 : longNeck ? 1.05 : 0.9, upright ? 0.6 : 1.3, bodyMat, s * 0.12, -0.1, 0))
    }
    g.add(w)
    wings.push(w)
  })

  const legLen = o.longLegs ? (longNeck ? 2.3 : 1.9) : 0.6
  const legW = longNeck ? 0.2 : 0.16
  ;[0.32, -0.32].forEach((x) => {
    g.add(createBox(legW, legLen, legW, legMat, x, 0.45 - legLen / 2 + (upright ? 0.35 : 0.7), 0))
    g.add(createBox(longNeck ? 0.5 : 0.42, 0.12, longNeck ? 0.68 : 0.55, legMat, x, 0.1, 0.18))
  })
  if (!upright) g.add(createBox(0.8, 0.2, 0.9, bodyMat, 0, longNeck ? 1.2 : 1.05, longNeck ? -1.05 : -0.9))
  // 始祖鸟：长尾而非短尾羽，和现代鸟区分开
  if (o.longTail) {
    for (let i = 0; i < 4; i += 1) {
      const t = createBox(0.18, 0.1, 0.85, bodyMat, 0, 1.05 - i * 0.06, -1.2 - i * 0.75)
      t.rotation.x = 0.12 * i
      g.add(t)
    }
  }
  if (upright) {
    head.add(createBox(0.42, 0.28, 0.5, beakMat, 0, -0.12, 0.72))
    g.add(createBox(1.0, 0.25, 0.5, bodyMat, 0, 0.3, -0.75))
  }

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      if (!acting) {
        wings.forEach((w, i) => { w.rotation.z = Math.sin(t * 2.2 + i) * (upright ? 0.18 : 0.3) })
        head.rotation.y = Math.sin(t * 1.2) * 0.16
        g.position.y = upright ? 0 : Math.sin(t * 2) * 0.08
      } else {
        timer += 1 / 60
        wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.5 + Math.sin(timer * 22) * 0.45) })
        g.position.y = Math.abs(Math.sin(timer * 10)) * 0.5
        if (timer > 1.1) acting = false
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 鲸 / 海豚 / 鲨鱼 / 海豹：横向长体 + 尾鳍 + 背鳍 + 胸鳍 */
function makeWhale(o = {}) {
  const bodyMat = mat(o.color || '#6f8fa8')
  const bellyMat = mat(o.belly || '#d9e6ee')
  const finMat = mat(o.fin || o.color || '#5a7d96')
  const shark = !!o.shark
  // 露脊鲸：无背鳍 + 头部白色胼胝体 + 弓形下颌
  const noDorsal = !!o.noDorsal
  const callosities = !!o.callosities
  const bowJaw = !!o.bowJaw
  // 独角鲸：螺旋长牙 + 圆钝额隆 + 斑驳体色
  const tusk = !!o.tusk
  const melon = !!o.melon
  const mottled = !!o.mottled
  const calloMat = mat('#e6e2d8')
  const tuskMat = mat('#efe8d6')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)
  root.position.y = 1.4

  g.add(createBox(2.0, 1.8, 5.0, bodyMat, 0, 0, 0))
  g.add(createBox(1.7, 0.5, 4.2, bellyMat, 0, -0.7, 0.2))
  g.add(createBox(shark ? 1.4 : 1.7, shark ? 0.9 : 1.2, 1.2, bodyMat, 0, -0.1, 2.8))
  if (shark) {
    g.add(createBox(1.2, 0.18, 0.9, M.white, 0, -0.6, 3.1))
    for (let i = 0; i < 5; i += 1) {
      g.add(createBox(0.14, 0.22, 0.14, M.white, -0.45 + i * 0.22, -0.48, 3.35))
    }
  }

  if (melon) {
    // 圆钝额隆：独角鲸 / 白鲸头部没有喙，前端是圆球状
    g.add(createBox(1.5, 1.35, 0.9, bodyMat, 0, 0.1, 3.6))
    g.add(createBox(1.15, 1.0, 0.55, bodyMat, 0, 0.05, 4.2))
  }
  if (bowJaw) {
    // 露脊鲸：下颌呈弓形向上翘，口裂在头的背面
    g.add(createBox(1.5, 0.55, 1.5, bellyMat, 0, 0.05, 3.9))
    g.add(createBox(1.2, 0.4, 0.8, bellyMat, 0, 0.35, 4.7))
    g.add(createBox(1.3, 0.5, 1.3, bodyMat, 0, -0.55, 3.7))
  }
  if (callosities) {
    // 露脊鲸头部白色胼胝体：参考图里最醒目的识别特征
    ;[[0, 0.72, 3.4], [0.55, 0.6, 3.1], [-0.55, 0.6, 3.1], [0, 0.6, 2.6], [0.7, 0.3, 3.6], [-0.7, 0.3, 3.6]]
      .forEach(([x, y, z]) => {
        g.add(createBox(0.42, 0.2, 0.42, calloMat, x, y, z))
      })
  }
  if (tusk) {
    // 独角鲸：左上颌伸出的螺旋长牙，长度可达体长一半
    const tuskG = new THREE.Group()
    tuskG.position.set(0.28, 0.1, 4.45)
    const tuskLen = 3.4
    for (let i = 0; i < 9; i += 1) {
      const w = 0.2 - i * 0.016
      tuskG.add(createBox(w, w, tuskLen / 9, tuskMat, 0, 0, (i + 0.5) * (tuskLen / 9)))
    }
    // 螺旋纹：沿牙体加几道浅色环
    for (let i = 1; i < 8; i += 1) {
      tuskG.add(createBox(0.24 - i * 0.016, 0.24 - i * 0.016, 0.07, mat('#c8bfa8'), 0, 0, i * (tuskLen / 9)))
    }
    tuskG.rotation.x = -0.08
    g.add(tuskG)
  }
  if (mottled) {
    // 独角鲸：成体背部灰黑带白色斑驳（稀疏点缀，避免像贴片）
    ;[[-0.55, 1.5], [0.4, 0.9], [-0.2, 0.2], [0.6, -0.6], [-0.5, -1.3], [0.25, -1.9], [0.0, 1.9]]
      .forEach(([x, z]) => {
        g.add(createBox(0.3, 0.05, 0.3, mat('#d8e0e6'), x, 0.91, z))
      })
  }

  const tail = new THREE.Group()
  tail.position.set(0, 0, -2.6)
  tail.add(createBox(0.7, 0.7, 1.2, bodyMat, 0, 0, -0.5))
  if (melon) {
    // 独角鲸 / 白鲸：尾柄粗壮，尾叶宽而圆
    tail.add(createBox(0.9, 0.8, 1.0, bodyMat, 0, 0, -1.2))
    tail.add(createBox(2.6, 0.24, 0.9, finMat, 0, 0.5, -1.9))
    tail.add(createBox(1.7, 0.2, 0.7, finMat, 0, -0.42, -1.9))
  } else {
    tail.add(createBox(2.2, 0.22, 0.9, finMat, 0, 0.5, -1.15))
    tail.add(createBox(1.6, 0.22, 0.8, finMat, 0, -0.45, -1.15))
  }
  g.add(tail)

  // 背鳍：露脊鲸没有背鳍（参考图里背部光滑）
  if (!noDorsal) g.add(createBox(0.22, shark ? 1.1 : 0.8, 0.9, finMat, 0, shark ? 1.4 : 1.1, -0.2))
  // 露脊鲸尾叶宽大、边缘呈锯齿状
  if (noDorsal) {
    tail.add(createBox(2.8, 0.2, 0.8, finMat, 0, 0.5, -1.15))
    ;[-1.4, -0.9, -0.4, 0.4, 0.9, 1.4].forEach((x) => {
      tail.add(createBox(0.22, 0.22, 0.3, finMat, x, 0.5, -1.6))
    })
  }
  ;[1, -1].forEach((s) => {
    const flip = new THREE.Group()
    flip.position.set(s * 1.1, -0.3, 0.5)
    flip.add(createBox(1.2, 0.2, 0.7, finMat, s * 0.5, 0, 0))
    g.add(flip)
  })
  ;[0.75, -0.75].forEach((x) => {
    g.add(createBox(0.16, 0.16, 0.1, M.eyeWhite, x, 0.3, 2.1))
    g.add(createBox(0.08, 0.11, 0.11, M.black, x, 0.3, 2.17))
  })
  if (o.blowhole) g.add(createBox(0.3, 0.12, 0.3, M.black, 0, 0.95, 1.2))

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      if (!acting) {
        tail.rotation.y = Math.sin(t * 2.4) * 0.3
        root.position.y = 1.4 + Math.sin(t * 1.4) * 0.18
        root.rotation.z = Math.sin(t * 1.1) * 0.05
      } else {
        timer += 1 / 60
        root.position.y = 1.4 + Math.abs(Math.sin(timer * Math.PI / 1.1)) * 2.4
        root.rotation.x = -0.3
        if (timer > 1.1) { acting = false; root.rotation.x = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/**
 * 海牛科（海牛 / 儒艮）：圆胖纺锤体 + 无背鳍 + 桨状扁平圆尾 + 短吻厚唇。
 * 之前套用鲸鱼骨架会多出背鳍和水平尾叶，与实拍参考图完全不同。
 * dugong=true 时吻部更短、尾缘呈新月形凹口（儒艮），海牛尾缘为圆弧。
 */
function makeSirenian(o = {}) {
  const skin = mat(o.color || '#7d8480')
  const belly = mat(o.belly || '#9aa09a')
  const dark = mat(o.dark || '#4a504c')
  const algae = mat(o.algae || '#6f7f5e')
  const dugong = !!o.dugong
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)
  root.position.y = 1.25

  // 躯干：中段最粗，前后收窄成纺锤
  g.add(createBox(2.5, 2.1, 2.6, skin, 0, 0, 0))
  g.add(createBox(2.9, 2.5, 2.0, skin, 0, 0.05, 0.1))
  g.add(createBox(2.2, 1.9, 1.6, skin, 0, 0, -1.7))
  g.add(createBox(1.7, 1.45, 1.5, skin, 0, -0.05, -2.9))
  g.add(createBox(2.2, 0.5, 4.4, belly, 0, -1.0, -0.4))

  // 背部藻斑：海牛常被藻类附着，参考图里非常明显
  ;[[-0.6, 0.9, 0.7], [0.5, 1.0, -0.3], [-0.3, 0.95, -1.4], [0.7, 0.85, 0.9], [0.1, 0.9, 1.5]]
    .forEach(([x, y, z]) => {
      g.add(createBox(0.7, 0.08, 0.8, algae, x, y + 0.36, z))
    })
  // 体侧皮肤褶皱
  ;[-0.9, -0.2, 0.5].forEach((z) => {
    g.add(createBox(2.94, 0.1, 0.12, dark, 0, 0.3, z))
  })

  // 头：短而圆钝，吻部宽厚，无喙
  const head = new THREE.Group()
  head.position.set(0, 0.15, 2.5)
  g.add(head)
  head.add(createBox(1.75, 1.6, 1.3, skin, 0, 0, 0.3))
  head.add(createBox(1.45, 1.15, 0.8, skin, 0, -0.18, 1.15))
  // 厚唇：上唇前突覆盖下颌
  head.add(createBox(1.3, 0.42, 0.3, belly, 0, -0.28, 1.6))
  head.add(createBox(0.95, 0.3, 0.3, dark, 0, -0.62, 1.5))
  // 鼻孔在吻端上方
  ;[0.2, -0.2].forEach((x) => {
    head.add(createBox(0.14, 0.1, 0.1, dark, x, 0.22, 1.56))
  })
  // 小眼睛：海牛视觉退化，眼睛很小
  ;[0.86, -0.86].forEach((x) => {
    head.add(createBox(0.1, 0.14, 0.2, M.black, x, 0.2, 0.7))
  })
  // 吻部触毛
  ;[-0.4, -0.15, 0.15, 0.4].forEach((x) => {
    head.add(createBox(0.04, 0.2, 0.04, M.white, x, -0.45, 1.72))
  })

  // 胸前一对桨状鳍肢：位置靠前，短而宽
  const flippers = []
  ;[1, -1].forEach((s) => {
    const fl = new THREE.Group()
    fl.position.set(s * 1.25, -0.5, 1.35)
    fl.add(createBox(0.75, 0.22, 0.6, skin, s * 0.4, 0, 0))
    fl.add(createBox(0.6, 0.16, 0.8, skin, s * 0.95, -0.05, -0.3))
    fl.rotation.z = s * -0.35
    g.add(fl)
    flippers.push(fl)
  })

  // 尾：扁平桨状，竖直方向展开（区别于鲸类的水平尾叶）
  const tail = new THREE.Group()
  tail.position.set(0, 0, -3.7)
  tail.add(createBox(1.2, 0.5, 0.9, skin, 0, 0, -0.3))
  if (dugong) {
    // 儒艮：尾缘中央凹入呈新月形
    tail.add(createBox(0.55, 0.2, 1.1, skin, 0.85, 0, -1.1))
    tail.add(createBox(0.55, 0.2, 1.1, skin, -0.85, 0, -1.1))
    tail.add(createBox(0.4, 0.2, 0.5, skin, 0.95, 0, -1.85))
    tail.add(createBox(0.4, 0.2, 0.5, skin, -0.95, 0, -1.85))
  } else {
    // 海牛：尾缘圆弧
    tail.add(createBox(1.5, 0.22, 0.9, skin, 0, 0, -0.95))
    tail.add(createBox(2.1, 0.2, 0.9, skin, 0, 0, -1.6))
    tail.add(createBox(1.5, 0.18, 0.5, skin, 0, 0, -2.15))
  }
  g.add(tail)

  return {
    root,
    update(t) {
      // 海牛游动缓慢：尾上下摆（竖直平面），身体轻微起伏
      tail.rotation.x = Math.sin(t * 1.5) * 0.32
      tail.rotation.y = Math.sin(t * 0.9) * 0.1
      flippers.forEach((fl, i) => { fl.rotation.x = Math.sin(t * 1.5 + i * 1.3) * 0.22 })
      root.position.y = 1.25 + Math.sin(t * 1.0) * 0.14
      root.rotation.z = Math.sin(t * 0.8) * 0.04
    },
    trigger() {}
  }
}

/**
 * 蝠鲼：菱形宽翼展胸鳍 + 头部一对头鳍 + 细长鞭状尾 + 背黑腹白。
 * 之前套用鲨鱼骨架（背鳍 + 鱼尾），与实拍参考图差异最大。
 */
function makeManta(o = {}) {
  const back = mat(o.color || '#2a2e38')
  const belly = mat(o.belly || '#f2f4f6')
  const dark = mat(o.dark || '#14161c')
  const mark = mat(o.mark || '#dfe6ee')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)
  root.position.y = 1.3

  // 中央体盘：宽而扁
  g.add(createBox(1.9, 0.62, 2.5, back, 0, 0, 0))
  g.add(createBox(1.5, 0.5, 0.8, back, 0, 0, -1.55))
  g.add(createBox(1.7, 0.2, 2.3, belly, 0, -0.36, 0.05))

  // 左右胸鳍：三角翼，翼尖上翘；分两段便于拍动
  const wings = []
  ;[1, -1].forEach((s) => {
    const wing = new THREE.Group()
    wing.position.set(s * 0.95, 0, 0.1)
    wing.add(createBox(1.5, 0.3, 2.2, back, s * 0.75, 0, 0))
    wing.add(createBox(1.3, 0.22, 1.7, back, s * 2.0, 0.03, -0.15))
    wing.add(createBox(1.1, 0.16, 1.1, back, s * 3.05, 0.1, -0.5))
    wing.add(createBox(0.8, 0.12, 0.55, back, s * 3.85, 0.22, -0.9))
    // 翼下白色
    wing.add(createBox(1.4, 0.1, 2.0, belly, s * 0.75, -0.18, 0))
    wing.add(createBox(1.2, 0.08, 1.5, belly, s * 2.0, -0.12, -0.15))
    wing.add(createBox(0.9, 0.06, 0.9, belly, s * 3.05, -0.04, -0.5))
    // 背部白色肩斑：参考图里非常醒目
    wing.add(createBox(0.9, 0.06, 0.5, mark, s * 0.8, 0.18, 0.75))
    wing.add(createBox(0.5, 0.06, 0.35, mark, s * 1.9, 0.14, 0.55))
    g.add(wing)
    wings.push(wing)
  })

  // 头部：前端宽口，口前一对向内卷的头鳍
  const head = new THREE.Group()
  head.position.set(0, 0, 1.35)
  g.add(head)
  head.add(createBox(1.7, 0.5, 0.55, back, 0, 0, 0.2))
  head.add(createBox(1.5, 0.16, 0.5, belly, 0, -0.28, 0.2))
  // 眼睛在头侧
  ;[0.88, -0.88].forEach((x) => {
    head.add(createBox(0.1, 0.18, 0.2, M.black, x, 0.05, 0.15))
  })
  // 头鳍：左右各一，向前伸出并略内卷
  const lobes = []
  ;[1, -1].forEach((s) => {
    const lobe = new THREE.Group()
    lobe.position.set(s * 0.68, -0.05, 0.45)
    lobe.add(createBox(0.3, 0.14, 0.75, back, 0, 0, 0.35))
    lobe.add(createBox(0.22, 0.12, 0.5, back, -s * 0.12, 0, 0.9))
    lobe.add(createBox(0.16, 0.1, 0.3, back, -s * 0.28, 0, 1.2))
    head.add(lobe)
    lobes.push(lobe)
  })
  // 鳃裂：腹面五对
  for (let i = 0; i < 5; i += 1) {
    ;[0.45, -0.45].forEach((x) => {
      g.add(createBox(0.35, 0.05, 0.07, dark, x, -0.47, 0.9 - i * 0.22))
    })
  }
  // 背部小隆起
  g.add(createBox(0.3, 0.12, 0.6, back, 0, 0.34, -0.4))

  // 尾：细长鞭状，无尾鳍
  const tail = new THREE.Group()
  tail.position.set(0, 0, -1.95)
  tail.add(createBox(0.22, 0.18, 1.4, back, 0, 0, -0.7))
  tail.add(createBox(0.14, 0.12, 1.5, back, 0, 0, -2.1))
  tail.add(createBox(0.08, 0.08, 1.5, back, 0, 0, -3.5))
  g.add(tail)

  return {
    root,
    update(t) {
      // 蝠鲼靠胸鳍上下拍动前进，像鸟拍翅
      wings.forEach((w, i) => {
        const s = i === 0 ? 1 : -1
        w.rotation.z = s * Math.sin(t * 1.9) * 0.34
      })
      // 头鳍缓慢开合
      lobes.forEach((l, i) => { l.rotation.y = (i === 0 ? 1 : -1) * Math.sin(t * 0.8) * 0.18 })
      tail.rotation.x = Math.sin(t * 1.9 + 0.9) * 0.12
      root.position.y = 1.3 + Math.sin(t * 1.2) * 0.2
      root.rotation.z = Math.sin(t * 0.7) * 0.05
    },
    trigger() {}
  }
}

/**
 * 鲨鱼：纺锤体 + 尖吻 + 5 道鳃裂 + 大胸鳍 + 异歪尾（上叶长、下叶短）。
 * 之前套用鲸鱼骨架加 shark 开关，没有鳃裂和异歪尾。
 * kind 区分体型：white 粗壮凶猛 / whale 宽扁大头 / reef 修长。
 */
function makeShark(o = {}) {
  const kind = o.kind || 'reef'
  const bodyMat = mat(o.color || '#6f8496')
  const bellyMat = mat(o.belly || '#eef2f5')
  const finMat = mat(o.fin || o.color || '#5a6f80')
  const dark = mat(o.dark || '#3a4854')
  const spot = mat(o.spot || '#f4f6f8')
  // 体型参数
  const P = {
    white: { w: 2.3, h: 2.1, len: 5.2, headW: 1.9, headH: 1.5, snout: 1.5, tailLen: 1.7 },
    whale: { w: 2.9, h: 1.9, len: 5.6, headW: 2.9, headH: 1.4, snout: 0.7, tailLen: 1.9 },
    reef: { w: 1.7, h: 1.5, len: 5.6, headW: 1.4, headH: 1.1, snout: 1.3, tailLen: 1.6 }
  }[kind] || {}
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)
  root.position.y = 1.4

  // 躯干：中段最粗
  g.add(createBox(P.w, P.h, P.len * 0.55, bodyMat, 0, 0, 0))
  g.add(createBox(P.w * 0.9, P.h * 0.86, P.len * 0.22, bodyMat, 0, 0.02, -P.len * 0.38))
  g.add(createBox(P.w * 0.7, P.h * 0.68, P.len * 0.2, bodyMat, 0, 0.05, -P.len * 0.57))
  // 腹部浅色
  g.add(createBox(P.w * 0.86, P.h * 0.26, P.len * 0.6, bellyMat, 0, -P.h * 0.38, 0.1))

  // 头：前端收窄成尖吻（鲸鲨例外：头宽而扁、吻端钝）
  const head = new THREE.Group()
  head.position.set(0, 0, P.len * 0.27)
  g.add(head)
  head.add(createBox(P.headW, P.headH, P.len * 0.2, bodyMat, 0, 0, 0.2))
  head.add(createBox(P.headW * 0.82, P.headH * 0.8, P.snout * 0.55, bodyMat, 0, -0.05, 0.6 + P.snout * 0.25))
  if (kind === 'whale') {
    // 鲸鲨：吻端宽扁，口裂宽大位于吻端腹面
    head.add(createBox(P.headW * 0.92, P.headH * 0.6, P.snout * 0.4, bodyMat, 0, -0.1, 0.6 + P.snout * 0.65))
    head.add(createBox(P.headW * 0.72, 0.22, 0.3, dark, 0, -P.headH * 0.42, 0.72 + P.snout * 0.5))
    // 背部白色斑点阵列：鲸鲨最具辨识度的特征
    for (let i = 0; i < 6; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        const x = (j - 1) * P.w * 0.3 + ((i + j) % 2 ? 0.18 : -0.18)
        g.add(createBox(0.26, 0.07, 0.26, spot, x, P.h * 0.5 + 0.02, 1.6 - i * 0.75))
      }
    }
    for (let i = 0; i < 4; i += 1) {
      head.add(createBox(0.2, 0.07, 0.2, spot, (i % 2 ? 0.6 : -0.6), P.headH * 0.5 + 0.02, 0.1 + i * 0.3))
    }
  } else {
    // 尖吻
    head.add(createBox(P.headW * 0.6, P.headH * 0.55, P.snout * 0.45, bodyMat, 0, -0.1, 0.62 + P.snout * 0.68))
    head.add(createBox(P.headW * 0.36, P.headH * 0.36, P.snout * 0.36, bodyMat, 0, -0.16, 0.62 + P.snout * 1.0))
    // 弧形口裂 + 牙齿
    head.add(createBox(P.headW * 0.62, 0.16, 0.16, dark, 0, -P.headH * 0.38, 0.58 + P.snout * 0.55))
    for (let i = 0; i < 5; i += 1) {
      head.add(createBox(0.1, 0.16, 0.1, M.white, -P.headW * 0.24 + i * P.headW * 0.12, -P.headH * 0.44, 0.62 + P.snout * 0.58))
    }
  }
  // 眼睛：鲨鱼眼小而黑
  ;[P.headW * 0.51, -P.headW * 0.51].forEach((x) => {
    head.add(createBox(0.1, 0.2, 0.22, M.black, x, 0.12, 0.35))
  })

  // 鳃裂：5 道，位于头后体侧
  for (let i = 0; i < 5; i += 1) {
    ;[1, -1].forEach((s) => {
      g.add(createBox(0.06, P.h * 0.42, 0.09, dark, s * (P.w / 2 + 0.01), 0.05, P.len * 0.24 - i * 0.22))
    })
  }

  // 背鳍：三角形高耸；鲸鲨背鳍较小且靠后
  const dorsalZ = kind === 'whale' ? -P.len * 0.18 : -P.len * 0.05
  const dorsalH = kind === 'whale' ? 0.75 : 1.25
  const dorsal = new THREE.Group()
  dorsal.position.set(0, P.h * 0.5, dorsalZ)
  dorsal.add(createBox(0.22, dorsalH * 0.55, 0.95, finMat, 0, dorsalH * 0.27, 0))
  dorsal.add(createBox(0.18, dorsalH * 0.42, 0.6, finMat, 0, dorsalH * 0.68, -0.14))
  dorsal.add(createBox(0.14, dorsalH * 0.25, 0.32, finMat, 0, dorsalH * 0.95, -0.26))
  g.add(dorsal)

  // 胸鳍：大型镰刀状，向两侧后下方伸展
  const fins = []
  ;[1, -1].forEach((s) => {
    const fin = new THREE.Group()
    fin.position.set(s * P.w * 0.48, -P.h * 0.2, P.len * 0.16)
    fin.add(createBox(0.95, 0.18, 0.8, finMat, s * 0.45, -0.08, -0.1))
    fin.add(createBox(0.85, 0.14, 0.6, finMat, s * 1.2, -0.28, -0.35))
    fin.add(createBox(0.7, 0.1, 0.38, finMat, s * 1.85, -0.52, -0.62))
    fin.rotation.z = s * -0.2
    g.add(fin)
    fins.push(fin)
  })
  // 腹鳍 + 臀鳍
  ;[0.5, -0.5].forEach((x) => {
    g.add(createBox(0.4, 0.1, 0.5, finMat, x * P.w * 0.5, -P.h * 0.52, -P.len * 0.28))
  })
  g.add(createBox(0.14, 0.4, 0.5, finMat, 0, -P.h * 0.58, -P.len * 0.46))

  // 尾：异歪尾，上叶显著长于下叶
  const tail = new THREE.Group()
  tail.position.set(0, 0.05, -P.len * 0.66)
  tail.add(createBox(P.w * 0.42, P.h * 0.4, P.tailLen * 0.6, bodyMat, 0, 0, -P.tailLen * 0.3))
  tail.add(createBox(P.w * 0.26, P.h * 0.26, P.tailLen * 0.5, bodyMat, 0, 0.04, -P.tailLen * 0.8))
  // 上叶：长而斜向后上
  const up = new THREE.Group()
  up.position.set(0, 0.1, -P.tailLen * 0.95)
  up.add(createBox(0.2, 0.55, 0.85, finMat, 0, 0.35, -0.3))
  up.add(createBox(0.16, 0.5, 0.7, finMat, 0, 0.85, -0.65))
  up.add(createBox(0.12, 0.4, 0.5, finMat, 0, 1.3, -0.95))
  up.rotation.x = -0.35
  tail.add(up)
  // 下叶：短小
  tail.add(createBox(0.18, 0.45, 0.55, finMat, 0, -0.38, -P.tailLen * 0.9))
  g.add(tail)

  return {
    root,
    update(t) {
      // 鲨鱼靠身体后半段左右摆动推进
      tail.rotation.y = Math.sin(t * 2.6) * 0.36
      tail.rotation.x = Math.sin(t * 2.6 + 0.6) * 0.08
      fins.forEach((f, i) => { f.rotation.x = Math.sin(t * 1.4 + i * 1.2) * 0.12 })
      g.rotation.y = Math.sin(t * 2.6 + 1.2) * 0.07
      root.position.y = 1.4 + Math.sin(t * 1.2) * 0.12
    },
    trigger() {}
  }
}

/**
 * 鳄类 / 蜥蜴类：四足爬行骨架 + 侧扁长尾。
 * 之前 nile-croc / frilled-lizard / tuatara 都套用蛇形骨架（9 节蛇身 + 蛇头），形态完全错误。
 * kind: croc 鳄（扁平长吻 + 鳞甲背棱 + 短肢）/ frilled 褶伞蜥（颈部褶伞）/ tuatara 楔齿蜥（背棘）。
 */
function makeReptile(o = {}) {
  const kind = o.kind || 'croc'
  const skin = mat(o.color || '#5c6a52')
  const belly = mat(o.belly || '#c8c49a')
  const dark = mat(o.dark || '#2e3628')
  const accent = mat(o.accent || '#c8602a')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const P = {
    croc: { w: 1.9, h: 0.75, len: 4.2, headW: 1.5, headH: 0.6, snout: 2.2, legH: 0.55, legW: 0.4 },
    frilled: { w: 1.0, h: 0.7, len: 2.4, headW: 0.8, headH: 0.6, snout: 0.7, legH: 0.7, legW: 0.2 },
    tuatara: { w: 1.05, h: 0.7, len: 2.6, headW: 0.85, headH: 0.62, snout: 0.75, legH: 0.6, legW: 0.22 }
  }[kind] || {}
  const bodyY = P.h * 0.5 + P.legH

  // 躯干：鳄类扁平宽，蜥蜴类较圆
  const body = new THREE.Group()
  body.position.y = bodyY
  g.add(body)
  body.add(createBox(P.w, P.h, P.len * 0.6, skin, 0, 0, 0))
  body.add(createBox(P.w * 0.9, P.h * 0.9, P.len * 0.25, skin, 0, 0, P.len * 0.36))
  body.add(createBox(P.w * 0.92, P.h * 0.3, P.len * 0.62, belly, 0, -P.h * 0.4, 0.05))

  if (kind === 'croc') {
    // 背部鳞甲：成排的棱状凸起，是鳄鱼最具辨识度的特征
    for (let i = 0; i < 6; i += 1) {
      const z = P.len * 0.3 - i * P.len * 0.11
      ;[-0.55, 0, 0.55].forEach((x) => {
        body.add(createBox(0.32, 0.2, 0.32, dark, x * P.w * 0.5, P.h * 0.5 + 0.06, z))
      })
    }
    // 体侧鳞片纹理
    ;[-1.2, -0.4, 0.4, 1.2].forEach((z) => {
      body.add(createBox(P.w + 0.04, 0.1, 0.14, dark, 0, 0.05, z))
    })
  } else if (kind === 'tuatara') {
    // 楔齿蜥：背脊一列三角形棘刺
    for (let i = 0; i < 9; i += 1) {
      const z = P.len * 0.38 - i * P.len * 0.095
      const h = i < 2 || i > 6 ? 0.2 : 0.32
      body.add(createBox(0.12, h, 0.2, dark, 0, P.h * 0.5 + h * 0.5, z))
    }
    // 体侧皱褶
    ;[-0.8, -0.2, 0.4, 1.0].forEach((z) => {
      body.add(createBox(P.w + 0.03, 0.08, 0.1, dark, 0, 0.02, z))
    })
  } else {
    // 褶伞蜥：背部浅色斑纹
    ;[-0.6, 0, 0.6].forEach((z) => {
      body.add(createBox(P.w * 0.5, 0.06, 0.28, belly, 0, P.h * 0.5 + 0.01, z))
    })
  }

  // 头
  const head = new THREE.Group()
  head.position.set(0, kind === 'croc' ? 0.02 : 0.12, P.len * 0.47)
  body.add(head)
  head.add(createBox(P.headW, P.headH, P.len * 0.14, skin, 0, 0, 0.2))
  if (kind === 'croc') {
    // 鳄：长而扁的吻部 + 吻端隆起的鼻孔 + 上下颌利齿
    head.add(createBox(P.headW * 0.8, P.headH * 0.62, P.snout * 0.45, skin, 0, -0.06, 0.6 + P.snout * 0.22))
    head.add(createBox(P.headW * 0.68, P.headH * 0.5, P.snout * 0.42, skin, 0, -0.1, 0.6 + P.snout * 0.6))
    head.add(createBox(P.headW * 0.74, 0.16, P.snout * 0.8, belly, 0, -P.headH * 0.42, 0.6 + P.snout * 0.4))
    // 鼻孔隆起
    ;[0.26, -0.26].forEach((x) => {
      head.add(createBox(0.2, 0.16, 0.22, dark, x, P.headH * 0.2, 0.6 + P.snout * 0.74))
    })
    // 眼窝：鳄眼位于头顶，眼后有骨质隆起
    ;[P.headW * 0.34, -P.headW * 0.34].forEach((x) => {
      head.add(createBox(0.3, 0.26, 0.42, dark, x, P.headH * 0.5, 0.28))
      head.add(createBox(0.2, 0.2, 0.12, M.eyeGold, x, P.headH * 0.5 + 0.02, 0.5))
      head.add(createBox(0.08, 0.18, 0.13, M.black, x, P.headH * 0.5 + 0.02, 0.54))
    })
    // 牙齿：沿上颌缘排列
    for (let i = 0; i < 8; i += 1) {
      const z = 0.65 + i * (P.snout * 0.09)
      ;[P.headW * 0.36, -P.headW * 0.36].forEach((x) => {
        head.add(createBox(0.09, 0.16, 0.09, M.white, x, -P.headH * 0.3, z))
      })
    }
  } else {
    // 蜥蜴：短吻 + 大眼
    head.add(createBox(P.headW * 0.78, P.headH * 0.8, P.snout * 0.55, skin, 0, -0.04, 0.5 + P.snout * 0.2))
    head.add(createBox(P.headW * 0.56, P.headH * 0.55, P.snout * 0.4, skin, 0, -0.1, 0.5 + P.snout * 0.6))
    head.add(createBox(P.headW * 0.6, 0.12, P.snout * 0.7, belly, 0, -P.headH * 0.42, 0.5 + P.snout * 0.35))
    ;[P.headW * 0.5, -P.headW * 0.5].forEach((x) => {
      head.add(createBox(0.2, 0.24, 0.26, M.black, x, 0.12, 0.3))
      head.add(createBox(0.1, 0.16, 0.14, M.eyeGold, x + (x > 0 ? 0.06 : -0.06), 0.12, 0.32))
    })
    if (kind === 'frilled') {
      // 褶伞蜥：颈后一圈扇形褶伞，向上和两侧展开，头与身体仍清晰可见。
      // 参考图里褶伞为橙红底 + 黑色斑纹，伞面有放射状伞骨。
      const frill = new THREE.Group()
      frill.position.set(0, 0.15, -0.25)
      // 伞面：立在颈后的一片扇形，宽度约等于头宽的 2.4 倍
      const fw = P.headW * 2.4
      frill.add(createBox(fw, 0.5, 0.1, accent, 0, 0.2, 0))
      frill.add(createBox(fw * 0.92, 0.5, 0.1, accent, 0, 0.65, 0))
      frill.add(createBox(fw * 0.72, 0.42, 0.1, accent, 0, 1.05, 0))
      frill.add(createBox(fw * 0.44, 0.3, 0.1, accent, 0, 1.36, 0))
      // 伞面下缘向两侧下垂的窄边
      ;[1, -1].forEach((s) => {
        frill.add(createBox(0.1, 0.75, 0.5, accent, s * fw * 0.5, -0.1, -0.2))
      })
      // 黑色斑纹
      ;[[0.42, 0.45], [-0.42, 0.45], [0.36, 0.9], [-0.36, 0.9], [0, 0.62], [0, 1.12]]
        .forEach(([x, y]) => {
          frill.add(createBox(fw * 0.18, 0.2, 0.12, dark, x * fw * 0.5, y, 0.01))
        })
      // 伞骨：放射状支撑条
      for (let i = 0; i < 5; i += 1) {
        const a = -0.72 + i * 0.36
        const rib = createBox(0.06, fw * 0.62, 0.06, dark, Math.sin(a) * fw * 0.3, 0.68, 0.03)
        rib.rotation.z = -a
        frill.add(rib)
      }
      head.add(frill)
      frill.userData.isFrill = true
      // 张开的嘴：参考图里常张嘴威慑，露出白色口腔
      head.add(createBox(P.headW * 0.5, 0.08, P.snout * 0.6, M.white, 0, -P.headH * 0.34, 0.5 + P.snout * 0.4))
    }
    if (kind === 'tuatara') {
      // 楔齿蜥：头顶后部一簇棘刺
      ;[-0.2, 0, 0.2].forEach((x) => {
        head.add(createBox(0.1, 0.24, 0.14, dark, x, P.headH * 0.5 + 0.08, -0.1))
      })
    }
  }

  // 四肢：鳄类短而粗壮并横向伸展，蜥蜴类较细长
  const legs = []
  const legPos = [
    [P.w * 0.52, P.len * 0.3], [-P.w * 0.52, P.len * 0.3],
    [P.w * 0.52, -P.len * 0.3], [-P.w * 0.52, -P.len * 0.3]
  ]
  legPos.forEach(([x, z], i) => {
    const leg = new THREE.Group()
    leg.position.set(x, -P.h * 0.2, z)
    const s = x > 0 ? 1 : -1
    // 大腿横向伸出，再向下到脚掌
    leg.add(createBox(P.legW * 1.6, P.legW, P.legW * 1.2, skin, s * P.legW * 0.7, -0.02, 0))
    leg.add(createBox(P.legW, P.legH, P.legW, skin, s * P.legW * 1.3, -P.legH * 0.5, 0))
    leg.add(createBox(P.legW * 1.5, P.legW * 0.5, P.legW * 1.8, dark, s * P.legW * 1.45, -P.legH, P.legW * 0.3))
    body.add(leg)
    legs.push(leg)
    leg.userData.phase = i < 2 ? 0 : Math.PI
  })

  // 尾：侧扁长尾，分段摆动
  const tail = new THREE.Group()
  tail.position.set(0, 0, -P.len * 0.3)
  body.add(tail)
  const segs = []
  let parent = tail
  const segCount = kind === 'croc' ? 5 : 4
  for (let i = 0; i < segCount; i += 1) {
    const seg = new THREE.Group()
    seg.position.set(0, 0, i === 0 ? -0.1 : -P.len * 0.16)
    const k = 1 - i * 0.16
    const h = kind === 'croc' ? P.h * 0.85 * k : P.h * 0.6 * k
    seg.add(createBox(P.w * 0.75 * k, h, P.len * 0.17, skin, 0, 0, -P.len * 0.08))
    if (kind === 'croc') {
      // 尾部背棱
      seg.add(createBox(0.22, 0.2, P.len * 0.1, dark, 0, h * 0.5 + 0.05, -P.len * 0.08))
    }
    if (kind === 'tuatara' && i < 3) {
      seg.add(createBox(0.1, 0.22, 0.16, dark, 0, h * 0.5 + 0.08, -P.len * 0.08))
    }
    parent.add(seg)
    segs.push(seg)
    parent = seg
  }

  let frillOpen = 1
  return {
    root,
    update(t) {
      // 爬行步态：对角腿交替
      legs.forEach((leg, i) => {
        const ph = (i === 0 || i === 3) ? 0 : Math.PI
        leg.rotation.y = Math.sin(t * 2.6 + ph) * 0.32
        leg.rotation.z = Math.max(0, Math.sin(t * 2.6 + ph + 1.2)) * 0.18 * (leg.position.x > 0 ? 1 : -1)
      })
      // 尾部左右摆
      segs.forEach((seg, i) => {
        seg.rotation.y = Math.sin(t * 2.6 - i * 0.6) * (kind === 'croc' ? 0.2 : 0.16)
      })
      // 身体轻微起伏
      body.rotation.y = Math.sin(t * 2.6) * 0.05
      body.position.y = bodyY + Math.sin(t * 5.2) * 0.015
      // 褶伞轻微开合呼吸
      const frill = head.children.find(c => c.userData.isFrill)
      if (frill) {
        frillOpen = 1 + Math.sin(t * 1.4) * 0.05
        frill.scale.set(frillOpen, frillOpen, 1)
      }
      if (kind === 'croc') {
        // 鳄：下颌缓慢开合
        head.rotation.x = Math.max(0, Math.sin(t * 0.7)) * 0.06
      }
    },
    trigger() {}
  }
}

/** 海龟：扁壳 + 头 + 四鳍 */
function makeTurtle(o = {}) {
  const shell = mat(o.color || '#6f8f62')
  const shellDark = mat(o.shellDark || '#4d6b42')
  const skin = mat(o.skin || '#9db98c')
  const scute = mat(o.scute || '#3a4f34')
  const root = new THREE.Group()
  root.position.y = 0.9
  const g = new THREE.Group()
  root.add(g)

  // 榄蠵龟：背甲呈心形，前宽后尖；绿海龟背甲较圆
  const heart = !!o.heart
  g.add(createBox(heart ? 2.9 : 2.6, 0.9, heart ? 2.6 : 3.0, shell, 0, 0, heart ? 0.1 : 0))
  g.add(createBox(heart ? 2.0 : 2.2, 0.9, heart ? 1.2 : 2.6, shell, 0, 0, heart ? -1.5 : 0))
  if (heart) g.add(createBox(1.1, 0.75, 0.8, shell, 0, -0.05, -2.3))
  g.add(createBox(heart ? 2.3 : 2.2, 0.2, heart ? 2.1 : 2.6, shellDark, 0, 0.5, heart ? 0.1 : 0))
  g.add(createBox(1.5, 0.15, 1.5, shell, 0, 0.62, 0))
  // 盾片：中央一列椎盾 + 两侧各一列肋盾，块与块之间留缝（不做交叉线，避免像格子）
  ;[-0.75, 0, 0.75].forEach((z) => {
    g.add(createBox(0.6, 0.07, 0.58, scute, 0, 0.72, z))
  })
  ;[-0.75, 0, 0.75].forEach((z) => {
    g.add(createBox(0.48, 0.06, 0.56, scute, 0.72, 0.62, z))
    g.add(createBox(0.48, 0.06, 0.56, scute, -0.72, 0.62, z))
  })
  const head = createBox(0.95, 0.8, 0.95, skin, 0, -0.05, 1.9)
  ;[0.28, -0.28].forEach((x) => {
    head.add(createBox(0.12, 0.12, 0.1, M.black, x, 0.12, 0.5))
  })
  g.add(head)
  ;[[1.35, 1.0], [-1.35, 1.0], [1.35, -1.0], [-1.35, -1.0]].forEach(([x, z], i) => {
    const f = new THREE.Group()
    f.position.set(x, -0.25, z)
    const flip = createBox(1.1, 0.22, 0.7, skin, x > 0 ? 0.45 : -0.45, 0, 0)
    flip.rotation.y = x > 0 ? 0.3 : -0.3
    f.add(flip)
    g.add(f)
    if (i < 2) f.userData.front = true
  })
  g.add(createBox(0.35, 0.25, 0.6, skin, 0, -0.2, -1.7))

  const fins = g.children.filter((c) => c.type === 'Group')
  return {
    root,
    update(t) {
      fins.forEach((f, i) => { f.rotation.z = Math.sin(t * 2.2 + i * 1.6) * (f.userData.front ? 0.35 : 0.2) })
      root.position.y = 0.9 + Math.sin(t * 1.3) * 0.1
    },
    trigger() {}
  }
}

/** 圆体类：章鱼八腕 / 水母伞 / 树蛙大眼 / 树懒长臂 */
function makeRound(o = {}) {
  const bodyMat = mat(o.color || '#c46a4a')
  const light = mat(o.light || '#f2d9c0')
  const dark = mat(o.dark || '#2a1a10')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  if (o.jelly) {
    g.add(createBox(2.2, 1.0, 2.2, mat(o.color || '#d7e7f2', { opacity: 0.85 }), 0, 1.4, 0))
    g.add(createBox(1.8, 0.4, 1.8, light, 0, 1.0, 0))
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2
      const t = createBox(0.14, 1.4, 0.14, mat(o.color || '#d7e7f2', { opacity: 0.7 }), Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8)
      t.userData.baseY = 0.4
      g.add(t)
    }
  } else if (o.octopus) {
    g.add(createBox(1.7, 1.5, 1.7, bodyMat, 0, 1.8, 0))
    ;[0.42, -0.42].forEach((x) => {
      g.add(createBox(0.4, 0.4, 0.12, M.eyeWhite, x, 2.05, 0.88))
      g.add(createBox(0.18, 0.24, 0.13, M.black, x, 2.05, 0.96))
    })
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2
      const arm = new THREE.Group()
      arm.position.set(Math.cos(a) * 0.75, 1.1, Math.sin(a) * 0.75)
      arm.add(createBox(0.3, 1.4, 0.3, bodyMat, Math.cos(a) * 0.35, -0.6, Math.sin(a) * 0.35))
      arm.add(createBox(0.22, 0.7, 0.22, light, Math.cos(a) * 0.6, -1.35, Math.sin(a) * 0.6))
      g.add(arm)
    }
  } else if (o.frog) {
    g.add(createBox(1.5, 1.1, 1.4, bodyMat, 0, 0.9, 0))
    ;[0.45, -0.45].forEach((x) => {
      const eye = createBox(0.55, 0.55, 0.5, mat('#e04a3a'), x, 1.55, 0.45)
      eye.add(createBox(0.28, 0.3, 0.16, M.black, 0, 0, 0.3))
      g.add(eye)
    })
    ;[0.7, -0.7].forEach((x) => {
      g.add(createBox(0.5, 0.35, 1.0, mat('#5ac25a'), x, 0.35, 0.4))
    })
    g.add(createBox(1.2, 0.14, 0.12, dark, 0, 0.82, 0.72))
  } else {
    // 树懒 / 其他圆滚滚的小兽
    g.add(createBox(1.8, 1.8, 1.8, bodyMat, 0, 1.2, 0))
    g.add(createBox(1.3, 1.0, 0.5, light, 0, 1.2, 0.85))
    ;[0.42, -0.42].forEach((x) => {
      g.add(createBox(0.3, 0.3, 0.12, M.eyeWhite, x, 1.5, 0.95))
      g.add(createBox(0.14, 0.18, 0.13, M.black, x, 1.5, 1.02))
      g.add(createBox(0.36, 0.36, 0.3, bodyMat, x * 1.4, 1.9, -0.1))
    })
    g.add(createBox(0.3, 0.22, 0.2, dark, 0, 1.1, 1.1))
    ;[0.95, -0.95].forEach((x) => {
      const arm = createBox(0.4, 1.6, 0.4, bodyMat, x, 0.8, 0.3)
      arm.rotation.z = x > 0 ? -0.3 : 0.3
      arm.add(createBox(0.3, 0.35, 0.3, dark, 0, -0.9, 0))
      g.add(arm)
    })
  }

  return {
    root,
    update(t) {
      g.rotation.y = Math.sin(t * 0.7) * 0.12
      g.position.y = Math.sin(t * 1.6) * 0.12
    },
    trigger() {}
  }
}

/**
 * 大砗磲：扇形贝壳 + 波浪状壳缘 + 彩色外套膜。
 * 之前走 round 默认分支，做成了「有眼睛耳朵的方块小兽」，完全不像双壳类。
 * 识别核心：壳面放射肋、荷叶边一样的波浪壳口、壳内黄绿色外套膜。
 */
function makeClam(o = {}) {
  const shell = mat(o.color || '#6b6250')
  const shellDark = mat(o.dark || '#3f3a2e')
  const mantle = mat(o.mantle || '#9fb83e')
  const mantleLight = mat(o.mantleLight || '#d8cf5a')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  // 下壳：碗状，前宽后窄，用三段体块堆出厚度
  g.add(createBox(3.4, 0.5, 2.6, shellDark, 0, 0.25, 0))
  g.add(createBox(2.9, 0.55, 2.2, shellDark, 0, 0.62, -0.15))
  // 上壳：一整片扇面从壳顶向后上方张开，前缘宽、壳顶窄
  const upper = new THREE.Group()
  upper.position.set(0, 0.55, -0.75)
  upper.rotation.x = -0.42
  g.add(upper)
  upper.add(createBox(3.5, 0.38, 2.6, shell, 0, 0, -0.9))
  upper.add(createBox(3.9, 0.3, 0.8, shell, 0, 0.05, 0.35))   // 前缘加宽
  upper.add(createBox(2.6, 0.32, 0.9, shellDark, 0, -0.05, -2.3)) // 壳顶收窄

  // 放射肋：贴在壳面上，从壳顶向前发散
  for (let i = -3; i <= 3; i += 1) {
    const x = i * 0.5
    const rib = createBox(0.2, 0.1, 2.8, shellDark, x, 0.22, -0.8)
    rib.rotation.y = i * 0.11
    upper.add(rib)
  }

  // 外套膜：壳口一圈黄绿色波浪褶，像荷叶边
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 8) * Math.PI - Math.PI / 2
    const x = Math.sin(a) * 1.55
    const fold = createBox(0.44, 0.22, 0.7, i % 2 ? mantle : mantleLight, x, 0.78, 1.05)
    fold.rotation.y = -a * 0.6
    fold.rotation.z = Math.sin(i * 1.7) * 0.2
    g.add(fold)
  }
  // 壳口内部一整片彩色膜
  const inner = createBox(2.8, 0.14, 1.5, mantle, 0, 0.7, 0.3)
  g.add(inner)

  return {
    root,
    update(t) {
      // 砗磲固定不动，只让外套膜轻微起伏
      g.position.y = Math.sin(t * 0.8) * 0.03
      upper.rotation.x = -0.42 + Math.sin(t * 0.5) * 0.04
    },
    trigger() {}
  }
}

/**
 * 海马：马头 + 卷鼻 + S 形分节身体 + 卷尾。
 * 之前是「方块小兽」，没有一点马的特征。
 */
function makeSeahorse(o = {}) {
  const body = mat(o.color || '#c98a3a')
  const light = mat(o.light || '#e6b25c')
  const dark = mat(o.dark || '#6b4720')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  // S 形身体：上段直、中段前凸、下段回收
  const torso = createBox(0.82, 1.5, 0.75, body, 0, 2.0, 0)
  torso.rotation.z = -0.18
  g.add(torso)
  g.add(createBox(0.9, 0.9, 0.8, body, 0, 1.15, 0.3))
  const lower = createBox(0.7, 1.0, 0.7, body, 0, 0.55, 0)
  lower.rotation.z = 0.25
  g.add(lower)

  // 体环：海马标志性的分节
  for (let i = 0; i < 6; i += 1) {
    const ring = createBox(0.86, 0.1, 0.8, dark, 0, 2.6 - i * 0.38, i < 3 ? 0 : 0.2)
    ring.rotation.z = -0.18
    g.add(ring)
  }

  // 头：马头形状，吻部前伸
  const head = new THREE.Group()
  head.position.set(0.05, 2.95, 0)
  g.add(head)
  head.add(createBox(0.72, 0.7, 0.7, body, 0, 0, 0))
  head.add(createBox(0.46, 0.36, 0.8, light, 0, -0.12, 0.6))
  // 卷曲的管状吻
  head.add(createBox(0.26, 0.26, 0.7, light, 0, -0.28, 1.05))
  head.add(createBox(0.22, 0.22, 0.4, light, 0, -0.46, 1.3))
  // 眼
  ;[0.38, -0.38].forEach((x) => {
    head.add(createBox(0.12, 0.14, 0.1, M.eyeWhite, x, 0.12, 0.32))
    head.add(createBox(0.07, 0.08, 0.08, M.black, x, 0.12, 0.39))
  })
  // 头冠
  head.add(createBox(0.1, 0.34, 0.12, dark, 0, 0.5, -0.1))
  // 背鳍
  g.add(createBox(0.08, 0.6, 0.7, light, -0.5, 1.7, -0.15))

  // 卷尾：螺旋收拢
  const tail = new THREE.Group()
  tail.position.set(0, 0.2, 0)
  g.add(tail)
  for (let i = 0; i < 5; i += 1) {
    const a = i * 0.7
    const seg = createBox(0.4 - i * 0.045, 0.34 - i * 0.04, 0.4 - i * 0.045, body,
      Math.sin(a) * 0.42, -0.15 - i * 0.22, Math.cos(a) * 0.1)
    seg.rotation.z = -a * 0.3
    tail.add(seg)
  }

  return {
    root,
    update(t) {
      g.rotation.y = Math.sin(t * 0.6) * 0.16
      head.rotation.y = Math.sin(t * 0.9) * 0.1
      tail.rotation.z = Math.sin(t * 0.8) * 0.08
    },
    trigger() {}
  }
}

/**
 * 龙虾 / 磷虾：分节长身 + 双螯/长须 + 扇尾。
 * crustacean=true 走龙虾（大螯 + 触须），否则走磷虾（细长半透明 + 红眼）。
 */
function makeCrustacean(o = {}) {
  const big = !!o.big
  const body = mat(o.color || (big ? '#b84a2a' : '#4a9fc4'))
  const light = mat(o.light || (big ? '#e07a3a' : '#8fd4e8'))
  const dark = mat(o.dark || (big ? '#7a2c18' : '#26607a'))
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)
  root.position.y = big ? 0.9 : 0.75

  const W = big ? 1.5 : 1.1
  const H = big ? 1.1 : 0.9

  // 头胸部（z 轴为长轴，直接水平摆放，不再旋转 root —— 旋转会打乱归一化包围盒）
  g.add(createBox(W * 1.1, H, 1.5, body, 0, 0, 0.9))
  g.add(createBox(W, H * 0.8, 0.7, light, 0, 0, 1.8))
  // 分节腹部
  for (let i = 0; i < 5; i += 1) {
    const s = 1 - i * 0.11
    g.add(createBox(W * 0.85 * s, H * 0.85 * s, 0.62, i % 2 ? body : light, 0, 0, 0.2 - i * 0.62))
  }
  // 扇尾
  ;[-0.4, 0, 0.4].forEach((x) => {
    g.add(createBox(0.35, 0.1, 0.9, light, x, 0, -3.1))
  })

  // 眼
  ;[W * 0.38, -W * 0.38].forEach((x) => {
    g.add(createBox(big ? 0.2 : 0.28, big ? 0.2 : 0.28, big ? 0.2 : 0.28,
      big ? M.black : mat('#d02818'), x, H * 0.38, 1.85))
  })
  // 触须
  ;[0.35, -0.35].forEach((x) => {
    const ant = createBox(0.06, 0.06, big ? 2.2 : 1.8, dark, x, H * 0.3, 2.6)
    ant.rotation.y = x > 0 ? 0.32 : -0.32
    g.add(ant)
  })
  // 步足
  for (let i = 0; i < 4; i += 1) {
    ;[1, -1].forEach((s) => {
      const leg = createBox(0.1, 0.1, 0.85, dark, s * W * 0.6, -H * 0.35, 1.1 - i * 0.55)
      leg.rotation.z = s * 0.5
      g.add(leg)
    })
  }
  if (big) {
    // 龙虾双螯：柄 + 大钳 + 活动指
    const claws = []
    ;[1, -1].forEach((s) => {
      const claw = new THREE.Group()
      claw.position.set(s * 0.85, 0, 2.05)
      claw.add(createBox(0.35, 0.32, 0.7, body, s * 0.25, 0, 0.25))
      claw.add(createBox(0.55, 0.45, 0.7, body, s * 0.55, 0, 0.7))
      claw.add(createBox(0.18, 0.34, 0.5, light, s * 0.75, 0.24, 0.95))
      claw.add(createBox(0.18, 0.34, 0.5, light, s * 0.75, -0.24, 0.95))
      g.add(claw)
      claws.push(claw)
    })
    return {
      root,
      update(t) {
        claws.forEach((c, i) => { c.rotation.y = Math.sin(t * 1.4 + i * 2) * 0.18 })
      },
      trigger() {}
    }
  }

  return {
    root,
    update(t) {
      g.rotation.x = Math.sin(t * 2.1) * 0.08
      g.position.y = Math.sin(t * 1.3) * 0.08
    },
    trigger() {}
  }
}

/**
 * 蟹：宽扁甲壳 + 两只大螯 + 八条步足 + 柄眼。
 * 椰子蟹之前走 round 默认分支，做成了「有耳朵的方块小兽」。
 */
function makeCrab(o = {}) {
  const shell = mat(o.color || '#6b4a7a')
  const light = mat(o.light || '#9a7ba8')
  const dark = mat(o.dark || '#3a2848')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)
  root.position.y = 0.85

  // 宽扁甲壳：中间鼓、两侧收
  g.add(createBox(2.6, 0.95, 2.0, shell, 0, 0, 0))
  g.add(createBox(2.0, 0.55, 1.6, light, 0, 0.42, -0.1))
  g.add(createBox(2.85, 0.22, 1.9, dark, 0, -0.5, 0))

  // 柄眼：两根短柄顶着眼睛
  ;[0.55, -0.55].forEach((x) => {
    g.add(createBox(0.12, 0.45, 0.12, shell, x, 0.6, 0.85))
    g.add(createBox(0.24, 0.22, 0.2, M.eyeWhite, x, 0.85, 0.9))
    g.add(createBox(0.12, 0.12, 0.1, M.black, x, 0.85, 1.02))
  })

  // 八条步足：每侧四条，向外下方张开
  const legs = []
  for (let i = 0; i < 4; i += 1) {
    ;[1, -1].forEach((s) => {
      const leg = new THREE.Group()
      leg.position.set(s * 1.25, -0.15, 0.7 - i * 0.48)
      const upper = createBox(0.9, 0.16, 0.18, shell, s * 0.42, -0.12, 0)
      upper.rotation.z = s * -0.3
      leg.add(upper)
      const lower = createBox(0.16, 0.7, 0.16, dark, s * 0.78, -0.55, 0)
      lower.rotation.z = s * 0.15
      leg.add(lower)
      g.add(leg)
      legs.push(leg)
    })
  }

  // 两只大螯：椰子蟹的螯不对称，一大一小
  const claws = []
  ;[1, -1].forEach((s) => {
    const claw = new THREE.Group()
    claw.position.set(s * 1.4, 0.05, 1.05)
    const bigSide = s > 0
    const cw = bigSide ? 0.8 : 0.58
    claw.add(createBox(0.5, 0.3, 0.6, shell, s * 0.28, 0, 0.2))
    claw.add(createBox(cw, 0.55, 0.75, shell, s * 0.62, 0, 0.7))
    claw.add(createBox(cw * 0.35, 0.42, 0.55, light, s * 0.86, 0.28, 0.95))
    claw.add(createBox(cw * 0.35, 0.42, 0.55, light, s * 0.86, -0.28, 0.95))
    g.add(claw)
    claws.push(claw)
  })

  return {
    root,
    update(t) {
      claws.forEach((c, i) => { c.rotation.y = Math.sin(t * 1.2 + i * 2.2) * 0.14 })
      legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 2 + i * 0.7) * 0.08 })
    },
    trigger() {}
  }
}

/**
 * 树懒：灰褐毛团 + 圆脸深色眼罩 + 长臂大弯爪，攀树姿态。
 * 之前走 round 默认分支，是个「方盒子 + 耳朵 + 短腿」，完全没有树懒特征。
 */
function makeSloth(o = {}) {
  const fur = mat(o.color || '#8b8068')
  const furLight = mat(o.light || '#b3a98c')
  const mask = mat(o.dark || '#4a3f32')
  const bark = mat('#6b5038')
  const barkDark = mat('#4a3826')
  const leaf = mat('#4e7a3a')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)
  root.position.y = 0.6

  // 树干道具：树懒的攀挂姿态靠它才能一眼看懂，放在身后偏左。
  // 挂在 root 而非 g 下——树干是环境，不该跟着动物的呼吸摇晃。
  const trunk = new THREE.Group()
  trunk.position.set(-0.75, 0, -0.95)
  root.add(trunk)
  trunk.add(createBox(0.9, 3.4, 0.9, bark, 0, 1.7, 0))
  // 树皮纵纹
  ;[-0.28, 0.06, 0.32].forEach((x) => {
    trunk.add(createBox(0.07, 3.1, 0.1, barkDark, x, 1.7, 0.47))
  })
  // 顶部几片叶子
  ;[[0.4, 3.3, 0.2], [-0.45, 3.5, -0.1], [0.1, 3.7, 0.4]].forEach(([x, y, z], i) => {
    const lf = createBox(0.75, 0.1, 0.4, leaf, x, y, z)
    lf.rotation.z = (i - 1) * 0.4
    trunk.add(lf)
  })

  // 躯干：圆胖毛团，前倾（树懒总是挂在树上身体前倾）
  const torso = createBox(1.9, 2.0, 1.7, fur, 0, 1.4, 0)
  torso.rotation.x = -0.18
  g.add(torso)
  g.add(createBox(1.5, 1.3, 0.6, furLight, 0, 1.25, 0.75)) // 浅色胸毛

  // 头：圆脸 + 标志性深色眼罩 + 小暗鼻
  const head = new THREE.Group()
  head.position.set(0, 2.75, 0.25)
  g.add(head)
  head.add(createBox(1.25, 1.15, 1.0, furLight, 0, 0, 0))
  head.add(createBox(1.0, 0.9, 0.16, fur, 0, 0.02, 0.55))  // 面部浅色盘
  ;[0.32, -0.32].forEach((x) => {
    // 眼罩：树懒最直接的辨识点，斜向的深色块
    const patch = createBox(0.38, 0.26, 0.1, mask, x, 0.16, 0.66)
    patch.rotation.z = x > 0 ? 0.35 : -0.35
    head.add(patch)
    head.add(createBox(0.11, 0.12, 0.08, M.black, x, 0.15, 0.72)) // 眼
  })
  head.add(createBox(0.2, 0.15, 0.18, mask, 0, -0.12, 0.7))      // 小鼻子
  head.add(createBox(0.5, 0.06, 0.08, fur, 0, -0.34, 0.62))       // 嘴线
  // 小圆耳
  ;[0.62, -0.62].forEach((x) => {
    head.add(createBox(0.22, 0.26, 0.2, fur, x, 0.3, -0.05))
  })

  // 长臂 + 三只大弯爪：向斜上方伸，搭在身后的树干上
  const arms = []
  ;[1, -1].forEach((s) => {
    const arm = new THREE.Group()
    arm.position.set(s * 0.95, 2.0, 0.05)
    arm.rotation.z = s * 0.4           // 向外上方抬起
    arm.rotation.x = -0.75             // 向后环抱树干
    arm.add(createBox(0.44, 1.5, 0.46, fur, s * 0.22, -0.65, -0.35))
    arm.add(createBox(0.5, 0.42, 0.5, furLight, s * 0.35, -1.32, -0.8))
    for (let i = -1; i <= 1; i += 1) {
      const claw = createBox(0.11, 0.5, 0.11, mask, s * 0.35 + i * 0.16, -1.65, -0.95)
      claw.rotation.x = -1.0
      claw.rotation.z = s * 0.25
      arm.add(claw)
    }
    g.add(arm)
    arms.push(arm)
  })
  // 短腿 + 爪
  ;[0.45, -0.45].forEach((x) => {
    g.add(createBox(0.45, 0.7, 0.5, fur, x, 0.45, 0.15))
    g.add(createBox(0.5, 0.16, 0.6, mask, x, 0.12, 0.3))
  })

  return {
    root,
    update(t) {
      // 树懒动作极慢：手臂轻摆，身体微晃
      arms.forEach((a, i) => { a.rotation.x = Math.sin(t * 0.5 + i * 1.6) * 0.09 })
      head.rotation.y = Math.sin(t * 0.35) * 0.08
      g.rotation.z = Math.sin(t * 0.4) * 0.03
    },
    trigger() {}
  }
}

/** 蛇 / 鳄：分段身体 + 头 + 信子，波浪摆动 */
function makeSnake(o = {}) {
  const bodyMat = mat(o.color || '#c4a36a')
  const bellyMat = mat(o.belly || '#e6d2a8')
  const dark = mat(o.dark || '#2a1a10')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)
  root.position.y = 0.6

  const segs = []
  let parent = g
  const count = 9
  for (let i = 0; i < count; i += 1) {
    const seg = new THREE.Group()
    seg.position.set(0, 0, i === 0 ? 0 : -0.55)
    const s = 0.85 - i * 0.045
    seg.add(createBox(s, s * 0.8, 0.6, bodyMat, 0, 0, 0))
    seg.add(createBox(s * 0.8, 0.1, 0.55, bellyMat, 0, -s * 0.35, 0.02))
    parent.add(seg)
    segs.push(seg)
    parent = seg
  }
  const head = new THREE.Group()
  head.position.set(0, 0, 0.5)
  g.position.z = 2.2
  head.add(createBox(1.0, 0.65, 1.0, bodyMat, 0, 0, 0))
  head.add(createBox(0.8, 0.2, 0.9, bellyMat, 0, -0.3, 0.05))
  ;[0.3, -0.3].forEach((x) => {
    head.add(createBox(0.18, 0.18, 0.1, M.eyeGold, x, 0.2, 0.5))
    head.add(createBox(0.08, 0.13, 0.11, M.black, x, 0.2, 0.57))
  })
  head.add(createBox(0.08, 0.06, 0.6, mat('#d0453a'), 0, -0.1, 0.8))
  if (o.croc) {
    for (let i = 0; i < 4; i += 1) {
      head.add(createBox(0.12, 0.22, 0.12, M.white, -0.3 + i * 0.2, -0.28, 0.45))
    }
    segs.forEach((seg, i) => {
      if (i % 2 === 0) seg.add(createBox(0.25, 0.3, 0.2, bodyMat, 0, 0.45, 0))
    })
  }
  g.add(head)

  return {
    root,
    update(t) {
      segs.forEach((seg, i) => {
        seg.rotation.y = Math.sin(t * 2.4 - i * 0.55) * 0.28
        seg.rotation.x = Math.sin(t * 1.6 - i * 0.4) * 0.06
      })
      head.rotation.y = Math.sin(t * 2.4) * 0.15
    },
    trigger() {}
  }
}

/** 袋鼠：大后腿 + 小前肢 + 粗长尾 + 长耳 + 育儿袋 */
function makeHopper(o = {}) {
  const bodyMat = mat(o.color || '#cb7042')
  const bellyMat = mat(o.belly || '#eccdb0')
  const dark = mat(o.dark || '#3a1c0e')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const torso = createBox(1.7, 2.2, 1.7, bodyMat, 0, 1.7, 0)
  torso.add(createBox(1.2, 1.3, 0.3, bellyMat, 0, -0.2, 0.85))
  torso.add(createBox(0.8, 0.5, 0.12, dark, 0, -0.55, 0.99))
  g.add(torso)

  const head = new THREE.Group()
  head.position.set(0, 3.05, 0.35)
  g.add(head)
  head.add(createBox(1.0, 1.0, 1.15, bodyMat, 0, 0, 0))
  head.add(createBox(0.7, 0.5, 0.6, bellyMat, 0, -0.25, 0.75))
  head.add(createBox(0.25, 0.2, 0.2, dark, 0, -0.12, 1.05))
  ;[0.3, -0.3].forEach((x) => {
    head.add(createBox(0.16, 0.16, 0.1, M.eyeWhite, x, 0.22, 0.6))
    head.add(createBox(0.08, 0.12, 0.11, M.black, x, 0.22, 0.66))
    const ear = createBox(0.28, 0.9, 0.24, bodyMat, x * 1.1, 0.8, -0.1)
    ear.rotation.z = x > 0 ? 0.2 : -0.2
    head.add(ear)
  })

  ;[0.62, -0.62].forEach((x) => {
    const thigh = createBox(0.85, 1.3, 1.3, bodyMat, x, 0.85, -0.2)
    g.add(thigh)
    g.add(createBox(0.5, 0.9, 0.5, bodyMat, x, 0.35, 0.15))
    g.add(createBox(0.55, 0.24, 0.95, dark, x, 0.12, 0.5))
    const arm = createBox(0.3, 0.9, 0.3, bodyMat, x * 0.95, 1.75, 0.7)
    arm.rotation.x = -0.7
    g.add(arm)
  })

  const tail = new THREE.Group()
  tail.position.set(0, 1.15, -0.9)
  tail.add(createBox(0.55, 0.55, 2.6, bodyMat, 0, 0, -1.3))
  tail.add(createBox(0.4, 0.4, 0.8, dark, 0, 0, -2.9))
  g.add(tail)

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      if (!acting) {
        tail.rotation.x = Math.sin(t * 1.3) * 0.08
        head.rotation.y = Math.sin(t * 0.9) * 0.12
        root.position.y = 0
      } else {
        timer += 1 / 60
        root.position.y = Math.abs(Math.sin(timer * Math.PI / 0.6)) * 1.6
        tail.rotation.x = -0.35
        if (timer > 0.6) { acting = false; tail.rotation.x = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 鱼类：纺锤体 + 背鳍 + 摆动的尾鳍，小丑鱼等带条纹。 */
/**
 * 鮟鱇鱼：球形身体 + 巨大上翘口部 + 细密利齿 + 背鳍第一棘演化的发光钓竿。
 * 之前 anglerfish-ind 套用通用鱼骨架（纺锤体 + 小嘴），与实拍参考图差异极大。
 */
function makeAnglerfish(o = {}) {
  const body = mat(o.color || '#3a3040')
  const dark = mat(o.dark || '#1e1824')
  const bellyMat = mat(o.belly || '#5a4e60')
  const lure = mat(o.lure || '#8ae8ff')
  const finMat = mat(o.fin || '#4a4054')
  const root = new THREE.Group()
  root.position.y = 1.3
  const g = new THREE.Group()
  root.add(g)

  // 球形躯干：前大后小，头部占身体大半
  g.add(createBox(2.4, 2.3, 2.2, body, 0, 0, 0))
  g.add(createBox(2.8, 2.7, 1.5, body, 0, 0.05, 0.3))
  g.add(createBox(1.7, 1.6, 1.6, body, 0, 0.05, -1.6))
  g.add(createBox(0.95, 0.9, 1.3, body, 0, 0.1, -2.8))
  g.add(createBox(2.3, 0.6, 2.0, bellyMat, 0, -1.2, 0.1))
  // 体表疣突
  ;[[0.9, 1.0, 0.4], [-0.8, 1.1, 0.9], [0.3, 1.3, -0.5], [-0.5, 1.2, -1.2], [1.2, 0.4, -0.6], [-1.25, 0.3, 0.2]]
    .forEach(([x, y, z]) => {
      g.add(createBox(0.2, 0.18, 0.2, dark, x, y, z))
    })

  // 巨口：上翘，下颌突出，口裂几乎占满头宽
  const jaw = new THREE.Group()
  jaw.position.set(0, -0.35, 1.05)
  g.add(jaw)
  // 上颌
  g.add(createBox(2.5, 0.7, 0.9, body, 0, 0.75, 1.2))
  // 下颌（可开合）
  jaw.add(createBox(2.3, 0.55, 1.1, body, 0, -0.35, 0.45))
  jaw.add(createBox(1.9, 0.4, 0.6, body, 0, -0.3, 1.15))
  jaw.add(createBox(1.7, 0.2, 1.0, dark, 0, -0.02, 0.45))
  // 口腔内部
  g.add(createBox(1.9, 0.5, 0.2, mat('#5a1a22'), 0, 0.25, 1.05))
  // 利齿：上下颌各一排细长齿
  for (let i = 0; i < 9; i += 1) {
    const x = -0.96 + i * 0.24
    const h = 0.34 + ((i * 3) % 4) * 0.06
    // 上齿向下
    g.add(createBox(0.09, h, 0.09, M.white, x, 0.42 - h * 0.5, 1.62))
    // 下齿向上
    jaw.add(createBox(0.09, h, 0.09, M.white, x * 0.92, -0.02 + h * 0.5, 1.42))
  }

  // 小眼：深海种类眼睛退化
  ;[0.82, -0.82].forEach((x) => {
    g.add(createBox(0.26, 0.26, 0.14, M.eyeWhite, x, 0.85, 1.62))
    g.add(createBox(0.13, 0.15, 0.15, M.black, x, 0.85, 1.66))
  })

  // 发光钓竿：背鳍第一棘前移至吻上，末端有发光拟饵
  const rod = new THREE.Group()
  rod.position.set(0, 1.35, 0.9)
  rod.add(createBox(0.12, 0.9, 0.12, dark, 0, 0.4, 0.15))
  rod.add(createBox(0.11, 0.8, 0.11, dark, 0, 1.05, 0.5))
  rod.add(createBox(0.1, 0.5, 0.1, dark, 0, 1.5, 0.95))
  // 拟饵
  rod.add(createBox(0.34, 0.34, 0.34, lure, 0, 1.72, 1.25))
  rod.add(createBox(0.5, 0.12, 0.5, mat('#d8f8ff'), 0, 1.72, 1.25))
  rod.rotation.x = 0.25
  g.add(rod)

  // 胸鳍：短小，位置靠后
  const fins = []
  ;[1, -1].forEach((s) => {
    const fin = new THREE.Group()
    fin.position.set(s * 1.35, -0.2, -0.5)
    fin.add(createBox(0.75, 0.5, 0.14, finMat, s * 0.4, 0, -0.2))
    fin.add(createBox(0.4, 0.7, 0.12, finMat, s * 0.75, 0.05, -0.4))
    g.add(fin)
    fins.push(fin)
  })

  // 背鳍与臀鳍：后部上下各一
  g.add(createBox(0.14, 0.75, 1.2, finMat, 0, 0.95, -1.7))
  g.add(createBox(0.12, 0.5, 0.8, finMat, 0, 1.35, -1.95))
  g.add(createBox(0.12, 0.55, 1.0, finMat, 0, -0.85, -1.8))

  // 尾：扇形尾鳍
  const tail = new THREE.Group()
  tail.position.set(0, 0.1, -3.4)
  tail.add(createBox(0.16, 1.1, 0.9, finMat, 0, 0, -0.45))
  tail.add(createBox(0.12, 1.7, 0.5, finMat, 0, 0, -1.0))
  g.add(tail)

  return {
    root,
    update(t) {
      // 下颌缓慢开合，露出利齿
      jaw.rotation.x = Math.max(0, Math.sin(t * 1.1)) * 0.3
      // 钓竿前后摆动
      rod.rotation.x = 0.25 + Math.sin(t * 1.7) * 0.2
      rod.rotation.z = Math.sin(t * 1.1) * 0.12
      fins.forEach((f, i) => { f.rotation.y = Math.sin(t * 2.4 + i * 1.4) * 0.35 })
      tail.rotation.y = Math.sin(t * 2.2) * 0.3
      root.position.y = 1.3 + Math.sin(t * 0.9) * 0.14
    },
    trigger() {}
  }
}

function makeFish(o = {}) {
  const body = mat(o.color || '#6a8fa8')
  const light = mat(o.light || '#f2e6d2')
  const dark = mat(o.dark || '#2a2a2a')
  const root = new THREE.Group()
  root.position.y = 1.0
  const g = new THREE.Group()
  root.add(g)

  g.add(createBox(1.5, 1.1, 3.0, body, 0, 0, 0))
  g.add(createBox(0.95, 0.28, 2.6, light, 0, -0.42, 0.1))
  if (o.stripe) {
    ;[-0.85, 0.05, 0.85].forEach((z) => {
      g.add(createBox(1.56, 1.12, 0.22, dark, 0, 0, z))
    })
  }
  g.add(createBox(0.16, 0.62, 0.9, body, 0, 0.82, -0.1))
  const tail = new THREE.Group()
  tail.position.set(0, 0, -1.55)
  tail.add(createBox(0.14, 0.9, 0.65, body, 0, 0.25, -0.35))
  g.add(tail)
  ;[0.62, -0.62].forEach((x) => {
    g.add(createBox(0.1, 0.12, 0.1, M.eyeWhite, x, 0.22, 1.28))
    g.add(createBox(0.07, 0.08, 0.08, M.black, x * 1.03, 0.22, 1.34))
  })

  return {
    root,
    update(t) {
      tail.rotation.y = Math.sin(t * 3.2) * 0.45
      g.rotation.z = Math.sin(t * 1.3) * 0.06
      root.position.y = 1.0 + Math.sin(t * 1.7) * 0.12
    },
    trigger() {}
  }
}

/* ================================================================== *
 * 史前动物与昆虫：专用积木骨架
 * ------------------------------------------------------------------ */

/** 兽脚类恐龙：水平躯干 + 大头利齿 + 小前肢 + 强壮后腿 + 长尾。 */
function makeTheropod(o = {}) {
  const body = mat(o.color || '#8a5a3a')
  const belly = mat(o.belly || '#c8a878')
  const dark = mat(o.dark || '#3a2818')
  const feather = mat(o.feather || o.color || '#8a5a3a')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const torso = new THREE.Group()
  torso.position.y = 2.2
  torso.rotation.x = -0.05
  g.add(torso)
  // 前胸深、腰腹收、后臀稳，避免一根长条
  torso.add(createBox(1.65, 1.75, 3.5, body))
  torso.add(createBox(1.85, 1.9, 1.35, body, 0, 0.05, 1.15))
  torso.add(createBox(1.55, 1.6, 1.2, body, 0, 0.0, -1.35))
  torso.add(createBox(1.3, 0.4, 3.0, belly, 0, -0.65, 0.05))

  // 背脊 / 羽毛恐龙的背棘
  if (o.feathered) {
    for (let i = 0; i < 6; i += 1) {
      const f = createBox(0.4, 0.55, 0.18, feather, 0, 0.98, 1.1 - i * 0.42)
      f.rotation.x = -0.3
      torso.add(f)
    }
  } else {
    for (let i = 0; i < 5; i += 1) {
      torso.add(createBox(0.18, 0.22, 0.18, dark, 0, 0.92, 0.9 - i * 0.45))
    }
  }

  const neck = createBox(1.05, 1.15, 1.25, body, 0, 0.55, 1.9)
  neck.rotation.x = -0.35
  torso.add(neck)

  const head = new THREE.Group()
  head.position.set(0, 0.98, 2.35)
  torso.add(head)
  head.add(createBox(1.5, 1.3, 1.95, body, 0, 0, 0.55))
  head.add(createBox(1.3, 0.75, 1.85, body, 0, 0.08, 1.3))
  head.add(createBox(1.2, 0.45, 1.7, belly, 0, -0.62, 0.75))
  head.add(createBox(1.05, 0.35, 1.5, dark, 0, -0.95, 0.65))
  // 上下颌牙齿
  for (let i = 0; i < 8; i += 1) {
    const x = -0.5 + i * 0.143
    head.add(createBox(0.11, 0.28, 0.11, M.white, x, -0.4, 1.95))
    head.add(createBox(0.1, 0.24, 0.1, M.white, x, -0.78, 1.78))
  }
  ;[0.52, -0.52].forEach((x) => {
    head.add(createBox(0.32, 0.3, 0.1, dark, x, 0.38, 1.12))
    head.add(createBox(0.24, 0.2, 0.1, M.eyeGold, x, 0.38, 1.18))
    head.add(createBox(0.12, 0.16, 0.1, M.black, x, 0.38, 1.24))
    head.add(createBox(0.36, 0.12, 0.2, dark, x, 0.58, 1.12))
    head.add(createBox(0.14, 0.1, 0.12, dark, x * 0.55, 0.2, 2.2))
  })
  if (o.crest) head.add(createBox(0.4, 0.55, 0.65, feather, 0, 0.9, 0.15))

  // 标志性的小前肢
  ;[0.92, -0.92].forEach((x) => {
    const arm = new THREE.Group()
    arm.position.set(x, 0.05, 1.35)
    const upper = createBox(0.26, 0.72, 0.26, body, 0, -0.3, 0.1)
    upper.rotation.x = -0.7
    arm.add(upper)
    const claw = createBox(0.18, 0.18, 0.4, dark, 0, -0.62, 0.36)
    arm.add(claw)
    torso.add(arm)
  })

  const legs = []
  ;[0.72, -0.72].forEach((x) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.6, -0.45)
    leg.add(createBox(0.9, 1.4, 1.1, body, 0, -0.45, 0))
    leg.add(createBox(0.52, 1.2, 0.6, body, 0, -1.35, 0.05))
    leg.add(createBox(0.76, 0.3, 1.3, dark, 0, -1.95, 0.28))
    leg.add(createBox(0.2, 0.16, 0.3, M.white, 0.22, -1.98, 0.85))
    leg.add(createBox(0.2, 0.16, 0.3, M.white, -0.22, -1.98, 0.85))
    g.add(leg)
    legs.push(leg)
  })

  const tail = new THREE.Group()
  tail.position.set(0, 0.05, -1.75)
  torso.add(tail)
  const segs = []
  let parent = tail
  for (let i = 0; i < 7; i += 1) {
    const seg = new THREE.Group()
    seg.position.set(0, i === 0 ? 0 : -0.02, i === 0 ? 0 : -0.6)
    const s = 0.78 - i * 0.085
    seg.add(createBox(s, s, 0.68, o.feathered && i % 2 ? feather : body, 0, 0, -0.32))
    parent.add(seg)
    segs.push(seg)
    parent = seg
  }

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      const k = t * 2.2
      tail.rotation.y = Math.sin(k) * 0.2
      segs.forEach((seg, i) => { seg.rotation.y = Math.sin(k - i * 0.45) * 0.1 })
      head.rotation.y = Math.sin(t * 0.9) * 0.08
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 1.6 + i * Math.PI) * 0.08 })
      if (acting) {
        timer += 1 / 60
        g.position.y = Math.abs(Math.sin(timer * 9)) * 0.35
        head.rotation.x = -0.22
        if (timer > 1.1) { acting = false; g.position.y = 0; head.rotation.x = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/* ------------------------------------------------------------------ *
 * 园区昆虫：飞行类（蝴蝶 / 蜻蜓 / 蜜蜂）与爬行类（甲虫 / 瓢虫 / 毛毛虫 /
 * 蚱蜢 / 蚂蚁 / 蜘蛛）。沿用 createBox 积木语言，再补球 / 锥小几何做
 * 复眼、尾针、大颚这类「一眼认得出」的关键特征。
 * 返回 ctx = { loopFly } 标记飞行类，交给 ZooScene 决定悬空高度与盘旋。
 * ------------------------------------------------------------------ */

/* 昆虫专用小球 / 锥 / 柱：同样进共享缓存，避免被场景 dispose 后材质失效。 */
const bugGeoCache = new Map()
function bugGeo(key, factory) {
  let g = bugGeoCache.get(key)
  if (!g) {
    g = factory()
    g.userData.shared = true
    bugGeoCache.set(key, g)
  }
  return g
}
function ball(r, material, x, y, z, sx = 1, sy = 1, sz = 1, seg = 12) {
  const m = new THREE.Mesh(bugGeo(`s${r}|${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2))), material)
  m.position.set(x, y, z)
  m.scale.set(sx, sy, sz)
  m.castShadow = true
  return m
}
function cone(r, h, material, x, y, z, rx = 0, ry = 0, rz = 0, seg = 8) {
  const m = new THREE.Mesh(bugGeo(`c${r}|${h}|${seg}`, () => new THREE.ConeGeometry(r, h, seg)), material)
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  m.castShadow = true
  return m
}
function rod(r, h, material, x, y, z, rx = 0, ry = 0, rz = 0, seg = 8) {
  const m = new THREE.Mesh(bugGeo(`y${r}|${h}|${seg}`, () => new THREE.CylinderGeometry(r, r, h, seg)), material)
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  m.castShadow = true
  return m
}
/** 复眼：大球 + 高光点，放在头部两侧偏前，比原来的小方块醒目得多。 */
function bugEyes(g, r, x, y, z, material, gloss = 0.34) {
  ;[1, -1].forEach((s) => {
    g.add(ball(r, material, s * x, y, z, 1, 1.05, 0.85, 12))
    g.add(ball(r * 0.28, M.eyeWhite, s * (x + r * 0.42), y + r * 0.42, z + r * 0.5, 1, 1, 0.5, 8))
    if (gloss) g.add(ball(r * 0.14, M.white, s * (x + r * 0.5), y + r * 0.3, z + r * 0.62, 1, 1, 0.6, 6))
  })
}
/** 膝状触角：柄节 + 梗节折向前上方，末端略膨大。 */
function bugAntenna(g, material, x, y, z, len = 0.5, sweep = 0.45) {
  ;[1, -1].forEach((s) => {
    const a = new THREE.Group()
    a.position.set(s * x, y, z)
    const scape = rod(0.045, len, material, 0, len * 0.5, 0, 0, 0, -s * sweep)
    a.add(scape)
    const tip = ball(0.075, material, s * Math.sin(sweep) * len, len * Math.cos(sweep), 0, 1, 1.3, 1, 8)
    a.add(tip)
    g.add(a)
  })
}

/** 蚂蚁 / 蜜蜂 / 蜘蛛：头胸腹三段 + 六或八足，按物种补细腰、尾针、大颚、复眼。 */
function makeInsect(o = {}) {
  const body = mat(o.color || '#3a2418')
  const dark = mat(o.dark || '#1a1008')
  const stripe = mat(o.stripe || '#2a2010')
  const wing = mat('#dceaff', { opacity: 0.5 })
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const spider = !!o.spider
  const bee = !!o.bee
  const ant = !!o.ant
  const wings = []

  // 腹部（蜘蛛最圆）
  const abdomen = createBox(spider ? 1.5 : 0.95, spider ? 1.15 : 0.82, spider ? 1.5 : 1.0, body, 0, 1.35, -1.0)
  g.add(abdomen)
  g.add(createBox(0.62, 0.62, 0.75, body, 0, 1.3, 0)) // 胸
  g.add(createBox(0.62, 0.58, 0.62, body, 0, 1.32, 0.72)) // 头

  if (bee) {
    // 黄黑条纹：略突出腹面，俯视 / 侧视都看得见
    ;[-0.35, 0, 0.35].forEach((z) => {
      g.add(createBox(0.99, 0.86, 0.22, stripe, 0, 1.35, z - 1.0))
    })
    // 两对透明翅：挂在翅根枢轴上，才能整片高频扇动（采蜜悬停的关键动作）
    ;[1, -1].forEach((s) => {
      const wg = new THREE.Group()
      wg.position.set(s * 0.28, 1.82, -0.1)
      const w1 = createBox(1.25, 0.06, 0.72, wing, s * 0.62, 0.02, 0)
      w1.rotation.z = s * 0.2
      wg.add(w1)
      const w2 = createBox(0.95, 0.06, 0.56, wing, s * 0.52, 0, -0.5)
      w2.rotation.z = s * 0.14
      wg.add(w2)
      g.add(wg)
      wings.push({ node: wg, s })
    })
    // 尾针：腹部末端一根明显外露的硬锥 + 一滴毒液，这是蜜蜂最关键的特征。
    // 向后水平略上翘伸出腹部轮廓，园区俯视机位下也能看到探出的针尖。
    g.add(cone(0.17, 0.78, dark, 0, 1.25, -1.78, -Math.PI * 0.42, 0, 0, 8))
    g.add(ball(0.09, mat('#c9a227'), 0, 1.45, -2.1, 1, 1.2, 1, 8))
    // 大复眼 + 短触角
    bugEyes(g, 0.19, 0.29, 1.42, 0.94, dark)
    bugAntenna(g, dark, 0.16, 1.6, 1.0, 0.34, 0.5)
  }

  if (ant) {
    // 细腰：胸腹之间一段明显的细柄，蚂蚁的「蚂蚁腰」
    g.add(rod(0.17, 0.52, body, 0, 1.32, -0.48, Math.PI / 2, 0, 0, 8))
    // 大颚：头前一对向内弯的尖锥
    ;[1, -1].forEach((s) => {
      g.add(cone(0.11, 0.44, dark, s * 0.15, 1.16, 1.12, -Math.PI / 2, 0, s * 0.32, 8))
    })
    bugEyes(g, 0.13, 0.27, 1.42, 0.92, M.black, 0.2)
    bugAntenna(g, dark, 0.16, 1.6, 1.0, 0.5, 0.75)
  }

  if (spider) {
    // 八只眼：前排两大两小，后排四个更小（真实蛛形纲的眼序）
    const eyes = [
      [0.19, 1.55, 1.04, 0.15], [-0.19, 1.55, 1.04, 0.15],
      [0.42, 1.5, 0.98, 0.09], [-0.42, 1.5, 0.98, 0.09],
      [0.12, 1.72, 0.94, 0.08], [-0.12, 1.72, 0.94, 0.08],
      [0.3, 1.68, 0.92, 0.07], [-0.3, 1.68, 0.92, 0.07]
    ]
    eyes.forEach(([ex, ey, ez, er]) => {
      g.add(ball(er, M.black, ex, ey, ez, 1, 1, 0.7, 8))
      g.add(ball(er * 0.32, M.white, ex - er * 0.25, ey + er * 0.3, ez + er * 0.5, 1, 1, 0.5, 6))
    })
    // 毒牙（螯肢）：头下方一对短锥
    ;[1, -1].forEach((s) => {
      g.add(cone(0.1, 0.32, dark, s * 0.14, 1.0, 1.02, Math.PI, 0, s * 0.2, 8))
    })
    // 腹部背斑：捕鸟蛛的浅色斑纹
    ;[[-0.3, 0.3], [0.3, 0.3], [0, -0.35], [-0.38, -0.3], [0.38, -0.3]].forEach(([x, z]) => {
      g.add(ball(0.17, mat('#b8a48a'), x, 1.35 + 1.15 / 2, z - 1.0, 1, 0.25, 1.2, 8))
    })
  }

  if (!spider) {
    // 非蜘蛛：一对普通复眼（蜜蜂 / 蚂蚁已在上面单独放大，这里给兜底）
    if (!bee && !ant) {
      ;[0.22, -0.22].forEach((x) => {
        g.add(ball(0.13, dark, x, 1.45, 1.0))
        g.add(ball(0.05, M.white, x - 0.04, 1.5, 1.1, 1, 1, 0.6, 6))
      })
      bugAntenna(g, dark, 0.24, 1.6, 1.0, 0.5, 0.6)
    }
  }

  const legs = []
  const pairs = spider ? 4 : 3
  for (let i = 0; i < pairs; i += 1) {
    ;[1, -1].forEach((s) => {
      const leg = new THREE.Group()
      leg.position.set(s * 0.38, 1.28, 0.55 - i * 0.55)
      const upper = createBox(0.14, 0.14, 0.9, body, s * 0.45, -0.05, 0)
      upper.rotation.y = s * (0.5 + i * 0.12)
      leg.add(upper)
      const lower = createBox(0.12, 0.75, 0.12, dark, s * 0.85, -0.42, 0.1)
      lower.rotation.z = s * 0.35
      leg.add(lower)
      g.add(leg)
      legs.push(leg)
      // 蜜蜂后足的花粉篮：后腿上一团亮黄色花粉
      if (bee && i === 2) g.add(ball(0.17, mat('#f4d35e'), s * 0.9, 0.95, -0.5, 1, 0.7, 1.2, 8))
    })
  }

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      legs.forEach((leg, i) => { leg.rotation.y = Math.sin(t * 4 + i * 0.8) * 0.12 })
      // 蜜蜂：悬停时翅膀高频扇动（约 18Hz 观感），身体随扇翅微微上下
      if (bee) {
        const buzz = Math.sin(t * 42)
        wings.forEach(({ node, s }) => { node.rotation.z = s * (0.55 + buzz * 0.45) })
        g.position.y = Math.sin(t * 2.4) * 0.05
      } else {
        g.position.y = Math.sin(t * 2.4) * 0.06
      }
      if (acting) {
        timer += 1 / 60
        g.rotation.y = Math.sin(timer * 14) * 0.25
        if (timer > 0.8) { acting = false; g.rotation.y = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 蝴蝶：细身 + 一对大彩翅，按物种画翅脉 / 白斑边 / 金属蓝，棒状触角 + 卷口器。 */
function makeButterfly(o = {}) {
  const body = mat(o.color || '#6a4b8a')
  const dark = mat(o.dark || '#2a1a30')
  const wingA = mat(o.wing || '#ff9f43')
  const wingB = mat(o.wing2 || '#ffd166')
  const vein = mat(o.vein || (o.id === 'monarch' ? '#241208' : (o.wing || '#ff9f43')))
  const edge = mat(o.edge || '#fdf6df')
  const monarch = o.id === 'monarch' || o.pattern === 'monarch'
  const morpho = o.pattern === 'morpho'
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  // 细长身体（分头 / 胸 / 腹）
  g.add(createBox(0.2, 0.2, 1.5, body, 0, 1.4, -0.15))
  g.add(createBox(0.34, 0.34, 0.42, dark, 0, 1.42, 0.68))
  g.add(createBox(0.3, 0.3, 0.35, body, 0, 1.42, 0.72)) // 头
  bugEyes(g, 0.14, 0.2, 1.5, 0.88, dark, 0.3)
  // 棒状触角：细柄 + 末端膨大的锤
  bugAntenna(g, dark, 0.12, 1.72, 0.86, 0.46, 0.32)
  ;[1, -1].forEach((s) => g.add(ball(0.09, dark, s * Math.sin(0.32) * 0.46, 1.72 + Math.cos(0.32) * 0.46, 0.86, 1, 1.5, 1, 8)))
  // 卷曲口器（喙）：头下方一小段
  g.add(rod(0.045, 0.34, dark, 0, 1.2, 0.98, 0.5, 0, 0, 6))

  // 左右大翅膀：每侧上下翅各一片，再叠翅脉 / 斑点
  const wings = []
  ;[1, -1].forEach((s) => {
    const upper = new THREE.Group()
    upper.position.set(s * 0.12, 1.45, -0.1)
    const u = createBox(1.5, 0.08, 1.25, wingA, s * 0.85, 0.28, 0.15)
    u.rotation.z = s * 0.18
    upper.add(u)
    // 帝王蝶：黑色粗翅脉 + 沿翅缘的白点
    if (monarch) {
      ;[0.5, 0.85, 1.2].forEach((ox) => {
        const v = createBox(0.055, 0.1, 1.15, vein, s * ox, 0.34, 0.15)
        v.rotation.z = s * 0.18
        upper.add(v)
      })
      const cross = createBox(1.4, 0.1, 0.06, vein, s * 0.85, 0.34, 0.0)
      cross.rotation.z = s * 0.18
      upper.add(cross)
      ;[0.45, 0.8, 1.15, 1.45].forEach((ox) => upper.add(ball(0.07, edge, s * ox, 0.35, 0.72, 1, 0.3, 1, 8)))
    } else if (morpho) {
      // 闪蝶：外缘深色描边 + 一列浅蓝亮点（结构色示意）
      const rim = createBox(1.5, 0.1, 0.09, vein, s * 0.85, 0.34, 0.76)
      rim.rotation.z = s * 0.18
      upper.add(rim)
      ;[0.55, 0.9, 1.25].forEach((ox) => upper.add(createBox(0.1, 0.11, 0.1, wingB, s * ox, 0.35, 0.66)))
    } else {
      upper.add(createBox(0.3, 0.1, 0.3, wingB, s * 1.25, 0.34, 0.35))
      upper.add(createBox(0.22, 0.1, 0.22, wingB, s * 0.9, 0.34, -0.25))
    }
    const lower = createBox(1.1, 0.07, 0.85, wingB, s * 0.7, -0.3, -0.55)
    lower.rotation.z = s * -0.22
    upper.add(lower)
    if (monarch) {
      const lv = createBox(0.06, 0.09, 0.8, vein, s * 0.95, -0.25, -0.55)
      upper.add(lv)
    }
    g.add(upper)
    wings.push({ group: upper, s })
  })

  let acting = false
  let timer = 0
  return {
    root,
    loopFly: true,
    update(t) {
      const flap = Math.sin(t * 11) * 0.7
      wings.forEach(({ group, s }) => { group.rotation.z = s * flap })
      g.position.y = 1.55 + Math.sin(t * 2.6) * 0.22
      g.rotation.y = Math.sin(t * 0.8) * 0.35
      if (acting) {
        timer += 1 / 60
        g.rotation.y += Math.sin(timer * 16) * 0.4
        if (timer > 0.8) { acting = false; timer = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 蜻蜓：巨大复眼 + 四片带翅痣的长翅 + 细长分节腹部。 */
function makeDragonfly(o = {}) {
  const body = mat(o.color || '#2a9db5')
  const dark = mat(o.dark || '#12303a')
  const wing = mat(o.wing || '#dff4ff', { opacity: 0.55 })
  const eye = mat(o.eye || '#4de0ff')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  // 长腹分节：每节之间一圈深色环
  for (let i = 0; i < 5; i += 1) {
    g.add(createBox(0.22 - i * 0.02, 0.2, 0.42, i % 2 ? body : dark, 0, 1.5, -0.3 - i * 0.4))
    g.add(createBox(0.24 - i * 0.02, 0.22, 0.06, dark, 0, 1.5, -0.52 - i * 0.4))
  }
  // 尾部一对小尾须
  ;[1, -1].forEach((s) => g.add(rod(0.03, 0.3, dark, s * 0.06, 1.5, -2.38, Math.PI / 2, 0, 0, 6)))
  g.add(createBox(0.34, 0.34, 0.42, dark, 0, 1.5, 0.55)) // 胸
  // 头：一对占据头部大半的球形复眼
  g.add(createBox(0.42, 0.34, 0.32, dark, 0, 1.52, 0.9))
  bugEyes(g, 0.27, 0.24, 1.6, 0.94, eye, 0.42)
  // 六条细足
  for (let i = 0; i < 3; i += 1) {
    ;[1, -1].forEach((s) => {
      const leg = createBox(0.06, 0.5, 0.06, dark, s * 0.24, 1.25, 0.5 - i * 0.35)
      leg.rotation.z = s * 0.4
      g.add(leg)
    })
  }

  // 四片长翅：翅端加翅痣（蜻蜓的标志性小色块）
  const wings = []
  ;[1, -1].forEach((s) => {
    ;[0.2, -0.25].forEach((z) => {
      const w = new THREE.Group()
      w.position.set(s * 0.15, 1.55, z)
      const blade = createBox(1.7, 0.05, 0.28, wing, s * 0.95, 0.06, 0)
      blade.rotation.z = s * 0.08
      w.add(blade)
      w.add(createBox(0.16, 0.07, 0.18, dark, s * 1.72, 0.1, 0))
      g.add(w)
      wings.push({ group: w, s })
    })
  })

  let acting = false
  let timer = 0
  return {
    root,
    loopFly: true,
    update(t) {
      const flap = Math.sin(t * 26) * 0.32
      wings.forEach(({ group, s }, i) => { group.rotation.z = s * (flap + (i % 2) * 0.12) })
      g.position.y = 2.0 + Math.sin(t * 3.4) * 0.28
      g.rotation.y = t * 0.5
      if (acting) {
        timer += 1 / 60
        g.rotation.y += Math.sin(timer * 18) * 0.5
        if (timer > 0.8) { acting = false; timer = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 甲虫 / 锹甲 / 瓢虫：圆润鞘翅 + 六足；锹甲分叉大颚、瓢虫七个黑点。 */
function makeBeetle(o = {}) {
  const body = mat(o.color || '#7a4a2a')
  const dark = mat(o.dark || '#2a1a10')
  const shell = mat(o.shell || '#3a2a18')
  const spot = mat(o.spot || '#1a1008')
  const lady = !!o.lady
  const stag = !!o.stag
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  // 硬壳鞘翅（瓢虫更圆更扁）
  const shellW = lady ? 1.45 : 1.15
  const shellH = lady ? 1.0 : 0.9
  g.add(createBox(shellW, shellH, 1.7, shell, 0, 1.25, -0.35))
  g.add(createBox(0.08, shellH * 0.92, 1.65, dark, 0, 1.26, -0.35)) // 鞘翅中缝
  // 鞘翅上的高光脊，增强「硬壳」质感
  ;[1, -1].forEach((s) => g.add(createBox(0.06, 0.05, 1.5, body, s * shellW * 0.32, 1.25 + shellH / 2, -0.35)))

  if (lady) {
    // 七星瓢虫：左右鞘翅各 3 点 + 中缝附近 1 点
    ;[[0.45, 0.32], [-0.45, 0.32], [0.42, -0.3], [-0.42, -0.3], [0.3, -0.85], [-0.3, -0.85], [0, 0.05]].forEach(([x, z]) => {
      g.add(createBox(0.26, 0.11, 0.26, spot, x, 1.25 + shellH / 2, z - 0.35))
    })
    // 黑头 + 白色颊斑
    g.add(createBox(0.66, 0.56, 0.5, spot, 0, 1.12, 0.72))
    ;[1, -1].forEach((s) => g.add(ball(0.1, M.white, s * 0.24, 1.2, 0.99, 1, 0.8, 0.5, 8)))
    bugAntenna(g, spot, 0.18, 1.45, 0.98, 0.3, 0.55)
  } else {
    g.add(createBox(0.7, 0.6, 0.55, body, 0, 1.15, 0.75))
    bugEyes(g, 0.13, 0.29, 1.25, 1.0, M.black, 0.25)
    if (stag) {
      // 锹甲：一对向前伸、内弯并带分枝的大颚（像鹿角）
      ;[1, -1].forEach((s) => {
        const jaw = new THREE.Group()
        jaw.position.set(s * 0.24, 1.22, 1.0)
        jaw.add(cone(0.13, 0.78, dark, s * 0.14, 0.06, 0.3, Math.PI / 2 - 0.2, 0, -s * 0.34, 8))
        jaw.add(cone(0.08, 0.32, dark, s * 0.02, 0.1, 0.42, Math.PI / 2, 0, s * 0.85, 8))
        g.add(jaw)
      })
      bugAntenna(g, dark, 0.2, 1.48, 0.98, 0.36, 0.7)
    } else {
      // 普通甲虫：一根上翘的角 + 锯齿触角
      const horn = createBox(0.16, 0.6, 0.16, dark, 0, 1.6, 1.05)
      horn.rotation.x = -0.5
      g.add(horn)
      bugAntenna(g, dark, 0.2, 1.45, 0.98, 0.4, 0.45)
    }
  }

  const legs = []
  for (let i = 0; i < 3; i += 1) {
    ;[1, -1].forEach((s) => {
      const leg = new THREE.Group()
      leg.position.set(s * 0.5, 1.05, 0.45 - i * 0.55)
      const upper = createBox(0.12, 0.12, 0.7, dark, s * 0.4, -0.06, 0)
      upper.rotation.y = s * (0.6 + i * 0.1)
      leg.add(upper)
      leg.add(createBox(0.1, 0.5, 0.1, dark, s * 0.72, -0.32, 0.15))
      g.add(leg)
      legs.push(leg)
    })
  }

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      legs.forEach((leg, i) => { leg.rotation.y = Math.sin(t * 5 + i) * 0.18 })
      g.position.y = 0.04 + Math.abs(Math.sin(t * 2.5)) * 0.05
      if (acting) {
        timer += 1 / 60
        g.rotation.y = Math.sin(timer * 14) * 0.3
        if (timer > 0.8) { acting = false; timer = 0; g.rotation.y = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 毛毛虫：一串分节圆胖身体 + 刚毛锥 + 腹足 + 眼点 + 尾角，蠕动前进。 */
function makeCaterpillar(o = {}) {
  const body = mat(o.color || '#6fae3a')
  const dark = mat(o.dark || '#2f5a18')
  const hair = mat(o.hair || '#3a7a20')
  const eye = mat(o.eye || '#1a1208')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const segs = []
  for (let i = 0; i < 6; i += 1) {
    const seg = new THREE.Group()
    seg.position.set(0, 0, 0.95 - i * 0.42)
    const r = 0.5 - i * 0.03
    seg.add(createBox(r * 2, r * 1.7, 0.46, i % 2 ? body : dark, 0, 0.9, 0))
    // 每节两排短锥状刚毛
    ;[1, -1].forEach((s) => {
      seg.add(cone(0.07, 0.34, hair, s * r * 0.5, 0.9 + r * 0.85, 0.12, 0, 0, -s * 0.3, 6))
    })
    // 腹足：体节下方一对小突起
    if (i < 5) {
      ;[1, -1].forEach((s) => {
        seg.add(rod(0.09, 0.34, dark, s * r * 0.8, 0.35, 0))
        seg.add(createBox(0.12, 0.34, 0.12, dark, s * r * 0.8, 0.35, 0))
      })
    }
    g.add(seg)
    segs.push(seg)
  }
  // 尾角
  g.add(cone(0.1, 0.4, dark, 0, 1.15, -1.62, Math.PI / 2 + 0.3, 0, 0, 8))
  // 头：深色的头壳 + 一列眼点 + 短触角
  g.add(createBox(0.72, 0.68, 0.5, dark, 0, 1.0, 1.2))
  ;[0.14, 0.28].forEach((x) => {
    ;[1, -1].forEach((s) => g.add(ball(0.055, eye, s * x, 1.12, 1.46, 1, 1, 0.6, 6)))
  })
  bugAntenna(g, hair, 0.16, 1.45, 1.2, 0.34, 0.55)

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      // 波浪式蠕动：每节依次抬落
      segs.forEach((seg, i) => {
        seg.position.y = Math.max(0, Math.sin(t * 3 - i * 0.7)) * 0.14
        seg.rotation.x = Math.sin(t * 3 - i * 0.7) * 0.16
      })
      g.rotation.y = Math.sin(t * 0.6) * 0.4
      if (acting) {
        timer += 1 / 60
        g.rotation.y += Math.sin(timer * 12) * 0.5
        if (timer > 0.8) { acting = false; timer = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 蚱蜢：粗壮后腿（带锯齿）+ 折叠翅 + 大复眼 + 长触角 + 发音器。 */
function makeGrasshopper(o = {}) {
  const body = mat(o.color || '#7fb03a')
  const dark = mat(o.dark || '#3a5a18')
  const wing = mat(o.wing || '#a8d05a')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  g.add(createBox(0.6, 0.6, 1.5, body, 0, 1.3, -0.25))
  // 腹部环节
  for (let i = 0; i < 4; i += 1) g.add(createBox(0.62, 0.62, 0.05, dark, 0, 1.3, -0.7 - i * 0.3))
  const fold = createBox(0.72, 0.12, 1.3, wing, 0, 1.65, -0.25)
  g.add(fold)
  // 发音器：前翅上一块带横纹的区域
  for (let i = 0; i < 4; i += 1) g.add(createBox(0.74, 0.04, 0.05, dark, 0, 1.72, 0.1 - i * 0.14))
  // 头 + 大复眼 + 长触角
  g.add(createBox(0.55, 0.55, 0.5, body, 0, 1.32, 0.75))
  bugEyes(g, 0.16, 0.27, 1.42, 0.98, dark, 0.28)
  bugAntenna(g, dark, 0.14, 1.65, 0.98, 0.72, 0.28)
  // 口器
  g.add(cone(0.09, 0.22, dark, 0, 1.1, 1.05, Math.PI / 2, 0, 0, 6))

  // 强壮后腿：大腿球 + 带锯齿的小腿
  const hind = []
  ;[1, -1].forEach((s) => {
    const leg = new THREE.Group()
    leg.position.set(s * 0.35, 1.25, -0.45)
    const thigh = createBox(0.4, 0.85, 0.4, body, s * 0.34, -0.05, 0)
    thigh.rotation.z = s * 0.5
    leg.add(thigh)
    leg.add(ball(0.24, body, s * 0.52, -0.32, 0, 1, 1.2, 1, 10))
    const shin = createBox(0.13, 0.85, 0.13, dark, s * 0.66, -0.78, 0.16)
    shin.rotation.z = s * 0.22
    leg.add(shin)
    // 胫节刺
    for (let i = 0; i < 3; i += 1) leg.add(cone(0.045, 0.16, dark, s * 0.76, -0.55 - i * 0.18, 0.16, 0, 0, -s * Math.PI / 2, 6))
    g.add(leg)
    hind.push(leg)
  })
  // 前足
  ;[1, -1].forEach((s) => {
    g.add(createBox(0.1, 0.7, 0.1, dark, s * 0.32, 0.75, 0.55))
  })

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      g.position.y = 0.02 + Math.abs(Math.sin(t * 1.5)) * 0.04
      g.rotation.y = Math.sin(t * 0.5) * 0.35
      if (acting) {
        timer += 1 / 60
        // 弹跳
        const jump = Math.sin(Math.min(1, timer / 0.8) * Math.PI)
        g.position.y = jump * 1.6
        hind.forEach((leg) => { leg.rotation.x = -jump * 0.8 })
        if (timer > 0.8) { acting = false; timer = 0; hind.forEach((leg) => { leg.rotation.x = 0 }) }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}
/* ================================================================== *
 * 大体型哺乳类专用骨架
 * ------------------------------------------------------------------ *
 * 通用四足能换颜色，但换不出「河马的桶身短腿」「犀牛的装甲双角」
 * 「猩猩的长臂无尾」「海豹的鳍脚」。下面这些物种单独建骨架，
 * 保证在园区小尺寸下也能靠轮廓认出来。
 * ================================================================== */

/** 成对眼睛：眼窝 + 眼白 + 瞳孔 + 高光。 */
function addEyes(head, { x = 0.4, y = 0.3, z = 0.85, s = 1, socket = true } = {}) {
  ;[x, -x].forEach((ex) => {
    if (socket) head.add(createBox(0.34 * s, 0.32 * s, 0.08, M.black, ex, y, z))
    head.add(createBox(0.24 * s, 0.24 * s, 0.1, M.eyeWhite, ex, y, z + 0.04))
    head.add(createBox(0.13 * s, 0.15 * s, 0.1, M.black, ex, y, z + 0.1))
    head.add(createBox(0.05 * s, 0.05 * s, 0.06, M.eyeWhite, ex - ex * 0.2, y + 0.06 * s, z + 0.12))
  })
}

/** 河马：桶状躯干 + 极短四肢 + 头顶眼睛 + 能张开的宽嘴。 */
function makeHippo(o = {}) {
  const skin = mat(o.color || '#7a6a5a')
  const belly = mat(o.belly || '#9c8c7a')
  const dark = mat(o.dark || '#3a2e26')
  // 吻部略浅一档：全是同一种棕色时，头和身子会糊成一整块砖
  const muzzleSkin = mat(o.muzzle || '#a89179')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 2.0
  g.add(body)
  // 躯干要明显比头宽：头身同宽时整只就成了一块砖
  body.add(createBox(2.6, 1.62, 4.2, skin))
  body.add(createBox(2.3, 0.42, 3.8, belly, 0, -0.74, 0.1))
  ;[-1.4, -0.55, 0.3, 1.05].forEach((z) => {
    body.add(createBox(2.64, 0.1, 0.16, dark, 0, 0.5, z))
  })

  const head = new THREE.Group()
  head.position.set(0, -0.05, 2.15)
  body.add(head)
  // 头要明显小于躯干：河马的头只占体长约三成，头一大整只就成了一块砖
  head.add(createBox(1.86, 1.18, 0.6, mat(o.neck || '#87735e'), 0, 0.2, -0.3))
  // 河马的头是「前低后高」：颅顶有一道隆起的眉弓，吻部再压低
  head.add(createBox(1.5, 1.05, 0.95, skin, 0, 0, 0.42))
  head.add(createBox(1.44, 0.26, 0.5, skin, 0, 0.56, 0.5))
  const muzzle = new THREE.Group()
  muzzle.position.set(0, -0.4, 0.9)
  head.add(muzzle)
  muzzle.add(createBox(1.62, 0.76, 1.0, muzzleSkin, 0, 0, 0.32))
  muzzle.add(createBox(1.46, 0.24, 0.9, belly, 0, -0.34, 0.35))
  // 张开的宽嘴：深色口腔 + 下唇，比一条黑线更像河马
  muzzle.add(createBox(1.48, 0.4, 0.24, dark, 0, -0.14, 0.76))
  muzzle.add(createBox(1.54, 0.2, 0.26, belly, 0, -0.42, 0.74))
  ;[0.46, -0.46].forEach((x) => {
    muzzle.add(createBox(0.24, 0.18, 0.2, dark, x, 0.32, 0.5))
    muzzle.add(createBox(0.14, 0.4, 0.14, M.white, x, -0.38, 0.7))
  })
  // 眼睛长在头顶两侧，是河马最直观的特征：凸起的眼包 + 顶面朝上的瞳
  ;[0.5, -0.5].forEach((x) => {
    head.add(createBox(0.34, 0.22, 0.34, skin, x, 0.66, 0.56))
    head.add(createBox(0.2, 0.1, 0.18, M.black, x, 0.76, 0.58))
    head.add(createBox(0.07, 0.05, 0.06, M.eyeWhite, x - x * 0.2, 0.79, 0.61))
  })
  ;[0.66, -0.66].forEach((x) => {
    head.add(createBox(0.24, 0.26, 0.2, skin, x, 0.58, -0.02))
  })

  const legs = []
  ;[[0.98, 1.42], [-0.98, 1.42], [0.98, -1.42], [-0.98, -1.42]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.15, z)
    // 腿用毛色而不是深色：深色腿会和身下的阴影糊在一起，看起来像没有腿
    leg.add(createBox(0.86, 1.3, 0.92, skin, 0, -0.55, 0))
    leg.add(createBox(0.94, 0.22, 1.02, dark, 0, -1.2, 0.08))
    g.add(leg)
    legs.push(leg)
  })

  const tail = new THREE.Group()
  tail.position.set(0, 0.5, -2.3)
  tail.add(createBox(0.18, 0.45, 0.18, skin, 0, -0.1, -0.15))
  tail.add(createBox(0.22, 0.26, 0.55, dark, 0, -0.34, -0.45))
  body.add(tail)

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      head.rotation.y = Math.sin(t * 0.6) * 0.12
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 1.4 + i * 1.6) * 0.12 })
      tail.rotation.y = Math.sin(t * 2.2) * 0.3
      if (acting) {
        timer += 1 / 60
        muzzle.rotation.x = Math.min(0.45, timer * 3)
        if (timer > 1.2) { acting = false; muzzle.rotation.x = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 犀牛：厚甲桶身 + 短腿 + 前长后短的双角 + 尖耳。 */
function makeRhino(o = {}) {
  const skin = mat(o.color || '#6a625c')
  const dark = mat(o.dark || '#3a3632')
  const horn = mat(o.hornColor || '#d8d0b8')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 1.9
  g.add(body)
  // 犀牛是「长桶」而不是「高箱」：加长、压低，四肢才露得出来
  body.add(createBox(2.5, 1.75, 3.9, skin))
  body.add(createBox(2.15, 0.45, 3.5, dark, 0, -0.78, 0.05))
  // 肩峰：两层递收的方块，比一整块「背上的箱子」自然
  body.add(createBox(2.15, 0.34, 1.45, skin, 0, 0.86, 0.62))
  body.add(createBox(1.85, 0.26, 1.0, skin, 0, 1.02, 0.6))
  // 背甲分片
  ;[-1.35, -0.25, 0.85].forEach((z, i) => {
    body.add(createBox(2.54, 0.16, 0.2, dark, 0, 0.74 - i * 0.1, z))
  })

  // 头颈：整颗头向前下方垂，才不是「身体延长了一截」。
  // 头一压低，背线就成了最高点，犀牛的轮廓才立得住。
  const head = new THREE.Group()
  head.position.set(0, 0.02, 2.05)
  head.rotation.x = 0.26
  body.add(head)
  head.add(createBox(1.15, 0.92, 1.2, skin, 0, 0, 0.1))
  head.add(createBox(1.3, 1.05, 0.7, skin, 0, 0.04, -0.55))
  head.add(createBox(0.92, 0.66, 1.0, skin, 0, -0.28, 1.0))
  head.add(createBox(0.84, 0.24, 0.9, dark, 0, -0.54, 1.02))
  // 双角：前角长而向前，后角短。
  // 角要「上细下粗」才像角，一根等宽方柱从正面看就是一块白板。
  const hornFront = new THREE.Group()
  hornFront.position.set(0, 0.28, 1.15)
  hornFront.rotation.x = -0.24
  head.add(hornFront)
  ;[[0.4, 0.42, 0], [0.28, 0.34, 0.36], [0.15, 0.24, 0.62]].forEach(([w, h, y]) => {
    hornFront.add(createBox(w, h, w * 0.92, horn, 0, y, 0))
  })
  const hornBack = new THREE.Group()
  hornBack.position.set(0, 0.3, 0.28)
  head.add(hornBack)
  ;[[0.3, 0.28, 0], [0.18, 0.2, 0.24]].forEach(([w, h, y]) => {
    hornBack.add(createBox(w, h, w, horn, 0, y, 0))
  })
  // 眼睛加浅色眼圈，深色皮肤上才看得见
  ;[0.5, -0.5].forEach((x) => {
    head.add(createBox(0.3, 0.32, 0.24, skin, x, 0.28, 0.52))
    head.add(createBox(0.22, 0.22, 0.1, M.eyeWhite, x, 0.26, 0.66))
    head.add(createBox(0.13, 0.15, 0.1, M.black, x, 0.26, 0.71))
  })
  ;[0.62, -0.62].forEach((x) => {
    const ear = createBox(0.3, 0.44, 0.22, skin, x, 0.66, -0.5)
    ear.rotation.z = x > 0 ? -0.2 : 0.2
    head.add(ear)
  })

  const legs = []
  ;[[0.9, 1.45], [-0.9, 1.45], [0.9, -1.45], [-0.9, -1.45]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.05, z)
    leg.add(createBox(0.82, 1.15, 0.86, skin, 0, -0.48, 0))
    leg.add(createBox(0.9, 0.26, 1.0, dark, 0, -1.04, 0.06))
    g.add(leg)
    legs.push(leg)
  })

  const tail = new THREE.Group()
  tail.position.set(0, 0.4, -2.0)
  tail.add(createBox(0.16, 0.5, 0.16, skin, 0, -0.12, -0.15))
  tail.add(createBox(0.2, 0.2, 0.4, dark, 0, -0.4, -0.4))
  body.add(tail)

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      head.rotation.y = Math.sin(t * 0.5) * 0.1
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 1.3 + i * 1.7) * 0.1 })
      tail.rotation.y = Math.sin(t * 2.4) * 0.28
      if (acting) {
        timer += 1 / 60
        head.rotation.x = Math.sin(timer * 10) * 0.12
        if (timer > 1) { acting = false; head.rotation.x = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 猿类：粗壮躯干 + 比腿更长的前臂 + 无尾 + 突出的眉弓。 */
function makeApe(o = {}) {
  const fur = mat(o.color || '#2a2a2a')
  const face = mat(o.face || '#3a3230')
  const belly = mat(o.belly || '#4a4a4a')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const torso = new THREE.Group()
  torso.position.set(0, 2.15, 0)
  torso.rotation.x = 0.12
  g.add(torso)
  torso.add(createBox(2.3, 2.5, 1.9, fur))
  torso.add(createBox(1.9, 1.0, 1.5, belly, 0, -0.7, 0.3))
  torso.add(createBox(2.4, 1.1, 1.4, fur, 0, 1.0, 0.15))
  if (o.saddle) {
    // 银背：成年雄性大猩猩背部的浅色鞍状毛
    torso.add(createBox(2.34, 0.9, 1.7, mat(o.saddle), 0, 0.65, -0.15))
  }

  const head = new THREE.Group()
  head.position.set(0, 1.55, 0.75)
  torso.add(head)
  head.add(createBox(1.35, 1.3, 1.2, fur, 0, 0, 0))
  head.add(createBox(1.05, 0.85, 0.3, face, 0, -0.08, 0.6))
  head.add(createBox(1.15, 0.22, 0.24, fur, 0, 0.42, 0.62))
  head.add(createBox(0.7, 0.34, 0.2, face, 0, -0.45, 0.68))
  ;[0.3, -0.3].forEach((x) => {
    head.add(createBox(0.12, 0.1, 0.08, M.black, x, -0.38, 0.8))
  })
  addEyes(head, { x: 0.3, y: 0.12, z: 0.66, s: 0.85, socket: false })
  ;[0.72, -0.72].forEach((x) => {
    head.add(createBox(0.24, 0.34, 0.18, fur, x, 0.18, -0.05))
    head.add(createBox(0.12, 0.2, 0.06, face, x, 0.18, 0.05))
  })

  const arms = []
  ;[1.15, -1.15].forEach((x) => {
    const arm = new THREE.Group()
    arm.position.set(x, 0.95, 0.15)
    arm.add(createBox(0.62, 1.55, 0.62, fur, 0, -0.6, 0))
    arm.add(createBox(0.54, 1.45, 0.54, fur, 0, -1.9, 0.05))
    arm.add(createBox(0.66, 0.32, 0.8, face, 0, -2.68, 0.15))
    g.add(arm)
    arms.push(arm)
  })

  const legs = []
  ;[0.62, -0.62].forEach((x) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.35, -0.35)
    leg.add(createBox(0.72, 1.1, 0.78, fur, 0, -0.45, 0))
    leg.add(createBox(0.6, 0.95, 0.62, fur, 0, -1.3, 0.02))
    leg.add(createBox(0.68, 0.26, 0.92, face, 0, -1.86, 0.12))
    g.add(leg)
    legs.push(leg)
  })

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      head.rotation.y = Math.sin(t * 0.7) * 0.16
      arms.forEach((arm, i) => { arm.rotation.x = Math.sin(t * 1.2 + i * Math.PI) * 0.16 })
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 1.2 + i * Math.PI) * 0.1 })
      if (acting) {
        timer += 1 / 60
        arms.forEach((arm, i) => { arm.rotation.x = Math.sin(timer * 12 + i * Math.PI) * 0.5 })
        g.position.y = Math.abs(Math.sin(timer * 7)) * 0.25
        if (timer > 1.2) { acting = false; g.position.y = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 海豹 / 海象：无腿的纺锤身 + 前鳍 + 后鳍，海象加长牙。 */
function makeSeal(o = {}) {
  const skin = mat(o.color || '#6a625c')
  const belly = mat(o.belly || '#c8c0b4')
  const dark = mat(o.dark || '#2a2622')
  const bulk = !!o.bulk
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = bulk ? 0.78 : 0.95
  g.add(body)
  body.add(createBox(bulk ? 2.4 : 1.9, bulk ? 1.5 : 1.35, bulk ? 3.6 : 3.2, skin))
  body.add(createBox(bulk ? 2.5 : 2.0, bulk ? 1.6 : 1.45, bulk ? 1.5 : 1.4, skin, 0, 0.05, bulk ? 1.5 : 1.35))
  body.add(createBox(bulk ? 1.9 : 1.5, bulk ? 1.1 : 1.0, bulk ? 1.7 : 1.5, skin, 0, 0.02, bulk ? -2.1 : -1.9))
  body.add(createBox(bulk ? 2.0 : 1.5, 0.35, bulk ? 3.4 : 3.0, belly, 0, bulk ? -0.7 : -0.62, 0.1))

  const head = new THREE.Group()
  head.position.set(0, bulk ? 0.22 : 0.3, bulk ? 2.6 : 2.3)
  body.add(head)
  head.add(createBox(bulk ? 1.55 : 1.25, bulk ? 1.2 : 1.05, bulk ? 1.4 : 1.2, skin, 0, 0, 0.25))
  head.add(createBox(bulk ? 1.1 : 0.9, bulk ? 0.7 : 0.6, bulk ? 0.75 : 0.65, skin, 0, bulk ? -0.34 : -0.28, bulk ? 1.1 : 1.0))
  head.add(createBox(bulk ? 0.38 : 0.3, 0.22, 0.18, dark, 0, bulk ? -0.22 : -0.18, bulk ? 1.52 : 1.36))
  addEyes(head, {
    x: bulk ? 0.44 : 0.36,
    y: bulk ? 0.16 : 0.14,
    z: bulk ? 1.0 : 0.82,
    s: bulk ? 1 : 0.9,
    socket: false
  })
  ;[0.22, 0.12, 0, -0.12, -0.22].forEach((x) => {
    const w = createBox(0.02, 0.02, bulk ? 0.6 : 0.5, dark, x, bulk ? -0.4 : -0.34, bulk ? 1.46 : 1.3)
    w.rotation.y = x * 0.8
    head.add(w)
  })
  ;[bulk ? 0.72 : 0.62, bulk ? -0.72 : -0.62].forEach((x) => {
    head.add(createBox(0.16, 0.14, 0.2, dark, x, bulk ? 0.5 : 0.44, 0.0))
  })
  if (o.tusks) {
    ;[0.34, -0.34].forEach((x) => {
      const tusk = createBox(0.17, bulk ? 1.3 : 1.0, 0.17, M.white, x, bulk ? -0.92 : -0.72, bulk ? 1.48 : 1.28)
      tusk.rotation.x = 0.1
      head.add(tusk)
    })
  }
  if (o.spots) {
    for (let i = 0; i < 14; i += 1) {
      const s = 0.16 + (i % 3) * 0.05
      const side = i % 2 ? 1 : -1
      body.add(createBox(0.12, s, s, dark, side * 0.96, 0.15 - (i % 4) * 0.28, -1.2 + Math.floor(i / 2) * 0.45))
    }
  }
  if (o.harp) {
    body.add(createBox(0.5, 0.12, 2.2, dark, 0.42, 0.68, -0.3))
    body.add(createBox(0.5, 0.12, 2.2, dark, -0.42, 0.68, -0.3))
    body.add(createBox(1.0, 0.12, 0.5, dark, 0, 0.68, -1.2))
  }

  const flippers = []
  ;[1, -1].forEach((s) => {
    const f = new THREE.Group()
    f.position.set(s * (bulk ? 1.2 : 0.9), bulk ? -0.28 : -0.15, bulk ? 1.1 : 0.9)
    f.add(createBox(bulk ? 1.3 : 0.9, 0.18, bulk ? 0.85 : 0.62, skin, s * 0.35, 0, -0.1))
    f.rotation.y = s * 0.5
    g.add(f)
    flippers.push(f)
  })
  ;[1, -1].forEach((s) => {
    const f = new THREE.Group()
    f.position.set(s * (bulk ? 0.6 : 0.45), -0.05, bulk ? -2.95 : -2.55)
    f.add(createBox(bulk ? 0.7 : 0.55, 0.14, bulk ? 1.2 : 0.95, skin, s * 0.1, 0, -0.35))
    f.rotation.y = s * 0.22
    g.add(f)
    flippers.push(f)
  })

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      head.rotation.y = Math.sin(t * 0.8) * 0.14
      body.rotation.z = Math.sin(t * 1.1) * 0.03
      flippers.forEach((f, i) => { f.rotation.z = Math.sin(t * 2 + i * 1.3) * 0.18 })
      if (acting) {
        timer += 1 / 60
        g.position.y = Math.sin(timer * 8) * 0.12
        flippers.forEach((f, i) => { f.rotation.z = Math.sin(timer * 18 + i) * 0.45 })
        if (timer > 1.1) { acting = false; g.position.y = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 猫科：细长身 + 长腿 + 小头 + 长尾；猎豹加泪痕，豹类加斑点。 */
function makeCat(o = {}) {
  const fur = mat(o.color || '#d8a860')
  const belly = mat(o.belly || '#f2e2c4')
  const dark = mat(o.dark || '#3a2a18')
  const bulk = o.robust ? 1.18 : 1
  // 猎豹要「窄而高」：整组横向收一下，四肢再拉长，才不是一只染了斑点的猫
  const slim = o.slender ? 0.84 : 1
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 2.15
  body.scale.x = slim
  g.add(body)
  body.add(createBox(1.38 * bulk, 1.15, 3.1, fur))
  body.add(createBox(1.66 * bulk, 1.4, 1.1, fur, 0, 0.08, 1.1))
  body.add(createBox(1.52 * bulk, 1.3, 1.05, fur, 0, 0.02, -1.1))
  body.add(createBox(1.2 * bulk, 0.34, 2.7, belly, 0, -0.55, 0.05))

  if (o.spots) {
    for (let i = 0; i < 36; i += 1) {
      const s = 0.15 + (i % 3) * 0.04
      const side = i % 2 ? 1 : -1
      body.add(createBox(0.1, s, s, dark, side * 0.71, 0.36 - (i % 5) * 0.22, -1.4 + Math.floor(i / 2) * 0.2))
    }
    // 胸前和肩部也要有斑点，否则正面看还是一只纯色猫
    for (let i = 0; i < 8; i += 1) {
      const s = 0.12 + (i % 2) * 0.04
      body.add(createBox(s, s, 0.08, dark, -0.5 + (i % 4) * 0.33, 0.34 - Math.floor(i / 4) * 0.45, 1.64))
    }
    for (let i = 0; i < 5; i += 1) {
      const s = 0.11 + (i % 2) * 0.03
      body.add(createBox(s, s, 0.08, dark, -0.4 + i * 0.2, 0.5, 1.65))
    }
  }
  if (o.rosettes) {
    for (let i = 0; i < 12; i += 1) {
      const side = i % 2 ? 1 : -1
      const z = -1.3 + Math.floor(i / 2) * 0.5
      const y = 0.2 - (i % 3) * 0.28
      body.add(createBox(0.16, 0.16, 0.16, dark, side * 0.79, y, z))
      body.add(createBox(0.28, 0.06, 0.06, dark, side * 0.79, y + 0.1, z))
      body.add(createBox(0.06, 0.28, 0.06, dark, side * 0.79, y, z + 0.12))
    }
  }

  const head = new THREE.Group()
  head.position.set(0, 0.62, 1.58)
  // 猫科的头相对身体要小，头一大就变成卡通狗
  head.scale.setScalar(0.86)
  body.add(head)
  head.add(createBox(1.1, 1.0, 1.05, fur, 0, 0, 0.2))
  head.add(createBox(0.72, 0.52, 0.6, belly, 0, -0.3, 0.78))
  head.add(createBox(0.2, 0.16, 0.14, M.pink, 0, -0.2, 1.05))
  head.add(createBox(0.5, 0.08, 0.1, dark, 0, -0.42, 1.02))
  addEyes(head, { x: 0.36, y: 0.14, z: 0.68, s: 0.85, socket: false })
  if (o.tear) {
    // 猎豹的泪痕：从内眼角一直拉到嘴角，正面必须看得见
    ;[0.28, -0.28].forEach((x) => {
      const tear = createBox(0.11, 0.52, 0.08, dark, x, -0.12, 0.9)
      tear.rotation.z = x > 0 ? -0.08 : 0.08
      head.add(tear)
    })
  }
  ;[0.46, -0.46].forEach((x) => {
    const ear = createBox(0.36, 0.44, 0.16, fur, x, 0.6, 0.02)
    ear.rotation.z = x > 0 ? -0.18 : 0.18
    const inner = createBox(0.2, 0.26, 0.07, belly, x, 0.6, 0.1)
    inner.rotation.z = ear.rotation.z
    head.add(ear, inner)
  })
  if (o.saber) {
    // 剑齿虎：上犬齿长到下颌以下
    ;[0.3, -0.3].forEach((x) => {
      const fang = createBox(0.16, 1.15, 0.16, M.white, x, -0.95, 0.98)
      fang.rotation.x = 0.08
      head.add(fang)
    })
  }

  const legs = []
  ;[[0.52, 1.05], [-0.52, 1.05], [0.52, -1.05], [-0.52, -1.05]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x * slim, 1.58, z)
    // 只拉长不改变粗细：猎豹的腿是细长的，不是加粗
    if (o.slender) leg.scale.y = 1.16
    leg.add(createBox(0.44 * bulk, 1.15, 0.52, fur, 0, -0.55, 0))
    leg.add(createBox(0.34 * bulk, 1.05, 0.38, fur, 0, -1.55, 0.03))
    leg.add(createBox(0.42 * bulk, 0.18, 0.56, dark, 0, -2.05, 0.12))
    g.add(leg)
    legs.push(leg)
  })

  const tail = new THREE.Group()
  tail.position.set(0, -0.28, -1.5)
  body.add(tail)
  const tailSegs = []
  let parent = tail
  for (let i = 0; i < 6; i += 1) {
    const seg = new THREE.Group()
    seg.position.set(0, i === 0 ? 0 : -0.06, i === 0 ? 0 : -0.62)
    seg.rotation.x = i === 0 ? 0.18 : 0.06
    const w = 0.28 - i * 0.028
    seg.add(createBox(w, w, 0.7, i >= 5 ? dark : fur, 0, 0, -0.34))
    parent.add(seg)
    tailSegs.push(seg)
    parent = seg
  }

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 3 + i * 1.6) * 0.26 })
      head.rotation.y = Math.sin(t * 0.9) * 0.18
      tailSegs.forEach((seg, i) => { seg.rotation.y = Math.sin(t * 1.8 - i * 0.5) * 0.18 })
      if (acting) {
        timer += 1 / 60
        g.position.y = Math.abs(Math.sin(timer * 8)) * 0.6
        if (timer > 0.9) { acting = false; g.position.y = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 马 / 斑马：长颈 + 立耳 + 鬃毛 + 长腿 + 飘逸长尾。 */
function makeHorse(o = {}) {
  const coat = mat(o.color || '#c8a06a')
  const belly = mat(o.belly || '#f2e6d2')
  const dark = mat(o.dark || '#2a1a10')
  const hoof = mat(o.hoof || '#2a2018')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 2.25
  g.add(body)
  body.add(createBox(1.75, 1.55, 3.2, coat))
  body.add(createBox(1.9, 1.65, 1.05, coat, 0, 0.02, 1.05))
  body.add(createBox(1.85, 1.6, 1.0, coat, 0, 0, -1.1))
  body.add(createBox(1.4, 0.38, 2.8, belly, 0, -0.7, 0.05))

  const neck = new THREE.Group()
  neck.position.set(0, 0.55, 1.55)
  neck.rotation.x = -0.55
  body.add(neck)
  neck.add(createBox(0.95, 1.75, 1.0, coat, 0, 0.75, 0))
  if (o.mane) {
    neck.add(createBox(0.24, 1.7, 0.55, dark, 0, 0.8, -0.45))
    body.add(createBox(0.26, 1.1, 0.5, dark, 0, 0.95, 1.5))
  }

  const head = new THREE.Group()
  head.position.set(0, 1.65, 0.15)
  head.rotation.x = 0.62
  neck.add(head)
  head.add(createBox(0.92, 1.0, 1.05, coat, 0, 0, 0.2))
  head.add(createBox(0.68, 0.62, 1.15, coat, 0, -0.18, 1.1))
  head.add(createBox(0.52, 0.24, 0.35, dark, 0, -0.3, 1.65))
  head.add(createBox(0.12, 0.14, 0.1, M.black, 0.2, -0.32, 1.7))
  head.add(createBox(0.12, 0.14, 0.1, M.black, -0.2, -0.32, 1.7))
  addEyes(head, { x: 0.38, y: 0.22, z: 0.66, s: 0.85, socket: false })
  ;[0.3, -0.3].forEach((x) => {
    const ear = createBox(0.24, 0.55, 0.2, coat, x, 0.62, -0.08)
    ear.rotation.z = x > 0 ? -0.14 : 0.14
    head.add(ear)
  })

  if (o.stripe) {
    ;[-1.3, -0.7, -0.1, 0.5, 1.1].forEach((z) => {
      body.add(createBox(1.82, 1.6, 0.18, dark, 0, 0.02, z))
    })
    ;[-1.25, -0.5, 0.3, 1.0].forEach((z) => {
      neck.add(createBox(1.02, 1.78, 0.14, dark, 0, 0.75, z))
    })
    ;[0.2, -0.2].forEach((x) => {
      head.add(createBox(0.14, 0.95, 0.1, dark, x, 0, 0.9))
    })
  }

  const legs = []
  ;[[0.62, 1.0], [-0.62, 1.0], [0.62, -1.0], [-0.62, -1.0]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.6, z)
    leg.add(createBox(0.52, 1.15, 0.6, coat, 0, -0.55, 0))
    leg.add(createBox(0.42, 1.05, 0.45, coat, 0, -1.6, 0.02))
    leg.add(createBox(0.5, 0.24, 0.6, hoof, 0, -2.08, 0.08))
    if (o.stripe) {
      ;[-0.2, -0.9, -1.5].forEach((y) => {
        leg.add(createBox(0.56, 0.14, 0.64, dark, 0, y, 0))
      })
    }
    g.add(leg)
    legs.push(leg)
  })

  const tail = new THREE.Group()
  tail.position.set(0, 0.55, -1.55)
  body.add(tail)
  tail.add(createBox(0.2, 0.9, 0.2, coat, 0, -0.35, -0.15))
  tail.add(createBox(0.34, 1.4, 0.3, dark, 0, -1.3, -0.2))
  tail.add(createBox(0.28, 0.5, 0.24, dark, 0, -2.0, -0.18))

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      const k = t * 3.4
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(k + (i % 2 ? Math.PI : 0)) * 0.32 })
      head.rotation.y = Math.sin(t * 0.8) * 0.12
      tail.rotation.z = Math.sin(t * 1.6) * 0.16
      if (acting) {
        timer += 1 / 60
        g.position.y = Math.abs(Math.sin(timer * 9)) * 0.5
        if (timer > 0.9) { acting = false; g.position.y = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 兔 / 雪兔：蹲伏身 + 超长耳 + 强壮后腿。 */
function makeHare(o = {}) {
  const fur = mat(o.color || '#c8b8a0')
  const belly = mat(o.belly || '#f4efe4')
  const dark = mat(o.dark || '#3a2e24')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 1.2
  g.add(body)
  body.add(createBox(1.35, 1.35, 1.9, fur))
  body.add(createBox(1.5, 1.5, 1.1, fur, 0, 0.12, -0.6))
  body.add(createBox(1.15, 0.36, 1.7, belly, 0, -0.55, 0.05))

  const head = new THREE.Group()
  head.position.set(0, 0.55, 1.0)
  body.add(head)
  head.add(createBox(0.95, 0.88, 0.95, fur, 0, 0, 0.15))
  head.add(createBox(0.62, 0.45, 0.5, belly, 0, -0.28, 0.65))
  head.add(createBox(0.16, 0.12, 0.12, M.pink, 0, -0.22, 0.9))
  addEyes(head, { x: 0.32, y: 0.12, z: 0.6, s: 0.8, socket: false })

  const ears = []
  ;[0.28, -0.28].forEach((x) => {
    const ear = new THREE.Group()
    ear.position.set(x, 0.5, -0.05)
    ear.rotation.z = x > 0 ? -0.16 : 0.16
    ear.rotation.x = -0.18
    ear.add(createBox(0.28, 1.45, 0.18, fur, 0, 0.7, 0))
    ear.add(createBox(0.16, 1.2, 0.06, M.pink, 0, 0.72, 0.1))
    head.add(ear)
    ears.push(ear)
  })

  const legs = []
  ;[0.42, -0.42].forEach((x) => {
    const leg = new THREE.Group()
    leg.position.set(x, 0.75, 0.75)
    leg.add(createBox(0.28, 0.75, 0.3, fur, 0, -0.35, 0))
    leg.add(createBox(0.34, 0.18, 0.5, belly, 0, -0.72, 0.1))
    g.add(leg)
    legs.push(leg)
  })
  ;[0.5, -0.5].forEach((x) => {
    const leg = new THREE.Group()
    leg.position.set(x, 0.95, -0.65)
    leg.add(createBox(0.46, 0.95, 0.55, fur, 0, -0.35, 0))
    leg.add(createBox(0.36, 0.75, 0.4, fur, 0, -0.95, -0.12))
    leg.add(createBox(0.4, 0.18, 0.9, belly, 0, -1.28, 0.18))
    g.add(leg)
    legs.push(leg)
  })

  const tail = createBox(0.34, 0.34, 0.3, belly, 0, 0.25, -1.2)
  body.add(tail)

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      ears.forEach((ear, i) => { ear.rotation.x = -0.18 + Math.sin(t * 1.6 + i) * 0.08 })
      head.rotation.y = Math.sin(t * 0.9) * 0.12
      if (acting) {
        timer += 1 / 60
        g.position.y = Math.abs(Math.sin(timer * 7)) * 0.9
        g.rotation.x = -Math.sin(timer * 7) * 0.12
        if (timer > 1) { acting = false; g.position.y = 0; g.rotation.x = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 单孔类：鸭嘴兽（扁喙 + 桨尾）与针鼹（背刺 + 细长吻）。 */
function makeMonotreme(o = {}) {
  const fur = mat(o.color || '#7a5a3a')
  const belly = mat(o.belly || '#a08760')
  const dark = mat(o.dark || '#3a2a1c')
  const billMat = mat(o.bill || '#4a4a52')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  // 两者都是「贴地的一条」：身体比兔子还低，四肢外撇
  const body = new THREE.Group()
  body.position.y = 0.9
  g.add(body)
  body.add(createBox(1.45, 0.82, 2.25, fur))
  // 后腰略隆，避免整条身子是一根方柱
  body.add(createBox(1.3, 0.5, 0.9, fur, 0, 0.24, -0.78))
  body.add(createBox(1.2, 0.28, 1.95, belly, 0, -0.34, 0.06))

  if (o.spines) {
    // 针鼹：背脊一层层短刺，侧面看是锯齿轮廓
    for (let i = 0; i < 16; i += 1) {
      const z = -0.95 + Math.floor(i / 4) * 0.46
      const x = -0.44 + (i % 4) * 0.29
      const spike = createBox(0.1, 0.62, 0.1, dark, x, 0.5, z)
      spike.rotation.x = -0.32
      spike.rotation.z = x * 0.55
      body.add(spike)
    }
    // 体侧也要有刺，否则正侧面看还是一条光身子
    ;[-1, 1].forEach((s) => {
      for (let i = 0; i < 6; i += 1) {
        const spike = createBox(0.1, 0.48, 0.1, dark, s * 0.72, 0.16, -0.95 + i * 0.38)
        spike.rotation.z = s * 0.95
        body.add(spike)
      }
    })
  }

  const head = new THREE.Group()
  head.position.set(0, 0.1, 1.1)
  body.add(head)
  head.add(createBox(0.92, 0.78, 0.9, fur, 0, 0, 0.12))

  if (o.bill) {
    // 鸭嘴兽：一块又扁又宽的喙，是它唯一无法被认错的特征。
    // 长度要克制——伸太长就变成嘴上挂了块黑板。
    const bill = new THREE.Group()
    bill.position.set(0, -0.1, 0.5)
    bill.rotation.x = 0.05
    head.add(bill)
    bill.add(createBox(0.66, 0.18, 0.62, billMat, 0, 0, 0.3))
    // 前端略放宽，才是「鸭嘴」的铲形
    bill.add(createBox(0.74, 0.15, 0.2, billMat, 0, 0, 0.66))
    bill.add(createBox(0.5, 0.06, 0.4, M.black, 0, 0.11, 0.32))
  } else {
    // 针鼹：细长的管状吻
    head.add(createBox(0.34, 0.3, 0.85, fur, 0, -0.16, 0.85))
    head.add(createBox(0.2, 0.18, 0.14, dark, 0, -0.18, 1.3))
  }
  ;[0.34, -0.34].forEach((x) => {
    head.add(createBox(0.16, 0.16, 0.08, M.black, x, 0.16, 0.58))
    head.add(createBox(0.05, 0.05, 0.05, M.eyeWhite, x - x * 0.2, 0.2, 0.62))
  })

  const legs = []
  ;[[0.68, 0.78], [-0.68, 0.78], [0.68, -0.72], [-0.68, -0.72]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x, 0.62, z)
    leg.rotation.z = x > 0 ? -0.3 : 0.3
    leg.add(createBox(0.3, 0.62, 0.34, fur, 0, -0.3, 0))
    // 蹼足：脚掌比腿宽一倍
    leg.add(createBox(0.46, 0.12, 0.62, o.bill ? billMat : fur, 0, -0.62, 0.14))
    g.add(leg)
    legs.push(leg)
  })

  if (o.bill) {
    // 桨状尾：扁平、宽、贴着地面
    const tail = new THREE.Group()
    tail.position.set(0, -0.05, -1.15)
    tail.rotation.x = -0.16
    body.add(tail)
    tail.add(createBox(0.86, 0.16, 1.05, fur, 0, 0, -0.5))
    tail.add(createBox(0.62, 0.1, 0.7, belly, 0, 0.08, -0.55))
  } else {
    body.add(createBox(0.22, 0.22, 0.3, dark, 0, 0.1, -1.16))
  }

  return {
    root,
    update(t) {
      head.rotation.y = Math.sin(t * 0.8) * 0.16
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 2.6 + i * 1.7) * 0.2 })
    },
    trigger() {}
  }
}

/** 考拉：大圆耳 + 大黑鼻 + 无尾，坐在树上的一团。 */
function makeKoala(o = {}) {
  const fur = mat(o.color || '#8d8d89')
  const belly = mat(o.belly || '#c9c9c3')
  const dark = mat(o.dark || '#26262a')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 1.35
  g.add(body)
  body.add(createBox(1.5, 1.6, 1.5, fur))
  body.add(createBox(1.2, 0.5, 1.3, belly, 0, -0.55, 0.16))

  const head = new THREE.Group()
  head.position.set(0, 0.95, 0.15)
  body.add(head)
  head.add(createBox(1.28, 1.1, 1.15, fur, 0, 0, 0.1))
  // 鼻头是整个正面最重的色块，比眼睛大得多
  head.add(createBox(0.46, 0.42, 0.32, dark, 0, -0.16, 0.7))
  head.add(createBox(0.3, 0.1, 0.14, M.eyeWhite, 0, -0.02, 0.82))
  ;[0.4, -0.4].forEach((x) => {
    head.add(createBox(0.16, 0.18, 0.1, M.black, x, 0.2, 0.64))
  })
  // 毛茸茸的大圆耳：外圈灰毛 + 内圈白毛
  ;[0.78, -0.78].forEach((x) => {
    const ear = new THREE.Group()
    ear.position.set(x, 0.36, -0.06)
    ear.rotation.z = x > 0 ? -0.22 : 0.22
    head.add(ear)
    ear.add(createBox(0.62, 0.68, 0.24, fur))
    ear.add(createBox(0.34, 0.4, 0.12, belly, 0, 0, 0.14))
    ear.add(createBox(0.66, 0.24, 0.2, fur, 0, 0.28, 0.02))
  })

  const arms = []
  ;[0.82, -0.82].forEach((x) => {
    const arm = new THREE.Group()
    arm.position.set(x, 0.3, 0.5)
    arm.add(createBox(0.34, 1.0, 0.36, fur, 0, -0.45, 0))
    arm.add(createBox(0.3, 0.26, 0.44, dark, 0, -0.95, 0.1))
    g.add(arm)
    arms.push(arm)
  })
  ;[0.6, -0.6].forEach((x) => {
    const leg = new THREE.Group()
    leg.position.set(x, 0.55, -0.2)
    leg.add(createBox(0.42, 0.9, 0.46, fur, 0, -0.4, 0))
    leg.add(createBox(0.38, 0.22, 0.56, dark, 0, -0.82, 0.12))
    g.add(leg)
    arms.push(leg)
  })

  return {
    root,
    update(t) {
      head.rotation.y = Math.sin(t * 0.6) * 0.14
      arms.forEach((a, i) => { a.rotation.x = Math.sin(t * 1.2 + i) * 0.08 })
    },
    trigger() {}
  }
}

/** 大食蚁兽：管状长吻 + 巨大蓬松尾 + 前肢长爪。 */
function makeAnteater(o = {}) {
  const fur = mat(o.color || '#c4a06a')
  const belly = mat(o.belly || '#e2cca4')
  const dark = mat(o.dark || '#2e2218')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 1.6
  g.add(body)
  body.add(createBox(1.5, 1.35, 2.5, fur))
  body.add(createBox(1.2, 0.42, 2.15, belly, 0, -0.6, 0.08))
  // 标志性的黑色斜肩带：从肩一直斜插到前腿根
  const band = createBox(2.0, 0.42, 0.34, dark, 0, 0.1, 1.05)
  band.rotation.z = 0.32
  body.add(band)

  const head = new THREE.Group()
  head.position.set(0, 0.35, 1.3)
  head.rotation.x = 0.12
  body.add(head)
  head.add(createBox(0.8, 0.78, 0.85, fur, 0, 0, 0.1))
  // 管状长吻：分两节递收，一根方柱会像根棍子
  head.add(createBox(0.42, 0.4, 0.9, fur, 0, -0.2, 0.86))
  head.add(createBox(0.3, 0.28, 0.6, fur, 0, -0.26, 1.55))
  head.add(createBox(0.22, 0.18, 0.14, dark, 0, -0.28, 1.88))
  head.add(createBox(0.1, 0.06, 0.5, dark, 0, -0.36, 1.6))
  ;[0.32, -0.32].forEach((x) => {
    head.add(createBox(0.15, 0.16, 0.09, M.black, x, 0.2, 0.56))
  })

  const legs = []
  ;[[0.66, 0.85], [-0.66, 0.85], [0.6, -0.85], [-0.6, -0.85]].forEach(([x, z], i) => {
    const leg = new THREE.Group()
    leg.position.set(x, 0.9, z)
    leg.add(createBox(0.4, 1.0, 0.44, fur, 0, -0.45, 0))
    if (i < 2) {
      // 前爪：三根向下弯的长爪，挖蚁穴用的
      leg.add(createBox(0.44, 0.24, 0.5, dark, 0, -0.98, 0.1))
      ;[-0.13, 0, 0.13].forEach((cx) => {
        const claw = createBox(0.1, 0.5, 0.12, M.white, cx, -1.22, 0.22)
        claw.rotation.x = 0.5
        leg.add(claw)
      })
    } else {
      leg.add(createBox(0.42, 0.2, 0.5, dark, 0, -0.98, 0.08))
    }
    g.add(leg)
    legs.push(leg)
  })

  // 巨大蓬松尾：三层递收的方块，比身体还显眼
  const tail = new THREE.Group()
  tail.position.set(0, -0.12, -1.35)
  tail.rotation.x = -0.1
  body.add(tail)
  tail.add(createBox(1.05, 1.0, 0.85, fur, 0, 0, -0.4))
  tail.add(createBox(0.9, 0.9, 0.8, fur, 0, -0.1, -1.05))
  tail.add(createBox(0.66, 0.64, 0.6, belly, 0, -0.16, -1.62))

  return {
    root,
    update(t) {
      head.rotation.y = Math.sin(t * 0.5) * 0.1
      tail.rotation.z = Math.sin(t * 0.8) * 0.06
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 1.6 + i * 1.6) * 0.14 })
    },
    trigger() {}
  }
}

/** 野猪：前重后轻 + 背脊鬃毛 + 上翘獠牙 + 圆盘鼻。 */
function makeBoar(o = {}) {
  const fur = mat(o.color || '#5c4636')
  const belly = mat(o.belly || '#7a6248')
  const dark = mat(o.dark || '#2a1e14')
  const tuskMat = mat(o.tusk || '#efe6cf')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 1.5
  g.add(body)
  // 野猪肩高臀低，前胸要明显比后臀壮
  body.add(createBox(1.6, 1.25, 2.3, fur))
  body.add(createBox(1.72, 1.55, 1.0, fur, 0, 0.1, 0.72))
  body.add(createBox(1.5, 1.1, 0.9, fur, 0, -0.06, -0.85))
  body.add(createBox(1.3, 0.34, 2.1, belly, 0, -0.56, 0.02))
  // 背脊鬃毛：一排竖起来的硬毛，野猪最好认的轮廓
  for (let i = 0; i < 7; i += 1) {
    const spike = createBox(0.14, 0.5 + (i < 4 ? 0.16 : 0), 0.16, dark, 0, 0.72, 0.9 - i * 0.36)
    spike.rotation.x = -0.2
    body.add(spike)
  }

  const head = new THREE.Group()
  head.position.set(0, 0.4, 1.35)
  head.rotation.x = 0.1
  body.add(head)
  head.add(createBox(0.95, 0.9, 0.85, fur, 0, 0, 0.1))
  // 长吻 + 前端的圆盘鼻
  head.add(createBox(0.6, 0.52, 0.7, fur, 0, -0.16, 0.72))
  head.add(createBox(0.52, 0.42, 0.16, dark, 0, -0.2, 1.1))
  head.add(createBox(0.16, 0.1, 0.1, M.black, 0, -0.2, 1.2))
  // 上翘獠牙：从下唇两侧往上翻
  ;[0.2, -0.2].forEach((x) => {
    const tusk = createBox(0.12, 0.5, 0.12, tuskMat, x, -0.44, 0.94)
    tusk.rotation.x = -0.5
    tusk.rotation.z = x > 0 ? -0.24 : 0.24
    head.add(tusk)
  })
  ;[0.34, -0.34].forEach((x) => {
    head.add(createBox(0.16, 0.16, 0.1, M.black, x, 0.24, 0.52))
    head.add(createBox(0.06, 0.06, 0.06, M.eyeWhite, x - x * 0.2, 0.28, 0.56))
  })
  ;[0.4, -0.4].forEach((x) => {
    const ear = createBox(0.3, 0.4, 0.14, fur, x, 0.52, -0.1)
    ear.rotation.z = x > 0 ? -0.3 : 0.3
    head.add(ear)
  })

  const legs = []
  ;[[0.56, 0.78], [-0.56, 0.78], [0.56, -0.72], [-0.56, -0.72]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x, 0.95, z)
    leg.add(createBox(0.42, 0.95, 0.46, fur, 0, -0.42, 0))
    leg.add(createBox(0.46, 0.2, 0.52, dark, 0, -0.9, 0.06))
    g.add(leg)
    legs.push(leg)
  })

  const tail = createBox(0.14, 0.14, 0.7, dark, 0, 0.5, -1.35)
  tail.rotation.x = -0.7
  body.add(tail)

  return {
    root,
    update(t) {
      head.rotation.y = Math.sin(t * 0.7) * 0.1
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 2.2 + i * 1.6) * 0.2 })
    },
    trigger() {}
  }
}

/** 水豚：巨大的方头 + 小耳 + 无尾，一脸「没脾气」。 */
function makeCapybara(o = {}) {
  const fur = mat(o.color || '#a07848')
  const belly = mat(o.belly || '#cfae82')
  const dark = mat(o.dark || '#3a2a1a')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 1.45
  g.add(body)
  body.add(createBox(1.8, 1.5, 2.4, fur))
  body.add(createBox(1.5, 0.5, 2.1, belly, 0, -0.6, 0.05))

  const head = new THREE.Group()
  head.position.set(0, 0.5, 1.3)
  body.add(head)
  // 头几乎和身体一样宽，是水豚最反直觉的比例
  head.add(createBox(1.5, 1.35, 1.15, fur, 0, 0, 0.2))
  head.add(createBox(1.24, 1.0, 0.55, fur, 0, -0.14, 0.94))
  head.add(createBox(1.0, 0.42, 0.24, belly, 0, -0.34, 1.2))
  ;[0.3, -0.3].forEach((x) => {
    head.add(createBox(0.16, 0.12, 0.1, dark, x, 0.06, 1.22))
  })
  head.add(createBox(0.44, 0.08, 0.1, dark, 0, -0.5, 1.2))
  // 眼睛长在头顶靠后，鼻孔也在顶上——水豚泡在水里只露这两样
  ;[0.5, -0.5].forEach((x) => {
    head.add(createBox(0.16, 0.16, 0.1, M.black, x, 0.5, 0.62))
    head.add(createBox(0.06, 0.06, 0.06, M.eyeWhite, x - x * 0.2, 0.54, 0.66))
  })
  ;[0.26, -0.26].forEach((x) => {
    head.add(createBox(0.1, 0.08, 0.08, dark, x, 0.5, 1.24))
    const ear = createBox(0.24, 0.24, 0.14, dark, x * 2.6, 0.68, 0.1)
    ear.rotation.z = x > 0 ? -0.4 : 0.4
    head.add(ear)
  })

  const legs = []
  ;[[0.62, 0.82], [-0.62, 0.82], [0.62, -0.8], [-0.62, -0.8]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.0, z)
    leg.add(createBox(0.46, 1.0, 0.5, fur, 0, -0.45, 0))
    leg.add(createBox(0.5, 0.2, 0.56, dark, 0, -0.95, 0.06))
    g.add(leg)
    legs.push(leg)
  })

  return {
    root,
    update(t) {
      head.rotation.y = Math.sin(t * 0.4) * 0.1
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 1.8 + i * 1.6) * 0.12 })
    },
    trigger() {}
  }
}

/** 骆驼科：直立的长颈 + 小巧的头 + 香蕉形长耳 + 绒毛。 */
function makeCamelid(o = {}) {
  const wool = mat(o.color || '#d8c8a8')
  const belly = mat(o.belly || '#f0e6cc')
  const dark = mat(o.dark || '#4a3c2c')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 1.65
  g.add(body)
  body.add(createBox(1.3, 1.2, 1.9, wool))
  body.add(createBox(1.42, 1.1, 0.7, wool, 0, 0.06, 0.62))
  body.add(createBox(1.38, 1.02, 0.7, wool, 0, 0.02, -0.66))
  body.add(createBox(1.06, 0.36, 1.75, belly, 0, -0.5, 0.02))
  // 绒毛：体侧一层层错开的方块，才有「毛」的体积感
  for (let i = 0; i < 5; i += 1) {
    body.add(createBox(1.38, 0.26, 0.3, wool, 0, -0.08 + (i % 2) * 0.26, -0.8 + i * 0.4))
  }

  // 颈是整只的识别点：从肩部立起来，再让头往回低一点
  const neck = new THREE.Group()
  neck.position.set(0, 0.42, 0.78)
  neck.rotation.x = 0.32
  body.add(neck)
  neck.add(createBox(0.58, 0.95, 0.62, wool, 0, 0.45, 0))
  neck.add(createBox(0.5, 0.6, 0.54, wool, 0, 1.16, 0.02))

  const head = new THREE.Group()
  head.position.set(0, 1.42, 0.04)
  head.rotation.x = -0.28
  neck.add(head)
  head.add(createBox(0.56, 0.56, 0.7, wool, 0, 0, 0.18))
  head.add(createBox(0.42, 0.4, 0.36, belly, 0, -0.12, 0.6))
  head.add(createBox(0.18, 0.1, 0.09, dark, 0, -0.04, 0.8))
  head.add(createBox(0.3, 0.06, 0.09, dark, 0, -0.26, 0.66))
  // 香蕉形长耳：两片向内微微弯
  ;[0.22, -0.22].forEach((x) => {
    const ear = new THREE.Group()
    ear.position.set(x, 0.34, -0.06)
    ear.rotation.z = x > 0 ? -0.16 : 0.16
    head.add(ear)
    ear.add(createBox(0.14, 0.5, 0.13, wool, 0, 0.2, 0))
    ear.add(createBox(0.11, 0.24, 0.1, wool, x > 0 ? -0.04 : 0.04, 0.48, 0))
  })
  ;[0.19, -0.19].forEach((x) => {
    head.add(createBox(0.13, 0.13, 0.09, M.black, x, 0.12, 0.54))
    head.add(createBox(0.05, 0.05, 0.05, M.eyeWhite, x - x * 0.2, 0.16, 0.58))
  })

  const legs = []
  ;[[0.5, 0.66], [-0.5, 0.66], [0.5, -0.66], [-0.5, -0.66]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.05, z)
    leg.add(createBox(0.3, 1.05, 0.34, wool, 0, -0.5, 0))
    leg.add(createBox(0.24, 0.75, 0.28, wool, 0, -1.35, 0.02))
    leg.add(createBox(0.3, 0.16, 0.4, dark, 0, -1.76, 0.07))
    g.add(leg)
    legs.push(leg)
  })

  const tail = createBox(0.2, 0.46, 0.2, wool, 0, 0.5, -0.95)
  tail.rotation.x = -0.35
  body.add(tail)

  return {
    root,
    update(t) {
      neck.rotation.x = 0.32 + Math.sin(t * 0.9) * 0.04
      head.rotation.y = Math.sin(t * 0.7) * 0.14
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 1.8 + i * 1.6) * 0.16 })
    },
    trigger() {}
  }
}

/** 猛犸象：圆顶头 + 肩峰 + 长毛裙边 + 弯曲长牙。 */
function makeMammoth(o = {}) {
  const fur = mat(o.color || '#6a5344')
  const furDark = mat(o.dark || '#4a382c')
  const tuskMat = mat(o.tusk || '#efe6cf')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 2.5
  g.add(body)
  body.add(createBox(3.2, 2.9, 4.2, fur))
  body.add(createBox(2.4, 1.1, 2.0, fur, 0, 1.5, 0.65))
  // 长毛裙边：一圈垂下的毛片
  for (let i = 0; i < 9; i += 1) {
    const z = -1.9 + i * 0.47
    body.add(createBox(3.3, 1.1, 0.22, furDark, 0, -0.9, z))
  }
  for (let i = 0; i < 5; i += 1) {
    body.add(createBox(0.22, 1.0, 4.0, furDark, -1.62 + i * 0.81, -0.85, 0))
  }

  const head = new THREE.Group()
  head.position.set(0, 0.9, 2.35)
  body.add(head)
  head.add(createBox(2.3, 2.3, 2.1, fur, 0, 0.2, 0.2))
  head.add(createBox(1.9, 1.0, 1.6, fur, 0, -1.0, 0.55))
  head.add(createBox(2.0, 0.5, 1.4, furDark, 0, 1.35, 0.15))
  ;[1.15, -1.15].forEach((x) => {
    const ear = createBox(0.75, 0.95, 0.25, furDark, x, 0.45, 0.0)
    ear.rotation.z = x > 0 ? -0.2 : 0.2
    head.add(ear)
  })
  ;[0.62, -0.62].forEach((x) => {
    head.add(createBox(0.2, 0.18, 0.1, M.black, x, 0.3, 1.25))
    head.add(createBox(0.07, 0.07, 0.06, M.eyeWhite, x, 0.36, 1.3))
  })

  const trunk = new THREE.Group()
  trunk.position.set(0, -0.65, 1.45)
  head.add(trunk)
  const trunkSegs = []
  let parent = trunk
  for (let i = 0; i < 7; i += 1) {
    const seg = new THREE.Group()
    seg.position.set(0, i === 0 ? 0 : -0.52, 0)
    const s = 0.78 - i * 0.07
    seg.add(createBox(s, 0.62, s, fur, 0, -0.28, 0))
    parent.add(seg)
    trunkSegs.push(seg)
    parent = seg
  }

  // 长牙：三段向前上方弯
  ;[0.62, -0.62].forEach((x) => {
    const tusk = new THREE.Group()
    tusk.position.set(x, -1.0, 1.15)
    tusk.rotation.x = -0.55
    head.add(tusk)
    let p = tusk
    for (let i = 0; i < 4; i += 1) {
      const seg = new THREE.Group()
      seg.position.set(0, 0.55, 0)
      seg.rotation.x = -0.18
      seg.add(createBox(0.24 - i * 0.03, 0.62, 0.24 - i * 0.03, tuskMat, 0, 0.28, 0))
      p.add(seg)
      p = seg
    }
  })

  const legs = []
  ;[[1.15, 1.35], [-1.15, 1.35], [1.15, -1.35], [-1.15, -1.35]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.3, z)
    leg.add(createBox(1.0, 1.5, 1.05, fur, 0, -0.7, 0))
    leg.add(createBox(1.05, 0.32, 1.15, furDark, 0, -1.42, 0.05))
    g.add(leg)
    legs.push(leg)
  })

  const tail = createBox(0.2, 0.7, 0.2, furDark, 0, 0.2, -2.15)
  body.add(tail)

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      trunkSegs.forEach((seg, i) => {
        seg.rotation.x = Math.sin(t * 1.8 - i * 0.4) * 0.12 + 0.06
        seg.rotation.z = Math.cos(t * 1.4 - i * 0.3) * 0.06
      })
      head.rotation.y = Math.sin(t * 0.5) * 0.08
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 1.5 + i * 1.6) * 0.08 })
      if (acting) {
        timer += 1 / 60
        trunkSegs.forEach((seg) => { seg.rotation.x = lerp(seg.rotation.x, -0.5, 0.15) })
        if (timer > 1.4) acting = false
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/**
 * 熊科（四足站姿，和大熊猫的坐姿啃竹区分开）：
 *   polar      北极熊：修长颈 + 窄尖头 + 雪白厚毛
 *   hump       棕熊/灰熊：厚实肩峰 + 浅棕嘴部
 *   muzzle     美洲黑熊：亮棕口鼻 + 胸前浅色 V 斑
 *   spectacles 眼镜熊：眼周奶油色环纹 + 胸斑
 */
function makeBear(o = {}) {
  const fur = mat(o.color || '#6b4a30')
  const muzzleMat = mat(o.muzzle || o.belly || '#b89872')
  const dark = mat(o.dark || '#241812')
  const clawMat = mat(o.claw || '#d8cfbe')
  const polar = !!o.polar
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.y = 2.0
  g.add(body)
  body.add(createBox(2.15, 1.78, 3.25, fur))
  body.add(createBox(2.25, 1.88, 1.35, fur, 0, 0.06, 0.95))
  body.add(createBox(2.18, 1.82, 1.25, fur, 0, 0.04, -1.05))
  if (o.hump) {
    // 灰熊/棕熊肌肉肩峰
    body.add(createBox(1.85, 0.56, 1.25, fur, 0, 1.08, 0.72))
  }
  if (o.chestMark) {
    // 黑熊/眼镜熊胸前淡色半月/V 斑
    body.add(createBox(1.05, 0.65, 0.14, mat(o.chestMark), 0, 0.15, 1.64))
  }

  const head = new THREE.Group()
  head.position.set(0, polar ? 0.85 : 0.72, polar ? 1.98 : 1.72)
  body.add(head)
  if (polar) {
    // 北极熊标志性修长颈部
    const neck = createBox(1.22, 1.1, 1.2, fur, 0, -0.25, -0.58)
    neck.rotation.x = 0.25
    head.add(neck)
  }
  const headW = polar ? 1.18 : 1.48
  const headH = polar ? 1.12 : 1.32
  head.add(createBox(headW, headH, polar ? 1.35 : 1.25, fur, 0, 0.12, 0.12))
  // 熊吻部
  head.add(createBox(polar ? 0.74 : 0.86, 0.68, polar ? 0.95 : 0.76, polar ? fur : muzzleMat, 0, -0.14, polar ? 0.92 : 0.82))
  head.add(createBox(0.36, 0.24, 0.2, dark, 0, 0.02, polar ? 1.4 : 1.22))
  head.add(createBox(0.5, 0.08, 0.12, dark, 0, -0.34, polar ? 1.32 : 1.14))

  if (o.spectacles) {
    // 眼镜熊标志性眼周奶油色环圈
    const specMat = mat(o.spectacles)
    ;[0.44, -0.44].forEach((x) => {
      head.add(createBox(0.48, 0.44, 0.08, specMat, x, 0.28, 0.72))
    })
    head.add(createBox(0.65, 0.16, 0.08, specMat, 0, 0.26, 0.72))
  }
  addEyes(head, { x: polar ? 0.36 : 0.44, y: 0.28, z: 0.72, s: 0.85, socket: !o.spectacles })

  ;[polar ? 0.48 : 0.64, polar ? -0.48 : -0.64].forEach((x) => {
    const earSize = polar ? 0.3 : 0.42
    head.add(createBox(earSize, earSize, 0.18, fur, x, 0.78, -0.05))
    head.add(createBox(earSize * 0.55, earSize * 0.55, 0.08, muzzleMat, x, 0.78, 0.05))
  })

  // 粗壮跖行四肢 + 熊爪
  const legs = []
  ;[[0.8, 1.05], [-0.8, 1.05], [0.8, -1.05], [-0.8, -1.05]].forEach(([x, z]) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.55, z)
    leg.add(createBox(0.76, 1.35, 0.84, fur, 0, -0.65, 0))
    leg.add(createBox(0.8, 0.26, 0.96, fur, 0, -1.4, 0.08))
    ;[-0.22, 0, 0.22].forEach((cx) => {
      leg.add(createBox(0.11, 0.14, 0.24, clawMat, cx, -1.46, 0.62))
    })
    g.add(leg)
    legs.push(leg)
  })

  // 熊特有的短小圆尾
  body.add(createBox(0.36, 0.36, 0.36, fur, 0, 0.35, -1.72))

  let acting = false
  let timer = 0
  const phase = [0, Math.PI, Math.PI, 0]
  return {
    root,
    update(t) {
      if (!acting) {
        const k = t * 2.8
        legs.forEach((leg, i) => { leg.rotation.x = Math.sin(k + phase[i]) * 0.24 })
        head.rotation.y = Math.sin(t * 0.7) * 0.14
        body.position.y = 2.0 + Math.sin(k * 2) * 0.03
        g.rotation.x = 0
      } else {
        // 站立挥掌互动
        timer += 1 / 60
        g.rotation.x = -0.35 * Math.sin(Math.min(1, timer / 0.9) * Math.PI)
        head.rotation.x = 0.2
        if (timer > 0.9) { acting = false; g.rotation.x = 0; head.rotation.x = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/**
 * 猴 / 狒狒：半直立灵长类骨架，摆脱四足蹄兽的相似感。
 *   snubNosed  金丝猴：标志性天蓝脸 + 仰鼻 + 金毛披风 + 白腹
 *   squirrel   松鼠猴：白眼罩黑嘴黑顶冠 + 橄榄背 + 金黄四肢 + 黑尖长尾
 *   baboon     草原狒狒：犬状长黑脸吻 + 灰鬃披肩 + 粉红臀斑 + 折角上翘尾
 */
function makeMonkey(o = {}) {
  const fur = mat(o.color || '#dfa63a')
  const belly = mat(o.belly || '#f4e6c8')
  const dark = mat(o.dark || '#3a2a18')
  const faceMat = mat(o.face || '#e8c8a0')
  const skin = mat(o.skin || '#d8a888')
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  const body = new THREE.Group()
  body.position.set(0, 1.85, 0)
  body.rotation.x = o.baboon ? 0.38 : 0.24
  g.add(body)

  body.add(createBox(1.36, 1.55, 1.75, fur))
  body.add(createBox(1.1, 1.2, 0.45, belly, 0, -0.05, 0.78))
  if (o.cape) {
    // 披风长毛（金丝猴/雄狒狒肩背鬃毛）
    body.add(createBox(1.56, 0.9, 1.35, mat(o.cape), 0, 0.42, 0.05))
  }
  if (o.rump) {
    // 草原狒狒标志性的粉红臀垫
    body.add(createBox(1.06, 0.72, 0.2, mat(o.rump), 0, -0.22, -0.9))
  }

  const head = new THREE.Group()
  head.position.set(0, 1.1, 0.56)
  head.rotation.x = -(o.baboon ? 0.34 : 0.2)
  body.add(head)
  head.add(createBox(1.05, 0.98, 1.0, fur, 0, 0, 0))
  if (o.cap) {
    head.add(createBox(1.08, 0.28, 0.96, mat(o.cap), 0, 0.44, 0.04))
  }
  // 面盘
  head.add(createBox(0.84, 0.72, 0.22, faceMat, 0, -0.05, 0.52))
  if (o.cheekRuff) {
    ;[0.62, -0.62].forEach((x) => {
      head.add(createBox(0.28, 0.74, 0.46, mat(o.cheekRuff), x, -0.04, 0.22))
    })
  }
  if (o.baboon) {
    // 狒狒长犬状口鼻
    head.add(createBox(0.58, 0.46, 0.85, faceMat, 0, -0.18, 0.86))
    head.add(createBox(0.26, 0.16, 0.12, M.black, 0, -0.06, 1.3))
  } else if (o.snubNosed) {
    // 金丝猴天蓝脸 + 小翘鼻
    head.add(createBox(0.24, 0.18, 0.14, mat('#304060'), 0, -0.1, 0.64))
    head.add(createBox(0.32, 0.14, 0.12, mat('#f4b0b0'), 0, -0.28, 0.62))
  } else {
    // 松鼠猴黑嘴斑
    head.add(createBox(0.46, 0.32, 0.24, dark, 0, -0.22, 0.64))
  }
  addEyes(head, { x: 0.24, y: 0.12, z: 0.54, s: 0.75, socket: !o.squirrel })

  ;[0.6, -0.6].forEach((x) => {
    head.add(createBox(0.22, 0.28, 0.12, skin, x, 0.08, -0.04))
  })

  // 灵活细长四肢 + 手掌（无蹄子！）
  const limbMat = o.limbColor ? mat(o.limbColor) : fur
  const arms = []
  ;[0.7, -0.7].forEach((x) => {
    const arm = new THREE.Group()
    arm.position.set(x, 2.25, 0.52)
    arm.add(createBox(0.32, 1.15, 0.32, limbMat, 0, -0.52, 0))
    arm.add(createBox(0.28, 1.05, 0.28, limbMat, 0, -1.5, 0.08))
    arm.add(createBox(0.34, 0.2, 0.46, skin, 0, -2.1, 0.18))
    g.add(arm)
    arms.push(arm)
  })
  const legs = []
  ;[0.5, -0.5].forEach((x) => {
    const leg = new THREE.Group()
    leg.position.set(x, 1.35, -0.48)
    leg.add(createBox(0.36, 0.85, 0.38, limbMat, 0, -0.4, 0))
    leg.add(createBox(0.3, 0.72, 0.3, limbMat, 0, -1.05, -0.04))
    leg.add(createBox(0.36, 0.18, 0.56, skin, 0, -1.42, 0.1))
    g.add(leg)
    legs.push(leg)
  })

  // 尾巴：狒狒折角上翘尾 vs 长尾猴修长卷尾
  const tail = new THREE.Group()
  tail.position.set(0, -0.45, -0.82)
  body.add(tail)
  if (o.baboon) {
    tail.add(createBox(0.18, 0.85, 0.18, fur, 0, 0.42, -0.1))
    tail.add(createBox(0.16, 0.18, 0.95, fur, 0, 0.82, -0.58))
    tail.add(createBox(0.14, 0.65, 0.14, dark, 0, 0.52, -1.06))
  } else {
    for (let i = 0; i < 5; i += 1) {
      const seg = createBox(0.16, 0.16, 0.62, i === 4 && o.tailTip ? mat(o.tailTip) : fur, 0, i * 0.28, -0.3 - i * 0.34)
      seg.rotation.x = -0.35 + i * 0.24
      tail.add(seg)
    }
  }

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      const k = t * 3.0
      arms.forEach((a, i) => { a.rotation.x = Math.sin(k + i * Math.PI) * 0.25 })
      legs.forEach((l, i) => { l.rotation.x = Math.sin(k + (i + 1) * Math.PI) * 0.22 })
      head.rotation.y = Math.sin(t * 1.1) * 0.18
      tail.rotation.y = Math.sin(t * 2.0) * 0.2
      if (acting) {
        timer += 1 / 60
        g.position.y = Math.abs(Math.sin(timer * 9)) * 0.85
        if (timer > 0.9) { acting = false; g.position.y = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/* ------------------------------------------------------------------ *
 * 物种 → 积木造型映射
 * ------------------------------------------------------------------ */
const EXACT = {
  // 旧 id：知识大陆 / 迁徙等模块仍在使用
  lion: () => makeLion(),
  elephant: () => makeElephant(),
  giraffe: () => makeGiraffe(),
  tiger: () => makeTiger(),
  bear: () => makeBear({ color: '#6b4a30', muzzle: '#b89872' }),
  'brown-bear': () => makeBear({ color: '#7a5230', muzzle: '#b89872', hump: true }),
  'polar-bear': () => makeBear({ polar: true, color: '#f4f7fb' }),
  jaguar: () => makeCat({ color: '#e0b04a', belly: '#f4e6c8', rosettes: true }),
  'snow-leopard': () => makeCat({ color: '#d5d8de', belly: '#f0f2f5', rosettes: true }),

  // 动物世界新物种：沿用同一套积木骨架，用配置换出物种特征
  panda: () => makePanda({ body: mat('#f4f4f4'), patch: mat('#242424') }),
  'amur-tiger': () => makeTiger({ body: mat('#e0a040'), stripe: mat('#2b1a10') }),
  'bengal-tiger': () => makeTiger({ body: mat('#d07a30'), stripe: mat('#2b1a10') }),
  'clouded-leopard': () => makeCat({ color: '#a89060', belly: '#e0d0b0', rosettes: true }),
  'african-lion': () => makeLion({ body: mat('#c48a3a'), mane: mat('#6a3f18') }),
  'asian-elephant': () => makeElephant({ body: mat('#998a7a'), asian: true }),
  'african-elephant': () => makeElephant({ body: mat('#8d8a84') }),
  'european-brown-bear': () => makeBear({ color: '#6a4a28', muzzle: '#a88a68', hump: true }),
  'grizzly-bear': () => makeBear({ color: '#8a5a28', muzzle: '#b59068', hump: true }),
  'red-kangaroo': () => makeHopper({ color: '#c47a40', belly: '#f0c8a0' }),
  // 灵长类改用半直立专用骨架：金丝猴 / 松鼠猴 / 草原狒狒
  'golden-snub-nosed': () => makeMonkey({
    snubNosed: true, color: '#d4a855', belly: '#f4e6c8', face: '#4a6a9a',
    skin: '#8a5a4a', cape: '#d4a855', cheekRuff: '#f0d8a0'
  }),
  'squirrel-monkey': () => makeMonkey({
    squirrel: true, color: '#d8b84a', belly: '#f4e8c0', limbColor: '#e0b43a',
    face: '#f4e8c0', dark: '#2a2018', tailTip: '#2a2018'
  }),
  'savanna-baboon': () => makeMonkey({
    baboon: true, color: '#a89070', belly: '#c8b498', face: '#b89a78',
    cape: '#7a6a50', rump: '#e09494'
  }),
  // 本轮新增物种里体型特殊的：黑熊/眼镜熊改用熊科骨架，海獭复用海豹骨架
  'american-black-bear': () => makeBear({ color: '#2a2420', muzzle: '#4a4038', chestMark: '#d8c8a8' }),
  'spectacled-bear': () => makeBear({ color: '#3a2a22', spectacles: '#e8e0d0', chestMark: '#e8e0d0' }),
  'sea-otter': () => makeSeal({ color: '#5a4a3a', belly: '#8a7a68' }),

  // 专用体型：河马 / 犀牛 / 猿类 / 海豹 / 猫科 / 马科 / 兔形
  hippopotamus: () => makeHippo({ color: '#94816c', belly: '#b5a48d', dark: '#4a3a2e' }),
  'rhino-black': () => makeRhino({ color: '#7d766c', dark: '#4a433c', hornColor: '#e8dfc6' }),
  'mountain-gorilla': () => makeApe({ color: '#46423f', face: '#6e5c50', belly: '#33302e', saddle: '#76706a' }),
  'common-chimp': () => makeApe({ color: '#4a3f36', face: '#d2b090', belly: '#5a4a3e' }),
  walrus: () => makeSeal({ color: '#b08968', belly: '#d8b898', dark: '#4a3a2c', tusks: true, bulk: true }),
  'weddell-seal': () => makeSeal({ color: '#6a625c', belly: '#b8b0a4' }),
  'leopard-seal': () => makeSeal({ color: '#6a7a8a', belly: '#c8d0d8', spots: true }),
  'harp-seal': () => makeSeal({ color: '#f0f0f0', belly: '#ffffff', harp: true, dark: '#2a2a2a' }),
  'mediterranean-monk': () => makeSeal({ color: '#5a6a7a', belly: '#8a98a4' }),
  cheetah: () => makeCat({ color: '#e0b15a', belly: '#f4e6c8', spots: true, tear: true, slender: true }),
  'mountain-lion': () => makeCat({ color: '#c4a87a', belly: '#e8d8b0' }),
  zebra: () => makeHorse({ color: '#f2f2f2', belly: '#ffffff', dark: '#24180f', stripe: true, mane: true }),
  'plains-zebra': () => makeHorse({ color: '#f2f2f2', belly: '#ffffff', dark: '#24180f', stripe: true, mane: true }),
  'mountain-hare': () => makeHare({ color: '#f7f7f7', belly: '#ffffff' }),
  // 澳洲/南美的「长相特异户」：通用四足怎么调都认不出来，单独建模
  platypus: () => makeMonotreme({ bill: true, color: '#8a6440', belly: '#b09a76', bill: '#6e6672' }),
  echidna: () => makeMonotreme({ spines: true, color: '#6a5238', belly: '#9a8060', dark: '#2e2216' }),
  koala: () => makeKoala({ color: '#8d8d89', belly: '#c9c9c3' }),
  'giant-anteater': () => makeAnteater({ color: '#c4a06a', belly: '#e2cca4' }),
  boar: () => makeBoar({ color: '#5c4636', belly: '#7a6248' }),
  'wild-boar': () => makeBoar({ color: '#54402f', belly: '#715c44' }),
  capybara: () => makeCapybara({ color: '#a07848', belly: '#cfae82' }),
  llama: () => makeCamelid({ color: '#d8c8a8', belly: '#f2e8d0' }),

  // 史前世界：专用骨架，不再拿长颈鹿/四足/鸟凑数
  trex: () => makeTheropod({ color: '#8a5a3a', belly: '#c8a878', dark: '#3a2818' }),
  sinosauropteryx: () => makeTheropod({
    color: '#b08a5a', belly: '#d8c49a', feather: '#c89a5a', feathered: true, crest: true
  }),
  mammoth: () => makeMammoth({ color: '#6a5344', dark: '#463226', tusk: '#efe6cf' }),
  saber: () => makeCat({ color: '#c4a06a', belly: '#e0c8a0', robust: true, saber: true }),
  archaeopteryx: () => makeBird({
    wideWings: true, longTail: true, color: '#8a7a5a', belly: '#b8a888', beak: '#d8c090'
  }),

  // 昆虫视界：三节身体 + 六/八足，而不是四足兽或鸟
  ant: () => makeInsect({ ant: true, color: '#3a2418', dark: '#1a1008' }),
  bee: () => makeInsect({ bee: true, color: '#e6b422', stripe: '#2a2010', dark: '#1a1008' }),
  spider: () => makeInsect({ spider: true, color: '#4a4038', dark: '#2a231e' }),

  // 园区昆虫：飞行类（蝴蝶 / 蜻蜓）与爬行类（甲虫 / 瓢虫 / 毛毛虫 / 蚱蜢）
  // 蝴蝶同 id 不同种：按传入配色区分欧洲紫蝶与南美闪蝶（金属蓝 + 结构色亮斑）
  butterfly: (color) => (color && color.toLowerCase() === '#2a6fd6')
    ? makeButterfly({ id: 'morpho', pattern: 'morpho', color: '#1f4f9e', wing: '#2a6fd6', wing2: '#7fe8ff', vein: '#123a72', dark: '#101d38' })
    : makeButterfly({ id: 'butterfly', color: '#6a4b8a', wing: '#b07ad4', wing2: '#f0d078', dark: '#2a1a30' }),
  monarch: () => makeButterfly({ id: 'monarch', pattern: 'monarch', color: '#2a1a10', wing: '#ff7a1a', wing2: '#ffd166', vein: '#241208', dark: '#141008' }),
  dragonfly: () => makeDragonfly({ color: '#2a9db5', eye: '#4de0ff' }),
  beetle: () => makeBeetle({ color: '#7a4a2a', shell: '#3a2a18' }),
  stag: () => makeBeetle({ stag: true, color: '#5a3218', shell: '#2a1a0e', dark: '#140c06' }),
  ladybug: () => makeBeetle({ lady: true, color: '#c82a20', shell: '#d83228', spot: '#180c08' }),
  caterpillar: () => makeCaterpillar({ color: '#6fae3a', dark: '#3f6a1e' }),
  grasshopper: () => makeGrasshopper({ color: '#7fb03a', wing: '#a8d05a' })
}

const BIRD_OPTS = {
  // 本轮新增
  'scarlet-macaw': { color: '#d02a20', belly: '#f0c030', beak: '#2a2a2a' },
  'king-penguin': { upright: true, color: '#2a2a30', belly: '#f8f0d8', beak: '#f0a020', legColor: '#e8942a' },
  'atlantic-puffin': { color: '#2a2a2a', belly: '#ffffff', beak: '#f06020' },
  // 旧 id
  emperor: { upright: true, color: '#202a38', belly: '#f2f6fa', beak: '#f2a01e', legColor: '#e8942a' },
  penguin: { upright: true, color: '#202a38', belly: '#f2f6fa', beak: '#f2a01e', legColor: '#e8942a' },
  macaw: { color: '#3a78e0', belly: '#f2c53d', beak: '#2a2a2a' },
  toucan: { bigBeak: true, color: '#1c1c1c', belly: '#f5e9c8', beak: '#f2a01e' },
  'eagle-owl': { bigEyes: true, color: '#6a5344', belly: '#d9c6a8', beak: '#d8a13a' },
  flamingo: { longLegs: true, color: '#f08aa0', belly: '#f8c2cf', beak: '#2a2a2a', legColor: '#e08a9a' },
  egret: { longLegs: true, color: '#f7f7f7', belly: '#ffffff', beak: '#e8b64a', legColor: '#8a8a6a' },
  'golden-eagle': { wideWings: true, color: '#8a6230', belly: '#c8a06a', beak: '#e8b64a' },

  // 动物世界新物种
  'red-crowned-crane': { longLegs: true, longNeck: true, color: '#f7f7f7', belly: '#ffffff', beak: '#8a9a5a', legColor: '#4a4a4a', neckColor: '#2a2a2a', crown: '#d02818' },
  ostrich: { longLegs: true, longNeck: true, color: '#1a1a1a', belly: '#f0e8d8', beak: '#c8a060', legColor: '#c8a898', neckColor: '#c8a898' },
  'eurasian-eagle-owl': { bigEyes: true, color: '#6a5344', belly: '#d9c6a8', beak: '#d8a13a' },
  'bald-eagle': { wideWings: true, color: '#1a1a1a', belly: '#ffffff', beak: '#e8b64a' },
  'toco-toucan': { bigBeak: true, color: '#e8a020', belly: '#f5e9c8', beak: '#d05020' },
  'greater-rhea': { longLegs: true, longNeck: true, color: '#b8b0a0', belly: '#ded8c8', beak: '#8a8258', neckColor: '#c8c2b2', legColor: '#a89a80' },
  'andean-condor': { wideWings: true, color: '#2a2a2a', belly: '#5a5a5a', beak: '#d8c8a0' },
  emu: { longLegs: true, longNeck: true, color: '#6a5238', belly: '#9a8060', beak: '#4a3a28', neckColor: '#5a6a78', legColor: '#8a8070' },
  kookaburra: { bigBeak: true, color: '#9a8a60', belly: '#e8dcc0', beak: '#6a5a3a' },
  'emperor-penguin': { upright: true, color: '#1d1d1d', belly: '#f2f6fa', beak: '#f2a01e', legColor: '#e8942a' },
  'adelie-penguin': { upright: true, color: '#1a1a1a', belly: '#ffffff', beak: '#e8a040', legColor: '#d08040' },
  'wandering-albatross': { wideWings: true, color: '#f7f7f7', belly: '#ffffff', beak: '#e8a040' }
}

const QUAD_OPTS = {
  /* ---- 动物世界：走通用四足骨架的物种，逐个给「一眼认出来」的特征 ---- */
  // 亚洲
  'golden-snub-nosed': {
    color: '#dfa63a', belly: '#f2dcb0', dark: '#8a5a20',
    tail: 'long', ears: 'tiny', cheekRuff: '#f6e8c8', dorsalMane: '#c88a28'
  },
  bharal: { color: '#9a9a94', belly: '#d8d6cc', horns: 'curved', hornColor: '#4a443c', low: true, ears: 'pointed' },
  takin: { color: '#d8a84a', belly: '#f0dca8', horns: 'curved', hornColor: '#3a3028', shaggy: true, low: true },
  'tibetan-antelope': {
    color: '#c8a878', belly: '#f2e8d8', horns: 'lyre', hornColor: '#2a2018',
    slender: true, faceBars: true, ears: 'pointed'
  },

  // 非洲
  'red-panda': {
    color: '#c0561e', belly: '#2a1a12', dark: '#241610',
    tail: 'ringed', bigEars: true, socks: true, cheekRuff: '#f4ece0', low: true
  },
  'spotted-hyena': {
    color: '#c8b088', belly: '#e0d0b0', dark: '#2a2418',
    spots: true, bigEars: true, dorsalMane: '#5a4a30'
  },
  'savanna-baboon': {
    color: '#a89070', belly: '#c8b498', snout: 1.15,
    cheekRuff: true, tail: 'long', rumpPatch: true
  },
  'african-wild-dog': { color: '#c46a2a', belly: '#f0d8b0', dark: '#2a1a10', spots: true, bigEars: true, snout: 1.05 },
  warthog: {
    color: '#7a6a58', belly: '#9a8a74', tusks: true,
    dorsalMane: '#2a2018', snout: 1, low: true, tail: 'tufted'
  },

  // 欧洲
  'european-wolf': {
    color: '#8a8e92', belly: '#d9dde0', dark: '#4a4e52',
    snout: 1.1, ears: 'pointed', bushyTail: true, socks: true, dorsalMane: '#5a5e62'
  },
  'red-fox': {
    color: '#d06a2a', belly: '#f8f0e4', dark: '#2a1a10',
    snout: 1.05, ears: 'pointed', bushyTail: true, socks: true
  },
  'red-deer': { color: '#8a5a32', belly: '#e8d4b4', antlers: true, hornColor: '#c8b088', rumpPatch: true },
  'eurasian-beaver': { color: '#7a5a3a', belly: '#a08760', tail: 'flat', ears: 'tiny', low: true, robust: true },
  'eurasian-lynx': {
    color: '#b09070', belly: '#e0d0b8', dark: '#5a4630',
    spots: true, earTufts: true, ears: 'pointed', cheekRuff: true, tail: 'tufted'
  },
  'alpine-ibex': { color: '#a89878', belly: '#e8dcc0', horns: 'curved', hornColor: '#5a4a34', beard: true },

  // 北美
  'american-bison': {
    color: '#3a2a1a', belly: '#5a4030', hump: true, shaggy: true,
    horns: true, hornColor: '#8a7a5a', low: true, robust: true, dorsalMane: '#241810'
  },
  'gray-wolf-na': {
    color: '#8a8e92', belly: '#d0d4d6', dark: '#4a4e52',
    snout: 1.1, ears: 'pointed', bushyTail: true, socks: true
  },
  moose: { color: '#6a5230', belly: '#8a7350', antlers: true, hornColor: '#c8b088', snout: 1.12, beard: true },
  raccoon: { color: '#8a8a8a', belly: '#d0d0d0', dark: '#2a2a2a', mask: true, tail: 'ringed', ears: 'round', snout: 0.95 },
  pronghorn: { color: '#c8a068', belly: '#f2e8d4', horns: 'lyre', hornColor: '#2a2018', rumpPatch: true, throatPatch: true },
  'arctic-fox-na': { color: '#f7f7f7', belly: '#ffffff', dark: '#c8ccd0', ears: 'round', bushyTail: true, snout: 0.85 },
  coyote: {
    color: '#a89a7a', belly: '#e0d4b8', dark: '#5a4e38',
    snout: 1.05, ears: 'pointed', bushyTail: true, socks: true
  },

  // 南美
  'squirrel-monkey': {
    color: '#d8b84a', belly: '#f4e8c0', dark: '#8a6a20',
    tail: 'long', ears: 'tiny', cheekRuff: '#f6eed8', low: true
  },

  // 大洋洲
  'tasmanian-devil': {
    color: '#1e1e1e', belly: '#f0f0f0', dark: '#0e0e0e',
    low: true, robust: true, throatPatch: true, rumpPatch: true
  },
  wombat: { color: '#8a7a62', belly: '#c8b89a', low: true, robust: true, ears: 'tiny', tail: 'tufted' },
  dingo: { color: '#c8a878', belly: '#f0e0c0', dark: '#8a6a40', snout: 1.05, ears: 'pointed', bushyTail: true },

  // 北极
  'arctic-wolf': { color: '#f2f4f7', belly: '#ffffff', dark: '#c8ccd0', snout: 1.05, ears: 'pointed', bushyTail: true },
  reindeer: { color: '#8a7358', belly: '#e2d2b8', antlers: true, hornColor: '#b8a888', throatPatch: true },

  /* ---- 旧 id（知识大陆 / 迁徙等模块仍在用） ---- */
  zebra: { stripe: true, color: '#f2f2f2', belly: '#ffffff', dark: '#24180f', tail: 'tufted' },
  cheetah: { spots: true, color: '#e0b15a', belly: '#f4e6c8', tear: true, slender: true },
  hyena: { spots: true, color: '#a89068', belly: '#d8c8a8', bigEars: true, dorsalMane: '#5a4a30' },
  wolf: { color: '#8a8e92', belly: '#d9dde0', dark: '#4a4e52', snout: 1.1, ears: 'pointed', bushyTail: true, socks: true },
  fox: { color: '#d97332', belly: '#f4e8d6', dark: '#2a1a10', snout: 1.05, ears: 'pointed', bushyTail: true, socks: true },
  'arctic-fox': { color: '#f7f7f7', belly: '#ffffff', ears: 'round', bushyTail: true, snout: 0.85 },
  fennec: { color: '#e6c98a', belly: '#fbf1d8', bigEars: true, bushyTail: true, snout: 0.9 },
  ibex: { horns: 'curved', hornColor: '#5a4a34', color: '#a89878', belly: '#e8dcc0', beard: true },
  yak: { shaggy: true, horns: true, color: '#2a2a2a', belly: '#3a3a3a', dorsalMane: '#1a1a1a' },
  'wild-camel': { hump: true, color: '#c4a06a', belly: '#e8d4b0', snout: 1.05 },
  walrus: { tusks: true, color: '#b08968', belly: '#d8b898' },
  boar: { color: '#5c4636', belly: '#7a6248', tusks: true, dorsalMane: '#2a2018', snout: 1 },
  meerkat: { color: '#c4a06a', belly: '#ead6b0', dark: '#3a2a18', mask: true, low: true, ears: 'tiny' },
  capybara: { color: '#a07848', belly: '#cfae82', ears: 'tiny', snout: 1.05, low: true },
  otter: { color: '#6a5344', belly: '#a08a72', tail: 'flat', ears: 'tiny', low: true, snout: 0.9 },
  sloth: { color: '#8a7a55', belly: '#bcae88', mask: true, ears: 'tiny', tail: 'tufted', low: true },
  'polar-bear-x': { color: '#f4f7fb', belly: '#ffffff', ears: 'tiny', low: true, robust: true },
  weddell: { color: '#6a625c' },
  'nile-croc-x': { color: '#5c6a3a' },
  'plains-zebra': { stripe: true, color: '#f2f2f2', belly: '#ffffff', dark: '#24180f' },
  'mountain-gorilla': { color: '#2a2a2a', belly: '#3a3a3a', low: true, robust: true, ears: 'tiny' },
  'common-chimp': { color: '#3a3a3a', belly: '#5a5a5a', low: true, ears: 'round', snout: 1.05 },
  hippopotamus: { color: '#7a6a5a', belly: '#9a8a7a', tusks: true, low: true, robust: true, ears: 'tiny' },
  'rhino-black': { color: '#2a2a2a', belly: '#3a3a3a', horns: true, hornColor: '#d8d0b8', low: true, robust: true },
  'wild-boar': { color: '#5c4636', belly: '#7a6248', tusks: true, dorsalMane: '#2a2018', snout: 1 },
  'mountain-hare': { color: '#f7f7f7', belly: '#ffffff', ears: 'long', tail: 'tufted' },
  'mountain-lion': { color: '#c4a87a', belly: '#e8d8b0', bushyTail: true, ears: 'round' },
  llama: { color: '#d8c8a8', belly: '#f0e6cc', shaggy: true, ears: 'long' },
  'giant-anteater': { color: '#c4a06a', belly: '#e0c8a0', bushyTail: true, snout: 1.25, dorsalMane: '#3a2a18' },
  platypus: { color: '#7a5a3a', belly: '#a08760', tail: 'flat', ears: 'tiny', low: true },
  echidna: { color: '#6a5238', belly: '#9a8060', ears: 'tiny', low: true, dorsalMane: '#2e2216' }
}
/** 圆体类（水母 / 章鱼 / 蛙 / 圆滚滚小兽）的新物种选项。 */
const ROUND_OPTS = {
  'common-octopus': { octopus: true },
  'giant-squid': { octopus: true },
  'jellyfish-pac': { jelly: true },
  'portuguese-man-o-war': { jelly: true },
  'red-eyed-tree-frog': { frog: true },
  'poison-dart-frog': { frog: true },
  'brown-throated-sloth': {},
  koala: {},
  'giant-clam': {},
  'antarctic-krill': {},
  'american-lobster': {},
  'sea-horse': {},
  'coconut-crab': {},
  jellyfish: { jelly: true },
  octopus: { octopus: true },
  'tree-frog': { frog: true }
}

/** 鱼类选项：小丑鱼用白色条纹。 */
const FISH_OPTS = {
  lionfish: { light: '#f0b0a0' },
  clownfish: { stripe: true, light: '#f8e8c8', dark: '#f8f8f8' },
  'coral-reef-fish': { light: '#f8d090' },
  'blue-marlin': { light: '#c8d8e8' },
  'tuna-bluefin': { light: '#c8d4e0' },
  'antarctic-fish': { light: '#cfe0d8' },
  'arctic-cod': { light: '#dfe8e0' },
  anglerfish: { light: '#8fa0a8' }
}

/** 鳍足类 / 海牛等不是鲸，不该画喷水孔。 */
const WHALE_NO_BLOWHOLE = new Set([
  'mediterranean-monk', 'manatee', 'weddell-seal', 'leopard-seal',
  'harp-seal', 'dugong'
])

/** 鲨鱼体型分档：大白鲨粗壮 / 鲸鲨宽扁大头 / 礁鲨修长。 */
const SHARK_KIND = {
  'great-white-shark': 'white',
  'whale-shark': 'whale',
  'reef-shark': 'reef'
}

/** 鲨鱼按物种的配色（背 / 腹 / 鳍 / 斑点）。 */
const SHARK_OPTS = {
  'great-white-shark': { color: '#6a7a88', belly: '#f2f5f7', fin: '#566674', dark: '#2a343c' },
  'whale-shark': { color: '#5a6a7c', belly: '#eef2f5', fin: '#4c5a6a', dark: '#2a3440', spot: '#f6f8fa' },
  'reef-shark': { color: '#7a8c9a', belly: '#f0f3f5', fin: '#64767e', dark: '#34404a' }
}

/** 海牛科：海牛与儒艮分走专用骨架，不再套鲸鱼。 */
const SIRENIAN_OPTS = {
  manatee: { color: '#7d8480', belly: '#9aa09a', dark: '#4a504c', algae: '#6f7f5e', dugong: false },
  dugong: { color: '#8a8f8a', belly: '#a8aca6', dark: '#565a56', algae: '#7a8670', dugong: true }
}

/** 蝠鲼配色：背黑腹白，背部带白色肩斑。 */
const MANTA_OPTS = {
  'manta-ray': { color: '#2a2e38', belly: '#f2f4f6', dark: '#14161c', mark: '#dfe6ee' },
  'manta-ray-ind': { color: '#343a46', belly: '#eef1f4', dark: '#1a1e26', mark: '#e8eef4' }
}

/** 爬行类：鳄鱼 / 褶伞蜥 / 楔齿蜥走四足爬行骨架，不再套蛇形。 */
const REPTILE_OPTS = {
  'nile-croc': { kind: 'croc', color: '#5c6a52', belly: '#c8c49a', dark: '#2e3628' },
  crocodile: { kind: 'croc', color: '#5c6a52', belly: '#c8c49a', dark: '#2e3628' },
  'frilled-lizard': { kind: 'frilled', color: '#8a6a48', belly: '#d8b888', dark: '#2e2018', accent: '#c8602a' },
  tuatara: { kind: 'tuatara', color: '#7a7a52', belly: '#c8c498', dark: '#3a3a26' }
}

/** 海龟按物种区分壳形与色斑。 */
const TURTLE_OPTS = {
  'green-sea-turtle': { color: '#5f7a52', shellDark: '#3f5638', skin: '#8aa678', scute: '#2f4230' },
  'olive-ridley': { color: '#6f7a4e', shellDark: '#4e5a34', skin: '#8f9a6a', scute: '#3a4426', heart: true }
}

/**
 * 鲸类专属特征：
 *   noDorsal  无背鳍（露脊鲸）
 *   callosities 头部白色胼胝体（露脊鲸）
 *   bowJaw   弓形下颌（露脊鲸）
 *   tusk     独角鲸螺旋长牙
 *   melon    圆钝额隆（独角鲸 / 白鲸）
 */
const WHALE_OPTS = {
  'southern-right-whale': { color: '#2c3238', belly: '#3a4046', noDorsal: true, callosities: true, bowJaw: true },
  'right-whale': { color: '#2a3036', belly: '#383e44', noDorsal: true, callosities: true, bowJaw: true },
  narwhal: { color: '#8a9aa8', belly: '#e8eef2', noDorsal: true, tusk: true, melon: true, mottled: true }
}

function resolve(shape, color, id, opts) {
  const c = color || '#b98a58'
  if (opts.force) {
    // 知识大陆按 form 直接指定骨架
    if (opts.force === 'hopper') return { kind: 'hopper', make: () => makeHopper({ color: c }), motion: 'walk' }
    if (opts.force === 'bird') {
      const o = { ...(BIRD_OPTS[id] || {}), color: (BIRD_OPTS[id] || {}).color || c }
      return { kind: 'bird', make: () => makeBird(o), motion: 'swim' }
    }
  }
  // EXACT 工厂可接收 color / opts：少数同 id 不同物种（欧洲紫蝶 vs 南美闪蝶）
  // 靠配色区分造型，其余工厂忽略参数即可，行为不变。
  if (EXACT[id]) return { kind: id, make: () => EXACT[id](c, opts), motion: 'walk' }

  if (shape === 'bird' || opts.force === 'bird') {
    const o = { ...(BIRD_OPTS[id] || {}), color: (BIRD_OPTS[id] || {}).color || c }
    return { kind: 'bird', make: () => makeBird(o), motion: 'swim' }
  }
  if (shape === 'snake') {
    // 鳄鱼 / 蜥蜴 / 楔齿蜥不再套蛇形骨架
    if (REPTILE_OPTS[id]) {
      const ro = REPTILE_OPTS[id]
      // 鳄鱼扁长（体长/身高约 6.8），按 y 高度归一化会把体长拉到 9 世界单位，
      // 比大象还长一半；改按最大跨度归一化，与蝠鲼同一套机制。
      const fit = ro.kind === 'croc' ? 'span' : undefined
      return { kind: 'reptile', make: () => makeReptile(ro), motion: 'walk', fit }
    }
    return { kind: 'snake', make: () => makeSnake({ color: c }), motion: 'swim' }
  }
  if (shape === 'turtle') return { kind: 'turtle', make: () => makeTurtle({ ...(TURTLE_OPTS[id] || {}), color: (TURTLE_OPTS[id] || {}).color || c }), motion: 'swim' }
  if (shape === 'whale' || shape === 'dolphin') {
    // 海牛 / 儒艮走海牛科专用骨架
    if (SIRENIAN_OPTS[id]) return { kind: 'sirenian', make: () => makeSirenian(SIRENIAN_OPTS[id]), motion: 'swim' }
    const blowhole = shape === 'whale' && !WHALE_NO_BLOWHOLE.has(id)
    const wo = { ...(WHALE_OPTS[id] || {}), color: (WHALE_OPTS[id] || {}).color || c, blowhole }
    return { kind: 'whale', make: () => makeWhale(wo), motion: 'swim' }
  }
  if (shape === 'shark') {
    // 蝠鲼另走专用骨架（菱形宽翼 + 鞭尾）
    if (id.startsWith('manta-ray')) {
      const mo = { ...(MANTA_OPTS[id] || {}), color: (MANTA_OPTS[id] || {}).color || c }
      // fit:'span' —— 蝠鲼极扁（翼展/厚度约 11.6），若按 y 高度归一化，
      // 同样「高度」下翼展会被放大成蓝鲸体长的两倍，改为按最大跨度归一化。
      return { kind: 'manta', make: () => makeManta(mo), motion: 'swim', fit: 'span' }
    }
    // 鲨鱼按物种分体型
    const sharkKind = SHARK_KIND[id] || 'reef'
    const so = { ...(SHARK_OPTS[id] || {}), color: (SHARK_OPTS[id] || {}).color || c, kind: sharkKind }
    return { kind: 'shark', make: () => makeShark(so), motion: 'swim' }
  }
  if (shape === 'fish') {
    // 鮟鱇鱼走专用骨架（球形 + 巨口 + 发光钓竿）
    if (id === 'anglerfish-ind') return { kind: 'angler', make: () => makeAnglerfish({ color: c }), motion: 'swim' }
    const o = { ...(FISH_OPTS[id] || {}), color: (FISH_OPTS[id] || {}).color || c }
    return { kind: 'fish', make: () => makeFish(o), motion: 'swim' }
  }
  if (shape === 'round') {
    // 双壳类 / 海马 / 甲壳类不再套「圆滚滚小兽」骨架
    if (id === 'giant-clam') return { kind: 'clam', make: () => makeClam({ color: c }), motion: 'still' }
    if (id === 'sea-horse') return { kind: 'seahorse', make: () => makeSeahorse({ color: c }), motion: 'swim' }
    if (id === 'american-lobster') return { kind: 'crustacean', make: () => makeCrustacean({ color: c, big: true }), motion: 'walk' }
    if (id === 'antarctic-krill') return { kind: 'crustacean', make: () => makeCrustacean({ color: c, big: false }), motion: 'swim' }
    if (id === 'coconut-crab') return { kind: 'crab', make: () => makeCrab({ color: c }), motion: 'walk' }
    if (id === 'brown-throated-sloth') return { kind: 'sloth', make: () => makeSloth({ color: c }), motion: 'climb' }
    const o = { ...(ROUND_OPTS[id] || {}), color: c, light: '#f2d9c0' }
    return { kind: 'round', make: () => makeRound(o), motion: 'swim' }
  }
  if (shape === 'tall' || opts.force === 'quadruped') {
    const q = { ...(QUAD_OPTS[id] || {}), color: (QUAD_OPTS[id] || {}).color || c }
    return { kind: 'quad', make: () => makeQuadruped(q), motion: 'walk' }
  }
  const q = { ...(QUAD_OPTS[id] || {}), color: (QUAD_OPTS[id] || {}).color || c }
  return { kind: 'quad', make: () => makeQuadruped(q), motion: 'walk' }
}

/**
 * 统一出口：返回一个已归一化（固定高度、底部对齐 y=0）的方块动物 Group。
 * @param {string} shape  habitats.js 里的 shape
 * @param {string} color  主色
 * @param {string} id     物种 id（决定精细造型）
 * @param {object} opts   { height, force } force 用于知识大陆按 form 指定骨架
 */
export function boxCritter(shape, color, id = '', opts = {}) {
  const spec = resolve(shape, color, id, opts)
  const inst = spec.make()
  const inner = inst.root

  inner.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(inner)
  const h = Math.max(0.001, bounds.max.y - bounds.min.y)
  // 默认按 y 高度归一化；扁平翼展型（fit:'span'）改按最大水平跨度归一化，
  // 否则「目标高度」对蝠鲼这类模型毫无约束力。
  const span = Math.max(bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z)
  const measure = spec.fit === 'span' ? Math.max(0.001, span) : h
  const scale = (opts.height || 2.0) / measure

  const outer = new THREE.Group()
  const fit = new THREE.Group()
  fit.scale.setScalar(scale)
  fit.position.y = -bounds.min.y * scale
  fit.add(inner)
  outer.add(fit)

  outer.userData.animate = (t, seed = 0) => inst.update(t + seed * 0.13, 1 / 60)
  outer.userData.trigger = () => inst.trigger?.()
  outer.userData.motion = spec.motion
  outer.userData.boxKind = spec.kind
  outer.userData.loopFly = !!inst.loopFly
  // 模型「最大水平跨度 / 高度」，供场景按跨度归一化的物种换算真实高度
  outer.userData.aspect = h > 0 ? span / h : 1
  // 是否按最大跨度归一化（此时「目标高度」的语义是目标跨度）
  outer.userData.fitSpan = spec.fit === 'span'
  // 共享几何/材质不随单个场景释放
  outer.traverse((o) => { o.userData.fromCreatureCache = true })
  return outer
}

export function clearBoxCaches() {
  // 几何与材质为全站共享单例，不在此释放
}
