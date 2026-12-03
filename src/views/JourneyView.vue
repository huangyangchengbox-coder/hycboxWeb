<template>
  <div class="journey">
    <canvas ref="canvasRef" class="journey-canvas"></canvas>
    <div class="journey-vignette"></div>

    <!-- 极简控制条：不挂全站导航，保持沉浸 -->
    <div class="jr-controls">
      <router-link class="jr-ctrl" :to="{ path: '/portal', query: { final: '1' } }" title="返回穿越时空 · 星门菜单">
        <span class="jr-ctrl-icon">←</span><span class="jr-ctrl-text">穿越时空</span>
      </router-link>
      <button type="button" class="jr-ctrl" title="搜索（⌘K）" @click="openSearch">
        <span class="jr-ctrl-icon">⌕</span><span class="jr-ctrl-text">搜索</span>
      </button>
      <button v-if="stage !== 'space'" type="button" class="jr-ctrl" title="返回上一层" @click="back">
        <span class="jr-ctrl-icon">←</span><span class="jr-ctrl-text">上一层</span>
      </button>
      <button type="button" class="jr-ctrl" title="回到宇宙" @click="restart">
        <span class="jr-ctrl-icon">⌂</span><span class="jr-ctrl-text">宇宙</span>
      </button>
    </div>

    <header class="jr-top">
      <div class="jr-kicker">KNOWLEDGE VOYAGE</div>
      <h1>知识穿越机</h1>
      <nav class="jr-crumb">
        <button type="button" :class="{ on: stage === 'space' }" @click="goStage('space')">宇宙</button>
        <span>›</span>
        <button type="button" :class="{ on: stage === 'earth' }" :disabled="stage === 'space'" @click="goStage('earth')">地球</button>
        <template v-if="continent">
          <span>›</span>
          <button type="button" :class="{ on: stage === 'continent' || stage === 'ecosystem' || stage === 'animal' }" @click="goStage('continent')">{{ continent.name }}</button>
        </template>
        <template v-if="ecosystem">
          <span>›</span>
          <button type="button" :class="{ on: stage === 'ecosystem' || stage === 'animal' }" @click="goStage('ecosystem')">{{ ecosystem.name }}</button>
        </template>
        <template v-if="animal">
          <span>›</span>
          <button type="button" :class="{ on: stage === 'animal' }">{{ animal.name }}</button>
        </template>
      </nav>
    </header>

    <div class="jr-stages">
      <div v-for="(s, i) in STAGES" :key="s.id" class="jr-stage" :class="{ on: i <= stageIndex, active: i === stageIndex }">
        <span class="jr-stage-dot"></span>
        <span class="jr-stage-name">{{ s.name }}</span>
      </div>
    </div>

    <!-- 宇宙：出发 -->
    <div v-if="stage === 'space'" class="jr-intro">
      <div class="jr-intro-card">
        <div class="jr-intro-en">DEEP SPACE · ORIGIN</div>
        <h2>从宇宙的一角出发</h2>
        <p>前方是一颗淡蓝色的行星。它不是一张地图，而是一扇门——从星空，到大陆，到森林，到一只动物身体里的细胞。球面上那些金色光点，是站在这颗行星上、把知识往前推过一步的人。</p>
        <button type="button" class="jr-launch" @click="startJourney">
          <span>开始穿越</span>
          <span class="jr-launch-arrow">→</span>
        </button>
        <p class="jr-tip">也可以直接拖拽旋转地球</p>
      </div>
    </div>

    <!-- 地球：选择大陆，或点一个金色人物直接进入模块 -->
    <div v-if="stage === 'earth'" class="jr-earth-hud">
      <div class="jr-hint-line">拖拽旋转地球 · 点击大陆继续穿越 · 金色光点是人</div>
      <svg class="jr-lines">
        <line
          v-for="fig in pushedFigures"
          :key="fig.id"
          :x1="fig.ox"
          :y1="fig.oy"
          :x2="fig.x"
          :y2="fig.y"
        />
      </svg>
      <button
        v-for="lab in continentLabels"
        :key="lab.id"
        v-show="lab.visible"
        type="button"
        class="jr-earth-label"
        :style="{
          left: lab.x + 'px',
          top: lab.y + 'px',
          '--ac': lab.accent,
          opacity: lab.visible ? Math.min(1, Math.max(0.35, lab.facing * 1.6)) : 0
        }"
        @click.stop="enterContinent(lab.id)"
      >
        <span class="jr-earth-ping"></span>
        <span class="jr-earth-name">{{ lab.name }}</span>
        <span class="jr-earth-en">{{ lab.en }}</span>
      </button>
      <button
        v-for="fig in figureLabels"
        :key="fig.id"
        v-show="fig.visible"
        type="button"
        class="jr-figure-pin"
        :class="{ on: activeFigure?.id === fig.id }"
        :style="{
          left: fig.x + 'px',
          top: fig.y + 'px',
          opacity: fig.visible ? Math.min(1, Math.max(0.3, fig.facing * 1.5)) : 0
        }"
        @click.stop="openFigure(fig)"
      >
        <span class="jr-pin-icon">{{ fig.icon }}</span>
        <span class="jr-pin-name">{{ fig.name }}</span>
      </button>
    </div>

    <!-- 大陆：营地里的每一样东西都能点 -->
    <div v-if="stage === 'continent'" class="jr-layer-hud">
      <div class="jr-layer-head" :class="{ dim: selectedStele }">
        <div class="jr-layer-en">{{ continent?.en }}</div>
        <h2>{{ continent?.name }}</h2>
        <p>{{ continent?.blurb }}</p>
        <div class="jr-stele-hint">拖动旋转 · 点击石碑查看详情 · 底部可切换{{ MODULE_STELES.length }}大模块</div>
      </div>

      <div class="jr-camp-layer">
        <button
          v-for="lab in visibleCampLabels"
          :key="lab.kind + lab.id"
          type="button"
          class="jr-camp-label"
          :class="[lab.kind, { on: lab.hovered }]"
          :style="{ left: lab.x + 'px', top: lab.y + 'px', '--ac': lab.color }"
          @click.stop="handlePick(lab)"
          @mouseenter="hoverEntity(lab, true)"
          @mouseleave="hoverEntity(lab, false)"
        >
          <span class="jr-camp-icon">{{ lab.icon }}</span>
          <span class="jr-camp-name">{{ lab.name }}</span>
          <span class="jr-camp-en">{{ lab.en }}</span>
        </button>
      </div>

      <!-- 六块知识碑的模块导航 -->
      <nav class="jr-stele-nav">
        <button
          v-for="mod in MODULE_STELES"
          :key="mod.id"
          type="button"
          class="jr-stele-btn"
          :class="{ active: selectedStele?.id === mod.id }"
          :style="{ '--c': mod.color }"
          @click="selectStele(mod)"
          @mouseenter="hoverStele(mod, true)"
          @mouseleave="hoverStele(mod, false)"
        >
          <span>{{ mod.icon }}</span> {{ mod.name }}
        </button>
      </nav>

      <div class="jr-camp-tip">
        <span><b>动物</b> 进动物百科</span>
        <span class="jr-tip-sep">·</span>
        <span><b>人物</b> 进他的领域</span>
        <span class="jr-tip-sep">·</span>
        <span><b>城</b> 仅管理员页面</span>
      </div>
    </div>

    <!-- 生态：选择动物 -->
    <div v-if="stage === 'ecosystem'" class="jr-layer-hud">
      <div class="jr-layer-head">
        <div class="jr-layer-en">{{ ecosystem?.en }}</div>
        <h2>{{ ecosystem?.name }} · 选择一种动物</h2>
        <p>{{ ecosystem?.blurb }}</p>
      </div>
      <div class="jr-orbit">
        <button
          v-for="(a, i) in ringAnimals"
          :key="a.id"
          type="button"
          class="jr-node animal"
          :style="nodeStyle(a, i, ringAnimals.length)"
          @click="enterAnimal(a)"
        >
          <span class="jr-node-icon">{{ a.icon }}</span>
          <span class="jr-node-name">{{ a.name }}</span>
          <span class="jr-node-en">{{ a.en }}</span>
        </button>
      </div>
    </div>

    <!-- 动物：身体结构 -->
    <div v-if="stage === 'animal'" class="jr-animal-hud">
      <div class="jr-animal-emoji">{{ animal?.icon }}</div>
      <aside class="jr-animal-card">
        <div class="jr-animal-en">{{ animal?.en }}</div>
        <h2>{{ animal?.name }}</h2>
        <div class="jr-animal-latin">{{ animal?.latin }}</div>
        <p>{{ animal?.blurb }}</p>
        <div class="jr-anatomy-title">点一处身体结构，进入背后的科学</div>
        <div class="jr-anatomy">
          <button
            v-for="item in animal?.anatomy || []"
            :key="item.label"
            type="button"
            class="jr-anatomy-btn"
            @click="openKnowledge(item)"
          >
            <span class="jr-anatomy-label">{{ item.label }}</span>
            <span class="jr-anatomy-part">{{ item.part }}</span>
            <span class="jr-anatomy-note">{{ item.note }}</span>
          </button>
        </div>
      </aside>
    </div>

    <!-- 选中知识碑：右侧详情卡 -->
    <aside
      v-if="stage === 'continent' && selectedStele"
      class="jr-stele-info"
      :style="{ '--c': selectedStele.color }"
    >
      <button type="button" class="jr-stele-close" aria-label="关闭" @click="clearStele">×</button>
      <div class="jr-stele-info-icon">{{ selectedStele.icon }}</div>
      <h2>{{ selectedStele.name }}</h2>
      <div class="jr-stele-info-en">{{ selectedStele.en }}</div>
      <p>{{ selectedStele.desc }}</p>
      <div class="jr-stele-tags">
        <span v-for="tag in selectedStele.tags" :key="tag">{{ tag }}</span>
      </div>
      <!-- 「知识」下面还挂着图书文献 / 天文 / 数学 / 化学，直接列成入口 -->
      <div v-if="selectedStele.children?.length" class="jr-stele-children">
        <button
          v-for="child in selectedStele.children"
          :key="child.id"
          type="button"
          class="jr-stele-child"
          @click="openModule(child.route)"
        >
          <span class="jr-child-icon">{{ child.icon }}</span>
          <span class="jr-child-text">
            <b>{{ child.name }}</b>
            <small>{{ child.desc }}</small>
          </span>
          <span class="jr-child-arrow">→</span>
        </button>
      </div>
      <button v-else type="button" class="jr-stele-enter" @click="openModule(selectedStele.route)">
        进入「{{ selectedStele.name }}」 <span>→</span>
      </button>
    </aside>

    <!-- 大陆上的动物：点开先看名片，再去百科或它的栖息地 -->
    <aside v-if="activeBeast" class="jr-figure-card beast">
      <button type="button" class="jr-figure-close" aria-label="关闭" @click="closeBeast">×</button>
      <div class="jr-figure-icon">{{ activeBeast.icon }}</div>
      <div class="jr-figure-en">{{ activeBeast.en }}</div>
      <h3>{{ activeBeast.name }}</h3>
      <div class="jr-figure-field">{{ activeBeast.latin }}</div>
      <p>{{ activeBeast.blurb }}</p>
      <button type="button" class="jr-figure-go" @click="openModule(`/wildlife?section=animals&animal=${activeBeast.id}`)">
        <span>进入「动物百科」</span>
        <span class="jr-figure-go-arrow">→</span>
      </button>
      <button type="button" class="jr-figure-alt" @click="enterEcosystemOf(activeBeast)">
        深入它的栖息地 →
      </button>
    </aside>

    <!-- 代表人物：地球层和大陆层共用一张卡 -->
    <aside v-if="activeFigure" class="jr-figure-card">
      <button type="button" class="jr-figure-close" aria-label="关闭" @click="activeFigure = null">×</button>
      <div class="jr-figure-icon">{{ activeFigure.icon }}</div>
      <div class="jr-figure-en">{{ activeFigure.en }}</div>
      <h3>{{ activeFigure.name }}</h3>
      <div class="jr-figure-field">{{ activeFigure.field }} · {{ activeFigure.continentName }}</div>
      <p>{{ activeFigure.note }}</p>
      <button type="button" class="jr-figure-go" @click="goFigure(activeFigure)">
        <span>进入「{{ activeFigure.module }}」</span>
        <span class="jr-figure-go-arrow">→</span>
      </button>
    </aside>

    <div class="jr-overlay" :class="{ on: transitioning }"></div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CONTINENTS, MODULE_STELES, STAGES, allFigures, animalById, continentAnimals, continentById, ecosystemById, figureById } from '../journey/catalog.js'
