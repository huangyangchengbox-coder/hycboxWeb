import * as THREE from 'three'

/** 每种蛇的头部轮廓与脸部记号：一眼要能分出眼镜蛇/蝮蛇/环蛇/蟒。 */
const HEAD_STYLE = {
  'king-cobra': { type: 'cobra', mark: 'chevron', eye: '#c8a23a' },
  'naja-atra': { type: 'cobra', mark: 'spectacle', eye: '#d8b44a' },
  'banded-krait': { type: 'round', mark: 'lip', eye: '#20140e' },
  'golden-krait': { type: 'round', mark: 'lip', eye: '#3a1c0c' },
  acutus: { type: 'viper', mark: 'upturned', eye: '#d8a02a', pit: true },
  brevicaudus: { type: 'viper', mark: 'triangle', eye: '#c8942a', pit: true },
  bamboo: { type: 'viper', mark: 'brow', eye: '#e0b02a', pit: true },
  python: { type: 'python', mark: 'labial', eye: '#e2b834' },
  'king-rat': { type: 'colubrid', mark: 'none', eye: '#b8842c' },
  'beauty-rat': { type: 'colubrid', mark: 'brow', eye: '#c8902c' },
  'green-snake': { type: 'round', mark: 'none', eye: '#d8a83a' },
  'sea-krait': { type: 'sea', mark: 'lip', eye: '#1a1a1a' },
  'black-mamba': { type: 'mamba', mark: 'none', eye: '#8a4a1e' },
  'tree-boa': { type: 'python', mark: 'labial', eye: '#d8b03a' }
}

/** 没写 fang 的按物种补：蝮科管牙，眼镜蛇科/海蛇前沟牙，其余无毒牙。 */
const FANG_BY_ID = {
  'king-cobra': 'front', 'naja-atra': 'front',
  'banded-krait': 'front', 'golden-krait': 'front',
  acutus: 'tube', brevicaudus: 'tube', bamboo: 'tube',
  'sea-krait': 'front', 'black-mamba': 'front'
}

const HEAD_SCALE = {
  // 头的宽 / 高 / 长，以半径为 1
  cobra: [1.15, 0.9, 1.2],
  round: [1.05, 0.85, 1.05],
  viper: [1.5, 0.78, 1.25],
  python: [1.3, 0.8, 1.5],
  colubrid: [0.95, 0.75, 1.55],
  mamba: [0.85, 0.72, 1.7],
  sea: [1.0, 0.6, 1.35]
}

function mix(hex, other, k) {
  return '#' + new THREE.Color(hex).lerp(new THREE.Color(other), k).getHexString()
}

/**
 * 花纹画在 256×128 画布上：x 沿身体长度（TubeGeometry 的 u），
 * y 绕身体一圈（v）。所以竖条 = 环纹，横线 = 纵向条纹。
 */
