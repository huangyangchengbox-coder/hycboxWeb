<template>
  <div class="atlas">
    <WorldMenu flow>
      <router-link class="wm-link" to="/insectworld">← 回到昆虫世界</router-link>
      <button v-if="currentModule" class="wm-link" @click="backToHome">← 图谱首页</button>
    </WorldMenu>

    <!-- ============ 图谱首页 ============ -->
    <div v-if="!currentModule" class="atlas-home">
      <header class="hero">
        <div class="hero-inner">
          <h1 class="hero-title">🦋 昆虫图谱</h1>
          <p class="hero-subtitle">微观世界里，藏着最古老的诗行</p>
          <div class="hero-stats">
            <span>共 <b>{{ totalCount }}</b> 张照片</span>
            <span>·</span>
            <span>{{ modules.length }} 大主题</span>
          </div>
        </div>
        <div class="hero-bg" />
      </header>

      <div class="modules-grid">
        <article
          v-for="m in modules"
          :key="m.key"
          class="module-card"
          :style="{ '--accent': m.accent }"
          @click="enterModule(m.key)"
        >
          <div class="card-emoji">{{ m.emoji }}</div>
          <div class="card-body">
            <h2>{{ m.title }}</h2>
            <p class="card-poem">{{ m.poem }}</p>
            <p class="card-meta">{{ m.desc }} · {{ m.count }} 张</p>
          </div>
          <div class="card-preview">
            <img
              v-for="(src, i) in m.previews"
              :key="i"
              :src="src"
              :alt="m.title"
              loading="lazy"
              class="preview-img"
              :style="{ transform: `translate(${(i-1)*8}px, ${(i-1)*6}px)` }"
            />
          </div>
          <span class="card-arrow">→</span>
        </article>
      </div>

      <footer class="atlas-footer">
        图片来源：iNaturalist · GBIF · 点击任意模块进入图谱
      </footer>
    </div>

    <!-- ============ 图谱列表 ============ -->
    <div v-else class="atlas-gallery">
      <header class="gallery-header" :style="{ '--accent': activeModule.accent }">
        <div class="gh-emoji">{{ activeModule.emoji }}</div>
        <div class="gh-info">
          <h2>{{ activeModule.title }}</h2>
          <p class="gh-sub">{{ activeModule.poem }}</p>
        </div>
        <div class="gh-stats">
          <span>共 <b>{{ filtered.length }}</b> 种</span>
        </div>
      </header>

      <!-- 蜻蜓点水：3D 观察区 -->
      <section v-if="currentModule === 'dragonfly'" class="df3d">
        <div class="df3d-head">
          <div>
            <h3>🪰 蜻蜓 3D 观察</h3>
            <p>池塘点水 · 枝头停歇 · 空中巡猎 · 点击蜻蜓查看实物照片与介绍</p>
          </div>
          <div class="df3d-actions">
            <button class="df3d-btn" @click="dragonfly3dOpen = !dragonfly3dOpen">
              {{ dragonfly3dOpen ? '收起 3D' : '展开 3D' }}
            </button>
            <a class="df3d-btn" :href="dragonfly3dUrl" target="_blank" rel="noopener">全屏观察 ↗</a>
          </div>
        </div>
        <div v-if="dragonfly3dOpen" class="df3d-frame-wrap">
          <iframe :src="dragonfly3dUrl" class="df3d-frame" title="蜻蜓 3D 观察" allow="fullscreen" />
        </div>
      </section>

      <div class="gallery-toolbar">
        <input
          v-model="searchText"
          class="search"
          type="text"
          placeholder="🔍 搜索中文名 / 英文名..."
        />
        <div class="sort-group">
          <button
            v-for="s in sortOptions"
            :key="s.key"
            class="sort-btn"
            :class="{ active: sortKey === s.key }"
            @click="sortKey = s.key"
          >{{ s.label }}</button>
        </div>
      </div>

      <div v-if="filtered.length === 0" class="empty">
        <p>没有匹配的昆虫，换个关键词试试</p>
      </div>

      <TransitionGroup name="grid" tag="div" class="gallery-grid">
        <div
          v-for="img in filtered"
          :key="img.src"
          class="insect-card"
          @click="openDetail(img)"
        >
          <div class="thumb-wrap">
            <img :src="img.src" :alt="img.cn" loading="lazy" />
            <div class="hover-tint" />
          </div>
          <div class="info">
            <h3>{{ img.cn }}</h3>
            <p>{{ img.en }}</p>
          </div>
        </div>
      </TransitionGroup>
    </div>

    <!-- ============ 详情弹窗 ============ -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="detail" class="detail-mask" @click.self="detail = null">
          <div class="detail-panel">
            <img :src="detail.src" class="detail-img" />
            <div class="detail-info">
              <h2>{{ detail.cn }}</h2>
              <p class="detail-en">{{ detail.en }}</p>
              <div class="detail-tags">
                <span class="tag">{{ detail.category }}</span>
                <span class="tag size">{{ (detail.sizeKB).toFixed(0) }} KB</span>
              </div>
              <button class="detail-close" @click="detail = null">关闭 ✕</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import WorldMenu from '../components/WorldMenu.vue'