import { JourneyScene } from '../journey/JourneyScene.js'

const route = useRoute()
const router = useRouter()
const canvasRef = ref(null)

const stage = ref('space')
const continent = ref(null)
const ecosystem = ref(null)
const animal = ref(null)
const earthLabels = ref([])
const campLabels = ref([])
const activeFigure = ref(null)
const activeBeast = ref(null)
const selectedStele = ref(null)
const transitioning = ref(false)

// 碑名与图案直接刻在石碑上，不再往屏幕上贴 8 个圆点标签
const visibleCampLabels = computed(() => campLabels.value.filter((lab) => lab.kind !== 'module'))

let scene = null
let alive = true

/** 记住用户最近停留的大陆，模块页的「回知识大陆」会落回这里。 */
const LAST_CONT_KEY = 'journey:lastContinent'
function rememberContinent(id) {
  if (!id) return
  try {
    sessionStorage.setItem(LAST_CONT_KEY, id)
  } catch {
    // 隐私模式下 sessionStorage 可能不可用，不影响主流程
  }
}

const stageIndex = computed(() => {
  const map = { space: 0, earth: 1, continent: 2, ecosystem: 3, animal: 4 }
  return map[stage.value] ?? 0
})

const ringAnimals = computed(() => ecosystem.value?.animals || [])
const continentAnimalList = computed(() => continentAnimals(continent.value))
const continentLabels = computed(() => earthLabels.value.filter((l) => l.type === 'continent'))
const figureLabels = computed(() => earthLabels.value.filter((l) => l.type === 'figure'))
const pushedFigures = computed(() => figureLabels.value.filter((l) => l.visible && l.pushed))

