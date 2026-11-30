<template>
  <div class="archive">
    <div class="glow glow-a" aria-hidden="true"></div>
    <div class="glow glow-b" aria-hidden="true"></div>
    <div class="vignette" aria-hidden="true"></div>

    <header class="top">
      <button type="button" class="back" @click="emit('close')">← 图书书架</button>
      <div class="brand">
        <span class="brand-seal">藏</span>
        <div class="brand-text">
          <h1>诗词典藏</h1>
          <p>唐诗 · 宋词 · 纳兰词评</p>
        </div>
      </div>
      <div class="switcher">
        <button type="button" class="sw" @click="emit('open-scroll')">水墨题卷</button>
        <button type="button" class="sw on">典藏全书</button>
      </div>
    </header>

    <main class="stage">
      <aside class="catalog">
        <div class="books">
          <button
            v-for="b in BOOKS"
            :key="b.id"
            type="button"
            class="book"
            :class="{ on: bookId === b.id }"
            @click="bookId = b.id"
          >
            <span class="book-name">{{ b.name }}</span>
            <span class="book-desc">{{ b.desc }}</span>
          </button>
        </div>
        <input v-model="keyword" class="search" type="search" placeholder="搜索篇名 / 作者" />
        <div class="list">
          <button
            v-for="e in entries"
            :key="e.id"
            type="button"
            class="row"
            :class="{ on: e.id === current?.id }"
            @click="select(e)"
          >
            <span class="row-title">{{ e.title }}</span>
            <span class="row-meta">{{ e.author }}</span>
          </button>
        </div>
        <p class="total">{{ entries.length }} 篇<template v-if="keyword.trim()"> · 共 {{ book?.count || 0 }}</template></p>
      </aside>

      <section class="reader">
        <p v-if="loading" class="hint">正在展卷…</p>
        <p v-else-if="error" class="hint">加载失败：{{ error }}</p>

        <template v-else-if="current">
          <div class="scroll">
            <span class="rod" aria-hidden="true"></span>
            <article :key="renderKey" class="surface" :class="`skin-${skin}`">
              <div class="poem-head">
                <h2 class="pt">{{ current.title }}</h2>
                <p class="by">{{ current.dynasty }} · {{ current.author }}</p>
                <p class="genre">{{ current.genre }}</p>
              </div>
              <div class="poem-lines">
                <p v-for="(line, i) in current.lines" :key="i" class="line">
                  <template v-if="charPlan">
                    <span
                      v-for="(c, j) in charPlan[i]"
                      :key="j"
                      class="char"
                      :style="{ '--d': c.d }"
                    >{{ c.ch }}</span>
                  </template>
                  <template v-else>{{ line }}</template>
                </p>
              </div>
              <span class="seal">{{ current.author.slice(0, 3) }}</span>
            </article>
            <span class="rod" aria-hidden="true"></span>
          </div>

          <footer class="tools">
            <button type="button" class="tool" @click="step(-1)">‹ 上一首</button>
            <span class="counter">{{ index + 1 }} / {{ entries.length }}</span>
            <button type="button" class="tool" @click="step(1)">下一首 ›</button>
            <button
              v-if="current.notes?.length"
              type="button"
              class="tool"
              :class="{ on: showNotes }"
              @click="togglePanel('notes')"
            >注 释</button>
            <button
              v-if="current.review?.length"
              type="button"
              class="tool"
              :class="{ on: showReview }"
              @click="togglePanel('review')"
            >典 评</button>
            <button type="button" class="tool" :class="{ on: ink }" @click="toggleInk">
              {{ ink ? '一瞬成篇' : '逐字笔迹' }}
            </button>
          </footer>

          <transition name="note">
            <aside v-if="showNotes || showReview" class="panel">
              <p class="panel-head">{{ current.dynasty }} · {{ current.author }}《{{ current.title }}》</p>
              <template v-if="showNotes">
                <p v-for="(n, i) in current.notes" :key="i" class="panel-body">{{ n }}</p>
              </template>
              <template v-else>
                <p v-for="(r, i) in current.review" :key="i" class="panel-body">{{ r }}</p>
              </template>
            </aside>
          </transition>
        </template>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const emit = defineEmits(['close', 'open-scroll'])

const BOOKS = [
  { id: 'tangshi', name: '唐诗三百首', desc: '清·蘅塘退士编', skin: 'scroll' },
  { id: 'songci', name: '宋词三百首', desc: '清·上彊村民编', skin: 'silk' },
  { id: 'nalan', name: '纳兰词典评', desc: '苏缨 著', skin: 'moon' }
]

const bookId = ref('tangshi')
const book = ref(null)
const current = ref(null)
const keyword = ref('')
const loading = ref(false)
const error = ref('')
const showNotes = ref(false)
const showReview = ref(false)
const ink = ref(false)
const renderKey = ref(0)

