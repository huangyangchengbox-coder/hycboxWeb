<template>
  <div class="poetry" :class="`theme-${poem.theme}`">
    <div class="glow glow-a" aria-hidden="true"></div>
    <div class="glow glow-b" aria-hidden="true"></div>
    <div class="vignette" aria-hidden="true"></div>
    <div class="ink-mist" aria-hidden="true"></div>

    <header class="top">
      <button type="button" class="back" @click="emit('close')">← 图书书架</button>
      <div class="brand">
        <span class="brand-seal">詩</span>
        <div class="brand-text">
          <h1>诗词古文</h1>
          <p>{{ POEMS.length }} 首 · 一字一笔 · 各得其所</p>
        </div>
      </div>
      <div class="dyns">
        <button
          v-for="d in dynastyOptions"
          :key="d"
          type="button"
          class="dyn"
          :class="{ on: dynasty === d }"
          @click="dynasty = d"
        >{{ d }}</button>
      </div>
      <button type="button" class="archive-btn" @click="emit('open-archive')">典藏全书 ›</button>
    </header>

    <main class="stage">
      <aside class="ledger">
        <p class="ledger-head">卷 目</p>
        <div class="ledger-list">
          <button
            v-for="p in shownPoems"
            :key="p.id"
            type="button"
            class="row"
            :class="{ on: p.id === poem.id }"
            @click="select(p)"
          >
            <span class="row-title">{{ p.title }}</span>
            <span class="row-meta">{{ p.author }} · {{ p.genre }}</span>
          </button>
        </div>
      </aside>

      <section class="reading">
        <div class="scroll">
          <span v-if="withRod" class="rod" aria-hidden="true"></span>

          <article
            :key="renderKey"
            class="surface"
            :class="[`carrier-${poem.carrier}`, { instant, 'fx-mode': EFFECT_BY_ID[poem.id] }, EFFECT_BY_ID[poem.id] ? `fx-${EFFECT_BY_ID[poem.id]}` : '']"
            :style="{ '--total': totalMs }"
            @click="replay"
          >
            <div v-if="poem.carrier === 'bamboo'" class="slats" aria-hidden="true">
              <span v-for="n in 18" :key="n" class="slat" :style="{ '--n': n }"></span>
            </div>
            <span v-if="poem.carrier === 'fan'" class="fan-ribs" aria-hidden="true"></span>
            <PoemParticles
              v-if="EFFECT_BY_ID[poem.id]"
              :key="`${poem.id}-${renderKey}-${instant}`"
              :poem="poem"
              :effect="EFFECT_BY_ID[poem.id]"
              :instant="instant"
            />
            <span v-if="poem.carrier === 'sand'" class="sand-wind" aria-hidden="true"></span>

            <div class="poem-head">
              <h2 class="pt">
                <span
                  v-for="(c, i) in titleChars"
                  :key="i"
                  class="char"
                  :data-ch="c.ch"
                  :style="{ '--d': c.d }"
                >{{ c.ch }}</span>
              </h2>
              <p class="by">{{ poem.dynasty }} · {{ poem.author }}</p>
              <p class="genre">{{ poem.genre }}{{ poem.excerpt ? ' · 节选' : '' }}</p>
            </div>

            <div class="poem-lines">
              <p v-for="(chars, li) in charPlan" :key="li" class="line">
                <span
                  v-for="(c, ci) in chars"
                  :key="ci"
                  class="char"
                  :data-ch="c.ch"
                  :style="{ '--d': c.d }"
                >{{ c.ch }}</span>
              </p>
            </div>

            <span class="signature">{{ poem.dynasty }} · {{ poem.author }}</span>
            <span class="seal">{{ poem.author }}</span>
          </article>

          <span v-if="withRod" class="rod" aria-hidden="true"></span>
        </div>

        <footer class="tools">
          <button type="button" class="tool" @click="step(-1)">‹ 上一首</button>
          <span class="count">{{ index + 1 }} / {{ shownPoems.length }}</span>
          <button type="button" class="tool" @click="step(1)">下一首 ›</button>
          <button type="button" class="tool" @click="replay">重 写</button>
          <button type="button" class="tool" :class="{ on: instant }" @click="instant = !instant">
            {{ instant ? '恢复笔迹' : '一瞬成篇' }}
          </button>
          <button type="button" class="tool note-btn" :class="{ on: noteOpen }" @click="noteOpen = !noteOpen">
            {{ noteOpen ? '收起赏析' : '赏 析' }}
          </button>
        </footer>

        <transition name="note">
          <aside v-if="noteOpen" class="note">
            <p class="note-head">{{ poem.dynasty }} · {{ poem.author }}《{{ poem.title }}》</p>
            <p class="note-body">{{ poem.note }}</p>
          </aside>
        </transition>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { POEMS, EFFECT_BY_ID } from '../books/poetry.js'
import PoemParticles from '../components/PoemParticles.vue'

const emit = defineEmits(['close', 'open-archive'])
const props = defineProps({
  initialId: { type: String, default: '' }
})