/** 环形布局：把节点均匀摆在大陆/生态的四周。 */
function nodeStyle(item, i, total) {
  const angle = (i / Math.max(1, total)) * Math.PI * 2 - Math.PI / 2
  const rx = 30
  const ry = 24
  return {
    left: `${50 + Math.cos(angle) * rx}%`,
    top: `${50 + Math.sin(angle) * ry}%`,
    '--ac': item.accent || '#7dffe8'
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** 带黑场过渡的层切换。 */
async function transitionTo(fn) {
  transitioning.value = true
  await sleep(420)
  await fn()
  await nextTick()
  await sleep(160)
  transitioning.value = false
}

function startJourney() {
  if (stage.value !== 'space') return
  stage.value = 'earth'
  scene?.approachEarth()
}

async function enterContinent(id) {
  const cont = continentById(id)
  const rect = canvasRef.value?.getBoundingClientRect()
  const label = continentLabels.value.find((l) => l.id === id)
  if (rect && label && !scene?.hitEarth(label.x + rect.left, label.y + rect.top)) {
    // 标签背面不可点，避免误触
    return
  }
  // 地球 → 大陆：先朝这块大陆俯冲，穿过云层，再切地表
  scene?.diveTo(cont.lat, cont.lng)
  await sleep(520)
  await transitionTo(async () => {
    continent.value = cont
    rememberContinent(cont.id)
    ecosystem.value = null
    animal.value = null
    activeFigure.value = null
    activeBeast.value = null
    selectedStele.value = null
    stage.value = 'continent'
    scene?.setStage('continent', { accent: cont.accent, continent: cont })
  })
}

async function enterEcosystem(eco) {
  activeBeast.value = null
  await transitionTo(async () => {
    ecosystem.value = eco
    animal.value = null
    stage.value = 'ecosystem'
    scene?.setStage('ecosystem', { ecosystemId: eco.id, accent: eco.accent })
  })
}

async function enterAnimal(item) {
  await transitionTo(async () => {
    animal.value = item
    stage.value = 'animal'
    scene?.setStage('animal')
  })
}

function openKnowledge(item) {
  if (!item?.route) return
  rememberContinent(continent.value?.id)
  router.push(item.route)
}

/** 点人物：先亮一张卡，确认后再进模块——地球上的浮标很小，直接跳走太容易误触。 */
function openFigure(fig) {
  if (!fig?.id) return
  activeFigure.value = figureById(fig.id) || fig
}

/** 进入人物背后的知识模块。 */
function goFigure(fig) {
  if (!fig?.route) return
  activeFigure.value = null
  activeBeast.value = null
  rememberContinent(continent.value?.id)
  router.push(fig.route)
}

/** 大陆上的动物 / 城市入口：直接进已经做好的模块。 */
function openModule(path) {
  if (!path) return
  activeBeast.value = null
  selectedStele.value = null
  rememberContinent(continent.value?.id)
  router.push(path)
}

/** 选中一块知识碑：镜头推近并展开详情，不直接跳走。 */
function selectStele(mod) {
  if (!mod) return
  activeBeast.value = null
  activeFigure.value = null
  selectedStele.value = mod
  scene?.setSteleSelected(mod.id)
  scene?.focusStele(mod.id)
}

function clearStele() {
  selectedStele.value = null
  scene?.setSteleSelected('')
  scene?.resetCampCamera()
}

function hoverStele(mod, on) {
  scene?.setHovered(on ? 'module' : '', on ? mod.id : '')
}

/** 3D 实体和它头顶的标签走同一套分发。 */
function handlePick(hit) {
  if (!hit) return
  if (hit.kind === 'module') {
    selectStele(hit.payload || MODULE_STELES.find((item) => item.id === hit.id))
    return
  }
  if (hit.kind === 'city') {
    // 城市已移到管理员页面，知识大陆里的城市只作为大陆地标保留
    return
  }
  if (hit.kind === 'animal') {
    activeFigure.value = null
    activeBeast.value = hit.payload || continentAnimalList.value.find((a) => a.id === hit.id) || null
    scene?.focusBeast()
    return
  }
  if (hit.kind === 'figure') {
    if (activeBeast.value) scene?.resetCampCamera()
    activeBeast.value = null
    activeFigure.value = figureById(hit.id) || hit.payload || null
  }
}

function closeBeast() {
  activeBeast.value = null
  scene?.resetCampCamera()
}

/** HUD 标签悬停时，让 3D 里的同一个实体跟着高亮。 */
function hoverEntity(lab, on) {
  scene?.setHovered(on ? lab.kind : '', on ? lab.id : '')
}

/** 从动物名片深入它所在的生态。 */
function enterEcosystemOf(beast) {
  const eco = continent.value?.ecosystems?.find((item) => item.animals?.some((a) => a.id === beast.id))
  if (!eco) return
  activeBeast.value = null
  enterEcosystem(eco)
}

function openSearch() {
  window.dispatchEvent(new Event('hyc:open-search'))
}

function back() {
  if (stage.value === 'animal') {
    animal.value = null
    stage.value = 'ecosystem'
    scene?.setStage('ecosystem', { ecosystemId: ecosystem.value?.id, accent: ecosystem.value?.accent })
    return
  }
  if (stage.value === 'ecosystem') {
    ecosystem.value = null
    stage.value = 'continent'
    scene?.setStage('continent', { accent: continent.value?.accent, continent: continent.value })
    return
  }
  if (stage.value === 'continent') {
    continent.value = null
    stage.value = 'earth'
    scene?.approachEarth()
    return
  }
  if (stage.value === 'earth') {
    stage.value = 'space'
    scene?.setStage('space')
  }
}

function goStage(target) {
  if (target === stage.value) return
  if (target === 'space') {
    restart()
  } else if (target === 'earth') {
    stage.value = 'earth'
    scene?.approachEarth()
  } else if (target === 'continent' && continent.value) {
    stage.value = 'continent'
    ecosystem.value = null
    animal.value = null
    scene?.setStage('continent', { accent: continent.value.accent, continent: continent.value })
  } else if (target === 'ecosystem' && ecosystem.value) {
    stage.value = 'ecosystem'
    animal.value = null
    scene?.setStage('ecosystem', { ecosystemId: ecosystem.value.id, accent: ecosystem.value.accent })
  }
}

function restart() {
  stage.value = 'space'
  continent.value = null
  ecosystem.value = null
  animal.value = null
  activeFigure.value = null
  activeBeast.value = null
  scene?.setStage('space')
}

onMounted(async () => {
  await nextTick()
  scene = new JourneyScene(canvasRef.value, {
    continents: CONTINENTS,
    figures: allFigures(),
    onLabels: (labels) => {
      if (!alive) return
      earthLabels.value = labels
    },
    onCamp: (labels) => {
      if (!alive) return
      campLabels.value = labels
    },
    onPick: (hit) => {
      if (!alive) return
      handlePick(hit)
    }
  })
  try {
    await scene.init()
    applyDeepLink()
  } catch (err) {
    console.error('[journey] scene init failed', err)
  }
})

/** 支持 ?figure=&stage=&cont=&eco=&animal= 深链，便于搜索直达。 */
function applyDeepLink() {
  const qFigure = typeof route.query.figure === 'string' ? route.query.figure : ''
  if (qFigure) {
    stage.value = 'earth'
    scene?.approachEarth()
    const fig = figureById(qFigure)
    if (fig) {
      scene?.focusOn(fig.lng)
      activeFigure.value = fig
    }
    return
  }
  const qStage = typeof route.query.stage === 'string' ? route.query.stage : ''
  if (qStage === 'earth') {
    stage.value = 'earth'
    scene?.approachEarth()
    return
  }
  const qStele = typeof route.query.stele === 'string' ? route.query.stele : ''
  const qCont = typeof route.query.cont === 'string' ? route.query.cont : ''
  if (!qCont) return
  const cont = continentById(qCont)
  continent.value = cont
  rememberContinent(cont.id)
  const qEco = typeof route.query.eco === 'string' ? route.query.eco : ''
  if (!qEco) {
    stage.value = 'continent'
    scene?.setStage('continent', { accent: cont.accent, continent: cont })
    if (qStele) {
      // 旧链接里的图书/数学/化学/天文都落到新的「知识」碑上
      const steleId = ['library', 'math', 'chem', 'astronomy', 'sky'].includes(qStele) ? 'knowledge' : qStele
      const mod = MODULE_STELES.find((item) => item.id === steleId)
      if (mod) nextTick(() => selectStele(mod))
    }
    return
  }
  const eco = ecosystemById(cont, qEco)
  ecosystem.value = eco
  const qAnimal = typeof route.query.animal === 'string' ? route.query.animal : ''
  if (!qAnimal) {
    stage.value = 'ecosystem'
    scene?.setStage('ecosystem', { ecosystemId: eco.id, accent: eco.accent })
    return
  }
  animal.value = animalById(eco, qAnimal)
  stage.value = 'animal'
  scene?.setStage('animal')
}

onUnmounted(() => {
  alive = false
  scene?.dispose()
  scene = null
})

/** 离开大陆层时收起石碑详情，避免卡片漂在别的场景上。 */
watch(stage, (value) => {
  if (value !== 'continent' && selectedStele.value) {
    selectedStele.value = null
    scene?.setSteleSelected('')
  }
})

/** 站内再次搜索同一个人时组件不会重挂，监听 query 重新定位。 */
watch(
  () => route.query.figure,
  (value) => {
    if (typeof value !== 'string' || !value) return
    stage.value = 'earth'
    scene?.approachEarth()
    const fig = figureById(value)
    if (!fig) return
    scene?.focusOn(fig.lng)
    activeFigure.value = fig
  }
)
</script>

<style scoped>
.journey {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 100vh;
  overflow: hidden;
  background: radial-gradient(circle at 50% 40%, #0a1220 0%, #05070d 60%, #02030a 100%);
  color: #e8f1ff;
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
}

.journey-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
}

.journey-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(circle at 50% 45%, transparent 40%, rgba(2, 4, 10, 0.72) 100%);
  z-index: 1;
}

/* ---------- 极简控制条 ---------- */
.jr-controls {
  position: absolute;
  z-index: 7;
  top: 18px;
  right: 24px;
  display: flex;
  gap: 6px;
}
.jr-ctrl {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid rgba(150, 190, 240, 0.2);
  background: rgba(8, 12, 20, 0.55);
  backdrop-filter: blur(10px);
  color: #9fb4cd;
  font-size: 12px;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.18s;
}
.jr-ctrl:hover {
  color: #eaf4ff;
  border-color: rgba(150, 200, 255, 0.55);
  background: rgba(20, 32, 50, 0.72);
}
.jr-ctrl-icon {
  font-size: 12px;
  line-height: 1;
}

/* ---------- 顶部航线 ---------- */
.jr-top {
  position: absolute;
  z-index: 5;
  top: 22px;
  left: 28px;
  max-width: 460px;
}
.jr-kicker {
  font-size: 11px;
  letter-spacing: 0.28em;
  color: #5c7a9e;
  text-transform: uppercase;
}
.jr-top h1 {
  margin: 4px 0 10px;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 0.02em;
}
.jr-crumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 12.5px;
  color: #7d93ad;
}
.jr-crumb button {
  background: none;
  border: none;
  color: #7d93ad;
  font-size: 12.5px;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 6px;
  transition: color 0.2s, background 0.2s;
}
.jr-crumb button:hover:not(:disabled) {
  color: #d7e6ff;
  background: rgba(120, 170, 255, 0.1);
}
.jr-crumb button.on {
  color: #7dffe8;
}
.jr-crumb button:disabled {
  opacity: 0.32;
  cursor: default;
}
.jr-crumb span {
  color: #3c4f68;
}

