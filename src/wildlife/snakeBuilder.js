import * as THREE from 'three'

const V = THREE.Vector3
const UP = new V(0, 1, 0)

function mix(hex, other, k) {
  return '#' + new THREE.Color(hex).lerp(new THREE.Color(other), k).getHexString()
}
function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** 头型分科：宽高长比例 + 前端收窄 + 腹面压扁 + 眼睛朝向 + 瞳型。 */
const HEAD_STYLE = {
  'king-cobra': { type: 'cobra', mark: 'chevron', eye: '#c8a23a' },
  'naja-atra': { type: 'cobra', mark: 'spectacle', eye: '#d8b44a' },
  'banded-krait': { type: 'round', mark: 'lip', eye: '#20140e' },
  'golden-krait': { type: 'round', mark: 'lip', eye: '#3a1c0c' },
  acutus: { type: 'viper', mark: 'upturned', eye: '#d8a02a', pit: true },
  brevicaudus: { type: 'viper', mark: 'triangle', eye: '#c8942a', pit: true },
  bamboo: { type: 'viper', mark: 'brow', eye: '#e0b02a', pit: true },
  python: { type: 'python', mark: 'labial', eye: '#e2b834' },
  'king-rat': { type: 'colubrid', mark: 'brow', eye: '#b8842c' },
  'beauty-rat': { type: 'colubrid', mark: 'brow', eye: '#c8902c' },
  'green-snake': { type: 'round', mark: 'none', eye: '#d8a83a' },
  'sea-krait': { type: 'sea', mark: 'lip', eye: '#1a1a1a' },
  'black-mamba': { type: 'mamba', mark: 'none', eye: '#8a4a1e' },
  'tree-boa': { type: 'python', mark: 'labial', eye: '#d8b03a' }
}
const HEAD_SCALE = {
  cobra: [1.15, 0.9, 1.2], round: [1.05, 0.85, 1.05],
  viper: [1.5, 0.78, 1.25], python: [1.3, 0.8, 1.5],
  colubrid: [0.95, 0.75, 1.55], mamba: [0.85, 0.72, 1.7], sea: [1.0, 0.6, 1.35]
}
const TYPE_PARAMS = {
  cobra: { taper: 0.12, flat: 0.86, eyeDir: [0.48, 0.34, 0.80], slit: false },
  round: { taper: 0.08, flat: 0.9, eyeDir: [0.42, 0.32, 0.86], slit: false },
  viper: { taper: 0.5, flat: 0.7, eyeDir: [0.6, 0.38, 0.70], slit: true },
  python: { taper: 0.14, flat: 0.86, eyeDir: [0.5, 0.34, 0.79], slit: true },
  colubrid: { taper: 0.28, flat: 0.88, eyeDir: [0.5, 0.34, 0.79], slit: false },
  mamba: { taper: 0.22, flat: 0.86, eyeDir: [0.48, 0.34, 0.80], slit: false },
  sea: { taper: 0.1, flat: 0.7, eyeDir: [0.44, 0.3, 0.84], slit: false }
}

/** 每科按物种补的牙：眼镜蛇科/海蛇前沟牙，蝮科管牙。 */
const FANG_BY_ID = {
  'king-cobra': 'front', 'naja-atra': 'front',
  'banded-krait': 'front', 'golden-krait': 'front',
  acutus: 'tube', brevicaudus: 'tube', bamboo: 'tube',
  'sea-krait': 'front', 'black-mamba': 'front'
}

/**
 * 皮肤配色：背 / 侧 / 腹三段 + 头色 + 头腹色 + 眼线色。
 * 花纹不再是同一张纯色贴图换色，而是按物种画（环/菱/斑/网/鞍/纵线）。
 */
