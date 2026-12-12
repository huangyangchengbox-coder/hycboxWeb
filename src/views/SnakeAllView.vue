<template>
  <div ref="rootRef" class="snake-all-world">
    <WorldMenu flow>
      <router-link class="wm-link" to="/wildlife">← 回到动物世界</router-link>
      <button type="button" class="wm-link" @click="toggleFullscreen">全屏</button>
    </WorldMenu>
    <iframe :src="src" class="snake-all-frame" title="蛇类大集合 · 3D 总览" allow="fullscreen" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import WorldMenu from '../components/WorldMenu.vue'

const rootRef = ref(null)
const src = computed(() => `${import.meta.env.BASE_URL}snakeall/index.html`)

function toggleFullscreen() {
  const el = rootRef.value
  if (!document.fullscreenElement) el?.requestFullscreen?.()
  else document.exitFullscreen?.()
}
</script>

<style scoped>
.snake-all-world {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #141b17;
}
.snake-all-frame {
  flex: 1;
  width: 100%;
  min-height: 0;
  border: 0;
  background: #141b17;
}
</style>
