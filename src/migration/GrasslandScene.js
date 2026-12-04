/**
 * 3D 迁徙现场：塞伦盖蒂草原 + 马拉河渡口。
 *
 * 结构来自 animal_magration_sonnet.html，改成可挂载的类：
 * - 不再直接读写 DOM，状态通过 onState 回调交给 Vue
 * - 相机模式、时刻、速度、兽群规模都由外部控制
 *
 * 所有距离都是压缩过的示意尺度，地形高度与河道走向是程序生成的，不是真实地形。
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/* ================= 工具 ================= */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2

function hash2(i, j) {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453123
  return n - Math.floor(n)
}
function vnoise(x, y) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const u = fx * fx * (3 - 2 * fx)
  const v = fy * fy * (3 - 2 * fy)
  const a = hash2(ix, iy)
  const b = hash2(ix + 1, iy)
  const c = hash2(ix, iy + 1)
  const d = hash2(ix + 1, iy + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
function fbm(x, y) {
  let s = 0
  let amp = 0.5
  let f = 1
  for (let o = 0; o < 4; o += 1) {
    s += vnoise(x * f, y * f) * amp
    f *= 2.03
    amp *= 0.5
  }
  return s / 0.9375
}

/* ================= 迁徙路径（闭合环形） ================= */
const AX = 130
const AZ = 90
const WATER = -0.6
const pathX = (p) => (AX + 14 * Math.sin(3 * p + 0.5)) * Math.cos(p)
const pathZ = (p) => (AZ + 12 * Math.sin(2 * p + 1.0)) * Math.sin(p)

const N = 1200
const PX = new Float32Array(N + 1)
const PZ = new Float32Array(N + 1)
const TX = new Float32Array(N + 1)
const TZ = new Float32Array(N + 1)
let PATH_L = 0

;(function buildPath() {
  const M = 4000
  const rx = []
  const rz = []
  const cum = [0]
  for (let k = 0; k <= M; k += 1) {
    const p = (k / M) * Math.PI * 2
    rx[k] = pathX(p)
    rz[k] = pathZ(p)
    if (k > 0) cum[k] = cum[k - 1] + Math.hypot(rx[k] - rx[k - 1], rz[k] - rz[k - 1])
  }
  PATH_L = cum[M]
  let j = 0
  for (let k = 0; k <= N; k += 1) {
    const s = (k / N) * PATH_L
    while (j < M - 1 && cum[j + 1] < s) j += 1
    const t = (s - cum[j]) / (cum[j + 1] - cum[j])
    PX[k] = rx[j] + (rx[j + 1] - rx[j]) * t
    PZ[k] = rz[j] + (rz[j + 1] - rz[j]) * t
  }
  PX[N] = PX[0]
  PZ[N] = PZ[0]
  for (let k = 0; k < N; k += 1) {
    const pv = (k - 1 + N) % N
    const nx = (k + 1) % N
    const tx = PX[nx] - PX[pv]
    const tz = PZ[nx] - PZ[pv]
    const l = Math.hypot(tx, tz) || 1
    TX[k] = tx / l
    TZ[k] = tz / l
  }
  TX[N] = TX[0]
  TZ[N] = TZ[0]
})()

function pathAt(u, o) {
  const uu = u - Math.floor(u)
  const f = uu * N
  const i = Math.floor(f) % N
  const t = f - Math.floor(f)
  const j = i + 1
  o.x = PX[i] + (PX[j] - PX[i]) * t
  o.z = PZ[i] + (PZ[j] - PZ[i]) * t
  const tx = TX[i] + (TX[j] - TX[i]) * t
  const tz = TZ[i] + (TZ[j] - TZ[i]) * t
  const l = Math.hypot(tx, tz) || 1
  o.tx = tx / l
  o.tz = tz / l
  return o
}

const riverX = (z) => 18 * Math.sin(z * 0.022 + 0.8) + 6 * Math.sin(z * 0.07)

function distPath(x, z) {
  const p = Math.atan2(z / AZ, x / AX)
  return Math.hypot(x - pathX(p), z - pathZ(p))
}

function terrainH(x, z) {
  const rx = x / AX
  const rz = z / AZ
  const r = Math.hypot(rx, rz)
  const dP = distPath(x, z)
  const n = fbm(x * 0.012 + 10, z * 0.012 + 3)
  let base = 0.8 + smooth(0.3, 0.8, n) * 9 + (fbm(x * 0.05, z * 0.05) - 0.5) * 1.2
  base = 1.2 + (base - 1.2) * mix(0.22, 1, smooth(8, 70, dP))
  if (r > 1.4) {
    const rg = fbm(x * 0.008 + 50, z * 0.008 + 20)
    base += smooth(1.45, 2.6, r) * (25 + rg * 120)
  }
  const d = Math.abs(x - riverX(z))
  let c = 1 - smooth(8, 20, d)
  c *= 1 - smooth(1.3, 1.9, r)
  return mix(base, -2, c)
}

/* ================= 动物几何 ================= */
function colorBox(w, h, d, x, y, z, rx, ry, rz, hex) {
  const g = new THREE.BoxGeometry(w, h, d)
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(1, 1, 1)
    )
  )
  const c = new THREE.Color(hex)
  const n = g.attributes.position.count
  const a = new Float32Array(n * 3)
  for (let i = 0; i < n; i += 1) {
    a[i * 3] = c.r
    a[i * 3 + 1] = c.g
    a[i * 3 + 2] = c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}