// 昆虫图片与索引放在独立静态目录 /media/insects/，与站点部署解耦
const INSECT_BASE = '/media/insects'

const MODULE_DEFS = {
  dragonfly: {
    key: 'dragonfly',
    title: '蜻蜓点水',
    emoji: '🪰',
    accent: '#4fb3c8',
    desc: '蜻蜓与豆娘',
    poem: '穿花蛱蝶深深见，点水蜻蜓款款飞',
    categories: ['蜻蜓', '豆娘']
  },
  butterfly: {
    key: 'butterfly',
    title: '庄周梦蝶',
    emoji: '🦋',
    accent: '#e089d0',
    desc: '蝴蝶与蛾',
    poem: '庄生晓梦迷蝴蝶，望帝春心托杜鹃',
    categories: ['凤蝶', '粉蝶', '蛱蝶', '灰蝶', '弄蝶', '斑蝶', '蚬蝶', '珍蝶']
  },
  bee: {
    key: 'bee',
    title: '蜂拥而至',
    emoji: '🐝',
    accent: '#e8a93a',
    desc: '蜜蜂总科',
    poem: '采得百花成蜜后，为谁辛苦为谁甜',
    categories: ['蜜蜂', '熊蜂', '木蜂', '切叶蜂', '壁蜂', '隧蜂', '条蜂', '花蜂', '无刺蜂', '兰蜂', '艳班蜂']
  },
  beetle: {
    key: 'beetle',
    title: '蜉蝣撼树 · 甲虫',
    emoji: '🪲',
    accent: '#8b6f47',
    desc: '鞘翅目',
    poem: '力拔山兮气盖世，时不利兮骓不逝',
    categories: ['瓢虫', '锹形虫', '金龟', '犀金龟', '花金龟', '象甲', '天牛', '步甲', '虎甲', '叶甲', '吉丁虫', '叩头虫', '蜣螂']
  },
  ant: {
    key: 'ant',
    title: '蜉蝣撼树 · 蚂蚁',
    emoji: '🐜',
    accent: '#9e4f4f',
    desc: '蚁科',
    poem: '蚍蜉撼大树，可笑不自量',
    categories: ['弓背蚁', '斗牛犬蚁', '切叶蚁', '收获蚁', '火蚁', '织叶蚁', '猛蚁', '多刺蚁', '龟蚁', '行军蚁']
  }
}

const currentModule = ref(null)
const allImages = ref({}) // key -> [{src, cn, en, sizeKB, category}]

// 蜻蜓 3D 观察场景（独立静态页，图片走 /media/ 目录）
const dragonfly3dUrl = `${import.meta.env.BASE_URL}dragonflyworld/index.html`
const dragonfly3dOpen = ref(true)
const searchText = ref('')
const sortKey = ref('default')
const detail = ref(null)

async function loadModule(key) {
  if (allImages.value[key]) return allImages.value[key]
  const url = `${INSECT_BASE}/${key}/index.json`
  try {
    const r = await fetch(url)
    if (!r.ok) return []
    const list = await r.json()
    // index.json 里的 src 以 /insects/ 开头，映射到独立 media 目录
    return list.map(item => ({
      ...item,
      src: item.src.startsWith('/insects/')
        ? `/media${item.src}`
        : item.src
    }))
  } catch {
    return []
  }
}

// 每个模块的统计信息 & 预览图
const modules = computed(() => {
  return ['dragonfly', 'butterfly', 'bee', 'beetle', 'ant'].map(key => {
    const def = MODULE_DEFS[key]
    const imgs = allImages.value[key] || []
    const previews = imgs.slice(0, 3).map(i => i.src)
    return { ...def, count: imgs.length, previews }
  })
})

const totalCount = computed(() => modules.value.reduce((a, m) => a + m.count, 0))

const activeModule = computed(() => MODULE_DEFS[currentModule.value] || {})

