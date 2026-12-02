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

    <!-- 最终画面：左地球 / 右月球 -->
    <template v-if="finished">
      <header class="portal-top">
        <div class="brand">
          <div class="brand-kicker">HYCBOX · 星门</div>
          <div class="brand-name">从地球到月球</div>
        </div>
        <div class="top-actions">
          <button type="button" class="ghost-btn" @click="replay">重播动画</button>
          <button type="button" class="ghost-btn" @click="uiHidden = !uiHidden">
            {{ uiHidden ? '显示界面' : '隐藏界面' }}
          </button>
          <router-link to="/home" class="ghost-btn">地球首页</router-link>
        </div>
      </header>

      <!-- 地球一侧 -->
      <div class="earth-side">
        <div class="side-title">
          <div class="side-en">PLANET EARTH</div>
          <h2>🌍 地球 · 生命的家园</h2>
          <p>拖动旋转地球，点击大洲进入动物世界</p>
        </div>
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
        <button type="button" class="side-cta" @click="goRegion('asia')">
          进入动物世界 →
        </button>
      </div>

      <!-- 月球一侧：SVG 宇航员 + 六枚脚印 -->
      <div class="moon-side">
        <div class="moon-title">
          <div class="side-en">MOON · SEA OF TRANQUILITY</div>
          <h2>🌕 月球 · 静海基地</h2>
          <p>沿着脚印，走进六个未知世界</p>
        </div>

        <svg class="astronaut" viewBox="0 0 120 200" aria-hidden="true">
          <defs>
            <linearGradient id="portal-suit" x1="0" x2="1">
              <stop offset="0" stop-color="#f3f6fa" />
              <stop offset="1" stop-color="#b3bdcb" />
            </linearGradient>
            <radialGradient id="portal-visor" cx=".35" cy=".3" r=".9">
              <stop offset="0" stop-color="#8cc4ff" />
              <stop offset=".5" stop-color="#1c326f" />
              <stop offset="1" stop-color="#091230" />
            </radialGradient>
          </defs>
          <g class="astro-body">
            <rect x="12" y="72" width="32" height="64" rx="9" fill="#aeb7c4" stroke="#8b95a5" />
            <rect x="42" y="128" width="20" height="56" rx="9" fill="url(#portal-suit)" stroke="#9aa5b5" />
            <rect x="62" y="128" width="20" height="56" rx="9" fill="url(#portal-suit)" stroke="#9aa5b5" />
            <rect x="36" y="177" width="30" height="15" rx="7" fill="#7b8596" />
            <rect x="60" y="177" width="32" height="15" rx="7" fill="#7b8596" />
            <rect x="38" y="70" width="52" height="68" rx="16" fill="url(#portal-suit)" stroke="#9aa5b5" />
            <rect x="52" y="88" width="26" height="18" rx="4" fill="#44506a" />
            <circle cx="58" cy="97" r="3" fill="#ff6b6b" />
            <circle cx="66" cy="97" r="3" fill="#6bff9a" />
            <circle cx="73" cy="97" r="3" fill="#ffd166" />
            <rect x="30" y="76" width="16" height="48" rx="8" fill="#cfd6e0" stroke="#9aa5b5" />
            <g transform="rotate(22 90 80)">
              <g class="astro-arm">
                <rect x="82" y="28" width="16" height="58" rx="8" fill="#e8edf4" stroke="#9aa5b5" />
                <circle cx="90" cy="26" r="9" fill="#9aa4b6" />
              </g>
            </g>
            <rect x="56" y="64" width="26" height="10" rx="4" fill="#9aa5b5" />
            <circle cx="70" cy="46" r="33" fill="#f3f6fa" stroke="#9aa5b5" stroke-width="1.5" />
            <ellipse cx="80" cy="49" rx="22" ry="19" fill="url(#portal-visor)" />
            <ellipse cx="73" cy="41" rx="8" ry="4" fill="rgba(255,255,255,.55)" transform="rotate(-25 73 41)" />
          </g>
        </svg>

        <div class="footprints">
          <button
            v-for="(mod, index) in modules"
            :key="mod.key"
            type="button"
            class="footprint"
            :class="{ left: index % 2 === 0, right: index % 2 === 1 }"
            :style="{ '--c': mod.color, '--delay': index * 0.12 + 's' }"
            @click="goModule(mod)"
          >
            <svg class="boot" viewBox="0 0 40 90" aria-hidden="true">
              <path d="M20 2C31 2 38 16 37 34C36 47 30 54 20 54C10 54 4 47 3 34C2 16 9 2 20 2Z" />
              <path d="M9 60C14 57 26 57 31 60C34 72 30 87 20 87C10 87 6 72 9 60Z" />
              <g fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2">
                <path d="M10 14H30M8 24H32M7 34H33M8 44H32" />
                <path d="M12 68H28M11 76H29" />
              </g>
            </svg>
            <span class="badge">{{ mod.icon }}</span>
            <span class="label">{{ mod.name }}</span>
          </button>
        </div>
      </div>

      <div v-if="toast" class="toast">{{ toast }}</div>
    </template>

    <svg width="0" height="0" style="position: absolute" aria-hidden="true">
      <defs>
        <symbol id="portal-boot-shape" viewBox="0 0 40 90">
          <path d="M20 2C31 2 38 16 37 34C36 47 30 54 20 54C10 54 4 47 3 34C2 16 9 2 20 2Z" />
          <path d="M9 60C14 57 26 57 31 60C34 72 30 87 20 87C10 87 6 72 9 60Z" />
          <g fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2">
            <path d="M10 14H30M8 24H32M7 34H33M8 44H32" />
            <path d="M12 68H28M11 76H29" />
          </g>
        </symbol>
      </defs>
    </svg>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { PortalScene, INTRO_END, STAGES } from '../portal/PortalScene.js'

