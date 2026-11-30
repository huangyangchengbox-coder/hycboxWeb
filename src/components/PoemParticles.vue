<template>
  <div ref="holder" class="fx3d" aria-hidden="true"></div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  poem: { type: Object, required: true },
  effect: { type: String, required: true },
  instant: { type: Boolean, default: false }
})

const holder = ref(null)
const cache = new Map()

let T = null
let renderer = null
let scene = null
let camera = null
let points = null
let geometry = null
let material = null
let raf = 0
let startAt = 0
let duration = 5200
let dist = 12
let layout = null
let parts = []
let count = 0
let disposed = false

const VERT = `
attribute float size;
attribute vec3 customColor;
attribute float alpha;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vColor = customColor;
  vAlpha = alpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * (300.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`

const FRAG = `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 xy = gl_PointCoord.xy - vec2(0.5);
  float ll = length(xy);
  if (ll > 0.5) discard;
  float strength = smoothstep(0.5, 0.08, ll);
  gl_FragColor = vec4(vColor, strength * vAlpha);
}
`

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (v) => v * v * (3 - 2 * v)
const rnd = (a, b) => a + Math.random() * (b - a)

function layoutColumns(poem) {
  const cols = [{ text: poem.title, scale: 1.18 }]
  for (const line of poem.lines) cols.push({ text: line.replace(/\s+/g, ''), scale: 1 })
  cols.push({ text: `${poem.dynasty}·${poem.author}`, scale: 0.48 })
  const gap = 0.42
  let total = 0
  for (const c of cols) {
    c.w = c.scale * 1.14
    c.chars = Array.from(c.text)
    c.lineH = c.scale * 1.08
    c.height = c.chars.length * c.lineH
    total += c.w
  }
  total += gap * (cols.length - 1)
  let cursor = 0
  for (const c of cols) {
    c.x = total / 2 - cursor - c.w / 2
    cursor += c.w + gap
  }
  return { cols, width: total, height: Math.max(...cols.map((c) => c.height)) }
}

