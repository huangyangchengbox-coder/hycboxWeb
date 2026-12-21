<template>
  <div class="home-globe" :class="{ 'in-space': inSpace }">
    <WorldMenu />
    <canvas ref="canvasRef" class="earth-canvas" :class="{ hidden: inSpace }"></canvas>
    <div ref="hudRef" class="hud-container" :class="{ hidden: inSpace }"></div>

    <canvas ref="spaceCanvasRef" class="space-canvas" :class="{ active: inSpace }"></canvas>
    <div class="space-hud" :class="{ active: inSpace && !insideTarget }">
      <div
        v-for="lab in spaceLabels"
        :key="lab.id"
        class="galaxy-label"
        :class="{ clickable: lab.clickable }"
        :style="{
          transform: `translate3d(${lab.x}px, ${lab.y}px, 0) translate(14px, -50%)`,
          opacity: lab.opacity
        }"
        @click.stop="onLabelClick(lab)"
      >
        <div class="galaxy-name">{{ lab.name }}</div>
        <div class="galaxy-meta">
          <span>{{ lab.sub }}</span>
          <span class="dot">·</span>
          <span>{{ lab.distText }}</span>
        </div>
        <div v-if="lab.clickable" class="galaxy-hint">
          {{ lab.kind === 'blackhole' ? '点击坠入' : '点击进入' }}
        </div>
      </div>
    </div>

    <div
      class="earth-moon-hud"
      :class="{ active: !inSpace && !onMoon && loaderDone }"
    >
      <div
        v-for="lab in moonLabels"
        :key="lab.id"
        class="galaxy-label clickable"
        :style="{
          transform: `translate3d(${lab.x}px, ${lab.y}px, 0) translate(14px, -50%)`,
          opacity: lab.opacity
        }"
        @click.stop="enterMoon"
      >
        <div class="galaxy-name">{{ lab.name }}</div>
        <div class="galaxy-meta">
          <span>{{ lab.sub }}</span>
        </div>
        <div class="galaxy-hint">点击进入</div>
      </div>
    </div>

    <!-- 大洲 / 大洋热点：点击直接进动物世界对应园区 -->
    <div
      class="earth-region-hud"
      :class="{ active: !inSpace && !onMoon && loaderDone }"
    >
      <a
        v-for="lab in continentLabels"
        :key="lab.id"
        class="region-label"
        :class="{
          dim: lab.opacity < 0.12,
          busy: pendingRegion === lab.habitatId
        }"
        :href="regionHref(lab.habitatId)"
        :style="{
          transform: `translate3d(${lab.x}px, ${lab.y}px, 0) translate(-50%, -50%)`,
          opacity: lab.opacity
        }"
        :title="`进入动物世界 · ${lab.name}`"
        @click="onRegionClick($event, lab)"
      >
        <span class="region-pin"></span>
        <span class="region-text">{{ lab.name }}</span>
        <span class="region-go">{{ pendingRegion === lab.habitatId ? '…' : '›' }}</span>
      </a>
    </div>

    <div v-if="onMoon" class="bh-overlay">
      <div class="bh-overlay-title">{{ moonMeta?.name || '月球' }}</div>
      <div class="bh-overlay-sub">{{ moonMeta?.note || '月球近景环视' }}</div>
      <div class="moon-next">
        <span v-if="moonCountdown > 0" class="moon-countdown">
          {{ moonCountdown }} 秒后进入「穿越时空」最终菜单
        </span>
        <span v-else class="moon-countdown">正在进入「穿越时空」…</span>
        <div class="moon-next-btns">
          <button type="button" class="space-btn" @click="goPortalFromMoon">立即进入 ›</button>
          <button type="button" class="space-btn back" @click="leaveMoon">留在月球</button>
        </div>
      </div>
    </div>

    <div v-if="insideTarget" class="bh-overlay">
      <div class="bh-overlay-title">{{ divingTarget?.name || '目标' }}</div>
      <div class="bh-overlay-sub">
        {{
          insideKind === 'blackhole'
            ? `已进入视界示意区域 · ${divingTarget?.type || ''}`
            : `已进入星云示意内部 · ${divingTarget?.type || ''} ${divingTarget?.nameEn || ''}`
        }}
      </div>
      <button type="button" class="space-btn back" @click="exitInside">
        {{ insideKind === 'blackhole' ? '离开黑洞' : '离开星云' }}
      </button>
    </div>

    <div ref="loaderRef" class="loader" :class="{ done: loaderDone }">
      <div class="loader-bg-glow"></div>
      <div class="loader-grid"></div>
      <div class="loader-content">
        <div class="spinner-outer"></div>
        <div class="spinner-inner"></div>
        <div class="loader-counter">
          <span class="loader-percent">
            <span ref="progressValRef">0</span>
            <span class="loader-percent-symbol">%</span>
          </span>
        </div>
        <div class="loader-title">System Boot</div>
        <div ref="messageValRef" class="loader-message">Initializing WebGPU Renderer</div>
        <div class="loader-bar-bg">
          <div ref="progressBarRef" class="loader-bar-fill"></div>
        </div>
      </div>
    </div>

    <div class="home-chrome" :class="{ space: inSpace }">
      <div class="home-brand">
        <span class="home-logo">hyc</span>
        <div>
          <div class="home-title">hycBox</div>
          <div class="home-sub">
            {{
              onMoon
                ? '月球近景 · 拖拽环视月表'
                : insideKind === 'blackhole'
                  ? '黑洞内部示意 · 时空拉伸特效'
                  : insideKind === 'galaxy'
                    ? '星云内部示意 · 拖拽环视轮廓'
                    : spaceMode === 'blackholes'
                      ? '黑洞模式 · 点击黑洞坠入 · 拖拽环视'
                      : inSpace
                        ? '太空模式 · 点击星云进入 · 拖拽环视'
                        : '地球主页 · 点击月球进入 · 拖拽旋转'
            }}
          </div>
        </div>
      </div>
      <WeatherWidget />
      <router-link
        v-if="!inSpace"
        :to="isLoggedIn ? '/cockpit' : '/login'"
        class="home-login"
      >
        {{ isLoggedIn ? '管理' : '登录' }}
      </router-link>
      <p v-if="error" class="home-error">{{ error }}</p>
    </div>

    <div v-if="loaderDone && !error" class="bottom-bar">
      <template v-if="!inSpace && !onMoon">
        <div class="btn-row">
          <router-link :to="{ path: '/portal', query: { final: '1' } }" class="space-btn portal-entry">🌌 穿越时空</router-link>
          <button type="button" class="space-btn moon-entry" @click="enterMoon">🌙 月球</button>
          <button type="button" class="space-btn" @click="enterSpace">进入太空</button>
          <router-link to="/anime-menu" class="space-btn anime-nav-entry">🎬 动效导航</router-link>
        </div>
      </template>
      <template v-else-if="inSpace && !insideTarget">
        <div class="btn-row">
          <button
            v-if="spaceMode === 'galaxies'"
            type="button"
            class="space-btn"
            @click="enterBlackholes"
          >
            黑洞
          </button>
          <button
            v-else
            type="button"
            class="space-btn back"
            @click="backToGalaxies"
          >
            返回星云
          </button>
          <button type="button" class="space-btn back" @click="leaveSpace">返回地球</button>
        </div>
        <p class="space-tip">
          {{
            spaceMode === 'blackholes'
              ? '点击黑洞或标签滑入视界 · 布局为示意'
              : '点击星云或标签进入内部 · 轮廓按经典形态示意'
          }}
        </p>
      </template>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import WorldMenu from '../components/WorldMenu.vue'
