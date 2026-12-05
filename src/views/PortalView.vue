<template>
  <div class="portal" :class="{ finished, hidden: uiHidden }">
    <canvas ref="canvasRef" class="portal-canvas"></canvas>

    <!-- 进入动画阶段的字幕与进度 -->
    <div v-if="!finished" class="intro-hud">
      <div class="intro-brand">WELCOME TO HYCBOX</div>
      <div class="intro-stage" :key="stage.name">
        <div class="intro-index">{{ String(stageIndex + 1).padStart(2, '0') }} / {{ stageTotal }}</div>
        <h1>{{ stage.name }}</h1>
        <p>{{ stage.desc }}</p>
      </div>
      <div class="intro-bar"><i :style="{ width: progress + '%' }"></i></div>
      <button type="button" class="skip-btn" @click="skipIntro">跳过动画 ›</button>
    </div>

    <!-- 最终画面：右上地球（可旋转选大洲）+ 下方月面 + 左侧插旗宇航员 + 6 面模块旗帜 -->
    <template v-if="finished">
      <header class="portal-top">
        <div class="brand">
          <div class="brand-kicker">HYCBOX · 穿越时空</div>
          <div class="brand-name">从地球到月球</div>
        </div>
        <div class="top-actions">
          <button type="button" class="ghost-btn" @click="replay">重播动画</button>
          <button type="button" class="ghost-btn" @click="uiHidden = !uiHidden">
            {{ uiHidden ? '显示界面' : '隐藏界面' }}
          </button>
          <router-link to="/journey" class="ghost-btn">知识穿越机</router-link>
          <router-link to="/home" class="ghost-btn">地球首页</router-link>
        </div>
      </header>

      <!-- 月面标题（对齐 space_boat_sonnet 的居中标题与提示） -->
      <div class="moon-heading">
        <h2>月球 · 静海基地</h2>
        <p>拂去旗帜上的月尘，点击标识展开该模块的全部页面</p>
      </div>

      <!-- 地球标签：跟随 3D 地球，位于球体下方 -->
      <div
        v-if="earthPos"
        class="earth-label"
        :style="{ left: earthPos.x + 'px', top: (earthPos.y + earthRadius * 1.25) + 'px' }"
      >🌍 地球 · 我们的家园</div>

      <!-- 大洲 / 大洋标签：跟随 3D 地球上的光球，可点击进动物世界 -->
      <button
        v-for="point in visiblePoints"
        :key="point.id"
        type="button"
        class="region-tag"
        :class="{ ocean: point.kind === 'ocean' }"
        :style="{ transform: `translate(${point.x}px, ${point.y}px)` }"
        @click="goRegion(point.id)"
      >
        <span class="tag-dot"></span>{{ point.name }}
      </button>

      <!-- 宇航员由中国国旗换成 Three.js 3D 模型，见 moonFigures.js -->
      <!-- 六面旗帜锚在月面上：旗杆立在月壤里，旗面覆盖月尘，拂尘后露出流转的标识 -->
      <div class="flags">
        <button
          v-for="m in steps"
          :key="m.key"
          type="button"
          class="flag"
          :class="'fp-' + m.key"
          :aria-label="`进入模块：${m.name}`"
          :style="flagStyle(m)"
          @click="goModule(m)"
          @mouseenter="dustBurst(m, $event)"
          @mouseleave="dustStop"
        >
          <span class="flag-art">
            <span class="flag-pole"><i class="pole-ball"></i><i class="pole-foot"></i></span>
            <span class="flag-cloth">
              <span class="cloth-folds"></span>
              <span class="logo-box">
                <span class="logo-content">
                  <span class="logo-icon">{{ m.icon }}</span><span class="logo-text">{{ m.name }}</span>
                </span>
              </span>
              <span class="dust-cover"></span>
            </span>
          </span>
        </button>
      </div>

      <!-- 风吹月尘粒子层 -->
      <canvas ref="windRef" class="wind-canvas"></canvas>

      <div v-if="toast" class="toast">{{ toast }}</div>
    </template>

    <!-- 月尘的不规则掩埋边缘：给旗面上的浮尘用 -->
    <svg width="0" height="0" style="position: absolute" aria-hidden="true">
      <defs>
        <filter id="portal-dust-filter">
          <feTurbulence type="fractalNoise" baseFrequency="0.15" numOctaves="4" result="dustNoise" />
          <feDisplacementMap in="SourceGraphic" in2="dustNoise" scale="14" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PortalScene, INTRO_END, STAGES } from '../portal/PortalScene.js'