const skin = computed(() => BOOKS.find((b) => b.id === bookId.value)?.skin || 'scroll')

const entries = computed(() => {
  const list = book.value?.entries || []
  const kw = keyword.value.trim()
  if (!kw) return list
  return list.filter((e) => e.title.includes(kw) || e.author.includes(kw))
})

const index = computed(() => {
  const i = entries.value.findIndex((e) => e.id === current.value?.id)
  return i < 0 ? 0 : i
})

const stepMs = computed(() => {
  const count = current.value
    ? current.value.lines.reduce((sum, line) => sum + [...line].length, 0)
    : 0
  return Math.max(28, Math.min(90, Math.round(2600 / Math.max(1, count))))
})

const charPlan = computed(() => {
  if (!ink.value || !current.value) return null
  let clock = 0
  return current.value.lines.map((line) => [...line].map((ch) => {
    const d = clock
    clock += stepMs.value
    return { ch, d }
  }))
})

async function loadBook(id) {
  loading.value = true
  error.value = ''
  try {
    const base = import.meta.env.BASE_URL || '/'
    const res = await fetch(`${base}poetry/${id}.json`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    book.value = await res.json()
    current.value = book.value.entries[0] || null
    keyword.value = ''
    showNotes.value = false
    showReview.value = false
    renderKey.value += 1
  } catch (err) {
    error.value = err.message || '未知错误'
  } finally {
    loading.value = false
  }
}

function select(e) {
  current.value = e
  renderKey.value += 1
  showNotes.value = false
  showReview.value = false
}

function step(delta) {
  const list = entries.value
  if (!list.length) return
  select(list[(index.value + delta + list.length) % list.length])
}

function togglePanel(kind) {
  if (kind === 'notes') {
    showNotes.value = !showNotes.value
    showReview.value = false
  } else {
    showReview.value = !showReview.value
    showNotes.value = false
  }
}

function toggleInk() {
  ink.value = !ink.value
  renderKey.value += 1
}

const onKey = (e) => {
  if (e.target instanceof HTMLInputElement) return
  if (e.key === 'ArrowLeft') step(-1)
  else if (e.key === 'ArrowRight') step(1)
  else if (e.key === 'Escape') emit('close')
}

onMounted(() => {
  loadBook(bookId.value)
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
watch(bookId, (id) => loadBook(id))
</script>

<style scoped>
.archive {
  --accent: #c9a86a;
  --sheet-h: min(74vh, 690px);
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: radial-gradient(140% 120% at 28% 8%, #16202a 0%, #0c1218 44%, #070a0d 100%);
  color: #e9e4d8;
  font-family: "Kaiti SC", "STKaiti", "KaiTi", "Songti SC", "SimSun", serif;
}
.glow {
  position: absolute;
  width: 44vw;
  height: 44vw;
  border-radius: 50%;
  filter: blur(80px);
  pointer-events: none;
  z-index: 0;
}
.glow-a {
  top: -14vw;
  left: -6vw;
  background: rgba(96, 144, 220, 0.28);
  animation: drift 28s ease-in-out infinite alternate;
}
.glow-b {
  right: -12vw;
  bottom: -16vw;
  background: rgba(220, 200, 160, 0.16);
  animation: drift 34s ease-in-out infinite alternate-reverse;
}
@keyframes drift {
  from { transform: translate3d(0, 0, 0) scale(1); }
  to { transform: translate3d(5vw, 3vw, 0) scale(1.1); }
}
.vignette {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: radial-gradient(120% 90% at 50% 45%, transparent 42%, rgba(0, 0, 0, 0.42) 100%);
}

/* 顶栏 */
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
  border: 1.5px solid #a8322a;
  border-radius: 5px;
  color: #a8322a;
  font-size: 18px;
  background: rgba(168, 50, 42, 0.1);
  transform: rotate(-4deg);
}
.brand-text h1 { margin: 0; font-size: 18px; letter-spacing: 0.18em; color: #f4eee1; }
.brand-text p { margin: 2px 0 0; font-size: 10.5px; letter-spacing: 0.14em; color: rgba(233, 228, 216, 0.48); }
.switcher { margin-left: auto; display: flex; gap: 6px; }
.sw {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 999px;
  padding: 5px 14px;
  color: rgba(233, 228, 216, 0.66);
  font-size: 12px;
  letter-spacing: 0.1em;
  cursor: pointer;
  font-family: inherit;
}
.sw.on { border-color: var(--accent); color: var(--accent); }

/* 主体 */
.stage {
  position: relative;
  z-index: 2;
  flex: 1;
  display: flex;
  min-height: 0;
}
.catalog {
  width: 264px;
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 12px 10px;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  min-height: 0;
}
.books { display: flex; flex-direction: column; gap: 4px; }
.book {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 7px 10px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: rgba(233, 228, 216, 0.7);
  cursor: pointer;
  font-family: inherit;
  text-align: left;
}
.book:hover { background: rgba(255, 255, 255, 0.04); }
.book.on {
  border-color: rgba(201, 168, 106, 0.45);
  background: rgba(201, 168, 106, 0.08);
  color: #f7f1e3;
}
.book-name { font-size: 13.5px; letter-spacing: 0.08em; }
.book-desc { font-size: 10px; color: rgba(233, 228, 216, 0.38); letter-spacing: 0.06em; }
.search {
  flex: 0 0 auto;
  width: 100%;
  box-sizing: border-box;
  padding: 7px 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  color: #e9e4d8;
  font-size: 12px;
  font-family: inherit;
  outline: none;
}
.search:focus { border-color: rgba(201, 168, 106, 0.5); }
.search::placeholder { color: rgba(233, 228, 216, 0.32); }
.list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin-top: 2px;
}
.list::-webkit-scrollbar,
.panel::-webkit-scrollbar,
.scroll::-webkit-scrollbar { width: 5px; height: 6px; }
.list::-webkit-scrollbar-thumb,
.panel::-webkit-scrollbar-thumb,
.scroll::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.15); border-radius: 3px; }
.row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 9px;
  border: 0;
  border-left: 2px solid transparent;
  border-radius: 0 6px 6px 0;
  background: transparent;
  color: rgba(233, 228, 216, 0.72);
  text-align: left;
  cursor: pointer;
  font-family: inherit;
}
.row:hover { background: rgba(255, 255, 255, 0.04); }
.row.on {
  border-left-color: var(--accent);
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.07), transparent);
  color: #f7f1e3;
}
.row-title {
  font-size: 12.5px;
  letter-spacing: 0.04em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.row-meta { flex: 0 0 auto; font-size: 10px; color: rgba(233, 228, 216, 0.36); }
.total { margin: 0; padding-left: 4px; font-size: 10.5px; letter-spacing: 0.08em; color: rgba(233, 228, 216, 0.36); }

/* 阅读区 */
.reader {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 10px 18px 12px;
}
.hint { margin: auto; font-size: 13px; color: rgba(233, 228, 216, 0.6); letter-spacing: 0.1em; }
.scroll {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(6px, 1vw, 14px);
  overflow: auto;
  padding: 12px 4px;
}
.rod {
  position: relative;
  width: 12px;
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
  width: 20px;
  height: 20px;
  border-radius: 50%;
  transform: translateX(-50%);
  background: radial-gradient(circle at 35% 30%, #a8794a, #4a3220 62%, #221710);
}
.rod::before { top: -11px; }
.rod::after { bottom: -11px; }

/* 纸张皮肤 */
.surface {
  --ink: #2c2318;
  --ink-soft: #6b5842;
  --seal: #a8322a;
  position: relative;
  height: var(--sheet-h);
  max-width: 100%;
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  gap: clamp(10px, 1.1vw, 18px);
  padding: clamp(18px, 2.4vh, 28px) clamp(18px, 2vw, 32px) clamp(50px, 5.5vh, 64px);
  border-radius: 3px;
  isolation: isolate;
  overflow: hidden;
  color: var(--ink);
  background: radial-gradient(120% 90% at 80% 12%, #fffcf2, #f7f0e0 45%, #eadfc7);
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.55),
    inset 0 0 70px rgba(150, 118, 70, 0.16),
    inset 0 0 0 1px rgba(120, 92, 54, 0.22);
  animation: surface-in 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}
@keyframes surface-in {
  from { opacity: 0; transform: translateY(14px) scale(0.99); }
  to { opacity: 1; transform: none; }
}
.surface::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0.45;
  mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.32'/%3E%3C/svg%3E");
}
.skin-silk {
  --ink: #eedfae;
  --ink-soft: #b39d6d;
  --seal: #c94a3a;
  background:
    repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.035) 0 2px, transparent 2px 5px),
    radial-gradient(120% 100% at 20% 0%, #22404b, #16303a 55%, #0d1f27);
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.6),
    inset 0 0 60px rgba(0, 0, 0, 0.45),
    inset 0 0 0 1px rgba(220, 190, 120, 0.3);
}
.skin-silk::before { opacity: 0.28; mix-blend-mode: screen; }
.skin-moon {
  --ink: #241d13;
  --ink-soft: #6b5a40;
  background: radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.92), rgba(248, 243, 226, 0.9) 46%, rgba(235, 226, 202, 0.94) 100%);
  box-shadow:
    0 26px 60px rgba(0, 0, 0, 0.55),
    0 0 120px rgba(170, 200, 245, 0.18),
    inset 0 0 70px rgba(170, 150, 110, 0.24),
    inset 0 0 0 1px rgba(150, 130, 90, 0.3);
}