import WeatherWidget from '../components/WeatherWidget.vue'
import { getToken } from '../api/auth'
import { mountGlobeApp } from '../globe/bootstrap.js'
import { SpaceScene } from '../globe/SpaceScene.js'

const canvasRef = ref(null)
const spaceCanvasRef = ref(null)
const hudRef = ref(null)
const loaderRef = ref(null)
const progressValRef = ref(null)
const messageValRef = ref(null)
const progressBarRef = ref(null)
const loaderDone = ref(false)
const error = ref('')
const inSpace = ref(false)
const spaceMode = ref('galaxies')
const spaceLabels = ref([])
const insideTarget = ref(false)
const insideKind = ref(null)
const divingTarget = ref(null)
const onMoon = ref(false)
const moonMeta = ref(null)
const moonLabels = ref([])
const continentLabels = ref([])
const moonCountdown = ref(0)
const pendingRegion = ref('')
const isLoggedIn = ref(!!getToken())

const router = useRouter()

let disposeGlobe = null
let globeApi = null
let spaceScene = null
let moonTimer = null

function regionHref(habitatId) {
  return router.resolve({ path: '/wildlife', query: { region: habitatId } }).href
}

/** 保留普通链接语义：修饰键点击交回浏览器，只有普通左键走 SPA 导航 */
function onRegionClick(event, lab) {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) return
  event.preventDefault()
  enterRegion(lab)
}

