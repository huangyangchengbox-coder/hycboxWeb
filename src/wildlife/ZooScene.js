/**
 * 奇妙 3D 动物园：参考 animal_zoo_argon.html 的全景鸟瞰 + 分区围栏 + 点击动物聚焦。
 * 和原来的地球/栖息地场景分开渲染，互不干扰。
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { HABITATS } from './habitats.js'
import { PLANTS_BY_REGION } from './plants.js'
import { critter } from './creatures.js'
import { plantModel } from './plantModels.js'
import { createZooPalette, buildZooGround, buildEnclosure } from './zooEnclosure.js'
import { scatterInside, pointInPolygon, distanceToEdge } from './regionShapes.js'
import { edgeSpots, landmarksFor } from './landmarks.js'
import { landmarkModel } from './landmarkModels.js'
import { snakesForZone } from './snakes.js'
import { buildAtlasSnake } from './snakeBuilder.js'
import { insectsForZone } from './insects.js'
import {
  flowerClusterProp, foodCrumbProp, leafProp, webProp, grassTuftProp, logProp,
  antNestProp, antCarryProp
} from './insectProps.js'

const CAM = {
  // 全景机位：园区铺满可视画面（底部导览栏会占掉约 1/3 屏高）。
  // 视点压到地面以下，让园区整体落在导览栏上方；距离再远就会变成一个小岛浮在绿地上。
  // 单品聚焦的机位不写死在这里：focusEntry() 按动物实际体型算距离，大小动物都能整只入镜。
  fit: { pos: new THREE.Vector3(0, 28, 37), target: new THREE.Vector3(0, -6, 0) }
}

// 园区按 30 单位建，再整体放大：围栏、地形、标牌等比变大，给动物留出更宽的活动范围。
const ZONE_SIZE = 38
const ZONE_SCALE = 1.8
const ZONE_SPAN = ZONE_SIZE * ZONE_SCALE
// 动物/植物/蛇的间距倍率：比园区放大的倍数再多一点，才叫「分散」
const SPREAD = ZONE_SCALE * 1.3

/**
 * 极地园区（北冰洋 / 南极洲）：园区整体放大，动植物按物种复制铺满整片区域。
 * 原设计每个物种只摆 1 只，极地大片区域留白；这里让每个物种有多个个体，
 * 连边角都摆到（大区域 / 小边角密度接近即可，不追求真实地理分布）。
 * 只影响这两个园区，其余园区保持原尺寸与单体数量。
 */
const POLAR_IDS = new Set(['arctic', 'antarctica'])
const POLAR_ZONE_SCALE = 2.35
const POLAR_COPIES = { animal: 4, plant: 6, insect: 3 }
// 极地动物适度放大，抵消园区放大后相对变小，让密铺的个体在全景下看得清
const POLAR_ANIMAL_SCALE = 1.32

/**
 * 北冰洋（arctic）单独细化：园区再放大、植物缩小、动物缩小并减少复制，
 * 让整片冰雪园区更疏朗，动植物不再又大又挤。南极洲（antarctica）保持上面的 POLAR_* 原值。
 */
const ARCTIC_ZONE_SCALE = 3.3                    // 园区更大（上次 2.8，POLAR 原值 2.35）
const ARCTIC_ANIMAL_SCALE = 0.8                  // 动物调小（上次 1.0，POLAR 原值 1.32）
const ARCTIC_PLANT_SCALE = 1.0                   // 植物调小（普通园区 PLANT_SCALE 1.7）
const ARCTIC_COPIES = { animal: 1, plant: 6, insect: 3 } // 每种动物只保留 1 只（POLAR 4 → 1）

/**
 * 南极洲（antarctica）与北冰洋做一样的调整：放大园区、缩小动植物、每种动物只留 1 只，
 * 否则放大的植物会把缩小的动物盖住。
 */
const ANTARCTIC_ZONE_SCALE = 3.3   // 园区更大（POLAR 原值 2.35，与北冰洋一致）
const ANTARCTIC_ANIMAL_SCALE = 0.8 // 动物调小（POLAR 原值 1.32，与北冰洋一致）
const ANTARCTIC_PLANT_SCALE = 0.6  // 植物再调小（普通园区 PLANT_SCALE 1.7，北冰洋 1.0），占地更小
const ANTARCTIC_COPIES = { animal: 1, plant: 3, insect: 3 } // 每种动物只留 1 只；植物复制 6→3，进一步减少占地
// 生物模型自己的放大倍数：园区变大后同步放大，保证在整片围栏视角下仍看得清
const ANIMAL_BASE_SCALE = 2.35
const PLANT_SCALE = 1.7
const SNAKE_SCALE = 1.25
const LANDMARK_SCALE = 1.85

const EASE = (t) => t * t * (3 - 2 * t)

/**
 * 脚下的柔光接地阴影：一张径向渐变贴图 + 水平圆盘。
 * 太阳投影是硬边阴影，补一层软阴影动物才显得"站"在地上。
 */
let contactShadowTex = null
function getContactShadowTexture() {
  if (contactShadowTex) return contactShadowTex
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(0,0,0,0.42)')
  g.addColorStop(0.55, 'rgba(0,0,0,0.2)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  contactShadowTex = new THREE.CanvasTexture(c)
  return contactShadowTex
}

// 全部接地阴影共用一份几何体和材质，只靠 scale 区分大小，避免上百个 draw call 各自建资源
const SHADOW_GEO = new THREE.PlaneGeometry(1, 1)
let shadowMat = null
function contactShadow(radius) {
  if (!shadowMat) {
    shadowMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.9
    })
  }
  const mesh = new THREE.Mesh(SHADOW_GEO, shadowMat)
  mesh.rotation.x = -Math.PI / 2
  mesh.scale.setScalar(radius * 2)
  mesh.renderOrder = 1
  mesh.userData.sharedShadow = true
  return mesh
}


/**
 * 地面基准高度：园区的草地面在 y≈0.16，道具和爬行昆虫都贴这个面站。
 * 写成一个常量，避免各处散落 0.14 / 0.16 / 0.19 对不齐导致悬空或陷地。
 */
const GROUND_Y = 0.16

/**
 * 昆虫的行为脚本：决定它「正在做什么」以及配套道具。
 *   nectar  采蜜：悬停在花丛上方小幅盘旋，周期性俯冲吸蜜（蜜蜂 / 蝴蝶）
 *   carry   搬运：围着食物碎屑缓慢挪动（蚂蚁）
 *   perch   停歇：趴在叶子 / 倒木上（毛毛虫 / 瓢虫 / 甲虫 / 锹甲）
 *   web     结网：守在蛛网中心（蜘蛛）
 *   grass   草丛活动（蚱蜢）
 *
 * baseY 都是「已经算好道具表面高度」之后的落点：
 *   叶子面 ≈ GROUND_Y + 0.07×1.3，倒木顶 ≈ GROUND_Y + 0.48×1.15，
 * 所以虫不会陷进叶子或倒木里，也不会悬在半空。
 */
function insectBehaviorOf(item) {
  const id = item.id
  if (id === 'bee' || id === 'butterfly' || id === 'monarch') {
    // 花丛主花顶在 y≈1.8。悬停高度压得比较低，是因为园区机位是斜俯视：
    // 悬得太高会因视差在画面上「飘」到花丛旁边，看起来不像在采蜜。
    return { kind: 'nectar', prop: 'flower', propScale: 1.35, baseY: 1.95, dipY: 0.45 }
  }
  if (id === 'ant') {
    // 蚂蚁搬家：从洞口沿路径把食物搬回巢，参照 ant_move 场景的做法
    return { kind: 'march', prop: 'food', propScale: 1.55, baseY: GROUND_Y + 0.02 }
  }
  if (id === 'caterpillar' || id === 'ladybug') {
    // 叶子往侧面挪一点，让叶子从虫子身下露出来，不然绿虫趴绿叶子看不出在叶子上
    return { kind: 'perch', prop: 'leaf', propScale: 1.3, baseY: GROUND_Y + 0.07 * 1.3, propOffset: [0.22, -0.1] }
  }
  if (id === 'beetle' || id === 'stag') {
    // 倒木半径 0.24、缩放 1.15 → 顶面离地 0.48×1.15，再加上地面基准
    return { kind: 'perch', prop: 'log', propScale: 1.15, baseY: GROUND_Y + 0.48 * 1.15 }
  }
  if (id === 'spider') return { kind: 'web', prop: 'web', propScale: 1.0, baseY: GROUND_Y + 0.04 }
  if (id === 'grasshopper') {
    // 草丛放在蚱蜢斜后方，别把蚱蜢整个挡住
    return { kind: 'grass', prop: 'grass', propScale: 1.0, baseY: GROUND_Y + 0.02, propOffset: [-0.68, -0.28] }
  }
  // 蜻蜓等：保持原来的空中盘旋
  return { kind: 'hover', prop: null }
}

/**
 * 按行为类型造道具。花色用自然界常见的暖色（粉 / 黄 / 白），不跟昆虫主色走，
 * 否则蓝色闪蝶配蓝花会很怪。
 */
