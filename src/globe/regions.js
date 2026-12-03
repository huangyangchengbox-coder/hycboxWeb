/**
 * 首页地球上的「大洲 / 大洋」可点击热点。
 *
 * 坐标直接取 REGION_OUTLINES 的 label（经纬度），和动物世界的园区 id 一一对应，
 * 不需要再维护第二份清单；地球贴图仍使用原始轮廓，不受园区收整影响。
 */
import { REGION_OUTLINES } from '../wildlife/regionShapes.js'

export const GLOBE_REGIONS = Object.entries(REGION_OUTLINES).map(([id, region]) => ({
  id: `region-${id}`,
  habitatId: id,
  name: region.name,
  kind: region.kind,
  lat: region.label[1],
  lng: region.label[0]
}))

/** 锚点 id 用 region- 前缀，和城市热点区分开。 */
export function regionFromAnchorId(id) {
  return id?.startsWith('region-') ? id.slice(7) : null
}
