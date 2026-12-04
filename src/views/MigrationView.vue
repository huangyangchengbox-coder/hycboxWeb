<!--
  动物迁徙模块。
  两种看法共用一套菜单：
    1) 现场 —— 3D 塞伦盖蒂草原，兽群向马拉河移动，可调时刻与机位
    2) 路线图 —— 2D 全球迁徙地图，10 条路线按月份推进
  左侧是物种/机位清单，底部是时间控制，右侧是档案。
-->
<template>
  <div class="mig">
    <canvas ref="sceneCanvas" v-show="mode === 'scene'" class="mig-canvas"></canvas>
    <canvas ref="atlasCanvas" v-show="mode === 'atlas'" class="mig-canvas"></canvas>

    <WorldMenu>
      <button type="button" class="wm-link ghost" @click="jumpWildlife">← 动物世界</button>
      <button type="button" class="wm-link ghost" @click="toggleRail">{{ railOpen ? '收起清单' : '物种清单' }}</button>
    </WorldMenu>

    <!-- 顶部 -->
    <header ref="topRef" class="mig-top">
      <div class="mig-title">
        <div class="kicker">{{ mode === 'scene' ? GRASSLAND.en : 'ANIMAL MIGRATION ATLAS' }}</div>
        <h1>{{ mode === 'scene' ? '迁徙现场' : '迁徙路线图' }}</h1>
        <p>
          {{ mode === 'scene'
            ? '旱季的塞伦盖蒂，兽群向北。渡口只有几处，下去就是鳄鱼与急流。'
            : '十条路线，一年十二个月。点物种看它的行程，拖时间轴看它走到哪里。' }}
        </p>
      </div>

      <div class="mode-switch" role="tablist" aria-label="展示方式">
        <button
          v-for="item in MODES"
          :key="item.id"
          type="button"
          role="tab"
          class="ms-btn"
          :class="{ on: mode === item.id }"
          :aria-selected="mode === item.id"
          @click="setMode(item.id)"
        >
          <span class="ms-ico">{{ item.icon }}</span>
          <span class="ms-main">
            <b>{{ item.name }}</b>
            <i>{{ item.en }}</i>
          </span>
        </button>
      </div>

      <div class="mig-season">
        <span class="sea-ico">{{ season.icon }}</span>
        <div>
          <b>{{ monthLabel }}</b>
          <i>北半球 · {{ season.name }}</i>
        </div>
      </div>
    </header>

    <!-- 左侧：物种 / 机位 -->
    <aside ref="railRef" class="mig-rail" :class="{ open: railOpen }">
      <template v-if="mode === 'atlas'">
        <div class="rail-head">
          <span>物种</span>
          <em>{{ visibleSpecies.length }} / {{ SPECIES.length }}</em>
        </div>
        <div class="rail-chips">
          <button
            v-for="g in GROUPS"
            :key="g.id"
            type="button"
            class="rchip"
            :class="{ on: group === g.id }"
            @click="setGroup(g.id)"
          >{{ g.name }}</button>
        </div>
        <div class="rail-list">
          <button
            type="button"
            class="sp-card"
            :class="{ on: focus === 'all' }"
            :style="{ '--c': '#f0c37a' }"
            @click="pickSpecies('all')"
          >
            <span class="sp-ico">🌍</span>
            <span class="sp-main">
              <b>全球总览</b>
              <i>{{ SPECIES.length }} 条路线同时播放</i>
            </span>
          </button>
          <button
            v-for="sp in visibleSpecies"
            :key="sp.id"
            type="button"
            class="sp-card"
            :class="{ on: focus === sp.id }"
            :style="{ '--c': sp.color }"
            @click="pickSpecies(sp.id)"
          >
            <span class="sp-ico">{{ sp.emoji }}</span>
            <span class="sp-main">
              <b>{{ sp.zh }}<em>{{ sp.en }}</em></b>
              <i>{{ statusOf(sp) }}</i>
              <span class="sp-bar"><span :style="{ width: `${progressOf(sp)}%` }"></span></span>
            </span>
          </button>
        </div>
        <p class="rail-foot">
          路线为依据公开研究绘制的示意图，真实迁徙受天气、食物与个体差异影响。
        </p>
      </template>

      <template v-else>
        <div class="rail-head">
          <span>机位</span>
          <em>现场</em>
        </div>
        <div class="rail-list cam-list">
          <button
            v-for="cam in CAMERAS"
            :key="cam.id"
            type="button"
            class="sp-card"
            :class="{ on: cameraMode === cam.id }"
            :style="{ '--c': '#8fc7ff' }"
            @click="setCamera(cam.id)"
          >
            <span class="sp-ico">{{ cam.icon }}</span>
            <span class="sp-main">
              <b>{{ cam.name }}</b>
              <i>{{ cam.desc }}</i>
            </span>
          </button>
        </div>
        <div class="rail-note">
          <b>这一场是什么</b>
          <p>{{ GRASSLAND.summary }}</p>
        </div>
        <div class="rail-mix">
          <b>兽群构成</b>
          <div class="mix-bar"><i></i><em></em></div>
          <div class="mix-key"><span>🐃 角马 72%</span><span>🦓 斑马 28%</span></div>
        </div>
        <p class="rail-foot">
          地形、河道与兽群密度都是程序生成的示意，不是马拉河的航拍还原。
        </p>
      </template>
    </aside>

    <!-- 右侧：档案 -->
    <section ref="infoRef" class="mig-info" :class="{ show: infoVisible }">
      <button v-if="mode === 'atlas' && focus !== 'all'" type="button" class="info-x" aria-label="关闭档案" @click="pickSpecies('all')">✕</button>

      <template v-if="mode === 'scene'">
        <div class="info-hero" :style="{ '--c': GRASSLAND.color }">
          <span class="hero-ico">{{ GRASSLAND.emoji }}</span>
          <div>
            <h2>马拉河渡口</h2>
            <small>{{ GRASSLAND.zh }}</small>
          </div>
        </div>
        <div class="hud">
          <div><span>状态</span><b>{{ state3d.status }}</b></div>
          <div><span>兽群</span><b>{{ state3d.herd }} 只</b></div>
          <div><span>候鸟</span><b>{{ state3d.birds }} 只</b></div>
          <div><span>时刻</span><b>{{ clockText }}</b></div>
          <div><span>FPS</span><b>{{ state3d.fps }}</b></div>
        </div>
        <div class="stat-grid">
          <div v-for="s in GRASSLAND.stats" :key="s.k">
            <b>{{ s.v }}</b>
            <span>{{ s.k }}</span>
          </div>
        </div>
        <p v-for="(n, i) in GRASSLAND.notes" :key="i" class="note">{{ n }}</p>
      </template>

      <template v-else-if="active">
        <div class="info-hero" :style="{ '--c': active.color }">
          <span class="hero-ico">{{ active.emoji }}</span>
          <div>
            <h2>{{ active.zh }}</h2>
            <small>{{ active.en }}</small>
          </div>
        </div>
        <div class="chip" :style="{ '--c': active.color }">{{ phaseLabel(active) }}</div>
        <div class="bar"><i :style="{ width: `${progressOf(active)}%`, background: active.color }"></i></div>
        <div class="stat-grid">
          <div><b>{{ fmtKm(active.total) }} km</b><span>路线全程（示意）</span></div>
          <div><b>{{ active.sched.out }} 个月</b><span>单程耗时</span></div>
          <div><b>{{ active.head }}</b><span>常见规模</span></div>
          <div><b>{{ fmtKm(active.total * progressOf(active) / 100) }} km</b><span>本年度已迁徙</span></div>
        </div>
        <p>{{ active.desc }}</p>
        <p class="fact">💡 {{ active.fact }}</p>
        <dl class="stops">
          <dt>起点</dt><dd>{{ active.start }}</dd>
          <dt>终点</dt><dd>{{ active.far }}</dd>
          <dt>时段</dt><dd>{{ active.season }}</dd>
          <template v-if="active.via && active.via.length">
            <dt>途经</dt><dd>{{ active.via.map((v) => v.n).join(' · ') }}</dd>
          </template>
        </dl>
        <button
          v-if="active.id === 'wildebeest' || active.id === 'zebra'"
          type="button"
          class="solid scene-link"
          @click="setMode('scene')"
        >🐃 去看渡河现场 →</button>
        <button type="button" class="solid" @click="jumpWildlife">在动物世界里看 {{ active.zh }} →</button>
      </template>
    </section>

    <!-- 底部控制 -->
    <footer ref="bottomRef" class="mig-bottom">
      <template v-if="mode === 'atlas'">
        <div class="bar-row">
          <button type="button" class="play" :title="playing ? '暂停' : '播放'" @click="togglePlay">
            {{ playing ? '⏸' : '▶' }}
          </button>
          <div class="tl-wrap">
            <div class="bands">
              <div
                v-for="row in bandRows"
                :key="row.id"
                class="brow"
                :class="{ dim: focus !== 'all' && row.id !== focus }"
              >
                <s v-for="(seg, i) in row.segs" :key="i" :style="segStyle(row.color, seg)"></s>
              </div>
            </div>
            <input
              class="tl"
              type="range"
              min="0"
              max="1200"
              step="1"
              :value="Math.round(clock * 100)"
              aria-label="月份"
              @input="onScrub"
              @change="onScrubEnd"
            />
          </div>
          <select v-model.number="speed" class="spd" aria-label="播放速度">
            <option :value="0.5">0.5×</option>
            <option :value="1">1×</option>
            <option :value="2">2×</option>
            <option :value="4">4×</option>
          </select>
        </div>
        <div class="mon-row">
          <span v-for="m in MONTHS" :key="m">{{ m }}</span>
        </div>
        <div class="bar-row sub">
          <label><input v-model="opts.route" type="checkbox" @change="syncOptions" /> 路线</label>
          <label><input v-model="opts.label" type="checkbox" @change="syncOptions" /> 标注</label>
          <label><input v-model="opts.only" type="checkbox" @change="syncOptions" /> 仅显示选中物种</label>
          <span class="hint">实心色带 = 移动中，淡色 = 停留</span>
        </div>
      </template>

      <template v-else>
        <div class="bar-row">
          <span class="lbl">🕒 时刻</span>
          <input
            class="wide"
            type="range"
            min="0"
            max="24"
            step="0.05"
            :value="hour"
            aria-label="一天中的时刻"
            @input="onHour"
          />
          <b class="mono">{{ clockText }}</b>
          <label class="chk"><input v-model="autoDay" type="checkbox" @change="applyAuto" /> 自动昼夜</label>
        </div>
        <div class="bar-row sub">
          <span class="lbl">🐾 迁徙速度</span>
          <input type="range" min="0" max="3" step="0.05" :value="herdSpeed" aria-label="迁徙速度" @input="onSpeed" />
          <span class="mono">{{ herdSpeed.toFixed(2) }}×</span>
          <span class="lbl">🦬 兽群规模</span>
          <input type="range" min="40" max="260" step="10" :value="herdSize" aria-label="兽群规模" @change="onHerd" />
          <span class="mono">{{ herdSize }}</span>
          <span class="hint">左键旋转 · 滚轮缩放 · 右键平移</span>
        </div>
      </template>
    </footer>

    <div class="mig-tip" :class="{ on: !!tip.on }" :style="{ left: `${tip.x}px`, top: `${tip.y}px` }">
      {{ tip.text }}
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WorldMenu from '../components/WorldMenu.vue'
import { GrasslandScene } from '../migration/GrasslandScene.js'
import { MigrationAtlas, phaseOf } from '../migration/MigrationAtlas.js'
import { GRASSLAND, GRASSLAND_DEFAULTS, GROUPS, MONTHS, SPECIES } from '../migration/data.js'

