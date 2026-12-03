/**
 * 交互实验室 —— 2D Canvas 渲染引擎。
 * createEngine(canvas, labId, expId, params, onReadout) 返回引擎句柄。
 * 引擎暴露：set(expId, params)、frame()、reset()。
 * 各实验实现为独立的渲染函数，按 lab+exp 分发。
 */

export function createEngine(canvas, labId, expId, params, onReadout) {
  const ctx = canvas.getContext('2d')
  const state = { labId, expId, params: { ...params }, time: 0, onReadout, ctx, canvas, prngSeed: 1 }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (w === 0 || h === 0) return false
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    return true
  }
  resize()

  function render() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    ctx.clearRect(0, 0, w, h)
    const fn = RENDERERS[state.labId + '/' + state.expId]
    if (fn) fn(ctx, w, h, state.params, state)
    else {
      ctx.fillStyle = 'rgba(244,251,255,0.5)'
      ctx.font = '15px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('该实验渲染中…', w / 2, h / 2)
    }
    // 把当前实验的关键读数交给 Vue 面板展示
    if (state.onReadout) state.onReadout(computeReadout(state.labId, state.expId, state.params, state))
  }

  // 首屏布局尚未稳定时 clientWidth 可能为 0：下一帧再量一次尺寸并重绘。
  requestAnimationFrame(() => { resize(); render() })

  function frame() {
    state.time += 1 / 60
    // 需要持续动画的实验（轨道、波动、行星、心脏等）每帧重绘
    if (ANIMATED.has(state.expId)) render()
  }

  return {
    set(newExpId, newParams) {
      state.expId = newExpId
      state.params = { ...newParams }
      state.time = 0
      render()
    },
    reset(labId, expId, params) {
      state.labId = labId
      state.expId = expId
      state.params = { ...params }
      state.time = 0
      render()
    },
    frame,
    resize,
    render
  }
}

export function resizeEngine(engine, canvas) {
  engine && engine.resize && engine.resize()
}

export function destroyEngine(engine) {
  // 2D canvas 无需显式 dispose，占位保持接口一致
}

// 需要每帧动画的实验
const ANIMATED = new Set(['orbit', 'wave', 'solar', 'heart', 'ecosystem', 'atom'])

