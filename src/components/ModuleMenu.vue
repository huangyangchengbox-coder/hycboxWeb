<!--
  全站模块菜单：左侧一级模块，右侧该模块的分组页面。
  触发方式：
    1. 门户页点击脚印 —— 直接展开对应模块
    2. 任意页面工具条「模块」按钮 —— 按当前路由定位模块
    3. window.dispatchEvent(new CustomEvent('hyc:open-menu', { detail: { module: 'cosmos' } }))
  数据全部来自 site/modules.js，不另写一份清单。
-->
<template>
  <Teleport to="body">
    <Transition name="mm">
      <div v-if="open" class="mm-overlay" @mousedown.self="close">
        <div class="mm-box" role="dialog" aria-modal="true" aria-label="模块导航">
          <header class="mm-head">
            <div class="mm-heading">
              <div class="mm-kicker">HYCBOX · 模块导航</div>
              <h2 class="mm-title">
                <span class="mm-ico">{{ active?.icon }}</span>
                {{ active?.name }}
                <em>{{ active?.en }}</em>
              </h2>
              <p class="mm-hint">{{ active?.hint }}</p>
            </div>
            <div class="mm-head-actions">
              <router-link
                v-if="active"
                :to="active.route"
                class="mm-enter"
                @click="close"
              >直接进入 ›</router-link>
              <button type="button" class="mm-close" aria-label="关闭菜单" @click="close">✕</button>
            </div>
          </header>

          <div class="mm-body">
            <!-- 一级模块 -->
            <nav ref="modsEl" class="mm-mods" aria-label="一级模块">
              <button
                v-for="(m, i) in modules"
                :key="m.id"
                :ref="(el) => setModEl(el, i)"
                type="button"
                class="mm-mod"
                :class="{ on: m.id === activeId, here: m.id === hereId }"
                @click="activeId = m.id"
              >
                <span class="mm-mod-ico">{{ m.icon }}</span>
                <span class="mm-mod-main">
                  <b>{{ m.name }}</b>
                  <i>{{ m.children.length }} 页</i>
                </span>
                <span v-if="m.id === hereId" class="mm-dot" title="当前所在模块"></span>
              </button>
            </nav>

            <!--
              分组页面：切一级模块时直接替换内容，靠卡片自身的错峰浮入做过渡。
              不用 <Transition mode="out-in">：旧内容先退场、新内容后进场，中间会闪一帧空白。
            -->
            <div :key="activeId" class="mm-pages">
              <section v-for="(sec, i) in sections" :key="sec.title || i" class="mm-sec">
                <h3 v-if="sec.title" class="mm-sec-title">{{ sec.title }}</h3>
                <div class="mm-grid">
                  <button
                    v-for="p in sec.items"
                    :key="p.route"
                    type="button"
                    class="mm-page"
                    :class="{ here: p.route === currentRoute, busy: pending === p.route }"
                    :style="{ '--i': p._i }"
                    :aria-busy="pending === p.route"
                    @click="go(p)"
                  >
                    <span class="mm-page-name">{{ p.name }}</span>
                    <span class="mm-page-desc">{{ p.desc }}</span>
                    <span class="mm-page-go" aria-hidden="true">↗</span>
                  </button>
                </div>
              </section>
            </div>
          </div>

          <footer class="mm-foot">
            <span>共 {{ total }} 个前台页面 · 当前在「{{ hereName || '门户' }}」</span>
            <span class="mm-keys"><kbd>Esc</kbd> 关闭</span>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { SITE_MODULES, TOTAL_PAGES, moduleOfPath, sectionsOf } from '../site/modules.js'

const route = useRoute()
const router = useRouter()

const modules = SITE_MODULES
const total = TOTAL_PAGES

const open = ref(false)
const activeId = ref(SITE_MODULES[0].id)
// 正在跳转的目标路由：期间卡片进入 loading 态，防止连点
const pending = ref('')

const active = computed(() => SITE_MODULES.find((m) => m.id === activeId.value) || SITE_MODULES[0])
// 给每张卡片编号，进场时用 --i 做错峰延迟
const sections = computed(() => {
  let n = 0
  return sectionsOf(active.value.children).map((sec) => ({
    title: sec.title,
    items: sec.items.map((p) => ({ ...p, _i: n++ }))
  }))
})

/** 当前路由落在哪个模块 / 哪个页面，用于高亮「你在这里」 */
const hereId = computed(() => moduleOfPath(route.path))
const hereName = computed(() => SITE_MODULES.find((m) => m.id === hereId.value)?.name || '')
const currentRoute = computed(() => {
  const full = route.fullPath
  // children 里的深链（/life?view=mechanism）用完整路径比对，其余只比 path
  const hit = SITE_MODULES.flatMap((m) => m.children).find((c) => c.route === full)
  return hit ? hit.route : route.path
})

function openMenu(event) {
  const wanted = event?.detail?.module
  const fallback = hereId.value || SITE_MODULES[0].id
  activeId.value = wanted && SITE_MODULES.some((m) => m.id === wanted) ? wanted : fallback
  open.value = true
}