/* 竖排正文 */
.poem-head {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  gap: clamp(8px, 1vw, 12px);
  flex: 0 0 auto;
}
.pt, .by, .genre, .line {
  margin: 0;
  writing-mode: vertical-rl;
  text-orientation: upright;
}
.pt { font-size: clamp(17px, 1.8vw, 25px); font-weight: 600; letter-spacing: 0.12em; color: var(--ink); }
.by { font-size: clamp(11px, 0.95vw, 13px); letter-spacing: 0.14em; color: var(--ink-soft); padding-top: 4px; white-space: nowrap; }
.genre { font-size: 10px; letter-spacing: 0.16em; color: var(--ink-soft); padding-top: 4px; white-space: nowrap; opacity: 0.85; }
.poem-lines {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  gap: clamp(8px, 1vw, 14px);
  height: 100%;
  padding-left: 8px;
}
.line {
  height: 100%;
  font-size: clamp(13px, 1.25vw, 18px);
  letter-spacing: 0.1em;
  line-height: 1.85;
  color: var(--ink);
}
.char {
  display: inline-block;
  opacity: 0;
  animation: ink-write 0.6s cubic-bezier(0.25, 0.7, 0.25, 1) both;
  animation-delay: calc(var(--d) * 1ms);
}
@keyframes ink-write {
  0% { opacity: 0; filter: blur(6px); transform: scale(1.3); }
  60% { opacity: 0.92; filter: blur(1px); }
  100% { opacity: 1; filter: blur(0); transform: scale(1); }
}
.seal {
  position: absolute;
  left: clamp(12px, 1.5vw, 20px);
  bottom: clamp(10px, 1.5vw, 18px);
  z-index: 2;
  min-width: 32px;
  padding: 7px 5px;
  display: grid;
  place-items: center;
  writing-mode: vertical-rl;
  text-orientation: upright;
  border: 2px solid var(--seal);
  border-radius: 3px;
  color: var(--seal);
  background: rgba(168, 50, 42, 0.05);
  font-size: 11px;
  letter-spacing: 0.08em;
  opacity: 0.82;
  transform: rotate(-4deg);
}

