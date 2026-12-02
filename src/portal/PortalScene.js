/**
 * 星门入口场景。
 *
 * 进入动画（一条时间轴，可跳过）：
 *   奇点 → 大爆炸 → 旋臂星系 → 太阳系 → 推近地球 → 飞船发射 → 地月转移 → 月球着陆 → 双球定格
 * 最终画面：
 *   左侧地球（可拖拽旋转、点击大洲光球进入动物世界）
 *   右侧月面地表（不显示完整月球，只看到脚下的月壤、陨石坑与远方地平线；
 *                 宇航员与六枚模块脚印落在地面上）
 *
 * 两个来源页面：sapce_sonnet.html（演化）与 space_boat_sonnet.html（登月），
 * 这里把它们的视觉语言合并成同一套 Three.js 场景，避免在站内再挂一个独立 canvas。
 */
import * as THREE from 'three'
import { REGION_OUTLINES } from '../wildlife/regionShapes.js'
import { HABITATS } from '../wildlife/habitats.js'
import { dotTexture, earthTexture, glowTexture, moonGroundTexture, rocketTexture } from './textures.js'

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, t) => a + (b - a) * t
const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const ease3 = (x) => 1 - Math.pow(1 - clamp(x), 3)

/** 总时长（秒）。到 END 后停在双球最终画面。 */
const INTRO_END = 26
const STAGES = [
  { t: 0, name: '奇点', desc: '一切从一个无限致密的点开始。' },
  { t: 2.5, name: '大爆炸', desc: '时空膨胀，能量凝结成最初的粒子。' },
  { t: 6, name: '星系', desc: '引力编织出第一批恒星与旋臂星系。' },
  { t: 10, name: '太阳系', desc: '气体尘埃坍缩，行星在盘中逐渐成形。' },
  { t: 14, name: '蓝色星球', desc: '第三颗行星冷却下来，海洋与生命出现。' },
  { t: 18, name: '启航', desc: '从地球出发，飞向夜空里那颗 companion。' },
  { t: 22, name: '登月', desc: '穿越地月转移轨道，在静海轻轻着陆。' },
  { t: 26, name: '星门', desc: '向左看地球的生命，向右看月球的足迹。' }
]

function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 月面地表的柔和遮罩：远端淡入星空、近端铺满画面，像站在月面上向前看。 */
function moonGroundAlpha() {
  const S = 512
  const c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = c.getContext('2d')
  // CanvasTexture 默认 flipY：canvas 顶部对应地面远端
  const fade = ctx.createLinearGradient(0, 0, 0, S)
  fade.addColorStop(0, 'rgba(255,255,255,0)')
  fade.addColorStop(0.4, 'rgba(255,255,255,0.86)')
  fade.addColorStop(0.68, 'rgba(255,255,255,1)')
  fade.addColorStop(1, 'rgba(255,255,255,1)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, S, S)
  // 左右两侧柔和淡出，避免出现完整月球那样的圆轮廓
  const side = ctx.createRadialGradient(S / 2, S * 0.72, S * 0.18, S / 2, S * 0.72, S * 0.62)
  side.addColorStop(0, 'rgba(255,255,255,1)')
  side.addColorStop(0.72, 'rgba(255,255,255,1)')
  side.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = side
  ctx.fillRect(0, 0, S, S)
  return new THREE.CanvasTexture(c)
}

function latLon(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lon + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  )
}

export class PortalScene {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas
    this.onStage = hooks.onStage || null
    this.onSelect = hooks.onSelect || null
    this.onLayout = hooks.onLayout || null
    this.onEnd = hooks.onEnd || null