/** 点地球上的大洲：进动物世界并直接定位到对应园区 */
async function enterRegion(lab) {
  if (!lab?.habitatId || inSpace.value || onMoon.value || pendingRegion.value) return
  pendingRegion.value = lab.habitatId
  try {
    await router.push({ path: '/wildlife', query: { region: lab.habitatId } })
  } catch {
    // 重复导航（点当前页）会被 reject，忽略即可
  } finally {
    pendingRegion.value = ''
  }
}

function cancelMoonAuto() {
  if (moonTimer) clearInterval(moonTimer)
  moonTimer = null
  moonCountdown.value = 0
}

function goPortalFromMoon() {
  cancelMoonAuto()
  router.push({ path: '/portal', query: { final: '1' } })
}

/** 月球近景展示完成后停留几秒，自动进入星门最终菜单（可提前点按钮或取消） */
function startMoonAuto() {
  cancelMoonAuto()
  moonCountdown.value = 4
  moonTimer = setInterval(() => {
    moonCountdown.value -= 1
    if (moonCountdown.value <= 0) goPortalFromMoon()
  }, 1000)
}

async function enterSpace() {
  if (inSpace.value || onMoon.value || !spaceCanvasRef.value) return
  if (onMoon.value) leaveMoon()
  inSpace.value = true
  // 地球画布即将隐藏：暂停地球引擎，避免与太空场景两套 WebGL 同时满帧渲染
  globeApi?.pause?.()
  spaceMode.value = 'galaxies'
  insideTarget.value = false
  insideKind.value = null
  divingTarget.value = null
  await nextTick()
  if (spaceScene) {
    spaceScene.dispose()
    spaceScene = null
  }
  spaceScene = new SpaceScene(spaceCanvasRef.value, {
    onLabelsUpdate: (labels) => {
      spaceLabels.value = labels
    },
    onModeChange: (mode) => {
      spaceMode.value = mode
    },
    onDiveChange: (_diving, meta, phase, kind) => {
      if (phase === 'start') {
        divingTarget.value = meta
        insideKind.value = kind
        insideTarget.value = false
      } else if (phase === 'inside') {
        divingTarget.value = meta
        insideKind.value = kind
        insideTarget.value = true
      } else {
        insideTarget.value = false
        insideKind.value = null
        divingTarget.value = null
      }
    }
  })
  spaceScene.init()
}

function enterMoon() {
  if (inSpace.value || onMoon.value) return
  globeApi?.enterMoon?.()
}

function leaveMoon() {
  cancelMoonAuto()
  globeApi?.exitMoon?.(false)
  onMoon.value = false
  moonMeta.value = null
}

function enterBlackholes() {
  spaceScene?.setMode('blackholes')
}

function backToGalaxies() {
  spaceScene?.setMode('galaxies')
}

function onLabelClick(lab) {
  if (!lab?.clickable) return
  if (lab.kind === 'blackhole') spaceScene?.enterBlackholeById(lab.id)
  else if (lab.kind === 'galaxy') spaceScene?.enterGalaxyById(lab.id)
}

function exitInside() {
  spaceScene?.exitInside(false)
  insideTarget.value = false
  insideKind.value = null
  divingTarget.value = null
}

function leaveSpace() {
  inSpace.value = false
  // 回到地球画布：先恢复地球引擎渲染，再释放太空场景
  globeApi?.resume?.()
  spaceMode.value = 'galaxies'
  spaceLabels.value = []
  insideTarget.value = false
  insideKind.value = null
  divingTarget.value = null
  if (spaceScene) {
    spaceScene.dispose()
    spaceScene = null
  }
}