import { PORTAL_STEPS } from '../site/modules.js'

const router = useRouter()
const route = useRoute()
const canvasRef = ref(null)
const windRef = ref(null)

const stage = ref({ ...STAGES[0] })
const stageIndex = ref(0)
const stageTotal = STAGES.length
const progress = ref(0)
const finished = ref(false)
const uiHidden = ref(false)
const toast = ref('')
const layout = ref({ points: [] })

const visiblePoints = computed(() => (layout.value.points || []).filter((p) => p.facing && p.z < 1))
const earthPos = computed(() => layout.value.earth || null)
const earthRadius = computed(() => layout.value.earthRadius || 80)
const flagProj = computed(() => layout.value.flags || [])
let basisReady = false

// 用投影像素坐标定位旗帜（scene 锚定到月面世界坐标），没有投影时退回百分比基准
function anchored(m) {
  return flagProj.value.find((f) => f.key === m.key) || null
}

// 窄屏下 3D 出舱模型缩在画面中央，旗帜整体下移插到模型前方，避免压住宇航员
const NARROW_POS = {
  cosmos: { x: 15, y: 76, s: 0.8 },
  life: { x: 28, y: 83, s: 0.88 },
  knowledge: { x: 41, y: 77, s: 0.96 },
  sport: { x: 55, y: 84, s: 1.04 },
  games: { x: 69, y: 78, s: 1.12 },
  lab: { x: 84, y: 85, s: 1.2 }
}
const isNarrow = ref(typeof window !== 'undefined' && window.innerWidth <= 560)

// 六面旗帜沿月面排开；入口定义集中在 site/modules.js，门户只保留视觉样式
const steps = computed(() => PORTAL_STEPS.map((m, i) => {
  const pos = isNarrow.value ? (NARROW_POS[m.key] || m) : m
  return { ...m, ...pos, delay: (i * 0.14).toFixed(2) }
}))

function stepScale(m) {
  return typeof m === 'number' ? m : (m.s ?? (0.75 + (m.y - 78) / 12 * 0.55))
}

// 旗帜定位：优先用 scene 投影出的像素坐标（杆底锚在月面上），否则退回百分比基准
function flagStyle(m) {
  const p = anchored(m)
  return {
    left: p ? p.x + 'px' : m.x + '%',
    top: p ? p.y + 'px' : m.y + '%',
    '--k': (stepScale(m) * (p ? p.scale : 1)).toFixed(2),
    '--c': m.color,
    '--d': m.delay + 's'
  }
}

let scene = null
let toastTimer = null

function showToast(message) {
  toast.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = '' }, 2400)
}

function skipIntro() {
  scene?.skip()
}

function replay() {
  finished.value = false
  stageIndex.value = 0
  progress.value = 0
  basisReady = false // 新场景要重新初始化月面锚点，否则缩放时旗帜退回百分比定位
  if (scene) {
    scene.dispose()
    scene = null
  }
  // 重播必须真正从头播放：不能带上首次进入时的 final=1 直达参数
  requestAnimationFrame(() => mount(false))
}

function goRegion(id) {
  showToast(`正在前往 ${layout.value.points?.find((p) => p.id === id)?.name || '区域'}…`)
  router.push({ path: '/wildlife', query: { region: id } })
}

// 旗帜不再直接跳单一页面：展开该模块的菜单面板，把它的全部分组页面摊开。
// 面板里仍保留「直接进入」按钮，想一步到位的用户不受影响。
function goModule(mod) {
  window.dispatchEvent(new CustomEvent('hyc:open-menu', { detail: { module: mod.key } }))
}

// ---- 拂尘粒子：鼠标悬停旗帜时，旗面上的月尘向下飘落 + 彩色流光 ----
let windCtx = null
let windW = 0
let windH = 0
let windRaf = 0
let activeMod = null
const windParticles = []

