<!--
  全站统一工具条：左侧「穿越时空」回到星门最终定格画面，右侧留给页面自己的功能按钮。
  保留文件名与挂载位置，是为了让各页面不必改动布局偏移（顶部 48px）。
-->
<template>
  <nav class="page-chrome" :class="{ flow }">
    <router-link class="pc-back" :to="backTo" title="返回穿越时空 · 星门菜单">
      <span class="pc-arrow">←</span>
      穿越时空
    </router-link>
    <div class="pc-tools"><slot /></div>
  </nav>
</template>

<script setup>
defineProps({
  flow: { type: Boolean, default: false }
})

// 所有页面的「返回」统一回到星门入口的最终定格画面；final=1 让页面直接跳过开场动画。
const backTo = { path: '/portal', query: { final: '1' } }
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