const dynastyOptions = ['全部', '东晋', '唐', '南唐', '宋']
const dynasty = ref('全部')
const initialPoem = POEMS.find((p) => p.id === props.initialId)
const poem = ref(initialPoem || POEMS[0])
const noteOpen = ref(false)
const instant = ref(false)
const renderKey = ref(0)

const shownPoems = computed(() => (dynasty.value === '全部'
  ? POEMS
  : POEMS.filter((p) => p.dynasty === dynasty.value)))

const index = computed(() => {
  const i = shownPoems.value.findIndex((p) => p.id === poem.value.id)
  return i < 0 ? 0 : i
})

const withRod = computed(() => ['scroll', 'silk', 'bamboo'].includes(poem.value.carrier))

// 长诗加快落笔节奏，短诗放慢，整篇 3~8 秒写完
const charCount = computed(() => poem.value.lines.reduce((sum, line) => sum + [...line].length, 0))
const stepMs = computed(() => Math.max(45, Math.min(120, Math.round(3800 / Math.max(1, charCount.value)))))

const titleChars = computed(() => {
  const step = stepMs.value
  return [...poem.value.title].map((ch, i) => ({ ch, d: Math.round(i * step * 1.25) }))
})

const bodyStart = computed(() => {
  const step = stepMs.value
  return Math.round([...poem.value.title].length * step * 1.25 + step * 2)
})

const charPlan = computed(() => {
  const step = stepMs.value
  let clock = bodyStart.value
  return poem.value.lines.map((line) => [...line].map((ch) => {
    const d = clock
    clock += step
    return { ch, d }
  }))
})

const totalMs = computed(() => {
  let last = titleChars.value.length
    ? titleChars.value[titleChars.value.length - 1].d
    : 0
  for (const line of charPlan.value) {
    if (line.length) last = Math.max(last, line[line.length - 1].d)
  }
  return last
})

function select(p) {
  poem.value = p
  noteOpen.value = false
}

function step(delta) {
  const list = shownPoems.value
  if (!list.length) return
  poem.value = list[(index.value + delta + list.length) % list.length]
  noteOpen.value = false
}

function replay() {
  instant.value = false
  renderKey.value += 1
}

watch(poem, () => {
  renderKey.value += 1
  instant.value = false
})

watch(dynasty, () => {
  if (!shownPoems.value.some((p) => p.id === poem.value.id)) {
    poem.value = shownPoems.value[0]
    noteOpen.value = false
  }
})