function resizeWind() {
  if (!windRef.value) return
  windW = windRef.value.width = window.innerWidth
  windH = windRef.value.height = window.innerHeight
}

class DustParticle {
  constructor(cx, cy, isGlow = false, glowColor = '#fff') {
    // 从旗面范围里随机出生，之后受重力向下飘落
    this.x = cx + (Math.random() - 0.5) * 74
    this.y = cy + (Math.random() - 0.5) * 26
    this.vx = (Math.random() - 0.5) * 1.6
    this.vy = Math.random() * 0.8 + 0.2
    this.size = isGlow ? (Math.random() * 2 + 1) : (Math.random() * 3 + 1.2)
    this.alpha = Math.random() * 0.7 + 0.3
    this.decay = Math.random() * 0.011 + 0.007
    this.isGlow = isGlow
    this.color = isGlow ? glowColor : `rgb(${110 + Math.random() * 30}, ${110 + Math.random() * 30}, ${114 + Math.random() * 30})`
  }
  update() {
    this.x += this.vx
    this.y += this.vy
    this.vx *= 0.99
    this.vy += 0.035 // 重力：月尘向下飘落
    this.alpha -= this.decay
  }
  draw(ctx) {
    if (this.alpha <= 0) return
    ctx.save()
    ctx.globalAlpha = Math.max(0, this.alpha)
    ctx.fillStyle = this.color
    if (this.isGlow) {
      ctx.shadowBlur = 10
      ctx.shadowColor = this.color
    }
    ctx.beginPath()
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

function dustBurst(mod, e) {
  activeMod = mod
  const r = e.currentTarget.getBoundingClientRect()
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  for (let i = 0; i < 52; i += 1) windParticles.push(new DustParticle(cx, cy))
}

function dustStop() { activeMod = null }

function animateWind() {
  windRaf = requestAnimationFrame(animateWind)
  if (!windCtx) return
  windCtx.clearRect(0, 0, windW, windH)

  if (activeMod) {
    const flag = document.querySelector(`.flag.fp-${activeMod.key}`)
    if (flag) {
      const r = flag.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      if (Math.random() > 0.35) windParticles.push(new DustParticle(cx, cy))
      if (Math.random() > 0.55) windParticles.push(new DustParticle(cx, cy, true, activeMod.color))
    }
  }

  for (let i = windParticles.length - 1; i >= 0; i -= 1) {
    const p = windParticles[i]
    p.update()
    p.draw(windCtx)
    if (p.alpha <= 0) windParticles.splice(i, 1)
  }
}

function mount(skipIntro = route.query.final === '1') {
  if (!canvasRef.value) return
  scene = new PortalScene(canvasRef.value, {
    onStage: (data) => {
      stage.value = data
      stageIndex.value = data.index
    },
    onLayout: (data) => {
      layout.value = data
      // 定格后用基准百分比初始化月面锚点，之后旗帜就跟着 3D 相机一起缩放
      if (data.finished && !basisReady) {
        basisReady = true
        scene?.setFootprintBasis(steps.value.map((m) => ({ key: m.key, x: m.x, y: m.y })))
      }
    },
    onEnd: () => { finished.value = true }
  })
  scene.init()
  // 从各页面「返回穿越时空」进来时直接落在最终定格画面，不再重播 26 秒动画。
  if (skipIntro) scene.skip()
  const timer = setInterval(() => {
    if (!scene || scene.finished) {
      clearInterval(timer)
      return
    }
    progress.value = Math.min(100, (scene.t / INTRO_END) * 100)
  }, 120)
}

function syncNarrow() {
  const next = window.innerWidth <= 560
  const changed = next !== isNarrow.value
  isNarrow.value = next
  resizeWind()
  // 窄屏切换后基准坐标变了，重建月面锚点
  if (changed && basisReady && scene) {
    scene.setFootprintBasis(steps.value.map((m) => ({ key: m.key, x: m.x, y: m.y })))
  }
}

function startWind() {
  if (windCtx || !windRef.value) return
  windCtx = windRef.value.getContext('2d')
  resizeWind()
  cancelAnimationFrame(windRaf)
  animateWind()
}

// 旗帜只在 finished 后出现，画布也要等它出现再初始化
watch(finished, (v) => { if (v) requestAnimationFrame(startWind) })

onMounted(() => {
  window.addEventListener('resize', syncNarrow)
  mount()
  if (finished.value) requestAnimationFrame(startWind)
})

onUnmounted(() => {
  window.removeEventListener('resize', syncNarrow)
  clearTimeout(toastTimer)
  cancelAnimationFrame(windRaf)
  windCtx = null
  windParticles.length = 0
  scene?.dispose()
  scene = null
})
</script>

<style scoped>
.portal {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #03060f;
  color: #eaf1ff;
  font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  user-select: none;
}

.portal-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  cursor: grab;
  z-index: 1;
}

.hidden .intro-hud,
.hidden .portal-top,
.hidden .moon-heading,
.hidden .earth-label,
.hidden .region-tag,
.hidden .flag {
  opacity: 0;
  pointer-events: none;
}

/* ---------- 进入动画 ---------- */
.intro-hud {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  transition: opacity 0.5s;
}

.intro-brand {
  position: absolute;
  top: 30px;
  font-size: 12px;
  letter-spacing: 0.5em;
  color: #8aa6d8;
  text-shadow: 0 0 14px rgba(110, 160, 255, 0.5);
}

.intro-stage {
  margin-top: 42vh;
  animation: rise 0.9s ease both;
}

@keyframes rise {
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: none; }
}