const SKIN = {
  // 参考对比页：王蛇浅褐偏米黄（base≈#665c33），舟山近黑褐（base≈#241d1a）
  'king-cobra': { dorsal: '#5b502c', side: '#6f6038', belly: '#e6dcb0', head: '#6b5c34', headBelly: '#e6dcb0', eyeLine: '#f0e3b4' },
  'naja-atra': { dorsal: '#241d1a', side: '#332a24', belly: '#ded3b4', head: '#2c231d', headBelly: '#ded3b4', eyeLine: '#f0e2c4' },
  'banded-krait': { dorsal: '#111', side: '#1b1b1b', belly: '#f4f4f4', head: '#141414', headBelly: '#e8e8e8', eyeLine: '#050505' },
  'golden-krait': { dorsal: '#111', side: '#1a1a1a', belly: '#e2b23a', head: '#141414', headBelly: '#e2b23a', eyeLine: '#050505' },
  acutus: { dorsal: '#745638', side: '#8a6a45', belly: '#e8dcc0', head: '#7d6040', headBelly: '#e6d9b8', eyeLine: '#2e2010' },
  brevicaudus: { dorsal: '#68543e', side: '#7d6848', belly: '#ddd0b0', head: '#726048', headBelly: '#d8cbaa', eyeLine: '#2a2114' },
  bamboo: { dorsal: '#2d7d3d', side: '#3f8f4a', belly: '#dce8a8', head: '#358a45', headBelly: '#dbe8a4', eyeLine: '#e8f4c0' },
  python: { dorsal: '#a28652', side: '#c4a36a', belly: '#efe4c4', head: '#b0925c', headBelly: '#eee2c0', eyeLine: '#3a2816' },
  'king-rat': { dorsal: '#574c3a', side: '#6e6248', belly: '#e8dfc4', head: '#6b5f48', headBelly: '#e6ddc0', eyeLine: '#231a10' },
  'beauty-rat': { dorsal: '#bcaa7c', side: '#d7c39a', belly: '#f2ead4', head: '#cdb98e', headBelly: '#f0e8d0', eyeLine: '#2a241c' },
  'green-snake': { dorsal: '#238354', side: '#2f9d62', belly: '#dff3dd', head: '#2b9660', headBelly: '#ddf2da', eyeLine: '#1a6b40' },
  'sea-krait': { dorsal: '#143238', side: '#1c3d42', belly: '#d5efe8', head: '#1a3c42', headBelly: '#d5efe8', eyeLine: '#0c2226' },
  'black-mamba': { dorsal: '#585d55', side: '#6d7268', belly: '#b8bdb0', head: '#62675e', headBelly: '#b6bbaa', eyeLine: '#121212' },
  'tree-boa': { dorsal: '#147236', side: '#1f8a45', belly: '#dff5e4', head: '#1b7d3e', headBelly: '#ddf3e2', eyeLine: '#0d5024' }
}
function skinFor(spec) {
  return SKIN[spec.id] || { dorsal: spec.color, side: spec.color, belly: mix(spec.accent, '#ffffff', 0.4), head: spec.color, headBelly: mix(spec.accent, '#ffffff', 0.4), eyeLine: '#2a2018' }
}

