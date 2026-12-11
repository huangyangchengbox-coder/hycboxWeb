<template>
  <div ref="rootRef" class="weather-world">
    <WorldMenu flow>
      <router-link class="wm-link" to="/">← 回到首页</router-link>
      <button type="button" class="wm-link" @click="toggleFullscreen">全屏</button>
    </WorldMenu>
    <iframe :src="src" class="weather-world-frame" title="天气世界 · Elemental Serenity" allow="fullscreen; autoplay" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import WorldMenu from '../components/WorldMenu.vue'

const rootRef = ref(null)
const src = computed(() => `${import.meta.env.BASE_URL}weatherworld/index.html`)

function toggleFullscreen() {
  const el = rootRef.value
  if (!document.fullscreenElement) el?.requestFullscreen?.()
  else document.exitFullscreen?.()
}
</script>

<style scoped>
.weather-world {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #ede8e4;
}
.weather-world-frame {
  flex: 1;
  width: 100%;
  min-height: 0;
  border: 0;
  background: #ede8e4;
}
</style>
