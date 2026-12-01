<template>
  <Teleport to="body">
    <Transition name="sp">
      <div v-if="open" class="sp-overlay" @mousedown.self="close">
        <div class="sp-box" role="dialog" aria-modal="true" aria-label="全站搜索">
          <div class="sp-input-wrap">
            <span class="sp-icon" aria-hidden="true">⌕</span>
            <input
              ref="inputEl"
              v-model="query"
              class="sp-input"
              type="text"
              placeholder="搜索模块、诗词、图书、知识点…"
              autocomplete="off"
              spellcheck="false"
              @keydown.down.prevent="move(1)"
              @keydown.up.prevent="move(-1)"
              @keydown.enter.prevent="choose(activeIndex)"
              @keydown.esc.prevent="close"
            />
            <kbd class="sp-esc">ESC</kbd>
          </div>

          <div class="sp-tabs">
            <button
              v-for="c in CATEGORIES"
              :key="c.id"
              type="button"
              class="sp-tab"
              :class="{ on: category === c.id }"
              @click="category = c.id; activeIndex = 0"
            >{{ c.label }}</button>
            <span v-if="ready" class="sp-count">{{ indexSize }} 条索引</span>
          </div>

          <div class="sp-results" ref="listEl">
            <template v-if="!query.trim()">
              <div class="sp-empty-hint">
                <p>输入关键词开始搜索，例如「网球」「李白」「黑洞」「月相」</p>
                <p class="sp-empty-sub">↑ ↓ 选择 · Enter 打开 · Esc 关闭</p>
              </div>
            </template>
            <template v-else-if="loading">
              <div class="sp-empty-hint"><p>正在检索…</p></div>
            </template>
            <template v-else-if="results.length === 0">
              <div class="sp-empty-hint">
                <p>没有找到「{{ query }}」相关内容</p>
                <p class="sp-empty-sub">换个关键词试试，或切换上方分类</p>
              </div>
            </template>
            <template v-else>
              <button
                v-for="(r, i) in results"
                :key="r.id"
                type="button"
                class="sp-result"
                :class="{ on: i === activeIndex }"
                @mouseenter="activeIndex = i"
                @click="choose(i)"
              >
                <span class="sp-cat" :class="`cat-${r.category}`">{{ r.categoryLabel }}</span>
                <span class="sp-result-main">
                  <span class="sp-title">{{ highlight(r.title) }}</span>
                  <span v-if="r.subtitle" class="sp-subtitle">{{ r.subtitle }}</span>
                  <span v-if="r.desc" class="sp-desc">{{ r.desc }}</span>
                </span>
                <span class="sp-go" aria-hidden="true">↗</span>
              </button>
            </template>
          </div>

          <div class="sp-foot">
            <span><kbd>↑</kbd><kbd>↓</kbd> 移动</span>
            <span><kbd>↵</kbd> 打开</span>
            <span><kbd>esc</kbd> 关闭</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CATEGORIES, search, indexSize } from '../site/searchIndex.js'

const router = useRouter()
const route = useRoute()

/** 管理后台（含登录页）不提供搜索：只有 immersive 的前台页面才响应。 */
const searchable = () => route.meta.immersive === true

const open = ref(false)
const query = ref('')
const category = ref('all')
const results = ref([])
const loading = ref(false)
const ready = ref(false)
const activeIndex = ref(0)
const inputEl = ref(null)
const listEl = ref(null)

let seq = 0
let debounce = null

function openPalette() {
  if (!searchable()) return
  open.value = true
  query.value = ''
  category.value = 'all'
  activeIndex.value = 0
  if (!ready.value) {
    indexSize().then(() => { ready.value = true }).catch(() => {})
  }
  nextTick(() => inputEl.value?.focus())
}

function close() {
  open.value = false
}

function onKey(e) {
  const meta = e.metaKey || e.ctrlKey
  if (meta && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open.value ? close() : openPalette()
  }
}

function move(delta) {
  if (!results.value.length) return
  activeIndex.value = (activeIndex.value + delta + results.value.length) % results.value.length
  nextTick(() => {
    const el = listEl.value?.querySelector('.sp-result.on')
    el?.scrollIntoView({ block: 'nearest' })
  })
}

function choose(i) {
  const r = results.value[i]
  if (!r) return
  close()
  router.push(r.path)
}

function highlight(text) {
  const q = query.value.trim()
  if (!q) return text
  const idx = text.toLowerCase().indexOf(q.toLowerCase())
  if (idx < 0) return text
  return `${text.slice(0, idx)}<mark>${text.slice(idx, idx + q.length)}</mark>${text.slice(idx + q.length)}`
}