function buildInsectProp(kind, item, scale = 1.3) {
  let prop = null
  if (kind === 'flower') {
    const petals = ['#ff8fb0', '#ffd166', '#f7f0e0']
    const petal = petals[hashSeed(item.id) % petals.length]
    prop = flowerClusterProp(petal, '#ffb340')
  } else if (kind === 'food') {
    prop = foodCrumbProp()
  } else if (kind === 'leaf') {
    // 瓢虫停在偏亮的嫩叶上，毛毛虫啃的是偏黄的成熟叶，避免两只虫道具一模一样
    prop = leafProp(item.id === 'ladybug' ? '#6fb345' : '#a8c94a')
  } else if (kind === 'log') {
    prop = logProp()
  } else if (kind === 'web') {
    // 园区机位偏俯视，竖直的圆网会被看成一条线，所以做成贴地的片状网
    prop = webProp(0.95)
  } else if (kind === 'grass') {
    prop = grassTuftProp(item.color || '#7fb03a')
  }
  if (prop) prop.scale.setScalar(scale)
  return prop
}

/**
 * 蚂蚁搬家：参照 ant_move_sonnet.html 的做法——
 * 在洞口和食物堆之间拉一条曲线，一群蚂蚁沿曲线往返；往巢里走时背着蚁卵 / 种子 / 叶片 / 面包屑，
 * 空手返回食物堆再取一件。
 *
 * 和参考实现的差异：园区是静态场景、没有「旧巢 / 新巢」两处剧情，
 * 所以固定成「洞口 ↔ 食物堆」的循环，并且蚂蚁数量压到 8 只，避免几十只小方块糊成一片。
 */
function buildAntMarch(scene, { mainMesh, spot, scale, item, index, hit, shadow, poly }) {
  // 队列长度要和蚂蚁体长匹配：间距小于体长就会首尾叠在一起，看不出是「排队」
  const COUNT = 6
  // 洞口方向按物种 id 定，保证每次进场位置一致（不会每帧抖）
  const baseAng = ((hashSeed(`${item.id}-${index}`) % 360) * Math.PI) / 180
  // 洞口朝展区质心方向摆：食物堆常常已经贴边，朝外放会掉进水塘或围栏外
  let ang = baseAng
  if (poly && poly.length) {
    let cx = 0
    let cz = 0
    for (const [x, z] of poly) { cx += x; cz += z }
    cx /= poly.length
    cz /= poly.length
    if (Math.hypot(cx - spot.x, cz - spot.z) > 0.5) ang = Math.atan2(cz - spot.z, cx - spot.x)
  }
  // 距离从远到近试，保证洞口落在围栏内且离边线有余量
  let dist = 4.2
  let nestX = spot.x + Math.cos(ang) * dist
  let nestZ = spot.z + Math.sin(ang) * dist
  if (poly) {
    for (let k = 0; k < 5; k += 1) {
      nestX = spot.x + Math.cos(ang) * dist
      nestZ = spot.z + Math.sin(ang) * dist
      if (pointInPolygon(nestX, nestZ, poly) && distanceToEdge(nestX, nestZ, poly) > 1.4) break
      dist -= 0.7
    }
  }

  const nest = antNestProp()
  nest.position.set(nestX, GROUND_Y - 0.02, nestZ)
  nest.rotation.y = ang
  nest.traverse((o) => { o.userData.fromCreatureCache = true })
  scene.occupants.add(nest)

  // 蚁洞是独立入口：点它进入剖面巢穴场景，不是打开蚂蚁详情
  const nestHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  )
  nestHit.position.set(nestX, GROUND_Y + 0.32, nestZ)
  nestHit.userData = { kind: 'zooanthill', id: 'ant-nest' }
  scene.occupants.add(nestHit)

  // 路径中间带一点横向摆动，避免蚂蚁走成一条笔直的线
  const dirX = Math.cos(ang)
  const dirZ = Math.sin(ang)
  // 两端各留出半个道具的距离：起点停在洞口外沿，终点停在食物堆边缘，
  // 否则蚂蚁会走进洞里或插进食物块中间
  const startX = nestX - dirX * 0.5
  const startZ = nestZ - dirZ * 0.5
  const endX = spot.x + dirX * 0.45
  const endZ = spot.z + dirZ * 0.45
  const mid = new THREE.Vector3(
    (startX + endX) / 2 + Math.cos(ang + 1.5) * 0.85,
    GROUND_Y,
    (startZ + endZ) / 2 + Math.sin(ang + 1.5) * 0.85
  )
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(startX, GROUND_Y, startZ),
    mid,
    new THREE.Vector3(endX, GROUND_Y, endZ)
  ], false, 'centripetal')
  const curveLen = Math.max(0.001, curve.getLength())

  const marchers = []
  for (let i = 0; i < COUNT; i += 1) {
    let mesh = mainMesh
    if (i > 0) {
      mesh = critter('ant', item.color, 'ant', 1.0)
      mesh.scale.setScalar(scale * instanceVariation("ant-crew", index * 6 + i).scale)
      mesh.traverse((o) => { o.userData.fromCreatureCache = true })
      scene.occupants.add(mesh)
    }
    // 四件搬运物挂在模型前方（+z 是蚂蚁朝向），同一时刻只显示一件
    const items = []
    for (let k = 0; k < 4; k += 1) {
      const cargo = antCarryProp(k)
      // 局部坐标：+z 朝前、y 在背上，蚂蚁模型归一化后高 1、长约 3.5
      cargo.position.set(0, 0.9, 1.5)
      cargo.visible = false
      mesh.add(cargo)
      items.push(cargo)
    }
    // 每只蚂蚁都给命中体：蚁群在移动，只靠一只主蚂蚁的命中球根本点不中。
    // 命中体统一指向同一个昆虫 id，点哪只都打开同一份详情。
    let antHit = hit
    if (i > 0) {
      antHit = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 8, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      )
      antHit.userData = { kind: 'zooinsect', id: item.id }
      scene.occupants.add(antHit)
    }
    marchers.push({
      mesh,
      hit: antHit,
      // 沿路径的进度错开，整队蚂蚁才会拉开间距而不是叠在一起
      s: i / COUNT,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 0.42 + (i % 3) * 0.07,
      seed: i * 1.7,
      carry: -1,
      items
    })
  }

  return { marchers, curve, curveLen, nest, nestHit, hit, shadow }
}

/**
 * 少数物种的 size 字段只有体重或无法换算的描述（如「多样」「触手可伸展 30 m」），
 * 解析不出可用尺寸，这里直接给成年个体的肩高/体长（米）。
 * 不填会落到兜底 1.1m，导致狮子、棕熊比大象还大。
 */
const SIZE_OVERRIDES = {
  'african-lion': 1.2, // 雄狮肩高约 1.2m
  'european-brown-bear': 1.05, // 棕熊肩高约 1.0–1.3m
  'grizzly-bear': 1.05,
  'american-bison': 1.6, // 美洲野牛肩高约 1.5–2.0m
  'polar-bear': 1.35, // 北极熊肩高约 1.2–1.6m
  'amur-tiger': 1.05, // 原文是「体长 3.7m 含尾」，含尾长度不能当肩高
  'bengal-tiger': 1.05,
  'mountain-lion': 0.7, // 「体长 2.75m」含尾，肩高实际约 0.7m
  'giant-anteater': 0.6, // 「体长 2.4m」含尾，肩高实际约 0.6m
  'coral-reef-fish': 0.3, // 鱼群按单尾体长算
  'portuguese-man-o-war': 0.35 // 僧帽水母伞体很小，30m 是触手
}

/**
 * 翼展型 / 扁长型动物（极扁模型）：曲线输出的是「站立高度」，但蝠鲼厚度只有半米、
 * 尼罗鳄贴地爬行，用高度描述它们没有意义，模型也改成按最大跨度归一化（boxCreatures 的 fit:'span'）。
 * 这里直接给目标跨度（世界单位），按同展区物种标定：大白鲨体长约 12.5、鲸鲨 19.8、蓝鲸 27.3、
 * 非洲象体长约 6.1、孟加拉虎约 1.9。
 */
const SPAN_TARGETS = {
  'manta-ray': 13, // 真实翼展 9m，取略大于大白鲨，保留「巨大扁平剪影」的观感
  'manta-ray-ind': 7.2, // 真实翼展 5m，与巨蝠鲼保持 9:5 的真实比例
  'nile-croc': 3.4 // 真实体长 4.5m，按园区体长类标定取 3.4，短于非洲象、长于虎
}

/**
 * 把 habitats.js 的 size 字段解析成「米 + 测量维度」。
 * 维度决定怎么折算成模型高度：身高/肩高直接可用，翼展要打折，体长是长度不是高度。
 */
function parseSize(sizeText) {
  const text = String(sizeText || '')
  if (!text || /体重|kg|千克|多样/.test(text)) return null
  // 单位换算：mm < cm < m。昆虫数据是毫米（如「5–8 mm」），
  // 早期只判断 cm，导致 5–8mm 被当成 6.5 米，比例系统失真。
  const unit = /\bmm\b/.test(text) ? 0.001 : /\bcm\b/.test(text) ? 0.01 : 1
  let axis = 'length'
  if (/翼展/.test(text)) axis = 'wingspan'
  else if (/身高|肩高|站高/.test(text)) axis = 'height'
  const range = text.match(/([0-9]+(?:\.[0-9]+)?)\s*[–~〜-]\s*([0-9]+(?:\.[0-9]+)?)/)
  let meters = 0
  if (range) {
    meters = ((parseFloat(range[1]) + parseFloat(range[2])) / 2) * unit
  } else {
    const single = text.match(/([0-9]+(?:\.[0-9]+)?)/)
    if (single) meters = parseFloat(single[1]) * unit
  }
  if (!meters || meters <= 0) return null
  return { meters, axis }
}