const filtered = computed(() => {
  const imgs = allImages.value[currentModule.value] || []
  const q = searchText.value.trim().toLowerCase()
  let list = q ? imgs.filter(i =>
    (i.cn || '').toLowerCase().includes(q) ||
    (i.en || '').toLowerCase().includes(q)
  ) : [...imgs]

  if (sortKey.value === 'cn') {
    list.sort((a, b) => (a.cn || '').localeCompare(b.cn || '', 'zh-Hans-CN'))
  } else if (sortKey.value === 'en') {
    list.sort((a, b) => (a.en || '').localeCompare(b.en || ''))
  } else if (sortKey.value === 'size') {
    list.sort((a, b) => b.sizeKB - a.sizeKB)
  }
  return list
})

const sortOptions = [
  { key: 'default', label: '默认' },
  { key: 'cn', label: '按中文名' },
  { key: 'en', label: '按英文名' },
  { key: 'size', label: '按大小' }
]

function enterModule(key) {
  currentModule.value = key
  searchText.value = ''
  sortKey.value = 'default'
}
function backToHome() { currentModule.value = null }
function openDetail(img) { detail.value = img }

onMounted(async () => {
  for (const key of Object.keys(MODULE_DEFS)) {
    allImages.value[key] = await loadModule(key)
  }
})
</script>

<style scoped>
/* ============ 图谱首页 ============ */
.atlas-home {
  padding: 24px 32px 48px;
  max-width: 1400px;
  margin: 0 auto;
}