const router = useRouter()
const canvasRef = ref(null)

const stage = ref({ ...STAGES[0] })
const stageIndex = ref(0)
const stageTotal = STAGES.length
const progress = ref(0)
const finished = ref(false)
const uiHidden = ref(false)
const toast = ref('')
const layout = ref({ points: [] })

const modules = [
  { key: 'universe', name: '宇宙', icon: '🪐', color: '#7aa2ff', route: '/cosmos' },
  { key: 'life', name: '生命', icon: '🌱', color: '#6be08a', route: '/micro' },
  { key: 'knowledge', name: '知识', icon: '📚', color: '#ffd166', route: '/library' },
  { key: 'sport', name: '运动', icon: '🏃', color: '#ff8a5c', route: '/tennis' },
  { key: 'game', name: '游戏', icon: '🎮', color: '#c58bff', route: '/games' },
  { key: 'lab', name: '实验室', icon: '🔬', color: '#5fe3e0', route: '/lab' }
]

const visiblePoints = computed(() => (layout.value.points || []).filter((p) => p.facing && p.z < 1))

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
  requestAnimationFrame(() => mount())
}

function goRegion(id) {
  showToast(`正在前往 ${layout.value.points?.find((p) => p.id === id)?.name || '区域'}…`)
  router.push({ path: '/wildlife', query: { region: id } })
}

function goModule(mod) {
  showToast(`正在进入 ${mod.name}…`)
  router.push(mod.route)
}

function mount() {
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
  const timer = setInterval(() => {
    if (!scene || scene.finished) {
      clearInterval(timer)
      return
    }
    progress.value = Math.min(100, (scene.t / INTRO_END) * 100)
  }, 120)
}

onMounted(() => mount())

onUnmounted(() => {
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
}

.portal.finished .portal-canvas {
  cursor: grab;
}

.hidden .intro-hud,
.hidden .portal-top,
.hidden .side-title,
.hidden .region-tag,
.hidden .side-cta,
.hidden .moon-title,
.hidden .footprints {
  opacity: 0;
  pointer-events: none;
}

/* ---------- 进入动画 ---------- */
.intro-hud {
  position: absolute;
  inset: 0;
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
  z-index: 5;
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
}

.ghost-btn:hover {
  background: rgba(70, 120, 210, 0.55);
  border-color: rgba(180, 215, 255, 0.7);
}

.earth-side,
.moon-side {
  position: absolute;
  z-index: 4;
  top: 0;
  bottom: 0;
  pointer-events: none;
}

.earth-side { left: 0; width: 50%; }
.moon-side { right: 0; width: 50%; }

.side-title,
.moon-title {
  position: absolute;
  top: 92px;
  transition: opacity 0.4s;
}

.earth-side .side-title { left: 34px; }
.moon-side .moon-title { right: 34px; text-align: right; }

.side-en {
  font-size: 10px;
  letter-spacing: 0.34em;
  color: #7f9bd0;
  margin-bottom: 6px;
}

.side-title h2,
.moon-title h2 {
  margin: 0 0 6px;
  font-size: clamp(20px, 2.1vw, 30px);
  font-weight: 600;
  letter-spacing: 0.08em;
}

.side-title p,
.moon-title p {
  margin: 0;
  font-size: 13px;
  color: #a9bede;
}

.region-tag {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid rgba(255, 236, 170, 0.55);
  background: rgba(10, 24, 38, 0.68);
  color: #fff6d8;
  border-radius: 999px;
  padding: 3px 10px 3px 7px;
  font-size: 12px;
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
  transform: scale(1.08);
}

.tag-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 8px currentColor;
}