// 窄屏时模块列表变成横向滚动条，选中项可能在屏幕外，需要滚进可视区。
// 不用 scrollIntoView：它会连带滚动背后的页面，这里只动 .mm-mods 自己。
const modEls = []
const modsEl = ref(null)
function setModEl(el, i) {
  modEls[i] = el
}
watch([open, activeId], async () => {
  if (!open.value) return
  await nextTick()
  const idx = modules.findIndex((m) => m.id === activeId.value)
  const el = modEls[idx]
  const box = modsEl.value
  if (!el || !box) return
  const opts = { behavior: 'smooth' }
  if (box.scrollWidth > box.clientWidth + 1) {
    box.scrollTo({ ...opts, left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2 })
  }
  if (box.scrollHeight > box.clientHeight + 1) {
    box.scrollTo({ ...opts, top: el.offsetTop - (box.clientHeight - el.offsetHeight) / 2 })
  }
})

function close() {
  open.value = false
  pending.value = ''
}

/**
 * 点卡片：先等路由切换完成再关面板。
 * 直接 close 再 push 的话，大页面要等懒加载 chunk，中间会空一段「点了没反应」。
 * 面板压在新页面上淡出，反而成了进入动画。
 */
async function go(page) {
  if (pending.value) return
  pending.value = page.route
  try {
    await router.push(page.route)
  } catch {
    // 重复导航（点当前页）会 reject，忽略即可
  }
  pending.value = ''
  close()
}

function onKey(e) {
  if (e.key === 'Escape' && open.value) {
    e.preventDefault()
    close()
  }
}

onMounted(() => {
  window.addEventListener('hyc:open-menu', openMenu)
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('hyc:open-menu', openMenu)
  window.removeEventListener('keydown', onKey)
})
</script>

<style scoped>
.mm-overlay {
  position: fixed;
  inset: 0;
  z-index: 9998;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4vh 3vw;
  background: rgba(3, 6, 15, 0.72);
  backdrop-filter: blur(8px);
  font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
}

.mm-box {
  width: min(1000px, 100%);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 20px;
  background: linear-gradient(160deg, rgba(14, 24, 46, 0.97), rgba(8, 14, 28, 0.98));
  border: 1px solid rgba(150, 190, 255, 0.24);
  box-shadow: 0 34px 90px rgba(0, 0, 0, 0.66), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  color: #e6eeff;
}

/* ---------- 头部 ---------- */
.mm-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.1rem 1.3rem 0.9rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.mm-kicker {
  font-size: 10px;
  letter-spacing: 0.34em;
  color: #7f9bd0;
  margin-bottom: 6px;
}

.mm-title {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  margin: 0;
  font-size: clamp(20px, 2.4vw, 26px);
  font-weight: 600;
  letter-spacing: 0.06em;
}

.mm-title .mm-ico {
  font-size: 0.95em;
}

.mm-title em {
  font-style: normal;
  font-size: 11px;
  letter-spacing: 0.28em;
  color: #7f9bd0;
  transform: translateY(-2px);
}

.mm-hint {
  margin: 6px 0 0;
  font-size: 12.5px;
  color: rgba(198, 214, 240, 0.7);
  letter-spacing: 0.04em;
}

.mm-head-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: none;
}

.mm-enter {
  white-space: nowrap;
  font-size: 12.5px;
  padding: 0.42rem 0.95rem;
  border-radius: 999px;
  border: 1px solid rgba(216, 243, 74, 0.5);
  background: rgba(216, 243, 74, 0.14);
  color: #eaff8a;
  text-decoration: none;
  transition: 0.16s;
}

.mm-enter:hover {
  background: rgba(216, 243, 74, 0.28);
  border-color: rgba(216, 243, 74, 0.8);
}

.mm-close {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: transparent;
  color: rgba(230, 238, 255, 0.72);
  font-size: 13px;
  cursor: pointer;
  transition: 0.16s;
}

.mm-close:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

/* ---------- 主体 ---------- */
.mm-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 178px 1fr;
}

.mm-mods {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0.7rem;
  overflow-y: auto;
  border-right: 1px solid rgba(255, 255, 255, 0.07);
  background: rgba(255, 255, 255, 0.015);
}

.mm-mod {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.52rem 0.6rem;
  border: 1px solid transparent;
  border-radius: 11px;
  background: transparent;
  color: rgba(230, 238, 255, 0.78);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: 0.14s;
}

.mm-mod:hover {
  background: rgba(255, 255, 255, 0.07);
  color: #fff;
}

.mm-mod.on {
  background: rgba(122, 162, 255, 0.16);
  border-color: rgba(122, 162, 255, 0.45);
  color: #fff;
}

.mm-mod-ico {
  font-size: 17px;
  line-height: 1;
}