/* ---------- 阶段进度 ---------- */
.jr-stages {
  position: absolute;
  z-index: 5;
  top: 62px;
  right: 28px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: flex-end;
}
.jr-stage {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: #3f5570;
  transition: color 0.3s;
}
.jr-stage-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #26374d;
  transition: all 0.3s;
}
.jr-stage.on {
  color: #7d93ad;
}
.jr-stage.on .jr-stage-dot {
  background: #4a6a90;
}
.jr-stage.active {
  color: #7dffe8;
}
.jr-stage.active .jr-stage-dot {
  background: #7dffe8;
  box-shadow: 0 0 12px #7dffe8;
}

/* ---------- 宇宙出发 ---------- */
.jr-intro {
  position: absolute;
  z-index: 4;
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 2vh;
  box-sizing: border-box;
  pointer-events: none;
}
.jr-intro-card {
  pointer-events: auto;
  width: min(440px, calc(100vw - 48px));
  padding: 28px 30px 24px;
  border-radius: 18px;
  background: rgba(9, 16, 28, 0.62);
  border: 1px solid rgba(90, 140, 200, 0.22);
  backdrop-filter: blur(14px);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.55);
}
.jr-intro-en {
  font-size: 10.5px;
  letter-spacing: 0.26em;
  color: #5c7a9e;
}
.jr-intro-card h2 {
  margin: 8px 0 12px;
  font-size: 23px;
  font-weight: 600;
}
.jr-intro-card p {
  margin: 0 0 18px;
  font-size: 13.5px;
  line-height: 1.75;
  color: #a9bdd6;
}
.jr-launch {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 11px 22px;
  border-radius: 999px;
  border: 1px solid rgba(125, 255, 232, 0.45);
  background: linear-gradient(120deg, rgba(125, 255, 232, 0.16), rgba(90, 150, 255, 0.14));
  color: #b8fff2;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: all 0.25s;
  box-shadow: 0 0 0 rgba(125, 255, 232, 0);
}
.jr-launch:hover {
  background: linear-gradient(120deg, rgba(125, 255, 232, 0.28), rgba(90, 150, 255, 0.22));
  box-shadow: 0 0 28px rgba(125, 255, 232, 0.35);
  transform: translateY(-1px);
}
.jr-launch-arrow {
  font-size: 16px;
}
.jr-tip {
  margin: 14px 0 0 !important;
  font-size: 11.5px !important;
  color: #5c7a9e !important;
}