/** 根据实验类型和当前参数生成读数面板数据（dt/dd 列表）。 */
function computeReadout(labId, expId, p, state) {
  const n = (v, d = 1) => (Number.isFinite(v) ? Number(v).toFixed(d) : '—')
  switch (expId) {
    case 'function': {
      const label = { linear: '一次', quad: '二次', sin: '正弦', exp: '指数' }[p.type] || '二次'
      return [
        { k: '函数类型', v: label },
        { k: 'f(0)', v: n(mathFunc(p.type, p.a, p.b, p.c, 0), 2) },
        { k: 'f(1)', v: n(mathFunc(p.type, p.a, p.b, p.c, 1), 2) },
        { k: '顶点 x', v: p.type === 'quad' ? n(-p.b / (2 * p.a), 2) : '—' }
      ]
    }
    case 'derivative': {
      const f = derivativeFunc(p.func)
      const d = (f(p.x0 + p.h) - f(p.x0 - p.h)) / (2 * p.h)
      return [
        { k: 'x₀', v: n(p.x0, 2) },
        { k: '割线步长 h', v: n(p.h, 2) },
        { k: '近似导数 f\'(x₀)', v: n(d, 3) }
      ]
    }
    case 'integral': {
      const f = derivativeFunc(p.func)
      const a = p.a, b = p.b, N = Math.max(1, Math.round(p.n))
      const dx = (b - a) / N
      let sum = 0
      for (let i = 0; i < N; i++) sum += f(a + (i + 0.5) * dx) * dx
      return [
        { k: '区间', v: `[${n(a, 2)}, ${n(b, 2)}]` },
        { k: '矩形数 n', v: N },
        { k: '面积 ≈', v: n(sum, 3) }
      ]
    }
    case 'prob': {
      const rand = seedRandom(42)
      let freq
      if (p.kind === 'coin') {
        let heads = 0
        for (let i = 0; i < p.n; i++) if (rand() < 0.5) heads++
        freq = heads / p.n
      } else if (p.kind === 'dice') {
        let six = 0
        for (let i = 0; i < p.n; i++) if (Math.floor(rand() * 6) === 5) six++
        freq = six / p.n
      } else {
        // 蒲丰投针：π ≈ 2L / (d·P)，这里 L/d = 0.6
        let crosses = 0
        for (let i = 0; i < p.n; i++) {
          const cy = rand() * 240 + 30, angle = rand() * Math.PI
          const dy = Math.sin(angle) * 48 * 0.6
          if (Math.floor((cy - dy) / 80) !== Math.floor((cy + dy) / 80)) crosses++
        }
        const P = crosses / p.n
        freq = P > 0 ? 1.2 / P : 0
      }
      const theory = p.kind === 'coin' ? 0.5 : p.kind === 'dice' ? 1 / 6 : Math.PI
      return [
        { k: '实验', v: { coin: '抛硬币', dice: '掷骰子', needle: '蒲丰投针' }[p.kind] || '抛硬币' },
        { k: '模拟次数', v: p.n },
        { k: p.kind === 'needle' ? 'π 估计' : '频率', v: n(freq, 4) },
        { k: '理论值', v: n(theory, 4) }
      ]
    }
    case 'projectile': {
      const rad = p.angle * Math.PI / 180
      const vx = p.v0 * Math.cos(rad), vy = p.v0 * Math.sin(rad)
      const tf = 2 * vy / p.g
      return [
        { k: '射程', v: n(vx * tf, 1) + ' m' },
        { k: '飞行时间', v: n(tf, 2) + ' s' },
        { k: '最大高度', v: n(vy * vy / (2 * p.g), 1) + ' m' },
        { k: '45° 最大射程', v: n(p.v0 * p.v0 / p.g, 1) + ' m' }
      ]
    }
    case 'orbit': {
      const r = state._orbit
      return [
        { k: '初速度倍率', v: n(p.speed, 2) + ' ×v圆' },
        { k: '引力 GM', v: n(p.gm, 2) },
        { k: '轨道类型', v: r?.type || '计算中…' },
        { k: '偏心率 e', v: r?.e != null ? n(r.e, 3) : '—' }
      ]
    }
    case 'wave':
      return [
        { k: '模式', v: p.mode === 'stand' ? '驻波' : '行波' },
        { k: '振幅 A', v: n(p.A, 0) },
        { k: '波数 k', v: n(p.k, 1) },
        { k: '波长 λ', v: n(2 * Math.PI / p.k, 2) },
        { k: '周期 T', v: n(2 * Math.PI / p.w, 2) + ' s' }
      ]
    case 'field':
      return [
        { k: '电荷 q₁', v: n(p.q1, 1) },
        { k: '电荷 q₂', v: n(p.q2, 1) },
        { k: '相互作用', v: p.q1 * p.q2 > 0 ? '同号相斥' : '异号相吸' }
      ]
    case 'molecule': {
      const names = { h2o: '水 H₂O', ch4: '甲烷 CH₄', nh3: '氨 NH₃', co2: '二氧化碳 CO₂' }
      const atoms = { h2o: 3, ch4: 5, nh3: 4, co2: 3 }
      return [
        { k: '分子', v: names[p.mol] || '水 H₂O' },
        { k: '原子数', v: atoms[p.mol] || 3 },
        { k: '构型', v: { h2o: 'V 形 104.5°', ch4: '正四面体 109.5°', nh3: '三角锥 107°', co2: '直线 180°' }[p.mol] || '—' }
      ]
    }
    case 'atom':
      return [
        { k: '原子序数 Z', v: p.z },
        { k: '能级 n', v: p.n },
        { k: '电子数', v: p.z },
        { k: '能级能量', v: n(-13.6 * p.z * p.z / (p.n * p.n), 2) + ' eV' }
      ]
    case 'reaction': {
      const names = { combustion: '2H₂ + O₂ → 2H₂O', neutral: 'NaOH + HCl → NaCl + H₂O', photo: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂' }
      return [
        { k: '反应式', v: names[p.rx] || names.combustion },
        { k: '质量守恒', v: '已配平 ✓' },
        { k: '反应类型', v: { combustion: '燃烧/氧化', neutral: '中和', photo: '光合作用' }[p.rx] || '—' }
      ]
    }
    case 'periodic': {
      const E = { H: [1, '1s¹'], He: [2, '1s²'], Li: [3, '1s²2s¹'], Be: [4, '1s²2s²'], B: [5, '1s²2s²2p¹'], C: [6, '1s²2s²2p²'], N: [7, '1s²2s²2p³'], O: [8, '1s²2s²2p⁴'], F: [9, '1s²2s²2p⁵'], Ne: [10, '1s²2s²2p⁶'], Na: [11, '[Ne]3s¹'], Mg: [12, '[Ne]3s²'], Al: [13, '[Ne]3s²3p¹'], Si: [14, '[Ne]3s²3p²'], P: [15, '[Ne]3s²3p³'], S: [16, '[Ne]3s²3p⁴'], Cl: [17, '[Ne]3s²3p⁵'], Ar: [18, '[Ne]3s²3p⁶'], K: [19, '[Ar]4s¹'], Ca: [20, '[Ar]4s²'] }
      const e = E[p.el] || E.H
      return [
        { k: '元素', v: p.el || 'H' },
        { k: '原子序数', v: e[0] },
        { k: '电子排布', v: e[1] }
      ]
    }
    case 'skeleton': {
      const names = { elbow: '肘（费力杠杆）', ankle: '踝（省力杠杆）', neck: '颈（平衡杠杆）' }
      const L1 = p.L1 != null ? p.L1 : 4
      return [
        { k: '关节', v: names[p.joint] || names.elbow },
        { k: '动力臂 L₁', v: n(L1, 0) + ' cm' },
        { k: '阻力臂 L₂', v: n(p.L2, 0) + ' cm' },
        { k: '机械优势', v: n(L1 / p.L2, 2) + '×' }
      ]
    }
    case 'muscle':
      return [
        { k: '肌节重叠度', v: n(p.overlap, 2) },
        { k: '相对张力', v: n(overlapTension(p.overlap), 2) }
      ]
    case 'heart': {
      const co = p.hr * p.sv / 1000
      return [
        { k: '心率', v: p.hr + ' 次/分' },
        { k: '每搏量', v: p.sv + ' mL' },
        { k: '心输出量', v: n(co, 2) + ' L/min' },
        { k: '心动周期', v: n(60 / p.hr, 2) + ' s' }
      ]
    }
    case 'breath': {
      const mv = p.vt * p.f / 1000
      return [
        { k: '潮气量', v: p.vt + ' mL' },
        { k: '呼吸频率', v: p.f + ' 次/分' },
        { k: '分钟通气量', v: n(mv, 2) + ' L/min' }
      ]
    }
    case 'solar':
      return [
        { k: '速度倍率', v: n(p.speed, 2) + '×' },
        { k: '定律', v: 'T² ∝ a³' },
        { k: '水星周期', v: '0.24 年' },
        { k: '地球周期', v: '1.00 年' }
      ]
    case 'foodchain': {
      const e0 = p.producer
      return [
        { k: '生产者能量', v: n(e0, 0) + ' kJ' },
        { k: '一级消费者', v: n(e0 * 0.1, 0) + ' kJ' },
        { k: '二级消费者', v: n(e0 * 0.01, 0) + ' kJ' },
        { k: '传递效率', v: '≈10% / 级' }
      ]
    }
    case 'ecosystem': {
      const r = state?._lv
      return [
        { k: '猎物初值', v: p.prey },
        { k: '捕食者初值', v: p.pred },
        { k: '当前猎物', v: r ? n(r.x, 1) : '—' },
        { k: '当前捕食者', v: r ? n(r.y, 1) : '—' }
      ]
    }
    case 'evolution':
      return [
        { k: '选择压', v: n(p.selection, 2) },
        { k: '当前代', v: p.gen },
        { k: '种群均值 μ', v: n(p.selection * p.gen, 3) }
      ]
    default:
      return []
  }
}

function derivativeFunc(name) {
  switch (name) {
    case 'x2': return (x) => x * x
    case 'line': return (x) => x
    case 'exp': return (x) => Math.exp(x)
    default: return (x) => Math.sin(x)
  }
}

function overlapTension(o) {
  // 肌节重叠度 0.2~1 时张力先升后降，峰值在 0.7 附近
  const t = Math.max(0, 1 - Math.abs(o - 0.7) / 0.7)
  return t
}

// —— 工具函数 ——
function seedRandom(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function drawGrid(ctx, w, h, color = 'rgba(255,255,255,0.05)') {
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = 0; x < w; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, h) }
  for (let y = 0; y < h; y += 40) { ctx.moveTo(0, y); ctx.lineTo(w, y) }
  ctx.stroke()
}

