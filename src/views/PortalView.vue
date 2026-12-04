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

    <!-- 最终画面：右上地球（可旋转选大洲）+ 下方月面 + 左侧宇航员 + S 形脚印 -->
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
        <p>点击脚印上的标识，展开该模块的全部页面</p>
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

      <!-- 着陆器与宇航员已改为 Three.js 3D 模型，见 PortalScene.moonFigures -->
      <!-- 六枚脚印 + 它们之间的小脚印：沿 S 形排列，点击徽章进模块 -->
      <div class="steps">
        <template v-for="(m, i) in stepPath" :key="'seg' + i">
          <span
            v-for="j in 3"
            :key="`trail-${i}-${j}`"
            class="trail"
            :style="trailStyle(m, i, j)"
          >
            <svg class="boot" :style="{ transform: `rotate(${trailAngle(m, i)}deg) scale(1.02, .62)` }" viewBox="0 0 40 90">
              <use href="#portal-boot-shape" />
            </svg>
          </span>
        </template>

        <button
          v-for="m in steps"
          :key="m.key"
          type="button"
          class="step"
          :class="'fp-' + m.key"
          :aria-label="`进入模块：${m.name}`"
          :style="{
            left: m.x + '%', top: m.y + '%',
            '--k': stepScale(m), '--c': m.color, '--r': stepAngle(m) + 'deg',
            '--d': m.delay + 's'
          }"
          @click="goModule(m)"
        >
          <span class="ring"></span>
          <!-- 一枚大脚印，标识（图标+文字）压在鞋底里，平时被月壤半掩 -->
          <svg class="boot boot-main" viewBox="0 0 40 90"><use href="#portal-boot-shape" /></svg>
          <span class="logo-box">
            <span class="logo-content">
              <span class="logo-icon">{{ m.icon }}</span><span class="logo-text">{{ m.name }}</span>
            </span>
            <span class="dust-cover"></span>
          </span>
        </button>
      </div>

      <div v-if="toast" class="toast">{{ toast }}</div>
    </template>

    <!--
      脚印分层：扬起的月壤边缘 → 压实的凹坑 → 鞋底纹 → 颗粒。
      渐变与描边都在 symbol 内部写死，因为 <use> 的影子树不能被外部 CSS 选择器命中。
    -->
    <svg width="0" height="0" style="position: absolute" aria-hidden="true">
      <defs>
        <linearGradient id="portal-print-pit" x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0" stop-color="#282a31" />
          <stop offset=".5" stop-color="#41434b" />
          <stop offset="1" stop-color="#666970" />
        </linearGradient>
        <symbol id="portal-boot-shape" viewBox="0 0 40 90">
          <!-- Apollo 月面靴底：上宽下略窄的圆角矩形，踩进月壤后四周挤出松土 -->
          <g fill="#c9cacc" opacity=".34">
            <rect x="4" y="2" width="32" height="88" rx="13" transform="translate(1 1.8)" />
          </g>
          <!-- 压实凹坑 -->
          <rect x="5.5" y="3.5" width="29" height="85" rx="12" fill="url(#portal-print-pit)" opacity=".9" />
          <!-- 坑壁：一侧暗、一侧反光，制造下陷体积 -->
          <rect x="5.5" y="3.5" width="29" height="85" rx="12" fill="none" stroke="#1e2026" stroke-width="1.8" opacity=".55" />
          <path d="M26 6Q34 6 34 16v60q0 10-8 12" fill="none" stroke="#f2f2f3" stroke-width="1.3" opacity=".48" stroke-linecap="round" />
          <!-- Apollo 靴底横向防滑纹（横条），中间留空给标识 -->
          <g fill="none" stroke="#0f1116" stroke-width="2.6" opacity=".42" stroke-linecap="round">
            <path d="M11 14h18M9.5 23h21M9 32h22M9 41h22M9.5 60h21M11 69h18M13 78h14" />
          </g>
          <g fill="none" stroke="#d8d9dc" stroke-width="1" opacity=".34" stroke-linecap="round">
            <path d="M11 15.5h18M9.5 24.5h21M9 33.5h22M9 42.5h22M9.5 61.5h21M11 70.5h18M13 79.5h14" />
          </g>
          <!-- 边缘散落的月壤颗粒 -->
          <g fill="#ececee" opacity=".55">
            <circle cx="2.5" cy="20" r="1" /><circle cx="37.5" cy="27" r="1.2" />
            <circle cx="4" cy="55" r=".9" /><circle cx="36" cy="52" r="1" />
            <circle cx="3.5" cy="72" r="1" /><circle cx="36.5" cy="80" r="1.1" />
            <circle cx="12" cy="89.5" r=".9" /><circle cx="29" cy="88.5" r="1" />
          </g>
        </symbol>
      </defs>
    </svg>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PortalScene, INTRO_END, STAGES } from '../portal/PortalScene.js'