/* ---------- 地球大陆标签 ---------- */
.jr-earth-hud {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
}
.jr-hint-line {
  position: absolute;
  bottom: 42px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 12px;
  color: #6c86a4;
  letter-spacing: 0.08em;
  pointer-events: none;
}
.jr-earth-label {
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: 6px 12px;
  border-radius: 10px;
  border: 1px solid rgba(150, 190, 240, 0.28);
  background: rgba(8, 15, 26, 0.5);
  backdrop-filter: blur(6px);
  cursor: pointer;
  pointer-events: auto;
  transition: opacity 0.15s, transform 0.2s, border-color 0.2s, box-shadow 0.2s;
}
.jr-earth-label:hover {
  border-color: var(--ac);
  box-shadow: 0 0 22px color-mix(in srgb, var(--ac) 45%, transparent);
  transform: translate(-50%, -50%) scale(1.06);
}
.jr-earth-name {
  font-size: 13px;
  font-weight: 600;
  color: #eaf4ff;
}
.jr-earth-en {
  font-size: 9px;
  letter-spacing: 0.16em;
  color: #7d93ad;
}
.jr-earth-ping {
  position: absolute;
  left: 50%;
  top: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ac);
  transform: translate(-50%, -14px);
  box-shadow: 0 0 10px var(--ac);
}

