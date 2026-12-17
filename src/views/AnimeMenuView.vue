<template>
  <div ref="rootRef" class="anime-menu">
    <WorldMenu />

    <div class="am-bg">
      <span v-for="i in 18" :key="i" class="am-star" :style="starStyle(i)"></span>
    </div>

    <div class="am-scroll">
      <!-- 首屏大字 -->
      <header class="am-hero">
        <div ref="eyebrowRef" class="am-eyebrow">HYCBOX · MODULE NAVIGATOR</div>
        <h1 ref="titleRef" class="am-title" data-text="EXPLORE MODULES">EXPLORE MODULES</h1>
        <p ref="subRef" class="am-sub">
          <span class="am-sub-cn">选择一个世界，开始探索</span>
          · {{ totalPages }} 个页面 · {{ modules.length }} 大模块
        </p>
        <div class="am-scroll-hint">SCROLL TO EXPLORE <span>↓</span></div>
      </header>

      <!-- 模块卡片 -->
      <main class="am-grid">
        <article
          v-for="(mod, idx) in modules"
          :key="mod.id"
          ref="cardEls"
          class="am-card"
          :class="{ open: activeId === mod.id }"
          :style="{ '--accent': mod.color, '--delay': idx * 70 + 'ms' }"
          @click="toggle(mod.id)"
        >
          <div class="am-card-glow"></div>
          <div class="am-card-top">
            <div class="am-card-icon">{{ mod.icon }}</div>
            <div class="am-card-count">{{ mod.children.length }}</div>
          </div>
          <div class="am-card-en">{{ mod.en }}</div>
          <h2 class="am-card-name">{{ mod.name }}</h2>
          <div class="am-card-hint">{{ mod.hint }}</div>
          <div class="am-card-open">{{ activeId === mod.id ? '收起 −' : '展开 +' }}</div>

          <!-- 展开的子页面分组 -->
          <transition name="am-expand">
            <div v-if="activeId === mod.id" class="am-card-detail" @click.stop>
              <div v-for="sec in sectionsOf(mod.children)" :key="sec.title" class="am-sec">
                <div v-if="sec.title" class="am-sec-title">{{ sec.title }}</div>
                <div class="am-sec-items">
                  <router-link
                    v-for="item in sec.items"
                    :key="item.route + item.name"
                    :to="item.route"
                    class="am-page"
                    :title="item.desc"
                  >
                    <span class="am-page-dot"></span>
                    <span class="am-page-name">{{ item.name }}</span>
                    <span class="am-page-go">›</span>
                  </router-link>
                </div>
              </div>
            </div>
          </transition>
        </article>
      </main>

      <footer class="am-footer">
        <span>HYCBOX</span> · 动效模块导航 · 数据来自 site/modules.js
      </footer>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, nextTick } from 'vue'
import WorldMenu from '../components/WorldMenu.vue'
import { SITE_MODULES, TOTAL_PAGES, sectionsOf } from '../site/modules.js'
import { animate, stagger, scrambleText, splitText, utils } from '../vendor/anime.esm.js'

const rootRef = ref(null)
const titleRef = ref(null)
const eyebrowRef = ref(null)
const subRef = ref(null)
const cardEls = ref([])
const activeId = ref('')
const totalPages = TOTAL_PAGES

const MODULE_COLORS = {
  home: '#b388ff',
  cosmos: '#a18cd1',
  life: '#38ef7d',
  knowledge: '#ffd200',
  sport: '#ff416c',
  games: '#00f2fe',
  lab: '#00c6ff'
}
const modules = computed(() =>
  SITE_MODULES.map((m) => ({ ...m, color: MODULE_COLORS[m.id] || '#7aa2ff' }))
)

function starStyle(i) {
  const x = (i * 37) % 100
  const y = (i * 61) % 100
  const s = 1 + (i % 4) * 0.6
  return {
    left: x + '%',
    top: y + '%',
    width: s + 'px',
    height: s + 'px',
    opacity: 0.15 + (i % 5) * 0.1,
    animationDelay: (i % 7) * 0.6 + 's'
  }
}

function toggle(id) {
  activeId.value = activeId.value === id ? '' : id
}