function stripeTex(horizontal) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#f4f1ea'
  g.fillRect(0, 0, 256, 256)
  g.fillStyle = '#17140f'
  let p = -10
  while (p < 256) {
    const w = (6 + Math.random() * 9) * 0.8
    const sk = (Math.random() - 0.5) * 26
    g.beginPath()
    if (horizontal) {
      g.moveTo(0, p)
      g.lineTo(0, p + w)
      g.lineTo(256, p + w + sk)
      g.lineTo(256, p + sk)
    } else {
      g.moveTo(p, 0)
      g.lineTo(p + w, 0)
      g.lineTo(p + w + sk, 256)
      g.lineTo(p + sk, 256)
    }
    g.fill()
    p += w * 2.0 + Math.random() * 3
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

const wbGeo = mergeGeometries([
  colorBox(1.5, 0.72, 0.62, 0, 1.15, 0, 0, 0, 0, 0x5b5148),
  colorBox(0.7, 0.82, 0.66, 0.4, 1.28, 0, 0, 0, -0.05, 0x544a41),
  colorBox(0.6, 0.66, 0.6, -0.5, 1.1, 0, 0, 0, 0.05, 0x54493f),
  colorBox(0.55, 0.4, 0.34, 0.95, 1.4, 0, 0, 0, -0.4, 0x4a4139),
  colorBox(0.58, 0.36, 0.3, 1.3, 1.2, 0, 0, 0, -0.6, 0x2d2825),
  colorBox(0.25, 0.3, 0.34, 1.55, 1.02, 0, 0, 0, -0.5, 0x1d1917),
  colorBox(0.34, 0.07, 0.07, 1.14, 1.5, 0.2, 0.7, 0, 0.5, 0xd8d0bd),
  colorBox(0.34, 0.07, 0.07, 1.14, 1.5, -0.2, -0.7, 0, 0.5, 0xd8d0bd),
  colorBox(0.9, 0.24, 0.12, 0.8, 1.62, 0, 0, 0, -0.3, 0x1f1b19),
  colorBox(0.1, 0.3, 0.1, 1.5, 0.82, 0, 0, 0, 0, 0xe8e2d6),
  colorBox(0.08, 0.6, 0.08, -0.84, 0.95, 0, 0, 0, 0.2, 0x1f1b19)
])

const zbGeo = mergeGeometries([
  colorBox(1.35, 0.7, 0.58, 0, 1.08, 0, 0, 0, 0, 0xffffff),
  colorBox(0.5, 0.66, 0.3, 0.82, 1.52, 0, 0, 0, -0.5, 0xffffff),
  colorBox(0.62, 0.28, 0.26, 1.22, 1.92, 0, 0, 0, -0.5, 0xffffff),
  colorBox(0.22, 0.25, 0.28, 1.5, 1.78, 0, 0, 0, -0.5, 0x2a2522),
  colorBox(0.08, 0.2, 0.06, 1.0, 2.12, 0.1, 0, 0, 0, 0xffffff),
  colorBox(0.08, 0.2, 0.06, 1.0, 2.12, -0.1, 0, 0, 0, 0xffffff),
  colorBox(0.7, 0.2, 0.08, 0.72, 1.82, 0, 0, 0, -0.5, 0x151210),
  colorBox(0.5, 0.66, 0.56, -0.5, 1.06, 0, 0, 0, 0, 0xffffff),
  colorBox(0.07, 0.6, 0.07, -0.78, 0.95, 0, 0, 0, 0.2, 0x151210)
])

export class GrasslandScene {
  constructor(canvas, options = {}) {
    this.canvas = canvas
    this.onState = options.onState || (() => {})
    this.onPhase = options.onPhase || (() => {})
    this.low = (window.innerWidth || 1200) < 900
    this.hour = options.hour ?? 16.3
    this.auto = options.auto !== false
    this.speedMul = options.speed ?? 1
    this.cameraMode = options.camera || 'orbit'
    this.herdSize = options.herd ?? 150

    this.lastTime = performance.now()
    this.T = 0
    this.herdU = 0.02
    this.waterF = 1
    this.speed = 4
    this.fpsAcc = 0
    this.fpsN = 0
    this.infoAcc = 0
    this.water = false
    this.disposed = false

    this.herdCenter = new THREE.Vector3()
    this.prevCenter = new THREE.Vector3()
    this.lookT = new THREE.Vector3()
    this.camT = new THREE.Vector3()
    this.tmp = { x: 0, z: 0, tx: 0, tz: 0 }
    this.tmp2 = { x: 0, z: 0, tx: 0, tz: 0 }
    this.sunDir = new THREE.Vector3()
    this.moonDir = new THREE.Vector3()

    this.#init()
  }

  #init() {
    const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.low ? 1.5 : 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.0
    renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer = renderer

    const scene = new THREE.Scene()
    scene.fog = new THREE.Fog(0xaed4f0, 90, 650)
    this.scene = scene

    const camera = new THREE.PerspectiveCamera(55, 1, 0.3, 4000)
    this.camera = camera
    const controls = new OrbitControls(camera, this.canvas)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.maxPolarAngle = Math.PI / 2 - 0.04
    controls.minDistance = 5
    controls.maxDistance = 320
    this.controls = controls

    /* 灯光 */
    this.hemi = new THREE.HemisphereLight(0xbfdcff, 0x6b5a3a, 0.7)
    scene.add(this.hemi)
    const sun = new THREE.DirectionalLight(0xfff0d8, 3)
    sun.castShadow = true
    sun.shadow.mapSize.set(this.low ? 1024 : 1536, this.low ? 1024 : 1536)
    const sc = sun.shadow.camera
    sc.left = -70
    sc.right = 70
    sc.top = 70
    sc.bottom = -70
    sc.near = 1
    sc.far = 400
    sun.shadow.bias = -0.0004
    sun.shadow.normalBias = 0.5
    scene.add(sun, sun.target)
    this.sun = sun
    this.moon = new THREE.DirectionalLight(0x8fa8ff, 0)
    scene.add(this.moon)

    this.#buildSky()
    this.#buildTerrain()
    this.#buildWater()
    this.#buildVegetation()
    this.#buildClouds()
    this.#buildHerd(this.herdSize)
    this.#buildFlocks()
    this.#buildParticles()

    pathAt(this.herdU, this.tmp)
    this.herdCenter.set(this.tmp.x, terrainH(this.tmp.x, this.tmp.z) + 1, this.tmp.z)
    this.prevCenter.copy(this.herdCenter)
    camera.position.set(this.herdCenter.x + 30, this.herdCenter.y + 13, this.herdCenter.z + 27)
    controls.target.copy(this.herdCenter)
    this.#applyTime(this.hour)

    this.resizeObs = new ResizeObserver(() => this.resize())
    this.resizeObs.observe(this.canvas)
    this.resize()
    this.renderer.setAnimationLoop(() => this.#tick())
  }

  /* ---------- 天空 ---------- */
  #buildSky() {
    const skyGroup = new THREE.Group()
    this.scene.add(skyGroup)
    this.skyGroup = skyGroup

    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new THREE.Color() },
        mid: { value: new THREE.Color() },
        sunDir: { value: new THREE.Vector3(0, 1, 0) },
        sunColor: { value: new THREE.Color() },
        sunI: { value: 1 },
        night: { value: 0 }
      },
      vertexShader: 'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `
      uniform vec3 top;uniform vec3 mid;uniform vec3 sunDir;uniform vec3 sunColor;uniform float sunI;uniform float night;
      varying vec3 vDir;
      void main(){
        vec3 d=normalize(vDir);float h=clamp(d.y,0.0,1.0);
        vec3 col=mix(mid,top,sqrt(h));
        col=mix(col,mid*0.6,clamp(-d.y*3.0,0.0,1.0));
        float s=max(dot(d,sunDir),0.0);
        float s2=s*s;
        float s8=s2*s2*s2*s2;
        col+=sunColor*(s2*0.18+s8*0.35)*sunI;
        col+=sunColor*step(0.9994,s)*3.0*sunI;
        float m=max(dot(d,-sunDir),0.0);
        col+=vec3(0.85,0.9,1.0)*step(0.9994,m)*1.2*night;
        gl_FragColor=vec4(col,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    })
    const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), this.skyMat)
    skyMesh.renderOrder = -10
    skyGroup.add(skyMesh)

    const starGeo = new THREE.BufferGeometry()
    const n = 1800
    const a = new Float32Array(n * 3)
    for (let i = 0; i < n; i += 1) {
      const u = Math.random()
      const v = Math.random() * Math.PI * 2
      const y = u * 0.98 + 0.02
      const rr = Math.sqrt(1 - y * y)
      a[i * 3] = Math.cos(v) * rr * 1700
      a[i * 3 + 1] = y * 1700
      a[i * 3 + 2] = Math.sin(v) * rr * 1700
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(a, 3))
    this.starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.8,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false
    })
    skyGroup.add(new THREE.Points(starGeo, this.starMat))
  }

  /* ---------- 地形 ---------- */
  #buildTerrain() {
    const W = 800
    const D = 560
    const g = new THREE.PlaneGeometry(W, D, this.low ? 160 : 240, this.low ? 112 : 168)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    const cnt = pos.count
    for (let i = 0; i < cnt; i += 1) pos.setY(i, terrainH(pos.getX(i), pos.getZ(i)))
    g.computeVertexNormals()
    const nor = g.attributes.normal
    const col = new Float32Array(cnt * 3)
    const cA = new THREE.Color(0xa59a4a)
    const cB = new THREE.Color(0x7d9444)
    const cDry = new THREE.Color(0xc4a96a)
    const cLush = new THREE.Color(0x5f8c3a)
    const cSand = new THREE.Color(0xcdb98a)
    const cMud = new THREE.Color(0x66563d)
    const cRock = new THREE.Color(0x7b7468)
    const cSnow = new THREE.Color(0xeef2f5)
    const c = new THREE.Color()
    for (let i = 0; i < cnt; i += 1) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      c.copy(cA).lerp(cB, fbm(x * 0.03, z * 0.03))
      c.lerp(cDry, smooth(0.45, 0.75, fbm(x * 0.01 + 7, z * 0.01 + 9)) * 0.7)
      const d = Math.abs(x - riverX(z))
      c.lerp(cLush, Math.exp(-d / 45) * 0.55)
      c.lerp(cSand, smooth(1.1, 0.2, y) * 0.9)
      c.lerp(cMud, smooth(0.1, -1.2, y))
      const ny = nor.getY(i)
      c.lerp(cRock, Math.max(smooth(0.9, 0.65, ny), smooth(22, 48, y)))
      c.lerp(cSnow, smooth(75, 105, y) * smooth(0.95, 0.75, ny + 0.1))
      const j = 0.92 + Math.random() * 0.16
      col[i * 3] = c.r * j
      col[i * 3 + 1] = c.g * j
      col[i * 3 + 2] = c.b * j
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }))
    m.receiveShadow = true
    this.scene.add(m)
    this.terrain = m
  }

  /* ---------- 河流 ---------- */
  #buildWater() {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const g = c.getContext('2d')
    g.fillStyle = '#7fb7c8'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 220; i += 1) {
      g.strokeStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.18})`
      g.lineWidth = 1 + Math.random() * 2
      const x = Math.random() * 256
      const y = Math.random() * 256
      const l = 8 + Math.random() * 30
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + 6, y + l / 2, x, y + l)
      g.stroke()
    }
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(10, 50)
    t.colorSpace = THREE.SRGBColorSpace
    this.waterTex = t

    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 560).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: 0x2d8aa6,
        map: t,
        transparent: true,
        opacity: 0.8,
        roughness: 0.12,
        metalness: 0.05
      })
    )
    water.position.y = WATER
    this.scene.add(water)
    this.water = water
  }

  /* ---------- 植被 ---------- */
  #buildVegetation() {
    const rnd = Math.random
    const trunkG = new THREE.CylinderGeometry(0.1, 0.2, 3.4, 5).translate(0, 1.7, 0)
    const canopyG = new THREE.SphereGeometry(1, 8, 6).scale(3.2, 0.75, 3.2).translate(0, 3.7, 0)
    const T = this.low ? 110 : 170
    const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x5a4430, roughness: 1 }), T)
    const canopies = new THREE.InstancedMesh(
      canopyG,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }),
      T
    )
    trunks.castShadow = canopies.castShadow = true
    canopies.receiveShadow = true
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const p = new THREE.Vector3()
    const s = new THREE.Vector3()
    const c = new THREE.Color()
    let k = 0
    let tries = 0
    while (k < T && tries < 8000) {
      tries += 1
      const x = (rnd() - 0.5) * 560
      const z = (rnd() - 0.5) * 400
      const r = Math.hypot(x / AX, z / AZ)
      if (r > 1.55) continue
      const h = terrainH(x, z)
      if (h < 1.3 || distPath(x, z) < 10) continue
      const sc = 0.7 + rnd() * 0.9
      e.set((rnd() - 0.5) * 0.12, rnd() * 6.28, (rnd() - 0.5) * 0.12)
      q.setFromEuler(e)
      p.set(x, h - 0.1, z)
      s.set(sc, sc * (0.85 + rnd() * 0.4), sc)
      m.compose(p, q, s)
      trunks.setMatrixAt(k, m)
      canopies.setMatrixAt(k, m)
      c.setHSL(0.2 + rnd() * 0.07, 0.4 + rnd() * 0.2, 0.28 + rnd() * 0.12)
      canopies.setColorAt(k, c)
      k += 1
    }
    trunks.count = k
    canopies.count = k
    this.scene.add(trunks, canopies)
    this.trees = [trunks, canopies]

    const G = this.low ? 3200 : 7000
    const grass = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.15, 1, 3).translate(0, 0.5, 0),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      G
    )
    grass.receiveShadow = false
    k = 0
    tries = 0
    while (k < G && tries < 40000) {
      tries += 1
      const x = (rnd() - 0.5) * 620
      const z = (rnd() - 0.5) * 440
      const r = Math.hypot(x / AX, z / AZ)
      if (r > 1.6) continue
      const h = terrainH(x, z)
      if (h < 0.9) continue
      const sc = 0.5 + rnd() * 0.9
      q.setFromEuler(e.set((rnd() - 0.5) * 0.3, rnd() * 6.28, (rnd() - 0.5) * 0.3))
      m.compose(p.set(x, h - 0.05, z), q, s.set(sc, sc * (0.7 + rnd() * 0.8), sc))
      grass.setMatrixAt(k, m)
      c.setHSL(0.15 + rnd() * 0.1, 0.45 + rnd() * 0.2, 0.32 + rnd() * 0.15)
      grass.setColorAt(k, c)
      k += 1
    }
    grass.count = k
    this.scene.add(grass)
    this.grass = grass

    const R = this.low ? 40 : 70
    const rocks = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 1, flatShading: true }),
      R
    )
    rocks.castShadow = rocks.receiveShadow = true
    k = 0
    tries = 0
    while (k < R && tries < 4000) {
      tries += 1
      const x = (rnd() - 0.5) * 560
      const z = (rnd() - 0.5) * 400
      if (Math.hypot(x / AX, z / AZ) > 1.5 || distPath(x, z) < 8) continue
      const h = terrainH(x, z)
      if (h < -0.3) continue
      const sc = 0.4 + rnd() * 1.6
      q.setFromEuler(e.set(rnd() * 3, rnd() * 3, rnd() * 3))
      m.compose(p.set(x, h + sc * 0.25, z), q, s.set(sc * 1.2, sc * 0.7, sc))
      rocks.setMatrixAt(k, m)
      c.setHSL(0.09, 0.06, 0.35 + rnd() * 0.2)
      rocks.setColorAt(k, c)
      k += 1
    }
    rocks.count = k
    this.scene.add(rocks)
    this.rocks = rocks
  }

  /* ---------- 云 ---------- */
  #buildClouds() {
    this.cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x111111 })
    this.clouds = []
    const n = this.low ? 10 : 18
    for (let i = 0; i < n; i += 1) {
      const g = new THREE.Group()
      const cnt = 5 + Math.floor(Math.random() * 5)
      for (let j = 0; j < cnt; j += 1) {
        const r = 7 + Math.random() * 10
        const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), this.cloudMat)
        b.position.set((j - cnt / 2) * 9 + Math.random() * 6, Math.random() * 5, (Math.random() - 0.5) * 14)
        b.scale.y = 0.5
        g.add(b)
      }
      g.position.set((Math.random() - 0.5) * 1100, 95 + Math.random() * 60, (Math.random() - 0.5) * 700)
      g.userData.v = 1.5 + Math.random() * 2
      this.scene.add(g)
      this.clouds.push(g)
    }
  }

  /* ---------- 兽群 ---------- */
  #buildHerd(n) {
    if (this.herdGroup) {
      this.scene.remove(this.herdGroup)
      this.herdGroup.traverse((o) => {
        if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose?.()
      })
    }
    if (this.herdGroup) {
      this.scene.remove(this.herdGroup)
      this.herdGroup.traverse((o) => {
        if (o.isInstancedMesh) o.dispose?.()
        if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose?.()
      })
    }
    const group = new THREE.Group()
    this.herdGroup = group
    this.herd = []

    if (!this.wbMat) {
      this.wbMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
      this.zbMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: stripeTex(false), roughness: 0.85 })
      this.legGeo = new THREE.BoxGeometry(0.13, 0.85, 0.13).translate(0, -0.425, 0)
      this.wbLegMat = new THREE.MeshStandardMaterial({ color: 0x3a342e, roughness: 0.9 })
      this.zbLegMat = new THREE.MeshStandardMaterial({ map: stripeTex(true), roughness: 0.85 })
    }
    // 这几份几何是全体兽群共用的：重建兽群数量时不能跟着销毁
    wbGeo.userData.shared = true
    zbGeo.userData.shared = true
    this.legGeo.userData.shared = true

    const pts = []
    let tries = 0
    let sf = 1
    while (pts.length < n && tries < n * 600) {
      tries += 1
      if (tries % 300 === 0) sf *= 1.08
      const al = gauss() * 18 * sf
      const la = clamp(gauss() * 7.5 * sf, -16 * sf, 16 * sf)
      let ok = true
      for (const p of pts) {
        const dx = p[0] - al
        const dz = p[1] - la
        if (dx * dx + dz * dz < 5.8) {
          ok = false
          break
        }
      }
      if (ok) pts.push([al, la])
    }

    const data = pts.map(([along, lat]) => ({
      type: Math.random() < 0.28 ? 1 : 0,
      scale: (Math.random() < 0.12 ? 0.62 : 1) * (0.92 + Math.random() * 0.16),
      along,
      lat,
      f1: 0.3 + Math.random() * 0.4,
      p1: Math.random() * 6.28,
      f2: 0.2 + Math.random() * 0.3,
      p2: Math.random() * 6.28,
      gait: 0.9 + Math.random() * 0.25,
      ph: Math.random() * 6.28,
      x: 0,
      y: 0,
      z: 0,
      water: false
    }))

    // 实例化：150 头动物从 750 次绘制压到 4 次。逐帧只更新实例矩阵，步态不变。
    this.bodyInst = []
    this.legInst = []
    for (let type = 0; type < 2; type += 1) {
      const count = data.filter((a) => a.type === type).length
      const body = new THREE.InstancedMesh(
        type ? zbGeo : wbGeo,
        type ? this.zbMat : this.wbMat,
        Math.max(1, count)
      )
      body.count = count
      body.castShadow = true
      body.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      const legs = new THREE.InstancedMesh(
        this.legGeo,
        type ? this.zbLegMat : this.wbLegMat,
        Math.max(4, count * 4)
      )
      legs.count = count * 4
      legs.castShadow = false
      legs.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      group.add(body, legs)
      this.bodyInst[type] = body
      this.legInst[type] = legs
    }
    const idx = [0, 0]
    for (const a of data) a.idx = idx[a.type]++

    this.herd = data
    this.scene.add(group)
    this.herdCount = this.herd.length
  }

  /* ---------- 候鸟 ---------- */
  #buildFlocks() {
    const wingGeo = (() => {
      const g = new THREE.BufferGeometry()
      const v = [0.3, 0, 0, -0.1, 0, 1.6, -0.6, 0, 1.5, 0.3, 0, 0, -0.6, 0, 1.5, -0.3, 0, 0]
      const w = [1, 1, 1, 0.25, 0.25, 0.28, 0.25, 0.25, 0.28, 1, 1, 1, 0.25, 0.25, 0.28, 1, 1, 1]
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
      const c = new THREE.Color(0xeeeeea)
      const d = new THREE.Color(0x35353b)
      const col = []
      const ids = [0, 1, 1, 0, 1, 0]
      for (const t of ids) {
        const cc = t ? d : c
        col.push(cc.r, cc.g, cc.b)
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
      g.computeVertexNormals()
      return g
    })()
    this.wingGeo = wingGeo
    const wingMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    this.wingMat = wingMat
    const birdBodyGeo = mergeGeometries(
      [
        new THREE.ConeGeometry(0.17, 0.95, 6).rotateZ(-Math.PI / 2).translate(0, 0, 0),
        new THREE.SphereGeometry(0.13, 6, 5).translate(0.55, 0.05, 0),
        new THREE.ConeGeometry(0.04, 0.3, 4).rotateZ(-Math.PI / 2).translate(0.78, 0.04, 0),
        new THREE.BoxGeometry(0.4, 0.02, 0.25).translate(-0.55, 0, 0)
      ].map((g) => {
        g.deleteAttribute('uv')
        return g.index ? g.toNonIndexed() : g
      })
    )
    this.birdBodyGeo = birdBodyGeo
    const birdBodyMat = new THREE.MeshLambertMaterial({ color: 0xf2f0ea })
    this.birdBodyMat = birdBodyMat

    const makeBird = () => {
      const g = new THREE.Group()
      g.rotation.order = 'YXZ'
      g.add(new THREE.Mesh(birdBodyGeo, birdBodyMat))
      const wr = new THREE.Mesh(wingGeo, wingMat)
      const wl = new THREE.Mesh(wingGeo, wingMat)
      wr.position.set(0.05, 0.05, 0.08)
      wl.position.set(0.05, 0.05, -0.08)
      wl.scale.z = -1
      g.add(wr, wl)
      g.scale.setScalar(1.15)
      return { g, wr, wl }
    }

    this.flocks = []
    const makeFlock = (n, speed, lat, h, u0) => {
      const f = { n, speed, lat, h, u: u0, birds: [] }
      for (let i = 0; i < n; i += 1) {
        const b = makeBird()
        const row = Math.ceil(i / 2)
        const side = i % 2 ? 1 : -1
        b.along = -row * 3.0 - (i ? Math.random() * 0.6 : 0)
        b.lat = i ? side * row * 2.6 + (Math.random() - 0.5) * 0.8 : 0
        b.dy = -row * 0.05 + (Math.random() - 0.5) * 0.5
        b.ph = Math.random() * 6.28
        b.fr = 6.5 + Math.random() * 1.2
        this.scene.add(b.g)
        f.birds.push(b)
      }
      this.flocks.push(f)
    }
    makeFlock(this.low ? 17 : 27, 11, 0, 30, 0.05)
    makeFlock(this.low ? 10 : 15, 8.5, 34, 44, 0.55)
    this.birdCount = this.flocks.reduce((s, f) => s + f.n, 0)
  }

  /* ---------- 尘土与水花 ---------- */
  #buildParticles() {
    const DN = this.low ? 320 : 600
    this.DN = DN
    this.dPos = new Float32Array(DN * 3)
    this.dSize = new Float32Array(DN)
    this.dAlpha = new Float32Array(DN)
    this.dCol = new Float32Array(DN * 3)
    this.dVel = new Float32Array(DN * 3)
    this.dLife = new Float32Array(DN)
    this.dMax = new Float32Array(DN)
    this.dSplash = new Uint8Array(DN)
    this.dBase = new Float32Array(DN)
    this.dS0 = new Float32Array(DN)
    this.dIdx = 0
    this.dAcc = 0

    const dGeo = new THREE.BufferGeometry()
    dGeo.setAttribute('position', new THREE.BufferAttribute(this.dPos, 3).setUsage(THREE.DynamicDrawUsage))
    dGeo.setAttribute('size', new THREE.BufferAttribute(this.dSize, 1).setUsage(THREE.DynamicDrawUsage))
    dGeo.setAttribute('alpha', new THREE.BufferAttribute(this.dAlpha, 1).setUsage(THREE.DynamicDrawUsage))
    dGeo.setAttribute('pcolor', new THREE.BufferAttribute(this.dCol, 3))
    this.dGeo = dGeo

    this.dustMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { lightK: { value: 1 } },
      vertexShader: `attribute float size;attribute float alpha;attribute vec3 pcolor;varying float vA;varying vec3 vC;
       void main(){vA=alpha;vC=pcolor;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=size*(320.0/-mv.z);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float lightK;varying float vA;varying vec3 vC;
       void main(){float d=length(gl_PointCoord-0.5);float a=smoothstep(0.5,0.1,d)*vA;if(a<0.01)discard;gl_FragColor=vec4(vC*lightK,a);}`
    })
    this.dust = new THREE.Points(dGeo, this.dustMat)
    this.dust.frustumCulled = false
    this.scene.add(this.dust)
  }

  #spawnParticles(dt, speed) {
    if (speed < 0.2 || !this.herd.length) return
    this.dAcc += dt * 130 * (speed / 4)
    while (this.dAcc >= 1) {
      this.dAcc -= 1
      const a = this.herd[Math.floor(Math.random() * this.herd.length)]
      const i = (this.dIdx += 1) % this.DN
      const sp = a.water
      this.dSplash[i] = sp ? 1 : 0
      this.dPos[i * 3] = a.x + (Math.random() - 0.5) * 0.8
      this.dPos[i * 3 + 1] = a.y + (sp ? 0 : 0.15)
      this.dPos[i * 3 + 2] = a.z + (Math.random() - 0.5) * 0.8
      this.dVel[i * 3] = (Math.random() - 0.5) * (sp ? 1.6 : 0.8) + 0.5
      this.dVel[i * 3 + 1] = sp ? 1.5 + Math.random() * 2.4 : 0.3 + Math.random() * 0.7
      this.dVel[i * 3 + 2] = (Math.random() - 0.5) * (sp ? 1.6 : 0.8)
      this.dMax[i] = this.dLife[i] = sp ? 0.7 + Math.random() * 0.5 : 1.6 + Math.random() * 1.6
      this.dS0[i] = sp ? 0.35 + Math.random() * 0.3 : 0.9 + Math.random() * 1.0
      this.dBase[i] = sp ? 0.8 : 0.4
      const c = sp ? [0.85, 0.93, 0.98] : [0.62, 0.5, 0.36]
      this.dCol[i * 3] = c[0]
      this.dCol[i * 3 + 1] = c[1]
      this.dCol[i * 3 + 2] = c[2]
    }
  }

  #updateParticles(dt) {
    for (let i = 0; i < this.DN; i += 1) {
      if (this.dLife[i] <= 0) {
        this.dAlpha[i] = 0
        continue
      }
      this.dLife[i] -= dt
      const k = this.dLife[i] / this.dMax[i]
      if (this.dSplash[i]) this.dVel[i * 3 + 1] -= 9 * dt
      this.dPos[i * 3] += this.dVel[i * 3] * dt
      this.dPos[i * 3 + 1] += this.dVel[i * 3 + 1] * dt
      this.dPos[i * 3 + 2] += this.dVel[i * 3 + 2] * dt
      this.dSize[i] = this.dS0[i] * (this.dSplash[i] ? 1 : 1 + (1 - k) * 2.2)
      this.dAlpha[i] = Math.max(0, k) * this.dBase[i]
    }
    this.dGeo.attributes.position.needsUpdate = true
    this.dGeo.attributes.size.needsUpdate = true
    this.dGeo.attributes.alpha.needsUpdate = true
  }

  /* ---------- 昼夜 ---------- */
  #applyTime(h) {
    const C = (hex) => new THREE.Color(hex)
    const P = {
      topN: C(0x040714), topG: C(0x3f5f95), topD: C(0x2f78d0),
      midN: C(0x0d1630), midG: C(0xf2a066), midD: C(0xaed4f0),
      sunG: C(0xff9a55), sunD: C(0xfff1da),
      clN: C(0x1a2036), clG: C(0xffc4a0), clD: C(0xffffff)
    }
    const bl = (out, n, g, d, wn, wg, wd) => {
      out.r = n.r * wn + g.r * wg + d.r * wd
      out.g = n.g * wn + g.g * wg + d.g * wd
      out.b = n.b * wn + g.b * wg + d.b * wd
      return out
    }
    const tc = new THREE.Color()
    const mc = new THREE.Color()
    const a = ((h - 6) / 12) * Math.PI
    this.sunDir.set(Math.cos(a) * 0.85, Math.sin(a), 0.45).normalize()
    this.moonDir.copy(this.sunDir).negate()
    const e = this.sunDir.y
    const wD = smooth(0.12, 0.45, e)
    const wN = smooth(0.04, -0.14, e)
    const wG = clamp(1 - wD - wN, 0, 1)
    this.skyMat.uniforms.top.value.copy(bl(tc, P.topN, P.topG, P.topD, wN, wG, wD))
    bl(mc, P.midN, P.midG, P.midD, wN, wG, wD)
    this.skyMat.uniforms.mid.value.copy(mc)
    this.scene.fog.color.copy(mc)
    this.skyMat.uniforms.sunDir.value.copy(this.sunDir)
    this.skyMat.uniforms.sunColor.value.copy(bl(tc, P.sunG, P.sunG, P.sunD, 0, wG + wN, wD))
    this.skyMat.uniforms.sunI.value = smooth(-0.12, 0.08, e)
    this.skyMat.uniforms.night.value = wN
    this.starMat.opacity = clamp(wN * 1.2, 0, 1)
    this.sun.color.copy(bl(tc, P.sunG, P.sunG, P.sunD, 0, wG + wN, wD))
    this.sun.intensity = 3.1 * smooth(-0.02, 0.3, e)
    this.moon.intensity = 0.5 * smooth(0.05, -0.2, e)
    this.hemi.color.copy(mc)
    this.hemi.groundColor.setRGB(0.2, 0.16, 0.1).multiplyScalar(mix(0.35, 1, smooth(-0.1, 0.4, e)))
    this.hemi.intensity = mix(0.28, 0.8, smooth(-0.1, 0.4, e))
    this.cloudMat.color.copy(bl(tc, P.clN, P.clG, P.clD, wN, wG, wD))
    this.dustMat.uniforms.lightK.value = mix(0.15, 1, smooth(-0.1, 0.35, e))
    this.nightK = wN
  }

  /* ---------- 对外控制 ---------- */
  setHour(h) {
    this.hour = h
    this.#applyTime(h)
  }

  setAuto(on) {
    this.auto = on
  }

  setSpeed(v) {
    this.speedMul = v
  }

  setHerd(n) {
    this.herdSize = n
    this.#buildHerd(n)
  }

  setCameraMode(mode) {
    this.cameraMode = mode
    this.controls.enabled = mode === 'orbit'
    if (mode === 'orbit') this.controls.target.copy(this.herdCenter)
    else this.lookT.copy(this.controls.target)
  }

  /** 切到 2D 地图时停掉渲染，别在后台白烧 GPU。 */
  setPaused(on) {
    this.paused = on
    if (!on) this.lastTime = performance.now()
  }

  resize() {
    const w = this.canvas.clientWidth || 1
    const h = this.canvas.clientHeight || 1
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / Math.max(1, h)
    this.camera.updateProjectionMatrix()
  }

  /* ---------- 主循环 ---------- */
  #tick() {
    if (this.disposed) return
    const now = performance.now()
    const rawDt = Math.min((now - this.lastTime) / 1000, 0.5)
    const dt = Math.min(rawDt, 0.05)
    this.lastTime = now
    if (this.paused) return
    this.T += dt
    const T = this.T

    if (this.auto) {
      this.hour = (this.hour + dt * 0.1) % 24
      this.#applyTime(this.hour)
    }

    const tmp = this.tmp
    const tmp2 = this.tmp2
    pathAt(this.herdU, tmp)
    const hC = terrainH(tmp.x, tmp.z)
    this.waterF += ((hC < -0.2 ? 0.6 : 1) - this.waterF) * Math.min(1, dt * 1.5)
    this.speed = 4 * this.speedMul * this.waterF
    this.herdU = (this.herdU + (this.speed * dt) / PATH_L) % 1
    this.herdCenter.set(tmp.x, Math.max(hC, -1) + 1, tmp.z)

    const gaitRate = 2.7 * this.speed
    const amp = clamp(this.speed / 3, 0, 1) * 0.6
    // 复用的矩阵对象：逐帧不要 new，否则 150 头动物每秒制造上千个临时对象
    if (!this.mBody) {
      this.mPos = new THREE.Vector3()
      this.mScale = new THREE.Vector3()
      this.mQuatY = new THREE.Quaternion()
      this.mQuatZ = new THREE.Quaternion()
      this.mBody = new THREE.Matrix4()
      this.mLeg = new THREE.Matrix4()
      this.mWorld = new THREE.Matrix4()
      this.YAXIS = new THREE.Vector3(0, 1, 0)
      this.ZAXIS = new THREE.Vector3(0, 0, 1)
      this.LEG_X = [0.5, 0.5, -0.5, -0.5]
      this.LEG_Z = [0.2, -0.2, 0.2, -0.2]
    }
    for (const a of this.herd) {
      const u = this.herdU + (a.along + Math.sin(T * a.f1 + a.p1) * 1.2) / PATH_L
      pathAt(u, tmp2)
      const lat = a.lat + Math.sin(T * a.f2 + a.p2) * 0.5
      const x = tmp2.x - tmp2.tz * lat
      const z = tmp2.z + tmp2.tx * lat
      const h = terrainH(x, z)
      const gy = Math.max(h, -1.0)
      a.ph += dt * gaitRate * a.gait
      const s = Math.sin(a.ph)
      const bob = Math.abs(s) * 0.05 * clamp(this.speed / 3, 0, 1)
      const ry = Math.atan2(-tmp2.tz, tmp2.tx) + Math.sin(T * a.f1 * 2 + a.p2) * 0.05
      const sc = a.scale * (a.type ? 0.95 : 1)

      this.mPos.set(x, gy + bob * a.scale, z)
      this.mScale.setScalar(sc)
      this.mQuatY.setFromAxisAngle(this.YAXIS, ry)
      this.mBody.compose(this.mPos, this.mQuatY, this.mScale)
      this.bodyInst[a.type].setMatrixAt(a.idx, this.mBody)

      const hip = a.type ? 0.8 : 0.85
      const swing = [s * amp, -s * amp, -s * amp, s * amp]
      for (let j = 0; j < 4; j += 1) {
        this.mPos.set(this.LEG_X[j], hip, this.LEG_Z[j])
        this.mScale.set(1, a.type ? 0.92 : 1, 1)
        this.mQuatZ.setFromAxisAngle(this.ZAXIS, swing[j])
        this.mLeg.compose(this.mPos, this.mQuatZ, this.mScale)
        this.mWorld.multiplyMatrices(this.mBody, this.mLeg)
        this.legInst[a.type].setMatrixAt(a.idx * 4 + j, this.mWorld)
      }
      a.x = x
      a.y = gy
      a.z = z
      a.water = h < WATER + 0.15
    }
    for (let t = 0; t < 2; t += 1) {
      this.bodyInst[t].instanceMatrix.needsUpdate = true
      this.legInst[t].instanceMatrix.needsUpdate = true
    }
    this.#spawnParticles(dt, this.speed)
    this.#updateParticles(dt)

    for (const f of this.flocks) {
      f.u = (f.u + (f.speed * dt) / PATH_L) % 1
      for (const b of f.birds) {
        const u = f.u + b.along / PATH_L
        pathAt(u, tmp2)
        pathAt(u + 7 / PATH_L, tmp)
        const lat = f.lat + b.lat + Math.sin(T * 0.8 + b.ph) * 0.4
        b.g.position.set(
          tmp2.x - tmp2.tz * lat,
          f.h + Math.sin(T * 1.2 + b.ph) * 0.7 + b.dy,
          tmp2.z + tmp2.tx * lat
        )
        const y1 = Math.atan2(-tmp2.tz, tmp2.tx)
        const y2 = Math.atan2(-tmp.tz, tmp.tx)
        let dth = y2 - y1
        while (dth > Math.PI) dth -= Math.PI * 2
        while (dth < -Math.PI) dth += Math.PI * 2
        b.g.rotation.set(-clamp(dth * 14, -0.5, 0.5), y1, Math.sin(T * b.fr + b.ph) * 0.05)
        const fl = Math.sin(T * b.fr + b.ph) * 0.55 + Math.sin(T * 0.7 + b.ph) * 0.15
        b.wr.rotation.x = fl
        b.wl.rotation.x = -fl
      }
    }

    for (const c of this.clouds) {
      c.position.x += c.userData.v * dt
      if (c.position.x > 620) c.position.x = -620
    }
    this.waterTex.offset.y -= dt * 0.012
    this.waterTex.offset.x = Math.sin(T * 0.15) * 0.02

    this.sun.position.copy(this.herdCenter).addScaledVector(this.sunDir, 150)
    this.sun.target.position.copy(this.herdCenter)
    this.sun.target.updateMatrixWorld()
    this.moon.position.copy(this.herdCenter).addScaledVector(this.moonDir, 150)
    this.moon.target.position.copy(this.herdCenter)

    const delta = this.herdCenter.clone().sub(this.prevCenter)
    this.prevCenter.copy(this.herdCenter)
    const k = 1 - Math.exp(-dt * 2.6)
    if (this.cameraMode === 'orbit') {
      this.camera.position.add(delta)
      this.controls.target.add(delta)
      this.controls.update()
    } else {
      pathAt(this.herdU, tmp)
      const nx = -tmp.tz
      const nz = tmp.tx
      const look = new THREE.Vector3()
      if (this.cameraMode === 'side') {
        this.camT.set(
          this.herdCenter.x - nx * 32 - tmp.tx * 10,
          this.herdCenter.y + 8,
          this.herdCenter.z - nz * 32 - tmp.tz * 10
        )
        look.set(this.herdCenter.x + tmp.tx * 5, this.herdCenter.y + 1, this.herdCenter.z + tmp.tz * 5)
      } else if (this.cameraMode === 'aerial') {
        const ang = T * 0.12
        this.camT.set(
          this.herdCenter.x + Math.cos(ang) * 65,
          this.herdCenter.y + 45 + Math.sin(T * 0.3) * 10,
          this.herdCenter.z + Math.sin(ang) * 65
        )
        look.copy(this.herdCenter)
      } else {
        const b = this.flocks[0].birds[0].g.position
        pathAt(this.flocks[0].u, tmp)
        this.camT.set(b.x - tmp.tx * 11, b.y + 3.5, b.z - tmp.tz * 11)
        look.set(b.x + tmp.tx * 30, b.y - 7, b.z + tmp.tz * 30)
      }
      this.camT.y = Math.max(this.camT.y, terrainH(this.camT.x, this.camT.z) + 2)
      this.camera.position.lerp(this.camT, k)
      this.lookT.lerp(look, k)
      this.camera.lookAt(this.lookT)
    }

    this.skyGroup.position.copy(this.camera.position)
    this.renderer.render(this.scene, this.camera)

    /* 状态回报 */
    this.fpsAcc += rawDt
    this.fpsN += 1
    this.infoAcc += dt
    if (this.infoAcc > 0.4) {
      this.infoAcc = 0
      const fps = Math.round(this.fpsN / this.fpsAcc)
      this.fpsAcc = 0
      this.fpsN = 0
      const inWater = hC < -0.2
      this.onState({
        fps,
        clock: this.hour,
        water: inWater,
        herd: this.herdCount,
        birds: this.birdCount,
        status: inWater ? '正在渡河' : this.speed < 0.2 ? '原地休整' : '穿越草原'
      })
    }
  }

  dispose() {
    this.disposed = true
    this.renderer.setAnimationLoop(null)
    this.resizeObs?.disconnect()
    this.controls?.dispose()
    this.scene.traverse((o) => {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose?.()
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
      for (const m of mats) {
        if (m.map && m.map !== this.waterTex) m.map.dispose?.()
        m.dispose?.()
      }
    })
    this.waterTex?.dispose()
    this.renderer.dispose()
  }
}
