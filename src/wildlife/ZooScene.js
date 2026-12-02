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
import { scatterInside } from './regionShapes.js'
import { edgeSpots, landmarksFor } from './landmarks.js'
import { landmarkModel } from './landmarkModels.js'
import { snakesForZone } from './snakes.js'
import { buildAtlasSnake } from './snakeBuilder.js'

const ZOO_LAYOUT = {
  // 七大洲（7个）
  asia:           { gx: -1, gy: -1 },
  africa:         { gx:  0, gy: -1 },
  europe:         { gx:  1, gy: -1 },
  'north-america':{ gx: -1, gy:  0 },
  'south-america':{ gx:  0, gy:  0 },
  oceania:        { gx:  1, gy:  0 },
  antarctica:     { gx:  2, gy:  0 },
  // 四大洋（4个）
  pacific:        { gx: -1, gy:  1 },
  atlantic:       { gx:  0, gy:  1 },
  indian:         { gx:  1, gy:  1 },
  arctic:         { gx:  2, gy:  1 }
}

const CAM = {
  overview: { pos: new THREE.Vector3(0, 94, 118), target: new THREE.Vector3(0, 0, 12) },
  // 园区视角要能看全整个洲，洲最长边 22 单位
  zone: { pos: new THREE.Vector3(0, 15, 29), target: new THREE.Vector3(0, 0.8, 0) },
  // 斜俯视、略拉远：方块动物整体入镜，不会被顶部标题或底部导览栏裁切
  focus: { pos: new THREE.Vector3(2.2, 2.6, 5.4), target: new THREE.Vector3(0, 0.3, 0) }
}

// 园区最长边：洲轮廓投影后的实际尺寸
const ZONE_SIZE = 22
const GRID_COLS = 4
const GRID_ROWS = 3
const GRID_SPACING_X = 28
const GRID_SPACING_Z = 26
const TOTAL_W = (GRID_COLS - 1) * GRID_SPACING_X
const TOTAL_D = (GRID_ROWS - 1) * GRID_SPACING_Z

const EASE = (t) => t * t * (3 - 2 * t)

function hashSeed(text) {
  let h = 7
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 100003
  return h
}