/* ---------------- 身体：沿曲线渐变粗细（尾尖、头粗） ---------------- */
function frameAt(T) {
  const side = new V().crossVectors(UP, T)
  if (side.lengthSq() < 1e-6) side.set(1, 0, 0)
  side.normalize()
  const top = new V().crossVectors(T, side).normalize()
  return { side, top }
}
function profile(u, thick) {
  const grow = 0.12 + 0.88 * Math.pow(Math.min(1, u / 0.24), 0.68)
  const neck = 1 - 0.28 * smooth(0.88, 1, u)
  return thick * grow * neck
}
function buildBody(curve, thick) {
  const segs = 120, radial = 16, len = curve.getLength()
  const pos = [], uv = [], idx = []
  for (let i = 0; i <= segs; i += 1) {
    const u = i / segs
    const P = curve.getPointAt(u), T = curve.getTangentAt(u).normalize()
    const { side, top } = frameAt(T)
    const r = profile(u, thick)
    for (let j = 0; j <= radial; j += 1) {
      const a = j / radial * Math.PI * 2
      const c = Math.cos(a) * r, s = Math.sin(a) * r
      pos.push(P.x + side.x * c + top.x * s, P.y + side.y * c + top.y * s, P.z + side.z * c + top.z * s)
      uv.push(u * len, j / radial)
    }
  }
  for (let i = 0; i < segs; i += 1) for (let j = 0; j < radial; j += 1) {
    const a = i * (radial + 1) + j, b = (i + 1) * (radial + 1) + j
    idx.push(a, b, a + 1, b, b + 1, a + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/* ---------------- 花纹贴图：512×256，背深侧中腹浅，花纹只画上半背 ---------------- */
function baseFill(ctx, skin, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, skin.side)
  g.addColorStop(0.25, skin.dorsal)
  g.addColorStop(0.5, skin.side)
  g.addColorStop(0.75, skin.belly)
  g.addColorStop(1, skin.side)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
}
function topClip(ctx, W, H, fn) {
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H * 0.62); ctx.clip(); fn(); ctx.restore()
}
function patternTexture(pattern, spec, skin) {
  const W = 512, H = 256
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')
  baseFill(ctx, skin, W, H)
  const ink = spec.accent
  const darkInk = mix(ink, '#000000', 0.35)
  const back = H * 0.2

  if (pattern === 'bands') {
    // 环蛇/海蛇：整圈环纹，首尾整除保证接缝连续
    const n = spec.id === 'sea-krait' ? 7 : 9
    const step = W / n
    for (let i = 0; i < n; i += 1) {
      ctx.fillStyle = ink
      ctx.fillRect(i * step, 0, step * (spec.id === 'sea-krait' ? 0.58 : 0.46), H)
      ctx.fillStyle = 'rgba(255,255,255,0.16)'
      ctx.fillRect(i * step, 0, 2, H)
    }
  } else if (pattern === 'diamonds') {
    // 尖吻蝮：链状方胜，深框 + 浅心
    topClip(ctx, W, H, () => {
      const n = 4, step = W / n
      ctx.lineJoin = 'round'
      for (let i = 0; i < n; i += 1) {
        const x = (i + 0.5) * step
        ctx.beginPath()
        ctx.moveTo(x, back - 34); ctx.lineTo(x + step * 0.42, back); ctx.lineTo(x, back + 34); ctx.lineTo(x - step * 0.42, back); ctx.closePath()
        ctx.fillStyle = darkInk; ctx.fill()
        ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke()
      }
    })
  } else if (pattern === 'blotch') {
    // 蝮/锦蛇/蚺：成对椭圆斑，带深色描边
    topClip(ctx, W, H, () => {
      const n = 4, step = W / n
      for (let i = 0; i < n; i += 1) {
        const x = i * step + step * 0.3
        ctx.fillStyle = ink
        ctx.beginPath(); ctx.ellipse(x, back, step * 0.3, 30, 0.2, 0, Math.PI * 2); ctx.fill()
        ctx.beginPath(); ctx.ellipse(x + step * 0.5, H * 0.42, step * 0.24, 22, -0.2, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = darkInk; ctx.lineWidth = 4
        ctx.beginPath(); ctx.ellipse(x, back, step * 0.3, 30, 0.2, 0, Math.PI * 2); ctx.stroke()
      }
    })
  } else if (pattern === 'saddles') {
    // 黑眉锦蛇：背上一块块梯形鞍纹
    topClip(ctx, W, H, () => {
      const n = 7, step = W / n
      for (let i = 0; i < n; i += 1) {
        const x = i * step
        ctx.fillStyle = ink
        ctx.beginPath()
        ctx.moveTo(x + step * 0.18, back - 36); ctx.lineTo(x + step * 0.82, back - 36)
        ctx.lineTo(x + step * 0.7, back + 36); ctx.lineTo(x + step * 0.3, back + 36)
        ctx.closePath(); ctx.fill()
      }
    })
  } else if (pattern === 'reticulate') {
    // 缅甸蟒：金黄色菱形网纹
    topClip(ctx, W, H, () => {
      const n = 4, step = W / n
      ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.lineJoin = 'round'
      for (let i = 0; i <= n; i += 1) {
        const x = i * step
        ctx.beginPath()
        ctx.moveTo(x - step * 0.5, back); ctx.lineTo(x, back - 42)
        ctx.lineTo(x + step * 0.5, back); ctx.lineTo(x, back + 42); ctx.closePath()
        ctx.stroke()
      }
    })
  } else if (pattern === 'hood') {
    // 参考对比页：王蛇一身明显深褐横带；舟山近黑身带细浅横纹。
    // 王蛇横带画满整圈（含体侧），眼镜蛇横纹只画上背、更细。
    topClip(ctx, W, H, () => {
      const king = spec.id === 'king-cobra'
      const n = king ? 9 : 22
      const step = W / n
      const bw = king ? step * 0.5 : step * 0.18
      // 王蛇：深色横带（比浅褐底色深）；舟山：近黑身上清晰的浅灰细横纹
      ctx.fillStyle = king ? mix(skin.dorsal, '#2a1c0c', 0.55) : mix(ink, skin.dorsal, 0.3)
      for (let i = 0; i < n; i += 1) ctx.fillRect(i * step + step * 0.16, 0, bw, H * 0.62)
    })
    // 王蛇横带延伸到体侧（腹面留白）
    if (spec.id === 'king-cobra') {
      ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = mix(skin.dorsal, '#2a1c0c', 0.55)
      const n = 9, step = W / n
      for (let i = 0; i < n; i += 1) ctx.fillRect(i * step + step * 0.16, H * 0.62, step * 0.5, H * 0.14)
      ctx.restore()
    }
  } else if (pattern === 'stripe') {
    // 竹叶青：体侧一条浅色纵线（画横线绕成纵纹）
    ctx.fillStyle = ink
    ctx.fillRect(0, H * 0.5 - 5, W, 10)
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.fillRect(0, H * 0.5 - 5, W, 2)
  } else if (pattern === 'speckle') {
    // 黑曼巴：细碎鳞斑
    topClip(ctx, W, H, () => {
      ctx.fillStyle = darkInk
      for (let i = 0; i < 260; i += 1) {
        const x = (i * 79) % W, y = (i * 47) % (H * 0.62)
        ctx.fillRect(x, y, 3, 3)
      }
    })
  } else if (pattern === 'treeblotch') {
    // 翡翠树蚺：背上白色三角斑
    topClip(ctx, W, H, () => {
      const n = 5, step = W / n
      ctx.fillStyle = ink
      for (let i = 0; i < n; i += 1) {
        const x = (i + 0.5) * step
        ctx.beginPath()
        ctx.moveTo(x, back - 30); ctx.lineTo(x + step * 0.34, back + 26); ctx.lineTo(x - step * 0.34, back + 26)
        ctx.closePath(); ctx.fill()
      }
    })
  }
  // solidgreen 等：只靠三色渐变，不再画纹

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.flipY = false
  tex.anisotropy = 8
  return tex
}

function posePoints(pose, length) {
  const pts = []
  if (pose === 'coil') {
    for (let i = 0; i < 14; i += 1) {
      const t = i / 13
      const a = t * Math.PI * 4.2
      const r = 0.22 + t * 1.02
      pts.push(new V(Math.cos(a) * r, 0.14 + Math.sin(t * Math.PI) * 0.08, Math.sin(a) * r))
    }
    return pts
  }
  if (pose === 'reared') {
    // 眼镜蛇防御姿态：后段贴地盘成 C 形，前段从盘心竖直昂起。
    // 竖起高度用固定值而非体长，体长差异只体现在盘绕圈的粗细上——
    // 否则眼镜王蛇 length=4.2 会竖到近 2 个单位，头直接顶出展示画面。
    const count = 18, rise = 0.6
    const stand = 1.15
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1)
      if (t <= rise) {
        // 贴地盘绕：大半圈 C 形，半径向盘心收拢
        const s = t / rise
        const a = Math.PI * 0.1 + s * Math.PI * 1.85
        const rad = length * 0.22 - s * length * 0.12
        pts.push(new V(Math.cos(a) * rad, 0.14, -0.24 + Math.sin(a) * rad * 0.72))
      } else {
        // 竖直昂起：从盘心升起，略朝镜头前倾，末端到固定高度
        const s = (t - rise) / (1 - rise)
        pts.push(new V(Math.sin(s * Math.PI) * 0.1, 0.14 + s * stand, 0.28 + s * 0.16))
      }
    }
    return pts
  }
  const count = 9
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1)
    let x = (t - 0.15) * length, y = 0.16, z = 0
    if (pose === 'sidewind') {
      z = Math.sin(t * Math.PI * 3) * 0.85
      y += Math.abs(Math.cos(t * Math.PI * 3)) * 0.08
    } else if (pose === 'climb') {
      x *= 0.5; y = 0.16 + t * 1.05; z = Math.sin(t * Math.PI * 3) * 0.34
    } else if (pose === 'line') {
      z = Math.sin(t * Math.PI * 2) * 0.08
    } else {
      z = Math.sin(t * Math.PI * 2.4) * 0.62
    }
    pts.push(new V(x, y, z))
  }
  return pts
}