let cleanup = []
onMounted(async () => {
  await nextTick()
  const root = rootRef.value
  if (!root) return

  // 大字标题：拆分为字符，逐个 3D 翻转 + 模糊飞入
  try {
    const { chars } = splitText(titleRef.value)
    cleanup.push(() => utils.remove(chars))
    animate(chars, {
      opacity: [0, 1],
      filter: ['blur(14px)', 'blur(0px)'],
      translateY: [40, 0],
      rotateX: [-70, 0],
      duration: 900,
      delay: stagger(28),
      ease: 'out(3)'
    })
  } catch (e) {
    console.warn('[anime-menu] title animation skipped', e)
  }

  // eyebrow：scramble 打字打乱（纯文本元素，安全）
  try {
    animate(eyebrowRef.value, {
      opacity: [0, 1],
      innerHTML: scrambleText({ cursor: '░▒▓█' }),
      duration: 1100,
      delay: 120
    })
  } catch (e) {
    console.warn('[anime-menu] scramble skipped', e)
  }

  // 副标题淡入
  animate(subRef.value, { opacity: [0, 1], translateY: [16, 0], duration: 800, delay: 700, ease: 'out(3)' })

  // 模块卡片交错飞入
  const cards = cardEls.value.filter(Boolean)
  animate(cards, {
    opacity: [0, 1],
    translateY: [70, 0],
    scale: [0.9, 1],
    duration: 850,
    delay: stagger(80, { start: 500 }),
    ease: 'out(3)'
  })

  // 卡片 hover：图标旋转 + 轻微放大（事件委托式，避免逐卡绑定）
  cards.forEach((card) => {
    const icon = card.querySelector('.am-card-icon')
    const enter = () => {
      animate(card, { translateY: -8, scale: 1.02, duration: 320, ease: 'out(3)' })
      if (icon) animate(icon, { rotate: [0, 12, -8, 0], scale: 1.15, duration: 520, ease: 'out(3)' })
    }
    const leave = () => {
      animate(card, { translateY: 0, scale: 1, duration: 380, ease: 'out(3)' })
      if (icon) animate(icon, { scale: 1, duration: 300, ease: 'out(3)' })
    }
    card.addEventListener('mouseenter', enter)
    card.addEventListener('mouseleave', leave)
    cleanup.push(() => {
      card.removeEventListener('mouseenter', enter)
      card.removeEventListener('mouseleave', leave)
    })
  })
})

onUnmounted(() => {
  cleanup.forEach((fn) => { try { fn() } catch (e) {} })
})
</script>