/** 轮廓采样失败时的兜底摆位（网格）。 */
function fallbackSpot(index, count) {
  const cols = Math.min(Math.max(2, Math.ceil(Math.sqrt(count))), 4)
  return {
    x: ((index % cols) - (cols - 1) / 2) * 3.6,
    z: (Math.floor(index / cols) - Math.ceil(count / cols) / 2 + 0.5) * 4
  }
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
  landmark: 'zoolandmark'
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
    this.scene.fog = new THREE.Fog(0xcceeff, 55, 150)
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400)
    this.camera.position.copy(CAM.overview.pos)
    this.controls = new OrbitControls(this.camera, this.canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.06
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04
    this.controls.minDistance = 3
    this.controls.maxDistance = 110
    this.controls.target.copy(CAM.overview.target)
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
    const d = 46
    this.sun.shadow.camera.left = -d
    this.sun.shadow.camera.right = d
    this.sun.shadow.camera.top = d
    this.sun.shadow.camera.bottom = -d
    this.sun.shadow.camera.near = 1
    this.sun.shadow.camera.far = 150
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
    const halfX = TOTAL_W / 2 + 16
    const halfZ = TOTAL_D / 2 + 16
    this.groundGroup = buildZooGround(P, halfX, halfZ)
    this.scene.add(this.groundGroup)

    for (const habitat of HABITATS) {
      const layout = ZOO_LAYOUT[habitat.id]
      if (!layout) continue
      const zone = buildEnclosure(habitat, P, ZONE_SIZE)
      const x = layout.gx * GRID_SPACING_X
      const z = layout.gy * GRID_SPACING_Z
      zone.position.set(x, 0, z)
      this.scene.add(zone)

      // 动物落在洲轮廓内部：离边界留出余量，边缘留给地形，避免被山挡住
      const poly = zone.userData.poly
      const count = habitat.animals.length
      const spots = poly
        ? scatterInside(poly, count, { margin: 2.3, minEdge: 1.9, seed: hashSeed(habitat.id) })
        : []

      const occupants = []
      habitat.animals.forEach((animal, index) => {
        const mesh = critter(animal.shape, animal.color, animal.id)
        mesh.scale.setScalar(0.92)
        const spot = spots[index] || fallbackSpot(index, count)
        const lx = spot.x
        const lz = spot.z
        mesh.position.set(lx, 0.16, lz)
        mesh.rotation.y = 0.35 + (index % 3) * 0.2
        mesh.traverse((o) => { o.userData.fromCreatureCache = true })
        zone.add(mesh)
        const hit = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 8, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        )
        hit.position.set(lx, 1.1, lz)
        hit.userData = { kind: 'zooanimal', id: animal.id }
        zone.add(hit)
        const entry = {
          id: animal.id,
          kind: 'animal',
          meta: { type: 'animal', ...animal, habitatId: habitat.id, habitatName: habitat.name },
          mesh,
          hit,
          zone,
          habitatId: habitat.id,
          local: new THREE.Vector3(lx, 1.1, lz)
        }
        this.entries.push(entry)
        occupants.push(entry)
      })

      // 植物与动物同款：轮廓内撒点、独立模型、独立点击热区
      const plants = PLANTS_BY_REGION[habitat.id] || []
      const plantSpots = poly
        ? scatterInside(poly, plants.length, {
          margin: 1.8, minEdge: 1.0, maxEdge: 5.5, seed: hashSeed(habitat.id) + 41
        })
        : []
      plants.forEach((item, index) => {
        const mesh = plantModel(item.form, item.color)
        mesh.scale.setScalar(0.82)
        const spot = plantSpots[index] || fallbackSpot(index, plants.length)
        mesh.position.set(spot.x, 0.14, spot.z)
        mesh.rotation.y = index * 0.9
        zone.add(mesh)
        const hit = new THREE.Mesh(
          new THREE.SphereGeometry(0.85, 8, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        )
        hit.position.set(spot.x, 1.0, spot.z)
        hit.userData = { kind: 'zooplant', id: item.id }
        zone.add(hit)
        const entry = {
          id: item.id,
          kind: 'plant',
          meta: { type: 'plant', ...item, habitatId: habitat.id, habitatName: habitat.name },
          mesh,
          hit,
          zone,
          habitatId: habitat.id,
          local: new THREE.Vector3(spot.x, 1.0, spot.z)
        }
        this.entries.push(entry)
        occupants.push(entry)
      })
      // 蛇：园区里的蛇就是蛇族图鉴的入口。按分布放在对应区域，贴着地面爬。
      const snakes = snakesForZone(habitat.id)
      const snakeSpots = poly
        ? scatterInside(poly, snakes.length, {
          margin: 2.4, minEdge: 1.3, maxEdge: 6.4, seed: hashSeed(habitat.id) + 137
        })
        : []
      snakes.forEach((spec, index) => {
        const mesh = buildAtlasSnake(spec)
        mesh.scale.setScalar(0.5)
        const spot = snakeSpots[index] || fallbackSpot(index, snakes.length)
        mesh.position.set(spot.x, 0.02, spot.z)
        mesh.rotation.y = index * 1.1
        zone.add(mesh)
        const hit = new THREE.Mesh(
          new THREE.SphereGeometry(0.72, 8, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        )
        hit.position.set(spot.x, 0.34, spot.z)
        hit.userData = { kind: 'zoosnake', id: spec.id }
        zone.add(hit)
        const entry = {
          id: spec.id,
          kind: 'snake',
          meta: { type: 'snake', ...spec, habitatId: habitat.id, habitatName: habitat.name },
          mesh,
          hit,
          zone,
          habitatId: habitat.id,
          local: new THREE.Vector3(spot.x, 0.34, spot.z)
        }
        this.entries.push(entry)
        occupants.push(entry)
      })

      // 地标：探索模块的入口，沿围栏内侧等距摆放，不和动物抢位置
      const marks = landmarksFor(habitat.id)
      const markSpots = poly ? edgeSpots(poly, marks.length, 1.9) : []
      marks.forEach((lm, index) => {
        const mesh = landmarkModel(lm.kind, {})
        const spot = markSpots[index] || fallbackSpot(index, marks.length)
        mesh.position.set(spot.x, 0.02, spot.z)
        mesh.rotation.y = (hashSeed(lm.id) % 63) / 10
        zone.add(mesh)
        const hit = new THREE.Mesh(
          new THREE.SphereGeometry(1.0, 8, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        )
        hit.position.set(spot.x, 1.05, spot.z)
        hit.userData = { kind: 'zoolandmark', id: lm.id }
        zone.add(hit)
        const entry = {
          id: lm.id,
          kind: 'landmark',
          meta: { type: 'landmark', ...lm, habitatId: habitat.id, habitatName: habitat.name },
          mesh,
          hit,
          zone,
          habitatId: habitat.id,
          local: new THREE.Vector3(spot.x, 1.05, spot.z)
        }
        this.entries.push(entry)
        occupants.push(entry)
      })

      this.zones.set(habitat.id, { habitat, zone, occupants, layout })
    }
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

  /** 地理标牌只在鸟瞰/园区视角显示，单品聚焦时会被相机放大挡住画面。 */
  #setGeoSprites(zone, visible) {
    zone?.traverse((obj) => {
      if (obj.userData?.isGeoSprite) obj.visible = visible
    })
  }

  /** 全景鸟瞰：所有园区和动物都可见。 */
  showOverview(instant = false) {
    this.mode = 'overview'
    this.focusedId = null
    this.zoneId = null
    for (const { zone } of this.zones.values()) {
      zone.visible = true
      this.#setGeoSprites(zone, true)
    }
    for (const entry of this.entries) {
      entry.mesh.visible = true
      entry.hit.visible = true
    }
    this.#fly(CAM.overview.pos, CAM.overview.target, instant)
    this.onSelect?.(null)
  }

  /** 只看一个园区里的全部动物。 */
  focusZone(habitatId) {
    const item = this.zones.get(habitatId)
    if (!item) return
    this.mode = 'zone'
    this.zoneId = habitatId
    this.focusedId = null
    for (const [id, zoneItem] of this.zones) {
      zoneItem.zone.visible = id === habitatId
      this.#setGeoSprites(zoneItem.zone, true)
    }
    for (const entry of this.entries) {
      entry.mesh.visible = entry.habitatId === habitatId
      entry.hit.visible = entry.habitatId === habitatId
    }
    const p = item.zone.position
    this.#fly(
      new THREE.Vector3(p.x + CAM.zone.pos.x, CAM.zone.pos.y, p.z + CAM.zone.pos.z),
      new THREE.Vector3(p.x, CAM.zone.target.y, p.z)
    )
    this.onSelect?.({ type: 'habitat', ...item.habitat })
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
      item.zone.visible = zoneId === entry.habitatId
      this.#setGeoSprites(item.zone, zoneId !== entry.habitatId)
    }
    for (const item of this.entries) {
      item.mesh.visible = item.id === id
      item.hit.visible = item.id === id
    }
    const world = entry.local.clone().add(entry.zone.position)
    this.#fly(
      world.clone().add(CAM.focus.pos),
      world.clone().add(CAM.focus.target),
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
    this.mode = 'zone'
    this.zoneId = entry.habitatId
    this.focusedId = null
    for (const [zoneId, item] of this.zones) {
      item.zone.visible = zoneId === entry.habitatId
      this.#setGeoSprites(item.zone, true)
    }
    for (const item of this.entries) {
      const on = item.habitatId === entry.habitatId
      item.mesh.visible = on
      item.hit.visible = on
    }
    const world = entry.local.clone().add(entry.zone.position)
    this.#fly(
      world.clone().add(new THREE.Vector3(3.6, 3.2, 6.4)),
      world.clone().add(new THREE.Vector3(0, 0.7, 0))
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
    const hits = this.entries.filter((e) => e.hit.visible).map((e) => e.hit)
    const found = this.raycaster.intersectObjects(hits, false)
    if (!found.length) return
    const entry = this.entries.find((e) => e.hit === found[0].object)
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
    if (this.moon) this.moon.visible = night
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
    const parent = this.canvas.parentElement
    const width = parent?.clientWidth || window.innerWidth
    const height = parent?.clientHeight || window.innerHeight
    const out = []
    const world = new THREE.Vector3()
    if (this.mode === 'overview') {
      for (const { habitat, zone } of this.zones.values()) {
        if (!zone.visible) continue
        world.set(zone.position.x, 2.2, zone.position.z).project(this.camera)
        if (world.z > 1) continue
        out.push({
          id: habitat.id,
          name: habitat.name,
          kind: 'zoozone',
          x: (world.x * 0.5 + 0.5) * width,
          y: (-world.y * 0.5 + 0.5) * height
        })
      }
    } else {
      // 亚洲园区会有 20 多个可点对象，蛇的标签一多就糊成一片。
      // 蛇超过 4 条的区域只留模型不留标签，靠看地面找；少量蛇的区域仍然标出来。
      const snakeCount = this.entries.filter((e) => e.mesh.visible && e.kind === 'snake').length
      const showSnakeLabels = snakeCount <= 4
      for (const entry of this.entries) {
        if (!entry.mesh.visible) continue
        if (entry.kind === 'snake' && !showSnakeLabels) continue
        entry.mesh.getWorldPosition(world)
        world.y += entry.kind === 'snake' ? 0.9 : 1.7
        world.project(this.camera)
        if (world.z > 1) continue
        out.push({
          id: entry.id,
          name: entry.meta.name,
          kind: LABEL_KIND[entry.kind] || 'zooanimal',
          x: (world.x * 0.5 + 0.5) * width,
          y: (-world.y * 0.5 + 0.5) * height,
          selected: entry.id === this.focusedId
        })
      }
      // 标签防重叠：地标先占位，其余标签再依次避开已经放好的
      const placed = []
      const spread = (list) => {
        for (const item of list) {
          for (const other of placed) {
            const dx = Math.abs(item.x - other.x)
            if (dx > 86) continue
            const dy = item.y - other.y
            if (Math.abs(dy) >= 24) continue
            item.y = other.y + (dy >= 0 ? 24 : -24)
          }
          placed.push(item)
        }
      }
      out.sort((a, b) => a.y - b.y)
      spread(out.filter((item) => item.kind === 'zoolandmark'))
      spread(out.filter((item) => item.kind !== 'zoolandmark'))
    }
    this.onLabels(out)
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
      const t = this.clock.elapsedTime
      if (!this.reduced) {
        for (const item of this.zones.values()) item.zone.userData.climateFx?.animate?.(t, dt)
        for (const entry of this.entries) {
          if (!entry.mesh.visible) continue
          // 夜间观察时，昼行动物停下来，只剩夜行的还在动
          if (this.nightFocus && entry.kind === 'animal' && !isNocturnal(entry.meta)) continue
          entry.mesh.userData.animate?.(t, entry.local.x)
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
      if (o.userData.fromCreatureCache) return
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
