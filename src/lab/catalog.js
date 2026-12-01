/**
 * 交互实验室 —— 五大实验室的目录定义。
 * 每个实验室（lab）下挂若干实验（experiment），实验由 LabView 里的渲染器驱动。
 * 这里只放"元数据 + 默认参数"，渲染逻辑在 LabView 的 canvas 引擎里。
 */

export const LABS = [
  {
    id: 'math',
    icon: '📐',
    en: 'MATH LAB',
    name: '数学交互实验室',
    accent: '#7dffe8',
    hint: '函数图像 · 动态几何 · 导数 · 积分 · 概率模拟',
    desc: '拖动参数，观察数学对象如何随之改变。',
    experiments: [
      {
        id: 'function',
        icon: '📈',
        name: '函数图像',
        desc: '变换参数 a、b、c，观察一次/二次/三角函数的形状变化。',
        formula: 'y = a·x² + b·x + c',
        defaults: { type: 'quad', a: 1, b: 0, c: 0, xmin: -6, xmax: 6 }
      },
      {
        id: 'derivative',
        icon: '📉',
        name: '导数 · 切线',
        desc: '移动 x 点，观察割线逼近切线、导数的几何意义。',
        formula: 'f\'(x) = lim_{h→0} [f(x+h)-f(x)] / h',
        defaults: { func: 'x3', x0: 1, h: 1.2 }
      },
      {
        id: 'integral',
        icon: '∫',
        name: '积分 · 面积',
        desc: '拖动区间两端，曲边梯形面积 = 定积分（黎曼和逼近）。',
        formula: 'A = ∫ₐᵇ f(x) dx',
        defaults: { func: 'sin', a: 0, b: 3.14, n: 24 }
      },
      {
        id: 'prob',
        icon: '🎲',
        name: '概率模拟',
        desc: '抛硬币 / 掷骰子 / 投针（蒲丰），频率如何逼近概率。',
        formula: 'P(A) ≈ 频次 / 总次数',
        defaults: { kind: 'coin', n: 100 }
      }
    ]
  },
  {
    id: 'physics',
    icon: '⚡',
    en: 'PHYSICS LAB',
    name: '物理模拟实验室',
    accent: '#7fb4ff',
    hint: '重力 · 抛体 · 电磁场 · 波动 · 光学 · 轨道',
    desc: '调整初始条件，观察物理系统随时间演化。',
    experiments: [
      {
        id: 'projectile',
        icon: '🎯',
        name: '抛体运动',
        desc: '调整初速度与角度，看抛物线轨迹与最远射程。',
        formula: 'x=v₀cosθ·t, y=v₀sinθ·t-½gt²',
        defaults: { v0: 40, angle: 45, g: 9.8 }
      },
      {
        id: 'orbit',
        icon: '🪐',
        name: '轨道运动',
        desc: '调整初速度，看卫星绕地球的圆/椭圆/逃逸轨道。',
        formula: 'v_圆 = √(GM/r)',
        defaults: { speed: 1.0, gm: 1.0 }
      },
      {
        id: 'wave',
        icon: '〰️',
        name: '波动',
        desc: '调整频率、振幅，观察行波与驻波叠加。',
        formula: 'y = A·sin(kx - ωt)',
        defaults: { A: 40, k: 2, w: 3, mode: 'travel' }
      },
      {
        id: 'field',
        icon: '🧲',
        name: '电磁场',
        desc: '拖动正负电荷，观察电场线与电势分布。',
        formula: 'E = kq / r²',
        defaults: { q1: 1, q2: -1 }
      }
    ]
  },
  {
    id: 'chem',
    icon: '⚗️',
    en: 'CHEM LAB',
    name: '化学分子实验室',
    accent: '#b8ff9a',
    hint: '3D 分子 · 原子模型 · 反应式 · 周期表',
    desc: '观察原子结构、分子构型与化学反应配平。',
    experiments: [
      {
        id: 'molecule',
        icon: '🧬',
        name: '分子结构',
        desc: '水、甲烷、氨、二氧化碳的球棍模型（可旋转）。',
        formula: 'H₂O / CH₄ / NH₃ / CO₂',
        defaults: { mol: 'h2o' }
      },
      {
        id: 'atom',
        icon: '⚛️',
        name: '原子模型',
        desc: '玻尔模型：电子在能级间跃迁，吸收/发射光子。',
        formula: 'E = -13.6 / n²  eV',
        defaults: { z: 1, n: 1 }
      },
      {
        id: 'reaction',
        icon: '🔥',
        name: '化学反应式',
        desc: '配平常见反应，观察反应物与生成物守恒。',
        formula: '2H₂ + O₂ → 2H₂O',
        defaults: { rx: 'combustion' }
      },
      {
        id: 'periodic',
        icon: '🧪',
        name: '元素周期表',
        desc: '按族/周期浏览元素性质（原子序数、电子排布）。',
        formula: '1s² 2s² 2p⁶ …',
        defaults: { el: 'H' }
      }
    ]
  },
  {
    id: 'body',
    icon: '🫀',
    en: 'BODY LAB',
    name: '人体科学实验室',
    accent: '#ff9fb2',
    hint: '肌肉 · 骨骼 · 心脏 · 呼吸 · 运动机制',
    desc: '探索人体系统如何协同工作。',
    experiments: [
      {
        id: 'skeleton',
        icon: '🦴',
        name: '骨骼与关节',
        desc: '关节杠杆：动力臂与阻力臂决定省力/费力。',
        formula: 'F₁·L₁ = F₂·L₂',
        defaults: { joint: 'elbow', L1: 4, L2: 30 }
      },
      {
        id: 'muscle',
        icon: '💪',
        name: '肌肉收缩',
        desc: '肌丝滑行：收缩时肌节缩短、产生张力。',
        formula: 'F ∝ 横桥数量',
        defaults: { overlap: 0.6 }
      },
      {
        id: 'heart',
        icon: '❤️',
        name: '心脏与循环',
        desc: '心动周期：收缩/舒张、瓣膜开合、泵血。',
        formula: '心输出量 = 心率 × 每搏量',
        defaults: { hr: 72, sv: 70 }
      },
      {
        id: 'breath',
        icon: '🫁',
        name: '呼吸系统',
        desc: '横膈下降→胸腔扩容→吸气；肺活量与通气。',
        formula: '潮气量 × 频率 = 分钟通气量',
        defaults: { vt: 500, f: 12 }
      }
    ]
  },
  {
    id: 'nature',
    icon: '🌍',
    en: 'NATURE LAB',
    name: '自然世界实验室',
    accent: '#7dd8ff',
    hint: '行星 · 食物链 · 生态 · 分布 · 演化',
    desc: '观察自然界的系统与演化规律。',
    experiments: [
      {
        id: 'solar',
        icon: '☀️',
        name: '行星运行',
        desc: '内行星轨道速度与开普勒第三定律。',
        formula: 'T² ∝ a³',
        defaults: { speed: 1 }
      },
      {
        id: 'foodchain',
        icon: '🌿',
        name: '食物链',
        desc: '能量沿营养级流动，每级仅保留约 10%。',
        formula: '能量金字塔 10% 法则',
        defaults: { producer: 10000 }
      },
      {
        id: 'ecosystem',
        icon: '🌳',
        name: '生态系统',
        desc: '捕食者-猎物动态（洛特卡-沃尔泰拉）。',
        formula: 'dx/dt = ax - bxy',
        defaults: { prey: 40, pred: 9 }
      },
      {
        id: 'evolution',
        icon: '🦠',
        name: '自然演化',
        desc: '性状分布受选择压影响，种群均值漂移。',
        formula: '选择 → 适合度差异',
        defaults: { selection: 0, gen: 0 }
      }
    ]
  }
]

/** 按 id 找实验室。 */
export function labById(id) {
  return LABS.find((l) => l.id === id)
}

/** 按 id 找实验（返回 { lab, exp }）。 */
export function expById(expId) {
  for (const lab of LABS) {
    const exp = lab.experiments.find((e) => e.id === expId)
    if (exp) return { lab, exp }
  }
  return null
}