function patternTexture(pattern, color, accent, id) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const ctx = c.getContext('2d')
  const light = mix(accent, color, 0.18)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 256, 128)

  if (pattern === 'bands') {
    // 环蛇：黑白/黄黑整圈，窄环；海蛇的环更宽
    const step = id === 'sea-krait' ? 40 : 26
    const wide = id === 'sea-krait' ? 20 : 12
    for (let x = 0; x < 256; x += step) {
      ctx.fillStyle = accent
      ctx.fillRect(x, 0, wide, 128)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.fillRect(x, 0, 2, 128)
    }
  } else if (pattern === 'diamonds') {
    // 尖吻蝮：链状方胜纹，深色外框 + 浅色心
    ctx.strokeStyle = accent
    ctx.lineWidth = 5
    for (let x = -8; x < 264; x += 38) {
      ctx.beginPath()
      ctx.moveTo(x, 64)
      ctx.lineTo(x + 18, 16)
      ctx.lineTo(x + 36, 64)
      ctx.lineTo(x + 18, 112)
      ctx.closePath()
      ctx.stroke()
    }
  } else if (pattern === 'blotch') {
    // 蝮/蟒：成对的圆斑，中间夹小点
    for (let i = 0; i < 9; i += 1) {
      const x = 8 + i * 29
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.ellipse(x, 40, 10, 16, 0.25, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(x + 14, 92, 8, 13, -0.25, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = light
      ctx.beginPath()
      ctx.ellipse(x, 40, 4, 7, 0.25, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (pattern === 'saddles') {
    // 锦蛇：背上一块块矩形鞍纹，两侧浅色
    for (let x = 6; x < 256; x += 34) {
      ctx.fillStyle = accent
      ctx.fillRect(x, 24, 18, 80)
      ctx.fillStyle = light
      ctx.fillRect(x + 3, 28, 12, 72)
    }
  } else if (pattern === 'reticulate') {
    // 蟒：菱形网格
    ctx.strokeStyle = accent
    ctx.lineWidth = 3
    for (let x = -128; x < 384; x += 34) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 128, 128); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x + 128, 0); ctx.lineTo(x, 128); ctx.stroke()
    }
  } else if (pattern === 'hood') {
    // 眼镜蛇：身上是浅色细横斑，正脸兜帽另有眼镜纹/倒 V
    ctx.fillStyle = accent
    for (let x = 10; x < 256; x += 42) {
      ctx.fillRect(x, 8, 6, 112)
    }
  } else if (pattern === 'stripe') {
    // 竹叶青 / 翠青蛇：体侧浅色纵线（画横线即可绕成一整条纵纹）
    ctx.fillStyle = accent
    ctx.fillRect(0, 30, 256, 5)
    ctx.fillRect(0, 92, 256, 5)
  } else if (pattern === 'speckle') {
    // 黑曼巴：细碎鳞斑
    ctx.fillStyle = accent
    for (let i = 0; i < 220; i += 1) {
      const x = (i * 71) % 256
      const y = (i * 43) % 128
      ctx.fillRect(x, y, 3, 3)
    }
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

function posePoints(pose, length) {
  const pts = []
  if (pose === 'coil') {
    for (let i = 0; i < 12; i += 1) {
      const t = i / 11
      const a = t * Math.PI * 4.2
      const r = 0.28 + t * 0.95
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0.14 + Math.sin(t * Math.PI) * 0.08, Math.sin(a) * r))
    }
    return pts
  }
  const count = 8
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1)
    let x = (t - 0.15) * length
    let y = 0.16
    let z = 0
    if (pose === 'sidewind') {
      z = Math.sin(t * Math.PI * 3) * 0.85
      y += Math.abs(Math.cos(t * Math.PI * 3)) * 0.08
    } else if (pose === 'climb') {
      x *= 0.28
      y = 0.2 + t * 1.35
      z = Math.sin(t * Math.PI * 3) * 0.28
    } else if (pose === 'line') {
      z = Math.sin(t * Math.PI * 2) * 0.08
    } else {
      z = Math.sin(t * Math.PI * 2.4) * 0.62
    }
    pts.push(new THREE.Vector3(x, y, z))
  }
  return pts
}

/** 在头部局部坐标（+Z 朝前，+Y 向上）里加一只完整眼睛。
 *  位置必须贴着椭球颅骨表面算，直接用固定 r 倍数会整只埋进头里。 */