onMounted(async () => {
  await nextTick()
  try {
    globeApi = mountGlobeApp({
      canvas: canvasRef.value,
      hudContainer: hudRef.value,
      loaderEl: loaderRef.value,
      progressValEl: progressValRef.value,
      messageValEl: messageValRef.value,
      progressBarEl: progressBarRef.value,
      onEarthLabels: (locations) => {
        const all = locations || []
        moonLabels.value = all.filter((l) => l.kind === 'moon')
        continentLabels.value = all.filter((l) => l.kind === 'continent' && l.visible)
      },
      onMoonChange: (phase, meta) => {
        if (phase === 'start') {
          cancelMoonAuto()
          moonMeta.value = meta
          onMoon.value = false
        } else if (phase === 'inside') {
          // 月球飞入完成，才开始倒计时，保证「展示完成」再进星门
          moonMeta.value = meta
          onMoon.value = true
          startMoonAuto()
        } else {
          cancelMoonAuto()
          onMoon.value = false
          moonMeta.value = null
        }
      }
    })
    disposeGlobe = globeApi.dispose
    const el = loaderRef.value
    if (el) {
      const obs = new MutationObserver(() => {
        if (el.style.display === 'none' || el.style.opacity === '0') {
          loaderDone.value = true
          obs.disconnect()
        }
      })
      obs.observe(el, { attributes: true, attributeFilter: ['style'] })
    }
  } catch (e) {
    console.error(e)
    error.value = e?.message || '地球引擎初始化失败'
    loaderDone.value = true
  }
})

onUnmounted(() => {
  leaveSpace()
  leaveMoon()
  disposeGlobe?.()
  disposeGlobe = null
  globeApi = null
})
</script>

<style scoped>
.home-globe {
  --wm-h: 62px;
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 100vh;
  overflow: hidden;
  background: #0a0a0a;
  color: #fff;
}

.earth-canvas,
.space-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
}

.earth-canvas.hidden {
  visibility: hidden;
  pointer-events: none;
}

.space-canvas {
  opacity: 0;
  pointer-events: none;
  z-index: 5;
}

.space-canvas.active {
  opacity: 1;
  pointer-events: auto;
}

.hud-container {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 20;
}

.hud-container.hidden {
  display: none;
}

.earth-moon-hud {
  position: absolute;
  inset: 0;
  z-index: 22;
  pointer-events: none;
  opacity: 0;
}

.earth-moon-hud.active {
  opacity: 1;
}

/* ---------- 地球上的大洲 / 大洋热点 ---------- */
.earth-region-hud {
  position: absolute;
  inset: 0;
  z-index: 23;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.25s;
}

.earth-region-hud.active {
  opacity: 1;
}

.region-label {
  position: absolute;
  left: 0;
  top: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px 5px 8px;
  border-radius: 999px;
  border: 1px solid rgba(180, 220, 255, 0.55);
  background: rgba(6, 18, 36, 0.72);
  backdrop-filter: blur(6px);
  color: #eaf4ff;
  font: inherit;
  font-size: 12px;
  letter-spacing: 0.08em;
  white-space: nowrap;
  cursor: pointer;
  pointer-events: auto;
  transition: background 0.15s, border-color 0.15s, box-shadow 0.15s;
}

.region-label:hover {
  background: rgba(40, 90, 160, 0.86);
  border-color: #cfe6ff;
  box-shadow: 0 0 18px rgba(120, 190, 255, 0.45);
}

.region-label.dim {
  pointer-events: none;
}

/* 懒加载动物世界时，标签上给一个可见的等待反馈 */
.region-label.busy {
  background: rgba(120, 90, 20, 0.7);
  border-color: rgba(255, 209, 102, 0.9);
  box-shadow: 0 0 16px rgba(255, 209, 102, 0.4);
}

.region-label.busy .region-pin {
  animation: region-pulse 0.7s ease-in-out infinite alternate;
}

@keyframes region-pulse {
  from { opacity: 0.35; transform: scale(0.75); }
  to { opacity: 1; transform: scale(1.3); }
}

.region-pin {
  width: 6px;
  height: 6px;
  flex: none;
  border-radius: 50%;
  background: #ffd166;
  box-shadow: 0 0 8px #ffd166;
}

.region-text {
  line-height: 1;
}

.region-go {
  font-size: 15px;
  line-height: 0.8;
  color: rgba(255, 209, 102, 0.9);
}

/* ---------- 月球展示完成后的去向提示 ---------- */
.moon-next {
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  margin-top: 0.9rem;
}

.moon-countdown {
  font-size: 12px;
  letter-spacing: 0.1em;
  color: rgba(235, 245, 255, 0.82);
  text-shadow: 0 0 12px rgba(120, 180, 255, 0.6);
}

.moon-next-btns {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
  justify-content: center;
}

.space-hud {
  position: absolute;
  inset: 0;
  z-index: 22;
  pointer-events: none;
  opacity: 0;
}

.space-hud.active {
  opacity: 1;
}

.galaxy-label {
  position: absolute;
  left: 0;
  top: 0;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.galaxy-name {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.88);
}

