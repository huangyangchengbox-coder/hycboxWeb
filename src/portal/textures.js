/**
 * 星门入口页的贴图工具。
 * 地球轮廓直接复用动物世界的 regionShapes（示意地图，不是精确地理数据）；
 * 月球 / 火箭 / 光晕用 canvas 程序化生成，避免额外图片资源。
 */
import * as THREE from 'three'
import { REGION_OUTLINES } from '../wildlife/regionShapes.js'

/** 径向渐变光晕贴图。 */
export function glowTexture(stops, size = 128) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  stops.forEach(([offset, color]) => g.addColorStop(offset, color))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** 点状粒子贴图。 */
export function dotTexture() {
  return glowTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.35, 'rgba(255,255,255,0.8)'],
    [1, 'rgba(255,255,255,0)']
  ], 64)
}

/** 七大洲四大洋的示意地球贴图（等距圆柱投影）。 */
export function earthTexture() {
  const W = 2048
  const H = 1024
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')

  ctx.fillStyle = '#0a3f70'
  ctx.fillRect(0, 0, W, H)
  const ocean = ctx.createRadialGradient(W * 0.5, H * 0.42, 60, W * 0.5, H * 0.42, 1150)
  ocean.addColorStop(0, 'rgba(46, 108, 168, 0.45)')
  ocean.addColorStop(1, 'rgba(6, 38, 76, 0.7)')
  ctx.fillStyle = ocean
  ctx.fillRect(0, 0, W, H)

  const xy = (lon, lat) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H]

  const landColors = {
    asia: '#3f7d4d',
    africa: '#4d8a52',
    europe: '#609369',
    'north-america': '#4c825c',
    'south-america': '#409452',
    oceania: '#7d9d5f',
    antarctica: '#e9f0f3'
  }

  for (const [id, outline] of Object.entries(REGION_OUTLINES)) {
    if (outline.kind !== 'continent') continue
    const shapes = [outline.points, ...(outline.islands || []).map((item) => item.points)]
    for (const pts of shapes) {
      ctx.beginPath()
      pts.forEach(([lon, lat], index) => {
        const [x, y] = xy(lon, lat)
        if (index === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = landColors[id] || '#3f7d4d'
      ctx.fill()
      ctx.strokeStyle = id === 'antarctica' ? '#bfd4dc' : '#275731'
      ctx.lineWidth = 3
      ctx.stroke()
    }
  }

  // 极冠
  ctx.fillStyle = 'rgba(236, 245, 250, 0.92)'
  ctx.fillRect(0, 0, W, 40)
  ctx.fillRect(0, H - 46, W, 46)

  // 区域名
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const outline of Object.values(REGION_OUTLINES)) {
    const [x, y] = xy(outline.label[0], outline.label[1])
    const isOcean = outline.kind === 'ocean'
    ctx.font = isOcean
      ? 'italic 600 27px "PingFang SC", "Microsoft YaHei", sans-serif'
      : '700 32px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.lineWidth = 6
    ctx.strokeStyle = 'rgba(5, 24, 42, 0.75)'
    ctx.strokeText(outline.name, x, y)
    ctx.fillStyle = isOcean ? '#c8eaff' : '#f6fbef'
    ctx.fillText(outline.name, x, y)
  }

  // 微弱云斑，让球体不至于像平面色块
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  for (let i = 0; i < 240; i += 1) {
    const x = Math.random() * W
    const y = Math.random() * H * 0.86 + H * 0.05
    const r = Math.random() * 80 + 12
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/** 月球表面：灰色基底 + 大小陨石坑。 */
export function moonTexture() {
  const W = 1024
  const H = 512
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')

  const base = ctx.createLinearGradient(0, 0, 0, H)
  base.addColorStop(0, '#d8d9dc')
  base.addColorStop(0.55, '#9fa1a8')
  base.addColorStop(1, '#6f7279')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  let seed = 77
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }

  for (let i = 0; i < 56; i += 1) {
    const x = rand() * W
    const y = rand() * H
    const r = 10 + Math.pow(rand(), 2) * 78
    const g = ctx.createRadialGradient(x - r * 0.18, y - r * 0.18, r * 0.1, x, y, r)
    g.addColorStop(0, 'rgba(255,255,255,0.24)')
    g.addColorStop(0.72, 'rgba(92,94,102,0.34)')
    g.addColorStop(1, 'rgba(78,80,88,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(238,240,244,0.28)'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // 月海：几片更暗的区域
  ctx.fillStyle = 'rgba(88,90,99,0.28)'
  for (let i = 0; i < 7; i += 1) {
    const x = rand() * W
    const y = rand() * H
    ctx.beginPath()
    ctx.ellipse(x, y, 40 + rand() * 70, 24 + rand() * 40, rand() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** 月面地表近景纹理：细碎月壤、不规则明暗斑块与低对比陨石坑，避免规则圆点感。 */
export function moonGroundTexture() {
  const W = 1024
  const H = 512
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#8d8d90'
  ctx.fillRect(0, 0, W, H)

  let seed = 4242
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }

  // 月海斑块：不规则椭圆明暗叠加
  for (let i = 0; i < 110; i += 1) {
    const x = rand() * W
    const y = rand() * H
    const rx = 20 + rand() * 95
    const ry = 8 + rand() * 40
    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry))
    const dark = rand() > 0.5
    g.addColorStop(0, dark ? 'rgba(38,38,42,0.3)' : 'rgba(214,214,218,0.22)')
    g.addColorStop(1, 'rgba(120,120,124,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }

  // 月壤颗粒
  for (let i = 0; i < 26000; i += 1) {
    const x = rand() * W
    const y = rand() * H
    const v = 0.05 + rand() * 0.15
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${v})`
    ctx.fillRect(x, y, 1 + rand() * 2, 1 + rand() * 2)
  }

  // 少量浅陨石坑：低对比度，带一侧阴影
  for (let i = 0; i < 16; i += 1) {
    const x = rand() * W
    const y = rand() * H
    const r = 12 + rand() * 44
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r)
    g.addColorStop(0, 'rgba(218,218,222,0.13)')
    g.addColorStop(0.62, 'rgba(58,58,64,0.16)')
    g.addColorStop(0.86, 'rgba(238,238,242,0.09)')
    g.addColorStop(1, 'rgba(120,120,126,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** 火箭贴图（朝上），用于进入动画里的飞船 sprite。 */
export function rocketTexture() {
  const S = 256
  const c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = c.getContext('2d')
  ctx.translate(S / 2, S / 2)

  // 尾焰
  const flame = ctx.createLinearGradient(0, 40, 0, 120)
  flame.addColorStop(0, 'rgba(255,248,190,0.95)')
  flame.addColorStop(0.35, 'rgba(255,168,56,0.85)')
  flame.addColorStop(1, 'rgba(255,80,20,0)')
  ctx.fillStyle = flame
  ctx.beginPath()
  ctx.moveTo(-18, 38)
  ctx.quadraticCurveTo(-8, 92, 0, 122)
  ctx.quadraticCurveTo(8, 92, 18, 38)
  ctx.closePath()
  ctx.fill()

  // 侧翼
  ctx.fillStyle = '#d7443c'
  ctx.beginPath()
  ctx.moveTo(-14, 6)
  ctx.lineTo(-34, 46)
  ctx.lineTo(-14, 38)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(14, 6)
  ctx.lineTo(34, 46)
  ctx.lineTo(14, 38)
  ctx.closePath()
  ctx.fill()

  // 箭体
  const body = ctx.createLinearGradient(-20, 0, 20, 0)
  body.addColorStop(0, '#aeb7c5')
  body.addColorStop(0.45, '#ffffff')
  body.addColorStop(1, '#9ba6b6')
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.moveTo(0, -72)
  ctx.bezierCurveTo(20, -48, 19, -12, 19, 6)
  ctx.lineTo(19, 44)
  ctx.lineTo(-19, 44)
  ctx.lineTo(-19, 6)
  ctx.bezierCurveTo(-19, -12, -20, -48, 0, -72)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#d7443c'
  ctx.beginPath()
  ctx.moveTo(0, -72)
  ctx.quadraticCurveTo(10, -58, 15, -44)
  ctx.lineTo(-15, -44)
  ctx.quadraticCurveTo(-10, -58, 0, -72)
  ctx.closePath()
  ctx.fill()

  // 舷窗
  ctx.fillStyle = '#2f77d4'
  ctx.beginPath()
  ctx.arc(0, -14, 11, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#e6edf5'
  ctx.lineWidth = 3.5
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.beginPath()
  ctx.arc(-3.5, -18, 3.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#5b6472'
  ctx.fillRect(-19, 30, 38, 6)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