/* ---------------- 头：变形球 + 顶点色，替代叠加的小球 ---------------- */
function deform(x, y, z, H) {
  const zf = z > 0 ? 1 - H.taper * z : 1
  const X = x * H.hw * zf
  let Y = y * H.hh * (1 - 0.25 * H.taper * Math.max(0, z))
  if (y < 0) Y *= H.flat
  return new V(X, Y, z * H.hl)
}
function buildHead(skin, style, H) {
  const g = new THREE.SphereGeometry(1, 40, 28)
  const p = g.attributes.position
  const cols = new Float32Array(p.count * 3)
  const col = new THREE.Color()
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const d = deform(x, y, z, H)
    p.setXYZ(i, d.x, d.y, d.z)
    let c
    if (y < -0.3) c = skin.headBelly
    else if (style.mark !== 'none' && Math.abs(Math.abs(x) - 0.72) < 0.13 && y > -0.12 && y < 0.45 && z < 0.45 && z > -0.8) c = skin.eyeLine
    else if (z > 0.6) c = mix(skin.head, skin.headBelly, 0.14)
    else c = skin.head
    col.set(c)
    cols[i * 3] = col.r; cols[i * 3 + 1] = col.g; cols[i * 3 + 2] = col.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3))
  g.computeVertexNormals()
  return g
}
/** 眼球贴在变形颅骨表面：先用方向向量取表面点，再让 +Z 朝外。 */
function makeEye(H, r, sign, dirRaw, irisColor, slit) {
  const d = new V(sign * dirRaw[0], dirRaw[1], dirRaw[2]).normalize()
  const surface = deform(d.x, d.y, d.z, H)
  const g = new THREE.Group()
  g.position.copy(surface).addScaledVector(d, r * 0.16)
  g.quaternion.setFromUnitVectors(new V(0, 0, 1), d)
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#17100c', roughness: 0.5 })))
  const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.72, 14, 10),
    new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.2, emissive: irisColor, emissiveIntensity: 0.12 }))
  iris.position.z = r * 0.42
  g.add(iris)
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8),
    new THREE.MeshStandardMaterial({ color: '#080605', roughness: 0.15 }))
  pupil.scale.set(slit ? r * 0.18 : r * 0.34, slit ? r * 0.62 : r * 0.34, r * 0.16)
  pupil.position.z = r * 0.98
  g.add(pupil)
  const glint = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }))
  glint.position.set(r * 0.32, r * 0.32, r * 0.82)
  g.add(glint)
  return g
}
function makeNostril(H, r, sign, mat) {
  const d = new V(sign * 0.22, 0.14, 0.96).normalize()
  const m = new THREE.Mesh(new THREE.SphereGeometry(r * 0.26, 8, 6), mat)
  m.position.copy(deform(d.x, d.y, d.z, H)).addScaledVector(d, r * 0.1)
  return m
}
function makeTongue(r, mat) {
  const grp = new THREE.Group()
  const add = (a, b) => grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 4, r * 0.09, 6, false), mat))
  add(new V(0, 0, 0), new V(0, 0, r * 2.6))
  add(new V(0, 0, r * 2.6), new V(-r * 0.5, 0, r * 4))
  add(new V(0, 0, r * 2.6), new V(r * 0.5, 0, r * 4))
  return grp
}

