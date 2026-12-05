/**
 * 星门入口场景。
 *
 * 进入动画（一条时间轴，可跳过）：
 *   奇点 → 大爆炸 → 旋臂星系 → 太阳系 → 推近地球 → 飞船发射 → 地月转移 → 月球着陆 → 双球定格
 * 最终画面：
 *   左侧地球（可拖拽旋转、点击大洲光球进入动物世界）
 *   右侧月面地表（不显示完整月球，只看到脚下的月壤、陨石坑与远方地平线；
 *                 插旗宇航员与六面模块旗帜立在地面上）
 *
 * 两个来源页面：sapce_sonnet.html（演化）与 space_boat_sonnet.html（登月），
 * 这里把它们的视觉语言合并成同一套 Three.js 场景，避免在站内再挂一个独立 canvas。
 */
import * as THREE from 'three'
import { REGION_OUTLINES } from '../wildlife/regionShapes.js'
import { HABITATS } from '../wildlife/habitats.js'
import { dotTexture, earthTexture, glowTexture, rocketTexture } from './textures.js'
import { createMoonFigures } from './moonFigures.js'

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
    // 旗帜锚点：屏幕百分比基准 → 月面世界坐标（杆底），每帧投影回屏幕，缩放时才不会脱离月面
    this.footprintBasis = null
    this.footprintAnchors = null
  }

  init() {
    const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8))
    renderer.setClearColor(0x03060f, 1)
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
    this.#buildMoonFigures()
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
      this.#resize()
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

    // 月面是一个超大球体的顶部球冠：只露出地平线以下的弧形地面，
    // 与 space_boat_sonnet.html 最终画面的 finalSurf 圆弧一致。
    const R = 260
    const geo = new THREE.SphereGeometry(R, 120, 90, 0, Math.PI * 2, 0, 0.42)
    // 球冠顶点处贴图会拉伸成放射条纹，改用顶点颜色做月壤明暗与随机颗粒
    const pos = geo.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const tint = mulberry32(8123)
    for (let i = 0; i < pos.count; i += 1) {
      const y = pos.getY(i) / R
      const base = 0.56 + 0.2 * y + (tint() - 0.5) * 0.09
      const c = Math.max(0.28, Math.min(0.86, base))
      colors[i * 3] = c
      colors[i * 3 + 1] = c * 0.995
      colors[i * 3 + 2] = c * 1.02
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide
    }))
    group.add(ground)
    this.moonGround = ground
    this.moonRadiusWorld = R

    // 球面上散布陨石坑与碎石，近大远小，形成真实月壤的纵深感
    const rng = mulberry32(1969)
    const craterMat = new THREE.MeshBasicMaterial({
      color: 0x464850, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false
    })
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xa8abb2, roughness: 1, flatShading: true })
    const up = new THREE.Vector3(0, 1, 0)
    for (let i = 0; i < 190; i += 1) {
      // theta 从球顶向外张开，phi 绕轴；越靠球顶越近越清晰
      const theta = 0.04 + Math.pow(rng(), 1.9) * 0.36
      const phi = rng() * Math.PI * 2
      const n = new THREE.Vector3(
        Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi)
      )
      const p = n.clone().multiplyScalar(R - 0.4)
      if (rng() < 0.62) {
        const r = 0.4 + Math.pow(rng(), 2) * (theta > 0.2 ? 4.5 : 2.2)
        const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 28), craterMat)
        ring.position.copy(p)
        ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
        group.add(ring)
      } else {
        const s = 0.15 + Math.pow(rng(), 3) * 0.9
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat)
        rock.position.copy(p)
        rock.quaternion.setFromUnitVectors(up, n)
        rock.rotateY(rng() * 3)
        rock.scale.y = 0.55 + rng() * 0.5
        group.add(rock)
      }
    }
  }

  #buildMoonFigures() {
    // 3D 着陆器与宇航员：直接放在定格相机能看到的世界坐标上，不跟随月面球冠缩放。
    // 原点在月壤表面；x=-15.5 对应画面左侧约 10%，z 稍微靠近镜头让比例更大。
    const figures = createMoonFigures()
    figures.position.set(-13.8, -6.7, 3.2)
    figures.visible = false
    this.scene.add(figures)
    this.moonFigures = figures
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

    // 定格相机固定，预算出「屏幕右上方 72%W / 27%H」对应的世界坐标，
    // 让当前 3D 地球正好悬在 space_boat_sonnet 最终画面的地球位置。
    // 窄屏可见半宽只有桌面的 1/3，地球往下挪一点，避免压住顶部标题。
    const narrow = clamp((1.6 - this.camera.aspect) / 1.14)
    const cam = this.camera.clone()
    cam.position.set(0, 0.4 * (this.zoom || 1), 26 * (this.zoom || 1))
    cam.lookAt(0, 0, 0)
    cam.updateMatrixWorld()
    const ndc = new THREE.Vector3(2 * lerp(0.72, 0.56, narrow) - 1, 1 - 2 * lerp(0.27, 0.38, narrow), 0.5)
    const dir = ndc.unproject(cam).sub(cam.position).normalize()
    this.earthFinal = cam.position.clone().addScaledVector(dir, 28)

    // 窄屏的可见半宽只有桌面的 1/3，3D 出舱小场景必须往画面中间收并缩小，
    // 否则着陆器会被视锥直接裁掉。
    // 窄屏整组缩小（旗和手一起缩，握持关系不变），并略向左收，避免旗面被右边缘裁掉
    this.figuresX = lerp(-13.8, -3.4, narrow)
    this.figuresScaleBase = lerp(1, 0.62, narrow)
    if (this.moonFigures) this.moonFigures.position.x = this.figuresX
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

  /** 把大洲光球的屏幕位置交给 Vue，便于在 3D 地球上叠加可点的标签。 */
  #emitLayout() {
    if (!this.onLayout) return
    this.earthSpin.updateMatrixWorld(true)
    const project = (v) => {
      const p = v.clone().project(this.camera)
      return { x: (p.x * 0.5 + 0.5) * this.width, y: (-p.y * 0.5 + 0.5) * this.height, z: p.z }
    }
    const origin = new THREE.Vector3()
    this.earthSpin.getWorldPosition(origin)
    const center = project(origin)
    const camDir = this.camera.position.clone().sub(origin).normalize()
    const points = this.pins.map((pin) => {
      const wp = pin.getWorldPosition(new THREE.Vector3())
      const projected = project(wp)
      // 只有面向镜头的一侧才给标签
      const facing = wp.clone().sub(origin).normalize().dot(camDir) > 0.12
      return { ...pin.userData, ...projected, facing, center }
    })

    // 地球在屏幕上的半径，供 Vue 定位「地球 · 我们的家园」标签
    const edge = project(origin.clone().add(new THREE.Vector3(0, 3.4 * this.earthSpin.scale.x, 0)))
    const earthPxRadius = Math.hypot(edge.x - center.x, edge.y - center.y)

    // 旗帜投影：杆底世界锚点 → 当前屏幕位置，scale 随相机距离变化（近大远小）
    const flags = (this.footprintAnchors || []).map((a) => {
      const p = a.world.clone().project(this.camera)
      const dist = this.camera.position.distanceTo(a.world)
      return {
        key: a.key,
        x: (p.x * 0.5 + 0.5) * this.width,
        y: (-p.y * 0.5 + 0.5) * this.height,
        scale: clamp(a.baseDist / Math.max(0.001, dist), 0.45, 2.2)
      }
    })

    this.onLayout({
      earth: center,
      earthRadius: earthPxRadius,
      points,
      flags,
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

  /**
   * 把旗帜杆底的屏幕百分比基准反投影到月面平面，存成世界坐标锚点。
   * 之后每帧按当前相机投影回屏幕，滚轮缩放时旗帜就能真正插在月面上、不再漂移。
   */
  setFootprintBasis(list) {
    if (!list || !list.length) return
    const cam = this.camera.clone()
    cam.position.set(0, 0.4, 26) // 定格基准相机（zoom=1）
    cam.lookAt(0, 0, 0)
    cam.updateMatrixWorld()
    const groundY = -6.4
    this.footprintBasis = list
    this.footprintAnchors = list.map((p) => {
      const ndc = new THREE.Vector3((p.x / 100) * 2 - 1, 1 - (p.y / 100) * 2, 0.5)
      ndc.unproject(cam)
      const dir = ndc.sub(cam.position).normalize()
      const t = (groundY - cam.position.y) / dir.y
      const world = cam.position.clone().addScaledVector(dir, t)
      return { key: p.key, world, baseDist: cam.position.distanceTo(world) }
    })
  }

  refresh() {
    this.#resize()
  }

  #update(t, dt, realTime = t) {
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

    // ---- 地球 / 月面 ----
    const finalK = sstep(16, 25, time)
    const earthVisible = time > 13.5
    this.earthSpin.visible = earthVisible
    this.earthMesh.rotation.y = time * 0.22
    // 定格时把当前 3D 地球移到 space_boat_sonnet 的右上方位置（72%W / 27%H），
    // 保留拖拽旋转、点击大洲进入动物世界的交互。
    const target = this.earthFinal || new THREE.Vector3(9, 8, -12)
    this.earthSpin.position.set(
      lerp(0, target.x, finalK), lerp(0, target.y, finalK), lerp(0, target.z, finalK)
    )
    this.earthSpin.rotation.set(this.pitch, this.yaw, 0)
    this.earthSpin.scale.setScalar(lerp(0.1, 1, sstep(13.5, 16, time)))
    this.hits.forEach((h) => { h.visible = this.finished })
    this.pins.forEach((pin, i) => {
      const s = this.finished ? 1 + 0.16 * Math.sin(time * 2.2 + i * 0.6) : 1
      pin.scale.setScalar(s)
      pin.material.opacity = this.finished ? 1 : 0.6
    })

    // 月面球冠：定格时仍显示，地平线落在画面约 72% 高处
    this.moonGroup.visible = time > 17
    const moonY = -260 - 6.2
    this.moonGroup.position.set(
      lerp(0, 0, finalK), lerp(moonY + 14, moonY, finalK), lerp(-40, 0, finalK)
    )
    this.moonGroup.scale.setScalar(lerp(0.4, 1, sstep(17, 20.5, time)))

    // 出舱模型在飞船落地后才出现，随后宇航员持续挥手
    const figuresVisible = time > 20.5
    this.moonFigures.visible = figuresVisible
    if (figuresVisible) {
      this.moonFigures.scale.setScalar(
        lerp(0.86, 1, sstep(20.5, 23.5, time)) * (this.figuresScaleBase || 1)
      )
      this.moonFigures.userData.update?.(realTime)
    }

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
      this.#update(animT, dt, this.clock.elapsedTime)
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