function sample(ch, step) {
  const key = `${ch}|${step}`
  if (cache.has(key)) return cache.get(key)
  const size = 64
  const cv = document.createElement('canvas')
  cv.width = size
  cv.height = size
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#fff'
  ctx.font = `700 ${Math.round(size * 0.8)}px "Kaiti SC","STKaiti","KaiTi","Songti SC",serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(ch, size / 2, size / 2 + size * 0.03)
  const data = ctx.getImageData(0, 0, size, size).data
  const pts = []
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      if (data[(y * size + x) * 4] > 128) {
        pts.push([(x + step / 2) / size - 0.5, 0.5 - (y + step / 2) / size])
      }
    }
  }
  cache.set(key, pts)
  return pts
}

function fitCamera() {
  const w = holder.value.clientWidth || 1
  const h = holder.value.clientHeight || 1
  const aspect = w / h
  const half = Math.tan((34 * Math.PI) / 360)
  const dh = (layout.height / 2 + 0.7) / half
  const dw = (layout.width / 2 + 0.7) / (half * aspect)
  dist = Math.max(dh, dw) * 1.04
  camera.aspect = aspect
  camera.position.set(0, 0, dist)
  camera.updateProjectionMatrix()
}

function buildParticles() {
  layout = layoutColumns(props.poem)
  fitCamera()
  renderer.setSize(
    holder.value.clientWidth || window.innerWidth || 640,
    holder.value.clientHeight || window.innerHeight || 480,
    false
  )

  const effect = props.effect
  const totalChars = layout.cols.reduce((s, c) => s + c.chars.length, 0)
  const stride = totalChars > 130 ? 3 : 2
  const layers = totalChars > 100 ? 1 : 2
  const px = 3.5 * (dist / 300)
  const W = layout.width
  const H = layout.height
  parts = []

  const push = (p) => parts.push(p)

  layout.cols.forEach((c, ci) => {
    const colDelay = 0.04 + (ci / Math.max(1, layout.cols.length - 1)) * 0.52
    c.chars.forEach((ch, j) => {
      if (!ch.trim()) return
      const pts = sample(ch, stride)
      const x0 = c.x
      const y0 = c.height / 2 - (j + 0.5) * c.lineH
      const dBase = Math.min(0.85, colDelay + j * 0.003)
      for (const [dx, dy] of pts) {
        if (Math.random() < 0.2) continue
        for (let z = 0; z < layers; z++) {
          if (layers > 1 && z === 0 && Math.random() < 0.35) continue
          const isFront = z === layers - 1
          const tx = x0 + dx * c.scale
          const ty = y0 + dy * c.scale
          const tz = (z - (layers - 1) / 2) * 0.16
          push({
            kind: 0, tx, ty, tz, sx: tx, sy: ty, sz: tz,
            delay: dBase, size: px * (isFront ? 1 : 0.72),
            // 正面高光、侧层压暗，模拟原版 3D 挤压字的立体光影
            depthShade: isFront ? 1 : 0.62,
            surface: isFront, r: 1, g: 1, b: 1, ex: {}
          })
        }
      }
    })
  })

  const textParts = parts.slice()
  const envBase = parts.length

  const addEnv = (fn) => {
    const n = fn()
    return n
  }

  if (effect === 'sand') {
    const n = Math.min(3600, Math.max(900, totalChars * 18))
    for (let i = 0; i < n; i++) {
      const x = rnd(-W * 0.56, W * 0.56)
      const y = rnd(-H * 0.56, H * 0.56)
      push({
        kind: 1, sx: x, sy: y, sz: rnd(0.16, 0.66), delay: 0.02 + ((x + W / 2) / W) * 0.3,
        size: px * rnd(1.1, 2.6), r: Math.random() < 0.45 ? 0.78 : 0.97, g: Math.random() < 0.45 ? 0.58 : 0.9, b: Math.random() < 0.45 ? 0.34 : 0.75, ex: {}
      })
    }
  } else if (effect === 'tide') {
    for (let i = 0; i < Math.min(4200, totalChars * 24); i++) {
      push({
        kind: 1, sx: rnd(-W * 0.7, W * 0.7), sy: rnd(-H * 0.7, H * 0.7), sz: rnd(0.1, 0.7),
        delay: 0, size: px * rnd(1.2, 3), r: Math.random() > 0.82 ? 0.95 : 0.3, g: Math.random() > 0.82 ? 0.98 : 0.76, b: 1, ex: { w: rnd(0, 6.28), amp: rnd(0.03, 0.12) }
      })
    }
  } else if (effect === 'fog') {
    for (let i = 0; i < Math.min(2600, totalChars * 16); i++) {
      const ang = rnd(0, Math.PI * 2)
      const rad = rnd(0, Math.max(W, H) * 0.5)
      push({
        kind: 1, sx: Math.cos(ang) * rad, sy: Math.sin(ang) * rad, sz: rnd(-1, 1),
        delay: rnd(0, 0.25), size: px * rnd(6, 11),
        r: 0.82, g: 0.88, b: 0.85, ex: { dx: Math.cos(ang) * rnd(2, 5), dy: Math.sin(ang) * rnd(2, 5) }
      })
    }
  } else if (effect === 'ink') {
    for (let i = 0; i < Math.min(2400, totalChars * 14); i++) {
      const tex = textParts[(Math.random() * textParts.length) | 0]
      push({
        kind: 1, sx: tex.tx + rnd(-0.2, 0.2), sy: tex.ty + rnd(1.5, 4), sz: rnd(-0.6, 0.6),
        delay: rnd(0, 0.2), size: px * rnd(1.4, 2.6), r: 0.62, g: 0.7, b: 0.78, ex: { vy: rnd(0.1, 0.25) }
      })
    }
  } else if (effect === 'ice') {
    for (let i = 0; i < Math.min(2400, totalChars * 14); i++) {
      const tex = textParts[(Math.random() * textParts.length) | 0]
      push({
        kind: 1, sx: tex.tx, sy: tex.ty, sz: tex.tz + 0.3,
        delay: rnd(0.1, 0.6), size: px * rnd(1.6, 2.8), r: 0.8, g: 0.92, b: 1, ex: { drop: rnd(2, 6) }
      })
    }
  } else if (effect === 'firefly') {
    for (let i = 0; i < Math.min(3000, totalChars * 20); i++) {
      push({
        kind: 1, sx: rnd(-W * 0.8, W * 0.8), sy: rnd(-H * 0.8, H * 0.8), sz: rnd(-1.5, 2),
        delay: rnd(0, 0.25), size: px * rnd(0.8, 2), r: 0.78, g: 1, b: 0.45,
        ex: { f: rnd(2, 6), ph: rnd(0, 6.28) }
      })
    }
  } else if (effect === 'petal') {
    for (let i = 0; i < Math.min(3000, totalChars * 20); i++) {
      push({
        kind: 1, sx: rnd(-W * 0.75, W * 0.75), sy: rnd(H * 0.5, H * 0.95), sz: rnd(-1, 1),
        delay: rnd(0, 0.3), size: px * rnd(1.2, 2.6), r: 1, g: 0.68, b: 0.76,
        ex: { sway: rnd(1, 3), vy: rnd(0.35, 0.7) }
      })
    }
  } else if (effect === 'cloud') {
    for (let i = 0; i < Math.min(2800, totalChars * 18); i++) {
      const ang = rnd(0, Math.PI * 2)
      const rad = rnd(0, Math.max(W, H) * 0.45)
      push({
        kind: 1, sx: Math.cos(ang) * rad, sy: Math.sin(ang) * rad, sz: rnd(0.2, 1),
        delay: (rad / (Math.max(W, H) * 0.45)) * 0.2, size: px * rnd(5, 10),
        r: 0.92, g: 0.94, b: 0.97, ex: { dx: Math.cos(ang) * rnd(4, 8), dy: Math.sin(ang) * rnd(4, 8) }
      })
    }
  } else if (effect === 'beam') {
    for (let i = 0; i < Math.min(3000, totalChars * 20); i++) {
      push({
        kind: 1, sx: 0, sy: rnd(-H * 0.7, H * 0.7), sz: rnd(-1, 1),
        delay: 0, size: px * rnd(0.8, 2.2), r: 1, g: 1, b: 1, ex: { off: rnd(-0.1, 0.1) }
      })
    }
  } else if (effect === 'dust') {
    for (let i = 0; i < Math.min(2800, totalChars * 18); i++) {
      push({
        kind: 1, sx: rnd(-W * 0.7, W * 0.7), sy: rnd(-H * 0.7, H * 0.7), sz: rnd(-1, 1),
        delay: rnd(0.05, 0.45), size: px * rnd(0.8, 2), r: 0.9, g: 0.76, b: 0.42, ex: {}
      })
    }
  }

  count = parts.length
  const pos = new Float32Array(count * 3)
  const col = new Float32Array(count * 3)
  const siz = new Float32Array(count)
  const alp = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const p = parts[i]
    pos[i * 3] = p.sx
    pos[i * 3 + 1] = p.sy
    pos[i * 3 + 2] = p.sz
    col[i * 3] = p.r
    col[i * 3 + 1] = p.g
    col[i * 3 + 2] = p.b
    siz[i] = p.size
    alp[i] = 0
  }

  geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(pos, 3))
  geometry.setAttribute('customColor', new T.BufferAttribute(col, 3))
  geometry.setAttribute('size', new T.BufferAttribute(siz, 1))
  geometry.setAttribute('alpha', new T.BufferAttribute(alp, 1))

  material = new T.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: T.NormalBlending
  })
  points = new T.Points(geometry, material)
  scene.add(points)

  duration = Math.min(7000, 3600 + totalChars * 48)
}

function textColor(p, t) {
  const e = props.effect
  if (e === 'sand') return [0.88, 0.72, 0.44]
  if (e === 'tide') return [0.84, 0.96, 1]
  if (e === 'fog') return [0.7, 0.88, 0.78]
  if (e === 'ink') return [0.92, 0.9, 0.85]
  if (e === 'ice') {
    const k = clamp01(t)
    return [0.72 + 0.28 * k, 0.9, 1 - 0.32 * k]
  }
  if (e === 'firefly') return [0.78, 1, 0.5]
  if (e === 'petal') return [1, 0.72, 0.8]
  if (e === 'cloud') return [0.92, 0.93, 0.95]
  if (e === 'beam') return [0.7, 0.96, 1]
  return [0.92, 0.78, 0.42]
}

function update(t, time) {
  const pos = geometry.attributes.position.array
  const col = geometry.attributes.customColor.array
  const siz = geometry.attributes.size.array
  const alp = geometry.attributes.alpha.array
  const e = props.effect
  const W = layout.width
  const H = layout.height
  const beamX = -W * 0.62 + W * 1.24 * t

  for (let i = 0; i < count; i++) {
    const p = parts[i]
    const lp = clamp01((t - p.delay) / 0.65)
    const ep = smooth(lp)
    let x = p.tx !== undefined ? p.tx : p.sx
    let y = p.ty !== undefined ? p.ty : p.sy
    let z = p.tz !== undefined ? p.tz : p.sz
    let a = 0
    let s = p.size
    let r = p.r
    let g = p.g
    let b = p.b

    if (p.kind === 0) {
      const c = textColor(p, t)
      const ds = p.depthShade === undefined ? 1 : p.depthShade
      r = c[0] * ds; g = c[1] * ds; b = c[2] * ds
      if (e === 'sand') {
        a = ep
      } else if (e === 'tide') {
        const d = Math.min(0.85, 0.05 + ((p.ty + H / 2) / H) * 0.55)
        const lt = clamp01((t - d) / 0.4)
        a = smooth(lt)
      } else if (e === 'fog') {
        a = clamp01(t * 1.6 - (1 - (p.ty + H / 2) / H) * 0.25)
      } else if (e === 'ink') {
        const sy = p.ty + H * 0.5 + 1
        const lt = clamp01((t - p.delay) / 0.5)
        y = sy + (p.ty - sy) * smooth(lt)
        x = p.tx + Math.sin(lt * Math.PI) * 0.18 * Math.sin(time * 2 + i)
        a = clamp01(lt * 2.2)
        s = p.size * (1 + Math.sin(lt * Math.PI) * 0.7)
      } else if (e === 'ice') {
        const d = Math.min(0.85, 0.05 + (1 - (p.ty + H / 2) / H) * 0.5)
        const lt = clamp01((t - d) / 0.4)
        a = smooth(lt)
        g = 0.9 - 0.1 * lt
        b = 1 - 0.35 * lt
      } else if (e === 'firefly') {
        const fly = (1 - ep) * (W * 0.35)
        x = p.tx + Math.sin(time * 3 + p.tx * 5 + i) * fly * 0.4
        y = p.ty + Math.cos(time * 2.4 + p.ty * 5 + i) * fly * 0.4
        z = p.tz + Math.sin(time * 1.7 + i) * fly * 0.3
        a = (0.55 + 0.45 * Math.sin(time * 5 + i)) * clamp01(lp * 2.4)
      } else if (e === 'petal') {
        const fall = (1 - lp)
        y = p.ty + H * 0.55 * fall
        x = p.tx + Math.sin(lp * 6 + p.ty * 8 + i) * 0.22 * fall
        a = clamp01(lp * 2.6)
        s = p.size * (0.8 + 0.4 * lp)
      } else if (e === 'cloud') {
        a = clamp01(t * 1.8)
      } else if (e === 'beam') {
        const d2 = beamX - p.tx
        if (d2 > 0) {
          a = clamp01(d2 / 2.2)
          const flash = Math.max(0, 1 - d2 / 1.8)
          r = r + (1 - r) * flash
          g = g + (1 - g) * flash
          b = b + (1 - b) * flash
          s = p.size * (1 + flash * 1.6)
        } else a = 0
      } else if (e === 'dust') {
        // 螺旋坍缩：粒子绕字位旋转收拢，同时向中心缓入（对照原版「尘埃凝聚」算法）
        const ang = Math.atan2(p.ty, p.tx) + i * 0.35 + (1 - ep) * 3.2
        const rad = (1 - ep) * Math.max(W, H) * 0.55
        x = p.tx * ep + Math.cos(ang) * rad
        y = p.ty * ep + Math.sin(ang) * rad
        z = p.tz + (1 - ep) * Math.sin(i) * 1.2
        a = ep
      }
    } else {
      if (e === 'sand') {
        const q = clamp01((t - p.delay) * 1.7)
        const ee = q * q
        x = p.sx - ee * W * 0.75
        y = p.sy + ee * H * 0.22 + Math.sin(time * 7 + i) * 0.05 * q
        z = p.sz + ee * 0.6
        a = (1 - q) * 0.62
      } else if (e === 'tide') {
        const level = 5.6 - (5.6 + 6.4) * t
        x = p.sx + Math.sin(time * 1.8 + p.ex.w) * p.ex.amp
        y = p.sy + level
        z = p.sz
        a = y < H * 0.75 && y > -H * 0.85 ? (1 - t * 0.85) * 0.55 : 0
      } else if (e === 'fog') {
        x = p.sx + p.ex.dx * ep
        y = p.sy + p.ex.dy * ep
        a = (1 - ep) * 0.16
      } else if (e === 'ink') {
        x = p.sx + Math.sin(time * 2 + i) * 0.1 * ep
        y = p.sy - p.ex.vy * ep * H * 0.55
        a = clamp01((0.55 - ep) * 1.2) * 0.5
      } else if (e === 'ice') {
        const q = clamp01((t - p.delay) * 2)
        y = p.sy - q * q * p.ex.drop
        a = (1 - q) * 0.8
        s = p.size * (1 - q * 0.4)
      } else if (e === 'firefly') {
        const k = clamp01((t - p.delay) * 1.6)
        x = p.sx + Math.sin(time * p.ex.f + p.ex.ph) * 0.5
        y = p.sy + Math.cos(time * p.ex.f * 0.8 + p.ex.ph) * 0.35
        z = p.sz + Math.sin(time * p.ex.f * 0.6 + p.ex.ph) * 0.5
        a = (0.3 + 0.7 * Math.abs(Math.sin(time * 3 + p.ex.ph))) * (1 - k * 0.65)
      } else if (e === 'petal') {
        const k = clamp01(t * 1.5)
        x = p.sx + Math.sin(time * p.ex.sway + i) * 0.6
        y = p.sy - p.ex.vy * k * H * 0.9
        z = p.sz + Math.cos(time * p.ex.sway * 0.8 + i) * 0.5
        a = (1 - k) * 0.7
      } else if (e === 'cloud') {
        x = p.sx + p.ex.dx * ep
        y = p.sy + p.ex.dy * ep
        a = (1 - ep) * 0.22
      } else if (e === 'beam') {
        x = beamX + p.ex.off
        y = p.sy
        z = p.sz
        a = t > 0.02 && t < 0.96 ? 0.5 : 0
        s = p.size * 1.2
      } else if (e === 'dust') {
        const k = clamp01((t - p.delay) * 1.4)
        const ang = Math.atan2(p.sy, p.sx) + k * 3.5
        const rad = Math.hypot(p.sx, p.sy) * (1 - k * 0.85)
        x = Math.cos(ang) * rad
        y = Math.sin(ang) * rad
        z = p.sz * (1 - k)
        a = (1 - k) * 0.5
      }
    }

    pos[i * 3] = x
    pos[i * 3 + 1] = y
    pos[i * 3 + 2] = z
    col[i * 3] = r
    col[i * 3 + 1] = g
    col[i * 3 + 2] = b
    siz[i] = s
    alp[i] = a
  }

  geometry.attributes.position.needsUpdate = true
  geometry.attributes.customColor.needsUpdate = true
  geometry.attributes.size.needsUpdate = true
  geometry.attributes.alpha.needsUpdate = true
}

function loop(now) {
  if (disposed) return
  if (!startAt) startAt = now
  const t = Math.min(1, (now - startAt) / duration)
  update(t, now / 1000)
  camera.position.x = Math.sin(t * Math.PI) * 0.6
  camera.position.y = Math.sin(t * Math.PI * 0.85) * 0.35
  camera.lookAt(0, 0, 0)
  renderer.render(scene, camera)
  if (t < 1) raf = requestAnimationFrame(loop)
  else raf = 0
}

function start() {
  startAt = 0
  raf = requestAnimationFrame(loop)
}

// WebGL 不可用 / 上下文丢失时，通知父级恢复 CSS 文字层，避免出现空白纸面
function flagFallback(on) {
  const surface = holder.value?.closest?.('.surface')
  if (surface) surface.classList.toggle('no-fx', on)
}

function onContextLost(e) {
  e.preventDefault()
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  flagFallback(true)
}

function onContextRestored() {
  flagFallback(false)
  if (!geometry) return
  start()
}

async function init() {
  try {
    T = await import('three')
  } catch {
    flagFallback(true)
    return
  }
  if (disposed) return
  try {
    scene = new T.Scene()
    camera = new T.PerspectiveCamera(34, 1, 0.1, 500)
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  } catch {
    flagFallback(true)
    return
  }
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  // 容器尚未布局完成时 clientWidth 可能为 0，兜底为可见尺寸，避免 0×0 画布
  const w = holder.value.clientWidth || window.innerWidth || 640
  const h = holder.value.clientHeight || window.innerHeight || 480
  renderer.setSize(w, h, false)
  holder.value.appendChild(renderer.domElement)
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false)
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false)

  buildParticles()

  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (props.instant || reduce) {
    update(1, 0)
    renderer.render(scene, camera)
  } else {
    start()
  }
  window.addEventListener('resize', onResize)
}

function onResize() {
  if (!renderer || !layout) return
  fitCamera()
  renderer.setSize(holder.value.clientWidth, holder.value.clientHeight, false)
  renderer.render(scene, camera)
}

onMounted(init)
onBeforeUnmount(() => {
  disposed = true
  if (raf) cancelAnimationFrame(raf)
  window.removeEventListener('resize', onResize)
  if (geometry) geometry.dispose()
  if (material) material.dispose()
  if (renderer) {
    if (renderer.domElement) {
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false)
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored, false)
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement)
      }
    }
    renderer.dispose()
  }
  flagFallback(false)
  cache.clear()
})
</script>

<style scoped>
.fx3d {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}
.fx3d :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
