<template>
  <div class="exhibit">
    <WorldMenu flow />
    <iframe
      ref="frameRef"
      class="frame"
      :src="src"
      title="动效模块导航"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import WorldMenu from '../components/WorldMenu.vue'

const router = useRouter()
const frameRef = ref(null)
const src = computed(() => `${import.meta.env.BASE_URL}exhibits/anime-nav/index.html`)

// 官网首页里的模块标题/链接点击后通过 postMessage 把路由发给父窗口，
// 这里用 Vue Router 做 SPA 内跳转（不刷新、保留外层菜单状态）。
function onMessage(e) {
  const d = e.data
  if (!d || d.type !== 'hyc-nav' || typeof d.route !== 'string') return
  // 仅接受来自本页 iframe 的消息
  const frame = frameRef.value
  if (frame && e.source !== frame.contentWindow) return
  if (!d.route.startsWith('/')) return
  router.push(d.route)
}

onMounted(() => window.addEventListener('message', onMessage))
onUnmounted(() => window.removeEventListener('message', onMessage))
</script>

<style scoped>
.exhibit {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #05070c;
}
.frame {
  flex: 1;
  width: 100%;
  min-height: 0;
  border: 0;
  background: #05070c;
}
</style>
