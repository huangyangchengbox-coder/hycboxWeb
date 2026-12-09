<template>
  <div ref="rootRef" class="ant-king-world">
    <WorldMenu flow>
      <router-link class="wm-link" to="/wildlife">← 回到动物世界</router-link>
      <button type="button" class="wm-link" @click="toggleFullscreen">全屏</button>
    </WorldMenu>
    <iframe :src="src" class="ant-king-frame" title="蚂蚁巢穴 3D 切面场景" allow="fullscreen" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import WorldMenu from '../components/WorldMenu.vue'

const rootRef = ref(null)
const src = computed(() => `${import.meta.env.BASE_URL}antking/index.html`)

function toggleFullscreen() {
  const el = rootRef.value
  if (!document.fullscreenElement) el?.requestFullscreen?.()
  else document.exitFullscreen?.()
}
</script>

<style scoped>
.ant-king-world {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #9ccfe8;
}
.ant-king-frame {
  flex: 1;
  width: 100%;
  min-height: 0;
  border: 0;
  background: #9ccfe8;
}
</style>
