<template>
  <div ref="rootRef" class="extreme-weather">
    <WorldMenu flow>
      <router-link class="wm-link" to="/">← 回到首页</router-link>
      <button type="button" class="wm-link" @click="toggleFullscreen">全屏</button>
    </WorldMenu>

    <!-- 场景切换栏：极端天气 · 自然灾害 合集 -->
    <div class="scene-bar" role="tablist" aria-label="天气场景切换">
      <button
        v-for="scene in scenes"
        :key="scene.id"
        type="button"
        class="scene-tab"
        :class="{ active: scene.id === current }"
        role="tab"
        :aria-selected="scene.id === current"
        @click="switchScene(scene.id)"
      >
        <span class="scene-icon" aria-hidden="true">{{ scene.icon }}</span>
        <span class="scene-name">{{ scene.name }}</span>
      </button>
      <span class="scene-desc">{{ activeScene.desc }}</span>
    </div>

    <iframe
      :key="current"
      :src="activeScene.src"
      class="extreme-frame"
      :title="activeScene.name"
      allow="fullscreen; autoplay"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import WorldMenu from '../components/WorldMenu.vue'

const rootRef = ref(null)
const base = import.meta.env.BASE_URL

const scenes = [
  { id: 'fulgor', name: '雷暴云', icon: '⛈', desc: '实时体积积雨云：云内闪电与落地雷击', src: `${base}extreme/fulgor/index.html` },
  { id: 'bolt', name: '近景雷暴', icon: '⚡', desc: '可点击召唤的落地闪电：雨幕、地面涟漪与雷声，铁塔引雷', src: `${base}extreme/bolt/index.html` },
  { id: 'tideline', name: '海洋风暴', icon: '🌊', desc: '程序化海面：六种海况，从平静到风暴闪电，可潜入水下', src: `${base}extreme/tideline/index.html` },
  { id: 'nightscape', name: '月夜云海', icon: '🌙', desc: '满月下的无尽云海飞行', src: `${base}extreme/nightscape/index.html` },
  { id: 'rainscene', name: '雨夜闪电', icon: '🌧', desc: '暴雨与云层闪电的低多边形场景', src: `${base}extreme/rainscene/index.html` },
  { id: 'flood', name: '暴雨洪水', icon: '🏚', desc: '暴雨倾盆：河水暴涨、洪水漫堤、村庄被淹，房屋进水与冲毁的实时推演', src: `${base}extreme/flood/index.html` },
  { id: 'disaster', name: '城市防灾', icon: '🏙', desc: 'MetroRisk：生成城市，迎战台风与地震，看你救下多少生命', src: `${base}disaster/index.html` },
  { id: 'serenity', name: '自然生境', icon: '🌿', desc: '昼夜四季与雨雪雷暴的 3D 自然营地', src: `${base}weatherworld/index.html` }
]

const current = ref('fulgor')
const activeScene = computed(() => scenes.find((s) => s.id === current.value) || scenes[0])

function switchScene(id) {
  if (id === current.value) return
  current.value = id
}

function toggleFullscreen() {
  const el = rootRef.value
  if (!document.fullscreenElement) el?.requestFullscreen?.()
  else document.exitFullscreen?.()
}
</script>

<style scoped>
.extreme-weather {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #05070c;
}

.scene-bar {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  background: rgba(10, 16, 24, 0.92);
  border-bottom: 1px solid rgba(120, 140, 190, 0.18);
  overflow-x: auto;
  scrollbar-width: none;
  flex: none;
}
.scene-bar::-webkit-scrollbar {
  display: none;
}

.scene-tab {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  flex: none;
  padding: 0.32rem 0.75rem;
  border-radius: 999px;
  border: 1px solid rgba(120, 140, 190, 0.28);
  background: rgba(255, 255, 255, 0.04);
  color: rgba(200, 210, 228, 0.82);
  font: inherit;
  font-size: 12.5px;
  letter-spacing: 0.02em;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.scene-tab:hover {
  background: rgba(143, 176, 255, 0.14);
  color: #fff;
}
.scene-tab.active {
  background: rgba(143, 176, 255, 0.22);
  border-color: rgba(143, 176, 255, 0.7);
  color: #fff;
}
.scene-icon {
  font-size: 0.95rem;
  line-height: 1;
}

.scene-desc {
  margin-left: auto;
  padding-left: 0.8rem;
  font-size: 11.5px;
  color: rgba(150, 165, 190, 0.7);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.extreme-frame {
  flex: 1;
  width: 100%;
  min-height: 0;
  border: 0;
  background: #05070c;
}

@media (max-width: 720px) {
  .scene-desc { display: none; }
  .scene-name { display: none; }
  .scene-tab { padding: 0.34rem 0.6rem; }
  .scene-icon { font-size: 1.05rem; }
}
</style>