.intro-index {
  font-size: 12px;
  letter-spacing: 0.35em;
  color: #7f9bd0;
  margin-bottom: 10px;
}

.intro-stage h1 {
  margin: 0 0 12px;
  font-size: clamp(36px, 5.4vw, 68px);
  font-weight: 600;
  letter-spacing: 0.16em;
  text-shadow: 0 0 26px rgba(120, 170, 255, 0.65);
}

.intro-stage p {
  margin: 0;
  font-size: clamp(13px, 1.6vw, 17px);
  color: #c6d6f0;
  letter-spacing: 0.06em;
}

.intro-bar {
  position: absolute;
  left: 12%;
  right: 12%;
  bottom: 74px;
  height: 4px;
  border-radius: 4px;
  background: rgba(150, 185, 255, 0.2);
  overflow: hidden;
}

.intro-bar i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #ff9b4a, #ffe28a, #69b6ff, #7dffb0);
  transition: width 0.12s linear;
}

.skip-btn {
  position: absolute;
  right: 24px;
  top: 24px;
  pointer-events: auto;
  border: 1px solid rgba(160, 200, 255, 0.4);
  background: rgba(12, 24, 48, 0.6);
  color: #dce9ff;
  border-radius: 999px;
  padding: 8px 18px;
  font-size: 13px;
  cursor: pointer;
  backdrop-filter: blur(6px);
}

.skip-btn:hover { background: rgba(60, 100, 180, 0.6); }

/* ---------- 最终画面 ---------- */
.portal-top {
  position: absolute;
  z-index: 8;
  top: 0;
  left: 0;
  right: 0;
  height: 72px;
  padding: 12px 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(180deg, rgba(3, 6, 15, 0.85), transparent);
  transition: opacity 0.4s;
}

.brand-kicker {
  font-size: 10px;
  letter-spacing: 0.36em;
  color: #8aa6d8;
}

.brand-name {
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.12em;
}

.top-actions {
  display: flex;
  gap: 8px;
  flex: none;
  align-items: center;
}

.ghost-btn {
  border: 1px solid rgba(160, 200, 255, 0.35);
  background: rgba(12, 24, 48, 0.55);
  color: #dce9ff;
  border-radius: 999px;
  padding: 7px 15px;
  font-size: 12.5px;
  text-decoration: none;
  cursor: pointer;
  backdrop-filter: blur(6px);
  transition: 0.2s;
  /* 中文按钮被挤时逐字换行会变成竖排，必须禁止 */
  white-space: nowrap;
  flex: none;
}

.ghost-btn:hover {
  background: rgba(70, 120, 210, 0.55);
  border-color: rgba(180, 215, 255, 0.7);
}

.moon-heading {
  position: absolute;
  z-index: 6;
  top: 4%;
  left: 0;
  right: 0;
  text-align: center;
  pointer-events: none;
  transition: opacity 0.4s;
}