/**
 * 各维度折算成「站立高度」的系数。
 * 模型会被归一化到目标高度，所以「体长」直接当高度会把虎、鳄鱼拉得过高；
 * 四足动物体长通常含尾，取 0.5 更接近肩高。翼展约为站高的 2.2 倍，取 0.45。
 */
const AXIS_TO_HEIGHT = { height: 1, length: 0.5, wingspan: 0.45 }

/**
 * 真实尺寸（米）→ 场景目标高度（米）。
 * 用对数压缩而不是平方根：平方根在中段压得太狠，导致狮子和大象几乎一样大；
 * 对数既能保住小动物的区分度（蛙 < 兔 < 狐），又不会让 30m 的鲸鱼撑爆场景。
 */
const SIZE_CURVE = {
  land: { base: 0.42, k: 0.09, min: 0.26, max: 2.4 },
  // 海洋展区是独立区域，鲸类可以更夸张一点，但不宜整体放大，否则海獭会比熊猫大
  ocean: { base: 0.5, k: 0.09, min: 0.28, max: 3.6 }
}

function sizeToSceneHeight(meters, isOcean = false) {
  const cfg = isOcean ? SIZE_CURVE.ocean : SIZE_CURVE.land
  if (!meters || meters <= 0) return 1.1
  const h = cfg.base * Math.log(1 + meters / cfg.k)
  return Math.max(cfg.min, Math.min(cfg.max, h))
}

/**
 * 海洋展区里混着北极熊、驯鹿、北极狼这类陆生兽类，不能整区按水生曲线放大，
 * 否则驯鹿会比大象还高。四足和鸟类一律走陆地曲线。
 */
const LAND_SHAPES = new Set(['quad', 'bird', 'tall', 'snake'])

/** 物种 id → 场景目标高度。翼展型走跨度表，其余覆盖表优先，其次按文字描述换算。 */
function animalSceneHeight(animal, isOcean = false) {
  // 翼展型的目标值是「跨度」，先折算成 critter 需要的归一化基准
  const span = SPAN_TARGETS[animal.id]
  if (span) return span / ANIMAL_BASE_SCALE
  const aquatic = isOcean && !LAND_SHAPES.has(animal.shape)
  const override = SIZE_OVERRIDES[animal.id]
  if (override) return sizeToSceneHeight(override, aquatic)
  const parsed = parseSize(animal.size)
  if (!parsed) return sizeToSceneHeight(0, aquatic)
  const meters = parsed.meters * (AXIS_TO_HEIGHT[parsed.axis] ?? 1)
  return sizeToSceneHeight(meters, aquatic)
}

function hashSeed(text) {
  let h = 7
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 100003
  return h
}

/**
 * 同一物种的个体差异：稳定 hash 保证每次进园看到的是同一只，不会闪烁。
 * scale 控制在 ±4%，只打破复制感，不改变等比体型体系。
 */
function instanceVariation(key, index = 0) {
  const unit = (hashSeed(`${key}:${index}`) % 1000) / 1000
  return {
    scale: 1 + (unit - 0.5) * 0.08,
    phase: unit * Math.PI * 2
  }
}

/**
 * 把物种列表展开成密铺实例池：每个物种复制 copies 份。
 * 第一份沿用原始 id（深链 ?animal=xxx 仍能命中），副本用 id#n 保证点击能精确聚焦到那一只。
 * showLabel 只给每类第一份，避免满屏重复标签；baseId 始终是原始物种 id，供详情/图鉴使用。
 */
function fillPool(list, copies = 1) {
  const pool = []
  list.forEach((item) => {
    const n = Math.max(1, copies)
    for (let c = 0; c < n; c += 1) {
      pool.push({
        source: item,
        id: c === 0 ? item.id : `${item.id}#${c}`,
        baseId: item.id,
        showLabel: c === 0
      })
    }
  })
  return pool
}

/** 轮廓采样失败时的兜底摆位（网格）。 */
function fallbackSpot(index, count) {
  const cols = Math.min(Math.max(2, Math.ceil(Math.sqrt(count))), 4)
  return {
    x: ((index % cols) - (cols - 1) / 2) * (ZONE_SPAN / 10),
    z: (Math.floor(index / cols) - Math.ceil(count / cols) / 2 + 0.5) * (ZONE_SPAN / 8)
  }
}

/**
 * 地形避让圆：园区里的山体/树林按园区缩放换算到撒点坐标系，
 * 再加一点身体余量，避免动物贴着山脚被岩石挡住半个身子。
 */
function terrainAvoid(zone, zoneScale, clearance = 0.9) {
  const blocks = zone?.userData?.terrainBlocks || []
  return blocks.map((b) => ({
    x: b.x * zoneScale,
    z: b.z * zoneScale,
    r: b.r * zoneScale + clearance
  }))
}

/**
 * 兜底摆位/贴动物摆的植物也可能落进地形里，把点沿半径推到圆外。
 * 推出后若跑到轮廓外，就保留原位（宁可贴山也别掉出园区）。
 */
function pushOutOfTerrain(spot, avoid, poly) {
  if (!spot || !avoid.length) return spot
  const out = { ...spot }
  for (let round = 0; round < 4; round += 1) {
    const hit = avoid.find((c) => Math.hypot(c.x - out.x, c.z - out.z) < c.r)
    if (!hit) break
    const dx = out.x - hit.x
    const dz = out.z - hit.z
    const len = Math.hypot(dx, dz) || 1
    const nx = hit.x + (dx / len) * (hit.r + 0.05)
    const nz = hit.z + (dz / len) * (hit.r + 0.05)
    if (poly && !pointInPolygon(nx, nz, poly)) break
    out.x = nx
    out.z = nz
  }
  return out
}

/**
 * 植物挨着某只动物摆：一棵树旁边站一两只动物，比「动物区 + 植物区」更像一片生境。
 * 找不到合适位置（出界或贴边）就返回 null，交给网格兜底。
 */
function plantSpotFor(poly, animalSpots, item, index, total) {
  if (!poly || !animalSpots.length) return null
  const host = animalSpots[Math.floor((index * animalSpots.length) / Math.max(1, total))] || animalSpots[0]
  const base = (hashSeed(item.id) % 360) * (Math.PI / 180)
  for (const dist of [4.2, 5.6, 3.2]) {
    for (const turn of [0, Math.PI, Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
      const angle = base + turn
      const x = host.x + Math.cos(angle) * dist
      const z = host.z + Math.sin(angle) * dist
      if (!pointInPolygon(x, z, poly)) continue
      if (distanceToEdge(x, z, poly) < 2.4) continue
      return { x, z }
    }
  }
  return null
}

function skyTexture() {
  const c = document.createElement('canvas')
  c.width = 8
  c.height = 256
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0, '#6db9e8')
  g.addColorStop(0.52, '#a9dcf5')
  g.addColorStop(1, '#e8f8ff')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 8, 256)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** 月亮外圈的柔光贴图。 */
function glowTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62)
  g.addColorStop(0, 'rgba(255,250,220,0.85)')
  g.addColorStop(0.45, 'rgba(255,246,200,0.28)')
  g.addColorStop(1, 'rgba(255,246,200,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** 夜里的月亮。挂在天空，点它进入夜间观察。 */
function buildMoon() {
  const group = new THREE.Group()
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 20, 16),
    new THREE.MeshBasicMaterial({ color: '#f6f1d8', fog: false })
  )
  body.userData.isMoonBody = true
  group.add(body)

  // 几块略暗的环形山，让月亮不是一个纯色圆饼
  const craterMat = new THREE.MeshBasicMaterial({ color: '#ded7ba', fog: false })
  const craters = [
    [-1.6, 1.1, 2.0, 1.5],
    [1.4, -1.3, 2.4, 1.1],
    [0.4, 2.1, 3.4, 0.9]
  ]
  for (const [x, y, z, r] of craters) {
    const crater = new THREE.Mesh(new THREE.CircleGeometry(r, 10), craterMat)
    crater.position.set(x, y, z)
    crater.lookAt(x * 3, y * 3, z * 3)
    group.add(crater)
  }

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(),
    transparent: true,
    depthWrite: false,
    fog: false
  }))
  glow.scale.set(30, 30, 1)
  group.add(glow)
  return group
}

const LABEL_KIND = {
  animal: 'zooanimal',
  plant: 'zooplant',
  snake: 'zoosnake',
  landmark: 'zoolandmark',
  anthill: 'zooanthill'
}

/** 夜行动物：夜里不睡，其余物种在夜间观察时停止动作。 */
function isNocturnal(meta) {
  return /夜行|夜间|晨昏/.test(meta?.activity || '')
}

const _fwd = new THREE.Vector3()
// 月亮固定在画面右上方的天空位置：园区视角会低头看地面，世界坐标里的「正上方」会跑到画面外，
// 按屏幕锚点投影才能保证任何视角都看得到、点得到。
const MOON_NDC = new THREE.Vector2(0.7, 0.82)

