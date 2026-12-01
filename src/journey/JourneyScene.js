import * as THREE from 'three'
import { MODULE_STELES, featureBeast, figureCraft } from './catalog.js'
import { createSteleTexture, steleBeamTexture, steleGlowTexture } from './steleTexture.js'
import { createZooPalette, buildEnclosure } from '../wildlife/zooEnclosure.js'

const BASE = import.meta.env?.BASE_URL || '/'
const asset = (file) => `${BASE}globe/${file}`

/** 经纬度 → 球面坐标（与 Three.js SphereGeometry 的 UV 对齐）。 */
export function latLngToVec3(lat, lng, radius) {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lng + 180) * Math.PI) / 180
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  )
}

const EARTH_RADIUS = 10

/** 每个阶段相机的位置与看向点。 */
const CAMERA = {
  space: { pos: new THREE.Vector3(0, 3, 74), target: new THREE.Vector3(0, 0, 0) },
  earth: { pos: new THREE.Vector3(0, 2.2, 31), target: new THREE.Vector3(0, 0, 0) },
  // 大陆层要看清楚营地里的实体，所以压低机位、拉远一点，稍微俯视
  continent: { pos: new THREE.Vector3(0, 10, 36), target: new THREE.Vector3(0, 2.2, 0) },
  ecosystem: { pos: new THREE.Vector3(0, 5.5, 34), target: new THREE.Vector3(0, 1, 0) },
  animal: { pos: new THREE.Vector3(0, 2.6, 13), target: new THREE.Vector3(0, 1.5, 0) }
}

/** 每个阶段的视场角：推进时收窄，等于一次变焦，放大感更明显。 */
const FOV = { space: 56, earth: 46, continent: 46, ecosystem: 55, animal: 50 }

/** 低多边形材质：营地里的动物、雕像、城都用同一套着色语言。 */
function flatMat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 0.78,
    metalness: 0.05,
    ...extra
  })
}

