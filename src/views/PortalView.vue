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

      <!-- 登月舱：停在宇航员左后方，舱门打开、舷梯放下来 -->
      <svg class="lander" viewBox="0 0 180 170" aria-hidden="true">
        <defs>
          <linearGradient id="portal-foil" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#f2d98a" />
            <stop offset=".45" stop-color="#c9a44f" />
            <stop offset="1" stop-color="#7d622f" />
          </linearGradient>
          <linearGradient id="portal-lm-body" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#e6ebf0" />
            <stop offset=".5" stop-color="#aeb7c1" />
            <stop offset="1" stop-color="#707b88" />
          </linearGradient>
          <radialGradient id="portal-lm-shadow">
            <stop offset="0" stop-color="#000" stop-opacity=".38" />
            <stop offset="1" stop-color="#000" stop-opacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="90" cy="159" rx="76" ry="9" fill="url(#portal-lm-shadow)" />
        <!-- 四条着陆腿与圆形脚垫 -->
        <g stroke="#6f787c" stroke-width="5.5" stroke-linecap="round" fill="none">
          <path d="M62 101 26 154M118 101 154 154M76 106 62 154M104 106 118 154" />
        </g>
        <g fill="#8b9498" stroke="#5e676b" stroke-width="1.2">
          <ellipse cx="26" cy="155" rx="11" ry="3.4" /><ellipse cx="154" cy="155" rx="11" ry="3.4" />
          <ellipse cx="62" cy="155" rx="9" ry="3" /><ellipse cx="118" cy="155" rx="9" ry="3" />
        </g>
        <!-- 下降级：金箔包裹 -->
        <path d="M57 70h66l15 38H42Z" fill="url(#portal-foil)" stroke="#8a6d34" stroke-width="1.4" />
        <path d="M58 78h64M50 92h80M46 101h88" stroke="#f7e2a0" stroke-width="1.6" opacity=".35" />
        <path d="M68 72v34M112 72v34" stroke="#a2813d" stroke-width="1.4" opacity=".65" />
        <rect x="48" y="104" width="84" height="11" rx="4" fill="#7b6131" />
        <path d="M81 115h18l6 14H75Z" fill="#4b5257" stroke="#343b40" stroke-width="1.2" />
        <!-- 上升级与打开的舱门 -->
        <path d="M64 35h52l9 37H55Z" fill="url(#portal-lm-body)" stroke="#8995a1" stroke-width="1.3" />
        <path d="M69 39h42l5 28H64Z" fill="#c3ccd6" opacity=".55" />
        <rect x="72" y="45" width="27" height="27" rx="4" fill="#1b2735" stroke="#aeb8c4" stroke-width="1.4" />
        <rect x="75" y="48" width="21" height="21" rx="3" fill="#2b3d52" />
        <path d="M99 47l13-5v31l-13-5Z" fill="#8793a1" stroke="#5d6875" stroke-width="1.2" />
        <path d="M79 54h13M79 60h13" stroke="#6fc7f0" stroke-width="1.2" opacity=".55" />
        <!-- 舷梯 -->
        <path d="M81 72v52M97 72v52" stroke="#c6cdd4" stroke-width="3" stroke-linecap="round" />
        <path d="M81 83h16M81 94h16M81 105h16M81 116h16" stroke="#c6cdd4" stroke-width="2.2" stroke-linecap="round" />
        <!-- 天线与姿态喷口 -->
        <path d="M116 36l15-23" stroke="#aeb8c4" stroke-width="2.2" />
        <ellipse cx="134" cy="11" rx="15" ry="6.5" fill="#d5dce4" stroke="#8f9aa6" stroke-width="1.2" transform="rotate(-24 134 11)" />
        <path d="M55 36l-8-9M125 36l8-9" stroke="#98a3af" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 宇航员：画面左侧，挥手。渐变 + 分件阴影，避免像纯色积木 -->
      <svg class="astro" viewBox="0 0 120 200" aria-hidden="true">
        <defs>
          <linearGradient id="portal-suit" x1="0" y1="0" x2="1" y2="0.9">
            <stop offset="0" stop-color="#fcfdff" />
            <stop offset=".45" stop-color="#e1e7ef" />
            <stop offset="1" stop-color="#a3adbd" />
          </linearGradient>
          <linearGradient id="portal-suit-side" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#cbd3de" />
            <stop offset="1" stop-color="#8995a6" />
          </linearGradient>
          <linearGradient id="portal-pack" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#c8d0da" />
            <stop offset="1" stop-color="#737f90" />
          </linearGradient>
          <radialGradient id="portal-visor" cx=".28" cy=".22" r=".95">
            <stop offset="0" stop-color="#bfe4ff" />
            <stop offset=".28" stop-color="#4b83d3" />
            <stop offset=".68" stop-color="#12255a" />
            <stop offset="1" stop-color="#060b20" />
          </radialGradient>
          <radialGradient id="portal-astro-shadow">
            <stop offset="0" stop-color="#000" stop-opacity=".42" />
            <stop offset="1" stop-color="#000" stop-opacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="69" cy="193" rx="40" ry="7" fill="url(#portal-astro-shadow)" />
        <g class="astro-body">
          <!-- 生命维持背包藏在躯干后面，只露侧边 -->
          <rect x="17" y="80" width="31" height="60" rx="9" fill="url(#portal-pack)" stroke="#667383" stroke-width="1.1" />
          <rect x="20" y="86" width="24" height="14" rx="3" fill="#8b98a9" opacity=".7" />
          <path d="M45 88q8 3 7 13" fill="none" stroke="#7d8a9c" stroke-width="2.6" stroke-linecap="round" />
          <!-- 双腿：分节、膝部铰链 -->
          <path d="M45 130h21v45q0 5-5 5H48q-5 0-5-5Z" fill="url(#portal-suit)" stroke="#98a3b2" stroke-width="1.1" />
          <path d="M66 130h21v45q0 5-5 5H71q-5 0-5-5Z" fill="url(#portal-suit-side)" stroke="#8894a4" stroke-width="1.1" />
          <path d="M46 152h19M47 157h18M67 152h19M68 157h18" stroke="#93a0b0" stroke-width="1.5" opacity=".7" fill="none" />
          <rect x="45" y="145" width="21" height="3.5" rx="1.8" fill="#cbd3dd" opacity=".85" />
          <rect x="66" y="145" width="21" height="3.5" rx="1.8" fill="#b2bcc9" opacity=".85" />
          <!-- 月面靴 -->
          <path d="M43 178h23v9q0 6-7 6H43q-4 0-4-5v-5q0-5 4-5Z" fill="#939dad" stroke="#687382" stroke-width="1.2" />
          <path d="M66 178h23q4 0 4 5v5q0 5-4 5H66Z" fill="#7e899a" stroke="#5f6a79" stroke-width="1.2" />
          <path d="M39 192h27M66 192h27" stroke="#c6ccd5" stroke-width="2.2" opacity=".5" stroke-linecap="round" />
          <!-- 躯干：肩宽腰收，侧缝与胸部控制台 -->
          <path d="M48 73q-14 2-17 16l-2 30q0 17 13 22h34q13-5 13-22l-2-30q-3-14-17-16Z" fill="url(#portal-suit)" stroke="#99a4b3" stroke-width="1.3" />
          <path d="M76 79q6 5 6 17v30q0 9-6 14" fill="none" stroke="#9aa5b4" stroke-width="1.6" opacity=".6" />
          <path d="M43 82q-4 5-4 14v28" fill="none" stroke="#fff" stroke-width="1.4" opacity=".55" />
          <rect x="52" y="91" width="27" height="18" rx="5" fill="#3e4a61" stroke="#8a97a9" stroke-width="1" />
          <rect x="55" y="94" width="21" height="12" rx="3" fill="#28334a" />
          <path d="M57 98h17M57 102h11" stroke="#7fd0ff" stroke-width="1.3" opacity=".75" stroke-linecap="round" />
          <path d="M60 116h11l-2 7h-7Z" fill="#c9d2de" stroke="#98a3b2" stroke-width=".7" />
          <!-- 左臂自然下垂，带手套 -->
          <g transform="rotate(-6 42 86)">
            <rect x="29" y="83" width="17" height="47" rx="8" fill="url(#portal-suit-side)" stroke="#98a3b2" stroke-width="1.1" />
            <path d="M31 110h13" stroke="#a9b4c3" stroke-width="2" opacity=".65" />
            <path d="M31 126q7-5 14 0v9q0 7-7 7t-7-7Z" fill="#adb8c7" stroke="#7f8b9c" stroke-width="1" />
            <path d="M33 131h10" stroke="#e3e9f1" stroke-width="1.2" opacity=".7" />
          </g>
          <!-- 右臂挥手：肩关节固定在躯干上，手臂绕它转动 -->
          <circle cx="84" cy="84" r="10" fill="#b5bfcd" stroke="#8692a3" stroke-width="1" />
          <g transform="rotate(20 89 84)">
            <g class="astro-arm">
              <circle cx="89" cy="84" r="9" fill="#b5bfcd" stroke="#8692a3" stroke-width="1" />
              <rect x="83" y="40" width="16" height="46" rx="8" fill="url(#portal-suit)" stroke="#98a3b2" stroke-width="1.1" />
              <path d="M84 62h14" stroke="#a9b4c3" stroke-width="2" opacity=".65" />
              <path d="M82 37q10-7 19 0v8q0 8-9.5 8T82 45Z" fill="#b9c3d1" stroke="#7f8b9c" stroke-width="1" />
              <path d="M85 33v9M90 31v10M95 33v9" stroke="#e3e9f1" stroke-width="1.1" opacity=".6" stroke-linecap="round" />
            </g>
          </g>
          <!-- 头盔：颈环 + 圆壳 + 深色面罩，去掉卡通化的圆形倒影 -->
          <rect x="58" y="67" width="27" height="10" rx="4" fill="#9aa6b6" stroke="#79869a" stroke-width="1" />
          <circle cx="70" cy="46" r="28" fill="url(#portal-suit)" stroke="#939fb0" stroke-width="1.7" />
          <circle cx="70" cy="46" r="24" fill="none" stroke="#fff" stroke-width="1.1" opacity=".5" />
          <ellipse cx="77" cy="48" rx="18.5" ry="15.5" fill="url(#portal-visor)" stroke="#5f6b7d" stroke-width="1.5" />
          <path d="M65 39q7-6 15-4" fill="none" stroke="#fff" stroke-width="3.4" opacity=".38" stroke-linecap="round" />
          <path d="M84 57q3-3 5-7" fill="none" stroke="#8fc7ff" stroke-width="1.8" opacity=".35" stroke-linecap="round" />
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
          :aria-label="`进入模块：${m.name}`"
          :style="{
            left: m.x + '%', top: m.y + '%',
            '--k': stepScale(m.y), '--c': m.color, '--r': stepAngle(m) + 'deg',
            '--d': m.delay + 's'
          }"
          @click="goModule(m)"
        >
          <span class="ring"></span>
          <!-- 一枚大脚印，标识印在踩实的鞋底里，平时被月壤半掩 -->
          <svg class="boot boot-main" viewBox="0 0 40 90"><use href="#portal-boot-shape" /></svg>
          <span class="badge"><span class="bi">{{ m.icon }}</span></span>
          <span class="dust"></span>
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
          <!-- 踩踏时挤到四周的浅色月壤 -->
          <g fill="#c9cacc" opacity=".3">
            <path d="M19 1.5C31 1.5 39 15 38.5 34C38 48 31 56 20 56C9 56 2 48 1.5 34C1 15 8 1.5 19 1.5Z" transform="translate(1.2 1.8)" />
            <path d="M8 59C13 56 27 56 32 59C36 71 31 89 20 89C9 89 4 71 8 59Z" transform="translate(1.2 1.8)" />
          </g>
          <!-- 压实部分 -->
          <g fill="url(#portal-print-pit)" opacity=".86">
            <path d="M20 3C30.5 3 36.5 16 35.6 33C34.8 46 29 53 20 53C11 53 5.2 46 4.4 33C3.5 16 9.5 3 20 3Z" />
            <path d="M10 61C14.5 58.2 25.5 58.2 30 61C33.5 72 29 85.5 20 85.5C11 85.5 6.5 72 10 61Z" />
          </g>
          <!-- 坑壁：一侧暗、一侧反光，制造下陷的体积 -->
          <g fill="none" stroke-linecap="round">
            <path d="M20 3C11 3 5 16 4.6 33C4 46 10 53 20 53M10 61C6.5 72 11 85.5 20 85.5" stroke="#202228" stroke-width="1.7" opacity=".65" />
            <path d="M20 3C30 3 36 16 35.4 33M30 61C33.5 72 29 85.5 20 85.5" stroke="#f2f2f3" stroke-width="1.3" opacity=".5" />
          </g>
          <!-- Apollo 月面靴的横向防滑纹 -->
          <g fill="none" stroke="#aeb2ba" stroke-width="1.9" opacity=".3" stroke-linecap="round">
            <path d="M10 12H30M8 21H32M7 30H33M8 39H32M10 47H30" />
            <path d="M12 67H28M10.5 74H29.5M12 81H28" />
          </g>
          <!-- 边缘散落的月壤颗粒 -->
          <g fill="#ececee" opacity=".55">
            <circle cx="2.5" cy="20" r="1" /><circle cx="37.5" cy="27" r="1.2" />
            <circle cx="5" cy="55" r=".9" /><circle cx="35" cy="52" r="1" />
            <circle cx="4" cy="70" r="1" /><circle cx="36.5" cy="79" r="1.1" />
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
.hidden .lander,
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