/* ---------- 地球上的人物浮标 ---------- */
.jr-lines {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.jr-lines line {
  stroke: rgba(255, 210, 120, 0.5);
  stroke-width: 1;
  stroke-dasharray: 2 4;
}
.jr-figure-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px 3px 5px;
  border-radius: 999px;
  border: 1px solid rgba(255, 208, 120, 0.32);
  background: rgba(28, 21, 9, 0.58);
  backdrop-filter: blur(5px);
  color: #ffe6ad;
  cursor: pointer;
  pointer-events: auto;
  white-space: nowrap;
  transition: opacity 0.15s, transform 0.2s, box-shadow 0.2s, border-color 0.2s;
}
.jr-figure-pin:hover,
.jr-figure-pin.on {
  border-color: rgba(255, 216, 130, 0.95);
  box-shadow: 0 0 22px rgba(255, 200, 90, 0.55);
  transform: translate(-50%, -50%) scale(1.1);
  z-index: 2;
}
.jr-pin-icon {
  font-size: 12px;
  line-height: 1;
  filter: drop-shadow(0 1px 4px rgba(255, 190, 80, 0.5));
}
.jr-pin-name {
  font-size: 10.5px;
  letter-spacing: 0.04em;
}

/* ---------- 大陆 / 生态 层 ---------- */
.jr-layer-hud {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
}
.jr-layer-head {
  position: absolute;
  left: 50%;
  top: 90px;
  transform: translateX(-50%);
  text-align: center;
  max-width: 440px;
  transition: opacity 0.25s;
}
.jr-layer-head.dim {
  opacity: 0;
}
.jr-layer-en {
  font-size: 10.5px;
  letter-spacing: 0.24em;
  color: #5c7a9e;
}
.jr-layer-head h2 {
  margin: 6px 0 8px;
  font-size: 22px;
  font-weight: 600;
}
.jr-layer-head p {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: #9fb4cd;
}
.jr-orbit {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.jr-node {
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  width: 132px;
  padding: 14px 10px 12px;
  border-radius: 14px;
  border: 1px solid rgba(120, 160, 210, 0.22);
  background: rgba(9, 16, 28, 0.66);
  backdrop-filter: blur(10px);
  cursor: pointer;
  pointer-events: auto;
  transition: all 0.22s;
}
.jr-node:hover {
  border-color: var(--ac);
  transform: translate(-50%, -50%) translateY(-4px);
  box-shadow: 0 16px 44px rgba(0, 0, 0, 0.45), 0 0 24px color-mix(in srgb, var(--ac) 40%, transparent);
}
.jr-node-icon {
  font-size: 26px;
  line-height: 1;
  filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.5));
}
.jr-node-name {
  font-size: 13.5px;
  font-weight: 600;
  color: #eaf4ff;
}
.jr-node-en {
  font-size: 8.5px;
  letter-spacing: 0.14em;
  color: #6c86a4;
  text-align: center;
}
.jr-node.animal {
  width: 120px;
}

/* ---------- 大陆层：营地里的实体标签 ---------- */
.jr-camp-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.jr-camp-label {
  position: absolute;
  transform: translate(-50%, calc(-100% - 10px));
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px 5px 9px;
  border-radius: 999px;
  border: 1px solid rgba(150, 190, 240, 0.26);
  background: rgba(6, 11, 20, 0.74);
  backdrop-filter: blur(8px);
  color: #e6f0ff;
  cursor: pointer;
  pointer-events: auto;
  white-space: nowrap;
  z-index: 2;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.42);
  transition: transform 0.18s, border-color 0.18s, box-shadow 0.18s, background 0.18s;
}
/* 指向实体的小尖 */
.jr-camp-label::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -5px;
  width: 8px;
  height: 8px;
  transform: translateX(-50%) rotate(45deg);
  background: rgba(6, 11, 20, 0.74);
  border-right: 1px solid rgba(150, 190, 240, 0.26);
  border-bottom: 1px solid rgba(150, 190, 240, 0.26);
}
.jr-camp-label:hover,
.jr-camp-label.on {
  transform: translate(-50%, calc(-100% - 15px));
  border-color: var(--ac);
  background: rgba(12, 20, 34, 0.92);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.5), 0 0 22px var(--ac);
}
.jr-camp-icon {
  font-size: 13px;
  line-height: 1;
}
.jr-camp-name {
  font-size: 12.5px;
  font-weight: 600;
  color: #f2f7ff;
}
.jr-camp-en {
  font-size: 8.5px;
  letter-spacing: 0.14em;
  color: var(--ac);
  opacity: 0.9;
}
/* 动物 / 人物 / 城市的标签放中间，默认只留中文，避免压住身后的碑 */
.jr-camp-label.animal .jr-camp-en,
.jr-camp-label.figure .jr-camp-en,
.jr-camp-label.city .jr-camp-en {
  display: none;
}
.jr-camp-label.animal:hover .jr-camp-en,
.jr-camp-label.figure:hover .jr-camp-en,
.jr-camp-label.city:hover .jr-camp-en,
.jr-camp-label.animal.on .jr-camp-en,
.jr-camp-label.figure.on .jr-camp-en,
.jr-camp-label.city.on .jr-camp-en {
  display: inline;
}