.galaxy-meta {
  margin-top: 2px;
  font-size: 9px;
  color: rgba(255, 255, 255, 0.4);
  display: flex;
  align-items: center;
  gap: 6px;
}

.galaxy-label.clickable {
  pointer-events: auto;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.25);
}

.galaxy-label.clickable:hover {
  background: rgba(120, 180, 255, 0.18);
}

.galaxy-hint {
  margin-top: 3px;
  font-size: 9px;
  letter-spacing: 0.12em;
  color: rgba(255, 180, 120, 0.75);
}

.btn-row {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  justify-content: center;
  pointer-events: auto;
}

.bh-overlay {
  position: absolute;
  inset: 0;
  z-index: 36;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding-bottom: calc(2rem + env(safe-area-inset-bottom));
  pointer-events: none;
  background: radial-gradient(ellipse at center, transparent 20%, rgba(0, 0, 0, 0.55) 100%);
}

.bh-overlay-title {
  font-size: 1.1rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgba(255, 220, 180, 0.9);
  margin-bottom: 0.35rem;
}

.bh-overlay-sub {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.45);
  margin-bottom: 1rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.bh-overlay .space-btn {
  pointer-events: auto;
}

.home-chrome {
  position: absolute;
  z-index: 30;
  left: 0;
  right: 0;
  /* 顶部导航条比 48px 高（会换行），这里按实际高度让开，避免遮住品牌区 */
  top: var(--wm-h);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.5rem;
  pointer-events: none;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.55), transparent 85%);
}

.home-brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  pointer-events: auto;
}

.home-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 8px;
  background: #0d9488;
  color: #fff;
  font-size: 0.7rem;
  font-weight: 700;
}

.home-title {
  font-weight: 700;
  letter-spacing: 0.04em;
}

.home-sub {
  margin-top: 0.15rem;
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.45);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.home-login {
  flex-shrink: 0;
  padding: 0.5rem 1.1rem;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: #fff;
  background: rgba(13, 148, 136, 0.55);
  border: 1px solid rgba(45, 212, 191, 0.55);
  pointer-events: auto;
  z-index: 40;
}

.home-login:hover {
  background: rgba(13, 148, 136, 0.8);
  border-color: rgba(45, 212, 191, 0.85);
}

.home-error {
  position: absolute;
  left: 1.5rem;
  bottom: -2.5rem;
  color: #fecaca;
  font-size: 0.85rem;
  pointer-events: auto;
}

.bottom-bar {
  position: absolute;
  z-index: 35;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1.25rem 1.5rem calc(1.25rem + env(safe-area-inset-bottom));
  background: linear-gradient(0deg, rgba(0, 0, 0, 0.72), transparent 90%);
  pointer-events: none;
}

a.space-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  box-sizing: border-box;
}

.space-btn {
  pointer-events: auto;
  min-width: 10rem;
  padding: 0.7rem 1.6rem;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  font-size: 0.9rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  cursor: pointer;
  backdrop-filter: blur(8px);
  transition: background 0.2s, border-color 0.2s, transform 0.15s;
}

.space-btn:hover {
  background: rgba(13, 148, 136, 0.35);
  border-color: rgba(45, 212, 191, 0.55);
  transform: translateY(-1px);
}

.space-btn.back {
  background: rgba(15, 23, 42, 0.55);
}

.space-btn.moon-entry {
  background: linear-gradient(120deg, rgba(185, 204, 255, 0.16), rgba(120, 150, 220, 0.12));
  border-color: rgba(185, 204, 255, 0.5);
  color: #e6eeff;
}

.space-btn.moon-entry:hover {
  background: linear-gradient(120deg, rgba(185, 204, 255, 0.3), rgba(120, 150, 220, 0.24));
  border-color: rgba(200, 218, 255, 0.85);
  box-shadow: 0 0 24px rgba(170, 195, 255, 0.3);
}

.space-btn.anime-nav-entry {
  background: linear-gradient(120deg, rgba(255, 155, 210, 0.2), rgba(255, 217, 138, 0.16));
  border-color: rgba(255, 170, 220, 0.55);
  color: #ffd6f2;
}

.space-btn.anime-nav-entry:hover {
  background: linear-gradient(120deg, rgba(255, 155, 210, 0.36), rgba(255, 217, 138, 0.3));
  border-color: rgba(255, 190, 230, 0.9);
  box-shadow: 0 0 26px rgba(255, 160, 215, 0.35);
}

