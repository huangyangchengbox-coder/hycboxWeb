/**
 * 全站动物造型统一出口。
 *
 * 旧的球 / 胶囊 / 圆锥低模设计已弃用，改为 animal_zoo_argon.html 的
 * 方块积木（Box / Voxel Low-Poly）造型，具体实现见 boxCreatures.js。
 * 这里保留历史导出名，ZooScene / WildlifeScene 无需改动即可切换。
 */
import * as THREE from 'three'
import { boxCritter, clearBoxCaches } from './boxCreatures.js'
import { v2InsectCritter } from './insectV2Models.js'
import { v2AnimalCritter, hasEnhancedAnimal } from './animalEnhancements.js'

/** 园区昆虫改用 insect_sonnet_v2.html 的造型：翅脉、条纹、复眼、尾针等细节更清楚。 */
const V2_INSECT_SHAPES = new Set([
  'monarch', 'butterfly', 'bee', 'dragonfly',
  'ladybug', 'beetle', 'stag', 'caterpillar', 'grasshopper', 'ant'
])

/** 场景中按 shape/color/id 生成一只动物（已归一化，底部对齐 y=0）。
 *  @param {number} height 目标高度；默认 2.0，可按真实体型覆盖。
 */
export function critter(shape, color, id = '', height = 2.0) {
  if (V2_INSECT_SHAPES.has(shape)) return v2InsectCritter(shape, color, id, height)
  if (hasEnhancedAnimal(id)) return v2AnimalCritter(shape, color, id, height)
  return boxCritter(shape, color, id, { height })
}

/** 图鉴 / 肖像展台里的放大单品。 */
export function portraitAnimal(animal) {
  const model = V2_INSECT_SHAPES.has(animal.shape)
    ? v2InsectCritter(animal.shape, animal.color, animal.id, 2.3)
    : hasEnhancedAnimal(animal.id)
      ? v2AnimalCritter(animal.shape, animal.color, animal.id, 2.3)
      : boxCritter(animal.shape, animal.color, animal.id, { height: 2.3 })
  model.rotation.y = -0.65
  return model
}

/** 共享几何/材质为全站单例，这里不释放，避免下次进场材质失效。 */
export function clearCreatureCaches() {
  clearBoxCaches()
}

/** 海洋栖息地的气泡粒子（历史能力，保留）。 */
export function bubbleField() {
  const count = 80
  const positions = new Float32Array(count * 3)
  const speeds = new Float32Array(count)
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 10
    positions[i * 3 + 1] = Math.random() * 4
    positions[i * 3 + 2] = (Math.random() - 0.5) * 10
    speeds[i] = 0.15 + Math.random() * 0.35
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  grad.addColorStop(0, 'rgba(255,255,255,0.9)')
  grad.addColorStop(0.45, 'rgba(120,210,210,0.45)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(16, 16, 16, 0, Math.PI * 2)
  ctx.fill()
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.16,
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }))
  points.userData.speeds = speeds
  points.userData.animate = (t, dt) => {
    const arr = geo.attributes.position.array
    for (let i = 0; i < count; i += 1) {
      arr[i * 3 + 1] += speeds[i] * dt
      arr[i * 3] += Math.sin(t + i) * 0.002
      if (arr[i * 3 + 1] > 4.5) arr[i * 3 + 1] = 0
    }
    geo.attributes.position.needsUpdate = true
  }
  return points
}
