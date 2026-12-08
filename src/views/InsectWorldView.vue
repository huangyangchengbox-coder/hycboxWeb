<template>
  <div ref="rootRef" class="bug-world">
    <WorldMenu flow>
      <router-link class="wm-link" to="/wildlife">← 回到动物世界</router-link>
      <router-link class="wm-link" to="/insect-atlas">🦋 昆虫图谱</router-link>
      <button type="button" class="wm-link" @click="toggleFullscreen">全屏</button>
    </WorldMenu>
    <iframe :key="src" class="bug-frame" :src="src" title="昆虫世界 3D" allow="fullscreen" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import WorldMenu from '../components/WorldMenu.vue'

const route = useRoute()
const rootRef = ref(null)

// 昆虫世界直接使用 insect_sonnet_v2.html：整段场景、模型与交互都在 iframe 内运行。
// 园区点进来时带上 species / shape / name，独立 HTML 会据此自动跟随对应昆虫。
const src = computed(() => {
  const query = new URLSearchParams()
  Object.entries(route.query).forEach(([key, value]) => {
    if (typeof value === 'string') query.set(key, value)
  })
  const suffix = query.toString()
  return `${import.meta.env.BASE_URL}insectworld/index.html${suffix ? `?${suffix}` : ''}`
})

function toggleFullscreen() {
  const el = rootRef.value
  if (!document.fullscreenElement) el?.requestFullscreen?.()
  else document.exitFullscreen?.()
}
</script>

<style scoped>
.bug-world {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #0b1a10;
}

.bug-frame {
  flex: 1;
  width: 100%;
  min-height: 0;
  border: 0;
  background: #0b1a10;
}
</style>
