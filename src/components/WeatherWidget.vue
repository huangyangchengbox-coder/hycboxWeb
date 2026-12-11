<!--
  首页右上角天气卡片：复用服务端 /weather 接口（小程序同源），
  浏览器定位失败时用宜昌兜底坐标，保证首屏一定有真实天气。
-->
<template>
  <div
    class="weather-card"
    :class="[skyClass, { loading: loading, compact: compact }]"
    role="link"
    tabindex="0"
    :title="enterTip"
    @click="enterWeatherWorld"
    @keydown.enter="enterWeatherWorld"
  >
    <template v-if="loading && !text">
      <span class="w-icon">◌</span>
      <span class="w-main">天气获取中…</span>
    </template>
    <template v-else-if="text">
      <span class="w-icon">{{ icon }}</span>
      <span class="w-main">
        <span class="w-temp">{{ temp }}</span>
        <span class="w-text">{{ text }}</span>
      </span>
      <span v-if="extra" class="w-extra">{{ extra }}</span>
    </template>
    <template v-else>
      <span class="w-icon">☁</span>
      <span class="w-main w-error" @click.stop="refresh">天气暂不可用 · 点击重试</span>
    </template>
    <span v-if="fromFallback && text" class="w-locate" @click.stop="refresh" title="点击授权定位，显示当前位置天气">定位</span>
    <span v-if="text" class="w-enter" title="点击进入天气世界">›</span>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { apiRequest } from '../api/client'

const router = useRouter()
const enterTip = computed(() => (text.value ? `${text.value} ${temp.value} · 点击进入天气世界` : '点击进入天气世界'))

function enterWeatherWorld() {
  router.push({ path: '/extremeweather' })
}

/** 定位失败时的兜底坐标（宜昌附近），与小程序 hub.js 一致 */
const FALLBACK_LAT = 30.6915
const FALLBACK_LNG = 111.2864

const loading = ref(true)
const text = ref('')
const temp = ref('')
const icon = ref('☁')
const extra = ref('')
const skyClass = ref('sky-clear')
const fromFallback = ref(false)
const compact = ref(false)

let disposed = false

/** WMO weather_code → 图标 + 天空样式，与小程序 resolveWeatherFx 对齐 */
function weatherFx(code) {
  const c = code == null ? -1 : Number(code)
  const storm = c === 95 || c === 96 || c === 99
  const rain = storm || (c >= 51 && c <= 67) || (c >= 80 && c <= 82)
  const snow = (c >= 71 && c <= 77) || (c >= 85 && c <= 86)
  const cloud = rain || snow || storm || (c >= 1 && c <= 3) || c === 45 || c === 48

  let ico = '☀️'
  if (storm) ico = '⛈️'
  else if (snow) ico = '❄️'
  else if (rain) ico = '🌧️'
  else if (c === 45 || c === 48) ico = '🌫️'
  else if (c === 2) ico = '⛅'
  else if (c === 3) ico = '☁️'
  else if (c === 1) ico = '🌤️'

  const sky = storm ? 'sky-storm' : rain ? 'sky-rain' : snow ? 'sky-snow' : cloud ? 'sky-cloud' : 'sky-clear'
  return { ico, sky }
}

async function fetchWeather(latitude, longitude, fallback) {
  loading.value = true
  try {
    const d = await apiRequest('/weather', {
      params: { latitude, longitude },
      auth: false,
      timeout: 12000
    })
    if (disposed) return
    const fx = weatherFx(d.weatherCode)
    icon.value = fx.ico
    skyClass.value = fx.sky
    text.value = d.weatherText || '天气'
    temp.value = d.temperature != null ? `${Math.round(Number(d.temperature))}°` : '--'
    const parts = []
    if (d.humidity != null) parts.push(`湿度 ${d.humidity}%`)
    if (d.windSpeed != null) parts.push(`风速 ${Math.round(Number(d.windSpeed))}km/h`)
    extra.value = parts.join(' · ')
    fromFallback.value = !!fallback
  } catch (e) {
    if (disposed) return
    text.value = ''
  } finally {
    if (!disposed) loading.value = false
  }
}