function drawAxes(ctx, w, h, ox, oy, scale, color = 'rgba(255,255,255,0.35)') {
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, oy); ctx.lineTo(w, oy)
  ctx.moveTo(ox, 0); ctx.lineTo(ox, h)
  ctx.stroke()
}

// 取实验渲染函数
const RENDERERS = {}

// ============ 数学 ============

function mathFunc(type, a, b, c, x) {
  switch (type) {
    case 'linear': return a * x + b
    case 'quad': return a * x * x + b * x + c
    case 'sin': return a * Math.sin(b * x + c)
    case 'exp': return a * Math.exp(b * x) + c
    default: return a * x * x + b * x + c
  }
}

RENDERERS['math/function'] = (ctx, w, h, p) => {
  drawGrid(ctx, w, h)
  const ox = w / 2, oy = h / 2
  const sx = 40, sy = 40
  drawAxes(ctx, w, h, ox, oy, sx)
  const { type, a, b, c } = p

  // 画曲线
  ctx.strokeStyle = '#7dffe8'
  ctx.lineWidth = 2
  ctx.beginPath()
  let first = true
  for (let px = 0; px <= w; px += 2) {
    const x = (px - ox) / sx
    const y = mathFunc(type, a, b, c, x)
    const py = oy - y * sy
    if (py < -2000 || py > h + 2000) { first = true; continue }
    if (first) { ctx.moveTo(px, py); first = false } else ctx.lineTo(px, py)
  }
  ctx.stroke()

  // 标注
  ctx.fillStyle = 'rgba(244,251,255,0.6)'
  ctx.font = '12px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`a=${a}  b=${b}  c=${c}`, 16, 24)
}

RENDERERS['math/derivative'] = (ctx, w, h, p) => {
  drawGrid(ctx, w, h)
  const ox = w / 2, oy = h / 2
  const sx = 50, sy = 50
  drawAxes(ctx, w, h, ox, oy, sx)
  const { func, x0, h: step } = p
  const f = (x) => {
    if (func === 'x2') return x * x
    if (func === 'x3') return x * x * x
    return Math.sin(x)
  }
  const df = (x) => {
    if (func === 'x2') return 2 * x
    if (func === 'x3') return 3 * x * x
    return Math.cos(x)
  }

  // 原函数曲线
  ctx.strokeStyle = '#7dffe8'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let px = 0; px <= w; px += 2) {
    const x = (px - ox) / sx
    const py = oy - f(x) * sy
    if (py < -2000 || py > h + 2000) continue
    px === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
  }
  ctx.stroke()

  // 割线（x0 到 x0+h）
  const y0 = f(x0), y1 = f(x0 + step)
  const px0 = ox + x0 * sx, py0 = oy - y0 * sy
  const px1 = ox + (x0 + step) * sx, py1 = oy - y1 * sy
  ctx.strokeStyle = 'rgba(255,159,178,0.9)'
  ctx.lineWidth = 1.5
  ctx.setLineDash([5, 4])
  ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px1, py1); ctx.stroke()
  ctx.setLineDash([])

  // 割线斜率
  const slope = (y1 - y0) / step
  // 切线（过 x0，斜率 df(x0)）
  const m = df(x0)
  const ext = 80
  ctx.strokeStyle = '#ffd27a'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(px0 - ext, py0 + m * ext / (sx / sy))
  ctx.lineTo(px0 + ext, py0 - m * ext / (sx / sy))
  ctx.stroke()

  // 切点
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(px0, py0, 4, 0, Math.PI * 2); ctx.fill()

  // 读数
  const err = Math.abs((slope - m) / Math.max(0.001, Math.abs(m)))
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`切线斜率 f'(${x0.toFixed(2)}) = ${m.toFixed(2)}`, 16, 24)
  ctx.fillText(`割线斜率 ≈ ${slope.toFixed(2)}（h=${step}，误差 ${(err * 100).toFixed(0)}%）`, 16, 44)
}

RENDERERS['math/integral'] = (ctx, w, h, p) => {
  drawGrid(ctx, w, h)
  const ox = w / 2, oy = h / 2
  const sx = 60, sy = 60
  drawAxes(ctx, w, h, ox, oy, sx)
  const { func, a, b, n } = p
  const lo = Math.min(a, b), hi = Math.max(a, b)
  const f = (x) => {
    if (func === 'x2') return x * x
    if (func === 'sin') return Math.sin(x)
    return x
  }
  // 确保 sin 的积分区间有意义
  const width = hi - lo
  const dx = width / n

  // 画函数
  ctx.strokeStyle = '#7dffe8'
  ctx.lineWidth = 2
  ctx.beginPath()
  let started = false
  for (let px = 0; px <= w; px += 2) {
    const x = (px - ox) / sx
    const py = oy - f(x) * sy
    if (py < -2000 || py > h + 2000) { started = false; continue }
    if (!started) { ctx.moveTo(px, py); started = true } else ctx.lineTo(px, py)
  }
  ctx.stroke()

  // 黎曼矩形
  let sum = 0
  ctx.fillStyle = 'rgba(125,255,232,0.25)'
  ctx.strokeStyle = 'rgba(125,255,232,0.5)'
  for (let i = 0; i < n; i++) {
    const x = lo + i * dx
    const y = f(x + dx / 2) // 中点法
    sum += y * dx
    const px = ox + x * sx
    const py = oy - y * sy
    const wpx = Math.max(1, dx * sx)
    const hpx = (oy - py)
    ctx.fillRect(px, Math.min(oy, py), wpx, Math.abs(hpx))
    ctx.strokeRect(px, Math.min(oy, py), wpx, Math.abs(hpx))
  }

  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`∫[${lo.toFixed(1)},${hi.toFixed(1)}] f(x)dx ≈ ${sum.toFixed(3)}（n=${n}）`, 16, 24)
}

