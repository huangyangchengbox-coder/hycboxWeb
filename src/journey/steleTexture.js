import * as THREE from 'three'

/**
 * 知识碑的碑面贴图：石材底色 + 风化颗粒 + 主题色雕刻。
 * 图案参考 menu_haiku.html 的八块石碑，按本站模块配色与名称重新绘制。
 */
const W = 512
const H = 1088
const M = 34
const CX = W / 2
const CY = 600
const SERIF = '"Noto Serif SC","Songti SC",STSong,"SimSun",serif'

function archPath(g, x0, y0, x1, y1) {
  const r = (x1 - x0) / 2
  const cy = y0 + r
  g.beginPath()
  g.moveTo(x0, y1)
  g.lineTo(x0, cy)
  g.arc(x0 + r, cy, r, Math.PI, 2 * Math.PI, false)
  g.lineTo(x1, y1)
  g.closePath()
}

/** 先刻出暗色凹槽，再叠一层主题色辉光。 */
function engrave(g, fn, color) {
  g.save()
  g.shadowColor = 'rgba(255,255,255,.35)'
  g.shadowBlur = 2
  g.shadowOffsetX = -2
  g.shadowOffsetY = -2
  g.fillStyle = '#2a2521'
  g.strokeStyle = '#2a2521'
  fn()
  g.restore()

  g.save()
  g.shadowColor = color
  g.shadowBlur = 16
  g.shadowOffsetX = 0
  g.shadowOffsetY = 0
  g.fillStyle = color
  g.strokeStyle = color
  g.globalAlpha = 0.92
  fn()
  g.restore()
}

function ep(a, b, t, tilt) {
  const x = a * Math.cos(t)
  const y = b * Math.sin(t)
  return [
    CX + x * Math.cos(tilt) - y * Math.sin(tilt),
    CY + x * Math.sin(tilt) + y * Math.cos(tilt)
  ]
}

