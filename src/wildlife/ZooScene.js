/**
 * 奇妙 3D 动物园：参考 animal_zoo_argon.html 的全景鸟瞰 + 分区围栏 + 点击动物聚焦。
 * 和原来的地球/栖息地场景分开渲染，互不干扰。
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { HABITATS } from './habitats.js'
import { critter } from './creatures.js'
import { createZooPalette, buildZooGround, buildEnclosure } from './zooEnclosure.js'

const ZOO_LAYOUT = {
  forest: { qx: -1, qz: -1, slot: 0 },
  mountain: { qx: -1, qz: -1, slot: 1 },
  savanna: { qx: 1, qz: -1, slot: 0 },
  desert: { qx: 1, qz: -1, slot: 1 },
  rainforest: { qx: -1, qz: 1, slot: 0 },
  wetland: { qx: -1, qz: 1, slot: 1 },
  ocean: { qx: 1, qz: 1, slot: 0 },
  polar: { qx: 1, qz: 1, slot: 1 }
}

const CAM = {
  overview: { pos: new THREE.Vector3(0, 50, 68), target: new THREE.Vector3(0, 0, 10) },
  zone: { pos: new THREE.Vector3(0, 8.5, 15), target: new THREE.Vector3(0, 1.1, 0) },
  // 斜俯视、略拉远：方块动物整体入镜，不会被顶部标题或底部导览栏裁切
  focus: { pos: new THREE.Vector3(2.2, 2.6, 5.4), target: new THREE.Vector3(0, 0.3, 0) }
}

const EASE = (t) => t * t * (3 - 2 * t)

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
    this.groundGroup = buildZooGround(P, 34)
    this.scene.add(this.groundGroup)

    for (const habitat of HABITATS) {
      const layout = ZOO_LAYOUT[habitat.id]
      if (!layout) continue
      const zone = buildEnclosure(habitat, P, 15, 12)
      zone.position.set(layout.qx * 13.5, 0, layout.qz * (layout.slot === 0 ? 11 : 26))
      this.scene.add(zone)
      const animals = []
      const count = habitat.animals.length
      const cols = Math.ceil(count / 2)
      habitat.animals.forEach((animal, index) => {
        const mesh = critter(animal.shape, animal.color, animal.id)
        mesh.scale.setScalar(0.92)
        const lx = ((index % cols) - (cols - 1) / 2) * 3.8
        const lz = (Math.floor(index / cols) - 0.5) * 4.4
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
          meta: { ...animal, habitatId: habitat.id, habitatName: habitat.name },
          mesh,
          hit,
          zone,
          habitatId: habitat.id,
          local: new THREE.Vector3(lx, 1.1, lz)
        }
        this.entries.push(entry)
        animals.push(entry)
      })
      this.zones.set(habitat.id, { habitat, zone, animals, layout })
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

  /** 全景鸟瞰：所有园区和动物都可见。 */
  showOverview(instant = false) {
    this.mode = 'overview'
    this.focusedId = null
    this.zoneId = null
    for (const { zone } of this.zones.values()) zone.visible = true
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
    for (const [id, zoneItem] of this.zones) zoneItem.zone.visible = id === habitatId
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

  /** 点击某只动物：只显示它和它所在的园区。instant 用于深链首屏直接到位。 */
  focusAnimal(id, instant = false) {
    const entry = this.entries.find((item) => item.id === id)
    if (!entry) return
    // 参考动物园的「点击任意动物触发专属互动」：咆哮 / 低头 / 喷水 / 挥手
    // 深链首屏（instant）保持自然站姿，不做互动动作，避免长颈鹿一进来就低头
    if (!instant) entry.mesh.userData.trigger?.()
    this.mode = 'focus'
    this.focusedId = id
    this.zoneId = entry.habitatId
    for (const [zoneId, item] of this.zones) item.zone.visible = zoneId === entry.habitatId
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
    this.onSelect?.({ type: 'animal', ...entry.meta })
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
    const hits = this.entries.filter((e) => e.hit.visible).map((e) => e.hit)
    const found = this.raycaster.intersectObjects(hits, false)
    if (!found.length) return
    const entry = this.entries.find((e) => e.hit === found[0].object)
    if (entry) this.focusAnimal(entry.id)
  }

  setReduced(value) { this.reduced = !!value }

  setHour(hour) {
    this.hour = hour
    const night = hour < 5 || hour >= 19
    const dusk = (hour >= 5 && hour < 7) || (hour >= 17 && hour < 19)
    this.sun.intensity = night ? 0.22 : dusk ? 0.62 : 1.0
    this.sun.color.set(night ? '#8fa8d8' : dusk ? '#ffc08a' : '#fff8e7')
    this.hemi.intensity = night ? 0.32 : dusk ? 0.6 : 0.78
  }

  setWeather(type) {
    const fog = {
      sunny: 0xcceeff,
      rain: 0xa8bec8,
      storm: 0x8e9ba8,
      snow: 0xe4eef4,
      dust: 0xd9c39c
    }[type] || 0xcceeff
    this.scene.fog.color.setHex(fog)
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
      for (const entry of this.entries) {
        if (!entry.mesh.visible) continue
        entry.mesh.getWorldPosition(world)
        world.y += 1.7
        world.project(this.camera)
        if (world.z > 1) continue
        out.push({
          id: entry.id,
          name: entry.meta.name,
          kind: 'zooanimal',
          x: (world.x * 0.5 + 0.5) * width,
          y: (-world.y * 0.5 + 0.5) * height,
          selected: entry.id === this.focusedId
        })
      }
    }
    this.onLabels(out)
  }

  #loop() {
    const tick = () => {
      if (this.disposed) return
      this.frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, this.clock.getDelta())
      const t = this.clock.elapsedTime
      if (!this.reduced) {
        for (const entry of this.entries) {
          if (entry.mesh.visible) entry.mesh.userData.animate?.(t, entry.local.x)
        }
      }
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
