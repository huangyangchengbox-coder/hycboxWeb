<template>
  <router-view v-slot="{ Component, route }">
    <!-- out-in：先把旧页面卸载（3D 场景会 dispose），再挂新页面，避免两套 WebGL 同时跑 -->
    <Transition name="page" mode="out-in">
      <component :is="Component" :key="route.path" />
    </Transition>
  </router-view>
  <SearchPalette />
  <ModuleMenu />
</template>

<script setup>
import SearchPalette from './components/SearchPalette.vue'
import ModuleMenu from './components/ModuleMenu.vue'
</script>

<style>
/*
 * 页面切换过渡。只做透明度 + 极轻微缩放：
 * 沉浸式页面是整屏 canvas，位移会露出底色，缩放超过 1% 会像抖动。
 * 退场短（120ms）、进场稍长（260ms），跳转才有「推开新页面」的手感而不是干等。
 */
.page-enter-active {
  transition: opacity 0.26s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}

.page-leave-active {
  transition: opacity 0.12s ease;
}

.page-enter-from {
  opacity: 0;
  transform: scale(0.994);
}

.page-leave-to {
  opacity: 0;
}

/* 尊重系统「减少动态效果」设置：直接切，不做淡入淡出 */
@media (prefers-reduced-motion: reduce) {
  .page-enter-active,
  .page-leave-active {
    transition: none;
  }
}
</style>
