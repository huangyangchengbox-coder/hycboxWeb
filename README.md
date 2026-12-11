# hycBoxWeb

hycBox 的前端 Web 项目：一个以「宇宙 → 地球 → 生命 → 知识 → 运动 → 游戏 → 实验室」为主线的交互式 3D 科普站点。

项目使用 Vue 3 + Vite + Vue Router，核心可视化大量基于 Three.js。正式站部署在 `https://hychyr.top/web/`，静态资源目录为服务器上的 `/opt/hycbox-web`。

## 功能概览

- **入口**：星门门户、经典地球、知识穿越机
- **宇宙**：宇宙探索、太阳系漫游、天文三球仪、旋转黑洞
- **生命**：演化长河、微观奇境、动物世界、昆虫世界、昆虫图谱、山村小院、蚂蚁王国、蜂巢、大迁徙
- **知识**：图书文献、数学、化学、光谱、公式像素
- **运动**：运动科学、网球世界、滑板世界、运动数学
- **游戏**：游戏大厅、地形岛、盐线港口
- **实验室**：数学、物理、化学、人体、自然五大学科
- **管理页**：数据驾驶舱、发布管理、首页入口、AI 生图/生视频、城市、摄像头

网球世界目前以「主动画菜单」为默认入口：进入 `/tennis` 后先看到持续运行的 3D 球场动画，点击画面上的反手击球、正手、发球、旋转等动态切入点，进入对应子模块。

## 技术栈

- Vue 3
- Vite 6
- Vue Router 4
- Three.js
- ECharts
- epubjs（在线阅读）
- lil-gui（3D 调试面板）
- SSH2 / 自定义部署脚本（静态资源上传）

## 快速开始

```bash
npm install
npm run dev
```

开发服务器默认端口为 `5173`，站点统一挂在 `/web/` 子路径下：

```text
http://localhost:5173/web/
```

Vite 开发服务器会把 `/api`、`/api-trial` 代理到 `https://hychyr.top`。

## 构建与预览

```bash
npm run build
npm run preview
```

- `npm run build`：先构建 `games/`，再执行 `vite build`
- 产物目录：`dist/`
- 默认 `base` 为 `/web/`，由 `vite.config.js` 中的 `VITE_BASE` 控制
- 预览地址通常为 `http://localhost:4173/web/`

### 其他构建模式

```bash
npm run build:trial
npm run build:v2
```

这些模式读取对应的 `.env.trial` / `.env.v2`，但正式发布目标仍是同一份 `/web/` 目录。

## 部署

正式站静态目录：

```text
服务器: /opt/hycbox-web
线上地址: https://hychyr.top/web/
```

常用命令：

```bash
npm run build
npm run deploy
```

部署脚本 `deploy/deploy-web.cjs` 会按 MD5 对比本地 `dist/` 与远端文件，增量并发上传。默认不删除远端多余文件；如确认需要清理，可追加：

```bash
node deploy/deploy-web.cjs --prune
```

SSH 口令不要写进仓库。可以写入本地文件 `deploy/ssh.local.env`，或通过环境变量提供：

```text
HYC_SSH_HOST
HYC_SSH_PORT
HYC_SSH_USER
HYC_SSH_PASSWORD
HYC_PUBLIC_HOST
HYC_DEPLOY_CONC
```

`HYC_SSH_PASSWORD` 是必填项；其余字段有默认值。

## 环境变量

项目根目录已有 `.env`、`.env.production`、`.env.trial`、`.env.v2`。常见变量：

- `VITE_BASE`：静态资源前缀，默认 `/web/`
- `VITE_ROUTER_BASE`：页面路由 base；资源前缀与页面路径不同时使用
- `BOOK_DIR`：开发服务器书籍文件目录，默认 `D:/play_joy/book`

书籍文件不进仓库。开发模式下 `/book-files/<文件名>` 由 `vite.config.js` 的中间件提供，支持 HTTP Range，便于 PDF 原生查看器按需加载大文件。

## 目录结构

```text
v1/hycBoxWeb/
├─ public/                 静态页、展馆、小游戏等原样复制资源
├─ src/
│  ├─ api/                 前端接口封装
│  ├─ books/               书籍与诗词索引
│  ├─ chem/                化学场景与数据
│  ├─ components/          通用组件
│  ├─ cosmos/              宇宙场景
│  ├─ data/                园区/社区布局数据
│  ├─ games/               小游戏目录数据
│  ├─ globe/               地球、月球、星空、后处理
│  ├─ journey/             知识穿越机场景
│  ├─ lab/                 学科实验室
│  ├─ layouts/             页面布局
│  ├─ life/                演化长河
│  ├─ mathviz/             数学可视化
│  ├─ micro/               微观世界
│  ├─ migration/           动物迁徙
│  ├─ portal/              星门门户场景
│  ├─ router/              路由配置
│  ├─ site/                全站菜单、搜索索引
│  ├─ skateboard/          滑板世界
│  ├─ skywatch/            天文三球仪
│  ├─ sportmath/           运动数学
│  ├─ sports/              运动科学
│  ├─ styles/              全局样式
│  ├─ tennis/              网球世界（含主动画菜单与各子模式）
│  ├─ utils/               工具函数
│  ├─ views/               页面组件
│  ├─ wildlife/            动物、昆虫、蛇与园区场景
│  ├─ App.vue
│  └─ main.js
├─ deploy/                 部署与媒体同步脚本
├─ games/                  独立小游戏源码及构建脚本
├─ vite.config.js
└─ package.json
```

## 新增页面的约定

1. 在 `src/views/` 添加页面组件。
2. 在 `src/router/index.js` 注册路由。
3. 在 `src/site/modules.js` 的 `SITE_MODULES` 中补菜单项，保持门户脚印、模块菜单、搜索索引同步。
4. 如果页面是沉浸式全屏场景，路由 `meta` 通常设置：

```js
meta: { public: true, immersive: true }
```

5. 页面内使用 `WorldMenu` 可复用全站统一返回、模块导航和搜索入口。

## 静态素材与媒体

- `public/`：随构建一起复制到 `dist/`
- 线上动物/昆虫实拍素材：`/media/<分类>/<文件名>`
- 服务器媒体目录：`/opt/hycbox-media/`
- nginx 通过 `alias /opt/hycbox-media/;` 提供 `/media/` 访问

图片文件建议保留本机备份与 SHA256 清单，避免服务器迁移时丢失。

## 常见问题

### 深链打开 404

本地开发或预览请使用带 `/web/` 前缀的地址，例如：

```text
http://localhost:5173/web/tennis
```

项目 `base` 默认为 `/web/`，直接访问 `/tennis` 可能不匹配静态资源路径。

### 构建时 `dist` 清空失败

在某些 Windows 环境下，Vite 清空 `dist/` 可能触发 safe-delete 异常。可先把旧目录移走再构建：

```bash
mv dist dist_old
npm run build
```

确认新构建无误后，再删除 `dist_old`。

### PDF / EPUB 打不开

先检查 `BOOK_DIR` 是否指向正确目录。开发服务器只对该目录提供 `/book-files/`，生产环境需要另行配置静态文件服务。

### 新增菜单后搜索不到

`src/site/searchIndex.js` 会从 `src/site/modules.js` 生成索引。确认新页面已经加入 `SITE_MODULES.children`。