/** 先用兜底坐标快速出内容，再尝试浏览器定位更新为真实位置 */
function load() {
  loading.value = true
  fetchWeather(FALLBACK_LAT, FALLBACK_LNG, true)

  if (!('geolocation' in navigator)) return
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (disposed) return
      const { latitude, longitude } = pos.coords
      fetchWeather(latitude, longitude, false)
    },
    () => { /* 定位被拒/失败：保留兜底天气 */ },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 }
  )
}

function refresh() {
  // 点击卡片时主动重新定位，用户可在权限弹窗中授权
  if ('geolocation' in navigator) {
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude, false),
      () => fetchWeather(FALLBACK_LAT, FALLBACK_LNG, true),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 0 }
    )
  } else {
    fetchWeather(FALLBACK_LAT, FALLBACK_LNG, true)
  }
}

function onResize() {
  compact.value = window.innerWidth < 720
}

onMounted(() => {
  onResize()
  window.addEventListener('resize', onResize)
  load()
})

onUnmounted(() => {
  disposed = true
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped>
.weather-card {
  /* 作为 .home-chrome flex 行的一项，推到右侧、排在登录按钮之前，天然不重叠 */
  margin-left: auto;
  flex-shrink: 0;
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 172px;
  padding: 0.42rem 0.7rem;
  border-radius: 12px;
  border: 1px solid rgba(212, 180, 131, 0.34);
  background: linear-gradient(135deg, rgba(18, 30, 38, 0.82), rgba(10, 18, 24, 0.68));
  backdrop-filter: blur(8px);
  color: rgba(255, 240, 208, 0.94);
  cursor: pointer;
  user-select: none;
  transition: background 0.2s, border-color 0.2s, transform 0.12s;
}
.weather-card:hover {
  border-color: rgba(212, 180, 131, 0.7);
  transform: translateY(-1px);
}
.weather-card.sky-cloud {
  background: linear-gradient(135deg, rgba(38, 50, 58, 0.84), rgba(16, 24, 30, 0.7));
}
.weather-card.sky-rain,
.weather-card.sky-storm {
  background: linear-gradient(135deg, rgba(22, 40, 58, 0.86), rgba(10, 18, 28, 0.72));
}
.weather-card.sky-snow {
  background: linear-gradient(135deg, rgba(34, 48, 60, 0.86), rgba(14, 22, 30, 0.72));
}

.w-icon {
  font-size: 1.4rem;
  line-height: 1;
  flex: none;
}
.weather-card.loading .w-icon {
  animation: wspin 1.1s linear infinite;
  font-size: 1.15rem;
}
@keyframes wspin {
  to { transform: rotate(360deg); }
}

.w-main {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
  white-space: nowrap;
}
.w-temp {
  font-size: 1.18rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.w-text {
  font-size: 0.78rem;
  opacity: 0.86;
}
.w-extra {
  margin-left: auto;
  font-size: 0.66rem;
  opacity: 0.6;
  white-space: nowrap;
}
.w-error {
  font-size: 0.72rem;
  opacity: 0.82;
}
.w-locate {
  font-size: 0.62rem;
  padding: 0.05rem 0.32rem;
  border-radius: 999px;
  border: 1px solid rgba(212, 180, 131, 0.5);
  color: rgba(212, 180, 131, 0.95);
  flex: none;
}
.w-locate:hover {
  background: rgba(212, 180, 131, 0.18);
}
.w-enter {
  margin-left: 0.15rem;
  font-size: 1rem;
  opacity: 0.5;
  line-height: 1;
  flex: none;
}
.weather-card:hover .w-enter {
  opacity: 1;
}

.weather-card:focus-visible {
  outline: 2px solid rgba(212, 180, 131, 0.8);
  outline-offset: 2px;
}

@media (max-width: 720px) {
  .weather-card {
    min-width: 0;
    padding: 0.32rem 0.55rem;
    gap: 0.35rem;
  }
  .w-extra { display: none; }
  .w-temp { font-size: 1rem; }
  .w-icon { font-size: 1.15rem; }
}
</style>