.side-cta {
  position: absolute;
  left: 34px;
  bottom: 72px;
  pointer-events: auto;
  border: 1px solid rgba(255, 220, 140, 0.6);
  background: linear-gradient(90deg, rgba(255, 160, 60, 0.28), rgba(255, 200, 90, 0.08));
  color: #ffe8bd;
  border-radius: 999px;
  padding: 11px 24px;
  font-size: 14px;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition: 0.2s;
}

.side-cta:hover {
  background: rgba(255, 170, 60, 0.65);
  color: #fff;
  transform: translateY(-2px);
}

/* 宇航员 */
.astronaut {
  position: absolute;
  left: 4%;
  bottom: 2%;
  width: clamp(96px, 12vw, 150px);
  height: auto;
  filter: drop-shadow(0 10px 8px rgba(0, 0, 0, 0.45));
  opacity: 0;
  animation: astro-in 1s 0.25s ease forwards;
}

@keyframes astro-in {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: none; }
}

.astro-arm {
  transform-origin: 90px 80px;
  animation: wave 2s ease-in-out infinite;
}

@keyframes wave {
  0%, 100% { transform: rotate(-10deg); }
  50% { transform: rotate(16deg); }
}

.astro-body { animation: bob 3.4s ease-in-out infinite; }
@keyframes bob { 50% { transform: translateY(-4px); } }

/* 脚印入口 */
.footprints {
  position: absolute;
  left: 46%;
  right: 2%;
  bottom: 4%;
  height: 62%;
  pointer-events: none;
}

.footprint {
  position: absolute;
  pointer-events: auto;
  width: 66px;
  height: 84px;
  border: 0;
  background: none;
  padding: 0;
  cursor: pointer;
  color: #fff;
  opacity: 0;
  animation: step-in 0.6s var(--delay) ease forwards;
}

@keyframes step-in {
  from { opacity: 0; transform: translate(-50%, -50%) scale(0.3); }
  to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}

/* 脚印沿一条斜向路径错列，左上 → 右下，像一串真实足迹 */
.footprint.left { left: 18%; }
.footprint.right { left: 62%; }
.footprint:nth-child(1) { top: 6%; }
.footprint:nth-child(2) { top: 21%; }
.footprint:nth-child(3) { top: 37%; }
.footprint:nth-child(4) { top: 53%; }
.footprint:nth-child(5) { top: 69%; }
.footprint:nth-child(6) { top: 85%; }

.boot {
  position: absolute;
  left: 50%;
  top: 44px;
  width: 26px;
  height: 48px;
  transform: translateX(-50%) rotate(-14deg);
  fill: rgba(178, 188, 205, 0.72);
  filter: drop-shadow(0 0 8px rgba(190, 210, 245, 0.45));
}

.footprint.right .boot { transform: translateX(-50%) rotate(16deg); }

.badge {
  position: absolute;
  left: 50%;
  top: -4px;
  transform: translateX(-50%);
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 19px;
  background: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.4), rgba(14, 22, 48, 0.85));
  border: 2px solid var(--c);
  box-shadow: 0 0 16px var(--c), inset 0 0 10px rgba(255, 255, 255, 0.2);
  transition: 0.2s;
  animation: float 3s ease-in-out infinite;
}

@keyframes float { 50% { transform: translate(-50%, -6px); } }

.footprint:hover .badge {
  transform: translateX(-50%) scale(1.22);
  box-shadow: 0 0 32px var(--c), inset 0 0 14px rgba(255, 255, 255, 0.32);
}

.label {
  position: absolute;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  white-space: nowrap;
  font-size: 12px;
  letter-spacing: 0.16em;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid var(--c);
  transition: 0.2s;
}

.footprint:hover .label { background: var(--c); color: #0b1020; }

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
  .side-title, .moon-title { top: 78px; }
  .earth-side .side-title { left: 16px; }
  .moon-side .moon-title { right: 16px; }
  .region-tag { font-size: 10.5px; padding: 2px 7px; }
  .side-cta { left: 16px; bottom: 34px; }
  .footprints { left: 48%; }
  .footprint { width: 58px; height: 78px; }
  .badge { width: 32px; height: 32px; font-size: 16px; }
  .astronaut { right: 6%; }
}
</style>