/**
 * 兜帽壳：一个横向撑开、正面鼓起的椭球壳，替代旧的平面 CircleGeometry 圆盘。
 * U 环绕、V 从盘心到盘缘；贴图复用 hoodTexture 的方形画布：盘心 (0.5, 0.5)。
 * 鼓起量 bulge 让正面像真实兜帽那样朝观察者凸出，斜视也能看出厚度与立体感。
 */
function hoodShell(RX, RY, bulge) {
  const rings = 12, segs = 48
  const pos = [], uv = [], idx = []
  for (let i = 0; i <= rings; i += 1) {
    const v = i / rings                       // 0 盘心 → 1 盘缘
    const rr = Math.sin(v * Math.PI / 2)      // 盘心 0 → 盘缘 1，球面分布
    const z = Math.cos(v * Math.PI / 2) * bulge // 盘心最凸，盘缘回到 0
    for (let j = 0; j <= segs; j += 1) {
      const a = j / segs * Math.PI * 2
      pos.push(Math.cos(a) * RX * rr, Math.sin(a) * RY * rr, z)
      // 贴图盘心 (0.5,0.5)，盘缘落在半径 0.5 的圆上
      uv.push(0.5 + Math.cos(a) * rr * 0.5, 0.5 + Math.sin(a) * rr * 0.5)
    }
  }
  for (let i = 0; i < rings; i += 1) for (let j = 0; j < segs; j += 1) {
    const a = i * (segs + 1) + j, b = (i + 1) * (segs + 1) + j
    idx.push(a, b, a + 1, b, b + 1, a + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/**
 * 兜帽贴图：眼镜斑（舟山眼镜蛇）/ 倒 V 纹（眼镜王蛇）。
 *
 * 坐标约定：兜帽盘的正中心在贴图 (S/2, S/2)，canvas 上方 = 盘面上方。
 * 头的位置已经由 hood.position 下移处理，所以**头永远投影在 (S/2, 约 0.22S)**，
 * 花纹必须画在 0.45S 以下，否则会被头整个压住（旧版画在正中，只剩两个「C」）。
 */
function hoodTexture(style, skin) {
  const S = 512
  const c = document.createElement('canvas')
  c.width = S; c.height = S
  const ctx = c.getContext('2d')
  const cx = S / 2
  const g = ctx.createRadialGradient(cx, S / 2, 40, cx, S / 2, S / 2)
  g.addColorStop(0, skin.dorsal); g.addColorStop(1, mix(skin.dorsal, '#000000', 0.28))
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S)

  const cream = skin.belly
  const ink = mix(skin.dorsal, '#000', 0.55)

  if (style.mark === 'spectacle') {
    /* 舟山眼镜蛇：两片镜片 + 一道鼻梁，标准的「眼镜」形。
     * 画法：先描一道更粗的深色，再压一道细的奶白色，奶白环内外都有深色描边，
     * 镜片内部保持兜帽底色 —— 这样才读得出是「眼镜」，而不是两个白点。 */
    const cy = S * 0.68
    const lx = S * 0.20
    const rx = S * 0.175   // 横向拉宽
    const ry = S * 0.112   // 纵向压扁：镜片呈横向椭圆，更像一副眼镜
    const rings = (color, width) => {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ;[-1, 1].forEach((s) => {
        ctx.beginPath()
        ctx.ellipse(cx + s * lx, cy, rx, ry, 0, 0, Math.PI * 2)
        ctx.stroke()
      })
      // 鼻梁：两镜片内缘之间架一道浅拱，眼镜才不会散成两个圈。
      // 两端要伸进镜片环里一点，否则接口处会露出断口。
      ctx.beginPath()
      ctx.moveTo(cx - lx + rx * 0.86, cy - ry * 0.42)
      ctx.quadraticCurveTo(cx, cy - ry * 1.02, cx + lx - rx * 0.86, cy - ry * 0.42)
      ctx.stroke()
    }
    rings(ink, S * 0.075)
    rings(cream, S * 0.045)
  } else {
    /* 眼镜王蛇：兜帽背面没有「眼镜」斑，只有和身体连贯的深褐横带。
     * 参考对比页明确：王蛇兜帽窄长、素色带横带，靠这个和舟山的双圈斑区分。 */
    const bandDark = mix(skin.dorsal, '#2a1c0c', 0.5)  // 与身体横带一致的深褐
    // 横带布满整个圆盘（含靠近头的上半），否则兜帽颈段会露出一大块素色
    const rows = [
      { y: 0.24, h: 0.05 }, { y: 0.37, h: 0.055 },
      { y: 0.50, h: 0.058 }, { y: 0.63, h: 0.058 },
      { y: 0.76, h: 0.055 }, { y: 0.89, h: 0.05 }
    ]
    ctx.save()
    ctx.beginPath(); ctx.arc(cx, S / 2, S / 2 - 12, 0, Math.PI * 2); ctx.clip()
    rows.forEach((row) => {
      ctx.fillStyle = bandDark
      ctx.fillRect(0, S * row.y - S * row.h / 2, S, S * row.h)
    })
    ctx.restore()
  }

  // 兜帽外缘一圈浅色描边，让盘的轮廓从深色身体上分出来
  ctx.strokeStyle = mix(skin.dorsal, '#ffffff', 0.22); ctx.lineWidth = 12
  ctx.beginPath(); ctx.arc(cx, S / 2, S / 2 - 10, 0, Math.PI * 2); ctx.stroke()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function buildAtlasSnake(spec) {
  // 眼镜蛇竖起上身，兜帽正对观察者，眼镜斑/倒 V 才成为一眼可认的特征
  const pose = spec.hood ? 'reared' : (spec.pose || 'slither')
  const reared = pose === 'reared'
  const length = spec.visualLength || 3
  const r = spec.radius || 0.09
  const curve = new THREE.CatmullRomCurve3(posePoints(pose, length))
  const style = HEAD_STYLE[spec.id] || { type: 'round', mark: 'none', eye: '#c8a23a' }
  const skin = skinFor(spec)
  const pattern = spec.pattern === 'solid'
    ? (spec.id === 'black-mamba' ? 'speckle' : (spec.id === 'green-snake' ? 'green' : 'stripe'))
    : (spec.id === 'python' ? 'reticulate'
      : (spec.id === 'king-rat' ? 'blotch'
        : (spec.id === 'beauty-rat' ? 'saddles'
          : (spec.id === 'tree-boa' ? 'treeblotch'
            : (spec.id === 'king-cobra' || spec.id === 'naja-atra' ? 'hood' : spec.pattern)))))

  const geo = buildBody(curve, r)
  const mat = new THREE.MeshStandardMaterial({
    map: patternTexture(pattern, spec, skin),
    color: 0xffffff, roughness: 0.62, metalness: 0.04,
    emissive: new THREE.Color(spec.color).multiplyScalar(0.08), side: THREE.DoubleSide
  })
  const group = new THREE.Group()
  group.add(new THREE.Mesh(geo, mat))

  /* ---- 头：变形球 + 顶点色 ---- */
  const hp = curve.getPointAt(1)
  const ht = curve.getTangentAt(1).normalize()
  const hf = frameAt(ht)
  const head = new THREE.Group()
  head.position.copy(hp).addScaledVector(ht, r * 0.9)
  head.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(hf.side, hf.top, ht))
  if (reared) {
    // 防御姿态：整个头+兜帽用世界坐标固定朝向，绝不再跟曲线切线走。
    // 旧算法 setFromUnitVectors 只把 +Z 转到镜头，roll 是任意的，兜帽斑纹会歪；
    // 而且末端切线接近竖直，头会被带得仰天。这里直接让头的 +Z 水平朝镜头、+Y 朝天，
    // 眼镜斑/倒 V 才端正，兜帽盘面才竖直正对观察者。
    head.quaternion.identity()
    // 头在竖起的上身顶端，略朝镜头前伸，压住兜帽上缘
    head.position.set(hp.x, hp.y, hp.z + r * 0.2)
  }
  group.add(head)

  const [hw, hh, hl] = HEAD_SCALE[style.type] || HEAD_SCALE.round
  const tp = TYPE_PARAMS[style.type] || TYPE_PARAMS.round
  const H = { hw: r * 1.28 * hw, hh: r * 1.28 * hh, hl: r * 1.28 * hl, taper: tp.taper, flat: tp.flat }
  const headMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide })
  head.add(new THREE.Mesh(buildHead(skin, style, H), headMat))

  const darkMat = new THREE.MeshStandardMaterial({ color: '#17100c', roughness: 0.55 })
  const eyeR = r * 0.4
  ;[1, -1].forEach((sign) => {
    head.add(makeEye(H, eyeR, sign, tp.eyeDir, style.eye, tp.slit))
    head.add(makeNostril(H, eyeR, sign, darkMat))
  })

  // 尖吻蝮：吻端上翘的小突起，三角头 + 上翘是它最直观的特征
  if (style.mark === 'upturned') {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 10, 8), headMat)
    nose.position.set(0, r * 0.18, H.hl * 0.94)
    nose.scale.set(0.8, 0.6, 1.1)
    nose.rotation.x = -0.34
    head.add(nose)
  }

  // 颊窝：平时暗色，热成像模式发亮
  const pits = []
  if (style.pit || spec.pit) {
    const pitMat = new THREE.MeshStandardMaterial({ color: '#3a1c10', roughness: 0.8, emissive: '#ff7a3a', emissiveIntensity: 0 })
    ;[1, -1].forEach((sign) => {
      const pit = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 8, 6), pitMat)
      pit.scale.set(1, 0.72, 0.45)
      pit.position.set(sign * r * 0.66, -r * 0.14, H.hl * 0.52)
      head.add(pit); pits.push(pit)
    })
  }

  // 吐信：三节细管，靠 scale.z 一伸一缩
  const tongueMat = new THREE.MeshStandardMaterial({ color: '#d8423a', roughness: 0.5 })
  const tongue = makeTongue(r, tongueMat)
  tongue.position.set(0, -r * 0.2, H.hl * 1.02)
  head.add(tongue)

  /* ---- 兜帽 ---- */
  let hood = null
  if (spec.hood) {
    hood = new THREE.Group()
    // 兜帽盘心放在头后下方：真实眼镜蛇的头长在兜帽上缘，宽大的颈盾在头下面。
    // 盘心下移约 1.35r 后，头正好投影在贴图 0.22S，0.45S 以下留给花纹。
    // reared 姿态下头已固定正对镜头，这里也用世界坐标固定，兜帽竖直、不歪。
    hood.position.copy(head.position).add(new V(0, -r * 1.35, -r * 0.45))
    // 参考对比页：王蛇兜帽窄长如盾（hoodM≈1.9），舟山宽圆饱满（hoodM≈3.1）
    const king = spec.id === 'king-cobra'
    const HR = r * 3.3                 // 盘半径
    const RX = HR * (king ? 0.92 : 1.16)   // 横向半宽：王蛇比舟山窄，但仍是有宽度的盾
    const RY = HR * (king ? 1.08 : 0.96)   // 纵向半高：王蛇略拉长，呈盾形
    const bulge = HR * 0.34            // 正面鼓起量：立体兜帽的关键
    const front = new THREE.Mesh(hoodShell(RX, RY, bulge),
      new THREE.MeshStandardMaterial({ map: hoodTexture(style, skin), side: THREE.DoubleSide, roughness: 0.62 }))
    // 背面内衬：更扁的鼓壳翻过来盖住兜帽后面，斜视时是有厚度的颈盾而不是纸片。
    // 两面都用同一张兜帽贴图：眼镜斑/横带正反都可见（参考页眼镜斑正画在背面）。
    const backGeo = hoodShell(RX * 0.97, RY * 0.97, bulge * 0.6)
    const back = new THREE.Mesh(backGeo,
      new THREE.MeshStandardMaterial({ map: hoodTexture(style, skin), side: THREE.DoubleSide, roughness: 0.7 }))
    back.rotation.y = Math.PI
    back.position.z = -bulge * 0.12
    hood.add(front, back)
    group.add(hood)
  }

  /* ---- 桨状尾（海蛇） ---- */
  if (spec.tail === 'paddle') {
    const paddle = new THREE.Mesh(new THREE.SphereGeometry(r * 1.4, 10, 8),
      new THREE.MeshStandardMaterial({ color: skin.side, roughness: 0.6 }))
    paddle.scale.set(0.35, 1.6, 0.75)
    paddle.position.copy(curve.getPointAt(0))
    group.add(paddle)
  }

  /* ---- 毒牙 ---- */
  const fang = spec.fang || FANG_BY_ID[spec.id]
  if (fang && fang !== 'none') {
    const fangMat = new THREE.MeshStandardMaterial({ color: '#f7f1e4', roughness: 0.4 })
    const len = fang === 'tube' ? r * 1.5 : r * 0.8
    const fangGeo = new THREE.ConeGeometry(r * 0.1, len, 5)
    ;[1, -1].forEach((sign) => {
      const tooth = new THREE.Mesh(fangGeo, fangMat)
      tooth.position.set(sign * r * 0.26, -r * 0.28, H.hl * 1.1)
      tooth.rotation.x = Math.PI + 0.16
      head.add(tooth)
    })
  }

  const base = geo.attributes.position.array.slice()
  group.userData.animate = (time) => {
    const attr = geo.attributes.position
    const amp = pose === 'line' || pose === 'coil' ? 0.02 : (r > 0.12 ? 0.07 : 0.045)
    for (let i = 0; i < attr.count; i += 1) {
      attr.setZ(i, base[i * 3 + 2] + Math.sin(base[i * 3] * 2.1 + time * 2.4) * amp)
    }
    attr.needsUpdate = true
    if (hood && spec.hoodOpen) hood.scale.x = 1.3 + Math.sin(time * 1.4) * 0.12
    // 吐信：每 3.2 秒吐一次，前半段伸出、后半段收起
    const ph = time % 3.2
    const f = ph < 0.9 ? Math.sin(ph / 0.9 * Math.PI) : 0
    tongue.scale.z = Math.max(0.01, f)
    tongue.visible = f > 0.02
    tongue.rotation.y = Math.sin(time * 2.4) * 0.1
  }
  group.userData.setThermal = (on) => {
    pits.forEach((pit) => { pit.material.emissiveIntensity = on ? 0.9 : 0 })
  }
  group.userData.setThermal(!!spec.thermal)
  return group
}
