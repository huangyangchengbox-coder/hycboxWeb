<!--
  原全站模块菜单已下线：所有模块入口统一收敛到 /journey 的大陆层。
  这个文件保留文件名与挂载位置，是为了让各页面不必改动布局偏移（顶部 48px）。
  现在它只是一条极简工具条：左侧「回知识大陆」，右侧留给页面自己的功能按钮。
-->
<template>
  <nav class="page-chrome" :class="{ flow }">
    <router-link v-if="!onHome" class="pc-back pc-home" to="/home" title="回到地球首页">
      <span class="pc-arrow">⌂</span>
      主页
    </router-link>
    <router-link class="pc-back" :to="backTo" :title="onHome ? '从宇宙进入知识穿越' : '返回知识大陆'">
      <span class="pc-arrow">{{ onHome ? '→' : '←' }}</span>
      {{ onHome ? '知识穿越' : '知识大陆' }}
    </router-link>
    <div class="pc-tools"><slot /></div>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

defineProps({
  flow: { type: Boolean, default: false }
})

const LAST_CONT_KEY = 'journey:lastContinent'
const route = useRoute()
const onHome = computed(() => route.path === '/home')

const backTo = computed(() => {
  if (onHome.value) return '/journey'
  let cont = ''
  try {
    cont = sessionStorage.getItem(LAST_CONT_KEY) || ''
  } catch {
    cont = ''
  }
  return { path: '/journey', query: { stage: 'continent', cont: cont || 'asia' } }
})
</script>

<style scoped>
.page-chrome {
  position: absolute;
  z-index: 6;
  top: 0;
  left: 0;
  right: 0;
  height: 48px;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0 0.9rem;
  pointer-events: none;
}

.page-chrome.flow {
  position: relative;
  flex: none;
}

.pc-back {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.8rem;
  border-radius: 999px;
  border: 1px solid rgba(212, 180, 131, 0.38);
  background: rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(6px);
  color: rgba(255, 240, 208, 0.92);
  font: inherit;
  font-size: 12.5px;
  letter-spacing: 0.08em;
  text-decoration: none;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}

.pc-back:hover {
  background: rgba(212, 180, 131, 0.22);
  border-color: rgba(212, 180, 131, 0.7);
  color: #fff;
}

.pc-arrow {
  font-size: 14px;
  line-height: 1;
  opacity: 0.8;
}

.pc-tools {
  margin-left: auto;
  display: flex;
  gap: 0.4rem;
  align-items: center;
  pointer-events: none;
}

:slotted(a),
:slotted(button) {
  pointer-events: auto;
  border-radius: 999px;
  padding: 0.28rem 0.7rem;
  color: rgba(255, 255, 255, 0.82);
  text-decoration: none;
  font-size: 13px;
  background: rgba(0, 0, 0, 0.38);
  border: 1px solid rgba(255, 255, 255, 0.16);
  cursor: pointer;
}

:slotted(a):hover,
:slotted(button):hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.12);
}
</style>