RENDERERS['math/prob'] = (ctx, w, h, p) => {
  const { kind, n } = p
  const rand = seedRandom(42)

  if (kind === 'coin') {
    let heads = 0
    const hist = []
    for (let i = 1; i <= n; i++) {
      if (rand() < 0.5) heads++
      hist.push(heads / i)
    }
    ctx.fillStyle = 'rgba(244,251,255,0.7)'
    ctx.font = '14px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(`抛硬币 ${n} 次：正面 ${heads} 次（${(heads / n * 100).toFixed(1)}%）`, 24, 34)
    // 频率折线
    drawLineSeries(ctx, hist, 24, 56, w - 48, h - 80, '#7dffe8', 0.5)
    ctx.fillStyle = 'rgba(244,251,255,0.4)'
    ctx.font = '12px sans-serif'
    ctx.fillText('—— 正面频率（应趋于 0.5）', 24, h - 24)
  } else if (kind === 'dice') {
    const counts = new Array(6).fill(0)
    for (let i = 0; i < n; i++) counts[Math.floor(rand() * 6)]++
    const bw = (w - 80) / 6
    counts.forEach((c, i) => {
      const bh = (c / n) * (h - 120)
      ctx.fillStyle = '#7dffe8'
      ctx.fillRect(40 + i * bw, h - 50 - bh, bw - 8, bh)
      ctx.fillStyle = 'rgba(244,251,255,0.7)'
      ctx.font = '12px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`${i + 1}`, 40 + i * bw + (bw - 8) / 2, h - 28)
    })
    ctx.fillStyle = 'rgba(244,251,255,0.7)'
    ctx.textAlign = 'left'
    ctx.fillText(`掷骰子 ${n} 次，各点数出现次数（应均匀）`, 24, 24)
  } else {
    // 蒲丰投针：估计 π
    const lineGap = 80
    let crosses = 0
    for (let i = 0; i < n; i++) {
      const cx = rand() * (w - 60) + 30
      const cy = rand() * (h - 60) + 30
      const angle = rand() * Math.PI
      const L = lineGap * 0.6
      const x1 = cx - Math.cos(angle) * L / 2, y1 = cy - Math.sin(angle) * L / 2
      const x2 = cx + Math.cos(angle) * L / 2, y2 = cy + Math.sin(angle) * L / 2
      const lineIdx = Math.floor(cy / lineGap)
      const crossed = Math.floor(y1 / lineGap) !== Math.floor(y2 / lineGap)
      if (crossed) crosses++
      ctx.strokeStyle = crossed ? '#ffd27a' : 'rgba(125,255,232,0.5)'
      ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
    }
    // 画线
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'
    ctx.lineWidth = 1
    for (let y = lineGap; y < h; y += lineGap) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
    }
    const pi = crosses > 0 ? (2 * 0.6 * n) / crosses : Infinity
    ctx.fillStyle = 'rgba(244,251,255,0.75)'
    ctx.font = '14px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(`蒲丰投针 ${n} 次，相交 ${crosses} 次 → π ≈ ${pi === Infinity ? '—' : pi.toFixed(3)}`, 24, 24)
    ctx.fillStyle = 'rgba(244,251,255,0.4)'
    ctx.fillText('真实 π ≈ 3.14159', 24, 46)
  }
}

function drawLineSeries(ctx, data, x, y, w, h, color, target) {
  if (data.length < 2) return
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  ctx.beginPath()
  data.forEach((v, i) => {
    const px = x + (i / (data.length - 1)) * w
    const py = y + h - v * h
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
  })
  ctx.stroke()
  if (target != null) {
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'
    ctx.setLineDash([4, 4])
    ctx.beginPath(); ctx.moveTo(x, y + h - target * h); ctx.lineTo(x + w, y + h - target * h); ctx.stroke()
    ctx.setLineDash([])
  }
}

// ============ 物理 ============

RENDERERS['physics/projectile'] = (ctx, w, h, p) => {
  const { v0, angle, g } = p
  const rad = angle * Math.PI / 180
  const sx = 8, sy = 8 // 每米像素
  const ox = 40, oy = h - 60
  drawAxes(ctx, w, h, ox, oy, sx, 'rgba(255,255,255,0.25)')

  // 轨迹
  const vx = v0 * Math.cos(rad)
  const vy = v0 * Math.sin(rad)
  const tFlight = 2 * vy / g
  const range = vx * tFlight
  ctx.strokeStyle = '#7fb4ff'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let t = 0; t <= tFlight; t += tFlight / 80) {
    const x = vx * t
    const y = vy * t - 0.5 * g * t * t
    const px = ox + x * sx
    const py = oy - y * sy
    t === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
  }
  ctx.stroke()

  // 最远射程角参考线（45°）
  const r45 = v0 * v0 / g
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`射程 = ${range.toFixed(1)} m（45° 时最大 ${r45.toFixed(1)} m）`, 24, 28)
  ctx.fillText(`飞行时间 = ${tFlight.toFixed(2)} s  最大高度 = ${(vy * vy / 2 / g).toFixed(1)} m`, 24, 48)
}

RENDERERS['physics/orbit'] = (ctx, w, h, p, state) => {
  const cx = w / 2, cy = h / 2
  const { speed, gm } = p
  // 中心天体
  ctx.fillStyle = '#7fb4ff'
  ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.stroke()

  const r0 = 120
  const vCirc = Math.sqrt(gm / r0) * speed
  // 用简化的数值积分画轨道（预计算轨迹点）
  const orbit = state._orbit || (state._orbit = {})
  if (!orbit.points || orbit._params !== `${speed}|${gm}`) {
    orbit._params = `${speed}|${gm}`
    orbit.points = simulateOrbit(r0, speed, gm)
    orbit.done = orbit.points.length > 0
  }
  ctx.strokeStyle = 'rgba(127,180,255,0.85)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  orbit.points.forEach(([x, y], i) => {
    const px = cx + x, py = cy + y
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
  })
  ctx.stroke()

  // 卫星当前位置（沿轨道推进）
  const t = state.time * 0.6
  const idx = Math.floor(t * 6) % orbit.points.length
  if (orbit.points.length) {
    const [sx, sy] = orbit.points[idx]
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.arc(cx + sx, cy + sy, 4, 0, Math.PI * 2); ctx.fill()
  }

  const esc = Math.sqrt(2) * Math.sqrt(gm / r0)
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  const status = speed < 1 ? '椭圆/坠落轨道' : speed < Math.SQRT2 ? (speed === 1 ? '圆轨道' : '椭圆轨道') : '逃逸轨道'
  ctx.fillText(`v = ${speed.toFixed(2)}×v圆（逃逸需 ${Math.SQRT2.toFixed(2)}×）`, 24, 28)
  ctx.fillText(status, 24, 48)
}