.space-btn.journey-entry {
  background: linear-gradient(120deg, rgba(125, 255, 232, 0.18), rgba(90, 150, 255, 0.16));
  border-color: rgba(125, 255, 232, 0.5);
  color: #b8fff2;
}

.space-btn.journey-entry:hover {
  background: linear-gradient(120deg, rgba(125, 255, 232, 0.32), rgba(90, 150, 255, 0.26));
  border-color: rgba(125, 255, 232, 0.85);
  box-shadow: 0 0 26px rgba(125, 255, 232, 0.3);
}

.space-tip {
  margin: 0;
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.35);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

/* Loader */
.loader {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow: hidden;
  background: #000;
  transition: opacity 1.2s ease-in-out, filter 1.2s ease-in-out;
}

.loader.done {
  pointer-events: none;
}

.loader-bg-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at center,
    rgba(15, 23, 42, 0.4) 0%,
    rgba(0, 0, 0, 0.9) 60%,
    #000 100%
  );
}

.loader-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 4rem 4rem;
  mask-image: radial-gradient(ellipse 60% 60% at 50% 50%, #000 70%, transparent 100%);
}

.loader-content {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 10;
}

.spinner-outer,
.spinner-inner {
  position: absolute;
  top: 50%;
  left: 50%;
  border-radius: 9999px;
  transform: translate(-50%, -50%);
}

.spinner-outer {
  width: 8rem;
  height: 8rem;
  margin-top: -4rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-top-color: rgba(255, 255, 255, 0.8);
  border-right-color: rgba(255, 255, 255, 0.3);
  border-bottom-color: transparent;
  border-left-color: transparent;
  animation: spin-cw 8s linear infinite;
}

.spinner-inner {
  width: 10rem;
  height: 10rem;
  margin-top: -4rem;
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-bottom-color: rgba(255, 255, 255, 0.4);
  animation: spin-ccw 12s linear infinite;
}

@keyframes spin-cw {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}

@keyframes spin-ccw {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(-360deg);
  }
}

.loader-counter {
  width: 4rem;
  height: 4rem;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 3rem;
}

.loader-percent {
  font-size: 1.5rem;
  font-weight: 300;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.9);
}

.loader-percent-symbol {
  font-size: 0.875rem;
  color: rgba(255, 255, 255, 0.4);
  margin-left: 0.25rem;
}

.loader-title {
  font-size: 0.75rem;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.3);
  margin-bottom: 0.5rem;
}

.loader-message {
  font-size: 0.75rem;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.8);
  height: 1rem;
}

.loader-bar-bg {
  width: 16rem;
  height: 1px;
  background: rgba(255, 255, 255, 0.1);
  margin-top: 1.5rem;
  position: relative;
  overflow: hidden;
}

.loader-bar-fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: 0%;
  background: rgba(255, 255, 255, 0.8);
  transition: width 0.2s ease-out;
}
</style>

<style>
.beacon-point {
  position: absolute;
  left: 0;
  top: 0;
  transform: translate3d(0, 0, 0) translate(-50%, -50%);
  opacity: 0;
  display: none;
  pointer-events: none;
  z-index: 20;
  width: 2rem;
  height: 2rem;
  align-items: center;
  justify-content: center;
}

.beacon-core {
  position: relative;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  border: 1px solid rgba(0, 0, 0, 0.4);
  background: #fff;
  box-shadow: 0 0 8px rgba(255, 255, 255, 0.7);
  z-index: 20;
}

.beacon-ping {
  position: absolute;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.5);
  background: rgba(255, 255, 255, 0.1);
  animation: ping-anim 3s cubic-bezier(0, 0, 0.2, 1) infinite;
}

.beacon-ring {
  position: absolute;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

@keyframes ping-anim {
  75%,
  100% {
    transform: scale(2);
    opacity: 0;
  }
}

.label-box {
  position: absolute;
  left: 0;
  top: 0;
  opacity: 0;
  display: none;
  pointer-events: none;
  z-index: 20;
  white-space: nowrap;
  user-select: none;
}

.label-align {
  display: flex;
  flex-direction: column;
}

.label-align-start {
  align-items: flex-start;
}

.label-align-end {
  align-items: flex-end;
}

.label-title {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-weight: 700;
  letter-spacing: 0.2em;
  font-size: 11px;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.8);
}

.label-sub {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 9px;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 2px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.label-dot {
  color: rgba(255, 255, 255, 0.2);
}

.lil-gui {
  font-family: monospace !important;
  z-index: 40 !important;
}
</style>