.moon-heading h2 {
  margin: 0;
  font-weight: 200;
  font-size: clamp(20px, 3.4vw, 36px);
  letter-spacing: 0.35em;
  text-indent: 0.35em;
  text-shadow: 0 0 20px rgba(130, 190, 255, 0.8);
}

.moon-heading p {
  margin: 8px 0 0;
  font-size: clamp(12px, 1.6vw, 16px);
  letter-spacing: 0.15em;
  opacity: 0.72;
}

.earth-label {
  position: absolute;
  z-index: 6;
  transform: translateX(-50%);
  font-size: clamp(11px, 1.4vw, 14px);
  letter-spacing: 0.2em;
  white-space: nowrap;
  text-shadow: 0 0 10px #4af;
  pointer-events: none;
  transition: opacity 0.4s;
}

.region-tag {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 6;
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 5px;
  border: 1px solid rgba(255, 236, 170, 0.55);
  background: rgba(10, 24, 38, 0.68);
  color: #fff6d8;
  border-radius: 999px;
  padding: 2px 8px 2px 6px;
  font-size: 11.5px;
  white-space: nowrap;
  cursor: pointer;
  backdrop-filter: blur(3px);
  transition: 0.2s;
  will-change: transform;
}

.region-tag.ocean {
  border-color: rgba(140, 210, 255, 0.55);
  color: #d8f1ff;
}

.region-tag:hover {
  background: rgba(255, 196, 80, 0.9);
  color: #1b1a10;
}

.tag-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 8px currentColor;
}

/* 旗帜入口：杆底插在锚点，旗面朝右展开，六面沿月面排开 */
.flags {
  position: absolute;
  inset: 0;
  z-index: 7;
  pointer-events: none;
}

.flag {
  position: absolute;
  transform: translate(-50%, -100%);
  transform-origin: 50% 100%; /* 缩放围绕杆底，窄屏整体缩小时杆底不动 */
  opacity: 0;
  pointer-events: auto;
  cursor: pointer;
  background: none;
  border: 0;
  padding: 0;
  color: #fff;
  width: calc(72px * var(--k));
  height: calc(96px * var(--k));
  outline: none;
}

.finished .flag {
  animation: flagPop 0.6s cubic-bezier(0.2, 1.5, 0.4, 1) forwards;
  animation-delay: var(--d);
}

@keyframes flagPop {
  from { opacity: 0; transform: translate(-50%, -100%) scale(0.3); }
  to { opacity: 1; transform: translate(-50%, -100%) scale(var(--s, 1)); }
}

.flag-art {
  position: absolute;
  inset: 0;
}