.mm-mod-main {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.mm-mod-main b {
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.mm-mod-main i {
  font-style: normal;
  font-size: 10.5px;
  color: rgba(160, 185, 225, 0.62);
}

.mm-dot {
  position: absolute;
  right: 8px;
  top: 50%;
  width: 5px;
  height: 5px;
  margin-top: -2.5px;
  border-radius: 50%;
  background: #d8f34a;
  box-shadow: 0 0 8px #d8f34a;
}

.mm-pages {
  overflow-y: auto;
  padding: 0.9rem 1.1rem 1.1rem;
}

.mm-sec + .mm-sec {
  margin-top: 1rem;
}

.mm-sec-title {
  margin: 0 0 0.5rem;
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: 0.3em;
  color: rgba(140, 170, 215, 0.72);
  text-transform: uppercase;
}

.mm-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 0.5rem;
}

.mm-page {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 0.62rem 2rem 0.62rem 0.8rem;
  border-radius: 11px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.035);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: 0.14s;
}

.mm-page:hover {
  border-color: rgba(122, 162, 255, 0.6);
  background: rgba(122, 162, 255, 0.14);
  transform: translateY(-1px);
}

.mm-page.here {
  border-color: rgba(216, 243, 74, 0.6);
  background: rgba(216, 243, 74, 0.1);
}

/* 正在跳转：卡片描边呼吸，明确「已经点到了」 */
.mm-page.busy {
  border-color: rgba(216, 243, 74, 0.85);
  background: rgba(216, 243, 74, 0.18);
  animation: mm-busy 0.9s ease-in-out infinite;
}

@keyframes mm-busy {
  50% { border-color: rgba(216, 243, 74, 0.35); }
}

.mm-page.busy .mm-page-go {
  animation: mm-busy-go 0.7s linear infinite;
}

@keyframes mm-busy-go {
  to { transform: translate(3px, -3px); opacity: 0.2; }
}

.mm-page-name {
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.mm-page-desc {
  font-size: 11.5px;
  line-height: 1.55;
  color: rgba(178, 198, 228, 0.72);
}

.mm-page-go {
  position: absolute;
  right: 0.7rem;
  top: 0.6rem;
  font-size: 12px;
  color: rgba(216, 243, 74, 0.5);
}

.mm-page:hover .mm-page-go {
  color: #d8f34a;
}

/* ---------- 底部 ---------- */
.mm-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.55rem 1.2rem;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  font-size: 11px;
  color: rgba(150, 175, 210, 0.66);
}

.mm-keys kbd {
  display: inline-block;
  padding: 0.05rem 0.34rem;
  margin-right: 0.2rem;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 4px;
  font: inherit;
  font-size: 10px;
}

/* ---------- 切换一级模块：内容替换 + 卡片错峰浮入 ---------- */
.mm-pages {
  animation: mm-pages-in 0.16s ease both;
}

@keyframes mm-pages-in {
  from { opacity: 0.25; }
}

/* --i 是全局序号，延迟 22ms 递增，最多算到第 8 张，避免末尾等太久 */
.mm-page {
  animation: mm-card-in 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(min(var(--i, 0), 8) * 22ms);
}

.mm-sec-title {
  animation: mm-card-in 0.26s ease both;
}

@keyframes mm-card-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* ---------- 过渡 ---------- */
.mm-enter-active,
.mm-leave-active {
  transition: opacity 0.16s;
}

.mm-enter-active .mm-box,
.mm-leave-active .mm-box {
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.16s;
}

.mm-enter-from,
.mm-leave-to {
  opacity: 0;
}

.mm-enter-from .mm-box,
.mm-leave-to .mm-box {
  transform: translateY(14px) scale(0.98);
  opacity: 0;
}

/* ---------- 窄屏：模块列表改成横向滚动条 ---------- */
@media (prefers-reduced-motion: reduce) {
  .mm-pages,
  .mm-page,
  .mm-sec-title,
  .mm-page.busy,
  .mm-page.busy .mm-page-go {
    animation: none;
  }

  .mm-enter-active,
  .mm-leave-active,
  .mm-enter-active .mm-box,
  .mm-leave-active .mm-box {
    transition: none;
  }
}

@media (max-width: 720px) {
  .mm-overlay {
    padding: 0;
    align-items: stretch;
  }

  .mm-box {
    width: 100%;
    max-height: 100vh;
    border-radius: 0;
    border: none;
  }

  .mm-body {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1fr;
  }

  .mm-mods {
    flex-direction: row;
    gap: 0.35rem;
    padding: 0.55rem 0.7rem;
    overflow-x: auto;
    overflow-y: hidden;
    border-right: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.07);
    scrollbar-width: none;
  }

  .mm-mods::-webkit-scrollbar {
    display: none;
  }

  .mm-mod {
    flex: none;
    padding: 0.42rem 0.7rem;
  }

  .mm-mod-main i {
    display: none;
  }

  .mm-dot {
    position: static;
    margin: 0 0 0 auto;
  }

  .mm-grid {
    grid-template-columns: 1fr;
  }

  .mm-head {
    padding: 0.85rem 0.9rem 0.7rem;
  }

  .mm-foot {
    display: none;
  }
}
</style>