import { PORTAL_STEPS } from '../site/modules.js'

const router = useRouter()
const route = useRoute()
const canvasRef = ref(null)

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

// 窄屏下 3D 出舱模型缩在画面中央，脚印要整体下移铺到模型前方，避免压住宇航员和着陆器
const NARROW_POS = {
  cosmos: { x: 15, y: 83, s: 0.8 },
  life: { x: 28, y: 89, s: 0.88 },
  knowledge: { x: 41, y: 83, s: 0.96 },
  sport: { x: 55, y: 90, s: 1.04 },
  games: { x: 69, y: 84, s: 1.12 },
  lab: { x: 84, y: 91, s: 1.2 }
}
const isNarrow = ref(typeof window !== 'undefined' && window.innerWidth <= 560)

// 六枚脚印沿路径左右交替；入口定义集中在 site/modules.js，门户只保留视觉样式
const steps = computed(() => PORTAL_STEPS.map((m, i) => {
  const pos = isNarrow.value ? (NARROW_POS[m.key] || m) : m
  return { ...m, ...pos, delay: (i * 0.14).toFixed(2) }
}))

// 脚印之间的路径点：从宇航员脚下出发，向右前方铺开的交错足迹
const stepPath = computed(() => {
  const start = isNarrow.value ? { x: 12, y: 80, s: 0.55 } : { x: 16, y: 69, s: 0.6 }
  const pts = [start, ...steps.value]
  return pts.slice(0, -1).map((a, i) => ({ a, b: pts[i + 1] }))
})

function stepScale(m) {
  return typeof m === 'number' ? m : (m.s ?? (0.75 + (m.y - 78) / 12 * 0.55))
}

function stepAngle(m) {
  const list = steps.value
  const i = list.findIndex((s) => s.key === m.key)
  const next = list[i + 1] || m
  const dx = (next.x - m.x)
  const dy = (next.y - m.y)
  return (Math.atan2(dx, -dy) * 180 / Math.PI).toFixed(1)
}

function trailAngle(seg, i) {
  const dx = (seg.b.x - seg.a.x)
  const dy = (seg.b.y - seg.a.y)
  return (Math.atan2(dx, -dy) * 180 / Math.PI).toFixed(1)
}