watch([query, category], () => {
  activeIndex.value = 0
  clearTimeout(debounce)
  const q = query.value.trim()
  if (!q) {
    results.value = []
    loading.value = false
    return
  }
  loading.value = true
  const my = ++seq
  debounce = setTimeout(async () => {
    try {
      const r = await search(q, { category: category.value })
      if (my === seq) results.value = r
    } catch (e) {
      if (my === seq) results.value = []
    } finally {
      if (my === seq) loading.value = false
    }
  }, 120)
})

onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('hyc:open-search', openPalette)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('hyc:open-search', openPalette)
  clearTimeout(debounce)
})
</script>

<style scoped>
.sp-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 12vh;
  background: rgba(4, 8, 10, 0.62);
  backdrop-filter: blur(4px);
}

.sp-box {
  width: min(680px, 94vw);
  max-height: 74vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 16px;
  background: #101a19;
  border: 1px solid rgba(216, 243, 74, 0.22);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
  color: #e6f0eb;
  font-family: inherit;
}

.sp-input-wrap {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.9rem 1.1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
}

.sp-icon {
  font-size: 1.5rem;
  line-height: 1;
  color: #d8f34a;
}

.sp-input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: #fff;
  font-size: 1.02rem;
  font-family: inherit;
}

.sp-input::placeholder {
  color: rgba(230, 240, 235, 0.42);
}

.sp-esc {
  font-size: 11px;
  padding: 0.15rem 0.45rem;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: rgba(230, 240, 235, 0.6);
}

.sp-tabs {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
  padding: 0.6rem 0.9rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
}

.sp-tab {
  font: inherit;
  font-size: 12.5px;
  padding: 0.28rem 0.75rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: transparent;
  color: rgba(230, 240, 235, 0.72);
  cursor: pointer;
  transition: all 0.12s;
}

.sp-tab:hover {
  color: #fff;
  border-color: rgba(216, 243, 74, 0.4);
}

.sp-tab.on {
  background: rgba(216, 243, 74, 0.18);
  border-color: rgba(216, 243, 74, 0.55);
  color: #eaff8a;
}

.sp-count {
  margin-left: auto;
  font-size: 11px;
  color: rgba(169, 196, 182, 0.6);
}

.sp-results {
  flex: 1;
  min-height: 140px;
  overflow-y: auto;
  padding: 0.4rem;
}

.sp-result {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 0.7rem;
  text-align: left;
  padding: 0.6rem 0.7rem;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.sp-result.on {
  background: rgba(216, 243, 74, 0.12);
}

.sp-cat {
  flex: none;
  font-size: 11px;
  padding: 0.15rem 0.5rem;
  border-radius: 5px;
  margin-top: 0.1rem;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(230, 240, 235, 0.75);
}

.cat-poem { background: rgba(212, 180, 120, 0.22); color: #f0d8a0; }
.cat-book { background: rgba(130, 180, 220, 0.22); color: #a8d0f0; }
.cat-knowledge { background: rgba(150, 220, 180, 0.2); color: #a8e8c4; }
.cat-module { background: rgba(216, 243, 74, 0.18); color: #eaff8a; }

.sp-result-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.12rem;
}

.sp-title {
  font-size: 14px;
  color: #fff;
}

.sp-title :deep(mark) {
  background: transparent;
  color: #d8f34a;
  font-weight: 600;
}

.sp-subtitle {
  font-size: 12px;
  color: rgba(212, 180, 120, 0.9);
}

.sp-desc {
  font-size: 11.5px;
  line-height: 1.5;
  color: rgba(169, 196, 182, 0.75);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sp-go {
  flex: none;
  color: rgba(216, 243, 74, 0.6);
  margin-top: 0.1rem;
}

.sp-empty-hint {
  padding: 2.2rem 1rem;
  text-align: center;
  color: rgba(230, 240, 235, 0.7);
  font-size: 13px;
}

.sp-empty-sub {
  margin-top: 0.5rem;
  font-size: 11.5px;
  color: rgba(169, 196, 182, 0.55);
}

.sp-foot {
  display: flex;
  gap: 1rem;
  padding: 0.6rem 1rem;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  font-size: 11px;
  color: rgba(169, 196, 182, 0.6);
}

.sp-foot kbd {
  display: inline-block;
  min-width: 1.1rem;
  text-align: center;
  padding: 0.05rem 0.3rem;
  margin-right: 0.2rem;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 4px;
  font: inherit;
  font-size: 10.5px;
}

.sp-enter-active, .sp-leave-active {
  transition: opacity 0.15s;
}
.sp-enter-active .sp-box, .sp-leave-active .sp-box {
  transition: transform 0.15s;
}
.sp-enter-from, .sp-leave-to {
  opacity: 0;
}
.sp-enter-from .sp-box, .sp-leave-to .sp-box {
  transform: translateY(-12px);
}

@media (max-width: 600px) {
  .sp-overlay { padding-top: 6vh; }
  .sp-box { max-height: 84vh; }
  .sp-foot { display: none; }
}
</style>