const SYMBOLS = {
  cosmos(g) {
    const A = [205, 145, 88]
    const B = [80, 56, 34]
    const TILT = -0.42
    g.lineWidth = 7
    for (let i = 0; i < 3; i += 1) {
      g.beginPath()
      g.ellipse(CX, CY, A[i], B[i], TILT, 0, Math.PI * 2)
      g.stroke()
    }
    g.beginPath()
    g.arc(CX, CY, 44, 0, Math.PI * 2)
    g.fill()
    const p1 = ep(A[0], B[0], 1.1, TILT)
    const p2 = ep(A[1], B[1], 4.0, TILT)
    g.beginPath()
    g.arc(p1[0], p1[1], 20, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(p2[0], p2[1], 13, 0, Math.PI * 2)
    g.fill()
    for (let i = 0; i < 36; i += 1) {
      const r = 120 + i * 3.1
      const a = i * 2.39996
      g.beginPath()
      g.arc(CX + Math.cos(a) * r * 0.9, CY + Math.sin(a) * r * 0.5, 2.6, 0, Math.PI * 2)
      g.fill()
    }
  },

  math(g) {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'italic bold 360px "Times New Roman",Georgia,serif'
    g.fillText('π', CX, CY + 10)
    g.font = 'bold 70px "Times New Roman",serif'
    g.fillText('∑', CX - 185, CY - 175)
    g.fillText('√', CX + 185, CY - 175)
    g.fillText('∫', CX - 185, CY + 185)
    g.fillText('∞', CX + 185, CY + 185)
  },

  chem(g) {
    const R = 170
    const V = []
    for (let k = 0; k < 6; k += 1) {
      const a = -Math.PI / 2 + k * Math.PI / 3
      V.push([CX + R * Math.cos(a), CY + R * Math.sin(a)])
    }
    g.lineWidth = 13
    g.beginPath()
    V.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))
    g.closePath()
    g.stroke()

    g.lineWidth = 9
    for (let k = 0; k < 6; k += 2) {
      const a = V[k]
      const b = V[(k + 1) % 6]
      g.beginPath()
      g.moveTo(CX + (a[0] - CX) * 0.62, CY + (a[1] - CY) * 0.62)
      g.lineTo(CX + (b[0] - CX) * 0.62, CY + (b[1] - CY) * 0.62)
      g.stroke()
    }
    for (const p of V) {
      g.beginPath()
      g.arc(p[0], p[1], 20, 0, Math.PI * 2)
      g.fill()
    }

    g.lineWidth = 11
    ;[[V[0], -1], [V[3], 1]].forEach(([p, d]) => {
      g.beginPath()
      g.moveTo(p[0], p[1])
      g.lineTo(p[0], p[1] + d * 110)
      g.stroke()
      g.beginPath()
      g.arc(p[0], p[1] + d * 110, 24, 0, Math.PI * 2)
      g.fill()
    })
  },

  life(g) {
    const A = 95
    const top = CY - 230
    const bot = CY + 230
    const N = 60
    g.lineWidth = 12
    for (let s = 0; s < 2; s += 1) {
      g.beginPath()
      for (let i = 0; i <= N; i += 1) {
        const t = i / N
        const y = top + (bot - top) * t
        const ph = t * Math.PI * 4 + s * Math.PI
        const x = CX + A * Math.sin(ph)
        if (i) g.lineTo(x, y)
        else g.moveTo(x, y)
      }
      g.stroke()
    }
    g.lineWidth = 7
    for (let i = 1; i < 12; i += 1) {
      const t = i / 12
      const y = top + (bot - top) * t
      const ph = t * Math.PI * 4
      const x1 = CX + A * Math.sin(ph)
      const x2 = CX - A * Math.sin(ph)
      g.beginPath()
      g.moveTo(x1, y)
      g.lineTo(x2, y)
      g.stroke()
      g.beginPath()
      g.arc(x1, y, 11, 0, Math.PI * 2)
      g.fill()
      g.beginPath()
      g.arc(x2, y, 11, 0, Math.PI * 2)
      g.fill()
    }
  },

  sports(g) {
    const sx = CX - 190
    const sy = CY + 170
    const ex = CX + 160
    const ey = CY - 60
    g.lineWidth = 8
    g.setLineDash([24, 20])
    g.beginPath()
    g.moveTo(sx, sy)
    g.quadraticCurveTo(CX - 40, CY - 330, ex, ey)
    g.stroke()
    g.setLineDash([])

    g.lineWidth = 10
    g.beginPath()
    g.arc(ex, ey, 60, 0, Math.PI * 2)
    g.stroke()
    g.lineWidth = 6
    g.beginPath()
    g.moveTo(ex - 60, ey)
    g.quadraticCurveTo(ex, ey - 30, ex + 60, ey)
    g.stroke()
    g.beginPath()
    g.moveTo(ex, ey - 60)
    g.quadraticCurveTo(ex + 25, ey, ex, ey + 60)
    g.stroke()

    g.lineWidth = 8
    g.beginPath()
    g.moveTo(CX - 220, CY + 190)
    g.lineTo(CX + 220, CY + 190)
    g.stroke()
    g.beginPath()
    g.arc(sx, sy, 14, 0, Math.PI * 2)
    g.fill()
  },

  books(g) {
    g.lineWidth = 9
    g.beginPath()
    g.moveTo(CX, CY - 130)
    g.quadraticCurveTo(CX - 110, CY - 190, CX - 230, CY - 140)
    g.lineTo(CX - 230, CY + 150)
    g.quadraticCurveTo(CX - 110, CY + 100, CX, CY + 160)
    g.closePath()
    g.stroke()
    g.beginPath()
    g.moveTo(CX, CY - 130)
    g.quadraticCurveTo(CX + 110, CY - 190, CX + 230, CY - 140)
    g.lineTo(CX + 230, CY + 150)
    g.quadraticCurveTo(CX + 110, CY + 100, CX, CY + 160)
    g.closePath()
    g.stroke()
    g.lineWidth = 6
    for (let i = 0; i < 5; i += 1) {
      const y = CY - 95 + i * 50
      g.beginPath()
      g.moveTo(CX - 190, y)
      g.lineTo(CX - 60, y)
      g.stroke()
      g.beginPath()
      g.moveTo(CX + 60, y)
      g.lineTo(CX + 190, y)
      g.stroke()
    }
  },

  games(g) {
    const rr = (x, y, w, h, r) => {
      g.beginPath()
      g.moveTo(x + r, y)
      g.lineTo(x + w - r, y)
      g.quadraticCurveTo(x + w, y, x + w, y + r)
      g.lineTo(x + w, y + h - r)
      g.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
      g.lineTo(x + r, y + h)
      g.quadraticCurveTo(x, y + h, x, y + h - r)
      g.lineTo(x, y + r)
      g.quadraticCurveTo(x, y, x + r, y)
      g.closePath()
    }
    const pip = (x, y, r) => {
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
    }

    g.save()
    g.translate(CX - 20, CY + 10)
    g.rotate(-0.18)
    g.lineWidth = 12
    rr(-170, -170, 340, 340, 58)
    g.stroke()
    for (const [px, py] of [[-95, -95], [95, -95], [-95, 0], [95, 0], [-95, 95], [95, 95]]) pip(px, py, 26)
    g.restore()

    g.lineWidth = 9
    rr(CX + 120, CY - 270, 110, 110, 24)
    g.stroke()
    pip(CX + 145, CY - 245, 11)
    pip(CX + 175, CY - 215, 11)
    pip(CX + 205, CY - 185, 11)
  },

  lab(g) {
    g.lineWidth = 12
    g.beginPath()
    g.moveTo(CX - 42, CY - 250)
    g.lineTo(CX - 42, CY - 70)
    g.lineTo(CX - 180, CY + 150)
    g.lineTo(CX + 180, CY + 150)
    g.lineTo(CX + 42, CY - 70)
    g.lineTo(CX + 42, CY - 250)
    g.stroke()
    g.beginPath()
    g.moveTo(CX - 72, CY - 250)
    g.lineTo(CX + 72, CY - 250)
    g.stroke()

    g.beginPath()
    g.moveTo(CX - 112, CY + 40)
    g.quadraticCurveTo(CX - 56, CY + 18, CX, CY + 40)
    g.quadraticCurveTo(CX + 56, CY + 62, CX + 112, CY + 40)
    g.lineTo(CX + 172, CY + 144)
    g.lineTo(CX - 172, CY + 144)
    g.closePath()
    g.fill()

    g.lineWidth = 6
    ;[[CX - 10, CY - 120, 12], [CX + 10, CY - 170, 8], [CX - 8, CY - 210, 6]].forEach(([x, y, r]) => {
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.stroke()
    })
  }
}