/* 登月舱：左后方着陆，舷梯朝向宇航员 */
.lander {
  position: absolute;
  z-index: 5;
  --lh: min(27vh, 250px, 38vw);
  height: var(--lh);
  left: 9.5%;
  bottom: 3%;
  transform: translateX(-50%);
  filter: drop-shadow(0 8px 8px rgba(0, 0, 0, 0.5));
  transition: opacity 0.4s;
  pointer-events: none;
}

/* 宇航员：刚从舱门出来，站在舷梯旁挥手 */
.astro {
  position: absolute;
  z-index: 6;
  --ah: min(33vh, 310px, 44vw);
  height: var(--ah);
  left: 15%;
  bottom: 3%;
  transform: translateX(-50%);
  filter: drop-shadow(0 8px 6px rgba(0, 0, 0, 0.45));
  transition: opacity 0.4s;
  pointer-events: none;
}

.astro-arm {
  transform-origin: 89px 84px;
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
  width: calc(11px * 1.4 * var(--k));
  height: calc(11px * 3.1 * var(--k));
  opacity: 0.62;
}

/* 六枚入口脚印：比中途的小脚印大一档，标识才有地方嵌进去 */
.boot-main {
  position: absolute;
  left: 50%;
  top: 50%;
  width: calc(11px * 4.2 * var(--k));
  height: calc(11px * 8.4 * var(--k));
  transform: translate(-50%, -50%) rotate(var(--r)) scale(1.02, 0.62);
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
  top: calc(50% - 11px * var(--k) * 0.9);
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

/* 标识嵌在踩实的鞋底里；平时和脚印同为月壤灰，像被灰尘半掩 */
.badge {
  position: absolute;
  left: 50%;
  top: calc(50% - 11px * var(--k) * 0.9);
  width: calc(11px * 3.2 * var(--k));
  height: calc(11px * 3.2 * var(--k));
  transform: translate(-50%, -50%);
  border-radius: 50%;
  overflow: hidden;
  background-image:
    radial-gradient(circle at 34% 30%, rgba(255, 255, 255, 0.85) 0 6%, transparent 26%),
    radial-gradient(circle at 66% 70%, var(--c) 0 16%, transparent 46%),
    radial-gradient(circle at 50% 50%, #0a1323 0 66%, #162238 100%);
  background-size: 170% 170%, 160% 160%, 100% 100%;
  background-position: 12% 12%, 88% 88%, center;
  border: 2px solid rgba(158, 158, 158, 0.6);
  box-shadow: inset 0 3px 7px rgba(0, 0, 0, 0.62), 0 0 4px rgba(0, 0, 0, 0.35);
  filter: grayscale(1) brightness(0.68);
  display: grid;
  place-items: center;
  transition: filter 0.38s 0.16s, border-color 0.38s 0.16s, box-shadow 0.38s 0.16s;
}

/* 液体层：灰尘吹开之后才显形，色团和环向流光一起转动 */
.badge::before {
  content: '';
  position: absolute;
  inset: -55%;
  z-index: 1;
  opacity: 0;
  background-image:
    radial-gradient(circle at 28% 32%, rgba(255, 255, 255, 0.8) 0 8%, transparent 26%),
    radial-gradient(circle at 72% 68%, var(--c) 0 26%, transparent 52%),
    conic-gradient(from 0deg, transparent 0 25%, var(--c) 38%, rgba(255, 255, 255, 0.35) 46%, var(--c) 54%, transparent 68% 100%);
  background-size: 180% 180%, 170% 170%, 100% 100%;
  background-position: 0% 0%, 100% 100%, center;
  filter: blur(1.5px);
  mix-blend-mode: screen;
  pointer-events: none;
  transition: opacity 0.3s 0.22s;
}

.badge::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  background: radial-gradient(ellipse 62% 24% at 50% 118%, rgba(255, 255, 255, 0.5), transparent 72%);
  transform: translateY(30%);
  opacity: 0.35;
  pointer-events: none;
}

.step:hover .badge::after {
  animation: badgeWave 1.6s ease-in-out 0.22s infinite;
}

.step:hover .badge {
  filter: none;
  border-color: var(--c);
  box-shadow: inset 0 0 16px rgba(255, 255, 255, 0.28), 0 0 32px var(--c);
  animation: badgeLiquid 2.8s linear 0.12s infinite;
}

.step:hover .badge::before {
  opacity: 1;
  animation: badgeFluid 2.2s linear 0.22s infinite, badgeSwirl 3.4s linear 0.22s infinite;
}

@keyframes badgeLiquid {
  0% { background-position: 12% 12%, 88% 88%, center; }
  33% { background-position: 92% 28%, 8% 72%, center; }
  66% { background-position: 30% 92%, 70% 8%, center; }
  100% { background-position: 12% 12%, 88% 88%, center; }
}

@keyframes badgeFluid {
  0% { background-position: 0% 0%, 100% 100%, center; }
  50% { background-position: 100% 38%, 0% 62%, center; }
  100% { background-position: 0% 0%, 100% 100%, center; }
}

@keyframes badgeSwirl {
  from { transform: rotate(0deg) scale(1); }
  to { transform: rotate(360deg) scale(1.06); }
}

@keyframes badgeWave {
  0%, 100% { transform: translateY(42%); opacity: 0.3; }
  50% { transform: translateY(-38%); opacity: 0.9; }
}

/* 盖在标识上的月壤：平时与脚印同色，悬停时被风吹散 */
.dust {
  position: absolute;
  left: 50%;
  top: calc(50% - 11px * var(--k) * 0.9);
  width: calc(11px * 3.5 * var(--k));
  height: calc(11px * 3.5 * var(--k));
  transform: translate(-50%, -50%);
  border-radius: 50%;
  z-index: 3;
  pointer-events: none;
  background-image:
    radial-gradient(circle at 26% 62%, rgba(196, 196, 196, 0.95) 0 30%, transparent 58%),
    radial-gradient(circle at 68% 36%, rgba(154, 154, 154, 0.9) 0 28%, transparent 55%),
    linear-gradient(120deg, rgba(182, 182, 182, 0.82), rgba(116, 116, 116, 0.62));
  box-shadow: inset 0 0 8px rgba(60, 60, 60, 0.5);
  transition: opacity 0.38s ease, transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);
}