/* 底部说明：这一层能点什么 */
.jr-camp-tip {
  position: absolute;
  left: 50%;
  bottom: 84px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 16px;
  border-radius: 999px;
  border: 1px solid rgba(120, 160, 210, 0.18);
  background: rgba(6, 10, 18, 0.6);
  backdrop-filter: blur(10px);
  font-size: 11.5px;
  color: #93a9c2;
  white-space: nowrap;
  pointer-events: none;
}
.jr-camp-tip b {
  color: #dce9fa;
  font-weight: 600;
}
.jr-tip-sep {
  color: #4a5f78;
}

/* ---------- 知识之碑：八个模块导航与详情卡 ---------- */
.jr-stele-hint {
  margin-top: 12px;
  font-size: 11px;
  letter-spacing: 0.12em;
  color: rgba(169, 196, 182, 0.85);
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.7);
}

.jr-stele-nav {
  position: absolute;
  left: 50%;
  bottom: 20px;
  transform: translateX(-50%);
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 96vw;
  pointer-events: auto;
  z-index: 5;
}

.jr-stele-btn {
  background: rgba(16, 18, 26, 0.66);
  color: #f2efe8;
  cursor: pointer;
  font-size: 14px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-bottom: 3px solid var(--c);
  border-radius: 10px;
  padding: 8px 14px;
  backdrop-filter: blur(6px);
  transition: transform 0.2s, background 0.2s, color 0.2s;
}

.jr-stele-btn:hover {
  transform: translateY(-3px);
}

.jr-stele-btn.active {
  background: var(--c);
  color: #111;
}

.jr-stele-info {
  position: absolute;
  z-index: 7;
  right: 28px;
  top: 50%;
  width: 300px;
  padding: 26px 24px 22px;
  border-radius: 16px;
  background: rgba(16, 18, 26, 0.82);
  backdrop-filter: blur(10px);
  border: 1px solid var(--c);
  box-shadow: 0 0 30px color-mix(in srgb, var(--c) 35%, transparent);
  color: #f4efe6;
  pointer-events: auto;
  animation: jr-stele-in 0.28s ease-out both;
}

@keyframes jr-stele-in {
  from {
    opacity: 0;
    transform: translateY(calc(-50% + 20px));
  }
  to {
    opacity: 1;
    transform: translateY(-50%);
  }
}

.jr-stele-close {
  position: absolute;
  right: 12px;
  top: 8px;
  border: 0;
  background: none;
  color: #ccc;
  font-size: 22px;
  cursor: pointer;
}

.jr-stele-info-icon {
  font-size: 42px;
  line-height: 1;
}

.jr-stele-info h2 {
  margin-top: 6px;
  font-family: "Noto Serif SC", "Songti SC", STSong, serif;
  font-size: 30px;
  color: var(--c);
}

.jr-stele-info-en {
  margin-top: 2px;
  font-size: 12px;
  letter-spacing: 0.3em;
  opacity: 0.6;
}

.jr-stele-info p {
  margin-top: 14px;
  line-height: 1.85;
  font-size: 14px;
  opacity: 0.92;
}

.jr-stele-tags span {
  display: inline-block;
  margin: 12px 6px 0 0;
  padding: 4px 10px;
  border-radius: 20px;
  border: 1px solid var(--c);
  color: var(--c);
  font-size: 12px;
}

.jr-stele-enter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin-top: 18px;
  padding: 10px 14px;
  border: 1px solid var(--c);
  border-radius: 10px;
  background: var(--c);
  color: #111;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: filter 0.2s, transform 0.2s;
}

.jr-stele-enter:hover {
  filter: brightness(1.12);
  transform: translateY(-1px);
}

.jr-stele-children {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 16px;
}

.jr-stele-child {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.04);
  color: #eef2ff;
  text-align: left;
  font: inherit;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}

.jr-stele-child:hover {
  border-color: var(--c);
  background: rgba(255, 255, 255, 0.09);
}

.jr-child-icon {
  width: 26px;
  font-size: 18px;
  text-align: center;
  flex-shrink: 0;
}

.jr-child-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}

.jr-child-text b {
  font-size: 13px;
}

.jr-child-text small {
  overflow: hidden;
  color: rgba(238, 242, 255, 0.6);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.jr-child-arrow {
  color: var(--c);
  font-size: 16px;
}

/* ---------- 人物卡 ---------- */
.jr-figure-card {
  position: absolute;
  z-index: 6;
  left: 28px;
  bottom: 96px;
  width: min(330px, calc(100vw - 48px));
  padding: 20px 22px 18px;
  border-radius: 16px;
  border: 1px solid rgba(255, 208, 120, 0.28);
  background: rgba(13, 12, 9, 0.8);
  backdrop-filter: blur(16px);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.6);
  color: #f6ead2;
  pointer-events: auto;
  animation: jr-fig-in 0.26s ease-out both;
}
@keyframes jr-fig-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.jr-figure-close {
  position: absolute;
  right: 12px;
  top: 10px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px solid rgba(255, 210, 120, 0.22);
  background: transparent;
  color: #a6936e;
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
  transition: all 0.2s;
}
.jr-figure-close:hover {
  color: #ffe6ad;
  border-color: rgba(255, 210, 120, 0.6);
}
.jr-figure-icon {
  font-size: 30px;
  line-height: 1;
  filter: drop-shadow(0 4px 16px rgba(255, 190, 80, 0.45));
}
.jr-figure-en {
  margin-top: 10px;
  font-size: 9.5px;
  letter-spacing: 0.2em;
  color: #8a7a58;
}
.jr-figure-card h3 {
  margin: 4px 0 3px;
  font-size: 21px;
  font-weight: 600;
  color: #fff6e2;
}
.jr-figure-field {
  font-size: 11px;
  color: #c9a968;
  letter-spacing: 0.04em;
}
.jr-figure-card p {
  margin: 12px 0 16px;
  font-size: 12.5px;
  line-height: 1.7;
  color: #c8bda4;
}
.jr-figure-go {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 16px;
  border-radius: 999px;
  border: 1px solid rgba(255, 210, 120, 0.5);
  background: linear-gradient(120deg, rgba(255, 210, 120, 0.18), rgba(255, 170, 60, 0.12));
  color: #ffe9b8;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.22s;
}
.jr-figure-go:hover {
  background: linear-gradient(120deg, rgba(255, 210, 120, 0.3), rgba(255, 170, 60, 0.2));
  box-shadow: 0 0 24px rgba(255, 200, 90, 0.36);
  transform: translateY(-1px);
}
.jr-figure-go-arrow {
  font-size: 14px;
}