    this.t = 0
    this.playing = true
    this.finished = false
    this.reduced = false
    this.dragging = false
    this.yaw = 0
    this.pitch = 0
    this.lastX = 0
    this.lastY = 0
    this.stageIndex = -1
    this.disposed = false
    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this.hits = []
    this._tmp = new THREE.Vector3()
  }

  init() {
    const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8))
    // 定格画面用整张月面参考图作背景，3D 画布只叠加地球与星空
    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    this.renderer = renderer

    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.FogExp2(0x03060f, 0.0016)
    this.camera = new THREE.PerspectiveCamera(52, 1, 0.05, 4000)
    this.camera.position.set(0, 2, 34)

    this.scene.add(new THREE.AmbientLight(0x8899bb, 0.85))
    this.sunLight = new THREE.DirectionalLight(0xfff2dd, 1.35)
    this.sunLight.position.set(-12, 8, 18)
    this.scene.add(this.sunLight)

    this.texDot = dotTexture()
    this.texGlow = glowTexture([
      [0, 'rgba(255,255,255,1)'],
      [0.22, 'rgba(255,255,255,0.55)'],
      [0.55, 'rgba(255,255,255,0.12)'],
      [1, 'rgba(255,255,255,0)']
    ])
    this.texRing = glowTexture([
      [0, 'rgba(255,255,255,0)'],
      [0.74, 'rgba(255,255,255,0)'],
      [0.9, 'rgba(255,255,255,0.9)'],
      [0.97, 'rgba(255,255,255,0.2)'],
      [1, 'rgba(255,255,255,0)']
    ], 256)

    this.#buildStars()
    this.#buildBang()
    this.#buildGalaxy()
    this.#buildSolar()
    this.#buildEarth()
    this.#buildMoon()
    this.#buildRocket()

    this.clock = new THREE.Clock()
    this.#resize()
    this.handleResize = () => this.#resize()
    window.addEventListener('resize', this.handleResize)

    this._down = (e) => {
      this.downAt = { x: e.clientX, y: e.clientY, t: performance.now() }
      this.dragging = true
      this.lastX = e.clientX
      this.lastY = e.clientY
      this.canvas.setPointerCapture?.(e.pointerId)
    }
    this._move = (e) => {
      if (!this.dragging || !this.finished) return
      const dx = e.clientX - this.lastX
      const dy = e.clientY - this.lastY
      this.lastX = e.clientX
      this.lastY = e.clientY
      this.yaw += dx * 0.005
      this.pitch = clamp(this.pitch + dy * 0.004, -0.6, 0.6)
    }
    this._up = (e) => {
      this.dragging = false
      const d = this.downAt
      this.downAt = null
      if (!d || !this.finished) return
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) this.#pick(e)
    }
    this._wheel = (e) => {
      if (!this.finished) return
      e.preventDefault()
      this.zoom = clamp((this.zoom || 1) * Math.exp(e.deltaY * 0.001), 0.8, 1.6)
    }
    this.canvas.addEventListener('pointerdown', this._down)
    this.canvas.addEventListener('pointermove', this._move)
    this.canvas.addEventListener('pointerup', this._up)
    this.canvas.addEventListener('pointercancel', this._up)
    this.canvas.addEventListener('wheel', this._wheel, { passive: false })

    this.#loop()
  }

  #sprite(tex, color = 0xffffff, scale = 1) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }))
    s.scale.set(scale, scale, 1)
    s.frustumCulled = false
    return s
  }

  #buildStars() {
    const rng = mulberry32(20240607)
    const n = 2600
    const pos = new Float32Array(n * 3)
    const col = new Float32Array(n * 3)
    for (let i = 0; i < n; i += 1) {
      const z = rng() * 2 - 1
      const a = rng() * Math.PI * 2
      const s = Math.sqrt(1 - z * z)
      const r = 700 + rng() * 900
      pos[i * 3] = s * Math.cos(a) * r
      pos[i * 3 + 1] = z * r
      pos[i * 3 + 2] = s * Math.sin(a) * r
      const k = rng()
      const b = 0.4 + 0.6 * rng()
      col[i * 3] = b * (k < 0.25 ? 0.72 : 1)
      col[i * 3 + 1] = b * (k < 0.25 ? 0.82 : 0.95)
      col[i * 3 + 2] = b * (k > 0.7 ? 0.8 : 1)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const mat = new THREE.PointsMaterial({
      size: 3.2, map: this.texDot, vertexColors: true, transparent: true,
      opacity: 0, depthWrite: false, sizeAttenuation: false, blending: THREE.AdditiveBlending
    })
    this.stars = new THREE.Points(geo, mat)
    this.stars.frustumCulled = false
    this.scene.add(this.stars)
  }

  #buildBang() {
    const rng = mulberry32(77)
    const n = 22000
    const dir = new Float32Array(n * 3)
    const aR = new Float32Array(n)
    const aRnd = new Float32Array(n)
    for (let i = 0; i < n; i += 1) {
      const z = rng() * 2 - 1
      const a = rng() * Math.PI * 2
      const s = Math.sqrt(1 - z * z)
      dir[i * 3] = s * Math.cos(a)
      dir[i * 3 + 1] = z
      dir[i * 3 + 2] = s * Math.sin(a)
      aR[i] = 0.12 + 0.88 * Math.cbrt(rng())
      aRnd[i] = rng()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    geo.setAttribute('aDir', new THREE.BufferAttribute(dir, 3))
    geo.setAttribute('aR', new THREE.BufferAttribute(aR, 1))
    geo.setAttribute('aRnd', new THREE.BufferAttribute(aRnd, 1))
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uScale: { value: 40 }, uHeat: { value: 0 }, uAlpha: { value: 1 },
        uPix: { value: Math.min(window.devicePixelRatio || 1, 1.8) }
      },
      vertexShader: `
        attribute vec3 aDir; attribute float aR; attribute float aRnd;
        uniform float uScale,uHeat,uAlpha,uPix;
        varying vec3 vCol; varying float vA;
        void main(){
          vec3 pos=aDir*aR*uScale;
          vec4 mv=modelViewMatrix*vec4(pos,1.0);
          gl_Position=projectionMatrix*mv;
          float size=(0.5+aRnd)*uPix*(70.0/max(-mv.z,1.0));
          gl_PointSize=clamp(size,1.0,13.0*uPix);
          vec3 hot=vec3(0.78,0.9,1.0), mid=vec3(1.0,0.8,0.38), cool=vec3(0.76,0.2,0.08);
          vCol=mix(mix(hot,mid,smoothstep(0.0,0.5,uHeat)),cool,smoothstep(0.5,1.0,uHeat))*(0.55+0.9*aRnd);
          vA=uAlpha;
        }`,
      fragmentShader: `
        varying vec3 vCol; varying float vA;
        void main(){
          float d=length(gl_PointCoord-0.5);
          gl_FragColor=vec4(vCol,smoothstep(0.5,0.0,d)*vA);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    })
    this.bang = new THREE.Points(geo, mat)
    this.bang.frustumCulled = false
    this.scene.add(this.bang)

    this.core = this.#sprite(this.texGlow, 0xdceaff, 3)
    this.ring = this.#sprite(this.texRing, 0xffd6a0, 10)
    this.scene.add(this.core, this.ring)
  }

  #buildGalaxy() {
    const rng = mulberry32(1234)
    const g = new THREE.Group()
    const n = 26000
    const pos = new Float32Array(n * 3)
    const col = new Float32Array(n * 3)
    const scatter = () => (rng() + rng() + rng() - 1.5) * 0.9
    for (let i = 0; i < n; i += 1) {
      const r = Math.pow(rng(), 1.5) * 48 + 0.4
      const arm = i % 3
      const ang = (arm / 3) * Math.PI * 2 + r * 0.2
      const sc = 0.5 + r * 0.1
      pos[i * 3] = Math.cos(ang) * r + scatter() * sc * 2
      pos[i * 3 + 2] = Math.sin(ang) * r + scatter() * sc * 2
      pos[i * 3 + 1] = scatter() * (2.4 * Math.exp(-r / 14) + 0.3)
      const k = clamp(r / 48)
      const b = 0.5 + 0.6 * rng()
      col[i * 3] = lerp(1.0, 0.52, k) * b
      col[i * 3 + 1] = lerp(0.86, 0.7, k) * b
      col[i * 3 + 2] = lerp(0.58, 1.0, k) * b
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const mat = new THREE.PointsMaterial({
      size: 0.72, map: this.texDot, vertexColors: true, transparent: true,
      opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
    })
    const pts = new THREE.Points(geo, mat)
    pts.frustumCulled = false
    g.add(pts)
    const core = this.#sprite(this.texGlow, 0xffd9a0, 20)
    g.add(core)
    g.rotation.x = 0.92
    g.rotation.z = 0.18
    this.galaxy = g
    this.galaxyMat = mat
    this.galaxyCore = core
    this.scene.add(g)
  }

  #buildSolar() {
    const g = new THREE.Group()
    this.solar = g
    this.scene.add(g)

    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffcf72 })
    const sun = new THREE.Mesh(new THREE.SphereGeometry(2.1, 36, 24), sunMat)
    g.add(sun)
    this.sun = sun
    this.sunGlow = this.#sprite(this.texGlow, 0xffa850, 16)
    g.add(this.sunGlow)

    const defs = [
      { r: 5, size: 0.34, color: 0x9a8f86 },
      { r: 7.6, size: 0.62, color: 0xe3c58a },
      { r: 10.5, size: 0.66, color: 0x4a9be8 },
      { r: 13.5, size: 0.46, color: 0xc1502e },
      { r: 19, size: 1.7, color: 0xd8b48a }
    ]
    this.planets = []
    defs.forEach((p, i) => {
      const orbit = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(
          Array.from({ length: 97 }, (_, k) => {
            const a = (k / 96) * Math.PI * 2
            return new THREE.Vector3(Math.cos(a) * p.r, 0, Math.sin(a) * p.r)
          })
        ),
        new THREE.LineBasicMaterial({ color: 0x7fa0ff, transparent: true, opacity: 0, depthWrite: false })
      )
      g.add(orbit)
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(p.size, 28, 18),
        new THREE.MeshLambertMaterial({ color: p.color })
      )
      g.add(mesh)
      this.planets.push({ mesh, orbit, r: p.r, a0: i * 1.9, w: 0.5 / Math.sqrt(p.r) })
    })
  }

  #buildEarth() {
    const group = new THREE.Group()
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 64, 48),
      new THREE.MeshStandardMaterial({ map: earthTexture(), roughness: 0.9, metalness: 0 })
    )
    group.add(mesh)
    this.earthMesh = mesh
    this.earthSpin = new THREE.Group()
    this.earthSpin.add(group)
    this.scene.add(this.earthSpin)

    const halo = this.#sprite(this.texGlow, 0x5aa8ff, 11)
    halo.material.opacity = 0.42
    this.earthSpin.add(halo)
    this.earthHalo = halo

    // 大洲 / 大洋光球：点击后进入对应园区
    const pins = []
    for (const habitat of HABITATS) {
      const outline = REGION_OUTLINES[habitat.id]
      const anchor = outline?.pin || outline?.label || [0, 0]
      const isContinent = habitat.kind === 'continent'
      const color = isContinent ? 0xfff0b4 : 0x8ad4ff
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(isContinent ? 0.12 : 0.1, 14, 12),
        new THREE.MeshBasicMaterial({ color })
      )
      pin.position.copy(latLon(anchor[1], anchor[0], 3.48))
      pin.userData = { id: habitat.id, kind: 'region', name: habitat.name }
      this.earthSpin.add(pin)
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 10, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      )
      hit.position.copy(pin.position)
      hit.userData = pin.userData
      hit.visible = false
      this.earthSpin.add(hit)
      pins.push(pin)
      this.hits.push(hit)
    }
    this.pins = pins
    this.earthSpin.visible = false
  }

  #buildMoon() {
    const group = new THREE.Group()
    this.moonGroup = group
    this.scene.add(group)
    group.visible = false

    // 只显示月球地面：一块向镜头倾斜的月壤，带起伏、陨石坑与柔和边缘。
    // 不再渲染完整球体，画面右侧呈现的是站在月面上看到的地表近景。
    // 地面横向铺满画面，远端淡入星空形成地平线；地球悬在地平线上方。
    const W = 62
    const H = 26
    const geo = new THREE.PlaneGeometry(W, H, 96, 64)
    const pos = geo.attributes.position
    const rng = mulberry32(1969)
    const craters = Array.from({ length: 16 }, () => ({
      x: (rng() - 0.5) * W * 0.86,
      y: (rng() - 0.5) * H * 0.86,
      r: 0.9 + rng() * 2.2
    }))
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      // 横向层理 + 起伏，模拟月壤山脊
      let z = Math.sin(y * 2.4) * 0.12 + Math.sin(x * 0.5 + y * 3.1) * 0.07
      z += Math.sin(x * 1.3) * Math.cos(y * 0.9) * 0.1
      for (const cr of craters) {
        const d = Math.hypot(x - cr.x, y - cr.y)
        if (d < cr.r) {
          const k = 1 - d / cr.r
          z -= k * k * 0.28
          z += Math.max(0, 1 - Math.abs(d - cr.r * 0.78) / (cr.r * 0.22)) * 0.16
        }
      }
      pos.setZ(i, z)
    }
    geo.computeVertexNormals()

    const groundTex = moonGroundTexture()
    groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping
    groundTex.repeat.set(2.6, 1.2)
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: groundTex,
      alphaMap: moonGroundAlpha(),
      color: 0xb6b6b6,
      transparent: true,
      roughness: 1,
      metalness: 0,
      side: THREE.DoubleSide,
      depthWrite: true
    }))
    // 近乎水平的地面朝镜头抬起，形成可透视的月面近景
    ground.rotation.x = -Math.PI / 2 + 0.62
    group.add(ground)
    this.moonGround = ground

    // 散落的月面岩石：低多边形碎石，给地表近景更真实的细节
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x929299, roughness: 1, flatShading: true })
    for (let i = 0; i < 90; i += 1) {
      const x = (rng() - 0.5) * W * 0.94
      const y = (rng() - 0.5) * H * 0.94
      // 脚印活动区域留空，避免挡住模块入口
      if (x > 7 && x < 24 && y > -9 && y < 7) continue
      const s = 0.12 + Math.pow(rng(), 3) * 0.85
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(s, 0),
        rockMat
      )
      rock.position.set(x, y, s * 0.35)
      rock.rotation.set(rng() * 3, rng() * 3, rng() * 3)
      rock.scale.y = 0.5 + rng() * 0.5
      ground.add(rock)
    }

    // 六个模块脚印沿 S 形路线散布在右侧地面上（ground 局部坐标：x 左右，y 远近）
    this.moonFootMarks = [
      { key: 'universe', x: 9.5, y: 2.5 },
      { key: 'life', x: 14.5, y: 1.0 },
      { key: 'knowledge', x: 10.5, y: -1.5 },
      { key: 'sport', x: 16.5, y: -3.0 },
      { key: 'game', x: 12, y: -5.5 },
      { key: 'lab', x: 15.5, y: -7.0 }
    ].map((m) => ({ ...m, pos: new THREE.Vector3(m.x, m.y, 0.36) }))
    // 宇航员站在足迹远端，眺望地平线上的地球
    this.moonAstroMark = { pos: new THREE.Vector3(14.5, 4.5, 0.36) }
  }

  #buildRocket() {
    const sprite = this.#sprite(rocketTexture(), 0xffffff, 4.2)
    sprite.material.blending = THREE.NormalBlending
    sprite.material.depthWrite = true
    this.rocket = sprite
    sprite.visible = false
    this.scene.add(sprite)
    this.rocketGlow = this.#sprite(this.texGlow, 0xffa040, 5)
    this.scene.add(this.rocketGlow)
  }

  #resize() {
    const parent = this.canvas.parentElement
    if (!parent) return
    const w = parent.clientWidth || window.innerWidth
    const h = parent.clientHeight || window.innerHeight
    this.width = w
    this.height = h
    this.camera.aspect = w / Math.max(1, h)
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
  }

  #pick(event) {
    const rect = this.canvas.getBoundingClientRect()
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const found = this.raycaster.intersectObjects(this.hits.filter((h) => h.visible), false)
    if (!found.length) return
    const id = found[0].object.userData.id
    this.onSelect?.({ type: 'region', id })
  }

  /** 把大洲光球 / 月面脚印锚点的屏幕位置交给 Vue，便于叠加可点的标签。 */
  #emitLayout() {
    if (!this.onLayout) return
    this.earthSpin.updateMatrixWorld(true)
    this.moonGroup.updateMatrixWorld(true)
    const project = (v) => {
      const p = v.clone().project(this.camera)
      return { x: (p.x * 0.5 + 0.5) * this.width, y: (-p.y * 0.5 + 0.5) * this.height, z: p.z }
    }
    const origin = new THREE.Vector3()
    this.earthSpin.getWorldPosition(origin)
    const moon = new THREE.Vector3()
    this.moonGroup.getWorldPosition(moon)
    const points = this.pins.map((pin) => {
      const wp = pin.getWorldPosition(new THREE.Vector3())
      const projected = project(wp)
      const center = project(origin)
      // 只有面向镜头的一侧才给标签
      const facing = wp.clone().sub(origin).normalize().dot(
        this.camera.position.clone().sub(origin).normalize()
      ) > 0.12
      return { ...pin.userData, ...projected, facing, center }
    })

    // 月面锚点：从地面局部坐标投影到屏幕。用地面半宽的像素跨度给 Vue 做缩放，
    // 并按透视深度给出 depth，让远处脚印略小，贴地感更自然。
    const moonCenter = project(moon)
    const edge = project(this.moonGround.localToWorld(new THREE.Vector3(9.5, 0, 0)))
    const moonPxRadius = Math.hypot(edge.x - moonCenter.x, edge.y - moonCenter.y)
    const toScreen = (localPos) => {
      const wp = this.moonGround.localToWorld(localPos.clone())
      const projected = project(wp)
      const facing = projected.z < 1 && projected.x > 0 && projected.x < this.width
      const depth = 26 / (26 - wp.z)
      return { ...projected, facing, depth }
    }
    const footprints = this.moonFootMarks.map((m) => ({ key: m.key, ...toScreen(m.pos) }))
    const astronaut = toScreen(this.moonAstroMark.pos)

    this.onLayout({
      earth: project(origin),
      earthRadius: 3.4,
      moon: moonCenter,
      moonRadius: moonPxRadius,
      footprints,
      astronaut,
      points,
      finished: this.finished
    })
  }

  #setStage(i) {
    if (i === this.stageIndex) return
    this.stageIndex = i
    this.onStage?.({ ...STAGES[i], index: i, total: STAGES.length })
  }

  skip() {
    if (this.finished) return
    this.t = INTRO_END
    this.playing = false
    this.finished = true
    this.#setStage(STAGES.length - 1)
    this.onEnd?.()
  }

  setReduced(value) {
    this.reduced = !!value
  }

  refresh() {
    this.#resize()
  }

  #update(t, dt) {
    const time = this.reduced ? t * 2.4 : t

    // ---- 星空 / 大爆炸 ----
    this.stars.material.opacity = sstep(4, 9, time) * 0.92
    const sc = time < 5 ? lerp(40, 0.4, Math.pow(clamp(time / 4.6), 2.2)) : 0.4 + 180 * (1 - Math.exp(-(time - 5) / 3.5))
    this.bang.material.uniforms.uScale.value = sc
    this.bang.material.uniforms.uHeat.value = sstep(4, 10, time)
    this.bang.material.uniforms.uAlpha.value = 1 - sstep(9, 13, time)
    this.bang.visible = time < 13.5
    this.bang.rotation.y = 0.08 * time + 0.02 * Math.pow(Math.min(time, 5), 2)

    if (time < 5) {
      const s = 0.6 + 1.8 * sstep(0, 4.8, time) + 0.12 * Math.sin(time * (4 + time))
      this.core.scale.set(s, s, 1)
      this.core.material.opacity = 0.45 + 0.55 * sstep(0, 4, time)
      this.ring.visible = false
    } else {
      const tau = time - 5
      const s = 2 + 120 * (1 - Math.exp(-tau * 1.5))
      this.core.scale.set(s, s, 1)
      this.core.material.opacity = Math.exp(-tau * 0.9)
      this.ring.visible = tau < 12
      const rs = 6 + 220 * (1 - Math.exp(-tau / 2))
      this.ring.scale.set(rs, rs, 1)
      this.ring.material.opacity = 0.75 * Math.exp(-tau * 0.5)
    }
    this.core.visible = time < 15

    // ---- 星系 ----
    const gOp = sstep(6, 9, time) * (1 - sstep(12, 15.5, time))
    this.galaxy.visible = gOp > 0.003
    this.galaxyMat.opacity = gOp
    this.galaxyCore.material.opacity = gOp * 0.85
    this.galaxy.scale.setScalar(lerp(0.06, 1, ease3(sstep(6, 10, time))) * (1 + 6 * Math.pow(sstep(12, 15, time), 2)))
    this.galaxy.rotation.y = time * 0.06

    // ---- 太阳系 ----
    const solarOp = sstep(9, 12, time) * (1 - sstep(15, 17.5, time))
    this.solar.visible = solarOp > 0.003
    this.sun.scale.setScalar(Math.max(0.001, sstep(9, 12, time) * 2.2))
    this.sunGlow.scale.setScalar(14 * sstep(9, 12, time))
    this.planets.forEach((p) => {
      p.orbit.material.opacity = solarOp * 0.28
      const a = p.a0 + time * p.w
      p.mesh.position.set(Math.cos(a) * p.r, 0, Math.sin(a) * p.r)
      p.mesh.scale.setScalar(Math.max(0.001, sstep(10.5, 13, time)))
      p.mesh.rotation.y = time * 0.3
    })

    // ---- 地球 / 月球 ----
    const finalK = sstep(16, 25, time)
    const earthVisible = time > 13.5
    this.earthSpin.visible = earthVisible
    this.earthMesh.rotation.y = time * 0.22
    // 定格时把 3D 地球对齐到参考图里的地球位置（图宽 54%、高 13%），
    // 覆盖静态图片中的地球，保留拖拽旋转与点击大洲的交互。
    const camDist = 38
    const halfH = camDist * Math.tan((26 * Math.PI) / 180)
    const halfW = halfH * this.camera.aspect
    const targetX = 0.08 * halfW
    const targetY = 1 - 2 * 0.13
    const earthY = targetY * halfH + 0.4
    this.earthSpin.position.set(lerp(0, targetX, finalK), lerp(0, earthY, finalK), lerp(0, -12, finalK))
    this.earthSpin.rotation.set(this.pitch, this.yaw, 0)
    this.earthSpin.scale.setScalar(lerp(0.1, 1, sstep(13.5, 16, time)))
    this.hits.forEach((h) => { h.visible = this.finished })
    this.pins.forEach((pin, i) => {
      const s = this.finished ? 1 + 0.16 * Math.sin(time * 2.2 + i * 0.6) : 1
      pin.scale.setScalar(s)
      pin.material.opacity = this.finished ? 1 : 0.6
    })

    // 定格后由整张月面参考图接管背景，程序化地面只在进入动画里出现
    this.moonGroup.visible = time > 17 && !this.finished
    // 月面从远方推近并铺满画面下方；定格时只看到地表近景与地平线，不出现完整月球
    this.moonGroup.position.set(lerp(0, 0, finalK), lerp(3.4, -4.2, finalK), lerp(-12, 0, finalK))
    this.moonGroup.scale.setScalar(lerp(0.1, 1, sstep(17, 20.5, time)))

    // ---- 飞船：从地球附近飞向月球 ----
    const flying = time > 17 && time < 24.5
    this.rocket.visible = flying
    this.rocketGlow.visible = flying
    if (flying) {
      const u = clamp((time - 17) / 7.5)
      const e = ease3(u)
      const from = this.earthSpin.position
      const to = new THREE.Vector3(12, -2.5, 0)
      this.rocket.position.set(
        lerp(from.x + 3.2, to.x - 2.6, e),
        lerp(from.y + 1.6, to.y + 1.2, e) + Math.sin(Math.PI * u) * 1.6,
        lerp(from.z, to.z, e)
      )
      const angle = Math.atan2(to.x - from.x, -(to.y - from.y))
      this.rocket.material.rotation = -angle * 0.35 + u * 0.4
      this.rocket.scale.setScalar(lerp(4.2, 2.2, e))
      this.rocketGlow.position.copy(this.rocket.position)
      this.rocketGlow.scale.setScalar(lerp(6, 3, e))
    }

    // ---- 相机 ----
    const cam = this.camera.position
    if (!this.finished) {
      let dist, hgt
      if (time < 5) dist = lerp(30, 18, sstep(0, 5, time))
      else dist = lerp(18, 92, ease3((time - 5) / 6))
      hgt = dist * 0.28 * sstep(4, 10, time)
      const ang = time * 0.03
      cam.set(Math.sin(ang) * dist, hgt, Math.cos(ang) * dist)
      const solarCam = new THREE.Vector3(Math.sin(0.3 + time * 0.012) * 42, 22, Math.cos(0.3 + time * 0.012) * 42)
      cam.lerp(solarCam, sstep(9, 12, time))
      const zoom = (scale) => {
        const target = new THREE.Vector3(0, 1, 0)
        const dir = cam.clone().sub(target).normalize()
        cam.copy(target).addScaledVector(dir, scale)
      }
      zoom(lerp(42, 11, sstep(13, 16, time)))
      cam.lerp(new THREE.Vector3(2, 3, 17), sstep(16, 20, time))
      cam.lerp(new THREE.Vector3(0, 0.4 * (this.zoom || 1), 26 * (this.zoom || 1)), sstep(21, 25.5, time))
    } else {
      cam.lerp(new THREE.Vector3(0, 0.4 * (this.zoom || 1), 26 * (this.zoom || 1)), 0.08)
    }
    this.camera.lookAt(0, 0, 0)
    this.camera.updateMatrixWorld()

    // ---- 阶段文本 ----
    let idx = 0
    for (let i = 0; i < STAGES.length; i += 1) if (time >= STAGES[i].t) idx = i
    this.#setStage(idx)

    this.#emitLayout()
  }

  #loop() {
    const tick = () => {
      if (this.disposed) return
      this.frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, this.clock.getDelta())
      if (this.playing && !this.finished) {
        this.t += dt
        if (this.t >= INTRO_END) {
          this.t = INTRO_END
          this.finished = true
          this.playing = false
          this.#setStage(STAGES.length - 1)
          this.onEnd?.()
        }
      }
      const animT = this.finished ? 26 + this.clock.elapsedTime * 0.001 : this.t
      this.#update(animT, dt)
      this.renderer.render(this.scene, this.camera)
    }
    tick()
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    window.removeEventListener('resize', this.handleResize)
    this.canvas.removeEventListener('pointerdown', this._down)
    this.canvas.removeEventListener('pointermove', this._move)
    this.canvas.removeEventListener('pointerup', this._up)
    this.canvas.removeEventListener('pointercancel', this._up)
    this.canvas.removeEventListener('wheel', this._wheel)
    this.scene?.traverse((o) => {
      if (o.userData?.shared) return
      o.geometry?.dispose?.()
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []
      for (const m of mats) {
        if (m.map?.userData?.shared) continue
        m.map?.dispose?.()
        m.dispose?.()
      }
    })
    this.renderer?.dispose()
  }
}

export { INTRO_END, STAGES }
