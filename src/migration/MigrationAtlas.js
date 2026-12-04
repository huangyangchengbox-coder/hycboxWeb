/**
 * 2D 全球迁徙路线图。
 *
 * 结构来自 animal_magration_line_sonnet.html：Miller 圆柱投影 + 手绘简化陆地轮廓，
 * 路线用 Catmull-Rom 平滑后按弧长参数化，时间轴推进时按各物种自己的日程走。
 *
 * 底图会缓存到离屏 canvas，只有视图变化时才重画；路线和光点每帧叠加。
 */
import { LAND_RAW, LAKES_RAW, RIVERS_RAW, PARK, PLACES, REGION_LABELS } from './atlasGeo.js'

const D2R = Math.PI / 180
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const lerp = (a, b, t) => a + (b - a) * t

/* Miller 投影：y 向下为正 */
const mx = (lon) => lon * D2R
const my = (lat) => -1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * D2R))
const invLat = (m) => (Math.atan(Math.exp(0.8 * m)) - Math.PI / 4) / 0.4 / D2R

function hav(a, b) {
  const R = 6371
  const p1 = a[1] * D2R
  const p2 = b[1] * D2R
  const dl = (b[0] - a[0]) * D2R
  const dp = p2 - p1
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

const proj = (a) => a.map(([lo, la]) => [mx(lo), my(la)])
const LAND = LAND_RAW.map(proj)
const LAKES = LAKES_RAW.map(proj)
const PARKP = proj(PARK)
const RIVERS = RIVERS_RAW.map((r) => ({ ...r, pp: proj(r.p) }))

const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif'

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t
  const t3 = t2 * t
  return [0, 1].map(
    (k) =>
      0.5 *
      (2 * p1[k] +
        (-p0[k] + p2[k]) * t +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
        (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)
  )
}

function buildRoute(sp) {
  if (sp.pts) return
  const o = sp.out
  const m = o.length
  let back = sp.back
  if (!back) {
    back = []
    for (let k = m - 2; k >= 1; k -= 1) {
      const a = o[k - 1]
      const c = o[k + 1]
      const dx = c[0] - a[0]
      const dy = c[1] - a[1]
      const l = Math.hypot(dx, dy) || 1
      const s = Math.sin((Math.PI * k) / (m - 1)) * (sp.off || 1.5)
      back.push([o[k][0] - (dy / l) * s, o[k][1] + (dx / l) * s])
    }
  }
  const Wp = o.concat(back)
  const n = Wp.length
  const S = 36
  const ll = []
  for (let i = 0; i < n; i += 1) {
    const p0 = Wp[(i - 1 + n) % n]
    const p1 = Wp[i]
    const p2 = Wp[(i + 1) % n]
    const p3 = Wp[(i + 2) % n]
    for (let j = 0; j < S; j += 1) ll.push(catmull(p0, p1, p2, p3, j / S))
  }
  ll.push(Wp[0].slice())

  const cum = new Float32Array(ll.length)
  const pts = new Float32Array(ll.length * 2)
  let d = 0
  let minX = 1e9
  let maxX = -1e9
  let minY = 1e9
  let maxY = -1e9
  for (let i = 0; i < ll.length; i += 1) {
    if (i) d += hav(ll[i - 1], ll[i])
    cum[i] = d
    const x = mx(ll[i][0])
    const y = my(ll[i][1])
    pts[i * 2] = x
    pts[i * 2 + 1] = y
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  }
  const total = d
  for (let i = 0; i < cum.length; i += 1) cum[i] /= total
  sp.pts = pts
  sp.cum = cum
  sp.total = total
  sp.farF = cum[(m - 1) * S]
  sp.bounds = [minX, maxX, minY, maxY]
  sp.stopsP = [
    [sp.start, Wp[0], 's'],
    [sp.far, o[m - 1], 'f']
  ]
    .concat((sp.via || []).map((v) => [v.n, [v.lon, v.lat], 'v']))
    .map(([name, [lo, la], k]) => ({ n: name, x: mx(lo), y: my(la), k }))
}

const ease = (x) => 0.5 * x + 0.5 * x * x * (3 - 2 * x)

/** 某物种在 clock（月，0–12）时走到全程的百分比与所处阶段。 */
export function phaseOf(sp, t) {
  let u = (((t - sp.t0) % 12) + 12) % 12
  const { out, far, back } = sp.sched
  if (u < out) return { f: sp.farF * ease(u / out), st: 0 }
  u -= out
  if (u < far) return { f: sp.farF, st: 1 }
  u -= far
  if (u < back) return { f: sp.farF + (1 - sp.farF) * ease(u / back), st: 2 }
  return { f: 1, st: 3 }
}

export class MigrationAtlas {
  constructor(canvas, options = {}) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.species = options.species || []
    this.species.forEach(buildRoute)
    this.onTick = options.onTick || (() => {})
    this.onSelect = options.onSelect || (() => {})
    this.onHover = options.onHover || (() => {})
    this.getInsets = options.getInsets || (() => ({ left: 0, right: 0, top: 0, bottom: 0 }))

    this.baseC = document.createElement('canvas')
    this.bctx = this.baseC.getContext('2d')
    this.W = 0
    this.H = 0
    this.dpr = 1
    this.baseDirty = true
    this.view = { cx: 0, cy: 0, s: 150 }
    this.MINS = 80
    this.MAXS = 70000
    this.fly = null
    this.focus = 'all'
    this.clock = 2.8
    this.playing = true
    this.speedMul = 1
    this.options = { route: true, label: true, only: false }
    this.markers = []
    this.hoverSp = null
    this.ptrs = new Map()
    this.dragMoved = 0
    this.lastDist = 0
    this.BASE_MPS = 0.6
    this.last = performance.now()
    this.uiAcc = 0
    this.disposed = false
    this.paused = false

    this.#bind()
    this.resize()
    this.#overview()
    this.view.s *= 1.5
    this.flyTo(this.#overview(), 1.8)
    this.#loop()
  }

  #overview() {
    return this.#fitBounds(mx(-172), mx(176), my(80), my(-58), 0.99)
  }

  /* ---------- 视图 ---------- */
  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.W = this.canvas.clientWidth || window.innerWidth
    this.H = this.canvas.clientHeight || window.innerHeight
    for (const c of [this.canvas, this.baseC]) {
      c.width = Math.round(this.W * this.dpr)
      c.height = Math.round(this.H * this.dpr)
    }
    this.canvas.style.width = `${this.W}px`
    this.canvas.style.height = `${this.H}px`
    this.baseDirty = true
  }

  #clampView() {
    this.view.s = clamp(this.view.s, this.MINS, this.MAXS)
    this.view.cx = clamp(this.view.cx, -3.5, 3.5)
    this.view.cy = clamp(this.view.cy, -2.5, 2.7)
  }

  #availRect() {
    const ins = this.getInsets()
    return {
      l: ins.left + 10,
      r: this.W - ins.right - 10,
      t: ins.top + 10,
      b: this.H - ins.bottom - 10
    }
  }

  #fitBounds(minX, maxX, minY, maxY, pad) {
    const R = this.#availRect()
    const w = Math.max(80, R.r - R.l)
    const h = Math.max(80, R.b - R.t)
    const bw = Math.max(maxX - minX, 0.012)
    const bh = Math.max(maxY - minY, 0.012)
    const s = clamp(Math.min(w / bw, h / bh) * pad, this.MINS, this.MAXS)
    const bx = (minX + maxX) / 2
    const by = (minY + maxY) / 2
    const rcx = (R.l + R.r) / 2
    const rcy = (R.t + R.b) / 2
    return { cx: bx - (rcx - this.W / 2) / s, cy: by - (rcy - this.H / 2) / s, s }
  }

  flyTo(target, dur = 1.3) {
    this.fly = { t0: performance.now(), dur: dur * 1000, from: { ...this.view }, to: target }
  }

  #updateFly(now) {
    if (!this.fly) return
    const k = clamp((now - this.fly.t0) / this.fly.dur, 0, 1)
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
    const { from, to } = this.fly
    this.view.s = Math.exp(lerp(Math.log(from.s), Math.log(to.s), e))
    let w = e
    const dd = 1 / to.s - 1 / from.s
    if (Math.abs(dd) > 1e-9) w = clamp((1 / this.view.s - 1 / from.s) / dd, 0, 1)
    this.view.cx = lerp(from.cx, to.cx, w)
    this.view.cy = lerp(from.cy, to.cy, w)
    this.baseDirty = true
    if (k >= 1) this.fly = null
  }

  zoomAt(px, py, f) {
    const s2 = clamp(this.view.s * f, this.MINS, this.MAXS)
    const wx = this.view.cx + (px - this.W / 2) / this.view.s
    const wy = this.view.cy + (py - this.H / 2) / this.view.s
    this.view.s = s2
    this.view.cx = wx - (px - this.W / 2) / s2
    this.view.cy = wy - (py - this.H / 2) / s2
    this.#clampView()
    this.baseDirty = true
  }

  zoom(f) {
    this.fly = null
    this.zoomAt(this.W / 2, this.H / 2, f)
  }

  home() {
    if (this.focus === 'all') this.flyTo(this.#overview())
    else {
      const b = this.species.find((x) => x.id === this.focus).bounds
      this.flyTo(this.#fitBounds(b[0], b[1], b[2], b[3], 0.82))
    }
  }

  /** 回到全球视图（外部按钮用）。 */
  resetView() {
    this.focus = 'all'
    this.flyTo(this.#overview())
  }

  /* ---------- 底图 ---------- */
  #drawBase() {
    const c = this.bctx
    const W = this.W
    const H = this.H
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    const s = this.view.s
    const ox = W / 2 - this.view.cx * s
    const oy = H / 2 - this.view.cy * s

    const g = c.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#0d2945')
    g.addColorStop(0.55, '#0a1f36')
    g.addColorStop(1, '#07131f')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)

    // 经纬网
    const asc = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 60]
    const step = asc.find((st) => st * D2R * s >= 80) || 60
    const lonMin = (this.view.cx - W / 2 / s) / D2R
    const lonMax = (this.view.cx + W / 2 / s) / D2R
    const latTop = invLat(-(this.view.cy - H / 2 / s))
    const latBot = invLat(-(this.view.cy + H / 2 / s))
    c.lineWidth = 1
    c.strokeStyle = 'rgba(130,180,230,.09)'
    c.beginPath()
    let cnt = 0
    for (let lo = Math.ceil(lonMin / step) * step; lo <= lonMax && cnt < 120; lo += step, cnt += 1) {
      const x = ox + mx(lo) * s
      c.moveTo(x, 0)
      c.lineTo(x, H)
    }
    cnt = 0
    for (let la = Math.ceil(Math.max(latBot, -88) / step) * step; la <= Math.min(latTop, 88) && cnt < 120; la += step, cnt += 1) {
      const y = oy + my(la) * s
      c.moveTo(0, y)
      c.lineTo(W, y)
    }
    c.stroke()

    // 赤道与回归线
    c.setLineDash([6, 6])
    c.strokeStyle = 'rgba(255,210,120,.18)'
    c.beginPath()
    for (const la of [0, 23.44, -23.44]) {
      const y = oy + my(la) * s
      c.moveTo(0, y)
      c.lineTo(W, y)
    }
    c.stroke()
    c.setLineDash([])

    // 陆地
    c.lineJoin = 'round'
    const landPath = () => {
      c.beginPath()
      for (const poly of LAND) {
        poly.forEach((p, i) => {
          const x = ox + p[0] * s
          const y = oy + p[1] * s
          if (i) c.lineTo(x, y)
          else c.moveTo(x, y)
        })
        c.closePath()
      }
    }
    landPath()
    c.fillStyle = '#1c3a57'
    c.fill()
    c.lineWidth = 7
    c.strokeStyle = 'rgba(90,160,230,.10)'
    c.stroke()
    c.lineWidth = 1.3
    c.strokeStyle = 'rgba(120,185,245,.65)'
    c.stroke()
    const lg = c.createLinearGradient(0, 0, 0, H)
    lg.addColorStop(0, 'rgba(120,170,210,.10)')
    lg.addColorStop(1, 'rgba(0,0,0,.12)')
    landPath()
    c.fillStyle = lg
    c.fill()

    // 湖泊
    c.beginPath()
    for (const poly of LAKES) {
      poly.forEach((p, i) => {
        const x = ox + p[0] * s
        const y = oy + p[1] * s
        if (i) c.lineTo(x, y)
        else c.moveTo(x, y)
      })
      c.closePath()
    }
    c.fillStyle = '#0c2a46'
    c.fill()
    c.lineWidth = 1
    c.strokeStyle = 'rgba(120,185,245,.5)'
    c.stroke()

    // 保护区与河流：放大后才出现
    if (s > 5000) {
      const a = clamp((s - 5000) / 4000, 0, 1)
      c.beginPath()
      PARKP.forEach((p, i) => {
        const x = ox + p[0] * s
        const y = oy + p[1] * s
        if (i) c.lineTo(x, y)
        else c.moveTo(x, y)
      })
      c.closePath()
      c.fillStyle = `rgba(120,200,120,${0.09 * a})`
      c.fill()
      c.setLineDash([10, 7])
      c.lineWidth = 1.5
      c.strokeStyle = `rgba(150,220,140,${0.55 * a})`
      c.stroke()
      c.setLineDash([])
      c.font = `600 13px ${FONT}`
      c.fillStyle = `rgba(170,230,160,${0.8 * a})`
      c.textAlign = 'center'
      c.fillText('塞伦盖蒂—马拉生态系统', ox + mx(34.8) * s, oy + my(-3.5) * s)
      for (const r of RIVERS) {
        c.beginPath()
        r.pp.forEach((p, i) => {
          const x = ox + p[0] * s
          const y = oy + p[1] * s
          if (i) c.lineTo(x, y)
          else c.moveTo(x, y)
        })
        c.lineWidth = 2.2
        c.strokeStyle = `rgba(80,170,240,${0.9 * a})`
        c.stroke()
        const mid = r.pp[Math.floor(r.pp.length / 2)]
        c.fillStyle = `rgba(130,200,250,${a})`
        c.font = `italic 12px ${FONT}`
        c.fillText(r.n, ox + mid[0] * s, oy + mid[1] * s + 16)
      }
    }

    // 大洲/大洋名
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const fade = clamp(1 - (s - 300) / 500, 0, 1)
    if (fade > 0) {
      for (const [t, lo, la, k] of REGION_LABELS) {
        const x = ox + mx(lo) * s
        const y = oy + my(la) * s
        if (x < -100 || x > W + 100 || y < -50 || y > H + 50) continue
        if (k === 1) {
          c.font = `700 22px ${FONT}`
          c.fillStyle = `rgba(190,215,240,${0.2 * fade})`
        } else {
          c.font = `italic 600 17px ${FONT}`
          c.fillStyle = `rgba(110,170,230,${0.3 * fade})`
        }
        c.fillText(t.split('').join(' '), x, y)
      }
    }

    // 地名
    c.font = `11.5px ${FONT}`
    c.textAlign = 'left'
    for (const p of PLACES) {
      if (s < p.s) continue
      const x = ox + mx(p.lon) * s
      const y = oy + my(p.lat) * s
      if (x < -50 || x > W + 50 || y < -20 || y > H + 20) continue
      const a = clamp((s - p.s) / (p.s * 0.4), 0, 1)
      c.fillStyle = `rgba(230,240,255,${0.75 * a})`
      c.beginPath()
      c.arc(x, y, 2.4, 0, 7)
      c.fill()
      c.fillStyle = `rgba(200,220,240,${0.8 * a})`
      c.fillText(p.n, x + 6, y + 4)
    }

    // 刻度
    c.font = '10px system-ui,sans-serif'
    c.fillStyle = 'rgba(160,190,220,.45)'
    c.textAlign = 'center'
    c.textBaseline = 'top'
    const dec = step < 0.1 ? 2 : step < 1 ? 1 : 0
    const ins = this.getInsets()
    cnt = 0
    for (let lo = Math.ceil(lonMin / step) * step; lo <= lonMax && cnt < 120; lo += step, cnt += 1) {
      const x = ox + mx(lo) * s
      if (x < ins.left + 20) continue
      c.fillText(`${Math.abs(lo).toFixed(dec)}°${lo < 0 ? 'W' : lo > 0 ? 'E' : ''}`, x, H - ins.bottom - 30)
    }
    c.textAlign = 'right'
    cnt = 0
    for (let la = Math.ceil(Math.max(latBot, -88) / step) * step; la <= Math.min(latTop, 88) && cnt < 120; la += step, cnt += 1) {
      const y = oy + my(la) * s
      c.fillText(`${Math.abs(la).toFixed(dec)}°${la < 0 ? 'S' : la > 0 ? 'N' : ''}`, W - 6, y + 2)
    }
    c.textBaseline = 'alphabetic'

    // 暗角
    const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.8)
    vg.addColorStop(0, 'rgba(0,0,0,0)')
    vg.addColorStop(1, 'rgba(0,5,15,.45)')
    c.fillStyle = vg
    c.fillRect(0, 0, W, H)
    this.baseDirty = false
  }

  /* ---------- 叠加层 ---------- */
  #posAt(sp, f) {
    const c = sp.cum
    const ff = clamp(f, 0, 1)
    let lo = 0
    let hi = c.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (c[mid] <= ff) lo = mid
      else hi = mid
    }
    const t = (ff - c[lo]) / (c[hi] - c[lo] || 1)
    const p = sp.pts
    return [p[lo * 2] + (p[hi * 2] - p[lo * 2]) * t, p[lo * 2 + 1] + (p[hi * 2 + 1] - p[lo * 2 + 1]) * t]
  }

  #alpha(sp) {
    if (this.focus === 'all') return 1
    if (sp.id === this.focus) return 1
    return this.options.only ? 0 : 0.22
  }

  #drawOverlay(now) {
    const ctx = this.ctx
    const W = this.W
    const H = this.H
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(this.baseC, 0, 0, W, H)
    const s = this.view.s
    const ox = W / 2 - this.view.cx * s
    const oy = H / 2 - this.view.cy * s
    this.markers.length = 0
    const order = this.species.slice().sort((a, b) => (a.id === this.focus) - (b.id === this.focus))
    const T = now / 1000

    // 1) 路线
    if (this.options.route) {
      for (const sp of order) {
        const a = this.#alpha(sp)
        if (a <= 0) continue
        const p = sp.pts
        const n = p.length / 2
        ctx.beginPath()
        for (let i = 0; i < n; i += 1) {
          const x = ox + p[2 * i] * s
          const y = oy + p[2 * i + 1] * s
          if (i) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        }
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        ctx.globalAlpha = 0.16 * a
        ctx.strokeStyle = sp.color
        ctx.lineWidth = sp.id === this.focus ? 9 : 6
        ctx.stroke()
        ctx.globalAlpha = 0.7 * a
        ctx.lineWidth = sp.id === this.focus ? 2.4 : 1.6
        ctx.stroke()

        // 流动光点
        ctx.fillStyle = '#fff'
        const N = 70
        const off = (T * 0.035) % 1
        for (let k = 0; k < N; k += 1) {
          const f = (k / N + off) % 1
          const [x, y] = this.#posAt(sp, f)
          const sx = ox + x * s
          const sy = oy + y * s
          if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue
          ctx.globalAlpha = 0.55 * a
          ctx.beginPath()
          ctx.arc(sx, sy, sp.id === this.focus ? 2 : 1.4, 0, 7)
          ctx.fill()
        }
        // 方向箭头
        ctx.fillStyle = sp.color
        for (let k = 0; k < 14; k += 1) {
          const f = (k + 0.5) / 14
          const [x, y] = this.#posAt(sp, f)
          const [x2, y2] = this.#posAt(sp, f + 0.004)
          const sx = ox + x * s
          const sy = oy + y * s
          if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue
          const ang = Math.atan2(y2 - y, x2 - x)
          const z = sp.id === this.focus ? 6 : 4.5
          ctx.save()
          ctx.translate(sx, sy)
          ctx.rotate(ang)
          ctx.globalAlpha = 0.9 * a
          ctx.beginPath()
          ctx.moveTo(z, 0)
          ctx.lineTo(-z * 0.7, -z * 0.7)
          ctx.lineTo(-z * 0.4, 0)
          ctx.lineTo(-z * 0.7, z * 0.7)
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
        ctx.globalAlpha = 1
      }
    }

    // 2) 停靠点
    ctx.textAlign = 'left'
    ctx.font = `600 12px ${FONT}`
    for (const sp of order) {
      const a = this.#alpha(sp)
      if (a <= 0) continue
      const foc = sp.id === this.focus
      for (const st of sp.stopsP) {
        if (!foc && st.k === 'v') continue
        const sx = ox + st.x * s
        const sy = oy + st.y * s
        if (sx < -60 || sx > W + 60 || sy < -30 || sy > H + 30) continue
        ctx.globalAlpha = a
        ctx.fillStyle = '#07131f'
        ctx.strokeStyle = sp.color
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(sx, sy, foc ? (st.k === 'v' ? 3.5 : 6) : 3.2, 0, 7)
        ctx.fill()
        ctx.stroke()
        if (foc && this.options.label) {
          const tx = sx + 10
          const ty = sy - 8
          ctx.lineWidth = 3.5
          ctx.strokeStyle = 'rgba(5,12,22,.9)'
          ctx.strokeText(st.n, tx, ty)
          ctx.fillStyle = st.k === 'v' ? '#c9d7e8' : '#fff'
          ctx.fillText(st.n, tx, ty)
        }
      }
      ctx.globalAlpha = 1
    }

    // 3) 尾迹
    for (const sp of order) {
      const a = this.#alpha(sp)
      if (a <= 0) continue
      const ph = phaseOf(sp, this.clock)
      const NS = 26
      const span = 1.0
      let prev = this.#posAt(sp, ph.f)
      let pf = ph.f
      for (let i = 1; i <= NS; i += 1) {
        const f = phaseOf(sp, this.clock - (i * span) / NS).f
        if (f > pf + 1e-6) break
        const q = this.#posAt(sp, f)
        const k = 1 - i / NS
        ctx.globalAlpha = a * 0.95 * k
        ctx.strokeStyle = sp.color
        ctx.lineWidth = 1 + 5 * k * (sp.id === this.focus ? 1.2 : 0.8)
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(ox + prev[0] * s, oy + prev[1] * s)
        ctx.lineTo(ox + q[0] * s, oy + q[1] * s)
        ctx.stroke()
        prev = q
        pf = f
      }
      ctx.globalAlpha = 1
    }

    // 4) 标记
    for (const sp of order) {
      const a = this.#alpha(sp)
      if (a <= 0) continue
      const ph = phaseOf(sp, this.clock)
      const [x, y] = this.#posAt(sp, ph.f)
      const sx = ox + x * s
      const sy = oy + y * s
      sp._ph = ph
      const foc = sp.id === this.focus
      const r = foc ? 17 : this.focus === 'all' ? 13 : 10
      const hov = this.hoverSp === sp
      if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue
      this.markers.push({ sp, x: sx, y: sy, r })
      const pulse = (T * (ph.st === 0 || ph.st === 2 ? 1.2 : 0.6) + this.species.indexOf(sp) * 0.3) % 1
      ctx.globalAlpha = a * (1 - pulse) * 0.8
      ctx.strokeStyle = sp.color
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(sx, sy, r + pulse * (foc ? 30 : 22), 0, 7)
      ctx.stroke()

      ctx.globalAlpha = a
      ctx.shadowColor = sp.color
      ctx.shadowBlur = hov ? 26 : 16
      ctx.fillStyle = sp.color
      ctx.beginPath()
      ctx.arc(sx, sy, r * (hov ? 1.12 : 1), 0, 7)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.lineWidth = 2.2
      ctx.strokeStyle = 'rgba(255,255,255,.95)'
      ctx.stroke()
      ctx.font = `${Math.round(r * 1.15)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#000'
      ctx.fillText(sp.emoji, sx, sy + 1)
      ctx.textBaseline = 'alphabetic'
      if (this.options.label && (this.focus === 'all' || foc || hov)) {
        ctx.font = `700 ${foc ? 13 : 12}px ${FONT}`
        ctx.textAlign = 'left'
        const tx = sx + r + 7
        const ty = sy + 4
        ctx.lineWidth = 4
        ctx.strokeStyle = 'rgba(5,12,22,.92)'
        ctx.strokeText(sp.zh, tx, ty)
        ctx.fillStyle = '#fff'
        ctx.fillText(sp.zh, tx, ty)
      }
      ctx.globalAlpha = 1
    }
  }

  /* ---------- 交互 ---------- */
  #bind() {
    const cv = this.canvas
    this.onDown = (e) => {
      cv.setPointerCapture(e.pointerId)
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      this.dragMoved = 0
      this.fly = null
      if (this.ptrs.size === 2) {
        const [a, b] = [...this.ptrs.values()]
        this.lastDist = Math.hypot(a.x - b.x, a.y - b.y)
      }
    }
    this.onMove = (e) => {
      const p = this.ptrs.get(e.pointerId)
      if (p) {
        if (this.ptrs.size === 1) {
          const dx = e.clientX - p.x
          const dy = e.clientY - p.y
          this.view.cx -= dx / this.view.s
          this.view.cy -= dy / this.view.s
          this.dragMoved += Math.abs(dx) + Math.abs(dy)
          this.#clampView()
          this.baseDirty = true
        } else if (this.ptrs.size === 2) {
          p.x = e.clientX
          p.y = e.clientY
          const [a, b] = [...this.ptrs.values()]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (this.lastDist) this.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / this.lastDist)
          this.lastDist = d
          this.dragMoved += 10
          return
        }
        p.x = e.clientX
        p.y = e.clientY
        this.onHover(null, null)
      } else {
        const sp = this.#pick(e.clientX, e.clientY)
        this.hoverSp = sp
        this.onHover(sp, { x: e.clientX, y: e.clientY })
      }
    }
    this.onUp = (e) => {
      if (this.ptrs.size === 1 && this.dragMoved < 6) {
        const sp = this.#pick(e.clientX, e.clientY)
        if (sp) this.onSelect(sp.id)
      }
      this.ptrs.delete(e.pointerId)
      this.lastDist = 0
    }
    this.onWheel = (e) => {
      e.preventDefault()
      this.fly = null
      this.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015))
    }
    this.onDbl = (e) => {
      this.fly = null
      this.zoomAt(e.clientX, e.clientY, 2)
    }
    cv.addEventListener('pointerdown', this.onDown)
    cv.addEventListener('pointermove', this.onMove)
    cv.addEventListener('pointerup', this.onUp)
    cv.addEventListener('pointercancel', this.onUp)
    cv.addEventListener('wheel', this.onWheel, { passive: false })
    cv.addEventListener('dblclick', this.onDbl)
  }

  #pick(x, y) {
    for (let i = this.markers.length - 1; i >= 0; i -= 1) {
      const m = this.markers[i]
      if (Math.hypot(m.x - x, m.y - y) <= m.r + 6) return m.sp
    }
    return null
  }

  /* ---------- 对外控制 ---------- */
  setFocus(id) {
    this.focus = id
    if (id === 'all') this.flyTo(this.#overview())
    else {
      const sp = this.species.find((x) => x.id === id)
      if (!sp) return
      const b = sp.bounds
      this.flyTo(this.#fitBounds(b[0], b[1], b[2], b[3], 0.82))
    }
  }

  setClock(t) {
    this.clock = ((t % 12) + 12) % 12
  }

  setPlaying(on) {
    this.playing = on
  }

  setSpeed(v) {
    this.speedMul = v
  }

  /** 切到 3D 现场时停掉 2D 的逐帧绘制。 */
  setPaused(on) {
    this.paused = on
    if (!on) this.last = performance.now()
  }

  setOptions(next) {
    Object.assign(this.options, next)
  }

  /** 返回当前各物种进度，供 Vue 画卡片进度条。 */
  snapshot() {
    const out = {}
    for (const sp of this.species) {
      const ph = sp._ph || phaseOf(sp, this.clock)
      out[sp.id] = ph
    }
    return out
  }

  /* ---------- 主循环 ---------- */
  #loop() {
    const frame = (now) => {
      if (this.disposed) return
      requestAnimationFrame(frame)
      if (this.paused) {
        this.last = now
        return
      }
      const dt = Math.min((now - this.last) / 1000, 0.1)
      this.last = now
      if (this.playing) this.clock = (this.clock + dt * this.BASE_MPS * this.speedMul) % 12
      this.#updateFly(now)
      if (this.baseDirty) this.#drawBase()
      this.#drawOverlay(now)
      this.uiAcc += dt
      if (this.uiAcc > 0.12) {
        this.uiAcc = 0
        this.onTick({ clock: this.clock, phases: this.snapshot() })
      }
    }
    requestAnimationFrame(frame)
  }

  dispose() {
    this.disposed = true
    const cv = this.canvas
    cv.removeEventListener('pointerdown', this.onDown)
    cv.removeEventListener('pointermove', this.onMove)
    cv.removeEventListener('pointerup', this.onUp)
    cv.removeEventListener('pointercancel', this.onUp)
    cv.removeEventListener('wheel', this.onWheel)
    cv.removeEventListener('dblclick', this.onDbl)
  }
}