/* 工具条 */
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
}
.tool:hover { border-color: var(--accent); color: #fff; }
.tool.on { border-color: var(--accent); color: var(--accent); }
.counter { min-width: 64px; text-align: center; font-size: 11px; letter-spacing: 0.08em; color: rgba(233, 228, 216, 0.45); }

/* 注释 / 典评 */
.panel {
  position: absolute;
  right: 18px;
  bottom: 58px;
  z-index: 4;
  width: min(440px, calc(100% - 36px));
  max-height: 58%;
  overflow-y: auto;
  padding: 15px 18px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(18, 22, 26, 0.93);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(10px);
}
.panel-head { margin: 0 0 8px; font-size: 12px; letter-spacing: 0.1em; color: var(--accent); }
.panel-body { margin: 0 0 8px; font-size: 12.5px; line-height: 1.95; color: rgba(233, 228, 216, 0.84); }
.note-enter-active, .note-leave-active { transition: opacity 0.25s, transform 0.25s; }
.note-enter-from, .note-leave-to { opacity: 0; transform: translateY(8px); }

/* 窄屏 */
@media (max-width: 900px) {
  .archive { --sheet-h: auto; }
  .stage { flex-direction: column; }
  .catalog {
    width: 100%;
    max-height: 40vh;
    padding: 8px 10px;
    border-right: 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }
  .books { flex-direction: row; gap: 6px; }
  .book { padding: 5px 9px; }
  .book-desc { display: none; }
  .list { max-height: 22vh; }
  .reader { padding: 8px 10px 10px; }
  .rod { display: none; }
  .surface {
    height: auto;
    max-height: 56vh;
    overflow-y: auto;
    flex-direction: column;
    gap: 10px;
    padding: 16px 14px 42px;
  }
  .poem-head { flex-direction: row; align-items: baseline; gap: 10px; }
  .pt, .by, .genre, .line { writing-mode: horizontal-tb; height: auto; }
  .pt { font-size: 18px; }
  .by, .genre { font-size: 10.5px; padding-top: 0; }
  .poem-lines { flex-direction: column; gap: 5px; height: auto; padding-left: 0; }
  .line { font-size: 14px; letter-spacing: 0.04em; line-height: 1.85; }
  .panel { right: 10px; left: 10px; width: auto; bottom: 54px; max-height: 50%; }
}

@media (prefers-reduced-motion: reduce) {
  .glow, .surface, .char { animation: none !important; }
  .char { opacity: 1; filter: none; transform: none; }
  .note-enter-active, .note-leave-active { transition: none; }
}
</style>