/* 旗杆：金属质感 + 顶端圆球 + 插入月壤的底座 */
.flag-pole {
  position: absolute;
  left: 50%;
  bottom: 0;
  width: calc(3px * var(--k));
  height: 100%;
  transform: translateX(-50%);
  border-radius: calc(2px * var(--k));
  background: linear-gradient(90deg, #4a4f58 0%, #d8dee6 32%, #f4f7fb 50%, #9aa3b0 72%, #3e434b 100%);
  box-shadow: calc(2px * var(--k)) 0 calc(3px * var(--k)) rgba(0, 0, 0, 0.65);
}

.pole-ball {
  position: absolute;
  left: 50%;
  top: calc(-5px * var(--k));
  width: calc(11px * var(--k));
  height: calc(11px * var(--k));
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fff9dc, #e9c569 45%, #8a6b22 100%);
  box-shadow: 0 0 calc(8px * var(--k)) rgba(255, 220, 130, 0.55);
}

.pole-foot {
  position: absolute;
  left: 50%;
  bottom: calc(-4px * var(--k));
  width: calc(22px * var(--k));
  height: calc(8px * var(--k));
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(ellipse, #4a4b50 0%, rgba(70, 71, 76, 0.5) 55%, transparent 78%);
}

/* 旗面：从旗杆向右展开，缓慢摆动，布料褶皱用叠加渐变表现 */
.flag-cloth {
  position: absolute;
  left: calc(50% + 2px * var(--k));
  top: calc(9px * var(--k));
  width: calc(62px * var(--k));
  height: calc(40px * var(--k));
  border-radius: calc(2px * var(--k)) calc(9px * var(--k)) calc(9px * var(--k)) calc(2px * var(--k));
  background: linear-gradient(105deg, #2c303c 0%, #1c1f28 42%, #343947 100%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.07),
    inset calc(4px * var(--k)) 0 calc(8px * var(--k)) rgba(0, 0, 0, 0.55),
    calc(3px * var(--k)) calc(5px * var(--k)) calc(11px * var(--k)) rgba(0, 0, 0, 0.55);
  transform-origin: left center;
  animation: flagWave 3s ease-in-out infinite;
  animation-delay: calc(var(--d) * -1);
  overflow: hidden;
}

@keyframes flagWave {
  0%, 100% { transform: skewY(-2.5deg) scaleY(1); }
  50% { transform: skewY(3deg) scaleY(0.93); }
}

/* 布料褶皱 + 掠过的光泽 */
.cloth-folds {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    repeating-linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.05) 0, rgba(255, 255, 255, 0.05) calc(3px * var(--k)),
      rgba(0, 0, 0, 0.12) calc(7px * var(--k)), rgba(0, 0, 0, 0.12) calc(11px * var(--k))
    ),
    linear-gradient(105deg, transparent 30%, rgba(255, 255, 255, 0.12) 48%, transparent 62%);
  background-size: 100% 100%, 240% 100%;
  animation: sheen 4s linear infinite;
  opacity: 0.8;
}

@keyframes sheen {
  from { background-position: 0 0, 160% 0; }
  to { background-position: 0 0, -80% 0; }
}

/* 六个标识各自的液体波浪贴图 + 专属渐变，风格取自参考页面 */
.fp-cosmos { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%2300f2fe' fill-opacity='0.6' d='M0,100 C150,200 350,0 500,100 C650,200 700,0 800,100 L800,200 L0,200 Z'/%3E%3Cpath fill='%23a18cd1' fill-opacity='0.8' d='M0,120 C200,20 400,220 600,120 C700,70 750,150 800,120 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%); }
.fp-life { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%23a8ff78' fill-opacity='0.7' d='M0,80 C200,180 300,-20 500,80 C650,160 700,20 800,80 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #11998e 0%, #38ef7d 50%, #00b09b 100%); }
.fp-knowledge { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%23fffc00' fill-opacity='0.7' d='M0,100 C180,0 320,200 500,100 C680,0 720,180 800,100 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #f7971e 0%, #ffd200 50%, #f37335 100%); }
.fp-sport { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%23ff9a44' fill-opacity='0.8' d='M0,90 C150,220 350,-40 500,90 C650,220 700,-20 800,90 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #ff416c 0%, #ff4b2b 50%, #f9d423 100%); }
.fp-games { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%23ff0844' fill-opacity='0.7' d='M0,110 C150,10 350,210 500,110 C650,10 700,190 800,110 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #00dbde 0%, #fc00ff 50%, #00f2fe 100%); }
.fp-lab { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%2370ff00' fill-opacity='0.65' d='M0,100 C130,200 370,0 500,100 C630,200 720,0 800,100 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #00c6ff 0%, #0072ff 50%, #a8ff78 100%); }

/* 标识凹槽：像绣在旗面上的徽章 */
.logo-box {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: calc(1.5px * var(--k));
  padding: calc(2px * var(--k)) calc(4px * var(--k));
  border-radius: 99px;
  background: rgba(16, 18, 24, 0.55);
  box-shadow: inset 1px 2px 4px rgba(0, 0, 0, 0.85), 1px 1px 1px rgba(255, 255, 255, 0.08);
  transition: background 0.6s, box-shadow 0.6s;
}

/* 图标 + 文字同色：平时蒙尘的月壤灰；液体背景预备好、悬停才显现 */
.logo-content {
  display: flex;
  align-items: center;
  gap: calc(2px * var(--k));
  white-space: nowrap;
  font-size: calc(11px * 1.2 * var(--k));
  font-weight: 900;
  letter-spacing: calc(0.6px * var(--k));
  color: rgba(112, 114, 122, 0.88);
  text-shadow: -1px -1px 1px rgba(0, 0, 0, 0.9), 1px 1px 1px rgba(255, 255, 255, 0.12);
  background-image: var(--wave), var(--grad);
  background-size: 200% 200%;
  background-position: 0% 60%, 0% 50%;
  -webkit-background-clip: text;
  background-clip: text;
  transition: color 0.6s ease, text-shadow 0.6s ease, filter 0.6s ease;
}

.logo-icon { font-size: calc(11px * 1.3 * var(--k)); line-height: 1; }

/* 铺满旗面的月尘：不规则的灰色团块，把整面旗盖住 */
.dust-cover {
  position: absolute;
  inset: calc(-2px * var(--k));
  z-index: 5;
  pointer-events: none;
  border-radius: inherit;
  background:
    radial-gradient(ellipse 46% 52% at 16% 68%, #4b4c50 14%, transparent 72%),
    radial-gradient(ellipse 50% 48% at 82% 34%, #414247 16%, transparent 74%),
    radial-gradient(ellipse 42% 40% at 50% 8%, #47484c 12%, transparent 70%),
    radial-gradient(ellipse 64% 32% at 48% 94%, #3e3f43 16%, transparent 74%),
    linear-gradient(180deg, rgba(88, 89, 94, 0.42), rgba(58, 59, 63, 0.3));
  filter: url(#portal-dust-filter) blur(1px);
  opacity: 0.94;
  transform: translate(0, 0) scale(1);
  transition: transform 1.2s cubic-bezier(0.16, 1, 0.3, 1), opacity 1s ease, filter 1.2s ease;
}

/* 悬停 1：一阵风把旗面上的月尘吹落、向右上飘散虚化 */
.flag:hover .dust-cover {
  transform: translate(calc(30px * var(--k)), calc(-14px * var(--k))) scale(1.35) rotate(8deg);
  opacity: 0;
  filter: url(#portal-dust-filter) blur(12px);
}

/* 物理风吹月尘粒子画布 */
.wind-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 9;
  pointer-events: none;
}

/* 悬停 2：凹槽变深并透出专属辉光 */
.flag:hover .logo-box {
  background: rgba(10, 10, 14, 0.88);
  box-shadow: inset 4px 6px 12px #000, inset -2px -2px 6px rgba(255, 255, 255, 0.1), 0 0 15px var(--c);
}

/* 悬停 3：文字变透明让底部液体显现，波浪横向翻滚流转 */
.flag:hover .logo-content {
  color: transparent;
  text-shadow: 0 0 12px var(--c);
  animation: liquidFlow 3s linear infinite;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.8));
}

@keyframes liquidFlow {
  0% { background-position: 0% 60%, 0% 50%; }
  50% { background-position: 100% 40%, 100% 50%; }
  100% { background-position: 200% 60%, 0% 50%; }
}

.flag:active .logo-content { transform: scale(0.9); }

.toast {
  position: absolute;
  z-index: 10;
  left: 50%;
  top: 88px;
  transform: translateX(-50%);
  padding: 8px 20px;
  border-radius: 999px;
  background: rgba(20, 40, 80, 0.82);
  border: 1px solid rgba(150, 200, 255, 0.45);
  font-size: 13px;
  letter-spacing: 0.08em;
  animation: toast-in 0.25s ease;
}

@keyframes toast-in { from { opacity: 0; transform: translate(-50%, -8px); } }

@media (max-width: 900px) {
  .region-tag { font-size: 10px; padding: 2px 6px; }
  .moon-heading { top: 6%; }
}

/* 窄屏六面旗帜按百分比排布，间距只有 ~50px，不缩会互相压住 */
@media (max-width: 560px) {
  .flag { --s: 0.72; }
  .moon-heading h2 { font-size: 15px; }
  .moon-heading p { font-size: 11px; }
  /* 顶部按钮改成两行后，月面标题要让开，否则叠在一起 */
  .moon-heading { top: 104px; }

  /* 窄屏顶部放不下 4 个按钮，标题让位，按钮横向滚动 */
  .portal-top {
    height: auto;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 8px 12px;
  }

  .top-actions {
    width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
    padding-bottom: 2px;
  }

  .top-actions::-webkit-scrollbar { display: none; }

  .ghost-btn {
    padding: 5px 11px;
    font-size: 11.5px;
  }
}
</style>