.dust::before {
  content: '';
  position: absolute;
  left: 18%;
  top: 42%;
  width: 2px;
  height: 2px;
  border-radius: 50%;
  background: #d8d8d8;
  box-shadow: 5px -4px 0 #bcbcbc, 10px 3px 0 #e0e0e0, -4px 7px 0 #a9a9a9, 15px -7px 0 #efefef;
  transition: transform 0.52s ease, opacity 0.4s ease;
}

.dust::after {
  content: '';
  position: absolute;
  inset: -18%;
  background: linear-gradient(100deg, transparent 32%, rgba(255, 255, 255, 0.45) 48%, transparent 62%);
  opacity: 0;
}

.step:hover .dust {
  opacity: 0;
  transform: translate(calc(-50% + 16px), calc(-50% - 7px)) scale(1.35) rotate(10deg);
}

.step:hover .dust::before { transform: translate(24px, -12px); opacity: 0; }
.step:hover .dust::after { animation: gust 0.55s ease-out; }

@keyframes gust {
  0% { opacity: 0.85; transform: translateX(-55%); }
  100% { opacity: 0; transform: translateX(65%); }
}

.bi {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  font-size: calc(11px * 2.1 * var(--k));
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85), 0 0 8px rgba(0, 0, 0, 0.6);
  filter: grayscale(1) brightness(0.62);
  opacity: 0.58;
  transition: transform 0.2s, filter 0.38s 0.16s, opacity 0.38s 0.16s;
}

.step:hover .bi { transform: scale(1.12); filter: none; opacity: 1; }

/* 按下时徽章先缩一下，再弹出模块面板，点击有落点感 */
.step:active .bi { transform: scale(0.9); }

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