const route = useRoute()
const router = useRouter()

const MODES = [
  { id: 'scene', name: '现场', en: 'IN THE FIELD', icon: '🐃' },
  { id: 'atlas', name: '路线图', en: 'ROUTE ATLAS', icon: '🧭' }
]

const CAMERAS = [
  { id: 'orbit', name: '自由环绕', desc: '拖动旋转，跟着兽群走', icon: '🎥' },
  { id: 'side', name: '侧面跟拍', desc: '贴着队伍前进方向看', icon: '🎞' },
  { id: 'aerial', name: '空中盘旋', desc: '高空绕圈，看整个渡口', icon: '🛩' },
  { id: 'bird', name: '鸟群视角', desc: '跟着候鸟俯看地面', icon: '🕊' }
]

const sceneCanvas = ref(null)
const atlasCanvas = ref(null)
const topRef = ref(null)
const railRef = ref(null)
const infoRef = ref(null)
const bottomRef = ref(null)

const mode = ref('scene')
const focus = ref('all')
const group = ref('all')
const railOpen = ref(false)
const clock = ref(2.8)
const playing = ref(true)
const speed = ref(1)
const opts = reactive({ route: true, label: true, only: false })
const phases = ref({})
const tip = reactive({ on: false, x: 0, y: 0, text: '' })