const onKey = (e) => {
  if (e.key === 'ArrowLeft') step(-1)
  else if (e.key === 'ArrowRight') step(1)
  else if (e.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
.poetry {
  --accent: #c9a86a;
  --glow-a: rgba(96, 144, 220, 0.32);
  --glow-b: rgba(220, 232, 255, 0.18);
  --seal: #a8322a;
  --sheet-h: min(70vh, 620px);
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: radial-gradient(140% 120% at 28% 8%, #16202a 0%, #0c1218 44%, #070a0d 100%);
  color: #e9e4d8;
  font-family: "Kaiti SC", "STKaiti", "KaiTi", "Songti SC", "SimSun", serif;
}

/* ---- 主题光晕 ---- */
.theme-moon { --accent: #9fc0f0; --glow-a: rgba(96, 144, 220, 0.34); --glow-b: rgba(220, 232, 255, 0.2); }
.theme-spring { --accent: #8fd6ab; --glow-a: rgba(104, 196, 146, 0.3); --glow-b: rgba(242, 216, 126, 0.2); }
.theme-bamboo { --accent: #8fc9a5; --glow-a: rgba(84, 162, 118, 0.28); --glow-b: rgba(186, 216, 196, 0.18); }
.theme-snow { --accent: #a9cbee; --glow-a: rgba(138, 188, 230, 0.3); --glow-b: rgba(232, 242, 252, 0.2); }
.theme-autumn { --accent: #d99b58; --glow-a: rgba(214, 146, 74, 0.3); --glow-b: rgba(160, 118, 70, 0.24); }
.theme-river { --accent: #7fc4cf; --glow-a: rgba(74, 154, 170, 0.3); --glow-b: rgba(202, 222, 222, 0.18); }
.theme-dusk { --accent: #e0957f; --glow-a: rgba(196, 112, 96, 0.3); --glow-b: rgba(122, 86, 142, 0.24); }
.theme-ink { --accent: #b9c1c9; --glow-a: rgba(150, 160, 170, 0.24); --glow-b: rgba(92, 102, 112, 0.2); }
.theme-desert { --accent: #e3b672; --glow-a: rgba(214, 150, 74, 0.32); --glow-b: rgba(255, 214, 150, 0.2); }

.glow {
  position: absolute;
  width: 46vw;
  height: 46vw;
  border-radius: 50%;
  filter: blur(80px);
  pointer-events: none;
  z-index: 0;
}
.glow-a {
  top: -14vw;
  left: -6vw;
  background: var(--glow-a);
  animation: drift-a 26s ease-in-out infinite alternate;
}
.glow-b {
  right: -12vw;
  bottom: -16vw;
  background: var(--glow-b);
  animation: drift-b 32s ease-in-out infinite alternate;
}
@keyframes drift-a {
  from { transform: translate3d(0, 0, 0) scale(1); }
  to { transform: translate3d(6vw, 4vw, 0) scale(1.12); }
}
@keyframes drift-b {
  from { transform: translate3d(0, 0, 0) scale(1.05); }
  to { transform: translate3d(-5vw, -3vw, 0) scale(0.95); }
}
.vignette {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: radial-gradient(120% 90% at 50% 45%, transparent 40%, rgba(0, 0, 0, 0.42) 100%);
}
/* 缓慢流动的墨雾 */
.ink-mist {
  position: absolute;
  inset: -20%;
  z-index: 1;
  pointer-events: none;
  opacity: 0.5;
  background:
    radial-gradient(38% 30% at 30% 60%, rgba(20, 30, 36, 0.7), transparent 70%),
    radial-gradient(30% 24% at 70% 40%, rgba(30, 42, 48, 0.6), transparent 72%);
  filter: blur(30px);
  animation: mist 40s ease-in-out infinite alternate;
}
@keyframes mist {
  from { transform: translate3d(-3%, 0, 0) scale(1); }
  to { transform: translate3d(3%, -2%, 0) scale(1.08); }
}

/* ---- 顶栏 ---- */
.top {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  padding: 12px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  background: linear-gradient(180deg, rgba(8, 12, 16, 0.55), transparent);
}
.back {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  padding: 6px 12px;
  color: #d5ebe0;
  cursor: pointer;
  font-size: 12.5px;
  font-family: inherit;
}
.back:hover { border-color: var(--accent); }
.brand { display: flex; align-items: center; gap: 10px; }
.brand-seal {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 1.5px solid var(--seal);
  border-radius: 5px;
  color: var(--seal);
  font-size: 18px;
  background: rgba(168, 50, 42, 0.1);
  transform: rotate(-4deg);
}
.brand-text h1 {
  margin: 0;
  font-size: 18px;
  letter-spacing: 0.18em;
  color: #f4eee1;
}
.brand-text p {
  margin: 2px 0 0;
  font-size: 10.5px;
  letter-spacing: 0.14em;
  color: rgba(233, 228, 216, 0.48);
}
.dyns { margin-left: auto; display: flex; flex-wrap: wrap; gap: 6px; }
.dyn {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 999px;
  padding: 5px 12px;
  color: rgba(233, 228, 216, 0.66);
  font-size: 12px;
  letter-spacing: 0.12em;
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.2s, color 0.2s;
}
.dyn.on {
  border-color: var(--accent);
  color: var(--accent);
  background: rgba(255, 255, 255, 0.06);
}
.archive-btn {
  background: rgba(201, 168, 106, 0.08);
  border: 1px solid rgba(201, 168, 106, 0.42);
  border-radius: 999px;
  padding: 5px 14px;
  color: #e6d3ab;
  font-size: 12px;
  letter-spacing: 0.12em;
  cursor: pointer;
  font-family: inherit;
}
.archive-btn:hover { border-color: var(--accent); color: #fff; }

/* ---- 主体 ---- */
.stage {
  position: relative;
  z-index: 2;
  flex: 1;
  display: flex;
  min-height: 0;
}
.ledger {
  width: 228px;
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 10px 16px;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  min-height: 0;
}
.ledger-head {
  margin: 0 0 2px 8px;
  font-size: 10.5px;
  letter-spacing: 0.42em;
  color: rgba(233, 228, 216, 0.36);
}
.ledger-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-right: 2px;
}
.ledger-list::-webkit-scrollbar { width: 5px; }
.ledger-list::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.14); border-radius: 3px; }
.row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 8px 10px;
  border: 0;
  border-left: 2px solid transparent;
  border-radius: 0 8px 8px 0;
  background: transparent;
  color: rgba(233, 228, 216, 0.72);
  text-align: left;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.2s, border-color 0.2s, color 0.2s;
}
.row:hover { background: rgba(255, 255, 255, 0.04); }
.row.on {
  border-left-color: var(--accent);
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.07), transparent);
  color: #f7f1e3;
}
.row-title { font-size: 14px; letter-spacing: 0.08em; }
.row-meta { font-size: 10.5px; letter-spacing: 0.05em; color: rgba(233, 228, 216, 0.4); }

.reading {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 10px 18px 12px;
}
.scroll {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(6px, 1vw, 14px);
  overflow-x: auto;
  overflow-y: hidden;
  padding: 14px 4px;
}
.scroll::-webkit-scrollbar { height: 6px; }
.scroll::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.16); border-radius: 3px; }

/* 卷轴轴头 */
.rod {
  position: relative;
  width: 13px;
  height: var(--sheet-h);
  flex: 0 0 auto;
  border-radius: 7px;
  background: linear-gradient(90deg, #241a12, #6b4a2c 40%, #8a6540 52%, #33241a);
  box-shadow: 0 16px 30px rgba(0, 0, 0, 0.55), inset 0 0 3px rgba(0, 0, 0, 0.65);
}
.rod::before,
.rod::after {
  content: '';
  position: absolute;
  left: 50%;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  transform: translateX(-50%);
  background: radial-gradient(circle at 35% 30%, #a8794a, #4a3220 62%, #221710);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.5);
}
.rod::before { top: -12px; }
.rod::after { bottom: -12px; }

/* ---- 书写载体基座 ---- */
.surface {
  --ink: #2c2318;
  --ink-soft: #6b5842;
  --paper-edge: rgba(120, 92, 54, 0.22);
  position: relative;
  height: var(--sheet-h);
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  gap: clamp(10px, 1.2vw, 20px);
  padding: clamp(18px, 2.4vh, 30px) clamp(18px, 2.2vw, 34px) clamp(54px, 6vh, 68px);
  border-radius: 3px;
  color: var(--ink);
  isolation: isolate;
  overflow: hidden;
  cursor: pointer;
  background:
    radial-gradient(120% 90% at 80% 12%,
      rgba(255, 252, 242, 0.99),
      rgba(247, 240, 224, 0.97) 45%,
      rgba(234, 223, 199, 0.95) 100%);
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.55),
    inset 0 0 70px rgba(150, 118, 70, 0.16),
    inset 0 0 0 1px var(--paper-edge);
  animation: surface-in 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}
@keyframes surface-in {
  from { opacity: 0; transform: translateY(16px) scale(0.985); }
  to { opacity: 1; transform: none; }
}

/* 纸纹（所有载体共用） */
.surface::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0.5;
  mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.32'/%3E%3C/svg%3E");
}

/* 文字层抬高到装饰之上 */
.poem-head,
.poem-lines {
  position: relative;
  z-index: 2;
}

/* ---- 载体：卷轴（默认） ---- */

/* ---- 载体：竹简 ---- */
.carrier-bamboo {
  --ink: #2a2114;
  --ink-soft: #5c4a2c;
  --paper-edge: rgba(92, 64, 26, 0.55);
  background: #b99e6b;
  border-radius: 2px;
  padding-left: clamp(26px, 3vw, 44px);
  padding-right: clamp(26px, 3vw, 44px);
  box-shadow: 0 26px 60px rgba(0, 0, 0, 0.55), inset 0 0 50px rgba(92, 64, 26, 0.5);
}
.carrier-bamboo::before { opacity: 0.22; }
.slats {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  gap: 2px;
  pointer-events: none;
}
.slat {
  position: relative;
  flex: 1 1 0;
  background: linear-gradient(90deg, #b39760, #d2bc8c 32%, #bda26d 70%, #a98d56);
  box-shadow: inset 0 0 6px rgba(90, 62, 22, 0.35);
  animation: slat-drop 0.55s cubic-bezier(0.2, 0.8, 0.3, 1) both;
  animation-delay: calc(var(--n) * 32ms);
}
.slat::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 34%;
  height: 4px;
  background: linear-gradient(180deg, rgba(96, 66, 26, 0.3), rgba(255, 255, 255, 0.2));
}
/* 竹节错落，避免连成一条"折痕" */
.slat:nth-child(2n)::after { top: 63%; }
.slat:nth-child(3n)::after { top: 47%; }
.slat:nth-child(5n)::after { top: 78%; }
@keyframes slat-drop {
  from { opacity: 0; transform: translateY(-16px); }
  to { opacity: 1; transform: none; }
}

/* ---- 载体：摩崖石刻 ---- */
.carrier-stone {
  --ink: #f1e5cc;
  --ink-soft: #bdb29d;
  --seal: #e0553f;
  --paper-edge: rgba(0, 0, 0, 0.45);
  border-radius: 2px;
  background:
    radial-gradient(100% 80% at 28% 8%, rgba(255, 255, 255, 0.1), transparent 60%),
    radial-gradient(120% 120% at 70% 110%, #3c3a35, #55534d 46%, #3e3c37 100%);
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.6),
    inset 0 0 80px rgba(0, 0, 0, 0.55),
    inset 0 0 0 1px var(--paper-edge);
}
.carrier-stone::before { opacity: 0.8; mix-blend-mode: overlay; }
.carrier-stone .line,
.carrier-stone .pt { text-shadow: 0 1px 1px rgba(0, 0, 0, 0.8), 0 0 2px rgba(0, 0, 0, 0.5); }

/* ---- 载体：绢帛 ---- */
.carrier-silk {
  --ink: #eedfae;
  --ink-soft: #b39d6d;
  --seal: #c94a3a;
  --paper-edge: rgba(220, 190, 120, 0.3);
  background:
    repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.035) 0 2px, transparent 2px 5px),
    radial-gradient(120% 100% at 20% 0%, #22404b, #16303a 55%, #0d1f27);
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.6),
    inset 0 0 60px rgba(0, 0, 0, 0.45),
    inset 0 0 0 1px var(--paper-edge);
}
.carrier-silk::before { opacity: 0.3; mix-blend-mode: screen; }
.carrier-silk .line { text-shadow: 0 0 10px rgba(238, 223, 174, 0.18); }

/* ---- 载体：灯影 ---- */
.carrier-lantern {
  --ink: #ffe9c2;
  --ink-soft: #d5ae7f;
  --seal: #e2604c;
  --paper-edge: rgba(255, 190, 110, 0.18);
  background:
    radial-gradient(70% 55% at 50% 16%, rgba(255, 206, 128, 0.38), transparent 70%),
    radial-gradient(120% 120% at 50% 50%, #2a211c, #171210 62%, #0d0a09);
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.6),
    0 0 90px rgba(255, 168, 84, 0.22),
    inset 0 0 80px rgba(255, 170, 80, 0.16);
}
.carrier-lantern::before { opacity: 0.24; mix-blend-mode: screen; }
.carrier-lantern .line { text-shadow: 0 0 14px rgba(255, 190, 110, 0.35); }

/* ---- 载体：雪笺 ---- */
.carrier-snow {
  --ink: #24333f;
  --ink-soft: #5b7488;
  --seal: #b03a33;
  --paper-edge: rgba(150, 180, 210, 0.55);
  background: radial-gradient(90% 70% at 30% 10%, #ffffff, #eef6fd 50%, #dbe8f3);
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.45),
    inset 0 0 60px rgba(120, 160, 200, 0.25),
    inset 0 0 0 1px var(--paper-edge);
}
.carrier-snow::before { opacity: 0.3; }
.carrier-snow::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  opacity: 0.8;
  background-image: radial-gradient(circle, rgba(255, 255, 255, 0.95) 0 1.2px, transparent 1.7px);
  background-size: 118px 118px;
  animation: snow-fall 20s linear infinite;
}
@keyframes snow-fall {
  to { background-position: 0 118px; }
}

/* ---- 载体：月下素笺 ---- */
.carrier-moon {
  --ink: #241d13;
  --ink-soft: #6b5a40;
  padding-top: clamp(34px, 6vh, 60px);
  padding-bottom: clamp(70px, 9vh, 96px);
  background:
    radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.92), rgba(248, 243, 226, 0.9) 46%, rgba(235, 226, 202, 0.94) 100%);
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.55),
    0 0 130px rgba(170, 200, 245, 0.22),
    inset 0 0 70px rgba(170, 150, 110, 0.24),
    inset 0 0 0 1px rgba(150, 130, 90, 0.3);
}