function addEye(head, r, sign, hw, hh, hl, irisColor, viper) {
  const R = r * 1.28
  // 顶部斜俯视是园区里最常见的机位，眼睛要放在颅骨上前方才能看见
  const ex = sign * hw * R * 0.62
  const ey = hh * R * 0.58
  const ez = hl * R * 0.52
  const ring = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.38, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#17100c', roughness: 0.5 })
  )
  ring.position.set(ex, ey, ez)
  head.add(ring)

  const iris = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.27, 10, 8),
    new THREE.MeshStandardMaterial({
      color: irisColor, roughness: 0.2, emissive: irisColor, emissiveIntensity: 0.16
    })
  )
  iris.position.set(ex + sign * r * 0.08, ey + r * 0.06, ez + r * 0.12)
  head.add(iris)

  // 蝮蛇竖瞳，游蛇圆瞳
  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.13, 8, 6),
    new THREE.MeshStandardMaterial({ color: '#080605', roughness: 0.15 })
  )
  pupil.scale.set(viper ? 0.55 : 1, viper ? 1.9 : 1, 0.5)
  pupil.position.set(ex + sign * r * 0.11, ey + r * 0.07, ez + r * 0.2)
  head.add(pupil)

  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.06, 6, 5),
    new THREE.MeshBasicMaterial({ color: '#ffffff' })
  )
  glint.position.set(ex + sign * r * 0.11 - r * 0.05, ey + r * 0.15, ez + r * 0.26)
  head.add(glint)

  // 眉鳞：压在眼睛上方，侧看时眼窝不会糊成一颗球
  const brow = new THREE.Mesh(
    new THREE.BoxGeometry(r * 0.56, r * 0.12, r * 0.42),
    new THREE.MeshStandardMaterial({ color: mix('#6d5a34', irisColor, 0.25), roughness: 0.7 })
  )
  brow.position.set(ex, ey + r * 0.3, ez - r * 0.04)
  brow.rotation.z = -sign * 0.16
  head.add(brow)
}