/* 3D 现场的状态 */
const hour = ref(GRASSLAND_DEFAULTS.hour)
const autoDay = ref(GRASSLAND_DEFAULTS.auto)
const herdSpeed = ref(GRASSLAND_DEFAULTS.speed)
const herdSize = ref(GRASSLAND_DEFAULTS.herd)
const cameraMode = ref(GRASSLAND_DEFAULTS.camera)
const state3d = reactive({ fps: 0, status: '穿越草原', herd: 0, birds: 0 })

let scene = null
let atlas = null
let resumeAfterScrub = false

/* ---------- 派生 ---------- */
const visibleSpecies = computed(() =>
  group.value === 'all' ? SPECIES : SPECIES.filter((sp) => sp.group === group.value)
)
const active = computed(() => SPECIES.find((sp) => sp.id === focus.value) || null)
const infoVisible = computed(() => mode.value === 'scene' || !!active.value)

const monthIndex = computed(() => Math.floor(clock.value) % 12)
const monthLabel = computed(() => {
  const d = Math.min(30, Math.floor((clock.value % 1) * 30) + 1)
  return `${monthIndex.value + 1}月${d}日`
})
const season = computed(() => {
  const m = monthIndex.value + 1
  if (m >= 3 && m <= 5) return { icon: '🌸', name: '春' }
  if (m >= 6 && m <= 8) return { icon: '☀️', name: '夏' }
  if (m >= 9 && m <= 11) return { icon: '🍂', name: '秋' }
  return { icon: '❄️', name: '冬' }
})
const clockText = computed(() => {
  const h = Math.floor(hour.value) % 24
  const m = Math.floor((hour.value % 1) * 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
})

/** 时间轴色带：每个物种三段时间，跨年时拆成两截。 */
const bandRows = computed(() =>
  SPECIES.map((sp) => {
    const segs = []
    const push = (start, dur, alpha) => {
      const s = ((start % 12) + 12) % 12
      if (s + dur > 12) {
        segs.push({ left: (s / 12) * 100, width: ((12 - s) / 12) * 100, alpha })
        segs.push({ left: 0, width: ((s + dur - 12) / 12) * 100, alpha })
      } else {
        segs.push({ left: (s / 12) * 100, width: (dur / 12) * 100, alpha })
      }
    }
    push(sp.t0, sp.sched.out, 0.95)
    push(sp.t0 + sp.sched.out, sp.sched.far, 0.3)
    push(sp.t0 + sp.sched.out + sp.sched.far, sp.sched.back, 0.95)
    return { id: sp.id, color: sp.color, segs }
  })
)

function segStyle(color, seg) {
  return {
    left: `${seg.left}%`,
    width: `${seg.width}%`,
    background: color,
    opacity: seg.alpha
  }
}

function progressOf(sp) {
  const ph = phases.value[sp.id] || phaseOf(sp, clock.value)
  return Math.round(ph.f * 100)
}

function phaseLabel(sp) {
  const ph = phases.value[sp.id] || phaseOf(sp, clock.value)
  return `${sp.labels[ph.st]} · ${Math.round(ph.f * 100)}%`
}

function statusOf(sp) {
  return phaseLabel(sp)
}

function fmtKm(km) {
  return Math.round(km).toLocaleString('zh-CN')
}

/* ---------- 初始化 ---------- */
function readQuery() {
  const q = route.query
  const wanted = String(q.mode || '')
  if (wanted === 'scene' || wanted === 'atlas') mode.value = wanted
  const sp = String(q.species || '')
  if (sp && SPECIES.some((x) => x.id === sp)) {
    focus.value = sp
    if (!wanted) mode.value = sp === 'wildebeest' || sp === 'zebra' ? 'scene' : 'atlas'
  }
}

function ensureAtlas() {
  if (atlas || !atlasCanvas.value) return
  atlas = new MigrationAtlas(atlasCanvas.value, {
    species: SPECIES,
    getInsets: measureInsets,
    onTick: (payload) => {
      phases.value = payload.phases
      clock.value = payload.clock
    },
    onSelect: (id) => pickSpecies(id),
    onHover: (sp, pos) => {
      if (!sp) {
        tip.on = false
        return
      }
      const ph = phases.value[sp.id] || phaseOf(sp, clock.value)
      tip.text = `${sp.emoji} ${sp.zh} · ${sp.labels[ph.st]}`
      tip.x = pos.x + 14
      tip.y = pos.y + 14
      tip.on = true
    }
  })
  atlas.setFocus(focus.value)
  atlas.setClock(clock.value)
  atlas.setPlaying(playing.value)
  atlas.setSpeed(speed.value)
  atlas.setOptions(opts)
}

function ensureScene() {
  if (scene || !sceneCanvas.value) return
  scene = new GrasslandScene(sceneCanvas.value, {
    hour: hour.value,
    auto: autoDay.value,
    speed: herdSpeed.value,
    herd: herdSize.value,
    camera: cameraMode.value,
    onState: (s) => {
      state3d.fps = s.fps
      state3d.status = s.status
      state3d.herd = s.herd
      state3d.birds = s.birds
      // 自动昼夜时把外部的小时跟着更新，滑块不会和画面脱节
      if (autoDay.value) hour.value = s.clock
    }
  })
}

/** 2D 地图要避开左右面板与底栏，否则路线会被压在面板下面。 */
function measureInsets() {
  const W = window.innerWidth
  const H = window.innerHeight
  const narrow = W <= 900
  const rail = railRef.value?.getBoundingClientRect()
  const infoEl = infoRef.value
  const info = infoEl?.getBoundingClientRect()
  const top = topRef.value?.getBoundingClientRect()
  const bottom = bottomRef.value?.getBoundingClientRect()
  const railShown = rail && (narrow ? railOpen.value : true) && rail.width > 0
  // 档案面板只是透明隐藏，DOM 仍在；不判断 show 的话总览时右侧会白白空出 340px
  const infoShown = infoEl && infoEl.classList.contains('show') && info && info.width > 0
  return {
    left: railShown ? Math.max(0, rail.right) : 0,
    right: infoShown ? Math.max(0, W - info.left) : 0,
    top: top ? top.bottom : 60,
    bottom: bottom ? Math.max(0, H - bottom.top) : 0
  }
}

function applyHour() {
  scene?.setHour(hour.value)
}

function applyAuto() {
  scene?.setAuto(autoDay.value)
}

function onHour(e) {
  hour.value = parseFloat(e.target.value)
  applyHour()
}

function onSpeed(e) {
  herdSpeed.value = parseFloat(e.target.value)
  scene?.setSpeed(herdSpeed.value)
}

function onHerd(e) {
  herdSize.value = parseInt(e.target.value, 10)
  scene?.setHerd(herdSize.value)
}

function setCamera(id) {
  cameraMode.value = id
  scene?.setCameraMode(id)
}

function togglePlay() {
  playing.value = !playing.value
  atlas?.setPlaying(playing.value)
}

function onScrub(e) {
  const v = parseFloat(e.target.value) / 100
  clock.value = v
  if (!atlas) return
  // 拖动时先暂停，松手再恢复，否则时间轴会和自动播放互相拉扯
  if (!resumeAfterScrub && playing.value) {
    resumeAfterScrub = true
    atlas.setPlaying(false)
  }
  atlas.setClock(v)
}

function onScrubEnd() {
  if (!resumeAfterScrub) return
  resumeAfterScrub = false
  if (playing.value) atlas?.setPlaying(true)
}

function syncOptions() {
  atlas?.setOptions(opts)
}

function pickSpecies(id) {
  focus.value = id
  if (mode.value === 'atlas') atlas?.setFocus(id)
  railOpen.value = false
  tip.on = false
  syncQuery()
}

function setGroup(id) {
  group.value = id
  // 当前物种被筛掉时回到总览，免得档案还在、清单里却找不到它
  const stillVisible = SPECIES.some((sp) => sp.id === focus.value && (id === 'all' || sp.group === id))
  if (focus.value !== 'all' && !stillVisible) pickSpecies('all')
}

function setMode(id) {
  if (mode.value === id) return
  mode.value = id
  tip.on = false
  if (id === 'atlas') {
    scene?.setPaused(true)
    nextTick(() => {
      ensureAtlas()
      atlas?.setPaused(false)
      atlas?.resize()
      atlas?.setFocus(focus.value)
      atlas?.setPlaying(playing.value)
      atlas?.setSpeed(speed.value)
      atlas?.setOptions(opts)
    })
  } else {
    atlas?.setPaused(true)
    nextTick(() => {
      ensureScene()
      scene?.resize()
      scene?.setPaused(false)
      scene?.setCameraMode(cameraMode.value)
    })
  }
  syncQuery()
}

function toggleRail() {
  railOpen.value = !railOpen.value
  if (mode.value === 'atlas') nextTick(() => atlas?.resize())
}

function syncQuery() {
  const query = { mode: mode.value }
  if (focus.value !== 'all') query.species = focus.value
  router.replace({ path: '/migration', query }).catch(() => {})
}

function jumpWildlife() {
  router.push('/wildlife')
}

/* ---------- 生命周期 ---------- */
let onResize = null
let onKey = null

onMounted(() => {
  readQuery()
  // 只初始化当前可见的那张画布：另一张 display:none，clientWidth 为 0
  if (mode.value === 'atlas') {
    nextTick(() => {
      ensureAtlas()
      atlas?.resize()
    })
  } else {
    requestAnimationFrame(() => {
      ensureScene()
      scene?.resize()
    })
  }
  onResize = () => {
    scene?.resize()
    atlas?.resize()
  }
  window.addEventListener('resize', onResize)
  onKey = (e) => {
    // 焦点在按钮/滑块里时不要把空格抢走，否则会既点按钮又切播放
    const tag = e.target?.tagName
    const inControl = ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(tag)
    if (e.code === 'Space' && mode.value === 'atlas' && !inControl) {
      e.preventDefault()
      togglePlay()
    }
    if (e.key === 'Escape' && mode.value === 'atlas' && focus.value !== 'all') pickSpecies('all')
  }
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  window.removeEventListener('keydown', onKey)
  scene?.dispose()
  atlas?.dispose()
  scene = null
  atlas = null
})

// 档案面板出现/收起会改变地图可用区域，重新量一次
watch(infoVisible, () => {
  if (mode.value !== 'atlas') return
  nextTick(() => {
    atlas?.resize()
    atlas?.home()
  })
})

watch(mode, () => {
  // 切模式时把挂起的 tip 收掉，避免残留在另一张画布上
  tip.on = false
})
</script>

<style scoped>
.mig {
  position: absolute;
  inset: 0;
  overflow: hidden;
  color: #eaf1f8;
  font-family: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  background: radial-gradient(circle at 50% 40%, #0d2135 0%, #06101b 70%);
}

.mig-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
}

/* ---------- 顶部 ---------- */
.mig-top {
  position: absolute;
  z-index: 4;
  top: 54px;
  left: 18px;
  right: 18px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  pointer-events: none;
}

.mig-title {
  max-width: 400px;
  text-shadow: 0 2px 14px rgba(0, 0, 0, 0.6);
}

.mig-title .kicker {
  font-size: 10.5px;
  letter-spacing: 0.24em;
  color: rgba(240, 195, 122, 0.82);
}

.mig-title h1 {
  margin: 2px 0 4px;
  font-size: 25px;
  letter-spacing: 0.14em;
  font-weight: 700;
}

.mig-title p {
  margin: 0;
  max-width: 380px;
  font-size: 12px;
  line-height: 1.65;
  color: rgba(219, 232, 245, 0.68);
}

.mode-switch {
  pointer-events: auto;
  display: flex;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(10, 20, 34, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(12px);
  box-shadow: 0 8px 26px rgba(0, 0, 0, 0.35);
}

.ms-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 16px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: rgba(226, 238, 250, 0.7);
  font: inherit;
  cursor: pointer;
  transition: background 0.16s, color 0.16s;
}

.ms-btn:hover { color: #fff; }

.ms-btn.on {
  background: linear-gradient(180deg, rgba(240, 195, 122, 0.95), rgba(214, 160, 82, 0.95));
  color: #1d1305;
  box-shadow: 0 4px 16px rgba(240, 195, 122, 0.28);
}

.ms-ico { font-size: 16px; }
.ms-main { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.15; }
.ms-main b { font-size: 13px; letter-spacing: 0.08em; }
.ms-main i { font-size: 8.5px; font-style: normal; letter-spacing: 0.12em; opacity: 0.72; }

.mig-season {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 12px;
  background: rgba(10, 20, 34, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(12px);
  white-space: nowrap;
}

.sea-ico { font-size: 17px; }
.mig-season b { display: block; font-size: 14px; letter-spacing: 0.06em; color: #f5d9a6; }
.mig-season i { font-style: normal; font-size: 10.5px; color: rgba(210, 225, 240, 0.6); }

/* ---------- 左侧 ---------- */
.mig-rail {
  position: absolute;
  z-index: 3;
  left: 14px;
  top: 148px;
  bottom: 138px;
  width: 288px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 10px 10px;
  border-radius: 16px;
  background: rgba(9, 18, 30, 0.74);
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(14px);
  box-shadow: 0 10px 34px rgba(0, 0, 0, 0.42);
  transition: transform 0.26s ease;
}

.rail-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 0 4px;
  font-size: 11px;
  letter-spacing: 0.16em;
  color: rgba(210, 226, 240, 0.55);
}

.rail-head em { font-style: normal; font-size: 10px; color: rgba(240, 195, 122, 0.7); }

.rail-chips { display: flex; gap: 4px; padding: 0 2px; }

.rchip {
  flex: 1;
  padding: 5px 0;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  color: rgba(220, 234, 248, 0.7);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
  transition: 0.15s;
}

.rchip:hover { background: rgba(255, 255, 255, 0.1); }
.rchip.on { background: rgba(240, 195, 122, 0.9); border-color: transparent; color: #1d1305; font-weight: 700; }

.rail-list {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-right: 2px;
}

.rail-list::-webkit-scrollbar { width: 4px; }
.rail-list::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.18); border-radius: 4px; }

.sp-card {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 7px 9px;
  border-radius: 11px;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.035);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, box-shadow 0.15s;
}

.sp-card:hover { background: rgba(255, 255, 255, 0.09); }

.sp-card.on {
  background: rgba(255, 255, 255, 0.12);
  border-color: color-mix(in srgb, var(--c) 70%, transparent);
  box-shadow: 0 0 16px -6px var(--c);
}

.sp-ico {
  width: 30px;
  height: 30px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 16px;
  background: color-mix(in srgb, var(--c) 26%, #0d1a28);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 40%, transparent);
}

.sp-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sp-main b { font-size: 12.5px; font-weight: 600; display: flex; align-items: baseline; gap: 6px; }
.sp-main b em {
  font-style: normal;
  font-size: 9px;
  letter-spacing: 0.04em;
  color: rgba(200, 218, 236, 0.45);
  font-weight: 400;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sp-main i {
  font-style: normal;
  font-size: 10.5px;
  color: rgba(200, 218, 236, 0.58);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sp-bar { display: block; height: 2px; border-radius: 2px; background: rgba(255, 255, 255, 0.1); overflow: hidden; }
.sp-bar span { display: block; height: 100%; background: var(--c); transition: width 0.2s linear; }

.cam-list .sp-card { padding: 9px 10px; }

.rail-note {
  padding: 9px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  border-left: 2px solid rgba(240, 195, 122, 0.6);
}
.rail-note b { font-size: 11px; color: #f5d9a6; }
.rail-note p { margin: 4px 0 0; font-size: 11px; line-height: 1.6; color: rgba(212, 228, 242, 0.66); }

.rail-mix {
  padding: 9px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
}
.rail-mix b { font-size: 11px; color: #f5d9a6; }
.mix-bar { display: flex; height: 6px; margin: 7px 0 5px; border-radius: 6px; overflow: hidden; }
.mix-bar i { width: 72%; background: #8b7d6b; }
.mix-bar em { width: 28%; background: #e8e6df; }
.mix-key { display: flex; justify-content: space-between; font-size: 10px; color: rgba(206, 222, 238, 0.62); }

.rail-foot {
  margin: 0;
  padding: 6px 4px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 10px;
  line-height: 1.55;
  color: rgba(190, 208, 226, 0.42);
}

/* ---------- 右侧档案 ---------- */
.mig-info {
  position: absolute;
  z-index: 3;
  right: 14px;
  top: 148px;
  width: 330px;
  max-height: calc(100% - 300px);
  overflow: auto;
  padding: 14px 15px 16px;
  border-radius: 16px;
  background: rgba(9, 18, 30, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(14px);
  box-shadow: 0 10px 34px rgba(0, 0, 0, 0.42);
  opacity: 0;
  pointer-events: none;
  transform: translateX(16px);
  transition: opacity 0.22s, transform 0.22s;
}

.mig-info.show { opacity: 1; pointer-events: auto; transform: none; }
.mig-info::-webkit-scrollbar { width: 4px; }
.mig-info::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.18); border-radius: 4px; }

.info-x {
  position: absolute;
  right: 10px;
  top: 10px;
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.08);
  color: rgba(230, 240, 250, 0.8);
  font-size: 11px;
  cursor: pointer;
}

.info-hero { display: flex; align-items: center; gap: 11px; }

.hero-ico {
  width: 46px;
  height: 46px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 14px;
  font-size: 24px;
  background: color-mix(in srgb, var(--c) 30%, #0d1a28);
  box-shadow: 0 0 20px -4px var(--c);
}

.info-hero h2 { margin: 0; font-size: 19px; letter-spacing: 0.06em; }
.info-hero small { font-size: 11px; color: rgba(200, 218, 236, 0.5); letter-spacing: 0.04em; }

.chip {
  display: inline-block;
  margin: 12px 0 8px;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 11.5px;
  font-weight: 700;
  background: var(--c);
  color: #06121f;
}

.bar { height: 4px; border-radius: 4px; background: rgba(255, 255, 255, 0.12); overflow: hidden; }
.bar i { display: block; height: 100%; transition: width 0.2s linear; }

.stat-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
  margin: 12px 0 10px;
}

.stat-grid div { padding: 7px 9px; border-radius: 10px; background: rgba(255, 255, 255, 0.06); }
.stat-grid b { display: block; font-size: 13px; font-weight: 600; color: #fff; }
.stat-grid span { font-size: 10px; color: rgba(200, 218, 236, 0.5); }

.mig-info p { margin: 8px 0; font-size: 12px; line-height: 1.72; color: rgba(210, 226, 242, 0.8); }
.mig-info p.fact {
  background: rgba(240, 195, 122, 0.1);
  border-left: 3px solid rgba(240, 195, 122, 0.8);
  padding: 8px 10px;
  border-radius: 0 8px 8px 0;
  color: #ffe3a3;
}
.mig-info p.note { color: rgba(206, 222, 238, 0.72); }

.stops { margin: 10px 0 12px; display: grid; grid-template-columns: 40px 1fr; gap: 4px 8px; font-size: 11.5px; }
.stops dt { color: rgba(190, 208, 226, 0.45); }
.stops dd { margin: 0; color: rgba(226, 238, 250, 0.85); }

.solid {
  width: 100%;
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid rgba(240, 195, 122, 0.4);
  background: rgba(240, 195, 122, 0.14);
  color: #f5d9a6;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.15s;
}
.solid:hover { background: rgba(240, 195, 122, 0.24); }
.solid.scene-link {
  margin-bottom: 7px;
  background: rgba(120, 190, 255, 0.12);
  border-color: rgba(120, 190, 255, 0.42);
  color: #bcdcff;
}
.solid.scene-link:hover { background: rgba(120, 190, 255, 0.22); }

/* 3D 现场 HUD */
.hud {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
  margin: 12px 0 4px;
}
.hud div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.055);
}
.hud span { font-size: 10px; color: rgba(196, 214, 232, 0.5); }
.hud b { font-size: 11.5px; font-weight: 600; color: #fff; }

/* ---------- 底部 ---------- */
.mig-bottom {
  position: absolute;
  z-index: 4;
  left: 316px;
  right: 360px;
  bottom: 12px;
  padding: 9px 13px 7px;
  border-radius: 15px;
  background: rgba(9, 18, 30, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(14px);
  box-shadow: 0 10px 34px rgba(0, 0, 0, 0.42);
}

.bar-row { display: flex; align-items: center; gap: 10px; }
.bar-row.sub { margin-top: 5px; font-size: 11px; color: rgba(206, 222, 238, 0.7); flex-wrap: wrap; }

.play {
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s;
}
.play:hover { background: rgba(255, 255, 255, 0.2); }

.tl-wrap { position: relative; flex: 1; height: 42px; }

.bands {
  position: absolute;
  inset: 2px 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  pointer-events: none;
}

.brow {
  position: relative;
  flex: 1;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.05);
  transition: opacity 0.2s;
}
.brow.dim { opacity: 0.25; }
.brow s { position: absolute; top: 0; bottom: 0; border-radius: 2px; text-decoration: none; }

.tl {
  -webkit-appearance: none;
  appearance: none;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  background: transparent;
  cursor: pointer;
}
.tl::-webkit-slider-runnable-track { background: transparent; height: 42px; }
.tl::-moz-range-track { background: transparent; height: 42px; }
.tl::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 3px;
  height: 42px;
  border-radius: 3px;
  background: #fff;
  box-shadow: 0 0 10px #fff;
}
.tl::-moz-range-thumb { width: 3px; height: 42px; border: 0; border-radius: 3px; background: #fff; box-shadow: 0 0 8px #fff; }

.mon-row {
  display: flex;
  margin: 2px 4px 0 44px;
  font-size: 9.5px;
  color: rgba(190, 208, 226, 0.4);
}
.mon-row span { flex: 1; text-align: center; }

.spd {
  flex: none;
  padding: 4px 6px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  font: inherit;
  font-size: 11px;
}
.spd option { color: #000; }

.bar-row input[type='range'] { accent-color: #f0c37a; width: 130px; }
.bar-row input[type='range'].wide { flex: 1; width: auto; }

.lbl { font-size: 11px; color: rgba(206, 222, 238, 0.72); white-space: nowrap; }
.mono { font-variant-numeric: tabular-nums; font-size: 11.5px; color: #f5d9a6; min-width: 38px; }
.chk { display: flex; align-items: center; gap: 4px; font-size: 11px; cursor: pointer; white-space: nowrap; }
.chk input, .bar-row input[type='checkbox'] { accent-color: #f0c37a; }
.bar-row label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
.hint { margin-left: auto; font-size: 10px; color: rgba(190, 208, 226, 0.38); }

/* ---------- 悬停提示 ---------- */
.mig-tip {
  position: fixed;
  z-index: 20;
  padding: 4px 9px;
  border-radius: 8px;
  background: rgba(5, 12, 22, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-size: 11.5px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.12s;
}
.mig-tip.on { opacity: 1; }

/* ---------- 窄屏 ---------- */
@media (max-width: 1180px) {
  .mig-bottom { left: 14px; right: 14px; bottom: 10px; }
  .mig-rail { bottom: 150px; }
  .mig-info { max-height: calc(100% - 320px); }
}

@media (max-width: 900px) {
  .mig-top {
    top: 52px;
    left: 12px;
    right: 12px;
    flex-wrap: wrap;
    gap: 8px;
  }
  .mig-title { max-width: 100%; order: 1; flex: 1 1 100%; }
  .mig-title h1 { font-size: 20px; }
  .mig-title p { display: none; }
  .mode-switch { order: 2; }
  .ms-btn { padding: 6px 12px; }
  .ms-main i { display: none; }
  .mig-season { order: 3; margin-left: auto; padding: 6px 10px; }
  .mig-season i { display: none; }

  .mig-rail {
    top: 132px;
    bottom: 172px;
    width: min(84vw, 300px);
    transform: translateX(-115%);
  }
  .mig-rail.open { transform: none; }

  .mig-info {
    left: 12px;
    right: 12px;
    width: auto;
    top: auto;
    bottom: 172px;
    max-height: 42%;
    transform: translateY(12px);
  }
  .mig-info.show { transform: none; }

  .mig-bottom { left: 10px; right: 10px; bottom: 8px; padding: 8px 10px 6px; }
  .mon-row { margin-left: 40px; }
  .bar-row.sub .hint { display: none; }
  .bar-row input[type='range'] { width: 96px; }
}

@media (max-width: 560px) {
  .mig-season { display: none; }
  .bar-row.sub { gap: 8px; }
  .mon-row { font-size: 8.5px; }
}
</style>
