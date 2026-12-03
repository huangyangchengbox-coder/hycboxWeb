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

      <!-- 宇航员：画面左侧，挥手 -->
      <svg class="astro" viewBox="0 0 120 200" aria-hidden="true">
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
          <circle cx="86" cy="52" r="6" fill="#3d8fe0" />
          <path d="M83 50q3-2 5 1q-1 3-4 3z" fill="#4fbf6a" />
        </g>
      </svg>

      <!-- 六枚脚印 + 它们之间的小脚印：沿 S 形排列，点击徽章进模块 -->
      <div class="steps">
        <template v-for="(m, i) in stepPath" :key="'seg' + i">
          <span
            v-for="j in 3"
            :key="`trail-${i}-${j}`"
            class="trail"
            :style="trailStyle(m, i, j)"
          >
            <svg class="boot" :style="{ transform: `rotate(${trailAngle(m, i)}deg)` }" viewBox="0 0 40 90">
              <use href="#portal-boot-shape" />
            </svg>
          </span>
        </template>

        <button
          v-for="m in steps"
          :key="m.key"
          type="button"
          class="step"
          :aria-label="`进入模块：${m.name}`"
          :style="{
            left: m.x + '%', top: m.y + '%',
            '--k': stepScale(m.y), '--c': m.color, '--r': stepAngle(m) + 'deg',
            '--d': m.delay + 's'
          }"
          @click="goModule(m)"
        >
          <span class="ring"></span>
          <span class="pair">
            <svg class="boot" viewBox="0 0 40 90"><use href="#portal-boot-shape" /></svg>
            <svg class="boot" viewBox="0 0 40 90"><use href="#portal-boot-shape" /></svg>
          </span>
          <span class="badge"><span class="bi">{{ m.icon }}</span></span>
          <span class="lab">{{ m.name }}<em v-if="m.count > 1" class="lab-n">{{ m.count }}</em></span>
        </button>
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

// 六枚脚印沿 S 形左右交替；入口定义集中在 site/modules.js，门户只保留视觉样式
const steps = PORTAL_STEPS.map((m, i) => ({ ...m, delay: (i * 0.14).toFixed(2) }))

// 脚印之间的路径点：从左到右的 S 形折线
const stepPath = computed(() => {
  const pts = [{ x: 14, y: 91 }, ...steps]
  return pts.slice(0, -1).map((a, i) => ({ a, b: pts[i + 1] }))
})

function stepScale(y) {
  return (0.75 + (y - 78) / 12 * 0.55).toFixed(2)
}

function stepAngle(m) {
  const i = steps.indexOf(m)
  const next = steps[i + 1] || m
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
  return {
    left: x + '%', top: y + '%',
    '--k': stepScale(y), '--d': (0.4 + i * 0.14 + j * 0.05).toFixed(2) + 's'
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
  z-index: 1;
}

.hidden .intro-hud,
.hidden .portal-top,
.hidden .moon-heading,
.hidden .earth-label,
.hidden .region-tag,
.hidden .astro,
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

/* 宇航员：左下角，挥手动画 */
.astro {
  position: absolute;
  z-index: 6;
  --ah: min(34vh, 330px, 46vw);
  height: var(--ah);
  left: max(9vw, calc(var(--ah) * 0.32));
  bottom: 4%;
  transform: translateX(-50%);
  filter: drop-shadow(0 8px 6px rgba(0, 0, 0, 0.45));
  transition: opacity 0.4s;
  pointer-events: none;
}

.astro-arm {
  transform-origin: 90px 80px;
  animation: wave 1.8s ease-in-out infinite;
}

@keyframes wave {
  0%, 100% { transform: rotate(-10deg); }
  50% { transform: rotate(14deg); }
}

.astro-body { animation: bob 3.4s ease-in-out infinite; }
@keyframes bob { 50% { transform: translateY(-3px); } }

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
  width: calc(11px * 2.2 * var(--k));
  height: calc(11px * 4.9 * var(--k));
  fill: rgba(32, 34, 42, 0.62);
  filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.28));
}

.trail .boot {
  width: calc(11px * 1.4 * var(--k));
  height: calc(11px * 3.1 * var(--k));
  fill: rgba(32, 34, 42, 0.5);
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

.pair {
  position: absolute;
  left: 50%;
  top: 50%;
  display: flex;
  gap: calc(11px * 0.5 * var(--k));
  transform: translate(-50%, -50%) rotate(var(--r));
}

.pair .boot:nth-child(2) { margin-top: calc(11px * 1.5 * var(--k)); }

.ring {
  position: absolute;
  left: 50%;
  top: 50%;
  width: calc(11px * 9);
  height: calc(11px * 9);
  border: 2px solid var(--c);
  border-radius: 50%;
  opacity: 0;
  animation: ring 2.4s infinite;
  pointer-events: none;
}

@keyframes ring {
  0% { transform: translate(-50%, -50%) scale(0.4, 0.18); opacity: 0.9; }
  100% { transform: translate(-50%, -50%) scale(1.3, 0.58); opacity: 0; }
}

.badge {
  position: absolute;
  left: 50%;
  bottom: calc(50% + 11px * var(--k) * 2);
  width: calc(11px * 5.5);
  height: calc(11px * 5.5);
  transform: translateX(-50%);
  animation: float 3s ease-in-out infinite;
}

@keyframes float { 50% { transform: translate(-50%, -7px); } }

.bi {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: calc(11px * 2.9);
  background: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.38), rgba(16, 22, 48, 0.8));
  border: 2px solid var(--c);
  box-shadow: 0 0 16px var(--c), inset 0 0 12px rgba(255, 255, 255, 0.18);
  transition: 0.2s;
}

.step:hover .bi {
  transform: scale(1.22);
  box-shadow: 0 0 34px var(--c), inset 0 0 14px rgba(255, 255, 255, 0.3);
}

/* 按下时徽章先缩一下，再弹出模块面板，点击有落点感 */
.step:active .bi {
  transform: scale(0.86);
  box-shadow: 0 0 44px var(--c);
}

.lab {
  position: absolute;
  left: 50%;
  top: calc(50% + 11px * var(--k) * 3.3);
  transform: translateX(-50%);
  white-space: nowrap;
  font-size: max(12px, calc(11px * 1.5));
  letter-spacing: 0.2em;
  text-indent: 0.2em;
  padding: 2px 10px;
  border-radius: 99px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid var(--c);
  transition: 0.2s;
}

.step:hover .lab { background: var(--c); color: #000; }

/* 脚印标签右上角的页面数：一眼看出这个模块里还有几个页面 */
.lab-n {
  display: inline-block;
  margin-left: 5px;
  padding: 0 4px;
  border-radius: 99px;
  font-style: normal;
  font-size: 0.78em;
  line-height: 1.5;
  background: var(--c);
  color: #06080f;
}

.step:hover .lab-n {
  background: #06080f;
  color: var(--c);
}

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
  .step { --s: 0.46; }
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
