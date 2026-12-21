# 网球模块优化建议（hycBoxWeb）

涉及范围：
- `hycBoxWeb/src/views/TennisView.vue`
- `hycBoxWeb/src/tennis/`

---

## 一、架构与代码可维护性

### 1. 拆分巨型单文件组件 `TennisView.vue`
- **现状**：`TennisView.vue` 共约 **3643 行**：
  - `<template>`：第 1–969 行（大量 `v-if="modeId === 'lab'"` / `v-else-if` 分支）
  - `<script setup>`：第 970–1953 行
  - `<style scoped>`：第 1954–3643 行
- **修改目标**：
  1. 按子模块拆分为独立面板组件，放在 `src/tennis/panels/`（如 `LabPanel.vue`、`StancePanel.vue`、`FootworkPanel.vue` 等），并把对应 `<style scoped>` 样式一并下沉。
  2. 在 `TennisView.vue` 中通过映射表 + `<component :is="activePanel" />` 动态渲染。
  3. 将 `TennisStage` 生命周期、模式切换、事件绑定抽离为 composable（如 `src/tennis/useTennisStage.js`）。

### 2. 抽取发球模式公共基类
- **现状**：三个发球模式文件体量较大且结构高度相似：
  - `src/tennis/modes/SliceServeMode.js`（635 行）
  - `src/tennis/modes/ServeMode.js`（620 行）
  - `src/tennis/modes/TopspinServeMode.js`（536 行）
- **修改目标**：
  - 抽象 `src/tennis/modes/BaseServeMode.js`，复用场地搭建、发球轨迹渲染、抛球与击球阶段控制等公共逻辑。
  - 各子类仅保留差异化参数、旋转物理与专属视觉效果。

### 3. 清理历史构建产物
- **现状**：`hycBoxWeb/` 下存在多个 `dist-*`、`dist_bak_*` 备份构建目录（如 `dist-audit1`、`dist-big1`、`dist-tennis-audit` 等），影响检索与索引效率。
- **修改目标**：删除无用历史构建目录，并确认 `.gitignore` 忽略 `dist*` 模式。

---

## 二、3D 渲染与性能优化

### 1. `HubMode.js` 几何体与材质复用
- **现状**：`src/tennis/modes/HubMode.js`（946 行）已复用 `GLOBAL_MATS` 并标记 `userData.shared = true`，但 `makeFigure()` 每次创建人偶仍重复 `new THREE.BoxGeometry`、`SphereGeometry`、`TorusGeometry`、`CylinderGeometry`，并重复创建 `shirtMat` 与 `racketMat`。
- **修改目标**：
  1. 将人偶各部位（躯干、头、四肢、球拍框、手柄）几何体抽为模块级共享池，统一标记 `userData.shared = true`（确保不被 `disposeTree` 释放）。
  2. 必要时对 16 块场地的静态重复元素使用 `InstancedMesh` 或合并几何体以降低 Draw Call。

### 2. 阴影渲染与环境贴图释放（`stage.js`）
- **现状**：`src/tennis/stage.js` 开启了 `2048x2048` 阴影贴图（`sun.shadow.camera` 范围为 `[-16, 16]`），`HubMode` 4×4 场地阵列超出阴影范围但所有人偶仍开启了 `castShadow = true`。
- **修改目标**：
  1. 在 `hub` 总览模式下按需关闭 `sun.castShadow` 或禁用小人偶阴影；进入单场地子模式时再开启高质量阴影。
  2. 在 `TennisStage.dispose()` 中确保调用 `this.scene.environment?.dispose()` 释放 `PMREMGenerator` 生成的环境贴图。

### 3. `court.js` 纹理缓存
- **现状**：`netTexture()` 每次调用 `buildCourt()` 都会新建一个 `64×64` 的 `CanvasTexture`。
- **修改目标**：参考 `ball.js` 的做法，对球网纹理做模块级缓存并标记 `userData.shared = true`。

---

## 三、3D 建模与视觉质感优化

