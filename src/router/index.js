import { createRouter, createWebHistory } from 'vue-router'
import { getToken } from '../api/auth'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { public: true }
  },
  {
    path: '/',
    component: () => import('../layouts/AdminLayout.vue'),
    children: [
      { path: '', redirect: '/home' },
      {
        path: 'life',
        name: 'life',
        component: () => import('../views/LifeView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'sports',
        name: 'sports',
        component: () => import('../views/SportsView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'games',
        name: 'games',
        component: () => import('../views/GamesView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'cosmos',
        name: 'cosmos',
        component: () => import('../views/CosmosView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'wildlife',
        name: 'wildlife',
        component: () => import('../views/WildlifeView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 蛇类大集合：10 种常见蛇的 3D 总览（原样接入独立 HTML）
        path: 'snakeall',
        name: 'snakeall',
        component: () => import('../views/SnakeAllView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 眼镜蛇对比：眼镜王蛇 vs 舟山眼镜蛇的 3D 对照场景（原样接入独立 HTML）
        path: 'cobracompare',
        name: 'cobracompare',
        component: () => import('../views/CobraCompareView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 昆虫世界：从动物世界园区点击昆虫进入的独立微距场景
        path: 'insectworld',
        name: 'insectworld',
        component: () => import('../views/InsectWorldView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 昆虫图谱：真实昆虫照片的图鉴
        path: 'insect-atlas',
        name: 'insect-atlas',
        component: () => import('../views/InsectAtlasView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 山村场景：从园区小屋进入的家畜聚落
        path: 'village',
        name: 'village',
        component: () => import('../views/VillageView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 蚂蚁巢穴切面：从非洲区的蚁洞进入
        path: 'antking',
        name: 'antking',
        component: () => import('../views/AntKingView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 野外蜂巢：从欧洲区的蜂巢地标进入
        path: 'beehive',
        name: 'beehive',
        component: () => import('../views/BeeHiveView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 蜂巢世界：暗色蜂巢内部切面，从园区蜂巢树的巢体进入
        path: 'hiveworld',
        name: 'hiveworld',
        component: () => import('../views/HiveWorldView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 天气世界：Elemental Serenity 3D 自然场景，从首页右上角天气卡片进入
        path: 'weatherworld',
        name: 'weatherworld',
        component: () => import('../views/WeatherWorldView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 极端天气 · 自然灾害合集：近景雷暴/海洋风暴/暴雨洪水/城市防灾/自然生境 场景切换
        path: 'extremeweather',
        name: 'extremeweather',
        component: () => import('../views/ExtremeWeatherView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'migration',
        name: 'migration',
        component: () => import('../views/MigrationView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'micro',
        name: 'micro',
        component: () => import('../views/MicroView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 城市模块只在管理员页面开放，公开导航与知识大陆都不再入口
        path: 'city',
        name: 'city',
        component: () => import('../views/CityView.vue'),
        meta: { immersive: true }
      },
      {
        path: 'tennis',
        name: 'tennis',
        component: () => import('../views/TennisView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'skateboard',
        name: 'skateboard',
        component: () => import('../views/SkateboardView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'library',
        name: 'library',
        component: () => import('../views/LibraryView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'sportmath',
        name: 'sportmath',
        component: () => import('../views/SportMathView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'math',
        name: 'math',
        component: () => import('../views/MathView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'chem',
        name: 'chem',
        component: () => import('../views/ChemView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'sky',
        name: 'sky',
        component: () => import('../views/SkyView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'solarsystem',
        name: 'solarsystem',
        component: () => import('../views/SolarSystemView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'saltline',
        name: 'saltline',
        component: () => import('../views/SaltlineView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'lab',
        name: 'lab',
        component: () => import('../views/LabView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        // 动效实验室：Anime.js v5 官方示例合集（36 个独立示例，静态离线运行）
        path: 'anime-lab',
        name: 'anime-lab',
        component: () => import('../views/ExhibitView.vue'),
        props: { file: 'exhibits/animejs/index.html', title: '动效实验室' },
        meta: { public: true, immersive: true }
      },
      {
        // 动效官网首屏：animejs.com 首页滚动动画（去官网菜单/广告，外层用 WorldMenu）
        path: 'anime-home',
        name: 'anime-home',
        component: () => import('../views/ExhibitView.vue'),
        props: { file: 'exhibits/anime-site/index.html', title: '动效官网首屏' },
        meta: { public: true, immersive: true }
      },
      {
        // 动效模块导航：animejs.com 官网全部滚动特效 + 系统模块文案，模块可点击跳转
        path: 'anime-menu',
        name: 'anime-menu',
        component: () => import('../views/AnimeNavView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'terrain',
        name: 'terrain',
        component: () => import('../views/ExhibitView.vue'),
        props: { file: 'exhibits/terrain/index.html', title: '地形岛' },
        meta: { public: true, immersive: true }
      },
      {
        path: 'spectra',
        name: 'spectra',
        component: () => import('../views/ExhibitView.vue'),
        props: { file: 'exhibits/spectra/index.html', title: '光谱' },
        meta: { public: true, immersive: true }
      },
      {
        path: 'formula',
        name: 'formula',
        component: () => import('../views/ExhibitView.vue'),
        props: { file: 'exhibits/formula/index.html?lang=zh', title: '公式像素' },
        meta: { public: true, immersive: true }
      },
      {
        path: 'kerr',
        name: 'kerr',
        component: () => import('../views/ExhibitView.vue'),
        props: { file: 'exhibits/kerr/index.html', title: '旋转黑洞' },
        meta: { public: true, immersive: true }
      },
      {
        path: 'portal',
        name: 'portal',
        component: () => import('../views/PortalView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'home',
        name: 'home',
        component: () => import('../views/HomeGlobeView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'journey',
        name: 'journey',
        component: () => import('../views/JourneyView.vue'),
        meta: { public: true, immersive: true }
      },
      {
        path: 'cockpit',
        name: 'cockpit',
        component: () => import('../views/CockpitView.vue')
      },
      {
        path: 'nation-cockpit',
        name: 'nation-cockpit',
        component: () => import('../views/NationCockpitView.vue')
      },
      {
        path: 'ai-image',
        name: 'ai-image',
        component: () => import('../views/AiImageView.vue')
      },
      {
        path: 'ai-video',
        name: 'ai-video',
        component: () => import('../views/AiVideoView.vue')
      },
      {
        path: 'hub-entries',
        name: 'hub-entries',
        component: () => import('../views/HubEntriesView.vue')
      },
      {
        path: 'publish',
        name: 'publish',
        component: () => import('../views/PublishView.vue')
      },
      {
        path: 'cameras',
        name: 'cameras',
        component: () => import('../views/CamerasView.vue')
      }
    ]
  }
]

const router = createRouter({
  // 页面路由跟着站点路径走（正式站 /web/）；VITE_ROUTER_BASE 用于资源前缀与页面路径不同的部署。
  history: createWebHistory(import.meta.env.VITE_ROUTER_BASE || import.meta.env.BASE_URL),
  routes
})

router.beforeEach((to) => {
  if (to.meta.public) {
    if (getToken() && to.path === '/login') {
      return '/home'
    }
    return true
  }
  if (!getToken()) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  return true
})

export default router