/* ---- 载体：沙丘（风吹沙散，字自沙中显出） ---- */
.carrier-sand {
  --ink: #3a2a17;
  --ink-soft: #7b5c35;
  --seal: #b23a2c;
  --paper-edge: rgba(140, 96, 40, 0.35);
  border-radius: 6px;
  background:
    repeating-linear-gradient(172deg, rgba(255, 255, 255, 0.035) 0 1px, transparent 1px 15px),
    repeating-linear-gradient(167deg, rgba(150, 104, 44, 0.05) 0 1px, transparent 1px 24px),
    radial-gradient(90% 60% at 26% 0%, #f7e5bb, transparent 62%),
    radial-gradient(120% 100% at 72% 100%, #e7c489, #d9ae6b 52%, #c99650);
  background-size: 220px 100%, 300px 100%, auto, auto;
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.55),
    inset 0 0 80px rgba(130, 82, 24, 0.26),
    inset 0 0 0 1px var(--paper-edge);
  animation:
    surface-in 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) both,
    sand-drift 24s linear infinite;
}
.carrier-sand::before { opacity: 0.4; }
/* 沙载体的标题与诗句交给 Three.js 粒子渲染 */
.carrier-sand .poem-head,
.carrier-sand .poem-lines { visibility: hidden; }