export function buildAtlasSnake(spec) {
  const pose = spec.pose || 'slither'
  const length = spec.visualLength || 3
  const r = spec.radius || 0.09
  const curve = new THREE.CatmullRomCurve3(posePoints(pose, length))
  const geo = new THREE.TubeGeometry(curve, 56, r, 8, false)
  const style = HEAD_STYLE[spec.id] || { type: 'round', mark: 'none', eye: '#c8a23a' }
  const pattern = spec.pattern === 'solid'
    ? (spec.id === 'black-mamba' ? 'speckle' : 'stripe')
    : (spec.id === 'python' ? 'reticulate'
      : (spec.id === 'king-rat' || spec.id === 'beauty-rat' ? 'saddles' : spec.pattern))
  const map = patternTexture(pattern, spec.color, spec.accent, spec.id)
  const color = new THREE.Color(spec.color)
  const mat = new THREE.MeshStandardMaterial({
    // 花纹已经用 spec.color 画进贴图了；这里再乘一次体色会把白环压成灰、黑环压成纯黑
    color: 0xffffff,
    map,
    roughness: 0.62,
    metalness: 0.04,
    emissive: color.clone().multiplyScalar(0.08)
  })
  const headMat = new THREE.MeshStandardMaterial({ color: mix(spec.color, '#000000', 0.06), roughness: 0.58 })
  const lightMat = new THREE.MeshStandardMaterial({ color: mix(spec.accent, spec.color, 0.25), roughness: 0.66 })
  const darkMat = new THREE.MeshStandardMaterial({ color: '#17100c', roughness: 0.55 })

  const body = new THREE.Mesh(geo, mat)
  const group = new THREE.Group()
  group.add(body)

  /* ---- 头：按科换成不同轮廓，不再是一颗通用球 ---- */
  const headPoint = curve.getPointAt(1)
  const headTangent = curve.getTangentAt(1).normalize()
  const head = new THREE.Group()
  head.position.copy(headPoint).add(headTangent.clone().multiplyScalar(r * 0.75))
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), headTangent)
  group.add(head)

  const [hw, hh, hl] = HEAD_SCALE[style.type] || HEAD_SCALE.round
  const skull = new THREE.Mesh(new THREE.SphereGeometry(r * 1.28, 14, 10), headMat)
  skull.scale.set(hw, hh, hl)
  head.add(skull)

  // 吻部：蝮短而宽、游蛇细长、尖吻蝮上翘
  const snoutLen = style.type === 'viper' ? 0.62 : (style.type === 'mamba' || style.type === 'colubrid' ? 1.0 : 0.75)
  const snout = new THREE.Mesh(new THREE.SphereGeometry(r * 0.8, 12, 8), headMat)
  snout.scale.set(style.type === 'viper' ? 0.95 : 0.72, 0.7, snoutLen)
  snout.position.set(0, -r * 0.12, r * (hl * 0.72 + snoutLen * 0.35))
  if (style.mark === 'upturned') {
    snout.position.y += r * 0.22
    snout.rotation.x = -0.32
  }
  head.add(snout)

  // 下颌与唇线：浅色，正面看能分出嘴
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(r * hw * 1.05, r * 0.16, r * hl * 1.3), lightMat)
  jaw.position.set(0, -r * 0.44, r * (hl * 0.5 + snoutLen * 0.3))
  head.add(jaw)

  const viper = style.type === 'viper' || style.type === 'python'
  ;[1, -1].forEach((sign) => {
    addEye(head, r, sign, hw, hh, hl, style.eye, viper)
  })

  // 鼻孔
  ;[1, -1].forEach((sign) => {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.07, 6, 5), darkMat)
    nose.position.set(sign * r * 0.22, r * 0.02, r * (hl * 0.72 + snoutLen * 0.9))
    head.add(nose)
  })

  // 颊窝：平时是深色小坑，热成像模式才发亮
  const pits = []
  if (style.pit || spec.pit) {
    const pitMat = new THREE.MeshStandardMaterial({ color: '#3a1c10', roughness: 0.8, emissive: '#ff7a3a', emissiveIntensity: 0 })
    ;[1, -1].forEach((sign) => {
      const pit = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 8, 6), pitMat)
      pit.scale.set(1, 0.7, 0.45)
      pit.position.set(sign * r * 0.62, -r * 0.12, r * (hl * 0.72 + snoutLen * 0.25))
      head.add(pit)
      pits.push(pit)
    })
  }

  // 脸部记号：眼镜王蛇倒 V、舟山眼镜蛇眼镜斑、黑眉锦蛇/竹叶青眼后纹、环蛇白唇
  if (style.mark === 'chevron') {
    ;[1, -1].forEach((sign) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(r * 0.95, r * 0.12, r * 0.1), lightMat)
      bar.position.set(sign * r * 0.5, r * 0.86, r * 0.5)
      bar.rotation.z = -sign * 0.55
      head.add(bar)
    })
  } else if (style.mark === 'spectacle') {
    ;[1, -1].forEach((sign) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.26, r * 0.055, 6, 12), lightMat)
      ring.position.set(sign * r * 0.62, r * 0.36, r * 0.86)
      head.add(ring)
    })
  } else if (style.mark === 'brow') {
    ;[1, -1].forEach((sign) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(r * 0.12, r * 0.1, r * 0.85), darkMat)
      line.position.set(sign * r * 0.78, r * 0.38, -r * 0.15)
      line.rotation.y = sign * 0.24
      head.add(line)
    })
  } else if (style.mark === 'lip' || style.mark === 'labial') {
    ;[1, -1].forEach((sign) => {
      for (let i = 0; i < 4; i += 1) {
        const scale = new THREE.Mesh(new THREE.BoxGeometry(r * 0.13, r * 0.09, r * 0.16), lightMat)
        scale.position.set(sign * r * 0.58, -r * 0.34, r * (0.35 + i * 0.3))
        head.add(scale)
      }
    })
  }

  // 吐信：细红舌 + 分叉尖
  const tongue = new THREE.Group()
  const tongueMat = new THREE.MeshStandardMaterial({ color: '#d8423a', roughness: 0.5 })
  const stem = new THREE.Mesh(new THREE.BoxGeometry(r * 0.06, r * 0.04, r * 0.6), tongueMat)
  stem.position.z = r * 0.3
  tongue.add(stem)
  ;[1, -1].forEach((sign) => {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(r * 0.04, r * 0.03, r * 0.26), tongueMat)
    tip.position.set(sign * r * 0.07, 0, r * 0.68)
    tip.rotation.y = sign * 0.3
    tongue.add(tip)
  })
  tongue.position.set(0, -r * 0.34, r * (hl * 0.72 + snoutLen * 1.05))
  head.add(tongue)

  /* ---- 兜帽：眼镜蛇的招牌，补上眼镜纹 / 倒 V ---- */
  let hood = null
  if (spec.hood) {
    hood = new THREE.Group()
    hood.position.copy(head.position).add(headTangent.clone().multiplyScalar(-r * 1.2))
    hood.quaternion.copy(head.quaternion)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.8, 14, 10), headMat)
    cap.scale.set(spec.hoodOpen ? 1.5 : 0.5, 0.2, 1.15)
    hood.add(cap)
    if (style.mark === 'chevron') {
      const v = new THREE.Mesh(new THREE.BoxGeometry(r * 2.4, r * 0.12, r * 0.12), lightMat)
      v.position.set(0, r * 0.32, r * 0.9)
      v.rotation.z = 0
      hood.add(v)
      const v2 = new THREE.Mesh(new THREE.BoxGeometry(r * 2.4, r * 0.12, r * 0.12), lightMat)
      v2.position.set(0, r * 0.32, r * 1.05)
      hood.add(v2)
    } else if (style.mark === 'spectacle') {
      ;[1, -1].forEach((sign) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.5, r * 0.1, 6, 16), lightMat)
        ring.position.set(sign * r * 0.62, r * 0.34, r * 0.95)
        hood.add(ring)
        const dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 8, 6), darkMat)
        dot.position.set(sign * r * 0.62, r * 0.34, r * 1.02)
        hood.add(dot)
      })
    }
    group.add(hood)
  }

  /* ---- 尾：海蛇桨状尾，其他保留圆尾 ---- */
  if (spec.tail === 'paddle') {
    const tail = curve.getPointAt(0)
    const paddle = new THREE.Mesh(new THREE.SphereGeometry(r * 1.4, 10, 8), headMat)
    paddle.scale.set(0.35, 1.5, 0.7)
    paddle.position.copy(tail)
    group.add(paddle)
  }

  /* ---- 毒牙：按物种自动补，不再依赖 spec.fang ---- */
  const fang = spec.fang || FANG_BY_ID[spec.id]
  if (fang && fang !== 'none') {
    const fangMat = new THREE.MeshStandardMaterial({ color: '#f7f1e4', roughness: 0.4 })
    const len = fang === 'tube' ? r * 1.4 : r * 0.7
    const fangGeo = new THREE.ConeGeometry(r * 0.09, len, 5)
    ;[1, -1].forEach((sign) => {
      const tooth = new THREE.Mesh(fangGeo, fangMat)
      tooth.position.set(sign * r * 0.24, -r * 0.42, r * (hl * 0.72 + snoutLen * 0.75))
      tooth.rotation.x = Math.PI + 0.16
      head.add(tooth)
    })
  }

  const base = geo.attributes.position.array.slice()
  group.userData.animate = (time) => {
    const attr = geo.attributes.position
    const amp = pose === 'line' || pose === 'coil' ? 0.03 : 0.1
    for (let i = 0; i < attr.count; i += 1) {
      const x = base[i * 3]
      attr.setZ(i, base[i * 3 + 2] + Math.sin(x * 2.1 + time * 2.6) * amp)
    }
    attr.needsUpdate = true
    if (hood && spec.hoodOpen) {
      const open = 1.35 + Math.sin(time * 1.4) * 0.12
      hood.scale.x = open
    }
    // 头朝向由曲线切线决定，不能再写 rotation.y，否则整颗头会被转歪；
    // 只让吐信一伸一缩就够了。
    tongue.rotation.y = Math.sin(time * 2.4) * 0.16
    tongue.position.z = r * (hl * 0.72 + snoutLen * 1.05) + Math.abs(Math.sin(time * 2.4)) * r * 0.18
  }
  group.userData.setThermal = (on) => {
    pits.forEach((pit) => { pit.material.emissiveIntensity = on ? 0.9 : 0 })
  }
  group.userData.setThermal(!!spec.thermal)
  return group
}