export function createSteleTexture(mod) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  g.lineCap = 'round'
  g.lineJoin = 'round'

  const grd = g.createLinearGradient(0, 0, W, H)
  grd.addColorStop(0, '#a29e96')
  grd.addColorStop(0.5, '#868279')
  grd.addColorStop(1, '#67635c')
  g.fillStyle = grd
  g.fillRect(0, 0, W, H)

  for (let i = 0; i < 18000; i += 1) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.07)'
    const s = Math.random() * 2.4 + 0.6
    g.fillRect(Math.random() * W, Math.random() * H, s, s)
  }
  g.strokeStyle = 'rgba(30,26,22,.25)'
  g.lineWidth = 1.6
  for (let k = 0; k < 5; k += 1) {
    let x = Math.random() * W
    let y = Math.random() * H
    g.beginPath()
    g.moveTo(x, y)
    for (let j = 0; j < 10; j += 1) {
      x += (Math.random() - 0.5) * 46
      y += (Math.random() - 0.5) * 46
      g.lineTo(x, y)
    }
    g.stroke()
  }
  for (let k = 0; k < 6; k += 1) {
    const x = Math.random() * W
    const y = H * 0.75 + Math.random() * H * 0.25
    const r = 50 + Math.random() * 60
    const rg = g.createRadialGradient(x, y, 0, x, y, r)
    rg.addColorStop(0, 'rgba(80,110,55,.28)')
    rg.addColorStop(1, 'rgba(80,110,55,0)')
    g.fillStyle = rg
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }

  g.strokeStyle = 'rgba(25,22,20,.5)'
  g.lineWidth = 8
  archPath(g, M, M, W - M, H - M)
  g.stroke()
  g.strokeStyle = 'rgba(255,255,255,.16)'
  g.lineWidth = 3
  archPath(g, M + 16, M + 16, W - M - 16, H - M - 16)
  g.stroke()

  g.textAlign = 'center'
  g.textBaseline = 'middle'
  engrave(g, () => {
    g.font = `bold 104px ${SERIF}`
    g.fillText(mod.name, CX, 205)
  }, mod.color)

  engrave(g, () => {
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(CX - 130, 292)
    g.lineTo(CX - 18, 292)
    g.moveTo(CX + 18, 292)
    g.lineTo(CX + 130, 292)
    g.stroke()
    g.beginPath()
    g.moveTo(CX, 276)
    g.lineTo(CX + 10, 292)
    g.lineTo(CX, 308)
    g.lineTo(CX - 10, 292)
    g.closePath()
    g.fill()
  }, mod.color)

  const drawSymbol = SYMBOLS[mod.symbol] || SYMBOLS.lab
  engrave(g, () => drawSymbol(g), mod.color)

  engrave(g, () => {
    g.letterSpacing = '8px'
    g.font = 'bold 40px Georgia,"Times New Roman",serif'
    g.fillText(mod.en, CX + 4, 1000)
    g.letterSpacing = '0px'
  }, mod.color)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

let glowTex = null
let beamTex = null

export function steleGlowTexture() {
  if (glowTex) return glowTex
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128)
  rg.addColorStop(0, 'rgba(255,255,255,1)')
  rg.addColorStop(0.4, 'rgba(255,255,255,.35)')
  rg.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = rg
  g.fillRect(0, 0, 256, 256)
  glowTex = new THREE.CanvasTexture(c)
  glowTex.userData.shared = true
  return glowTex
}

export function steleBeamTexture() {
  if (beamTex) return beamTex
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 256
  const g = c.getContext('2d')
  const gr = g.createLinearGradient(0, 0, 0, 256)
  gr.addColorStop(0, '#fff')
  gr.addColorStop(1, '#000')
  g.fillStyle = gr
  g.fillRect(0, 0, 4, 256)
  beamTex = new THREE.CanvasTexture(c)
  beamTex.userData.shared = true
  return beamTex
}