/** 皮毛条纹贴图：胶囊体的 UV 会把竖条变成环状，正好是老虎的斑纹。 */
function stripeTexture(base, stripe) {
  const w = 128
  const h = 64
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = stripe
  ctx.lineWidth = 8
  ctx.lineCap = 'round'
  for (let i = 0; i < 12; i += 1) {
    const x = (i / 12) * w + 2
    ctx.globalAlpha = 0.8 + (i % 3) * 0.06
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + 7, h * 0.32, x - 7, h * 0.68, x + 4, h)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

/** 生态 id → 地表类型。 */
function terrainType(ecoId) {
  if (['ocean', 'ice'].includes(ecoId)) return 'water'
  if (['desert', 'outback'].includes(ecoId)) return 'desert'
  if (['grassland', 'savanna'].includes(ecoId)) return 'grass'
  if (['forest', 'rainforest', 'woodland', 'taiga', 'amazon'].includes(ecoId)) return 'forest'
  return 'grass'
}

function makeGroundTexture(type, accent) {
  const size = 512
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const base =
    type === 'desert' ? '#b98a4e'
    : type === 'water' ? '#1c5f86'
    : type === 'grass' ? '#6f8f3f'
    : type === 'snow' ? '#d3e0eb'
    : '#3f6b3a'
  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)
  // 斑驳的像素噪声，让地面不是死板纯色
  const tones =
    type === 'desert' ? ['#c99a5a', '#a97d43', '#d8b073']
    : type === 'water' ? ['#2a7ba8', '#16516f', '#3b93c2']
    : type === 'snow' ? ['#e6f0f9', '#c0d2e2', '#f4fafe']
    : type === 'grass' ? ['#7fa048', '#5c7a33', '#9bb457']
    : ['#4a7a44', '#356035', '#5b8f52']
  for (let i = 0; i < 2600; i += 1) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = Math.random() * 3 + 0.5
    ctx.fillStyle = tones[(Math.random() * tones.length) | 0]
    ctx.globalAlpha = 0.18 + Math.random() * 0.3
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  if (type === 'water') {
    // 水面加一点横向波纹
    ctx.globalAlpha = 0.12
    ctx.strokeStyle = '#bfeaff'
    for (let i = 0; i < 40; i += 1) {
      const y = Math.random() * size
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(size * 0.3, y - 8, size * 0.6, y + 8, size, y)
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(type === 'water' ? 4 : 3, type === 'water' ? 4 : 3)
  tex.userData.accent = accent
  return tex
}

export class JourneyScene {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas
    this.hooks = hooks
    this.width = canvas.clientWidth || window.innerWidth
    this.height = canvas.clientHeight || window.innerHeight
    this.stage = 'space'
    this.clock = new THREE.Clock()
    this.spin = 0
    this.spinVelocity = 0
    this.dragging = false
    this.lastPointer = { x: 0, y: 0 }
    this.labels = []
    this.continents = hooks.continents || []
    this.figures = hooks.figures || []
    // 地球层每个大陆只挂一位代表人物，避免同城多人挤成一团；完整名单在大陆层。
    const seen = new Set()
    this.figurePins = this.figures.filter((fig) => {
      const key = fig.continentId || `${fig.lat},${fig.lng}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    this.figureMaterial = null
    this.figurePoints = null
    this.earthGroup = null
    this.starMaterial = null
    this.terrainGroup = null
    this.animalGroup = null
    // 大陆层的知识营地
    this.campGroup = null
    this.beastGroup = null
    this.pickRoots = []
    this.floaters = []
    this.cityLamps = []
    this.steleRoots = []
    this.selectedSteleId = null
    this.hoveredSteleId = null
    this.raycaster = new THREE.Raycaster()
    this.hoveredPick = null
    this.campTime = 0
    this.camGoal = CAMERA.space.pos.clone()
    this.targetGoal = CAMERA.space.target.clone()
    this.fovGoal = FOV.space
    this.diving = false
    this.raf = 0

    this._onResize = this.#resize.bind(this)
    this._onDown = this.#pointerDown.bind(this)
    this._onMove = this.#pointerMove.bind(this)
    this._onUp = this.#pointerUp.bind(this)
    this._onClick = this.#canvasClick.bind(this)
  }

  async init() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(this.width, this.height, false)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.FogExp2(0x05070d, 0.0032)
    this.camera = new THREE.PerspectiveCamera(FOV.space, this.width / this.height, 0.1, 800)
    this.camera.position.copy(CAMERA.space.pos)
    this.camera.lookAt(CAMERA.space.target)

    // 灯光
    this.scene.add(new THREE.AmbientLight(0x9fb8d8, 1.15))
    const sun = new THREE.DirectionalLight(0xfff3e0, 2.9)
    sun.position.set(40, 20, 30)
    this.scene.add(sun)

    this.#buildStars()
    await this.#buildEarth()
    this.#buildTerrain('grass', '#4ade80')
    this.#buildAnimalStage()

    this.canvas.addEventListener('pointerdown', this._onDown)
    this.canvas.addEventListener('click', this._onClick)
    window.addEventListener('pointermove', this._onMove)
    window.addEventListener('pointerup', this._onUp)
    window.addEventListener('resize', this._onResize)

    this.#animate()
    this.hooks.onReady?.()
  }

  // ---------- 星空 ----------
  #buildStars() {
    const count = 2200
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const cool = new THREE.Color('#9db6ff')
    const warm = new THREE.Color('#ffd9b0')
    for (let i = 0; i < count; i += 1) {
      const r = 120 + Math.random() * 160
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.cos(phi)
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
      const mix = Math.random()
      const col = cool.clone().lerp(warm, mix)
      colors[i * 3] = col.r
      colors[i * 3 + 1] = col.g
      colors[i * 3 + 2] = col.b
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    this.starMaterial = new THREE.PointsMaterial({
      size: 1.4,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
    this.stars = new THREE.Points(geo, this.starMaterial)
    this.scene.add(this.stars)
  }

  // ---------- 地球 ----------
  async #buildEarth() {
    const group = new THREE.Group()
    this.earthGroup = group
    this.scene.add(group)

    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')
    const load = (file) =>
      new Promise((resolve) => {
        loader.load(
          asset(file),
          (t) => {
            t.colorSpace = THREE.SRGBColorSpace
            resolve(t)
          },
          undefined,
          () => resolve(null)
        )
      })

    const [albedo, clouds, normal] = await Promise.all([
      load('earth_atmos_2048.jpg'),
      load('earth_clouds_1024.png'),
      load('earth_normal_2048.jpg')
    ])

    const earthMat = new THREE.MeshStandardMaterial({
      color: albedo ? 0xffffff : 0x2b5a8c,
      map: albedo || null,
      normalMap: normal || null,
      emissiveMap: albedo || null,
      emissive: albedo ? 0xffffff : 0x0a1830,
      emissiveIntensity: albedo ? 0.22 : 0.4,
      roughness: 0.9,
      metalness: 0.04
    })
    const earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS, 96, 96), earthMat)
    this.earthMesh = earth
    group.add(earth)
    // 初始朝向：让欧亚大陆大致正对镜头（旋转放在 group 上，经纬度投影才一致）
    group.rotation.y = this.#angleFor(96)

    if (clouds) {
      const cloudMat = new THREE.MeshStandardMaterial({
        map: clouds,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        roughness: 1
      })
      this.clouds = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.012, 80, 80), cloudMat)
      group.add(this.clouds)
    }

    // 大气辉光（菲涅尔近似）
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.6);
          gl_FragColor = vec4(0.34, 0.62, 1.0, 1.0) * intensity;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false
    })
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.18, 64, 64), atmoMat)
    group.add(atmo)

    this.#buildFigureMarks(group)
  }

  /** 地球表面的人物光点：金色微光，提示「这里站着一个把知识推进了一步的人」。 */
  #buildFigureMarks(group) {
    const figs = this.figurePins
    if (!figs.length) return
    const size = 64
    const c = document.createElement('canvas')
    c.width = c.height = size
    const ctx = c.getContext('2d')
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
    grad.addColorStop(0.26, 'rgba(255, 236, 168, 0.95)')
    grad.addColorStop(0.54, 'rgba(255, 198, 88, 0.34)')
    grad.addColorStop(1, 'rgba(255, 176, 56, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace

    const pos = new Float32Array(figs.length * 3)
    figs.forEach((fig, i) => {
      const v = latLngToVec3(fig.lat, fig.lng, EARTH_RADIUS * 1.02)
      pos[i * 3] = v.x
      pos[i * 3 + 1] = v.y
      pos[i * 3 + 2] = v.z
    })
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    this.figureMaterial = new THREE.PointsMaterial({
      map: tex,
      size: 1.6,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    })
    this.figurePoints = new THREE.Points(geo, this.figureMaterial)
    group.add(this.figurePoints)
  }

  // ---------- 地表（大陆层 / 生态层共用） ----------
  #buildTerrain(type, accent, clearR = 0) {
    if (this.terrainGroup) {
      this.scene.remove(this.terrainGroup)
      this.terrainGroup.traverse((o) => {
        o.geometry?.dispose?.()
        if (o.material) {
          o.material.map?.dispose?.()
          o.material.dispose?.()
        }
      })
      this.terrainGroup = null
    }
    const group = new THREE.Group()
    this.terrainGroup = group
    group.visible = false
    this.scene.add(group)

    const tex = makeGroundTexture(type, accent)
    const groundMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.95,
      metalness: 0.02
    })
    const ground = new THREE.Mesh(new THREE.CircleGeometry(64, 96), groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -1
    ground.userData.ground = true
    group.add(ground)

    if (type === 'forest') {
      this.#addTrees(group, 70, 34, 1, clearR)
    } else if (type === 'grass') {
      this.#addTrees(group, 16, 36, 0.55, clearR)
      this.#addGrassTufts(group, 180, clearR)
    } else if (type === 'desert') {
      this.#addDunes(group)
    } else if (type === 'snow') {
      this.#addIceSpikes(group, 24, clearR)
    } else if (type === 'water') {
      this.#addWaves(group)
    }
  }

  #addIceSpikes(group, count, clearR = 0) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe2edf7,
      roughness: 0.32,
      metalness: 0.12,
      flatShading: true
    })
    const geo = new THREE.ConeGeometry(0.5, 3.2, 5)
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2
      const r = clearR + 3 + Math.random() * 30
      const h = 0.6 + Math.random() * 1.7
      const spike = new THREE.Mesh(geo, mat)
      spike.position.set(Math.cos(a) * r, -1 + 1.6 * h, Math.sin(a) * r)
      spike.scale.set(0.6 + Math.random() * 0.8, h, 0.6 + Math.random() * 0.8)
      spike.rotation.y = Math.random() * Math.PI
      group.add(spike)
    }
  }

  #addTrees(group, count, spread, scale = 1, clearR = 0) {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3d22, roughness: 1 })
    const leafMats = [0x2f6b3a, 0x3f8a4a, 0x244f2c].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })
    )
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 2.2, 6)
    const leafGeo = new THREE.ConeGeometry(1.5, 3.4, 7)
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2
      // clearR 内的空地留白，别让树挡住营地里的实体
      const r = clearR + 2 + Math.random() * spread
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      const s = (0.7 + Math.random() * 0.7) * scale
      const trunk = new THREE.Mesh(trunkGeo, trunkMat)
      trunk.position.set(x, 0.1 * s, z)
      trunk.scale.setScalar(s)
      group.add(trunk)
      const leaf = new THREE.Mesh(leafGeo, leafMats[(Math.random() * leafMats.length) | 0])
      leaf.position.set(x, 2.3 * s, z)
      leaf.scale.setScalar(s)
      group.add(leaf)
    }
  }

  #addGrassTufts(group, count, clearR = 0) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x9bb457, roughness: 1, side: THREE.DoubleSide })
    const geo = new THREE.ConeGeometry(0.16, 0.9, 3)
    const inst = new THREE.InstancedMesh(geo, mat, count)
    const dummy = new THREE.Object3D()
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2
      const r = clearR + Math.random() * 38
      dummy.position.set(Math.cos(a) * r, 0.35, Math.sin(a) * r)
      dummy.rotation.y = Math.random() * Math.PI
      dummy.updateMatrix()
      inst.setMatrixAt(i, dummy.matrix)
    }
    group.add(inst)
  }

  #addDunes(group) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xc99a5a, roughness: 1 })
    for (let i = 0; i < 26; i += 1) {
      const a = Math.random() * Math.PI * 2
      const r = 10 + Math.random() * 44
      const geo = new THREE.SphereGeometry(3 + Math.random() * 4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)
      const dune = new THREE.Mesh(geo, mat)
      dune.position.set(Math.cos(a) * r, -0.6, Math.sin(a) * r)
      dune.scale.set(1.6, 0.5 + Math.random() * 0.4, 1)
      group.add(dune)
    }
  }

  #addWaves(group) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x2f8fc0,
      transparent: true,
      opacity: 0.5,
      roughness: 0.3,
      metalness: 0.4,
      side: THREE.DoubleSide
    })
    const geo = new THREE.PlaneGeometry(120, 6, 40, 1)
    for (let i = 0; i < 9; i += 1) {
      const wave = new THREE.Mesh(geo, mat)
      wave.rotation.x = -Math.PI / 2
      wave.position.set((Math.random() - 0.5) * 30, -0.4 + i * 0.05, -60 + i * 14)
      wave.userData.wave = true
      wave.userData.offset = Math.random() * 10
      group.add(wave)
    }
  }

  // ---------- 动物展台 ----------
  #buildAnimalStage() {
    const group = new THREE.Group()
    this.animalGroup = group
    group.visible = false
    this.scene.add(group)

    const baseMat = new THREE.MeshStandardMaterial({ color: 0x0d1a2b, roughness: 0.4, metalness: 0.6 })
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.5, 64), baseMat)
    base.position.y = -0.25
    group.add(base)

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x7dffe8, transparent: true, opacity: 0.8 })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.035, 8, 96), ringMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.02
    group.add(ring)
    this.ringMat = ringMat

    // 全息网格球
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0x66e0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.16
    })
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 16), sphereMat)
    sphere.position.y = 2.4
    sphere.userData.holo = true
    group.add(sphere)
    this.holoSphere = sphere

    // 粒子光柱
    const count = 260
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2
      const r = Math.random() * 4
      pos[i * 3] = Math.cos(a) * r
      pos[i * 3 + 1] = Math.random() * 5
      pos[i * 3 + 2] = Math.sin(a) * r
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const mat = new THREE.PointsMaterial({
      color: 0x9beaff,
      size: 0.06,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
    this.animalParticles = new THREE.Points(geo, mat)
    group.add(this.animalParticles)
  }

  // ---------- 大陆层：知识营地 ----------
  /** 清掉上一块大陆的营地，避免切大陆时堆叠。 */
  #clearCamp() {
    if (!this.campGroup) return
    this.scene.remove(this.campGroup)
    this.campGroup.traverse((o) => {
      o.geometry?.dispose?.()
      if (o.material) {
        if (Array.isArray(o.material)) {
          o.material.forEach((m) => {
            if (m.map && !m.map.userData?.shared) m.map.dispose?.()
            m.dispose?.()
          })
        } else {
          if (o.material.map && !o.material.map.userData?.shared) o.material.map.dispose?.()
          o.material.dispose?.()
        }
      }
    })
    this.campGroup = null
    this.beastGroup = null
    this.pickRoots = []
    this.floaters = []
    this.cityLamps = []
    this.steleRoots = []
    this.selectedSteleId = null
    this.hoveredSteleId = null
    this.hoveredPick = null
    this.campTime = 0
  }

  /** 建起一块大陆的营地：一只动物、一尊人物像、一座城、一圈知识碑。 */
  #buildCamp(cont) {
    this.#clearCamp()
    if (!cont) return
    const group = new THREE.Group()
    this.campGroup = group
    this.scene.add(group)

    // 营地铺地：比草地更沉的一块圆形广场，外面一圈发光的边
    const plazaColor = cont.id === 'antarctica' ? 0x263442 : 0x2b3d31
    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(24, 72),
      new THREE.MeshStandardMaterial({ color: plazaColor, roughness: 0.98, metalness: 0.02 })
    )
    plaza.rotation.x = -Math.PI / 2
    plaza.position.y = -0.9
    group.add(plaza)

    const rim = new THREE.Mesh(
      new THREE.RingGeometry(23.4, 24, 80),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(cont.accent || '#7dffe8'),
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    )
    rim.rotation.x = -Math.PI / 2
    rim.position.y = -0.88
    group.add(rim)

    // 中央柔光，把视线引到主角身上
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(9, 64),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(cont.accent || '#7dffe8'),
        transparent: true,
        opacity: 0.11,
        depthWrite: false
      })
    )
    glow.rotation.x = -Math.PI / 2
    glow.position.y = -0.86
    group.add(glow)

    // 1) 代表性动物（每块大陆只放一只）：和动物世界一致的动物园园区
    const beast = featureBeast(cont)
    if (beast) {
      const ZONE_OF = {
        asia: 'forest', africa: 'savanna', europe: 'forest', namerica: 'forest',
        samerica: 'rainforest', oceania: 'savanna', antarctica: 'polar'
      }
      const zoneId = ZONE_OF[cont.id] || 'forest'
      const zooHabitat = {
        id: zoneId,
        name: beast.animal.name,
        en: beast.animal.en || beast.animal.name,
        color: cont.accent || '#f4b942'
      }
      const enclosure = buildEnclosure(zooHabitat, createZooPalette(), 11, 9)
      enclosure.position.set(0, -0.86, 12)
      group.add(enclosure)

      const model = this.#buildCreature(beast.form, beast.colors)
      model.scale.setScalar(beast.scale || 1.3)
      model.position.set(0, -0.62, 12)
      model.rotation.y = -0.62
      group.add(model)
      this.beastGroup = model
      const headTop = (beast.form === 'hopper' ? 2.15 : 2.35) * (beast.scale || 1.3)
      this.#attachPick(model, {
        kind: 'animal',
        id: beast.animal.id,
        name: beast.animal.name,
        en: beast.animal.en,
        icon: beast.animal.icon,
        color: '#f4b942',
        anchor: new THREE.Vector3(0, headTop, 0),
        payload: beast.animal
      })
    }

    // 2) 代表人物铜像（只立一位，完整名单在人物卡里）
    const fig = (cont.figures || [])[0]
    if (fig) {
      const statue = this.#buildStatue(fig)
      statue.scale.setScalar(1.45)
      statue.position.set(-12.5, 0, 10)
      statue.rotation.y = 0.62
      group.add(statue)
      this.#attachPick(statue, {
        kind: 'figure',
        id: fig.id,
        name: fig.name,
        en: fig.en,
        icon: fig.icon,
        color: '#ffd479',
        anchor: new THREE.Vector3(0, 3.2, 0),
        payload: fig
      })
    }

    // 3) 城市
    if (cont.city) {
      const city = this.#buildCity()
      city.scale.setScalar(1.3)
      city.position.set(12.5, 0, 10)
      group.add(city)
      this.#attachPick(city, {
        kind: 'city',
        id: cont.city.id,
        name: cont.city.name,
        en: cont.city.en,
        icon: cont.city.icon,
        color: '#7dd3fc',
        anchor: new THREE.Vector3(0, 3.8, 0),
        payload: cont.city
      })
    }

    // 4) 知识碑：沿一段弧错落排开，一根碑就是一个模块
    const STELES_POS = [
      [-18, -9],
      [-13, -15],
      [-8, -20],
      [-3, -23],
      [3, -23],
      [8, -20],
      [13, -15],
      [18, -9]
    ]
    MODULE_STELES.forEach((mod, i) => {
      const pos = STELES_POS[i % STELES_POS.length]
      const stele = this.#buildStele(mod)
      // 石碑要在远景里看清碑文和图案，整体放大到营地尺寸的 2.2 倍
      stele.scale.setScalar(2.2)
      stele.position.set(pos[0], 0, pos[1])
      // 拱面朝向广场中心，站在镜头这一侧能看清碑上的刻字与图案
      stele.rotation.y = Math.atan2(-pos[0], -pos[1])
      group.add(stele)
      this.steleRoots.push(stele)
      this.#attachPick(stele, {
        kind: 'module',
        id: mod.id,
        name: mod.name,
        en: mod.en,
        icon: mod.icon,
        color: mod.color,
        route: mod.route,
        payload: mod
      })
    })
  }

  /** 把一组 mesh 登记成可点实体：子 mesh 靠向上找 userData.pick 归属。 */
  #attachPick(root, pick) {
    root.userData.pick = pick
    root.traverse((o) => {
      if (o.isMesh) o.userData.pickRoot = root
      if (o.userData.float) {
        o.userData.baseY = o.position.y
        this.floaters.push(o)
      }
      if (o.userData.lamp) this.cityLamps.push(o)
    })
    this.pickRoots.push(root)
  }

  /** 低多边形动物：四足 / 鸟 / 跳跃三类骨架 + 配色。 */
  #buildCreature(form, colors) {
    // 有条纹时用白色底，否则材质颜色会把贴图再乘暗一次
    // 微弱自发光让背离光源的一侧不至于死黑，远看也有体积
    const bodyMat = colors.stripe
      ? flatMat(0xffffff, {
          map: stripeTexture(colors.body, colors.stripe),
          emissive: new THREE.Color(colors.body),
          emissiveIntensity: 0.18
        })
      : flatMat(colors.body, { emissive: new THREE.Color(colors.body), emissiveIntensity: 0.16 })
    const bellyMat = flatMat(colors.belly || colors.body, { emissiveIntensity: 0.1 })
    const darkMat = flatMat(colors.dark || '#1a1410')
    if (form === 'bird') return this.#buildBird(colors, bodyMat, bellyMat, darkMat)
    if (form === 'hopper') return this.#buildHopper(bodyMat, bellyMat, darkMat)
    return this.#buildQuadruped(colors, bodyMat, bellyMat, darkMat)
  }

  #buildQuadruped(colors, bodyMat, bellyMat, darkMat) {
    const g = new THREE.Group()

    // 躯干：横向的粗胶囊
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 1.2, 4, 14), bodyMat)
    torso.rotation.z = Math.PI / 2
    torso.position.set(0, 1.28, 0)
    g.add(torso)

    // 腹部浅色
    const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.92, 4, 12), bellyMat)
    belly.rotation.z = Math.PI / 2
    belly.position.set(0, 1.08, 0)
    belly.scale.set(1, 0.9, 0.72)
    g.add(belly)

    // 脖子
    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.24, 3, 10), bodyMat)
    neck.position.set(0.74, 1.46, 0)
    neck.rotation.z = -0.85
    g.add(neck)

    // 头：用球体，比方块更像动物
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), bodyMat)
    head.position.set(1.06, 1.66, 0)
    head.scale.set(1.05, 0.95, 0.92)
    g.add(head)

    // 吻部 + 鼻头
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.32, 10), bellyMat)
    snout.rotation.z = Math.PI / 2
    snout.position.set(1.44, 1.56, 0)
    g.add(snout)
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), darkMat)
    nose.position.set(1.6, 1.57, 0)
    g.add(nose)

    // 耳
    const earGeo = new THREE.ConeGeometry(0.17, 0.32, 5)
    for (const z of [-0.22, 0.22]) {
      const ear = new THREE.Mesh(earGeo, bodyMat)
      ear.position.set(1.0, 2.02, z)
      ear.rotation.x = z > 0 ? 0.22 : -0.22
      g.add(ear)
    }

    // 眼
    const eyeGeo = new THREE.SphereGeometry(0.062, 8, 6)
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe08a })
    for (const z of [-0.24, 0.24]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat)
      eye.position.set(1.33, 1.75, z)
      g.add(eye)
    }

    // 狮子：头后一圈厚鬃毛（环面平行于画面，正面看才是一个大圆）
    if (colors.mane) {
      const mane = new THREE.Mesh(
        new THREE.TorusGeometry(0.6, 0.34, 7, 16),
        flatMat(colors.mane, { roughness: 0.96 })
      )
      mane.position.set(0.86, 1.66, 0)
      g.add(mane)
    }

    // 四条腿：粗短，撑在身体下缘
    const legGeo = new THREE.CapsuleGeometry(0.16, 0.62, 3, 8)
    for (const x of [-0.46, 0.5]) {
      for (const z of [-0.32, 0.32]) {
        const leg = new THREE.Mesh(legGeo, bodyMat)
        leg.position.set(x, 0.47, z)
        g.add(leg)
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), darkMat)
        paw.position.set(x, 0.13, z)
        paw.scale.set(1.25, 0.75, 1.1)
        g.add(paw)
      }
    }

    // 尾 + 尾尖
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 1.0, 3, 8), bodyMat)
    tail.position.set(-0.86, 1.38, 0)
    tail.rotation.z = 1.05
    tail.userData.wag = true
    g.add(tail)
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), darkMat)
    tip.position.set(-1.4, 1.66, 0)
    g.add(tip)

    return g
  }

  #buildBird(colors, bodyMat, bellyMat, darkMat) {
    const g = new THREE.Group()

    if (colors.upright) {
      // 企鹅：直立卵形
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.9, 4, 10), bodyMat)
      body.position.y = 1.02
      g.add(body)

      const front = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.72, 4, 10), bellyMat)
      front.position.set(0.1, 0.98, 0)
      front.scale.set(0.9, 1, 0.74)
      g.add(front)

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), darkMat)
      head.position.y = 1.78
      g.add(head)

      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 6), flatMat('#f2a13a'))
      beak.position.set(0.33, 1.75, 0)
      beak.rotation.z = -Math.PI / 2
      g.add(beak)

      const wingGeo = new THREE.CapsuleGeometry(0.1, 0.54, 3, 6)
      for (const z of [-0.4, 0.4]) {
        const wing = new THREE.Mesh(wingGeo, darkMat)
        wing.position.set(-0.06, 1.04, z)
        wing.rotation.z = 0.22
        g.add(wing)
      }

      for (const z of [-0.17, 0.17]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.17), flatMat('#f2a13a'))
        foot.position.set(0.1, 0.04, z)
        g.add(foot)
      }
      return g
    }

    // 鹦鹉：侧身、大喙、长尾
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.6, 4, 10), bodyMat)
    torso.rotation.z = Math.PI / 2.3
    torso.position.set(0, 1.28, 0)
    g.add(torso)

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), bodyMat)
    head.position.set(0.5, 1.78, 0)
    g.add(head)

    // 黄色胸腹，是金刚鹦鹉最醒目的那块颜色
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), bellyMat)
    chest.position.set(0.16, 1.16, 0.14)
    chest.scale.set(0.95, 0.85, 0.8)
    g.add(chest)

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.32, 5), flatMat(colors.belly || '#f2c53d'))
    beak.position.set(0.76, 1.72, 0)
    beak.rotation.z = -Math.PI / 2.1
    g.add(beak)

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.95, 3, 6), bodyMat)
    tail.position.set(-0.74, 0.72, 0)
    tail.rotation.z = 0.95
    tail.userData.wag = true
    g.add(tail)

    const wingGeo = new THREE.CapsuleGeometry(0.1, 0.5, 3, 6)
    for (const z of [-0.32, 0.32]) {
      const wing = new THREE.Mesh(wingGeo, darkMat)
      wing.position.set(-0.05, 1.38, z)
      wing.rotation.z = 0.5
      g.add(wing)
    }

    // 腿要真正落到地面，否则整只鸟像趴着
    for (const z of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.9, 3, 6), darkMat)
      leg.position.set(0.08, 0.5, z)
      g.add(leg)
    }
    return g
  }

  #buildHopper(bodyMat, bellyMat, darkMat) {
    const g = new THREE.Group()

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.5, 4, 10), bodyMat)
    torso.position.set(0, 1.14, 0)
    torso.rotation.z = 0.4
    g.add(torso)

    const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 4, 8), bellyMat)
    belly.position.set(0.12, 1.06, 0)
    belly.scale.set(0.9, 1, 0.7)
    g.add(belly)

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.34), bodyMat)
    head.position.set(0.42, 1.66, 0)
    head.rotation.z = -0.16
    g.add(head)

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.22), bellyMat)
    snout.position.set(0.68, 1.6, 0)
    g.add(snout)

    const earGeo = new THREE.ConeGeometry(0.075, 0.4, 4)
    for (const z of [-0.11, 0.11]) {
      const ear = new THREE.Mesh(earGeo, bodyMat)
      ear.position.set(0.4, 2.0, z)
      ear.rotation.z = -0.16
      g.add(ear)
    }

    const thighGeo = new THREE.CapsuleGeometry(0.15, 0.36, 3, 6)
    for (const z of [-0.28, 0.28]) {
      const thigh = new THREE.Mesh(thighGeo, bodyMat)
      thigh.position.set(-0.12, 0.58, z)
      thigh.rotation.z = 0.55
      g.add(thigh)

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.2), darkMat)
      foot.position.set(0.18, 0.09, z)
      g.add(foot)
    }

    for (const z of [-0.16, 0.16]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 3, 6), bodyMat)
      arm.position.set(0.26, 1.28, z)
      arm.rotation.z = -0.75
      g.add(arm)
    }

    // 粗尾撑地
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 1.0, 3, 6), bodyMat)
    tail.position.set(-0.78, 0.32, 0)
    tail.rotation.z = 1.4
    tail.userData.wag = true
    g.add(tail)

    return g
  }

  /** 代表人物铜像：基座 + 长袍 + 头，手里拿着他那一行的象征物。 */
  #buildStatue(fig) {
    const g = new THREE.Group()
    const bronze = flatMat(0xd8b25a, {
      metalness: 0.72,
      roughness: 0.34,
      emissive: 0x6b4a10,
      emissiveIntensity: 0.42
    })
    const stone = flatMat(0x1a2233, { metalness: 0.5, roughness: 0.7 })

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.26, 0.4, 8), stone)
    base.position.y = 0.2
    g.add(base)

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.88, 0.26, 8), stone)
    plinth.position.y = 0.52
    g.add(plinth)

    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.66, 1.3, 8), bronze)
    robe.position.y = 1.32
    g.add(robe)

    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.29, 0.34, 3, 8), bronze)
    shoulders.rotation.z = Math.PI / 2
    shoulders.position.y = 1.96
    g.add(shoulders)

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 8), bronze)
    neck.position.y = 2.17
    g.add(neck)

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), bronze)
    head.position.y = 2.38
    g.add(head)

    const armGeo = new THREE.CapsuleGeometry(0.085, 0.58, 3, 6)
    const armFront = new THREE.Mesh(armGeo, bronze)
    armFront.position.set(0.3, 1.78, 0.05)
    armFront.rotation.z = 0.85
    g.add(armFront)
    const armBack = new THREE.Mesh(armGeo, bronze)
    armBack.position.set(-0.27, 1.76, -0.05)
    armBack.rotation.z = -0.55
    g.add(armBack)

    const prop = this.#buildProp(figureCraft(fig.id))
    prop.position.set(0.72, 2.0, 0.05)
    g.add(prop)

    return g
  }

  /** 雕像手中的象征物：浑天仪 / 书 / 烧瓶 / 骨。 */
  #buildProp(craft) {
    const g = new THREE.Group()
    const gold = flatMat(0xffd479, {
      metalness: 0.6,
      roughness: 0.3,
      emissive: 0x8a5a12,
      emissiveIntensity: 0.55
    })

    if (craft === 'orb') {
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), gold))
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 6, 24), gold)
      ringA.rotation.x = Math.PI / 2.4
      g.add(ringA)
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 6, 24), gold)
      ringB.rotation.set(0.8, 1.2, 0)
      g.add(ringB)
    } else if (craft === 'flask') {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.24, 8), gold)
      cone.position.y = -0.04
      g.add(cone)
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 6), gold)
      neck.position.y = 0.16
      g.add(neck)
    } else if (craft === 'bone') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.32, 6), gold)
      shaft.rotation.z = 0.5
      g.add(shaft)
      for (const d of [-0.16, 0.16]) {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), gold)
        knob.position.set(-d * 0.48, d * 0.88, 0)
        g.add(knob)
      }
    } else {
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.24), gold)
      book.rotation.z = 0.16
      g.add(book)
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.26), gold)
      cover.position.y = 0.055
      cover.rotation.z = 0.16
      g.add(cover)
    }
    return g
  }

  /** 程序化城市：一圈高低错落的塔楼，顶上带航标灯。 */
  #buildCity() {
    const g = new THREE.Group()
    const glass = flatMat(0x21324e, {
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0x2a6fb0,
      emissiveIntensity: 0.42
    })
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xa8e4ff })

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.7, 0.24, 40),
      flatMat(0x0e1726, { metalness: 0.6, roughness: 0.5 })
    )
    disc.position.y = 0.12
    g.add(disc)

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(4.1, 4.5, 52),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    )
    halo.rotation.x = -Math.PI / 2
    halo.position.y = 0.26
    g.add(halo)

    const towers = 13
    for (let i = 0; i < towers; i += 1) {
      const a = (i / towers) * Math.PI * 2 + 0.35
      const ring = i % 3
      const r = 0.9 + ring * 1.05 + (i % 2) * 0.35
      const h = 1.0 + ((i * 7) % 5) * 0.52 + ring * 0.55
      const w = 0.4 + ((i * 3) % 3) * 0.13
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), glass)
      tower.position.set(Math.cos(a) * r, h / 2 + 0.24, Math.sin(a) * r)
      tower.rotation.y = a
      g.add(tower)

      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), lampMat)
      lamp.position.set(tower.position.x, h + 0.3, tower.position.z)
      lamp.userData.lamp = true
      g.add(lamp)
    }
    return g
  }

  /** 知识碑：拱顶石碑，正面刻着模块名、英文名和专属符号。 */
  #buildStele(mod) {
    const g = new THREE.Group()
    const col = new THREE.Color(mod.color)
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8e8a82, roughness: 1 })
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x6d6861, roughness: 1 })

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.6, 1.2), stoneMat)
    plinth.position.y = 0.3
    g.add(plinth)
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 0.92), stoneMat)
    cap.position.y = 0.67
    g.add(cap)

    const w = 1.6
    const h = 3.4
    const depth = 0.36
    const shape = new THREE.Shape()
    shape.moveTo(-w / 2, 0)
    shape.lineTo(w / 2, 0)
    shape.lineTo(w / 2, h - w / 2)
    shape.absarc(0, h - w / 2, w / 2, 0, Math.PI, false)
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 40
    })
    geo.translate(0, 0, -depth / 2)
    geo.computeBoundingBox()
    const bb = geo.boundingBox
    const pos = geo.attributes.position
    const uv = geo.attributes.uv
    for (let k = 0; k < pos.count; k += 1) {
      uv.setXY(
        k,
        (pos.getX(k) - bb.min.x) / (bb.max.x - bb.min.x),
        (pos.getY(k) - bb.min.y) / (bb.max.y - bb.min.y)
      )
    }

    const tex = createSteleTexture(mod)
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 0.6,
      roughness: 0.92,
      metalness: 0,
      emissive: col,
      emissiveIntensity: 0.08
    })
    const body = new THREE.Mesh(geo, [faceMat, sideMat])
    body.position.y = 0.72
    g.add(body)

    const glowMat = new THREE.MeshBasicMaterial({
      map: steleGlowTexture(),
      color: col,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
    const glow = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), glowMat)
    glow.rotation.x = -Math.PI / 2
    glow.position.set(0, 0.03, 0.9)
    g.add(glow)

    const beamMat = new THREE.MeshBasicMaterial({
      color: col,
      alphaMap: steleBeamTexture(),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, 18, 32, 1, true), beamMat)
    beam.position.y = 9
    beam.visible = false
    g.add(beam)

    g.userData.stele = { faceMat, glowMat, glow, beamMat, beam }
    return g
  }

  /** 选中一块石碑：镜头推近，石碑亮起光柱。 */
  focusStele(id) {
    if (this.stage !== 'continent') return
    const root = this.steleRoots.find((item) => item.userData.pick?.id === id)
    if (!root) return
    this.selectedSteleId = id
    const p = root.position
    const th = root.rotation.y
    const n = new THREE.Vector3(Math.sin(th), 0, Math.cos(th))
    this.camGoal.set(p.x + n.x * 14, 6.5, p.z + n.z * 14)
    this.targetGoal.set(p.x, 4.2, p.z)
    this.fovGoal = 46
    this.diving = false
  }

  /** 取消选中石碑，镜头回到营地全景。 */
  resetCampCamera() {
    if (this.stage !== 'continent') return
    this.selectedSteleId = null
    this.camGoal.copy(CAMERA.continent.pos)
    this.targetGoal.copy(CAMERA.continent.target)
    this.fovGoal = FOV.continent
  }

  /** 点大陆上的动物：镜头推到它的园区，和动物世界的点击聚焦保持一致。 */
  focusBeast() {
    if (this.stage !== 'continent' || !this.beastGroup) return
    const p = this.beastGroup.position
    this.selectedSteleId = null
    this.camGoal.set(p.x + 5.4, 5.2, p.z + 11)
    this.targetGoal.set(p.x, 1.5, p.z)
    this.fovGoal = 46
    this.diving = false
  }

  setSteleSelected(id) {
    this.selectedSteleId = id || null
  }

  /** 把营地里的实体投影到屏幕，供 HUD 贴标签。 */
  #projectCamp() {
    if (!this.campGroup) return []
    this.campGroup.updateMatrixWorld(true)
    const rect = this.canvas.getBoundingClientRect()
    const out = []
    for (const root of this.pickRoots) {
      const pick = root.userData.pick
      if (!pick?.anchor) continue
      const world = pick.anchor.clone().applyMatrix4(root.matrixWorld)
      const proj = world.project(this.camera)
      if (proj.z >= 1) continue
      out.push({
        kind: pick.kind,
        id: pick.id,
        name: pick.name,
        en: pick.en,
        icon: pick.icon,
        color: pick.color,
        route: pick.route,
        x: (proj.x * 0.5 + 0.5) * rect.width,
        y: (-proj.y * 0.5 + 0.5) * rect.height,
        hovered: this.hoveredPick?.id === pick.id && this.hoveredPick?.kind === pick.kind
      })
    }
    return out
  }

  /** 屏幕坐标 → 营地里的实体。 */
  hitTest(clientX, clientY) {
    if (!this.pickRoots.length) return null
    const rect = this.canvas.getBoundingClientRect()
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    )
    this.raycaster.setFromCamera(ndc, this.camera)
    const hits = this.raycaster.intersectObjects(this.pickRoots, true)
    for (const hit of hits) {
      let o = hit.object
      while (o && !o.userData.pick) o = o.parent
      if (o?.userData.pick) return o.userData.pick
    }
    return null
  }

  #canvasClick(e) {
    if (this.stage !== 'continent') return
    const hit = this.hitTest(e.clientX, e.clientY)
    if (hit) this.hooks.onPick?.(hit)
  }

  /** 外部（HUD 标签）触发悬停高亮。 */
  setHovered(kind, id) {
    this.hoveredPick = kind ? { kind, id } : null
    this.hoveredSteleId = kind === 'module' ? id : null
  }

  // ---------- 阶段切换 ----------
  setStage(stage, ctx = {}) {
    this.stage = stage
    const isEarth = stage === 'space' || stage === 'earth'
    const isTerrain = stage === 'continent' || stage === 'ecosystem'
    const isAnimal = stage === 'animal'

    if (this.earthGroup) this.earthGroup.visible = isEarth
    if (this.stars) this.stars.visible = !isAnimal
    if (this.terrainGroup) this.terrainGroup.visible = isTerrain
    if (this.animalGroup) this.animalGroup.visible = isAnimal
    if (this.campGroup) this.campGroup.visible = stage === 'continent'
    // 离开大陆层时把指针形状还原
    if (stage !== 'continent') this.canvas.style.cursor = 'default'

    if (stage === 'continent') {
      // 南极不下草，铺冰
      const campType = ctx.continent?.id === 'antarctica' ? 'snow' : 'grass'
      this.#buildTerrain(campType, ctx.accent || '#4ade80', 26)
      this.terrainGroup.visible = true
      this.#buildCamp(ctx.continent)
    } else if (stage === 'ecosystem') {
      const type = terrainType(ctx.ecosystemId || 'forest')
      this.#buildTerrain(type, ctx.accent || '#4ade80')
      this.terrainGroup.visible = true
    }

    // 离开地球层时把投影标签清空，避免残留在屏幕上
    if (!isEarth && this.hooks.onLabels) {
      this.labels = []
      this.hooks.onLabels([])
    }

    const cam = CAMERA[stage] || CAMERA.earth
    this.camGoal.copy(cam.pos)
    this.targetGoal.copy(cam.target)
    this.fovGoal = FOV[stage] ?? 52
    this.diving = false
    if (stage !== 'continent') {
      this.selectedSteleId = null
      this.hoveredSteleId = null
    }

    // 星空随距离淡出
    if (this.starMaterial) {
      this.starMaterial.opacity = stage === 'space' ? 1 : stage === 'earth' ? 0.45 : 0.2
    }
  }

  /** 宇宙 → 地球：保持 space 可见，平滑推近。 */
  approachEarth() {
    this.setStage('earth')
  }

  /** 某条经线正对镜头时，地球需要的旋转角。 */
  #angleFor(lng) {
    const v = latLngToVec3(0, lng, 1)
    return -Math.atan2(v.x, v.z)
  }

  /** 把某条经线转到镜头正前方，用于 ?figure= 深链定位人物。 */
  focusOn(lng) {
    if (!this.earthGroup) return
    this.earthGroup.rotation.y = this.#angleFor(lng)
    this.earthGroup.rotation.x = 0
    this.spinVelocity = 0
  }

  /** 地球 → 大陆：镜头朝目标俯冲，云层从画面掠过后再切地表。 */
  diveTo(lat, lng) {
    if (!this.earthGroup) return
    this.focusOn(lng)
    const surface = latLngToVec3(lat, lng, EARTH_RADIUS * 1.46)
    this.camGoal.copy(surface)
    this.targetGoal.copy(surface.clone().multiplyScalar(0.16))
    // 俯冲时拉开视场角，边缘拉伸，速度感更强
    this.fovGoal = 66
    if (this.starMaterial) this.starMaterial.opacity = 0.12
    this.diving = true
  }

  /** 判断某屏幕坐标是否落在地球上（用于点击空白区域不误触）。 */
  hitEarth(clientX, clientY) {
    if (!this.earthMesh) return false
    const rect = this.canvas.getBoundingClientRect()
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    )
    const ray = new THREE.Raycaster()
    ray.setFromCamera(ndc, this.camera)
    return ray.intersectObject(this.earthMesh, false).length > 0
  }

  // ---------- 交互 ----------
  #pointerDown(e) {
    if (this.stage !== 'space' && this.stage !== 'earth') return
    this.dragging = true
    this.lastPointer = { x: e.clientX, y: e.clientY }
    this.spinVelocity = 0
  }

  #pointerMove(e) {
    // 大陆层：指针扫过实体时高亮，光标变成手
    if (this.stage === 'continent') {
      // 指针在 HUD 标签上时不射线检测，否则会和标签的 hover 互相覆盖、来回抖动
      if (e.target && e.target !== this.canvas) return
      const hit = this.hitTest(e.clientX, e.clientY)
      const key = hit ? `${hit.kind}:${hit.id}` : ''
      const prev = this.hoveredPick ? `${this.hoveredPick.kind}:${this.hoveredPick.id}` : ''
      if (key !== prev) {
        this.hoveredPick = hit
        this.canvas.style.cursor = hit ? 'pointer' : 'default'
        this.hooks.onHover?.(hit)
      }
      return
    }
    if (!this.dragging || !this.earthGroup) return
    const dx = e.clientX - this.lastPointer.x
    const dy = e.clientY - this.lastPointer.y
    this.lastPointer = { x: e.clientX, y: e.clientY }
    this.earthGroup.rotation.y += dx * 0.005
    this.earthGroup.rotation.x = Math.max(-0.5, Math.min(0.5, this.earthGroup.rotation.x + dy * 0.003))
    this.spinVelocity = dx * 0.005
  }

  #pointerUp() {
    this.dragging = false
  }

  // ---------- 循环 ----------
  #animate() {
    this.raf = requestAnimationFrame(() => this.#animate())
    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime

    // 相机与目标平滑飞行
    const ease = this.diving ? 1 - Math.pow(0.00002, dt) : 1 - Math.pow(0.001, dt)
    this.camera.position.lerp(this.camGoal, ease)
    this.camera.lookAt(this.targetGoal)
    // 视场角同步变化，等于一次变焦
    if (Math.abs(this.camera.fov - this.fovGoal) > 0.05) {
      this.camera.fov += (this.fovGoal - this.camera.fov) * (1 - Math.pow(0.004, dt))
      this.camera.updateProjectionMatrix()
    }

    // 地球自转 + 拖拽惯性
    if (this.earthGroup && !this.dragging) {
      this.earthGroup.rotation.y += this.spinVelocity
      this.spinVelocity *= 0.94
      if (this.stage === 'earth' || this.stage === 'space') {
        this.earthGroup.rotation.y += dt * 0.05
      }
    }
    if (this.clouds) this.clouds.rotation.y += dt * 0.012

    // 人物光点呼吸，让地球「活」起来
    if (this.figureMaterial) {
      this.figureMaterial.opacity = 0.68 + Math.sin(t * 1.7) * 0.22
    }

    if (this.animalGroup && this.animalGroup.visible) {
      if (this.holoSphere) this.holoSphere.rotation.y += dt * 0.4
      if (this.animalParticles) this.animalParticles.rotation.y += dt * 0.15
      if (this.ringMat) this.ringMat.opacity = 0.55 + Math.sin(t * 2.4) * 0.25
    }

    if (this.terrainGroup && this.terrainGroup.visible) {
      this.terrainGroup.children.forEach((child) => {
        if (child.userData.wave) {
          child.position.z += dt * 0.6
          if (child.position.z > 60) child.position.z = -60
        }
      })
    }

    // 大陆营地：动物呼吸般起伏、碑顶光核上浮、航标灯一闪一闪
    if (this.campGroup?.visible) {
      this.campTime += dt
      const ct = this.campTime
      if (this.beastGroup) {
        this.beastGroup.position.y = 0.34 + Math.sin(ct * 1.1) * 0.045
        this.beastGroup.rotation.y = -0.62 + Math.sin(ct * 0.42) * 0.16
      }
      for (let i = 0; i < this.floaters.length; i += 1) {
        const f = this.floaters[i]
        f.position.y = (f.userData.baseY || 5) + Math.sin(ct * 1.5 + i * 1.1) * 0.14
        f.rotation.y += dt * 0.9
      }
      for (let i = 0; i < this.cityLamps.length; i += 1) {
        this.cityLamps[i].visible = Math.sin(ct * 2.2 + i * 0.9) > -0.35
      }
      for (let i = 0; i < this.steleRoots.length; i += 1) {
        const root = this.steleRoots[i]
        const st = root.userData.stele
        if (!st) continue
        const id = root.userData.pick?.id
        const k = id === this.selectedSteleId ? 1 : (id === this.hoveredSteleId ? 0.5 : 0)
        st.faceMat.emissiveIntensity += ((0.08 + 0.42 * k) - st.faceMat.emissiveIntensity) * 0.15
        st.glowMat.opacity += ((0.3 + 0.65 * k) - st.glowMat.opacity) * 0.15
        st.glow.scale.setScalar(1 + 0.06 * Math.sin(ct * 2 + i))
        st.beamMat.opacity += ((k === 1 ? 0.45 : 0) - st.beamMat.opacity) * 0.15
        st.beam.visible = st.beamMat.opacity > 0.01
      }
    }

    // 地球阶段：把大陆与人物投影到屏幕，供 HUD 定位
    if (this.stage === 'earth' || this.stage === 'space') {
      if (this.hooks.onLabels) this.hooks.onLabels(this.#projectLabels())
    } else if (this.stage === 'continent') {
      if (this.hooks.onCamp) this.hooks.onCamp(this.#projectCamp())
    }

    this.renderer.render(this.scene, this.camera)
  }

  /** 把大陆和人物一起投影到屏幕：前者是大按钮，后者是金色小浮标。 */
  #projectLabels() {
    if (!this.earthGroup) return []
    this.earthGroup.updateMatrixWorld(true)
    const rect = this.canvas.getBoundingClientRect()
    const center = this.earthGroup.getWorldPosition(new THREE.Vector3())
    const out = []

    const project = (lat, lng, radius) => {
      const local = latLngToVec3(lat, lng, radius)
      const world = local.clone().applyMatrix4(this.earthGroup.matrixWorld)
      const normal = world.clone().sub(center).normalize()
      const toCam = this.camera.position.clone().sub(world).normalize()
      const facing = normal.dot(toCam)
      const proj = world.clone().project(this.camera)
      const x = (proj.x * 0.5 + 0.5) * rect.width
      const y = (-proj.y * 0.5 + 0.5) * rect.height
      return { x, y, facing, behind: proj.z >= 1 }
    }

    for (const cont of this.continents) {
      const p = project(cont.lat, cont.lng, EARTH_RADIUS * 1.005)
      out.push({
        type: 'continent',
        id: cont.id,
        name: cont.name,
        en: cont.en,
        accent: cont.accent,
        x: p.x,
        y: p.y,
        visible: p.facing > 0.15 && !p.behind,
        facing: p.facing
      })
    }

    // 地球在屏幕上的中心，用来判断「向外」是哪个方向
    const cProj = center.clone().project(this.camera)
    const cx = (cProj.x * 0.5 + 0.5) * rect.width
    const cy = (-cProj.y * 0.5 + 0.5) * rect.height
    const conts = out.slice()

    for (const fig of this.figurePins) {
      const p = project(fig.lat, fig.lng, EARTH_RADIUS * 1.02)
      const ox = p.x
      const oy = p.y
      let x = ox
      let y = oy
      // 和大陆标签撞上时，沿「远离球心」的方向推开，并用引线指回原位
      for (const c of conts) {
        const d = Math.hypot(x - c.x, y - c.y)
        if (d >= 62) continue
        const dx = x - cx
        const dy = y - cy
        const len = Math.hypot(dx, dy) || 1
        const push = Math.min(62 - d + 24, 44)
        x += (dx / len) * push
        y += (dy / len) * push
      }
      out.push({
        type: 'figure',
        id: fig.id,
        name: fig.name,
        en: fig.en,
        icon: fig.icon,
        field: fig.field,
        module: fig.module,
        route: fig.route,
        accent: '#ffd479',
        x,
        y,
        ox,
        oy,
        pushed: Math.hypot(x - ox, y - oy) > 2,
        visible: p.facing > 0.24 && !p.behind,
        facing: p.facing
      })
    }

    this.labels = out
    return out
  }

  #resize() {
    this.width = this.canvas.clientWidth || window.innerWidth
    this.height = this.canvas.clientHeight || window.innerHeight
    this.camera.aspect = this.width / this.height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(this.width, this.height, false)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.canvas.removeEventListener('pointerdown', this._onDown)
    this.canvas.removeEventListener('click', this._onClick)
    window.removeEventListener('pointermove', this._onMove)
    window.removeEventListener('pointerup', this._onUp)
    window.removeEventListener('resize', this._onResize)
    this.scene?.traverse((o) => {
      o.geometry?.dispose?.()
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose?.())
        else o.material.dispose?.()
      }
    })
    this.renderer?.dispose()
  }
}