/* 动物卡：换成青蓝调，和金色的人物卡区分开 */
.jr-figure-card.beast {
  border-color: rgba(120, 210, 255, 0.28);
  background: rgba(8, 14, 22, 0.84);
  color: #e6f4ff;
}
.jr-figure-card.beast .jr-figure-en {
  color: #6f92a8;
}
.jr-figure-card.beast h3 {
  color: #f0f9ff;
}
.jr-figure-card.beast .jr-figure-field {
  color: #7fc8e6;
  font-style: italic;
}
.jr-figure-card.beast p {
  color: #b6cadb;
}
.jr-figure-card.beast .jr-figure-close {
  border-color: rgba(120, 210, 255, 0.22);
  color: #6f92a8;
}
.jr-figure-alt {
  display: block;
  margin-top: 10px;
  padding: 0;
  border: none;
  background: none;
  color: #7fb6d6;
  font-size: 11.5px;
  cursor: pointer;
  transition: color 0.2s;
}
.jr-figure-alt:hover {
  color: #b6e2ff;
}

@media (max-width: 720px) {
  .jr-figure-card {
    left: 14px;
    right: 14px;
    bottom: 14px;
    width: auto;
  }
  .jr-camp-tip {
    display: none;
  }
  .jr-stele-nav {
    gap: 6px;
    bottom: 10px;
  }
  .jr-stele-btn {
    font-size: 12px;
    padding: 6px 9px;
  }
  .jr-stele-info {
    top: auto;
    bottom: 112px;
    left: 12px;
    right: 12px;
    width: auto;
    transform: none;
    animation: none;
    padding: 18px;
  }
  .jr-camp-en {
    display: none;
  }
  .jr-controls {
    top: 12px;
    right: 12px;
  }
  .jr-ctrl-text {
    display: none;
  }
}

/* ---------- 动物层 ---------- */
.jr-animal-hud {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
}
.jr-animal-emoji {
  position: absolute;
  left: 50%;
  top: 42%;
  transform: translate(-50%, -50%);
  font-size: 132px;
  filter: drop-shadow(0 18px 60px rgba(80, 200, 255, 0.35));
  animation: jr-float 5s ease-in-out infinite;
}
@keyframes jr-float {
  0%, 100% { transform: translate(-50%, -50%) translateY(0); }
  50% { transform: translate(-50%, -50%) translateY(-14px); }
}
.jr-animal-card {
  position: absolute;
  right: 40px;
  top: 50%;
  transform: translateY(-50%);
  width: 320px;
  padding: 22px 24px;
  border-radius: 16px;
  background: rgba(9, 16, 28, 0.72);
  border: 1px solid rgba(120, 160, 210, 0.22);
  backdrop-filter: blur(14px);
  pointer-events: auto;
}
.jr-animal-en {
  font-size: 10px;
  letter-spacing: 0.2em;
  color: #5c7a9e;
}
.jr-animal-card h2 {
  margin: 5px 0 2px;
  font-size: 24px;
  font-weight: 600;
}
.jr-animal-latin {
  font-size: 11.5px;
  font-style: italic;
  color: #6c86a4;
  margin-bottom: 10px;
}
.jr-animal-card p {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.7;
  color: #a9bdd6;
}
.jr-anatomy-title {
  font-size: 11px;
  letter-spacing: 0.1em;
  color: #7dffe8;
  margin-bottom: 10px;
}
.jr-anatomy {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.jr-anatomy-btn {
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-rows: auto auto;
  column-gap: 10px;
  text-align: left;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid rgba(120, 160, 210, 0.2);
  background: rgba(20, 32, 50, 0.6);
  cursor: pointer;
  transition: all 0.2s;
}
.jr-anatomy-btn:hover {
  border-color: rgba(125, 255, 232, 0.5);
  background: rgba(30, 48, 70, 0.75);
}
.jr-anatomy-label {
  grid-row: 1 / 3;
  align-self: center;
  font-size: 14px;
  font-weight: 600;
  color: #b8fff2;
  padding-right: 10px;
  border-right: 1px solid rgba(120, 160, 210, 0.2);
}
.jr-anatomy-part {
  font-size: 11px;
  color: #8fa6c2;
}
.jr-anatomy-note {
  font-size: 10.5px;
  color: #62788f;
  line-height: 1.4;
}

/* ---------- 黑场 ---------- */
.jr-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  background: #02030a;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.42s ease;
}
.jr-overlay.on {
  opacity: 1;
  pointer-events: auto;
}

@media (max-width: 760px) {
  .jr-top { top: 66px; left: 16px; max-width: 60vw; }
  .jr-top h1 { font-size: 20px; }
  .jr-stages { display: none; }
  .jr-animal-card { right: 12px; left: 12px; width: auto; top: auto; bottom: 16px; transform: none; max-height: 46vh; overflow: auto; }
  .jr-animal-emoji { top: 30%; font-size: 96px; }
  .jr-node { width: 108px; padding: 10px 6px; }
  .jr-layer-head { top: 70px; max-width: 90vw; }
}
</style>