function trailStyle(seg, i, j) {
  const fr = j / 4
  const side = (j % 2 ? 1 : -1) * 2.2
  const rad = trailAngle(seg, i) * Math.PI / 180
  const x = seg.a.x + (seg.b.x - seg.a.x) * fr + Math.cos(rad) * side
  const y = seg.a.y + (seg.b.y - seg.a.y) * fr + Math.sin(rad) * side
  const k = (seg.a.s ?? 0.6) + ((seg.b.s ?? 0.8) - (seg.a.s ?? 0.6)) * fr
  return {
    left: x + '%', top: y + '%',
    '--k': k.toFixed(2), '--d': (0.4 + i * 0.14 + j * 0.05).toFixed(2) + 's'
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

// 脚印不再直接跳单一页面：展开该模块的菜单面板，把它的全部分组页面摊开。
// 面板里仍保留「直接进入」按钮，想一步到位的用户不受影响。
function goModule(mod) {
  window.dispatchEvent(new CustomEvent('hyc:open-menu', { detail: { module: mod.key } }))
}

function mount(skipIntro = route.query.final === '1') {
  if (!canvasRef.value) return
  scene = new PortalScene(canvasRef.value, {
    onStage: (data) => {
      stage.value = data
      stageIndex.value = data.index
    },
    onLayout: (data) => { layout.value = data },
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

function syncNarrow() { isNarrow.value = window.innerWidth <= 560 }

onMounted(() => {
  window.addEventListener('resize', syncNarrow)
  mount()
})

onUnmounted(() => {
  window.removeEventListener('resize', syncNarrow)
  clearTimeout(toastTimer)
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
.hidden .step,
.hidden .trail {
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

/* 脚印入口：沿 S 形排列，带小脚印与图标徽章 */
.steps {
  position: absolute;
  inset: 0;
  z-index: 7;
  pointer-events: none;
}

.step, .trail {
  position: absolute;
  transform: translate(-50%, -50%);
  opacity: 0;
}

.finished .step, .finished .trail {
  animation: pop 0.55s ease-out forwards;
  animation-delay: var(--d);
}

@keyframes pop {
  from { opacity: 0; transform: translate(-50%, -50%) scale(0.3); }
  /* 终态用变量：窄屏靠 --s 整体缩小，动画 forwards 才不会把缩放顶回去 */
  to { opacity: 1; transform: translate(-50%, -50%) scale(var(--s, 1)); }
}

.boot {
  display: block;
  width: calc(11px * 2.6 * var(--k));
  height: calc(11px * 5.2 * var(--k));
  /* 俯视月面：鞋印是被压扁的，不是竖着的靴子图标 */
  transform: scale(1.02, 0.72);
  transform-origin: 50% 50%;
  /* 下缘反光 + 上缘暗影，做出坑壁的一点点体积 */
  filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.28)) drop-shadow(0 -1px 1px rgba(0, 0, 0, 0.32));
  opacity: 0.92;
}

.trail .boot {
  width: calc(11px * 1.15 * var(--k));
  height: calc(11px * 2.6 * var(--k));
  opacity: 0.42;
}

/* 六枚入口脚印：比中途的小脚印大一档，标识才有地方嵌进去 */
.boot-main {
  position: absolute;
  left: 50%;
  top: 50%;
  width: calc(11px * 4.2 * var(--k));
  height: calc(11px * 8.4 * var(--k));
  transform: translate(-50%, -50%) rotate(var(--r)) scale(1, 0.8);
  opacity: 0.98;
}

.step {
  pointer-events: auto;
  cursor: pointer;
  background: none;
  border: 0;
  padding: 0;
  color: #fff;
  width: calc(11px * 8 * var(--k));
  height: calc(11px * 8 * var(--k));
  outline: none;
}

.ring {
  position: absolute;
  left: 50%;
  top: calc(50% - 11px * var(--k) * 0.25);
  width: calc(11px * 7);
  height: calc(11px * 7);
  border: 2px solid var(--c);
  border-radius: 50%;
  opacity: 0.18;
  filter: grayscale(1);
  animation: ring 2.4s infinite;
  pointer-events: none;
  transition: filter 0.3s 0.15s, opacity 0.3s 0.15s;
}

.step:hover .ring { filter: none; opacity: 1; }

@keyframes ring {
  0% { transform: translate(-50%, -50%) scale(0.4, 0.18); opacity: 0.9; }
  100% { transform: translate(-50%, -50%) scale(1.3, 0.58); opacity: 0; }
}

/* 六个标识各自的液体波浪贴图 + 专属渐变，风格取自参考页面 */
.fp-cosmos { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%2300f2fe' fill-opacity='0.6' d='M0,100 C150,200 350,0 500,100 C650,200 700,0 800,100 L800,200 L0,200 Z'/%3E%3Cpath fill='%23a18cd1' fill-opacity='0.8' d='M0,120 C200,20 400,220 600,120 C700,70 750,150 800,120 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%); }
.fp-life { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%23a8ff78' fill-opacity='0.7' d='M0,80 C200,180 300,-20 500,80 C650,160 700,20 800,80 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #11998e 0%, #38ef7d 50%, #00b09b 100%); }
.fp-knowledge { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%23fffc00' fill-opacity='0.7' d='M0,100 C180,0 320,200 500,100 C680,0 720,180 800,100 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #f7971e 0%, #ffd200 50%, #f37335 100%); }
.fp-sport { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%23ff9a44' fill-opacity='0.8' d='M0,90 C150,220 350,-40 500,90 C650,220 700,-20 800,90 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #ff416c 0%, #ff4b2b 50%, #f9d423 100%); }
.fp-games { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%23ff0844' fill-opacity='0.7' d='M0,110 C150,10 350,210 500,110 C650,10 700,190 800,110 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #00dbde 0%, #fc00ff 50%, #00f2fe 100%); }
.fp-lab { --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 200'%3E%3Cpath fill='%2370ff00' fill-opacity='0.65' d='M0,100 C130,200 370,0 500,100 C630,200 720,0 800,100 L800,200 L0,200 Z'/%3E%3C/svg%3E"); --grad: linear-gradient(135deg, #00c6ff 0%, #0072ff 50%, #a8ff78 100%); }

/* 标识凹槽：平时和脚印同为月壤灰，像压进泥土里 */
.logo-box {
  position: absolute;
  left: 50%;
  top: calc(50% - 11px * var(--k) * 0.25);
  transform: translate(-50%, -50%);
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: calc(2px * var(--k));
  padding: calc(2.5px * var(--k)) calc(5px * var(--k));
  border-radius: 99px;
  background: rgba(30, 30, 32, 0.4);
  box-shadow: inset 2px 3px 5px rgba(0, 0, 0, 0.8), 1px 1px 1px rgba(255, 255, 255, 0.1);
  transition: background 0.6s, box-shadow 0.6s;
}

/* 图标 + 文字同色：平时月壤灰带岩石雕刻高光阴影；准备好液体背景但默认隐藏 */
.logo-content {
  display: flex;
  align-items: center;
  gap: calc(2px * var(--k));
  white-space: nowrap;
  font-size: calc(11px * 1.35 * var(--k));
  font-weight: 900;
  letter-spacing: calc(1px * var(--k));
  color: rgba(75, 75, 80, 0.7);
  text-shadow: -1px -1px 1px rgba(0, 0, 0, 0.9), 1px 1px 1px rgba(255, 255, 255, 0.15);
  background-image: var(--wave), var(--grad);
  background-size: 200% 200%;
  background-position: 0% 60%, 0% 50%;
  -webkit-background-clip: text;
  background-clip: text;
  transition: color 0.6s ease, text-shadow 0.6s ease, filter 0.6s ease;
}

.logo-icon { font-size: calc(11px * 1.5 * var(--k)); line-height: 1; }

/* 掩埋标识的月尘：不规则的灰色团块 */
.dust-cover {
  position: absolute;
  inset: calc(-4px * var(--k));
  z-index: 5;
  pointer-events: none;
  border-radius: 99px;
  /* 只堆几团不规则浮尘，中间留缝，平时能隐约看到月壤灰的雕刻文字 */
  background:
    radial-gradient(ellipse 42% 60% at 18% 62%, #48484b 12%, transparent 70%),
    radial-gradient(ellipse 46% 58% at 84% 40%, #3d3d40 14%, transparent 72%),
    radial-gradient(ellipse 40% 46% at 52% 12%, #424245 10%, transparent 68%),
    radial-gradient(ellipse 60% 34% at 50% 96%, #3f3f42 12%, transparent 72%);
  filter: blur(1.5px);
  opacity: 0.9;
  transform: translate(0, 0) scale(1);
  transition: transform 1.2s cubic-bezier(0.16, 1, 0.3, 1), opacity 1s ease, filter 1.2s ease;
}

/* 悬停 1：一阵风把月尘向右上方吹散虚化 */
.step:hover .dust-cover {
  transform: translate(calc(34px * var(--k)), calc(-16px * var(--k))) scale(1.4) rotate(8deg);
  opacity: 0;
  filter: blur(12px);
}

/* 悬停 2：凹槽变深并透出专属辉光 */
.step:hover .logo-box {
  background: rgba(10, 10, 14, 0.85);
  box-shadow: inset 4px 6px 12px #000, inset -2px -2px 6px rgba(255, 255, 255, 0.1), 0 0 15px var(--c);
}

/* 悬停 3：文字变透明让底部液体显现，波浪横向翻滚流转 */
.step:hover .logo-content {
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

.step:active .logo-content { transform: scale(0.9); }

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

/* 窄屏六枚脚印按百分比排布，间距只有 ~50px，不缩会互相压住 */
@media (max-width: 560px) {
  .step { --s: 0.4; }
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
