/**
 * 植物的方块积木造型，和 boxCreatures.js 的动物共用视觉语言。
 * 返回归一化后的 Group：固定高度、底部对齐 y=0，带轻微摆动。
 */
import * as THREE from 'three'

const geoCache = new Map()
const matCache = new Map()

function geo(w, h, d) {
  const key = `${w}|${h}|${d}`
  if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(w, h, d))
  return geoCache.get(key)
}

function m(color) {
  let value = color || '#6a8a4a'
  if (!matCache.has(value)) {
    const mat = new THREE.MeshStandardMaterial({ color: value, roughness: 0.82, flatShading: true })
    mat.userData.sharedCoat = true
    matCache.set(value, mat)
  }
  return matCache.get(value)
}

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo(w, h, d), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function soft(color, amount) {
  const c = new THREE.Color(color)
  return `#${c.lerp(new THREE.Color('#ffffff'), amount).getHexString()}`
}

const BUILDERS = {
  // 竹：细长有节的秆 + 披针形叶
  bamboo(g, color) {
    const leaf = soft(color, 0.18)
    for (const [x, z, h] of [[-0.55, 0.1, 2.5], [0.15, -0.35, 3.0], [0.62, 0.45, 2.1]]) {
      g.add(box(0.22, h, 0.22, m(color), x, h / 2, z))
      for (let i = 1; i < 4; i += 1) g.add(box(0.28, 0.07, 0.28, m(leaf), x, (h * i) / 4, z))
      const a = box(0.95, 0.1, 0.26, m(leaf), x + 0.45, h * 0.78, z)
      a.rotation.z = -0.2
      const b = box(0.26, 0.1, 0.95, m(leaf), x - 0.35, h * 0.6, z + 0.25)
      b.rotation.x = 0.2
      g.add(a, b)
    }
  },

  // 阔叶树：树干 + 分层树冠
  broadleaf(g, color) {
    const light = soft(color, 0.16)
    g.add(box(0.55, 2.0, 0.55, m('#6b4a30'), 0, 1.0, 0))
    g.add(box(2.5, 1.35, 2.2, m(color), 0, 2.5, 0))
    g.add(box(1.9, 1.0, 1.9, m(light), 0.35, 3.3, -0.15))
    g.add(box(1.3, 0.75, 1.3, m(color), -0.35, 3.85, 0.2))
  },

  // 针叶树：树干 + 逐层收窄的塔形枝叶
  conifer(g, color) {
    const dark = soft(color, -0.12)
    g.add(box(0.42, 1.5, 0.42, m('#5a4030'), 0, 0.75, 0))
    for (let i = 0; i < 4; i += 1) {
      const size = 2.4 - i * 0.48
      g.add(box(size, 0.72, size, m(i % 2 ? color : dark), 0, 1.55 + i * 0.72, 0))
    }
    g.add(box(0.4, 0.7, 0.4, m(color), 0, 4.5, 0))
  },

  // 棕榈：高秆 + 放射叶 + 椰果
  palm(g, color) {
    g.add(box(0.32, 2.7, 0.32, m('#7a5a3a'), 0, 1.35, 0))
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2
      const leaf = box(1.7, 0.12, 0.45, m(color), Math.cos(a) * 0.85, 2.78, Math.sin(a) * 0.85)
      leaf.rotation.y = -a
      leaf.rotation.z = -0.24
      g.add(leaf)
    }
    g.add(box(0.42, 0.42, 0.42, m('#8a6a3a'), 0.32, 2.45, 0.28))
    g.add(box(0.34, 0.34, 0.34, m('#8a6a3a'), -0.3, 2.5, -0.2))
  },

  // 伞形金合欢：细干 + 扁平宽冠
  acacia(g, color) {
    g.add(box(0.38, 2.2, 0.38, m('#6a4a30'), 0, 1.1, 0))
    g.add(box(3.2, 0.5, 2.4, m(color), 0, 2.45, 0))
    g.add(box(2.3, 0.42, 2.0, m(soft(color, 0.14)), 0.4, 2.85, -0.2))
  },

  // 灌木：矮丛 + 花点
  shrub(g, color) {
    g.add(box(1.8, 1.0, 1.6, m(color), 0, 0.55, 0))
    g.add(box(1.2, 0.85, 1.2, m(soft(color, 0.15)), -0.45, 1.2, 0.2))
    g.add(box(0.95, 0.7, 1.0, m(color), 0.55, 1.1, -0.25))
    for (const [x, y, z] of [[-0.6, 1.6, 0.3], [0.5, 1.5, -0.3], [0.1, 1.75, 0.5]]) {
      g.add(box(0.26, 0.26, 0.26, m('#f0d06a'), x, y, z))
    }
  },

  // 芦苇 / 纸莎草：成束细秆 + 顶端伞状花
  reed(g, color) {
    for (const [x, z, h] of [[-0.55, 0, 2.6], [0.1, -0.3, 3.1], [0.6, 0.25, 2.3]]) {
      g.add(box(0.15, h, 0.15, m(color), x, h / 2, z))
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2
        g.add(box(0.75, 0.08, 0.12, m(soft(color, 0.2)), x + Math.cos(a) * 0.32, h + 0.05, z + Math.sin(a) * 0.32))
      }
    }
  },

  // 多肉 / 仙人掌：粗干 + 上举手臂
  succulent(g, color) {
    g.add(box(1.5, 3.0, 1.5, m(color), 0, 1.5, 0))
    g.add(box(0.55, 1.1, 0.55, m(color), 0.95, 1.9, 0))
    g.add(box(0.85, 0.5, 0.55, m(color), 1.28, 2.45, 0))
    g.add(box(0.5, 0.8, 0.5, m(color), -0.95, 1.45, 0.1))
    g.add(box(0.75, 0.45, 0.5, m(color), -1.22, 1.85, 0.1))
    for (let i = 0; i < 6; i += 1) {
      g.add(box(0.08, 0.45, 0.08, m('#e8d8a0'), -0.6 + (i % 3) * 0.6, 2.2 + Math.floor(i / 3) * 0.5, 0.78))
    }
  },

  // 草丛：成簇斜插的叶片
  grass(g, color) {
    for (let i = 0; i < 11; i += 1) {
      const x = -0.9 + (i % 4) * 0.6
      const z = -0.6 + Math.floor(i / 4) * 0.6
      const h = 1.1 + (i % 3) * 0.35
      const blade = box(0.16, h, 0.42, m(i % 2 ? color : soft(color, 0.12)), x, h / 2, z)
      blade.rotation.z = (i % 2 ? 1 : -1) * 0.22
      g.add(blade)
    }
  },

  // 王莲：浮叶盘 + 花
  lotus(g, color) {
    g.add(box(3.0, 0.16, 3.0, m(color), 0, 0.28, 0))
    g.add(box(2.4, 0.08, 2.4, m(soft(color, 0.18)), 0, 0.4, 0))
    g.add(box(0.7, 0.65, 0.7, m('#f4d7e0'), 0.4, 0.75, -0.25))
    g.add(box(0.42, 0.28, 0.42, m('#f0a8b8'), 0.4, 1.12, -0.25))
  },

  // 红树：支柱根 + 树冠
  mangrove(g, color) {
    g.add(box(0.65, 1.8, 0.65, m('#6a4a32'), 0, 1.1, 0))
    for (const [x, z] of [[-0.85, 0.3], [0.85, 0.3], [-0.5, -0.75], [0.6, -0.7]]) {
      const root = box(0.18, 1.2, 0.18, m('#7a5538'), x * 0.7, 0.6, z * 0.7)
      root.rotation.z = x > 0 ? -0.42 : 0.42
      root.rotation.x = z > 0 ? 0.24 : -0.24
      g.add(root)
    }
    g.add(box(2.7, 0.95, 2.3, m(color), 0, 2.25, 0))
    g.add(box(1.8, 0.65, 1.7, m(soft(color, 0.15)), 0.3, 2.85, -0.15))
  },

  // 地衣 / 苔藓 / 冰藻：贴地斑块
  crust(g, color) {
    const patches = [[-0.8, -0.4, 1.5], [0.55, -0.15, 1.2], [-0.2, 0.7, 1.7], [1.0, 0.65, 0.9]]
    for (const [x, z, size] of patches) {
      g.add(box(size, 0.28, size * 0.8, m(color), x, 0.16, z))
      g.add(box(size * 0.55, 0.2, size * 0.5, m(soft(color, 0.14)), x + 0.2, 0.38, z - 0.1))
    }
  },

  // 巨藻 / 马尾藻：分节上升的长带
  kelp(g, color) {
    for (const [x, z, h] of [[-0.6, 0, 2.8], [0.5, -0.35, 3.2], [0.85, 0.5, 2.3]]) {
      for (let i = 0; i < 5; i += 1) {
        const y = 0.3 + i * (h / 5)
        const seg = box(0.32, h / 5 + 0.08, 0.24, m(i % 2 ? color : soft(color, 0.14)), x + Math.sin(i * 1.1) * 0.2, y, z)
        seg.rotation.z = Math.sin(i * 1.1) * 0.18
        g.add(seg)
        if (i > 1) g.add(box(0.7, 0.1, 0.22, m(soft(color, 0.2)), x + 0.45, y + 0.2, z))
      }
    }
  },

  // 珊瑚：分叉的枝状群体
  coral(g, color) {
    const light = soft(color, 0.18)
    for (const [x, z, h] of [[-0.7, 0.2, 2.0], [0.15, -0.4, 2.8], [0.75, 0.45, 1.8]]) {
      g.add(box(0.35, h, 0.35, m(color), x, h / 2, z))
      const branch = box(0.9, 0.28, 0.3, m(light), x + 0.35, h * 0.72, z)
      branch.rotation.z = 0.35
      g.add(branch)
      g.add(box(0.28, 0.7, 0.28, m(color), x + 0.7, h * 0.72 + 0.3, z))
    }
    g.add(box(1.9, 0.24, 1.6, m(color), 0, 0.14, 0))
  },

  // 海草：柔软的带状叶
  seagrass(g, color) {
    for (let i = 0; i < 9; i += 1) {
      const x = -0.75 + (i % 3) * 0.72
      const z = -0.5 + Math.floor(i / 3) * 0.55
      const h = 1.4 + (i % 4) * 0.3
      const blade = box(0.36, h, 0.1, m(i % 2 ? color : soft(color, 0.16)), x, h / 2, z)
      blade.rotation.z = Math.sin(i * 1.7) * 0.3
      g.add(blade)
    }
    g.add(box(2.0, 0.12, 1.6, m('#7a8a62'), 0, 0.08, 0))
  }
}

/** 生成一株归一化植物。form 决定骨架，color 决定主色。 */
export function plantModel(form, color, opts = {}) {
  const build = BUILDERS[form] || BUILDERS.shrub
  const inner = new THREE.Group()
  build(inner, color, opts)

  inner.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(inner)
  const height = Math.max(0.001, bounds.max.y - bounds.min.y)
  const scale = (opts.height || 2.0) / height

  const outer = new THREE.Group()
  const fit = new THREE.Group()
  fit.scale.setScalar(scale)
  fit.position.y = -bounds.min.y * scale
  fit.add(inner)
  outer.add(fit)

  outer.userData.animate = (t, seed = 0) => {
    inner.rotation.z = Math.sin(t * 0.9 + seed * 0.17) * 0.035
    inner.rotation.x = Math.cos(t * 0.7 + seed * 0.11) * 0.02
  }
  outer.userData.trigger = () => {}
  outer.userData.plantForm = form
  outer.traverse((obj) => { obj.userData.fromCreatureCache = true })
  return outer
}

export function disposePlantCaches() {
  for (const mat of matCache.values()) mat.dispose()
  for (const geometry of geoCache.values()) geometry.dispose()
  matCache.clear()
  geoCache.clear()
}