.hero {
  position: relative;
  padding: 40px 32px;
  border-radius: 20px;
  overflow: hidden;
  margin-bottom: 32px;
  color: #fff;
  background: linear-gradient(135deg, #1a3d2e 0%, #0f2b3d 50%, #2d1a3d 100%);
}
.hero-bg {
  position: absolute; inset: 0;
  background:
    radial-gradient(ellipse at 20% 80%, rgba(224,137,208,0.2) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 20%, rgba(79,179,200,0.2) 0%, transparent 50%);
  pointer-events: none;
}
.hero-title {
  font-size: 48px;
  margin: 0 0 8px;
  letter-spacing: 4px;
}
.hero-subtitle {
  font-size: 18px;
  opacity: 0.8;
  margin: 0 0 16px;
}
.hero-stats {
  font-size: 14px;
  opacity: 0.7;
  gap: 12px;
  display: flex;
  align-items: center;
}
.hero-stats b { color: #ffd36b; }

.modules-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  gap: 24px;
}

.module-card {
  position: relative;
  padding: 28px;
  border-radius: 18px;
  background: linear-gradient(145deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02));
  border: 1px solid rgba(255,255,255,0.1);
  cursor: pointer;
  overflow: hidden;
  transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease;
  color: #e6e6e6;
}
.module-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 40px rgba(0,0,0,0.4);
  border-color: var(--accent, #fff);
}
.module-card::before {
  content: '';
  position: absolute; top: 0; left: 0; right: 0; height: 4px;
  background: var(--accent, #fff);
}

.card-emoji {
  font-size: 48px;
  margin-bottom: 12px;
  display: block;
}
.card-body h2 {
  font-size: 24px;
  margin: 0 0 4px;
  color: var(--accent, #fff);
}
.card-poem {
  font-size: 14px;
  color: #aaa;
  font-style: italic;
  margin: 0 0 8px;
}
.card-meta {
  font-size: 13px;
  color: #888;
  margin: 0;
}
.card-preview {
  position: absolute;
  right: 16px; top: 16px;
  width: 120px; height: 120px;
  pointer-events: none;
}
.preview-img {
  position: absolute;
  width: 80px; height: 80px;
  object-fit: cover;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.4);
  border: 2px solid #1a1a1a;
}
.card-arrow {
  position: absolute;
  bottom: 20px; right: 24px;
  font-size: 24px;
  color: var(--accent, #fff);
  transition: transform .2s;
}
.module-card:hover .card-arrow { transform: translateX(6px); }

.atlas-footer {
  margin-top: 40px;
  text-align: center;
  color: #555;
  font-size: 13px;
}

/* ============ 图谱列表 ============ */
.atlas-gallery {
  padding: 24px 32px 48px;
  max-width: 1440px;
  margin: 0 auto;
}
.gallery-header {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 20px 24px;
  border-radius: 16px;
  margin-bottom: 20px;
  background: linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02));
  border-left: 5px solid var(--accent);
  color: #eee;
}
.gh-emoji { font-size: 40px; }
.gh-info h2 { margin: 0; font-size: 26px; color: var(--accent); }
.gh-sub { margin: 2px 0 0; font-size: 14px; color: #888; font-style: italic; }
.gh-stats { margin-left: auto; font-size: 14px; color: #aaa; }

/* 蜻蜓 3D 观察区 */
.df3d {
  margin-bottom: 20px;
  border-radius: 16px;
  overflow: hidden;
  background: rgba(12, 32, 26, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.12);
}
.df3d-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 18px;
  flex-wrap: wrap;
}
.df3d-head h3 { margin: 0; font-size: 17px; color: #bff5a0; }
.df3d-head p { margin: 3px 0 0; font-size: 12px; color: #9fb8a6; }
.df3d-actions { display: flex; gap: 8px; }
.df3d-btn {
  padding: 6px 12px;
  font-size: 13px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(255, 255, 255, 0.1);
  color: #eaf6ef;
  cursor: pointer;
  text-decoration: none;
  transition: 0.2s;
}
.df3d-btn:hover { background: rgba(255, 255, 255, 0.22); }
.df3d-frame-wrap {
  height: 440px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  background: #173a2c;
}
.df3d-frame { width: 100%; height: 100%; border: 0; display: block; }
@media (max-width: 720px) {
  .df3d-frame-wrap { height: 320px; }
}

.gallery-toolbar {
  display: flex;
  gap: 16px;
  margin-bottom: 20px;
  align-items: center;
  flex-wrap: wrap;
}
.search {
  flex: 1;
  min-width: 240px;
  padding: 10px 16px;
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.15);
  background: rgba(0,0,0,0.3);
  color: #eee;
  font-size: 15px;
  outline: none;
  transition: border-color .2s;
}
.search:focus { border-color: var(--accent, #e089d0); }
.sort-group { display: flex; gap: 6px; }
.sort-btn {
  padding: 6px 14px;
  border-radius: 8px;
  border: 1px solid rgba(255,255,255,0.15);
  background: rgba(0,0,0,0.25);
  color: #aaa;
  cursor: pointer;
  font-size: 13px;
  transition: all .2s;
}
.sort-btn:hover { color: #fff; }
.sort-btn.active {
  background: var(--accent, #e089d0);
  border-color: var(--accent, #e089d0);
  color: #111;
  font-weight: bold;
}

.empty { padding: 60px 0; text-align: center; color: #666; }

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}
.insect-card {
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: transform .2s, box-shadow .2s, border-color .2s;
}
.insect-card:hover {
  transform: translateY(-3px);
  border-color: var(--accent, #fff);
  box-shadow: 0 8px 24px rgba(0,0,0,0.4);
}
.thumb-wrap {
  position: relative;
  width: 100%;
  padding-top: 75%;
  overflow: hidden;
  background: #111;
}
.thumb-wrap img {
  position: absolute; inset: 0;
  width: 100%; height: 100%;
  object-fit: cover;
  transition: transform .4s;
}
.insect-card:hover .thumb-wrap img { transform: scale(1.08); }
.hover-tint {
  position: absolute; inset: 0;
  background: linear-gradient(180deg, transparent 50%, rgba(0,0,0,0.6) 100%);
  pointer-events: none;
}
.info {
  padding: 10px 12px 12px;
}
.info h3 {
  margin: 0 0 2px;
  font-size: 15px;
  color: #eee;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.info p {
  margin: 0;
  font-size: 12px;
  color: #888;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ============ 详情弹窗 ============ */
.detail-mask {
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.85);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.detail-panel {
  max-width: 90vw;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.detail-img {
  max-width: min(70vw, 900px);
  max-height: 60vh;
  object-fit: contain;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.6);
}
.detail-info {
  text-align: center;
  margin-top: 16px;
  color: #fff;
}
.detail-info h2 {
  margin: 0;
  font-size: 28px;
  color: var(--accent, #fff);
}
.detail-en {
  margin: 4px 0 10px;
  color: #aaa;
  font-size: 15px;
}
.detail-tags {
  display: flex;
  gap: 8px;
  justify-content: center;
}
.tag {
  padding: 4px 12px;
  background: rgba(255,255,255,0.1);
  border-radius: 20px;
  font-size: 13px;
  color: #ccc;
}
.tag.size { color: #888; font-size: 12px; }
.detail-close {
  margin-top: 12px;
  padding: 8px 20px;
  border-radius: 8px;
  border: 1px solid rgba(255,255,255,0.2);
  background: rgba(255,255,255,0.08);
  color: #fff;
  cursor: pointer;
  font-size: 14px;
}
.detail-close:hover { background: rgba(255,255,255,0.15); }

/* ============ 过渡动画 ============ */
.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.grid-enter-active, .grid-leave-active { transition: all .3s; }
.grid-enter-from, .grid-leave-to { opacity: 0; transform: scale(0.8); }

/* ============ 响应式 ============ */
@media (max-width: 720px) {
  .hero-title { font-size: 32px; }
  .modules-grid { grid-template-columns: 1fr; }
  .gallery-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
  .atlas-home, .atlas-gallery { padding: 16px; }
}
</style>