export class ZooScene {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas
    this.onSelect = hooks.onSelect || null
    this.onLabels = hooks.onLabels || null
    this.mode = 'overview'
    this.focusedId = null
    this.zoneId = null
    this.reduced = false
    this.hour = 14
    this.flight = null
    this.disposed = false
    this.entries = []
    this.zones = new Map()
    // 园区场景分类：all / animal / plant / landmark / snake
    this.filter = 'all'
    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
  }

  init() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    this.renderer.setClearColor(0x87ceeb, 1)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    this.scene = new THREE.Scene()
    // 窄屏全景会把相机拉到 120+ 单位，雾的起止距离要跟着推远，否则整个园区被糊白
    this.scene.fog = new THREE.Fog(0xcceeff, 100, 320)
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400)
    // 首帧就按视口比例取景，窄屏不会先看到一块被裁掉的园区再跳出来
    const initialFit = this.#fitCam()
    this.camera.position.copy(initialFit.pos)
    this.controls = new OrbitControls(this.camera, this.canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.06
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04
    this.controls.minDistance = 3
    this.controls.maxDistance = 190
    this.controls.target.copy(initialFit.target)
    this.controls.update()

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(220, 20, 14),
      new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, depthWrite: false, fog: false })
    )
    this.scene.add(sky)
    // 天空球贴图是白天渐变，夜里要乘一层深蓝，否则月亮在亮天空上完全看不出
    this.sky = sky

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x667755, 0.78)
    this.sun = new THREE.DirectionalLight(0xfff8e7, 1.0)
    this.sun.position.set(35, 55, 40)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    const d = 58
    this.sun.shadow.camera.left = -d
    this.sun.shadow.camera.right = d
    this.sun.shadow.camera.top = d
    this.sun.shadow.camera.bottom = -d
    this.sun.shadow.camera.near = 1
    this.sun.shadow.camera.far = 190
    this.sun.shadow.bias = -0.0006
    this.scene.add(this.hemi, this.sun)

    // 月亮只在夜里出现，跟着相机走，保证任何视角都看得到、点得到
    this.moon = buildMoon()
    this.moonBody = this.moon.children.find((child) => child.userData.isMoonBody)
    this.moon.visible = false
    this.scene.add(this.moon)

    // 夜间观察的手电：从相机位置打向视点
    this.torch = new THREE.SpotLight(0xfff2cf, 0, 0, Math.PI / 6.5, 0.5, 1.1)
    this.torch.position.set(0, 30, 40)
    this.scene.add(this.torch, this.torch.target)
    this.nightFocus = false

    this.palette = createZooPalette()
    this.#buildZoo()

    this.clock = new THREE.Clock()
    this.#resize()
    this.handleResize = () => this.#resize()
    window.addEventListener('resize', this.handleResize)
    this._down = (e) => { this.downAt = { x: e.clientX, y: e.clientY } }
    this._up = (e) => {
      if (!this.downAt) return
      const moved = Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y)
      this.downAt = null
      if (moved < 7) this.#pick(e)
    }
    this.canvas.addEventListener('pointerdown', this._down)
    this.canvas.addEventListener('pointerup', this._up)
    this.#loop()
  }

  #buildZoo() {
    const P = this.palette
    // 外圈草坪只比围栏多留一圈，避免远景大片空绿地
    const half = ZONE_SPAN / 2 + 8
    this.groundGroup = buildZooGround(P, half, half)
    this.scene.add(this.groundGroup)

    // 生物和地标挂在单独的组里，不跟着园区一起放大：
    // 园区变大、动物不变大，中间的空地才是「分散」。
    this.occupants = new THREE.Group()
    this.scene.add(this.occupants)

    for (const habitat of HABITATS) {
      const polar = POLAR_IDS.has(habitat.id)
      const arctic = habitat.id === 'arctic'
      const antarctica = habitat.id === 'antarctica'
      const zoneScale = arctic ? ARCTIC_ZONE_SCALE : antarctica ? ANTARCTIC_ZONE_SCALE : polar ? POLAR_ZONE_SCALE : ZONE_SCALE
      const zone = buildEnclosure(habitat, P, ZONE_SIZE)
      zone.position.set(0, 0, 0)
      zone.scale.setScalar(zoneScale)
      zone.visible = false
      this.scene.add(zone)

      // 摆位用的轮廓：和放大后的园区对齐
      const basePoly = zone.userData.poly
      const poly = basePoly ? basePoly.map(([x, z]) => [x * zoneScale, z * zoneScale]) : null
      // 极地密铺：margin 放大得比园区小，让同类个体铺满大区域和边角；间距倍率收窄避免全挤在中心
      // 北冰洋的动物要更分散：撒点最小间距再放大 1.5 倍
      const margin = (arctic || antarctica) ? 2.3 * ZONE_SCALE * 1.5 : polar ? 2.3 * ZONE_SCALE : 2.3 * SPREAD
      // 山体/树林的避让圆：撒动物、昆虫时不能站进地形块内部（否则孟加拉虎会埋进喜马拉雅山里）
      const avoid = terrainAvoid(zone, zoneScale)

      const occupants = []
      const push = (entry) => {
        this.entries.push(entry)
        occupants.push(entry)
        this.occupants.add(entry.mesh, entry.hit)
        // 接地阴影和动物同属未缩放的 occupants，位置不会再被 zone 放大一次
        if (entry.shadow) this.occupants.add(entry.shadow)
      }

      // 动物：轮廓内撒开，按真实体型决定模型高度。
      // 极地园区按物种复制多份（fillPool），让企鹅群/北极熊群铺满放大后的整片区域。
      const isOcean = habitat.kind === 'ocean'
      const animalPool = fillPool(habitat.animals, arctic ? ARCTIC_COPIES.animal : antarctica ? ANTARCTIC_COPIES.animal : polar ? POLAR_COPIES.animal : 1)
      const animalSpots = poly
        ? scatterInside(poly, animalPool.length, {
          margin,
          minEdge: polar ? 1.2 * ZONE_SCALE : 1.9 * ZONE_SCALE,
          avoid,
          seed: hashSeed(habitat.id)
        }).map((spot) => pushOutOfTerrain(spot, avoid, poly))
        : []
      animalPool.forEach((slot, index) => {
        const animal = slot.source
        const targetHeight = animalSceneHeight(animal, isOcean)
        const variation = instanceVariation(animal.id, index)
        const mesh = critter(animal.shape, animal.color, animal.id, targetHeight)
        const baseScale = ANIMAL_BASE_SCALE * (arctic ? ARCTIC_ANIMAL_SCALE : antarctica ? ANTARCTIC_ANIMAL_SCALE : polar ? POLAR_ANIMAL_SCALE : 1) * variation.scale
        mesh.scale.setScalar(baseScale)
        // 翼展型模型极扁：标签、阴影、点击热区都要按真实厚度算，
        // 否则标签会飘到半空、热区球心高到点不中。
        // 以模型自身的归一化方式为准（userData.fitSpan），不单靠 SPAN_TARGETS 表，
        // 避免表里配了但模型没走 span 分支时把尺寸算飞。
        const isSpan = mesh.userData.fitSpan === true
        const worldSpan = targetHeight * baseScale
        const worldHeight = isSpan ? worldSpan / (mesh.userData.aspect || 2) : worldSpan
        const spot = animalSpots[index] || fallbackSpot(index, animalPool.length)
        // 海洋动物略微下沉，更像在水里游动
        mesh.position.set(spot.x, isOcean ? 0.45 : 0.16, spot.z)
        mesh.rotation.y = 0.35 + variation.phase * 0.16
        mesh.traverse((o) => { o.userData.fromCreatureCache = true })
        // 脚下的软阴影：半径跟着体型走，大动物影子大。
        // 必须挂在 occupants（未缩放）而不是 zone（scale=1.8），否则位置和大小都会被二次放大。
        const shadowRadius = isSpan
          ? worldSpan * 0.55 * 0.85
          : Math.max(0.5, targetHeight * 0.72) * baseScale * 0.85
        const shadow = contactShadow(shadowRadius)
        shadow.position.set(spot.x, (isOcean ? 0.45 : 0.16) + 0.03, spot.z)
        mesh.userData.contactShadow = shadow
        // 翼展型的热区按跨度撑开（否则只有中间一小块可点），球心则贴着身体
        const hitRadius = isSpan ? worldSpan * 0.55 : Math.max(0.45, targetHeight * 0.55) * baseScale
        const hitY = isSpan ? Math.max(0.55, worldHeight * 0.6) : Math.max(0.55, targetHeight * 0.55) * baseScale
        const hit = new THREE.Mesh(
          new THREE.SphereGeometry(hitRadius, 8, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        )
        hit.position.set(spot.x, hitY, spot.z)
        hit.userData = { kind: 'zooanimal', id: slot.id, baseId: slot.baseId }
        push({
          id: slot.id,
          baseId: slot.baseId,
          showLabel: slot.showLabel,
          kind: 'animal',
          meta: { type: 'animal', ...animal, id: slot.baseId, habitatId: habitat.id, habitatName: habitat.name },
          mesh,
          hit,
          shadow,
          zone,
          habitatId: habitat.id,
          local: new THREE.Vector3(spot.x, hitY, spot.z),
          phase: variation.phase,
          labelOffset: (isSpan ? worldHeight : worldSpan) + 0.35,
          // 世界坐标下的实际高度，聚焦时据此决定机位远近
          height: worldSpan
        })
      })

      // 园区昆虫：飞行的（蝴蝶/蜻蜓/蜜蜂）悬空盘旋，爬行的（甲虫/瓢虫/毛毛虫/蚱蜢/蚂蚁）贴地活动。
      // 复用 animal 的点击 / 详情 / 标签路径，只在 meta 上带 insect 标记区分动画。
      const insectPool = fillPool(insectsForZone(habitat.id, habitat.name), arctic ? ARCTIC_COPIES.insect : antarctica ? ANTARCTIC_COPIES.insect : polar ? POLAR_COPIES.insect : 1)
      const insectSpots = poly
        ? scatterInside(poly, Math.max(insectPool.length, 1), {
          margin: polar ? 2.6 * ZONE_SCALE : 2.6 * SPREAD,
          minEdge: polar ? 1.6 * ZONE_SCALE : 2.2 * ZONE_SCALE,
          maxEdge: polar ? Infinity : 7.4 * ZONE_SCALE,
          avoid,
          seed: hashSeed(habitat.id) + 911
        }).map((spot) => pushOutOfTerrain(spot, avoid, poly))
        : []
      insectPool.forEach((slot, index) => {
        const item = slot.source
        const mesh = critter(item.shape, item.color, item.id, 1.0)
        const flying = item.insect === 'fly'
        const variation = instanceVariation(item.id, index)
        // 体型：昆虫要明显小于小型动物（赤狐 0.75、雪兔 0.6）。
        // 早先给到 1.0 / 0.82，结果蚂蚁比黑背胡狼还长一倍，整群蚂蚁像一堆大虫子。
        // 蚂蚁模型扁长（体长约为高度的 3.5 倍），同样高度下比别的虫显大，单独再压一档。
        const scale = (flying ? 0.45 : item.id === 'ant' ? 0.18 : 0.35) * variation.scale
        mesh.scale.setScalar(scale)
        const spot = insectSpots[index] || fallbackSpot(index + 2, insectPool.length + 2)

        // 行为道具：让昆虫「在做对应的事」——蜜蜂/蝴蝶有花丛可采，
        // 蚂蚁把食物碎屑搬回巢，毛毛虫/瓢虫趴在叶子上，蚱蜢在草丛，甲虫在倒木，蜘蛛在网心。
        const behavior = insectBehaviorOf(item)
        let prop = null
        if (behavior.prop) {
          prop = buildInsectProp(behavior.prop, item, behavior.propScale ?? 1.3)
          if (prop) {
            // 道具自身都是「底面贴 y=0」建模的，所以直接放到地面基准上即可
            const [ox, oz] = behavior.propOffset || [0, 0]
            prop.position.set(spot.x + ox, GROUND_Y - 0.02, spot.z + oz)
            prop.rotation.y = index * 0.7
            prop.traverse((o) => { o.userData.fromCreatureCache = true })
            this.occupants.add(prop)
          }
        }

        const baseY = behavior.baseY ?? (flying ? 1.9 : GROUND_Y)
        mesh.position.set(spot.x, baseY, spot.z)
        mesh.rotation.y = index * 1.3 + variation.phase * 0.2
        mesh.traverse((o) => { o.userData.fromCreatureCache = true })

        // 飞行的昆虫不落地，不给投影；爬行的统一贴在地面上
        const shadow = flying ? null : contactShadow(behavior.kind === 'march' ? 0.28 : 0.4)
        if (shadow) {
          shadow.position.set(spot.x, GROUND_Y + 0.03, spot.z)
          mesh.userData.contactShadow = shadow
        }
        const hitRadius = behavior.kind === 'march' ? 0.42 : 0.62
        const hitY = baseY + scale * 0.5
        const hit = new THREE.Mesh(
          new THREE.SphereGeometry(hitRadius, 8, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        )
        hit.position.set(spot.x, hitY, spot.z)
        hit.userData = { kind: 'zooinsect', id: slot.id, baseId: slot.baseId }

        // 蚂蚁搬家：洞口 ↔ 食物堆之间往返，参照 ant_move_sonnet.html。
        // 放在 hit 之后建，蚁群才能把命中球一起接管（蚂蚁在动，固定命中点会点不中）。
        const march = behavior.kind === 'march'
          ? buildAntMarch(this, { mainMesh: mesh, spot, scale, item, index, hit, shadow, poly })
          : null

        push({
          id: slot.id,
          baseId: slot.baseId,
          showLabel: slot.showLabel,
          kind: 'animal',
          meta: { type: 'animal', ...item, id: slot.baseId, habitatId: habitat.id, habitatName: habitat.name },
          mesh,
          hit,
          shadow,
          zone,
          habitatId: habitat.id,
          local: new THREE.Vector3(spot.x, hitY, spot.z),
          phase: variation.phase,
          // 蚂蚁的标签要抬得更高：它站的位置是圆环边，标签压下来正好盖住中间的食物堆
          labelOffset: baseY + scale * (behavior.kind === 'march' ? 1.9 : 1.25),
          height: scale * 1.6,
          prop,
          march,
          // 行为：nectar 采蜜 / march 蚂蚁搬家 / perch 停歇 / web 守网 / grass 草丛 / hover 盘旋
          insect: {
            flying,
            cx: spot.x,
            cz: spot.z,
            baseY,
            phase: index * 1.7 + variation.phase,
            radius: flying ? 0.85 : 0,
            kind: behavior.kind,
            dipY: behavior.dipY || 0
          }
        })
      })

      // 植物：普通园区贴着动物摆，树旁站一两只动物更像一片生境；
      // 极地园区复制多份并独立撒点，和动物一起铺满放大后的整片区域（含边角）。
      const plantPool = fillPool(PLANTS_BY_REGION[habitat.id] || [], arctic ? ARCTIC_COPIES.plant : antarctica ? ANTARCTIC_COPIES.plant : polar ? POLAR_COPIES.plant : 1)
      const plantSpots = polar && poly
        ? scatterInside(poly, plantPool.length, {
          margin: 2.0 * ZONE_SCALE, minEdge: 0.9 * ZONE_SCALE, seed: hashSeed(habitat.id) + 311
        })
        : []
      const plantScale = arctic ? ARCTIC_PLANT_SCALE : antarctica ? ANTARCTIC_PLANT_SCALE : PLANT_SCALE
      plantPool.forEach((slot, index) => {
        const item = slot.source
        const mesh = plantModel(item.form, item.color)
        mesh.scale.setScalar(plantScale)
        const spot = pushOutOfTerrain((polar && plantSpots[index])
          || plantSpotFor(poly, animalSpots, item, index, plantPool.length)
          || fallbackSpot(index, plantPool.length), avoid, poly)
        mesh.position.set(spot.x, 0.14, spot.z)
        mesh.rotation.y = index * 0.9
        const hit = new THREE.Mesh(
          new THREE.SphereGeometry(0.85 * plantScale, 8, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        )
        hit.position.set(spot.x, 1.0 * plantScale, spot.z)
        hit.userData = { kind: 'zooplant', id: slot.id, baseId: slot.baseId }
        push({
          id: slot.id,
          baseId: slot.baseId,
          showLabel: slot.showLabel,
          kind: 'plant',
          meta: { type: 'plant', ...item, id: slot.baseId, habitatId: habitat.id, habitatName: habitat.name },
          mesh,
          hit,
          zone,
          habitatId: habitat.id,
          local: new THREE.Vector3(spot.x, 1.0 * plantScale, spot.z)
        })
      })

      // 蛇：园区里的蛇就是蛇族图鉴的入口。按分布放在对应区域，贴着地面爬。
      const snakes = snakesForZone(habitat.id)
      const snakeSpots = poly
        ? scatterInside(poly, snakes.length, {
          margin: 2.4 * ZONE_SCALE, minEdge: 1.3 * ZONE_SCALE, maxEdge: 6.4 * ZONE_SCALE,
          seed: hashSeed(habitat.id) + 137
        })
        : []
      snakes.forEach((spec, index) => {
        const mesh = buildAtlasSnake(spec)
        mesh.scale.setScalar(SNAKE_SCALE)
        const spot = snakeSpots[index] || fallbackSpot(index, snakes.length)
        mesh.position.set(spot.x, 0.02, spot.z)
        mesh.rotation.y = index * 1.1
        const hit = new THREE.Mesh(
          new THREE.SphereGeometry(0.72 * SNAKE_SCALE, 8, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        )
        hit.position.set(spot.x, 0.34 * SNAKE_SCALE, spot.z)
        hit.userData = { kind: 'zoosnake', id: spec.id }
        push({
          id: spec.id,
          kind: 'snake',
          meta: { type: 'snake', ...spec, habitatId: habitat.id, habitatName: habitat.name },
          mesh,
          hit,
          zone,
          habitatId: habitat.id,
          local: new THREE.Vector3(spot.x, 0.34 * SNAKE_SCALE, spot.z)
        })
      })

      // 地标：探索模块的入口，沿围栏内侧等距摆放，不和动物抢位置
      const marks = landmarksFor(habitat.id)
      const markSpots = poly ? edgeSpots(poly, marks.length, 1.9 * ZONE_SCALE) : []
      marks.forEach((lm, index) => {
        const mesh = landmarkModel(lm.kind, {})
        mesh.scale.setScalar(LANDMARK_SCALE)
        const edgeSpot = markSpots[index] || fallbackSpot(index, marks.length)
        // 个别地标需要离开围栏边缘：spot 是世界坐标，且必须仍落在自己的区内
        const custom = lm.spot && (!poly || pointInPolygon(lm.spot[0], lm.spot[1], poly))
        const spot = custom ? { x: lm.spot[0], z: lm.spot[1] } : edgeSpot
        mesh.position.set(spot.x, 0.02, spot.z)
        // 蜂巢地标是一整棵树，比普通地标高得多：热区抬高放大，标签放到树冠上方
        const isHive = lm.kind === 'beehive'
        // 蜂巢树固定朝向：横枝朝相机（z+）伸出，蜂巢挂在枝头正对镜头；
        // 若沿用随机旋转，横枝会被转到背面、蜂巢缩在树冠后看不出"挂在树上"
        mesh.rotation.y = isHive ? Math.PI / 2 + 0.55 : (hashSeed(lm.id) % 63) / 10
        const hitY = (isHive ? 1.9 : 1.05) * LANDMARK_SCALE
        const hit = new THREE.Mesh(
          new THREE.SphereGeometry((isHive ? 1.65 : 1.0) * LANDMARK_SCALE, 8, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        )
        hit.position.set(spot.x, hitY, spot.z)
        hit.userData = { kind: 'zoolandmark', id: lm.id }
        push({
          id: lm.id,
          kind: 'landmark',
          meta: { type: 'landmark', ...lm, habitatId: habitat.id, habitatName: habitat.name },
          mesh,
          hit,
          hiveHit: isHive ? mesh.userData.hiveHit : undefined,
          beeHits: isHive ? mesh.userData.beeHits : undefined,
          zone,
          habitatId: habitat.id,
          labelOffset: isHive ? 2.8 * LANDMARK_SCALE : undefined,
          local: new THREE.Vector3(spot.x, hitY, spot.z)
        })
      })

      this.zones.set(habitat.id, { habitat, zone, occupants })
    }
  }

  /**
   * 昆虫「在做对应的事」：按行为类型驱动位置与朝向。
   *   nectar：绕花丛小幅盘旋，俯冲时下降吸蜜（蜜蜂 / 蝴蝶）
   *   march ：沿洞口到食物堆的路径往返搬运（蚂蚁）
   *   perch ：贴伏在道具上，只做轻微起伏（毛毛虫 / 瓢虫 / 甲虫 / 蜘蛛）
   *   grass ：草丛里小幅跳跃（蚱蜢）
   *   hover ：普通空中盘旋（蜻蜓）
   */
  #animateInsect(entry, bug, t, dt) {
    const mesh = entry.mesh
    const p = bug.phase
    if (bug.kind === 'nectar') {
      // 盘旋半径小，重心压在花丛上；周期性俯冲吸蜜
      const a = t * 0.6 + p
      const r = bug.radius * 0.7
      const dip = Math.max(0, Math.sin(t * 0.9 + p)) ** 2
      mesh.position.x = bug.cx + Math.cos(a) * r
      mesh.position.z = bug.cz + Math.sin(a) * r
      mesh.position.y = bug.baseY - dip * bug.dipY + Math.sin(t * 3.1 + p) * 0.06
      mesh.rotation.y = -a + Math.PI / 2
      // 俯冲时头略向下，像把口器探进花心
      mesh.rotation.x = dip * 0.28
    } else if (bug.kind === 'march') {
      // 蚂蚁搬家：沿「洞口 ↔ 食物堆」的曲线往返。
      // 往食物堆走时空手，折返时背上货物——这样队列里始终有负重和空手的交替，像真的在搬。
      const m = entry.march
      if (m) {
        for (let i = 0; i < m.marchers.length; i += 1) {
          const a = m.marchers[i]
          a.s += (a.dir * a.speed * dt) / m.curveLen
          if (a.s >= 1) {
            // 到食物堆：装货，掉头
            a.s = 1
            a.dir = -1
            a.carry = (i + Math.floor(t * 0.5)) % 4
            a.items.forEach((it, k) => { it.visible = k === a.carry })
          } else if (a.s <= 0) {
            // 到洞口：卸货，空手返回
            a.s = 0
            a.dir = 1
            a.carry = -1
            a.items.forEach((it) => { it.visible = false })
          }
          const p2 = m.curve.getPointAt(a.s)
          const tan = m.curve.getTangentAt(a.s)
          a.mesh.position.set(p2.x, GROUND_Y + 0.02, p2.z)
          // +z 是蚂蚁朝向，转身时整体翻转 180°
          a.mesh.rotation.y = Math.atan2(tan.x * a.dir, tan.z * a.dir)
          a.hit?.position.set(p2.x, GROUND_Y + 0.18, p2.z)
          // 主蚂蚁的模型动画外层已经调过，这里只补同伴
          if (i > 0) a.mesh.userData.animate?.(t, a.seed)
        }
        // 接地阴影跟着主蚂蚁走
        const lead = m.marchers[0].mesh.position
        if (m.shadow) m.shadow.position.set(lead.x, GROUND_Y + 0.03, lead.z)
      }
    } else if (bug.kind === 'web') {
      // 守在网心：极缓慢地左右转体巡视，几乎不动
      mesh.position.y = bug.baseY + Math.sin(t * 1.1 + p) * 0.015
      mesh.rotation.y = Math.sin(t * 0.32 + p) * 0.3
    } else if (bug.kind === 'perch') {
      // 趴在道具上：身体随呼吸轻起伏，朝向缓慢摆动
      mesh.position.y = bug.baseY + Math.sin(t * 1.6 + p) * 0.02
      mesh.rotation.y = Math.sin(t * 0.4 + p) * 0.25
    } else if (bug.kind === 'grass') {
      // 草丛里小幅跳跃：周期性离地
      const hop = Math.max(0, Math.sin(t * 1.3 + p))
      mesh.position.y = bug.baseY + hop * hop * 0.28
      mesh.rotation.y = Math.sin(t * 0.5 + p) * 0.4
    } else if (bug.flying) {
      // 蜻蜓等：原空中盘旋
      const a = t * 0.55 + p
      mesh.position.x = bug.cx + Math.cos(a) * bug.radius
      mesh.position.z = bug.cz + Math.sin(a) * bug.radius
      mesh.position.y = bug.baseY + Math.sin(t * 1.7 + p) * 0.18
      mesh.rotation.y = -a + Math.PI / 2
    }
    if (entry.hit) {
      entry.hit.position.set(mesh.position.x, mesh.position.y + 0.4, mesh.position.z)
    }
  }

  /**
   * 全景机位按视口宽高比自适应。
   * 桌面基准 1.5：园区铺满画面；窄屏按宽度比例拉远，否则 390px 手机上只能看到中间一小块。
   * 相机相对目标点等比后移，俯角保持不变。
   */
  #fitCam() {
    const parent = this.canvas?.parentElement
    const w = parent?.clientWidth || window.innerWidth
    const h = parent?.clientHeight || window.innerHeight
    const aspect = w / Math.max(1, h)
    const k = aspect < 1.5 ? Math.min(2.8, 1.5 / Math.max(0.32, aspect)) : 1
    const target = CAM.fit.target.clone()
    const pos = CAM.fit.pos.clone().sub(target).multiplyScalar(k).add(target)
    // 极地园区整体放大过，机位同步后移，让整片围栏和铺满的动植物都进画面
    if (POLAR_IDS.has(this.zoneId)) {
      const zoneScale = this.zoneId === 'arctic' ? ARCTIC_ZONE_SCALE : this.zoneId === 'antarctica' ? ANTARCTIC_ZONE_SCALE : POLAR_ZONE_SCALE
      const zoom = zoneScale / ZONE_SCALE
      pos.sub(target).multiplyScalar(zoom).add(target)
    }
    this._fitAspect = aspect
    return { pos, target }
  }

  #fly(pos, target, instant = false) {
    if (instant) {
      this.camera.position.copy(pos)
      this.controls.target.copy(target)
      this.controls.update()
      this.flight = null
      return
    }
    this.flight = {
      from: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
      to: pos.clone(),
      toTarget: target.clone(),
      t: 0
    }
  }

  /** 地理标牌只在园区视角显示，单品聚焦时会被相机放大挡住画面。 */
  #setGeoSprites(zone, visible) {
    zone?.traverse((obj) => {
      if (obj.userData?.isGeoSprite) obj.visible = visible
    })
  }

  /** 山体/树林等地形装饰：看整片园区时保留，聚焦单只动物时收起来避免遮挡。 */
  #setTerrain(zone, visible) {
    if (zone?.userData?.terrain) zone.userData.terrain.visible = visible
  }

  /** 当前园区内哪些展品可见：受分类筛选和聚焦状态共同控制。 */
  #entryVisible(entry) {
    if (entry.habitatId !== this.zoneId) return false
    // 昆虫筛选：只留带 insect 标记的展品（它们在 kind 上仍归属 animal，复用点击/详情）
    if (this.filter === 'insect') {
      if (!entry.insect) return false
    } else if (this.filter !== 'all' && entry.kind !== this.filter) return false
    if (this.mode === 'focus') return entry.id === this.focusedId
    return true
  }

  #applyEntryVisibility() {
    for (const entry of this.entries) {
      const on = this.#entryVisible(entry)
      entry.mesh.visible = on
      entry.hit.visible = on
      if (entry.shadow) entry.shadow.visible = on
      // 行为道具（花丛 / 食物 / 叶子…）跟着昆虫一起显隐
      if (entry.prop) entry.prop.visible = on
      // 蚁群和蚁洞属于同一个展品：聚焦时只留一只蚂蚁在走会很怪，整群一起显隐
      if (entry.march) {
        entry.march.nest.visible = on
        entry.march.nestHit.visible = on
        entry.march.marchers.forEach((a) => {
          a.mesh.visible = on
          if (a.hit) a.hit.visible = on
        })
      }
    }
  }

  /**
   * 切换园区内看到的场景类别：all / animal / plant / landmark / snake。
   * 只改可见性，不动镜头，方便对照同一片围栏里的不同内容。
   */
  setFilter(kind) {
    this.filter = kind || 'all'
    // 任何筛选（包括「全部」）都退出单体聚焦，否则用户会觉得筛选失效
    if (this.mode === 'focus') {
      this.mode = 'zone'
      this.focusedId = null
      const item = this.zones.get(this.zoneId)
      if (item) {
        this.#setGeoSprites(item.zone, true)
        this.#setTerrain(item.zone, true)
      }
    }
    this.#applyEntryVisibility()
  }

  /**
   * 一次只显示一片园区：其余 10 片围栏连里面的生物全部隐藏。
   * 园区被整体放大过，镜头直接框住这一片，动物才看得清、点得准。
   */
  showZone(habitatId, instant = false) {
    const item = this.zones.get(habitatId)
    if (!item) return false
    this.mode = 'zone'
    this.zoneId = habitatId
    this.focusedId = null
    for (const [id, zoneItem] of this.zones) {
      const on = id === habitatId
      zoneItem.zone.visible = on
      if (on) {
        this.#setGeoSprites(zoneItem.zone, true)
        this.#setTerrain(zoneItem.zone, true)
      }
    }
    this.#applyEntryVisibility()
    const fit = this.#fitCam()
    this.#fly(fit.pos, fit.target, instant)
    return true
  }

  /**
   * 「看全园区」：镜头退回整片围栏，园区里的动物全部露出来。
   * 已经没有「11 片一起鸟瞰」了，所以这里只是重框当前园区，不动面板。
   */
  showOverview(instant = false) {
    const id = this.zones.has(this.zoneId) ? this.zoneId : HABITATS[0].id
    return this.showZone(id, instant)
  }

  /** 从地球光球 / 左侧导航进入某个洲：只显示这个洲的园区。 */
  focusZone(habitatId) {
    if (!this.showZone(habitatId)) return
    this.onSelect?.({ type: 'habitat', ...this.zones.get(habitatId).habitat })
  }

  /** 点击动物或植物：只显示它和它所在的园区。instant 用于深链首屏直接到位。 */
  focusEntry(id, instant = false, kind = 'animal') {
    const entry = this.entries.find((item) => item.id === id && item.kind === kind)
    if (!entry) return
    // 深链首屏保持自然姿态，手动点击才触发互动动作
    if (!instant) entry.mesh.userData.trigger?.()
    this.mode = 'focus'
    this.focusedId = id
    this.zoneId = entry.habitatId
    for (const [zoneId, item] of this.zones) {
      const on = zoneId === entry.habitatId
      item.zone.visible = on
      // 聚焦单个物种时，地理标牌和放大后的山体树林都会挡住主体
      if (on) {
        this.#setGeoSprites(item.zone, false)
        this.#setTerrain(item.zone, false)
      }
    }
    for (const item of this.entries) {
      item.mesh.visible = item.id === id
      item.hit.visible = item.id === id
    }
    // 机位按模型实际包围盒算：不同物种高矮胖瘦差很多，写死距离会忽远忽近。
    // 视高 ≈ 0.828 × 距离（fov 45°），让主体占画面约 45%，横向也要放得下。
    entry.mesh.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(entry.mesh)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const aspect = this.camera.aspect || 1
    const distV = Math.max(1.2, size.y) / 0.5 / 0.828
    const distH = Math.max(1.2, Math.max(size.x, size.z)) / 0.68 / (0.828 * aspect)
    // 再留一点余量：右侧还有档案面板，主体偏左时才不会被压住
    // 昆虫翅/足比躯干宽很多，且带扇动动画，额外退远一点才能整只入镜
    const dist = Math.max(distV, distH, 3.2) * 1.14 * (entry.insect ? 1.5 : 1)
    // 机位以「侧面」为主：模型统一朝 +z，正对镜头时四足动物会被压缩成一个方箱，
    // 只有侧 3/4 才看得出体长、颈长和四肢比例（犀牛、河马、马科尤其明显）。
    // 偏角接近 75°，剩下的 15° 用来保留立体感——纯侧视会像一张剪影贴图。
    this.#fly(
      center.clone().add(new THREE.Vector3(dist * 0.93, dist * 0.29, dist * 0.24)),
      center.clone().add(new THREE.Vector3(0, -size.y * 0.04, 0)),
      instant
    )
    this.onSelect?.({ type: kind, ...entry.meta })
  }

  focusAnimal(id, instant = false) {
    this.focusEntry(id, instant, 'animal')
  }

  focusPlant(id, instant = false) {
    this.focusEntry(id, instant, 'plant')
  }

  /**
   * 点击地标：镜头推到地标前，但园区里的动物仍然留着。
   * 地标是模块入口，不是展品，所以不像聚焦动物那样把邻居都藏起来。
   */
  focusLandmark(id) {
    const entry = this.entries.find((item) => item.id === id && item.kind === 'landmark')
    if (!entry) return
    this.showZone(entry.habitatId)
    const world = entry.local.clone()
    this.#fly(
      world.clone().add(new THREE.Vector3(3.6, 3.4, 6.6)),
      world.clone().add(new THREE.Vector3(0, 0.8, 0))
    )
  }

  /** 图鉴里选动物时也走同一套聚焦逻辑。 */
  selectAnimal(id) {
    this.focusAnimal(id)
  }

  #pick(event) {
    const rect = this.canvas.getBoundingClientRect()
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.camera)
    if (this.moon?.visible && this.moonBody) {
      const moonHit = this.raycaster.intersectObject(this.moonBody, false)
      if (moonHit.length) {
        this.onSelect?.({ type: 'moon' })
        return
      }
    }
    // 蚁群的每只蚂蚁都有自己的命中体（移动中只有一只可点太难了），
    // 这些额外命中体不在 entries 里，要一并纳入拾取，再反查回所属展品。
    const hits = []
    const specialHits = [] // 蜂巢树上的巢体 / 蜜蜂，命中后直接上报专用入口
    for (const e of this.entries) {
      if (e.hiveHit?.visible) { hits.push(e.hiveHit); specialHits.push([e.hiveHit, 'hivebody']) }
      if (e.beeHits?.length) {
        e.beeHits.forEach((h) => {
          if (h.visible) { hits.push(h); specialHits.push([h, 'bee']) }
        })
      }
      if (e.hit?.visible) hits.push(e.hit)
      if (e.march) {
        e.march.marchers.forEach((a) => {
          if (a.hit && a.hit !== e.hit && a.hit.visible) hits.push(a.hit)
        })
        // 蚁洞命中体也纳入拾取：点在洞上要进巢穴场景，而不是选中蚂蚁
        if (e.march.nestHit?.visible) hits.push(e.march.nestHit)
      }
    }
    const found = this.raycaster.intersectObjects(hits, false)
    if (!found.length) return
    // 蜂巢树的巢体 / 蜜蜂是独立入口：两者投影常重叠，按离点击点最近的投影中心判定
    const special = specialHits.filter(([mesh]) => found.some((h) => h.object === mesh))
    if (special.length) {
      const proj = new THREE.Vector3()
      let best = null
      let bestDist = Infinity
      for (const [mesh, type] of special) {
        mesh.getWorldPosition(proj).project(this.camera)
        const sx = rect.left + (proj.x * 0.5 + 0.5) * rect.width
        const sy = rect.top + (-proj.y * 0.5 + 0.5) * rect.height
        const dist = Math.hypot(event.clientX - sx, event.clientY - sy)
        if (dist < bestDist) { bestDist = dist; best = type }
      }
      this.onSelect?.({ type: best === 'bee' ? 'bee' : 'hivebody' })
      return
    }
    const picked = found[0].object
    // 蚁洞是专门的入口，不走展品聚焦
    const anthill = this.entries.find((e) => e.march?.nestHit === picked)
    if (anthill) {
      this.onSelect?.({ type: 'anthill', habitatId: anthill.habitatId })
      return
    }
    let entry = this.entries.find((e) => e.hit === picked)
    if (!entry) entry = this.entries.find((e) => e.march?.marchers.some((a) => a.hit === picked))
    if (!entry) return
    // 动物和植物走聚焦；蛇和地标只上报，由页面决定打开哪个模块
    if (entry.kind === 'animal' || entry.kind === 'plant') {
      this.focusEntry(entry.id, false, entry.kind)
      return
    }
    this.onSelect?.({ type: entry.kind, ...entry.meta })
  }

  setReduced(value) { this.reduced = !!value }

  /** canvas 从隐藏切到可见时重新测量尺寸。 */
  refresh() {
    this.#resize()
  }

  setHour(hour) {
    this.hour = hour
    const night = hour < 5 || hour >= 19
    const dusk = (hour >= 5 && hour < 7) || (hour >= 17 && hour < 19)
    this.sun.intensity = night ? 0.22 : dusk ? 0.62 : 1.0
    this.sun.color.set(night ? '#8fa8d8' : dusk ? '#ffc08a' : '#fff8e7')
    this.hemi.intensity = night ? 0.32 : dusk ? 0.6 : 0.78
    if (this.sky) this.sky.material.color.set(night ? '#2b3550' : dusk ? '#ffb98c' : '#ffffff')
    // 月亮是「夜间观察」入口，白天也要看得见、点得到，只是淡一些
    if (this.moon) {
      this.moon.visible = true
      this.moon.scale.setScalar(night ? 1 : dusk ? 0.8 : 0.62)
    }
    // 夜里压一点曝光，否则环境光还在，看不出「天黑」
    this.renderer.toneMappingExposure = night ? 0.72 : 1.15
    if (night) this.scene.fog.color.setHex(0x1b2740)
    else if (this.weatherFog) this.scene.fog.color.setHex(this.weatherFog)
  }

  /** 夜间观察：手电打开，昼行动物停下动作。 */
  setNightFocus(on) {
    this.nightFocus = !!on
    if (this.torch) this.torch.intensity = on ? 3.4 : 0
    if (on) {
      this.setHour(22)
      this.scene.fog.color.setHex(0x0e1626)
    } else {
      this.setHour(this.hour)
    }
  }

  setWeather(type) {
    const fog = {
      sunny: 0xcceeff,
      rain: 0xa8bec8,
      storm: 0x8e9ba8,
      snow: 0xe4eef4,
      dust: 0xd9c39c
    }[type] || 0xcceeff
    this.weatherFog = fog
    const night = this.hour < 5 || this.hour >= 19
    this.scene.fog.color.setHex(night ? 0x1b2740 : fog)
    this.renderer.setClearColor(fog, 1)
  }

  setQuality(level) {
    this.renderer.setPixelRatio(level === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 1.75))
    this.#resize()
  }

  #resize() {
    const parent = this.canvas.parentElement
    if (!parent) return
    const w = parent.clientWidth || window.innerWidth
    const h = parent.clientHeight || window.innerHeight
    this.camera.aspect = w / Math.max(1, h)
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
  }

  #labels() {
    if (!this.onLabels) return
    // 标签每帧重算会触发 Vue 模板 diff，节流到约 12fps 足够跟手
    const now = performance.now()
    if (now - (this._lastLabels || 0) < 80) return
    this._lastLabels = now
    const parent = this.canvas.parentElement
    const width = parent?.clientWidth || window.innerWidth
    const height = parent?.clientHeight || window.innerHeight
    const out = []
    const world = new THREE.Vector3()
    // 一次只显示一片园区，标签全部来自可见展品；园区名交给页面标题，不再重复标。
    // 亚洲园区会有 20 多个可点对象，蛇的标签一多就糊成一片：
    // 蛇超过 4 条的区域只留模型不留标签，少量蛇的区域仍然标出来。
    const snakeCount = this.entries.filter((e) => e.mesh.visible && e.kind === 'snake').length
    const showSnakeLabels = snakeCount <= 4
    // 标签优先级：动物 > 地标 > 植物 > 蛇；小动物在全景视角下隐藏标签
    const priority = { zooanimal: 0, zoolandmark: 1, zooplant: 2, zoosnake: 3, zooanthill: 1 }
    const candidates = []
    for (const entry of this.entries) {
      if (!entry.mesh.visible) continue
      // 极地密铺副本：每类只标第一只，避免同一物种十几个重复标签糊满画面；被点中的副本例外
      if (entry.showLabel === false && entry.id !== this.focusedId) continue
      if (entry.kind === 'snake' && !showSnakeLabels) continue
      // 全景视角下，特别小的动物先不标名字，聚焦或选中再显示
      if (this.mode !== 'focus' && entry.kind === 'animal' && entry.labelOffset && entry.labelOffset < 0.85) continue
      entry.mesh.getWorldPosition(world)
      // 标签高度按模型实际大小动态计算，避免穿头或飘太远
      let lift = 1.7
      if (entry.kind === 'snake') lift = 0.9
      else if (entry.labelOffset) lift = entry.labelOffset
      else if (entry.kind === 'plant') lift = 1.25 * PLANT_SCALE
      else if (entry.kind === 'landmark') lift = 1.25 * LANDMARK_SCALE
      world.y += lift
      world.project(this.camera)
      // 投影后落在视口外的标签直接丢掉：以前的负坐标标签只是被 CSS 裁掉，
      // 仍留在列表里占位并参与避让，会把真正可点的标签挤走。
      if (world.z > 1 || world.x < -0.98 || world.x > 0.98 || world.y < -0.98 || world.y > 0.98) continue
      candidates.push({
        id: entry.id,
        name: entry.meta.name,
        kind: LABEL_KIND[entry.kind] || 'zooanimal',
        x: (world.x * 0.5 + 0.5) * width,
        y: (-world.y * 0.5 + 0.5) * height,
        selected: entry.id === this.focusedId,
        _prio: priority[LABEL_KIND[entry.kind]] || 9
      })
      // 蚁洞单独标一个「进入蚁穴」，让人知道这里不是普通展品而是场景入口
      if (entry.march?.nestHit?.visible) {
        const np = entry.march.nestHit.position
        world.set(np.x, np.y + 0.55, np.z).project(this.camera)
        if (world.z <= 1) {
          candidates.push({
            id: entry.id,
            name: '进入蚁穴',
            kind: 'zooanthill',
            x: (world.x * 0.5 + 0.5) * width,
            y: (-world.y * 0.5 + 0.5) * height,
            selected: false,
            _prio: priority.zooanthill
          })
        }
      }
    }
    // 标签防重叠：按优先级排序，近距离冲突时只保留高优先级
    candidates.sort((a, b) => (a._prio - b._prio) || (a.y - b.y))
    const minDist = 82
    const placed = []
    for (const item of candidates) {
      let clash = false
      for (const other of placed) {
        if (Math.hypot(item.x - other.x, item.y - other.y) < minDist) {
          clash = true
          break
        }
      }
      if (!clash) placed.push(item)
    }
    // 最终按 y 排序，让选中项始终保留
    const selected = placed.find((p) => p.selected)
    if (selected) {
      const idx = placed.indexOf(selected)
      if (idx > 0) placed.unshift(placed.splice(idx, 1)[0])
    }
    this.onLabels(placed.sort((a, b) => a.y - b.y))
  }

  /** 月亮挂在画面右上方的天空，手电跟着相机走。 */
  #updateSky() {
    if (this.moon?.visible) {
      _fwd.set(MOON_NDC.x, MOON_NDC.y, 0.5).unproject(this.camera)
      _fwd.sub(this.camera.position).normalize()
      this.moon.position.copy(this.camera.position).addScaledVector(_fwd, 118)
    }
    if (this.torch && this.torch.intensity > 0) {
      this.torch.position.copy(this.camera.position)
      this.torch.target.position.copy(this.controls.target)
      this.torch.target.updateMatrixWorld()
    }
  }

  #loop() {
    const tick = () => {
      if (this.disposed) return
      this.frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, this.clock.getDelta())
      // 地球场景在前台时，动物园暂停动画与渲染，避免两套 3D 同时跑
      if (this.active === false) return
      const t = this.clock.elapsedTime
      if (!this.reduced) {
        for (const item of this.zones.values()) {
          if (!item.zone.visible) continue
          item.zone.userData.climateFx?.animate?.(t, dt)
        }
        for (const entry of this.entries) {
          if (!entry.mesh.visible) continue
          // 夜间观察时，昼行动物停下来，只剩夜行的还在动
          if (this.nightFocus && entry.kind === 'animal' && !isNocturnal(entry.meta)) continue
          entry.mesh.userData.animate?.(t, entry.phase ?? entry.local.x)
          // 昆虫行为动画：聚焦单只时停住，避免模型飘出镜头
          const bug = entry.insect
          if (bug && !this.nightFocus && this.focusedId !== entry.id) {
            this.#animateInsect(entry, bug, t, dt)
          }
        }
      }
      this.#updateSky()
      if (this.flight) {
        this.flight.t = Math.min(1, this.flight.t + dt * 0.85)
        const k = EASE(this.flight.t)
        this.camera.position.lerpVectors(this.flight.from, this.flight.to, k)
        this.controls.target.lerpVectors(this.flight.fromTarget, this.flight.toTarget, k)
        if (this.flight.t >= 1) this.flight = null
      }
      this.controls.update()
      this.#labels()
      this.renderer.render(this.scene, this.camera)
    }
    tick()
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    window.removeEventListener('resize', this.handleResize)
    this.canvas.removeEventListener('pointerdown', this._down)
    this.canvas.removeEventListener('pointerup', this._up)
    this.controls?.dispose()
    this.scene?.traverse((o) => {
      // 共享的接地阴影资源由模块自己持有，不能随场景释放
      if (o.userData.fromCreatureCache || o.userData.sharedShadow) return
      o.geometry?.dispose?.()
      const materials = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []
      for (const m of materials) {
        m.map?.dispose?.()
        m.dispose?.()
      }
    })
    this.renderer?.dispose()
  }
}
