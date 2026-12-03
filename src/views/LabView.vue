<template>
  <div class="lab" :style="{ '--lab-accent': activeLab.accent }">
    <canvas ref="canvasRef" class="lab-canvas"></canvas>
    <WorldMenu />

    <header class="lab-top">
      <div>
        <div class="lab-kicker">{{ activeLab.icon }} {{ activeLab.en }}</div>
        <div class="lab-title">{{ activeLab.name }}</div>
      </div>
      <p class="lab-hint">{{ activeLab.hint }}</p>
    </header>

    <nav class="lab-nav">
      <button
        v-for="lab in LABS"
        :key="lab.id"
        type="button"
        :class="{ active: lab.id === labId }"
        @click="switchLab(lab.id)"
      >
        <span class="en">{{ lab.icon }} {{ lab.en }}</span>
        <span class="zh">{{ lab.name }}</span>
      </button>
    </nav>

    <aside class="lab-panel">
      <h2>{{ activeExp.icon }} {{ activeExp.name }}</h2>
      <p>{{ activeExp.desc }}</p>
      <div class="formula">{{ activeExp.formula }}</div>

      <div class="chips">
        <button
          v-for="exp in activeLab.experiments"
          :key="exp.id"
          type="button"
          class="chip"
          :class="{ on: exp.id === expId }"
          @click="switchExp(exp.id)"
        >
          {{ exp.icon }} {{ exp.name }}
        </button>
      </div>

      <!-- 参数控件（根据控件元数据生成） -->
      <div class="controls">
        <label v-for="ctrl in activeControls" :key="ctrl.key" class="field">
          <span>{{ ctrl.label }} <b>{{ fmtVal(ctrl) }}</b></span>
          <input
            v-if="ctrl.type === 'range'"
            type="range"
            :min="ctrl.min"
            :max="ctrl.max"
            :step="ctrl.step"
            :value="params[ctrl.key]"
            @input="onRange(ctrl, $event)"
          />
          <select
            v-else-if="ctrl.type === 'select'"
            :value="params[ctrl.key]"
            @change="onSelect(ctrl, $event)"
          >
            <option v-for="o in ctrl.options" :key="o.v" :value="o.v">{{ o.label }}</option>
          </select>
        </label>
      </div>

      <!-- 结果读数 -->
      <dl v-if="readout.length">
        <template v-for="r in readout" :key="r.k">
          <dt>{{ r.k }}</dt>
          <dd>{{ r.v }}</dd>
        </template>
      </dl>

      <p v-if="activeExp.note" class="note">{{ activeExp.note }}</p>
    </aside>

    <div class="lab-dock">
      <span class="dock-hint">{{ activeExp.dockHint || '拖动参数观察变化' }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WorldMenu from '../components/WorldMenu.vue'
import { LABS, labById } from '../lab/catalog.js'
import { createEngine, destroyEngine, resizeEngine } from '../lab/engine.js'
import '../styles/lab.css'

const route = useRoute()
const router = useRouter()
const canvasRef = ref(null)

const labId = ref('math')
const expId = ref('function')

const activeLab = computed(() => labById(labId.value) || LABS[0])
const activeExp = computed(() => activeLab.value.experiments.find((e) => e.id === expId.value) || activeLab.value.experiments[0])

const params = ref({})
const readout = ref([])
const activeControls = computed(() => controlsFor(activeExp.value))

// —— 控件元数据（各实验的交互参数声明）——
function controlsFor(exp) {
  return CONTROL_DEFS[exp.id] || []
}

function fmtVal(ctrl) {
  const v = params.value[ctrl.key]
  if (v == null) return ''
  if (ctrl.unit) return `${v}${ctrl.unit}`
  return v
}

function onRange(ctrl, e) {
  const v = ctrl.step && ctrl.step < 1 ? parseFloat(e.target.value) : Number(e.target.value)
  params.value[ctrl.key] = v
  engine && engine.set(expId.value, params.value)
}

function onSelect(ctrl, e) {
  params.value[ctrl.key] = e.target.value
  engine && engine.set(expId.value, params.value)
}

function switchLab(id) {
  labId.value = id
  expId.value = labById(id).experiments[0].id
  params.value = { ...labById(id).experiments[0].defaults }
  syncUrl()
  // 切换实验室必须同步更新引擎的 labId，否则渲染器 key(labId/expId) 错配导致白屏
  engine && engine.reset(labId.value, expId.value, params.value)
}

function switchExp(id) {
  expId.value = id
  const exp = activeLab.value.experiments.find((e) => e.id === id)
  params.value = { ...exp.defaults }
  syncUrl()
  engine && engine.set(id, params.value)
}

function syncUrl() {
  router.replace({ query: { lab: labId.value, exp: expId.value } }).catch(() => {})
}

let engine = null
let rafId = 0
let disposed = false

onMounted(() => {
  const qLab = String(route.query.lab || '')
  const qExp = String(route.query.exp || '')
  if (labById(qLab)) labId.value = qLab
  const lab = labById(labId.value)
  if (lab.experiments.some((e) => e.id === qExp)) expId.value = qExp
  const exp = lab.experiments.find((e) => e.id === expId.value)
  params.value = { ...exp.defaults }

  engine = createEngine(canvasRef.value, labId.value, expId.value, params.value, (r) => { readout.value = r })
  // 布局完成后立刻渲染一次，避免静态实验首屏空白
  requestAnimationFrame(() => { engine && engine.resize(); engine && engine.render() })

  const loop = () => {
    if (disposed) return
    engine && engine.frame()
    rafId = requestAnimationFrame(loop)
  }
  rafId = requestAnimationFrame(loop)

  window.addEventListener('resize', onResize)
})

function onResize() {
  resizeEngine(engine, canvasRef.value)
}

onUnmounted(() => {
  disposed = true
  cancelAnimationFrame(rafId)
  window.removeEventListener('resize', onResize)
  destroyEngine(engine)
})

// 元素周期表选项（前 20 号）——必须在 CONTROL_DEFS 之前定义，
// 否则 CONTROL_DEFS.periodic 初始化时访问 ELEMENT_OPTIONS 会触发 const 暂时性死区报错。
const ELEMENTS = [
  ['H', '氢'], ['He', '氦'], ['Li', '锂'], ['Be', '铍'], ['B', '硼'],
  ['C', '碳'], ['N', '氮'], ['O', '氧'], ['F', '氟'], ['Ne', '氖'],
  ['Na', '钠'], ['Mg', '镁'], ['Al', '铝'], ['Si', '硅'], ['P', '磷'],
  ['S', '硫'], ['Cl', '氯'], ['Ar', '氩'], ['K', '钾'], ['Ca', '钙']
]
const ELEMENT_OPTIONS = ELEMENTS.map(([sym, name]) => ({ v: sym, label: `${sym} ${name}` }))

// —— 控件元数据表 ——
const CONTROL_DEFS = {
  // 数学
  function: [
    { key: 'type', type: 'select', label: '函数', options: [
      { v: 'linear', label: '一次 y=ax+b' }, { v: 'quad', label: '二次 y=ax²+bx+c' },
      { v: 'sin', label: '正弦 a·sin(bx+c)' }, { v: 'exp', label: '指数 a·e^(bx)' }
    ] },
    { key: 'a', type: 'range', label: 'a', min: -5, max: 5, step: 0.1 },
    { key: 'b', type: 'range', label: 'b', min: -3, max: 3, step: 0.1 },
    { key: 'c', type: 'range', label: 'c', min: -4, max: 4, step: 0.1 }
  ],
  derivative: [
    { key: 'func', type: 'select', label: '函数', options: [
      { v: 'x2', label: 'f(x)=x²' }, { v: 'x3', label: 'f(x)=x³' }, { v: 'sin', label: 'f(x)=sin(x)' }
    ] },
    { key: 'x0', type: 'range', label: 'x₀', min: -3, max: 3, step: 0.05 },
    { key: 'h', type: 'range', label: '割线步长 h', min: 0.05, max: 2, step: 0.05 }
  ],
  integral: [
    { key: 'func', type: 'select', label: '函数', options: [
      { v: 'x2', label: 'f(x)=x²' }, { v: 'sin', label: 'f(x)=sin(x)' }, { v: 'line', label: 'f(x)=x' }
    ] },
    { key: 'a', type: 'range', label: '下限 a', min: -3, max: 3, step: 0.1 },
    { key: 'b', type: 'range', label: '上限 b', min: -3, max: 6, step: 0.1 },
    { key: 'n', type: 'range', label: '矩形数 n', min: 2, max: 60, step: 1 }
  ],
  prob: [
    { key: 'kind', type: 'select', label: '实验', options: [
      { v: 'coin', label: '抛硬币' }, { v: 'dice', label: '掷骰子' }, { v: 'needle', label: '蒲丰投针' }
    ] },
    { key: 'n', type: 'range', label: '次数', min: 10, max: 2000, step: 10 }
  ],
  // 物理
  projectile: [
    { key: 'v0', type: 'range', label: '初速度 v₀', min: 5, max: 60, step: 1, unit: ' m/s' },
    { key: 'angle', type: 'range', label: '角度 θ', min: 5, max: 85, step: 1, unit: '°' },
    { key: 'g', type: 'range', label: '重力 g', min: 1.6, max: 25, step: 0.1, unit: ' m/s²' }
  ],
  orbit: [
    { key: 'speed', type: 'range', label: '初速度倍率', min: 0.4, max: 2.2, step: 0.01, unit: '×v圆' },
    { key: 'gm', type: 'range', label: '引力 GM', min: 0.5, max: 3, step: 0.1 }
  ],
  wave: [
    { key: 'mode', type: 'select', label: '模式', options: [
      { v: 'travel', label: '行波' }, { v: 'stand', label: '驻波' }
    ] },
    { key: 'A', type: 'range', label: '振幅 A', min: 5, max: 70, step: 1 },
    { key: 'k', type: 'range', label: '波数 k', min: 1, max: 8, step: 0.5 },
    { key: 'w', type: 'range', label: '角频率 ω', min: 1, max: 10, step: 0.5 }
  ],
  field: [
    { key: 'q1', type: 'range', label: '电荷1 大小', min: -2, max: 2, step: 0.1 },
    { key: 'q2', type: 'range', label: '电荷2 大小', min: -2, max: 2, step: 0.1 }
  ],
  // 化学
  molecule: [
    { key: 'mol', type: 'select', label: '分子', options: [
      { v: 'h2o', label: '水 H₂O' }, { v: 'ch4', label: '甲烷 CH₄' },
      { v: 'nh3', label: '氨 NH₃' }, { v: 'co2', label: '二氧化碳 CO₂' }
    ] },
    { key: 'spin', type: 'range', label: '旋转', min: 0, max: 1, step: 0.01 }
  ],
  atom: [
    { key: 'z', type: 'range', label: '原子序数 Z', min: 1, max: 10, step: 1 },
    { key: 'n', type: 'range', label: '能级 n', min: 1, max: 5, step: 1 }
  ],
  reaction: [
    { key: 'rx', type: 'select', label: '反应', options: [
      { v: 'combustion', label: '燃烧 2H₂+O₂→2H₂O' }, { v: 'neutral', label: '中和 NaOH+HCl→NaCl+H₂O' },
      { v: 'photo', label: '光合 6CO₂+6H₂O→C₆H₁₂O₆+6O₂' }
    ] }
  ],
  periodic: [
    { key: 'el', type: 'select', label: '元素', options: ELEMENT_OPTIONS }
  ],
  // 人体
  skeleton: [
    { key: 'joint', type: 'select', label: '关节', options: [
      { v: 'elbow', label: '肘（费力杠杆）' }, { v: 'ankle', label: '踝（省力杠杆）' }, { v: 'neck', label: '颈（平衡杠杆）' }
    ] },
    { key: 'L2', type: 'range', label: '阻力臂 L₂', min: 5, max: 40, step: 1, unit: ' cm' }
  ],
  muscle: [
    { key: 'overlap', type: 'range', label: '肌节重叠度', min: 0.2, max: 1, step: 0.01 }
  ],
  heart: [
    { key: 'hr', type: 'range', label: '心率', min: 40, max: 180, step: 1, unit: ' 次/分' },
    { key: 'sv', type: 'range', label: '每搏量', min: 40, max: 110, step: 1, unit: ' mL' }
  ],
  breath: [
    { key: 'vt', type: 'range', label: '潮气量', min: 200, max: 1000, step: 10, unit: ' mL' },
    { key: 'f', type: 'range', label: '呼吸频率', min: 6, max: 30, step: 1, unit: ' 次/分' }
  ],
  // 自然
  solar: [
    { key: 'speed', type: 'range', label: '运行速度', min: 0.2, max: 3, step: 0.1 }
  ],
  foodchain: [
    { key: 'producer', type: 'range', label: '生产者能量', min: 1000, max: 100000, step: 1000, unit: ' kJ' }
  ],
  ecosystem: [
    { key: 'prey', type: 'range', label: '猎物初值', min: 5, max: 100, step: 1 },
    { key: 'pred', type: 'range', label: '捕食者初值', min: 1, max: 40, step: 1 }
  ],
  evolution: [
    { key: 'selection', type: 'range', label: '选择压方向', min: -1, max: 1, step: 0.1 },
    { key: 'gen', type: 'range', label: '代际推进', min: 0, max: 30, step: 1 }
  ]
}
</script>

<style scoped>
.formula {
  margin: 0.55rem 0;
  padding: 0.55rem 0.65rem;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-family: 'Cambria Math', 'Times New Roman', serif;
  font-size: 15px;
  color: var(--lab-accent);
  letter-spacing: 0.02em;
}

.controls {
  margin-top: 0.4rem;
}

.controls select {
  width: 100%;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(0, 0, 0, 0.28);
  color: inherit;
  padding: 0.35rem 0.5rem;
  font: inherit;
}

.dock-hint {
  color: rgba(244, 251, 255, 0.55);
  font-size: 12px;
}
</style>