/* ---- 十种粒子特效的纸面（深色底 + 浅色字） ---- */
.fx-mode {
  --ink: #f2e8d4;
  --ink-soft: rgba(242, 232, 212, 0.62);
  --seal: #e2674f;
  animation: surface-in 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) both;
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.62),
    inset 0 0 80px rgba(0, 0, 0, 0.42),
    inset 0 0 0 1px rgba(255, 255, 255, 0.07);
}
.fx-mode .poem-head,
.fx-mode .poem-lines { visibility: hidden; }
/* WebGL 不可用或上下文丢失时恢复纸面文字，避免空白 */
.fx-mode.no-fx .poem-head,
.fx-mode.no-fx .poem-lines { visibility: visible; }
.fx-mode .signature { color: rgba(242, 232, 212, 0.5); text-shadow: none; }
.fx-sand { background: radial-gradient(120% 100% at 68% 8%, #3a2611, #1c1108 58%, #0b0603 100%); }
.fx-tide { background: radial-gradient(120% 100% at 30% 0%, #0d3350, #06192b 55%, #020a12 100%); }
.fx-fog { background: radial-gradient(120% 100% at 45% 10%, #1f3229, #0e1a15 58%, #050b08 100%); }
.fx-ink { background: radial-gradient(120% 100% at 50% 12%, #262b31, #12161a 58%, #05070a 100%); }
.fx-ice { background: radial-gradient(120% 100% at 40% 0%, #123a56, #08202f 58%, #020a12 100%); }
.fx-firefly { background: radial-gradient(120% 100% at 50% 20%, #102415, #07120a 58%, #020703 100%); }
.fx-petal { background: radial-gradient(120% 100% at 60% 10%, #361a26, #1b0d15 58%, #0a0509 100%); }
.fx-cloud { background: radial-gradient(120% 100% at 50% 8%, #2b3746, #141c26 58%, #060a0f 100%); }
.fx-beam { background: radial-gradient(120% 100% at 50% 50%, #101b2b, #070d16 58%, #020407 100%); }
.fx-dust { background: radial-gradient(120% 100% at 50% 10%, #332711, #1a1308 58%, #080603 100%); }
@keyframes sand-drift {
  from { background-position: 0 0, 0 0, 0 0; }
  to { background-position: 240px 0, 0 0, 0 0; }
}
.carrier-sand .line,
.carrier-sand .pt {
  text-shadow:
    0 1px 0 rgba(255, 246, 218, 0.85),
    0 -1px 1px rgba(74, 46, 12, 0.6),
    1px 1px 3px rgba(74, 46, 12, 0.35);
}
/* 每字一格沙丘：字被沙盖住，到自己的时刻被风自左吹散而显露 */
.carrier-sand .char {
  position: relative;
  z-index: 0;
  animation: none;
  opacity: 1;
}
.carrier-sand .char::before {
  content: '';
  position: absolute;
  inset: -6% -24%;
  z-index: 1;
  border-radius: 42%;
  pointer-events: none;
  background:
    radial-gradient(circle, rgba(255, 249, 230, 0.55) 0 0.5px, transparent 0.8px) 0 0 / 5px 5px,
    radial-gradient(circle, rgba(160, 112, 52, 0.28) 0 0.45px, transparent 0.75px) 2px 3px / 7px 7px,
    linear-gradient(140deg, #f4e0b4, #e4c287 55%, #cda05f);
  box-shadow:
    inset 0 -2px 4px rgba(120, 76, 20, 0.25),
    inset 0 2px 3px rgba(255, 250, 232, 0.5),
    0 2px 4px rgba(120, 76, 20, 0.18);
  animation: grain-blow 0.9s cubic-bezier(0.3, 0.7, 0.3, 1) both;
  animation-delay: calc(var(--d) * 1ms);
}
/* 字形下缘的浅色高光，做出刻入沙面的立体感 */
.carrier-sand .char::after {
  content: attr(data-ch);
  position: absolute;
  left: 0.05em;
  top: 0.05em;
  z-index: -1;
  color: rgba(255, 247, 224, 0.7);
  pointer-events: none;
}
@keyframes grain-blow {
  0% { opacity: 1; transform: translate(0, 0) scale(1); clip-path: inset(0 0 0 0 round 34%); }
  45% { opacity: 0.95; transform: translate(-4px, -2px) scale(1.03); clip-path: inset(0 0 0 32% round 34%); }
  100% { opacity: 0; transform: translate(-15px, -7px) scale(1.12); clip-path: inset(0 0 0 100% round 40%); }
}
/* 持续流动的风沙纹理 */
.sand-wind {
  position: absolute;
  inset: -12% -24%;
  z-index: 4;
  pointer-events: none;
  opacity: 0.5;
  mix-blend-mode: soft-light;
  background:
    repeating-linear-gradient(93deg, transparent 0 18px, rgba(255, 246, 220, 0.35) 18px 19px, transparent 19px 36px),
    repeating-linear-gradient(95deg, transparent 0 30px, rgba(200, 152, 88, 0.22) 30px 31px, transparent 31px 58px);
  animation: wind-move 5s linear infinite;
}
@keyframes wind-move {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(-64px, 0, 0); }
}

/* ---- 载体：折扇 ---- */.carrier-fan {
  width: min(84vw, 880px);
  height: calc(var(--sheet-h) * 0.9);
  justify-content: center;
  padding: clamp(56px, 11vh, 100px) clamp(56px, 8vw, 110px) clamp(40px, 7vh, 70px);
  clip-path: polygon(50% 1%, 96% 24%, 90% 100%, 10% 100%, 4% 24%);
  border-radius: 0;
  background:
    repeating-conic-gradient(from -62deg at 50% 118%, rgba(130, 96, 54, 0.1) 0deg 0.6deg, transparent 0.6deg 11deg),
    radial-gradient(120% 100% at 50% 0%, #fffdf6, #f6eeda 55%, #e8dcc0);
  box-shadow: none;
  filter: drop-shadow(0 26px 40px rgba(0, 0, 0, 0.55));
  animation: fan-open 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}
@keyframes fan-open {
  from { opacity: 0; transform: rotate(-7deg) scale(0.9); }
  to { opacity: 1; transform: none; }
}
.carrier-fan::before { opacity: 0.35; border-radius: 0; }
.carrier-fan .pt { font-size: clamp(17px, 1.6vw, 23px); }
.carrier-fan .line { font-size: clamp(13px, 1.2vw, 18px); letter-spacing: 0.14em; }
.fan-ribs {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: repeating-conic-gradient(from -62deg at 50% 118%, rgba(120, 88, 48, 0.16) 0deg 0.5deg, transparent 0.5deg 11deg);
}

/* ---- 竖排文字 ---- */
.poem-head {
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  gap: clamp(8px, 1vw, 14px);
}
.pt,
.by,
.genre,
.line {
  margin: 0;
  writing-mode: vertical-rl;
  text-orientation: upright;
}
.pt {
  font-size: clamp(21px, 2.1vw, 30px);
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--ink);
}
.by {
  font-size: clamp(12px, 1.05vw, 14px);
  letter-spacing: 0.16em;
  color: var(--ink-soft);
  padding-top: 6px;
  white-space: nowrap;
}
.genre {
  font-size: 10.5px;
  letter-spacing: 0.2em;
  color: var(--ink-soft);
  padding-top: 6px;
  white-space: nowrap;
  opacity: 0.85;
}
.poem-lines {
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  gap: clamp(10px, 1.4vw, 20px);
  height: 100%;
  padding-left: clamp(6px, 0.8vw, 12px);
}
.line {
  height: 100%;
  font-size: clamp(15px, 1.45vw, 21px);
  letter-spacing: 0.16em;
  line-height: 1.95;
  color: var(--ink);
}

/* ---- 逐字落笔 ---- */
.char {
  display: inline-block;
  opacity: 0;
  animation: ink-write 0.62s cubic-bezier(0.25, 0.7, 0.25, 1) both;
  animation-delay: calc(var(--d) * 1ms);
}
@keyframes ink-write {
  0% { opacity: 0; filter: blur(7px); transform: scale(1.32); }
  55% { opacity: 0.92; filter: blur(1.2px); transform: scale(1.04); }
  100% { opacity: 1; filter: blur(0); transform: scale(1); }
}
/* 竹简：刻字 */
.carrier-bamboo .char { animation-name: carve; }
@keyframes carve {
  0% { opacity: 0; transform: scaleY(0.4); color: rgba(42, 33, 20, 0.15); }
  70% { opacity: 1; color: rgba(42, 33, 20, 0.9); }
  100% { opacity: 1; transform: none; color: var(--ink); }
}
/* 石刻：凿字 */
.carrier-stone .char { animation-name: chisel; }
@keyframes chisel {
  0% { opacity: 0; transform: translateY(-3px); text-shadow: none; }
  60% { opacity: 0.65; }
  100% { opacity: 1; transform: none; }
}
/* 绢帛：晕染 */
.carrier-silk .char { animation-name: dye; }
@keyframes dye {
  0% { opacity: 0; filter: blur(11px); transform: scale(0.82); }
  100% { opacity: 1; filter: none; transform: none; }
}
/* 灯影：亮起 */
.carrier-lantern .char { animation-name: glow-in; }
@keyframes glow-in {
  0% { opacity: 0; text-shadow: none; }
  100% { opacity: 1; }
}
/* 雪笺：飘落 */
.carrier-snow .char { animation-name: fall-in; }
@keyframes fall-in {
  0% { opacity: 0; transform: translateY(-12px) scale(0.9); filter: blur(3px); }
  100% { opacity: 1; transform: none; filter: none; }
}
/* 月笺：浮现 */
.carrier-moon .char { animation-name: rise; }
@keyframes rise {
  0% { opacity: 0; transform: translateY(9px); filter: blur(5px); }
  100% { opacity: 1; transform: none; filter: none; }
}
/* 折扇：旋开 */
.carrier-fan .char { animation-name: unfold; }
@keyframes unfold {
  0% { opacity: 0; transform: rotate(-8deg) scale(0.75); }
  100% { opacity: 1; transform: none; }
}

/* ---- 落款与印章 ---- */
.signature {
  position: absolute;
  right: clamp(16px, 2vw, 28px);
  bottom: clamp(14px, 2vw, 22px);
  z-index: 2;
  writing-mode: horizontal-tb;
  font-size: 11.5px;
  letter-spacing: 0.12em;
  color: var(--ink-soft);
  opacity: 0;
  animation: sign-in 0.9s ease both;
  animation-delay: calc(var(--total) * 1ms + 240ms);
}
@keyframes sign-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 0.9; transform: none; }
}
.seal {
  position: absolute;
  left: clamp(12px, 1.6vw, 22px);
  bottom: clamp(12px, 1.6vw, 20px);
  z-index: 2;
  min-width: 34px;
  padding: 8px 6px;
  display: grid;
  place-items: center;
  writing-mode: vertical-rl;
  text-orientation: upright;
  border: 2px solid var(--seal);
  border-radius: 3px;
  color: var(--seal);
  background: rgba(168, 50, 42, 0.06);
  font-size: 12px;
  letter-spacing: 0.1em;
  opacity: 0;
  animation: seal-stamp 0.5s cubic-bezier(0.2, 1.5, 0.4, 1) both;
  animation-delay: calc(var(--total) * 1ms + 620ms);
}
@keyframes seal-stamp {
  from { opacity: 0; transform: rotate(-4deg) scale(2.1); }
  to { opacity: 0.85; transform: rotate(-4deg) scale(1); }
}

/* ---- 一瞬成篇 ---- */
.instant .char,
.instant .slat,
.instant .signature,
.instant .seal { animation: none !important; opacity: 1; filter: none; transform: none; }
.instant .signature { opacity: 0.9; }
.instant .seal { opacity: 0.85; transform: rotate(-4deg); }
.instant .char::before { animation: none !important; opacity: 0; }

/* ---- 工具条 ---- */
.tools {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
}
.tool {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  padding: 6px 14px;
  color: #ded8c9;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
}
.tool:hover { border-color: var(--accent); color: #fff; }
.count {
  min-width: 62px;
  text-align: center;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: rgba(233, 228, 216, 0.45);
}
.tool.on { border-color: var(--accent); color: var(--accent); }

/* 赏析浮层 */
.note {
  position: absolute;
  right: 18px;
  bottom: 58px;
  z-index: 4;
  width: min(360px, calc(100% - 36px));
  max-height: 46%;
  overflow-y: auto;
  padding: 15px 18px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(18, 22, 26, 0.92);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(10px);
}
.note-head {
  margin: 0 0 8px;
  font-size: 12px;
  letter-spacing: 0.1em;
  color: var(--accent);
}
.note-body {
  margin: 0;
  font-size: 13px;
  line-height: 1.9;
  color: rgba(233, 228, 216, 0.82);
}
.note-enter-active,
.note-leave-active { transition: opacity 0.25s, transform 0.25s; }
.note-enter-from,
.note-leave-to { opacity: 0; transform: translateY(8px); }

/* ---- 窄屏 ---- */
@media (max-width: 900px) {
  .poetry { --sheet-h: auto; }
  .stage { flex-direction: column; }
  .ledger {
    width: 100%;
    padding: 8px 12px;
    border-right: 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    overflow: hidden;
  }
  .ledger-head { display: none; }
  .ledger-list {
    flex-direction: row;
    gap: 6px;
    overflow-x: auto;
    overflow-y: hidden;
    padding-bottom: 2px;
  }
  .row {
    flex-direction: row;
    align-items: baseline;
    gap: 6px;
    white-space: nowrap;
    border-left: 0;
    border-bottom: 2px solid transparent;
    border-radius: 8px 8px 0 0;
  }
  .row.on { border-bottom-color: var(--accent); background: transparent; }
  .row-meta { display: none; }
  .reading { padding: 8px 10px 10px; }
  .rod { display: none; }
  .scroll { overflow: visible; padding: 4px; }
  .surface {
    height: auto;
    max-height: 62vh;
    overflow-y: auto;
    flex-direction: column;
    gap: 12px;
    padding: 18px 16px 46px;
  }
  .carrier-fan {
    width: 100%;
    height: auto;
    clip-path: none;
    padding: 18px 16px 46px;
    filter: none;
  }
  .carrier-moon { padding-top: 18px; padding-bottom: 46px; }
  .fan-ribs { display: none; }
  .poem-head {
    flex-direction: row;
    align-items: baseline;
    gap: 10px;
    padding-right: 0;
  }
  .pt,
  .by,
  .genre,
  .line { writing-mode: horizontal-tb; height: auto; }
  .pt { font-size: 20px; }
  .by,
  .genre { font-size: 11px; padding-top: 0; }
  .carrier-fan .pt { font-size: 20px; }
  .poem-lines {
    flex-direction: column;
    gap: 6px;
    height: auto;
    padding-left: 0;
  }
  .line,
  .carrier-fan .line { font-size: 16px; letter-spacing: 0.08em; line-height: 1.9; }
  .seal { left: 14px; bottom: 8px; }
  .signature { right: 14px; bottom: 10px; }
  .note { right: 10px; left: 10px; width: auto; bottom: 56px; }
}

@media (prefers-reduced-motion: reduce) {
  .glow,
  .ink-mist,
  .surface,
  .carrier-fan,
  .char,
  .slat,
  .signature,
  .seal,
  .carrier-snow::after,
  .sand-wind { animation: none !important; }
  .char,
  .signature { opacity: 1; filter: none; transform: none; }
  .seal { opacity: 0.85; transform: rotate(-4deg); }
  .char::before { animation: none !important; opacity: 0; }
  .note-enter-active,
  .note-leave-active { transition: none; }
}
</style>