<style scoped>
.anime-menu {
  position: relative;
  min-height: 100vh;
  height: 100vh;
  overflow: hidden;
  background: radial-gradient(ellipse at 50% -10%, #161a2e 0%, #080a14 45%, #05060c 100%);
  color: #e8ecff;
  font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
}

.am-bg { position: absolute; inset: 0; pointer-events: none; z-index: 0; }
.am-star {
  position: absolute;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 6px #9ec1ff;
  animation: twinkle 4s ease-in-out infinite;
}
@keyframes twinkle { 0%, 100% { opacity: .12; transform: scale(.8); } 50% { opacity: .9; transform: scale(1.4); } }

.am-scroll {
  position: relative;
  z-index: 1;
  height: 100%;
  overflow-y: auto;
  padding: 0 clamp(20px, 6vw, 90px) 60px;
  scrollbar-width: thin;
  scrollbar-color: #3a4570 transparent;
}

.am-hero {
  min-height: 62vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding-top: 80px;
  position: relative;
}
.am-eyebrow {
  font-size: 12px;
  letter-spacing: .42em;
  color: #7d8fc9;
  margin-bottom: 18px;
  font-weight: 600;
}
.am-title {
  font-size: clamp(46px, 9vw, 132px);
  line-height: .98;
  font-weight: 800;
  letter-spacing: -.02em;
  margin: 0;
  background: linear-gradient(100deg, #fff 0%, #b9c8ff 40%, #ff9bd2 70%, #ffd98a 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  perspective: 600px;
}
.am-title :deep(.char) { display: inline-block; will-change: transform, opacity; }
.am-sub {
  margin-top: 22px;
  font-size: clamp(14px, 1.6vw, 20px);
  color: #9fb0e0;
  opacity: 0;
}
.am-sub-cn { color: #e8ecff; font-weight: 600; }
.am-scroll-hint {
  position: absolute;
  bottom: 30px;
  left: 0;
  font-size: 11px;
  letter-spacing: .3em;
  color: #6679b3;
}
.am-scroll-hint span { display: inline-block; margin-left: 8px; animation: bob 1.6s ease-in-out infinite; }
@keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(6px); } }

.am-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 20px;
  padding: 10px 0 40px;
}
.am-card {
  position: relative;
  border: 1px solid rgba(255,255,255,.1);
  border-radius: 18px;
  padding: 26px 26px 22px;
  background: linear-gradient(155deg, rgba(255,255,255,.07), rgba(255,255,255,.02));
  backdrop-filter: blur(8px);
  cursor: pointer;
  overflow: hidden;
  opacity: 0;
  min-height: 190px;
  transition: border-color .3s, box-shadow .3s;
  will-change: transform;
}
.am-card::before {
  content: '';
  position: absolute; inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(140deg, var(--accent), transparent 60%);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  opacity: .35;
  pointer-events: none;
}
.am-card:hover, .am-card.open { border-color: var(--accent); box-shadow: 0 12px 40px -12px var(--accent); }
.am-card-glow {
  position: absolute;
  width: 180px; height: 180px;
  right: -60px; top: -60px;
  background: radial-gradient(circle, var(--accent), transparent 68%);
  opacity: .16;
  border-radius: 50%;
  pointer-events: none;
  transition: opacity .35s;
}
.am-card:hover .am-card-glow, .am-card.open .am-card-glow { opacity: .34; }
.am-card-top { display: flex; justify-content: space-between; align-items: flex-start; }
.am-card-icon { font-size: 46px; line-height: 1; filter: drop-shadow(0 4px 12px rgba(0,0,0,.4)); }
.am-card-count {
  font-size: 12px;
  color: var(--accent);
  border: 1px solid currentColor;
  border-radius: 20px;
  padding: 2px 10px;
  opacity: .8;
}
.am-card-en {
  margin-top: 22px;
  font-size: 11px;
  letter-spacing: .3em;
  color: var(--accent);
  font-weight: 700;
}
.am-card-name { font-size: 30px; margin: 4px 0 8px; font-weight: 700; }
.am-card-hint { font-size: 13px; color: #9aa8cf; min-height: 20px; }
.am-card-open {
  margin-top: 18px;
  font-size: 12px;
  color: var(--accent);
  letter-spacing: .1em;
  opacity: .85;
}
.am-card.open { grid-column: 1 / -1; }
.am-card.open .am-card-top,
.am-card.open .am-card-en,
.am-card-open { transition: all .3s; }

.am-card-detail {
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid rgba(255,255,255,.1);
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 18px 26px;
}
.am-sec-title {
  font-size: 11px;
  letter-spacing: .18em;
  color: var(--accent);
  opacity: .85;
  margin-bottom: 8px;
  text-transform: uppercase;
}
.am-sec-items { display: grid; gap: 5px; }
.am-page {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 8px;
  color: #cdd6f5;
  text-decoration: none;
  font-size: 13.5px;
  background: rgba(255,255,255,.03);
  transition: background .2s, transform .2s;
}
.am-page:hover { background: rgba(255,255,255,.1); transform: translateX(4px); }
.am-page-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--accent); flex: none; }
.am-page-name { flex: 1; }
.am-page-go { opacity: .45; }
.am-expand-enter-active, .am-expand-leave-active { transition: opacity .3s ease, transform .3s ease; overflow: hidden; }
.am-expand-enter-from, .am-expand-leave-to { opacity: 0; transform: translateY(-10px); }

.am-card-glow { z-index: 0; }
.am-card-top, .am-card-en, .am-card-name, .am-card-hint, .am-card-open, .am-card-detail { position: relative; z-index: 1; }
.am-card-name { color: #fff; }
.am-card.open .am-card-icon { font-size: 34px; }
.am-card.open .am-card-en { margin-top: 10px; }
.am-card.open .am-card-detail { cursor: default; }

.am-footer {
  text-align: center;
  color: #5a6a9c;
  font-size: 12px;
  padding: 24px 0 10px;
  letter-spacing: .05em;
}
.am-footer span { color: #8fa4e8; font-weight: 700; letter-spacing: .2em; }
</style>
