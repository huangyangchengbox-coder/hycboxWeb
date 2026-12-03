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
    leg.add(createBox(0.6, 0.6, 0.1, M.pink, 0, 0, 1.02))
    body.add(leg)
  })

  const armL = new THREE.Group()
  armL.position.set(1.8, 0.8, 0.5)
  armL.add(createBox(0.9, 1.8, 1.0, black, 0, -0.6, 0.4))
  armL.rotation.x = -0.8

  const armR = new THREE.Group()
  armR.position.set(-1.8, 0.8, 0.5)
  const armRBox = createBox(0.9, 1.8, 1.0, black, 0, -0.6, 0.4)
  const bamboo = createBox(0.25, 2.8, 0.25, M.bamboo, 0.5, -0.8, 0.9)
  bamboo.rotation.z = -0.5
  armRBox.add(bamboo)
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
  root.position.set(0, 4.2, 0)
  root.rotation.y = -0.6
  let acting = false
  let actionTimer = 0

  const body = createBox(2.4, 2.4, 4.2, yellow)
  ;[[-1.21, 0.3, 0.8], [1.21, -0.2, -0.8], [-1.21, -0.4, -1.0], [1.21, 0.5, 1.0]].forEach((p) => {
    body.add(createBox(0.1, 0.8, 0.8, brown, p[0], p[1], p[2]))
  })
  root.add(body)

  const makeLeg = (lx, lz) => {
    const leg = new THREE.Group()
    leg.position.set(lx, -1.0, lz)
    leg.add(
      createBox(0.65, 3.6, 0.65, yellow, 0, -1.5, 0),
      createBox(0.7, 0.4, 0.7, brown, 0, -3.2, 0)
    )
    return leg
  }
  const legs = [makeLeg(0.8, 1.5), makeLeg(-0.8, 1.5), makeLeg(0.8, -1.5), makeLeg(-0.8, -1.5)]
  legs.forEach((l) => body.add(l))

  const neckPivot = new THREE.Group()
  neckPivot.position.set(0, 0.8, 1.6)
  neckPivot.rotation.x = 0.35
  body.add(neckPivot)

  const neck = createBox(1.1, 6.2, 1.2, yellow, 0, 2.8, 0)
  neck.add(createBox(0.2, 5.8, 0.4, brown, 0, 0, -0.65))
  neck.add(createBox(1.15, 0.7, 0.6, brown, 0, 1.0, 0))
  neck.add(createBox(1.15, 0.7, 0.6, brown, 0, -1.0, 0.1))
  neckPivot.add(neck)

  const head = new THREE.Group()
  head.position.set(0, 6.0, 0.2)
  neckPivot.add(head)
  head.add(
    createBox(1.3, 1.2, 2.0, yellow, 0, 0, 0.5),
    createBox(1.0, 0.8, 1.0, brown, 0, -0.1, 1.6),
    createBox(0.2, 0.7, 0.2, brown, 0.35, 0.8, 0),
    createBox(0.2, 0.7, 0.2, brown, -0.35, 0.8, 0),
    createBox(0.2, 0.2, 0.2, M.black, 0.68, 0.2, 0.6),
    createBox(0.2, 0.2, 0.2, M.black, -0.68, 0.2, 0.6)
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
 * 5. 非洲巨象 —— 多段长鼻 + 扇动蒲扇耳 + 喷水特效
 * ================================================================== */
function makeElephant(o = {}) {
  const grey = o.body || M.elephantGrey
  const root = new THREE.Group()
  root.position.set(0, 3.2, 0)
  root.rotation.y = -Math.PI / 4
  let acting = false
  let actionTimer = 0
  const drops = []

  const body = createBox(4.2, 3.8, 5.8, grey)
  root.add(body)
  ;[[1.4, 2.0], [-1.4, 2.0], [1.4, -2.0], [-1.4, -2.0]].forEach((p) => {
    body.add(createBox(1.3, 3.0, 1.3, grey, p[0], -2.0, p[1]))
  })

  const head = new THREE.Group()
  head.position.set(0, 0.8, 3.0)
  body.add(head)
  head.add(
    createBox(3.0, 2.8, 2.4, grey, 0, 0, 0.5),
    createBox(0.3, 0.3, 0.2, M.black, 1.5, 0.3, 1.0),
    createBox(0.3, 0.3, 0.2, M.black, -1.5, 0.3, 1.0)
  )
  ;[0.9, -0.9].forEach((tx) => {
    const tusk = createBox(0.3, 0.3, 1.8, M.white, tx, -0.8, 2.0)
    tusk.rotation.x = -0.3
    head.add(tusk)
  })

  const earL = new THREE.Group()
  earL.position.set(1.5, 0.2, 0.2)
  earL.add(createBox(2.2, 2.8, 0.3, grey, 1.0, 0, 0))
  const earR = new THREE.Group()
  earR.position.set(-1.5, 0.2, 0.2)
  earR.add(createBox(2.2, 2.8, 0.3, grey, -1.0, 0, 0))
  head.add(earL, earR)

  const trunk = new THREE.Group()
  trunk.position.set(0, -0.2, 1.7)
  head.add(trunk)
  const trunkSegs = []
  let parent = trunk
  for (let i = 0; i < 6; i += 1) {
    const seg = new THREE.Group()
    seg.position.set(0, i === 0 ? 0 : -0.6, 0)
    const s = 0.85 - i * 0.07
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
  const root = new THREE.Group()
  const g = new THREE.Group()
  root.add(g)

  /* ---- 躯干：前胸更厚、腰腹略收、后臀圆一点，避免一根方柱 ---- */
  const torso = new THREE.Group()
  torso.position.y = 2.45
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

  /* ---- 头：颅骨 + 吻部 + 眉弓 + 分种耳朵 ---- */
  const head = new THREE.Group()
  head.position.set(0, 0.86, 1.62)
  torso.add(head)

  const neck = createBox(1.06, 1.16, 1.0, bodyMat, 0, -0.44, -0.44)
  neck.rotation.x = 0.3
  head.add(neck)

  head.add(createBox(1.32, 1.2, 1.2, bodyMat, 0, 0.26, 0.14))
  head.add(createBox(0.92, 0.7, 0.88, bellyMat, 0, -0.06, 0.92))
  head.add(createBox(0.34, 0.24, 0.2, dark, 0, 0.07, 1.34))    // 鼻头
  head.add(createBox(0.6, 0.1, 0.14, dark, 0, -0.3, 1.32))     // 嘴线
  ;[0.62, -0.62].forEach((x) => {
    head.add(createBox(0.26, 0.62, 0.72, bodyMat, x, -0.04, 0.44)) // 腮
  })

  // 眼睛：深色眼窝 + 眼白 + 瞳孔 + 高光。眼窝是关键——
  // 白色动物（斑马/北极狐）没有眼窝时眼白会直接消失在毛色里，只剩两个黑点。
  ;[0.4, -0.4].forEach((x) => {
    head.add(createBox(0.38, 0.36, 0.08, dark, x, 0.42, 0.72))
    head.add(createBox(0.3, 0.28, 0.1, M.eyeWhite, x, 0.42, 0.77))
    head.add(createBox(0.17, 0.21, 0.1, M.black, x, 0.42, 0.83))
    head.add(createBox(0.06, 0.06, 0.08, M.eyeWhite, x - x * 0.22, 0.49, 0.85))
    head.add(createBox(0.34, 0.11, 0.16, dark, x, 0.63, 0.76))   // 眉弓
  })

  const ears = o.ears || (o.bigEars ? 'big' : (o.horns || o.bushyTail ? 'pointed' : 'round'))
  if (ears === 'big') {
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
  if (o.horns) {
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
    leg.add(createBox(0.66, 1.12, 0.8, bodyMat, 0, -0.5, 0))
    leg.add(createBox(0.5, 1.02, 0.6, bodyMat, 0, -1.46, 0.03))
    leg.add(createBox(0.58, 0.24, 0.72, hoofMat, 0, -1.86, 0.07))
    if (o.stripe) {
      // 斑马的腿也有横纹，缺了会显得只有身子是斑马
      leg.add(createBox(0.7, 0.16, 0.84, dark, 0, -0.2, 0))
      leg.add(createBox(0.55, 0.14, 0.65, dark, 0, -1.1, 0.03))
      leg.add(createBox(0.55, 0.14, 0.65, dark, 0, -1.6, 0.03))
    }
    g.add(leg)
    legs.push(leg)
  })

  /* ---- 尾巴：两节 + 尾尖，蓬松型换成大尾球 ---- */
  const tail = new THREE.Group()
  tail.position.set(0, 0.2, -1.66)
  torso.add(tail)
  const tailBase = createBox(0.24, 0.26, 1.0, bodyMat, 0, 0.06, -0.5)
  tailBase.rotation.x = 0.16
  tail.add(tailBase)
  if (o.bushyTail) {
    tail.add(createBox(0.64, 0.64, 0.92, bellyMat, 0, 0.26, -1.16))
    tail.add(createBox(0.5, 0.5, 0.42, bellyMat, 0, 0.36, -1.62))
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
        torso.position.y = 2.45 + Math.sin(k * 2) * 0.035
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
  const torso = createBox(upright ? 1.5 : 1.3, upright ? 2.2 : 1.5, upright ? 1.3 : 1.5, bodyMat, 0, upright ? 1.5 : 1.25, 0)
  torso.add(createBox(upright ? 1.15 : 1.0, upright ? 1.7 : 1.1, upright ? 0.7 : 1.2, bellyMat, 0, upright ? -0.1 : -0.15, upright ? 0.42 : 0.45))
  g.add(torso)

  const head = new THREE.Group()
  head.position.set(0, upright ? 2.85 : 2.1, 0.25)
  g.add(head)
  head.add(createBox(0.95, 0.9, 0.95, bodyMat, 0, 0, 0))
  if (o.bigEyes) {
    ;[0.3, -0.3].forEach((x) => {
      head.add(createBox(0.4, 0.4, 0.14, M.eyeWhite, x, 0.1, 0.48))
      head.add(createBox(0.2, 0.24, 0.15, M.eyeGold, x, 0.1, 0.56))
      head.add(createBox(0.09, 0.16, 0.16, M.black, x, 0.1, 0.64))
      head.add(createBox(0.2, 0.45, 0.2, bodyMat, x * 1.5, 0.62, -0.1))
    })
  } else {
    ;[0.3, -0.3].forEach((x) => {
      head.add(createBox(0.2, 0.2, 0.1, M.eyeWhite, x, 0.15, 0.5))
      head.add(createBox(0.1, 0.14, 0.11, M.black, x, 0.15, 0.56))
    })
  }
  const beakLen = o.bigBeak ? 1.6 : 0.5
  head.add(createBox(o.bigBeak ? 0.55 : 0.42, o.bigBeak ? 0.5 : 0.3, beakLen, beakMat, 0, -0.1, 0.48 + beakLen / 2))
  if (o.bigBeak) head.add(createBox(0.5, 0.12, 1.5, M.black, 0, -0.32, 0.48 + beakLen / 2))

  const wings = []
  ;[1, -1].forEach((s) => {
    const w = new THREE.Group()
    w.position.set(s * (upright ? 0.8 : 0.72), upright ? 1.6 : 1.35, 0)
    if (o.wideWings) {
      w.add(createBox(1.8, 0.2, 1.1, bodyMat, s * 0.9, 0, 0))
      w.add(createBox(1.0, 0.18, 0.8, dark, s * 1.7, -0.05, -0.1))
    } else {
      w.add(createBox(0.28, upright ? 1.3 : 0.9, upright ? 0.6 : 1.3, bodyMat, s * 0.12, -0.1, 0))
    }
    g.add(w)
    wings.push(w)
  })

  const legLen = o.longLegs ? 1.9 : 0.6
  ;[0.32, -0.32].forEach((x) => {
    g.add(createBox(0.16, legLen, 0.16, legMat, x, 0.45 - legLen / 2 + (upright ? 0.35 : 0.7), 0))
    g.add(createBox(0.42, 0.12, 0.55, legMat, x, 0.1, 0.18))
  })
  if (!upright) g.add(createBox(0.8, 0.2, 0.9, bodyMat, 0, 1.05, -0.9))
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

  const tail = new THREE.Group()
  tail.position.set(0, 0, -2.6)
  tail.add(createBox(0.7, 0.7, 1.2, bodyMat, 0, 0, -0.5))
  tail.add(createBox(2.2, 0.22, 0.9, finMat, 0, 0.5, -1.15))
  tail.add(createBox(1.6, 0.22, 0.8, finMat, 0, -0.45, -1.15))
  g.add(tail)

  g.add(createBox(0.22, shark ? 1.1 : 0.8, 0.9, finMat, 0, shark ? 1.4 : 1.1, -0.2))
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

/** 海龟：扁壳 + 头 + 四鳍 */
function makeTurtle(o = {}) {
  const shell = mat(o.color || '#6f8f62')
  const shellDark = mat(o.shellDark || '#4d6b42')
  const skin = mat(o.skin || '#9db98c')
  const root = new THREE.Group()
  root.position.y = 0.9
  const g = new THREE.Group()
  root.add(g)

  g.add(createBox(2.6, 0.9, 3.0, shell, 0, 0, 0))
  g.add(createBox(2.2, 0.2, 2.6, shellDark, 0, 0.5, 0))
  g.add(createBox(1.5, 0.15, 1.5, shell, 0, 0.62, 0))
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

  const torso = createBox(1.7, 1.7, 3.4, body, 0, 2.1, 0)
  torso.rotation.x = -0.1
  torso.add(createBox(1.45, 0.45, 2.9, belly, 0, -0.62, 0))
  g.add(torso)

  // 带羽毛恐龙的背棘
  if (o.feathered) {
    for (let i = 0; i < 5; i += 1) {
      const f = createBox(0.46, 0.5, 0.2, feather, 0, 2.92, 1.1 - i * 0.55)
      f.rotation.x = -0.35
      g.add(f)
    }
  }

  const head = new THREE.Group()
  head.position.set(0, 2.9, 1.9)
  head.add(createBox(1.35, 1.25, 1.9, body, 0, 0, 0.6))
  head.add(createBox(1.15, 0.42, 1.75, belly, 0, -0.72, 0.7))
  for (let i = 0; i < 5; i += 1) {
    const x = -0.45 + i * 0.225
    head.add(createBox(0.12, 0.26, 0.12, M.white, x, -0.45, 1.45))
    head.add(createBox(0.1, 0.2, 0.1, M.white, x, -0.86, 1.4))
  }
  ;[0.55, -0.55].forEach((x) => {
    head.add(createBox(0.2, 0.18, 0.12, M.eyeGold, x, 0.25, 1.2))
    head.add(createBox(0.1, 0.14, 0.12, M.black, x, 0.25, 1.28))
  })
  if (o.crest) head.add(createBox(0.4, 0.5, 0.6, feather, 0, 0.88, 0.2))
  g.add(head)

  // 标志性的小前肢
  ;[0.85, -0.85].forEach((x) => {
    const arm = createBox(0.26, 0.85, 0.26, body, x, 2.0, 1.25)
    arm.rotation.x = -0.7
    arm.add(createBox(0.22, 0.2, 0.42, dark, 0, -0.4, 0.2))
    g.add(arm)
  })

  ;[0.62, -0.62].forEach((x) => {
    g.add(createBox(0.72, 1.35, 0.95, body, x, 1.15, -0.5))
    g.add(createBox(0.48, 1.2, 0.55, body, x, 0.35, -0.25))
    g.add(createBox(0.6, 0.28, 1.0, dark, x, -0.1, 0.15))
  })

  const tail = new THREE.Group()
  tail.position.set(0, 2.1, -1.7)
  g.add(tail)
  const segs = []
  let parent = tail
  for (let i = 0; i < 6; i += 1) {
    const seg = new THREE.Group()
    seg.position.set(0, 0, i === 0 ? 0 : -0.65)
    const s = 0.75 - i * 0.09
    seg.add(createBox(s, s, 0.75, o.feathered && i % 2 ? feather : body, 0, 0, -0.35))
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
      tail.rotation.y = Math.sin(k) * 0.22
      segs.forEach((seg, i) => { seg.rotation.y = Math.sin(k - i * 0.45) * 0.1 })
      head.rotation.y = Math.sin(t * 0.9) * 0.08
      if (acting) {
        timer += 1 / 60
        g.position.y = Math.abs(Math.sin(timer * 9)) * 0.35
        if (timer > 1.1) { acting = false; g.position.y = 0 }
      }
    },
    trigger() { acting = true; timer = 0 }
  }
}

/** 昆虫 / 蜘蛛：头胸腹分节 + 六条或八条腿 + 触角；蜜蜂带翅和条纹。 */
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

  g.add(createBox(spider ? 1.5 : 0.95, spider ? 1.15 : 0.82, spider ? 1.5 : 1.0, body, 0, 1.35, -1.0))
  g.add(createBox(0.62, 0.62, 0.75, body, 0, 1.3, 0))
  g.add(createBox(0.62, 0.58, 0.62, body, 0, 1.32, 0.72))

  if (bee) {
    ;[-0.35, 0, 0.35].forEach((z) => {
      g.add(createBox(0.98, 0.86, 0.16, stripe, 0, 1.35, z - 1.0))
    })
    ;[1, -1].forEach((s) => {
      const w1 = createBox(1.2, 0.06, 0.7, wing, s * 0.8, 1.85, -0.1)
      w1.rotation.z = s * 0.25
      g.add(w1)
      const w2 = createBox(0.9, 0.06, 0.55, wing, s * 0.7, 1.8, -0.6)
      w2.rotation.z = s * 0.18
      g.add(w2)
    })
    g.add(createBox(0.14, 0.4, 0.14, dark, 0, 1.05, -1.85))
  }

  if (ant) {
    g.add(createBox(0.24, 0.3, 0.4, body, 0, 1.3, -0.45))
    ;[0.22, -0.22].forEach((x) => {
      const jaw = createBox(0.14, 0.14, 0.4, dark, x, 1.15, 1.15)
      jaw.rotation.y = x > 0 ? -0.4 : 0.4
      g.add(jaw)
    })
  }

  if (spider) {
    ;[0.2, 0.4, 0.6].forEach((x) => {
      ;[1, -1].forEach((s) => {
        g.add(createBox(0.13, 0.13, 0.13, M.black, s * x, 1.5, 1.02))
      })
    })
  } else {
    ;[0.22, -0.22].forEach((x) => {
      g.add(createBox(0.16, 0.16, 0.12, M.eyeWhite, x, 1.45, 1.03))
      g.add(createBox(0.09, 0.11, 0.1, M.black, x, 1.45, 1.1))
    })
    ;[0.24, -0.24].forEach((x) => {
      const antenna = createBox(0.08, 0.6, 0.08, dark, x, 1.85, 1.0)
      antenna.rotation.z = x > 0 ? -0.35 : 0.35
      antenna.rotation.x = -0.3
      g.add(antenna)
    })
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
    })
  }

  let acting = false
  let timer = 0
  return {
    root,
    update(t) {
      legs.forEach((leg, i) => { leg.rotation.y = Math.sin(t * 4 + i * 0.8) * 0.12 })
      g.position.y = Math.sin(t * 2.4) * 0.06
      if (acting) {
        timer += 1 / 60
        g.rotation.y = Math.sin(timer * 14) * 0.25
        if (timer > 0.8) { acting = false; g.rotation.y = 0 }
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
  bear: () => makePanda({ body: mat('#6b4a30'), patch: mat('#33241a') }),
  'brown-bear': () => makePanda({ body: mat('#7a5230'), patch: mat('#3a2a1a') }),
  'polar-bear': () => makePanda({ body: mat('#f4f7fb'), patch: mat('#d9e4ec') }),
  jaguar: () => makeTiger({ body: mat('#e0b04a'), stripe: mat('#3a2410') }),
  'snow-leopard': () => makeTiger({ body: mat('#d5d8de'), stripe: mat('#6a6f78') }),

  // 动物世界新物种：沿用同一套积木骨架，用配置换出物种特征
  panda: () => makePanda({ body: mat('#f4f4f4'), patch: mat('#242424') }),
  'amur-tiger': () => makeTiger({ body: mat('#e0a040'), stripe: mat('#2b1a10') }),
  'bengal-tiger': () => makeTiger({ body: mat('#d07a30'), stripe: mat('#2b1a10') }),
  'clouded-leopard': () => makeTiger({ body: mat('#a89060'), stripe: mat('#4a3a1c') }),
  'african-lion': () => makeLion({ body: mat('#c48a3a'), mane: mat('#6a3f18') }),
  'asian-elephant': () => makeElephant({ body: mat('#998a7a') }),
  'african-elephant': () => makeElephant({ body: mat('#8d8a84') }),
  'european-brown-bear': () => makePanda({ body: mat('#6a4a28'), patch: mat('#33241a') }),
  'grizzly-bear': () => makePanda({ body: mat('#8a5a28'), patch: mat('#3a2416') }),
  'red-kangaroo': () => makeHopper({ color: '#c47a40', belly: '#f0c8a0' }),

  // 史前世界：专用骨架，不再拿长颈鹿/四足/鸟凑数
  trex: () => makeTheropod({ color: '#8a5a3a', belly: '#c8a878', dark: '#3a2818' }),
  sinosauropteryx: () => makeTheropod({
    color: '#b08a5a', belly: '#d8c49a', feather: '#c89a5a', feathered: true, crest: true
  }),
  mammoth: () => makeElephant({ body: mat('#6a5344') }),
  saber: () => makeQuadruped({ color: '#c4a06a', belly: '#e0c8a0', saberTeeth: true }),
  archaeopteryx: () => makeBird({
    wideWings: true, longTail: true, color: '#8a7a5a', belly: '#b8a888', beak: '#d8c090'
  }),

  // 昆虫视界：三节身体 + 六/八足，而不是四足兽或鸟
  ant: () => makeInsect({ ant: true, color: '#3a2418', dark: '#1a1008' }),
  bee: () => makeInsect({ bee: true, color: '#e6b422', stripe: '#2a2010', dark: '#1a1008' }),
  spider: () => makeInsect({ spider: true, color: '#4a4038', dark: '#2a231e' })
}

const BIRD_OPTS = {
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
  'red-crowned-crane': { longLegs: true, color: '#f7f7f7', belly: '#ffffff', beak: '#d04030', legColor: '#4a4a4a' },
  ostrich: { longLegs: true, color: '#1a1a1a', belly: '#f0e8d8', beak: '#c8a060', legColor: '#8a7050' },
  'eurasian-eagle-owl': { bigEyes: true, color: '#6a5344', belly: '#d9c6a8', beak: '#d8a13a' },
  'bald-eagle': { wideWings: true, color: '#1a1a1a', belly: '#ffffff', beak: '#e8b64a' },
  'toco-toucan': { bigBeak: true, color: '#e8a020', belly: '#f5e9c8', beak: '#d05020' },
  'greater-rhea': { longLegs: true, color: '#b8b0a0', belly: '#ded8c8', beak: '#8a8258' },
  'andean-condor': { wideWings: true, color: '#2a2a2a', belly: '#5a5a5a', beak: '#d8c8a0' },
  emu: { longLegs: true, color: '#6a5238', belly: '#9a8060', beak: '#4a3a28' },
  kookaburra: { bigBeak: true, color: '#9a8a60', belly: '#e8dcc0', beak: '#6a5a3a' },
  'emperor-penguin': { upright: true, color: '#1d1d1d', belly: '#f2f6fa', beak: '#f2a01e', legColor: '#e8942a' },
  'adelie-penguin': { upright: true, color: '#1a1a1a', belly: '#ffffff', beak: '#e8a040', legColor: '#d08040' },
  'wandering-albatross': { wideWings: true, color: '#f7f7f7', belly: '#ffffff', beak: '#e8a040' }
}

const QUAD_OPTS = {
  zebra: { stripe: true, color: '#f2f2f2', belly: '#ffffff', dark: '#24180f', bushyTail: false },
  cheetah: { spots: true, color: '#e0b15a', belly: '#f4e6c8' },
  hyena: { spots: true, color: '#a89068', belly: '#d8c8a8', bigEars: true },
  wolf: { color: '#8a8e92', belly: '#d9dde0', bushyTail: true },
  'red-fox': { color: '#d06a2a', belly: '#f4e8d6', bushyTail: true },
  fox: { color: '#d97332', belly: '#f4e8d6', bushyTail: true },
  'arctic-fox': { color: '#f7f7f7', belly: '#ffffff', bushyTail: true },
  fennec: { color: '#e6c98a', belly: '#fbf1d8', bigEars: true, bushyTail: true },
  'red-deer': { horns: true, color: '#8a5a32', belly: '#e8d4b4' },
  reindeer: { horns: true, color: '#8a7358', belly: '#e2d2b8' },
  ibex: { horns: true, hornColor: '#5a4a34', color: '#a89878', belly: '#e8dcc0' },
  yak: { shaggy: true, horns: true, color: '#2a2a2a', belly: '#3a3a3a' },
  'wild-camel': { hump: true, color: '#c4a06a', belly: '#e8d4b0' },
  walrus: { tusks: true, color: '#b08968', belly: '#d8b898' },
  boar: { color: '#5c4636', belly: '#7a6248', tusks: true },
  meerkat: { color: '#c4a06a', belly: '#ead6b0' },
  capybara: { color: '#a07848', belly: '#cfae82' },
  otter: { color: '#6a5344', belly: '#a08a72' },
  'squirrel-monkey': { color: '#e6c36a', belly: '#f6e2b0', bushyTail: true },
  sloth: { color: '#8a7a55', belly: '#bcae88' },
  'polar-bear-x': { color: '#f4f7fb' },
  weddell: { color: '#6a625c' },
  'nile-croc-x': { color: '#5c6a3a' },

  // 动物世界新物种（形态特征对应 makeQuadruped 的选项）
  'golden-snub-nosed': { color: '#d4a855', belly: '#f0ddb0', bushyTail: true },
  bharal: { color: '#9a8b78', belly: '#ddd0b8', horns: true, hornColor: '#5a4a34' },
  takin: { color: '#f0c080', belly: '#f8e6c4', horns: true, shaggy: true },
  'plains-zebra': { stripe: true, color: '#f2f2f2', belly: '#ffffff', dark: '#24180f' },
  'spotted-hyena': { spots: true, color: '#a89068', belly: '#d8c8a8', bigEars: true },
  'mountain-gorilla': { color: '#2a2a2a', belly: '#3a3a3a' },
  'common-chimp': { color: '#3a3a3a', belly: '#5a5a5a' },
  hippopotamus: { color: '#7a6a5a', belly: '#9a8a7a', tusks: true },
  'rhino-black': { color: '#2a2a2a', belly: '#3a3a3a', horns: true, hornColor: '#d8d0b8' },
  'savanna-baboon': { color: '#c4a882', belly: '#e0cba8', bushyTail: true },
  'european-wolf': { color: '#9a9a9a', belly: '#d0d0d0', bushyTail: true },
  'wild-boar': { color: '#5c4636', belly: '#7a6248', tusks: true },
  'mountain-hare': { color: '#f7f7f7', belly: '#ffffff', bigEars: true },
  'eurasian-beaver': { color: '#7a5a3a', belly: '#a08760' },
  'american-bison': { color: '#3a2a1a', belly: '#5a4030', hump: true, shaggy: true, horns: true },
  'gray-wolf-na': { color: '#8a8e92', belly: '#d0d4d6', bushyTail: true },
  'mountain-lion': { color: '#c4a87a', belly: '#e8d8b0', bushyTail: true },
  moose: { color: '#6a5230', belly: '#8a7350', horns: true, hornColor: '#7a6242' },
  raccoon: { color: '#8a8a8a', belly: '#c0c0c0', bushyTail: true },
  pronghorn: { color: '#e6c878', belly: '#f4e6c0', horns: true },
  'arctic-fox-na': { color: '#f7f7f7', belly: '#ffffff', bushyTail: true },
  llama: { color: '#d8c8a8', belly: '#f0e6cc', shaggy: true },
  'giant-anteater': { color: '#c4a06a', belly: '#e0c8a0', bushyTail: true },
  platypus: { color: '#7a5a3a', belly: '#a08760' },
  echidna: { color: '#6a5238', belly: '#9a8060' },
  'tasmanian-devil': { color: '#1a1a1a', belly: '#3a3a3a' }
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
  if (EXACT[id]) return { kind: id, make: EXACT[id], motion: 'walk' }

  if (shape === 'bird' || opts.force === 'bird') {
    const o = { ...(BIRD_OPTS[id] || {}), color: (BIRD_OPTS[id] || {}).color || c }
    return { kind: 'bird', make: () => makeBird(o), motion: 'swim' }
  }
  if (shape === 'snake') {
    const croc = id === 'nile-croc' || id === 'crocodile'
    return { kind: 'snake', make: () => makeSnake({ color: c, croc }), motion: 'swim' }
  }
  if (shape === 'turtle') return { kind: 'turtle', make: () => makeTurtle({ color: c }), motion: 'swim' }
  if (shape === 'whale' || shape === 'dolphin') {
    const blowhole = shape === 'whale' && !WHALE_NO_BLOWHOLE.has(id)
    return { kind: 'whale', make: () => makeWhale({ color: c, blowhole }), motion: 'swim' }
  }
  if (shape === 'shark') return { kind: 'shark', make: () => makeWhale({ color: c, shark: true }), motion: 'swim' }
  if (shape === 'fish') {
    const o = { ...(FISH_OPTS[id] || {}), color: (FISH_OPTS[id] || {}).color || c }
    return { kind: 'fish', make: () => makeFish(o), motion: 'swim' }
  }
  if (shape === 'round') {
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
  const scale = (opts.height || 2.0) / h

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
  // 共享几何/材质不随单个场景释放
  outer.traverse((o) => { o.userData.fromCreatureCache = true })
  return outer
}

export function clearBoxCaches() {
  // 几何与材质为全站共享单例，不在此释放
}