function simulateOrbit(r0, speedMult, gm) {
  const vCirc = Math.sqrt(gm / r0)
  const vx = 0, vy = vCirc * speedMult
  let x = r0, y = 0, vx0 = vx, vy0 = vy
  const pts = []
  const dt = 0.05
  for (let i = 0; i < 2000; i++) {
    const r = Math.sqrt(x * x + y * y)
    if (r < 8 || r > 4000) break
    const a = gm / (r * r)
    const ax = -a * x / r, ay = -a * y / r
    vx0 += ax * dt; vy0 += ay * dt
    x += vx0 * dt; y += vy0 * dt
    pts.push([x, y])
    if (pts.length > 1 && Math.abs(x - r0) < 0.5 && Math.abs(y) < 2 && i > 50) break
  }
  return pts
}

RENDERERS['physics/wave'] = (ctx, w, h, p, state) => {
  const { A, k, w: omega, mode } = p
  const cy = h / 2
  const t = state.time * 0.3

  ctx.strokeStyle = 'rgba(255,255,255,0.15)'
  ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke()

  ctx.strokeStyle = '#7fb4ff'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let px = 0; px <= w; px += 2) {
    const x = px / 40
    let y
    if (mode === 'travel') {
      y = A * Math.sin(k * x - omega * t)
    } else {
      y = A * Math.sin(k * x) * Math.cos(omega * t)
    }
    const py = cy - y
    px === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
  }
  ctx.stroke()

  // 驻波显示波节
  if (mode === 'stand') {
    const wavelength = 2 * Math.PI / k
    ctx.fillStyle = 'rgba(255,210,122,0.8)'
    for (let x = 0; x <= w; x += wavelength * 20) {
      ctx.beginPath(); ctx.arc(x, cy, 3, 0, Math.PI * 2); ctx.fill()
    }
  }
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(mode === 'travel' ? '行波：相位随时间传播' : '驻波：波节不动，振幅周期性变化', 24, 28)
}

RENDERERS['physics/field'] = (ctx, w, h, p) => {
  const { q1, q2 } = p
  const c1x = w * 0.35, c1y = h / 2
  const c2x = w * 0.65, c2y = h / 2

  // 等势线（近似：画若干条通过电偶极子的等势环）
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  for (let r = 30; r < Math.max(w, h); r += 40) {
    ctx.beginPath(); ctx.arc(c1x, c1y, r, 0, Math.PI * 2); ctx.stroke()
    ctx.beginPath(); ctx.arc(c2x, c2y, r, 0, Math.PI * 2); ctx.stroke()
  }

  // 电场线（从正电荷出发）
  ctx.strokeStyle = 'rgba(127,180,255,0.7)'
  ctx.lineWidth = 1.2
  const fieldLines = 16
  for (let i = 0; i < fieldLines; i++) {
    const angle = (i / fieldLines) * Math.PI * 2
    let x = c1x + Math.cos(angle) * 16
    let y = c1y + Math.sin(angle) * 16
    ctx.beginPath(); ctx.moveTo(x, y)
    for (let s = 0; s < 80; s++) {
      // 简化：向 q2 方向弯曲
      const dx = c2x - x, dy = c2y - y
      const d = Math.sqrt(dx * dx + dy * dy) || 1
      x += dx / d * 6
      y += dy / d * 6
      ctx.lineTo(x, y)
      if (d < 20) break
    }
    ctx.stroke()
  }

  // 电荷
  drawCharge(ctx, c1x, c1y, q1)
  drawCharge(ctx, c2x, c2y, q2)
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(q1 * q2 < 0 ? '异种电荷：电场线相连（吸引）' : '同种电荷：电场线相斥', 24, 28)
}

function drawCharge(ctx, x, y, q) {
  ctx.fillStyle = q > 0 ? '#ff6b6b' : '#6b9fff'
  ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 13px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(q > 0 ? '+' : (q < 0 ? '−' : '0'), x, y + 1)
  ctx.textBaseline = 'alphabetic'
}

// ============ 化学 ============

const MOLECULES = {
  h2o: { atoms: [{ x: 0, y: 0, r: 18, c: '#ff6b6b', label: 'O' }, { x: -60, y: -40, r: 10, c: '#fff', label: 'H' }, { x: 60, y: -40, r: 10, c: '#fff', label: 'H' }], bonds: [[0, 1], [0, 2]], angle: 104.5 },
  ch4: { atoms: [{ x: 0, y: 0, r: 16, c: '#bbb', label: 'C' }, { x: -50, y: -35, r: 8, c: '#fff', label: 'H' }, { x: 50, y: -35, r: 8, c: '#fff', label: 'H' }, { x: 0, y: 55, r: 8, c: '#fff', label: 'H' }, { x: 0, y: -60, r: 8, c: '#fff', label: 'H' }], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]], angle: 109.5 },
  nh3: { atoms: [{ x: 0, y: 0, r: 16, c: '#6b9fff', label: 'N' }, { x: -48, y: -42, r: 8, c: '#fff', label: 'H' }, { x: 48, y: -42, r: 8, c: '#fff', label: 'H' }, { x: 0, y: 52, r: 8, c: '#fff', label: 'H' }], bonds: [[0, 1], [0, 2], [0, 3]], angle: 107 },
  co2: { atoms: [{ x: 0, y: 0, r: 14, c: '#bbb', label: 'C' }, { x: -70, y: 0, r: 12, c: '#ff6b6b', label: 'O' }, { x: 70, y: 0, r: 12, c: '#ff6b6b', label: 'O' }], bonds: [[0, 1], [0, 2]], angle: 180 }
}