### 1. 人物模型（`src/tennis/player.js`）
- **现状**：躯干为 `BoxGeometry`，腿与手臂为断开的 `CylinderGeometry`；缺乏肩/肘/膝/腕球形衔接；左手无 `elbow` 关节。
- **修改目标**：
  1. 在关节处补充 `SphereGeometry` 连接或改用 `CapsuleGeometry` 替代 `CylinderGeometry`，消除动作时的截断感。
  2. 为左手补齐 `elbow` 关节，方便双手反手、抛球等动作自然表达。
  3. 将基础身体部件几何体抽为模块级共享实例。

### 2. 网球建模（`src/tennis/ball.js`）
- **现状**：缝线使用两条交叉 `TorusGeometry(radius * 1.02, radius * 0.038, 10, 48)`，近景不够真实且略微浮出球面；球体材质仅用 `MeshStandardMaterial` + `bumpMap`。
- **修改目标**：
  1. 改用标准网球单条闭合参数曲线 + `TubeGeometry` 生成缝线，半径贴合 `radius * 1.002`。
  2. 球体材质升级为 `MeshPhysicalMaterial`，开启 `sheen`（如 `sheen: 0.6`、`sheenRoughness: 0.85`）以模拟毛毡绒毛的逆光泛白效果。

### 3. 球拍建模（`src/tennis/racket.js`）
- **现状**：拍框为 96 步超椭圆轮廓 × `radial = 8` 截面挤压；拍线为 `LineSegments`（固定 1px 宽）。
- **修改目标**：
  1. 近景特写模式将 `radial` 提升至 `12~16`（远景/总览保持 `6~8` 做 LOD）。
  2. 补充护线管（grommets）环带、喉部（throat）过渡曲面与吸汗带（overgrip）螺旋纹理 `bumpMap`。
  3. 特写模式下可用极细 `CylinderGeometry` / `InstancedMesh` 替代 `LineSegments` 渲染拍线。

### 4. 球场建模（`src/tennis/court.js`）
- **现状**：硬地、红土、草地、地毯均为纯色平面；地面层级通过 `y = -0.05 / -0.03 / 0` 偏移，远视角存在 Z-fighting 风险。
- **修改目标**：
  1. 为四种场地增加轻量程序化 `CanvasTexture`（红土颗粒噪点、硬地细磨砂、草地割草条纹等）+ 轻微 `bumpMap`。
  2. 为球场白线与分层地面开启 `polygonOffset`，避免斜视角/远距离闪烁。

---

## 四、建议执行顺序
1. **阶段一（低风险、立竿见影）**：`court.js` 纹理缓存与 `polygonOffset`、`HubMode.js` 人偶几何体复用、`stage.js` 阴影与环境贴图释放。
2. **阶段二（视觉提升）**：`ball.js` 真实缝线 + `sheen`、`player.js` 关节与左肘补全、`racket.js` 特写精度与细节。
3. **阶段三（架构重构）**：拆分 `TennisView.vue` 面板组件、抽取 `BaseServeMode.js`、清理历史 `dist-*` 目录。

---

## 五、执行状态（2026-12-21）

- 阶段一：已完成。`court.js` 球网纹理缓存 + 四种场地程序化纹理/bump + 白线/网带 `polygonOffset`；`HubMode.js` 人偶/网球/场地几何体与材质池化；`stage.js` Hub 模式关闭阴影贴图（`setShadows`），环境贴图释放已在既有提交完成。
- 阶段二：已完成。`ball.js` 单条闭合缝线 `TubeGeometry` + `MeshPhysicalMaterial` sheen；`player.js` 胶囊体四肢 + 膝/肩/肘/腕关节球 + 左肘关节 + 共享几何体；`racket.js` `detail` LOD（`high`：radial 14、实体拍线 InstancedMesh、护线管、喉部横梁、吸汗带 bumpMap），GearMode / LabMode 已启用 high。
- 阶段三：历史 `dist-*` / `dist_bak_*` 目录已清理，`.gitignore` 合并为 `dist*/`。`BaseServeMode.js` 不再需要：`TopspinServeMode` 已继承 `SliceServeMode`，`ServeMode` 为独立实现，强行抽基类收益低、回归风险高。`TennisView.vue` 面板拆分涉及模板与 1690 行 scoped 样式整体迁移，风险较高，留待单独一轮处理。
- 线上验证：已发布至 https://hychyr.top/web/tennis ，无控制台错误与失败请求（仅有一条 ANGLE 着色器浮点精度 warning，不影响渲染）。