RENDERERS['chem/molecule'] = (ctx, w, h, p, state) => {
  const mol = MOLECULES[p.mol] || MOLECULES.h2o
  const cx = w / 2, cy = h / 2
  const rot = p.spin != null ? p.spin * Math.PI * 2 : state.time * 0.5
  const cos = Math.cos(rot), sin = Math.sin(rot)

  // 键
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 3
  mol.bonds.forEach(([i, j]) => {
    const a = mol.atoms[i], b = mol.atoms[j]
    const ax = a.x * cos - a.y * sin, ay = a.x * sin + a.y * cos
    const bx = b.x * cos - b.y * sin, by = b.x * sin + b.y * cos
    ctx.beginPath(); ctx.moveTo(cx + ax, cy + ay); ctx.lineTo(cx + bx, cy + by); ctx.stroke()
  })

  // 原子
  mol.atoms.forEach((a) => {
    const ax = a.x * cos - a.y * sin, ay = a.x * sin + a.y * cos
    ctx.fillStyle = a.c
    ctx.beginPath(); ctx.arc(cx + ax, cy + ay, a.r, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = a.c === '#fff' ? '#333' : '#fff'
    ctx.font = `bold ${a.r}px sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(a.label, cx + ax, cy + ay + 1)
    ctx.textBaseline = 'alphabetic'
  })

  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  const names = { h2o: '水 H₂O（键角 104.5°）', ch4: '甲烷 CH₄（正四面体 109.5°）', nh3: '氨 NH₃（三角锥 107°）', co2: '二氧化碳 CO₂（直线 180°）' }
  ctx.fillText(names[p.mol] || '', 24, 28)
}

RENDERERS['chem/atom'] = (ctx, w, h, p, state) => {
  const cx = w / 2, cy = h / 2
  const { z, n } = p
  // 原子核
  ctx.fillStyle = '#ff6b6b'
  ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 14px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`+${z}`, cx, cy + 1)
  ctx.textBaseline = 'alphabetic'

  // 轨道（前 n 层）
  const maxN = Math.min(n + 2, 5)
  for (let level = 1; level <= maxN; level++) {
    const r = 40 + level * 30
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke()
    // 该层电子数 = 2n²（示意）
    const electrons = Math.min(2 * level * level, 8)
    for (let e = 0; e < electrons; e++) {
      const angle = (e / electrons) * Math.PI * 2 + state.time * 0.5
      const ex = cx + Math.cos(angle) * r
      const ey = cy + Math.sin(angle) * r
      ctx.fillStyle = '#7dffe8'
      ctx.beginPath(); ctx.arc(ex, ey, 3, 0, Math.PI * 2); ctx.fill()
    }
  }

  // 能级标注
  const E = -13.6 * z * z / (n * n)
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`n=${n} 能级能量 E = ${E.toFixed(2)} eV`, 24, 28)
  ctx.fillText(`第 n 层最多 2n² = ${2 * n * n} 个电子`, 24, 48)
}

const REACTIONS = {
  combustion: { eq: '2 H₂ + O₂ → 2 H₂O', note: '氢气和氧气燃烧生成水，放热反应。', color: '#ffd27a' },
  neutral: { eq: 'NaOH + HCl → NaCl + H₂O', note: '酸碱中和：酸+碱→盐+水。', color: '#b8ff9a' },
  photo: { eq: '6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂', note: '光合作用：光能→化学能。', color: '#7dd8ff' }
}

RENDERERS['chem/reaction'] = (ctx, w, h, p) => {
  const rx = REACTIONS[p.rx] || REACTIONS.combustion
  const cx = w / 2, cy = h / 2
  ctx.fillStyle = rx.color
  ctx.font = 'bold 22px "Cambria Math", serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(rx.eq, cx, cy - 20)
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '14px sans-serif'
  ctx.fillText(rx.note, cx, cy + 30)
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = 'rgba(244,251,255,0.4)'
  ctx.font = '12px sans-serif'
  ctx.fillText('反应前后原子守恒', cx, cy + 55)
}

// 元素周期表数据（前 20 号：符号、名称、电子排布）
const PERIODIC_DATA = {
  H: ['氢', 1, '1s¹'], He: ['氦', 2, '1s²'], Li: ['锂', 3, '[He]2s¹'], Be: ['铍', 4, '[He]2s²'],
  B: ['硼', 5, '[He]2s²2p¹'], C: ['碳', 6, '[He]2s²2p²'], N: ['氮', 7, '[He]2s²2p³'], O: ['氧', 8, '[He]2s²2p⁴'],
  F: ['氟', 9, '[He]2s²2p⁵'], Ne: ['氖', 10, '[He]2s²2p⁶'], Na: ['钠', 11, '[Ne]3s¹'], Mg: ['镁', 12, '[Ne]3s²'],
  Al: ['铝', 13, '[Ne]3s²3p¹'], Si: ['硅', 14, '[Ne]3s²3p²'], P: ['磷', 15, '[Ne]3s²3p³'], S: ['硫', 16, '[Ne]3s²3p⁴'],
  Cl: ['氯', 17, '[Ne]3s²3p⁵'], Ar: ['氩', 18, '[Ne]3s²3p⁶'], K: ['钾', 19, '[Ar]4s¹'], Ca: ['钙', 20, '[Ar]4s²']
}

RENDERERS['chem/periodic'] = (ctx, w, h, p) => {
  const el = p.el || 'H'
  const [name, z, config] = PERIODIC_DATA[el] || PERIODIC_DATA.H
  const cx = w / 2, cy = h / 2

  // 大元素卡
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  ctx.strokeStyle = '#b8ff9a'
  ctx.lineWidth = 2
  const bw = 140, bh = 180
  ctx.beginPath(); ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 12); ctx.fill(); ctx.stroke()

  ctx.fillStyle = '#fff'
  ctx.font = 'bold 48px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(el, cx, cy - 30)
  ctx.fillStyle = '#b8ff9a'
  ctx.font = '16px sans-serif'
  ctx.fillText(name, cx, cy + 15)
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.fillText(`Z = ${z}`, cx, cy + 42)
  ctx.textBaseline = 'alphabetic'

  ctx.fillStyle = 'rgba(244,251,255,0.75)'
  ctx.font = '14px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`电子排布：${config}`, cx, cy + bh / 2 + 28)
}

// ============ 人体 ============

RENDERERS['body/skeleton'] = (ctx, w, h, p) => {
  const { joint, L2 } = p
  const cx = w / 2, cy = h / 2
  // 支点、动力点、阻力点
  const L1 = 4 // 动力臂固定
  const F2 = 200 // 阻力（重物）
  const F1 = F2 * L2 / L1 // 所需动力

  // 杠杆
  ctx.strokeStyle = '#ff9fb2'
  ctx.lineWidth = 5
  ctx.beginPath(); ctx.moveTo(cx - 100, cy); ctx.lineTo(cx + 100, cy); ctx.stroke()

  // 支点
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = 'rgba(244,251,255,0.6)'
  ctx.font = '12px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('支点', cx, cy - 12)

  // 动力臂（左）
  ctx.fillStyle = '#7dffe8'
  ctx.fillRect(cx - L1 * 10, cy - 6, L1 * 10, 12)
  ctx.fillText(`动力 F₁=${F1.toFixed(0)}N`, cx - L1 * 5, cy + 20)

  // 阻力臂（右）
  ctx.fillStyle = '#ff9fb2'
  ctx.fillRect(cx, cy - 6, L2 * 2, 12)
  ctx.fillText(`阻力 F₂=${F2}N × L₂=${L2}cm`, cx + L2 * 1, cy + 20)

  const type = L2 > L1 ? '费力杠杆（省距离）' : L2 < L1 ? '省力杠杆（费距离）' : '平衡杠杆'
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`关节：${joint} · ${type}`, 24, 28)
  ctx.fillText(`F₁·L₁ = F₂·L₂  →  ${F1.toFixed(0)} × ${L1} = ${F2} × ${L2}`, 24, 48)
}

RENDERERS['body/muscle'] = (ctx, w, h, p) => {
  const { overlap } = p
  const cx = w / 2, cy = h / 2
  // 肌节示意图：Z 线、粗肌丝（肌球蛋白）、细肌丝（肌动蛋白）
  const sarcomereW = 300
  const x0 = cx - sarcomereW / 2

  // Z 线
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(x0, cy - 60); ctx.lineTo(x0, cy + 60); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x0 + sarcomereW, cy - 60); ctx.lineTo(x0 + sarcomereW, cy + 60); ctx.stroke()

  // 细肌丝（从两端向中间，重叠程度由 overlap 决定）
  const thinLen = sarcomereW * 0.45 * (0.3 + overlap * 0.7)
  ctx.strokeStyle = '#ff9fb2'
  ctx.lineWidth = 4
  for (let y = -40; y <= 40; y += 20) {
    ctx.beginPath(); ctx.moveTo(x0, cy + y); ctx.lineTo(x0 + thinLen, cy + y); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(x0 + sarcomereW, cy + y); ctx.lineTo(x0 + sarcomereW - thinLen, cy + y); ctx.stroke()
  }

  // 粗肌丝（中间）
  ctx.strokeStyle = '#7dffe8'
  ctx.lineWidth = 6
  const thickLen = sarcomereW * 0.4
  ctx.beginPath(); ctx.moveTo(cx - thickLen / 2, cy); ctx.lineTo(cx + thickLen / 2, cy); ctx.stroke()

  // 横桥
  const bridgeCount = Math.floor(overlap * 8)
  for (let i = 0; i < bridgeCount; i++) {
    const bx = x0 + thinLen + i * (thickLen / 8)
    ctx.fillStyle = '#ffd27a'
    ctx.beginPath(); ctx.arc(bx, cy, 4, 0, Math.PI * 2); ctx.fill()
  }

  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`肌节重叠度 ${(overlap * 100).toFixed(0)}%，横桥约 ${bridgeCount} 个`, 24, 28)
  ctx.fillText('重叠越多 → 横桥越多 → 张力越大', 24, 48)
}

RENDERERS['body/heart'] = (ctx, w, h, p, state) => {
  const { hr, sv } = p
  const cx = w / 2, cy = h / 2
  // 心跳周期
  const period = 60 / hr
  const phase = (state.time % period) / period // 0~1

  // 心脏形状（简化爱心）
  const beat = 1 + 0.08 * Math.sin(phase * Math.PI * 2)
  drawHeart(ctx, cx, cy, 60 * beat, phase < 0.4 ? '#ff6b6b' : '#ff9fb2')

  // 心电波形（示意）
  const co = hr * sv / 1000 // 心输出量 L/min
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '14px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`心率 ${hr} 次/分 · 每搏量 ${sv} mL`, 24, 28)
  ctx.fillText(`心输出量 = ${co.toFixed(1)} L/min`, 24, 48)
  ctx.fillStyle = 'rgba(244,251,255,0.45)'
  ctx.font = '12px sans-serif'
  ctx.fillText(phase < 0.4 ? '收缩期（泵血）' : '舒张期（充盈）', 24, 70)
}

function drawHeart(ctx, cx, cy, size, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(cx, cy + size * 0.9)
  ctx.bezierCurveTo(cx - size * 1.4, cy + size * 0.2, cx - size * 0.9, cy - size * 0.9, cx, cy - size * 0.3)
  ctx.bezierCurveTo(cx + size * 0.9, cy - size * 0.9, cx + size * 1.4, cy + size * 0.2, cx, cy + size * 0.9)
  ctx.fill()
}

RENDERERS['body/breath'] = (ctx, w, h, p, state) => {
  const { vt, f } = p
  const cx = w / 2, cy = h / 2
  const period = 60 / f
  const phase = (state.time % period) / period

  // 肺（两个椭圆）
  const lungScale = 1 + 0.15 * Math.sin(phase * Math.PI * 2)
  ctx.fillStyle = '#ff9fb2'
  ctx.beginPath(); ctx.ellipse(cx - 45, cy, 40 * lungScale, 70, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(cx + 45, cy, 40 * lungScale, 70, 0, 0, Math.PI * 2); ctx.fill()

  // 横膈膜
  const diaphY = cy + 90 - 30 * Math.sin(phase * Math.PI * 2)
  ctx.strokeStyle = '#ffd27a'
  ctx.lineWidth = 4
  ctx.beginPath(); ctx.moveTo(cx - 80, cy + 90); ctx.quadraticCurveTo(cx, diaphY, cx + 80, cy + 90); ctx.stroke()

  const mv = vt * f / 1000 // 分钟通气量 L/min
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '14px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`潮气量 ${vt} mL · 频率 ${f} 次/分`, 24, 28)
  ctx.fillText(`分钟通气量 = ${mv.toFixed(1)} L/min`, 24, 48)
  ctx.fillStyle = 'rgba(244,251,255,0.45)'
  ctx.font = '12px sans-serif'
  ctx.fillText(phase < 0.5 ? '吸气（横膈下移）' : '呼气（横膈上移）', 24, 70)
}

// ============ 自然 ============

const PLANETS = [
  { name: '水星', r: 6, a: 50, color: '#bbb', T: 0.24 },
  { name: '金星', r: 9, a: 75, color: '#ffd27a', T: 0.62 },
  { name: '地球', r: 10, a: 100, color: '#7dffe8', T: 1 },
  { name: '火星', r: 8, a: 125, color: '#ff6b6b', T: 1.88 }
]

RENDERERS['nature/solar'] = (ctx, w, h, p, state) => {
  const cx = w / 2, cy = h / 2
  const { speed } = p
  // 太阳
  ctx.fillStyle = '#ffd27a'
  ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill()

  PLANETS.forEach((pl) => {
    const ang = (state.time * 0.2 / pl.T) * speed * 2
    const x = cx + Math.cos(ang) * pl.a
    const y = cy + Math.sin(ang) * pl.a * 0.6 // 椭圆
    // 轨道
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.ellipse(cx, cy, pl.a, pl.a * 0.6, 0, 0, Math.PI * 2); ctx.stroke()
    // 行星
    ctx.fillStyle = pl.color
    ctx.beginPath(); ctx.arc(x, y, pl.r, 0, Math.PI * 2); ctx.fill()
  })

  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('开普勒第三定律：T² ∝ a³（离太阳越远，周期越长）', 24, 28)
}

RENDERERS['nature/foodchain'] = (ctx, w, h, p) => {
  const { producer } = p
  const cx = w / 2
  const levels = [
    { name: '生产者（植物）', energy: producer, color: '#7dd8ff' },
    { name: '初级消费者（草食）', energy: producer * 0.1, color: '#b8ff9a' },
    { name: '次级消费者（肉食）', energy: producer * 0.01, color: '#ffd27a' },
    { name: '顶级消费者', energy: producer * 0.001, color: '#ff6b6b' }
  ]
  const bw = w - 120
  const bh = (h - 160) / levels.length
  levels.forEach((lv, i) => {
    const frac = lv.energy / producer
    const width = bw * (0.3 + frac * 0.7)
    const x = cx - width / 2
    const y = 60 + i * (bh + 10)
    ctx.fillStyle = lv.color
    ctx.fillRect(x, y, width, bh)
    ctx.fillStyle = '#fff'
    ctx.font = '12px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(`${lv.name}：${lv.energy.toFixed(0)} kJ`, x + 8, y + bh / 2 + 4)
  })
  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('能量金字塔：每级约保留 10% 能量', 24, 28)
}

RENDERERS['nature/ecosystem'] = (ctx, w, h, p, state) => {
  const { prey: prey0, pred: pred0 } = p
  // 洛特卡-沃尔泰拉方程数值解
  const sim = state._lv || (state._lv = {})
  if (!sim.data || sim._p !== `${prey0}|${pred0}`) {
    sim._p = `${prey0}|${pred0}`
    sim.data = simulateLV(prey0, pred0)
  }
  const data = sim.data
  const t = Math.floor(state.time * 2) % data.length
  const [prey, pred] = data[t]

  const cx = w / 2, cy = h / 2
  // 相图
  const maxV = 120
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'
  ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(cx - 150, cy); ctx.lineTo(cx + 150, cy); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(cx, cy - 150); ctx.lineTo(cx, cy + 150); ctx.stroke()

  // 相轨迹
  ctx.strokeStyle = '#7dd8ff'
  ctx.lineWidth = 2
  ctx.beginPath()
  const step = Math.max(1, Math.floor(data.length / 400))
  for (let i = 0; i < data.length; i += step) {
    const px = cx - 150 + (data[i][0] / maxV) * 300
    const py = cy + 150 - (data[i][1] / maxV) * 300
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
  }
  ctx.stroke()

  // 当前点
  const curX = cx - 150 + (prey / maxV) * 300
  const curY = cy + 150 - (pred / maxV) * 300
  ctx.fillStyle = '#ffd27a'
  ctx.beginPath(); ctx.arc(curX, curY, 6, 0, Math.PI * 2); ctx.fill()

  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`猎物 ${prey.toFixed(0)} · 捕食者 ${pred.toFixed(0)}`, 24, 28)
  ctx.fillText('洛特卡-沃尔泰拉：捕食者与猎物此消彼长', 24, 48)
}

function simulateLV(prey0, pred0) {
  let x = prey0, y = pred0
  const a = 0.1, b = 0.02, c = 0.3, d = 0.01
  const dt = 0.2
  const data = []
  for (let i = 0; i < 3000; i++) {
    const dx = a * x - b * x * y
    const dy = -c * y + d * x * y
    x += dx * dt; y += dy * dt
    if (x < 0) x = 0.1
    if (y < 0) y = 0.1
    if (x > 200) x = 200
    if (y > 200) y = 200
    data.push([x, y])
  }
  return data
}

RENDERERS['nature/evolution'] = (ctx, w, h, p) => {
  const { selection, gen } = p
  const cx = w / 2
  // 正态分布性状，均值随选择压漂移
  const mean = selection * gen
  const sd = 1
  const bins = 40
  const x0 = cx - 160, x1 = cx + 160
  const binW = (x1 - x0) / bins
  const counts = new Array(bins).fill(0)
  for (let i = 0; i < 2000; i++) {
    const val = gaussianRandom(mean, sd)
    const idx = Math.floor((val + 4) / 8 * bins)
    if (idx >= 0 && idx < bins) counts[idx]++
  }
  const maxC = Math.max(...counts, 1)
  const baseY = h - 80
  const hgt = h - 160
  counts.forEach((c, i) => {
    const bh = (c / maxC) * hgt
    const px = x0 + i * binW
    ctx.fillStyle = 'rgba(125,216,255,0.7)'
    ctx.fillRect(px, baseY - bh, binW - 1, bh)
  })

  // 选择压箭头
  if (selection !== 0) {
    ctx.strokeStyle = '#ffd27a'
    ctx.lineWidth = 3
    const dir = selection > 0 ? 1 : -1
    ctx.beginPath()
    ctx.moveTo(cx, h - 20)
    ctx.lineTo(cx + dir * 40, h - 20)
    ctx.stroke()
    ctx.fillStyle = '#ffd27a'
    ctx.beginPath()
    ctx.moveTo(cx + dir * 40, h - 20)
    ctx.lineTo(cx + dir * 32, h - 26)
    ctx.lineTo(cx + dir * 32, h - 14)
    ctx.closePath(); ctx.fill()
  }

  ctx.fillStyle = 'rgba(244,251,255,0.7)'
  ctx.font = '13px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`第 ${gen} 代 · 种群均值偏移 ${mean.toFixed(1)} 个标准差`, 24, 28)
  ctx.fillText(selection > 0 ? '方向选择：性状右移' : selection < 0 ? '方向选择：性状左移' : '稳定选择：维持中间型', 24, 48)
}

function gaussianRandom(mean, sd) {
  // Box-Muller
  const u = Math.random() || 1e-9
  const v = Math.random()
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}
