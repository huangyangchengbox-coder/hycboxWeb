import * as THREE from 'three'
import { BALL, FIXED_DT, stepBall, bounceBall } from './physics.js'
import { netCordHeight, SURFACES } from './court.js'

/**
 * 三种发球的共享关键帧姿态引擎 + 真实空气动力学弹道求解。
 *
 * 坐标口径与 SliceServeMode / TopspinServeMode 一致：参考系中发球者站在
 * z ≈ +11.95 面朝 -z，球网在 z=0；外层 wrapper 旋转 π 映射到项目世界坐标。
 * 击球点由骨架上的 sweetSpot 锚点在击球帧实时采样得到，不再整体平移人物凑球。
 */

export const SERVE_TIMING = {
  release: { topspin: 0.32, flat: 0.32, slice: 0.30 },
  contact: 0.68,
  duration: 2.6,
  trophy: 0.43,
  stageEdges: [0.15, 0.36, 0.55, 0.72, 1.01],
  stageAnchors: [0.05, 0.28, 0.46, 0.68, 0.82]
}

/** @type {{ top spin?: object, flat: object[], slice: object[] }} */
export const SERVE_KEYFRAMES = {
  topspin: [
  { t: 0.0, name: "1. 准备姿势", desc: "侧身站于底线后，采用大陆式握拍。双脚与肩同宽，重心平稳，左手轻托网球与拍颈在身前汇合。", pelvisPos: [0, 0.92, 0], pelvisRot: [0.08, -1.25, 0], waistRot: [0.08, 0, 0], headRot: [0.05, 0.95, 0], lHip: [0.22, 0.1, -0.06], lKnee: [-0.38, 0, 0], lAnkle: [0.16, 0, 0], rHip: [0.15, -0.1, 0.06], rKnee: [-0.28, 0, 0], rAnkle: [0.13, 0, 0], lShoulder: [0.85, 0.2, -0.25], lElbow: [0.95, 0, 0], rShoulder: [0.92, -0.35, 0.22], rElbow: [1.05, 0, 0], rWrist: [0, 0, 0] },
  { t: 0.15, name: "2. 重心后移与引拍启动", desc: "重心顺势移向后脚（右脚），双手同步向下分离：左手准备垂直上抛，右手持拍自然下摆引拍。", pelvisPos: [0.05, 0.88, 0.12], pelvisRot: [0.1, -1.42, 0], waistRot: [0.06, -0.15, -0.08], headRot: [0.12, 1.05, 0], lHip: [0.3, 0.1, -0.08], lKnee: [-0.52, 0, 0], lAnkle: [0.22, 0, 0], rHip: [0.28, -0.1, 0.08], rKnee: [-0.5, 0, 0], rAnkle: [0.22, 0, 0], lShoulder: [0.45, 0.1, -0.1], lElbow: [0.35, 0, 0], rShoulder: [-0.35, -0.2, 0.45], rElbow: [0.55, 0, 0], rWrist: [0, 0, 0] },
  { t: 0.27, name: "3. 上旋抛球出手", desc: "左手平稳向上伸展并将球抛向头顶偏后方（约11-12点偏后位置），同时屈膝蓄力，右臂经后下方画弧上升。", pelvisPos: [0.03, 0.81, 0.08], pelvisRot: [0.06, -1.52, 0], waistRot: [0.05, -0.22, -0.16], headRot: [0.55, 0.9, 0], lHip: [0.48, 0.08, -0.05], lKnee: [-0.82, 0, 0], lAnkle: [0.34, 0, 0], rHip: [0.45, -0.08, 0.05], rKnee: [-0.8, 0, 0], rAnkle: [0.35, 0, 0], lShoulder: [2.35, 0, -0.15], lElbow: [0.12, 0, 0], rShoulder: [-0.25, -0.75, 1.15], rElbow: [1.15, 0, 0], rWrist: [-0.2, 0, 0] },
  { t: 0.43, name: "4. 奖杯姿势 (Trophy Pose)", desc: "双膝深屈蓄满弹性能量，躯干明显向侧后方反弓（类似弓箭拉满），左臂高举追踪来球，右肘抬高与肩平。", pelvisPos: [-0.02, 0.74, 0.02], pelvisRot: [0.02, -1.48, 0], waistRot: [0.22, -0.26, -0.28], headRot: [0.85, 0.55, 0], lHip: [0.65, 0.08, -0.05], lKnee: [-1.12, 0, 0], lAnkle: [0.47, 0, 0], rHip: [0.62, -0.08, 0.06], rKnee: [-1.1, 0, 0], rAnkle: [0.48, 0, 0], lShoulder: [2.85, 0, -0.12], lElbow: [0.08, 0, 0], rShoulder: [-0.15, -1.35, 1.55], rElbow: [1.55, 0, 0], rWrist: [-0.35, 0.2, 0] },
  { t: 0.55, name: "5. 爆发蹬地与深度倒拍", desc: "双腿爆发蹬伸离地，胸廓率先向上打开；右肩强烈外旋使球拍深深“倒”在背后（挠背动作），为向上鞭打蓄势。", pelvisPos: [-0.05, 1.03, -0.12], pelvisRot: [-0.12, -1.05, 0], waistRot: [0.28, -0.15, -0.18], headRot: [0.95, 0.2, 0], lHip: [0.12, 0, -0.04], lKnee: [-0.15, 0, 0], lAnkle: [-0.25, 0, 0], rHip: [0.1, 0, 0.04], rKnee: [-0.18, 0, 0], rAnkle: [-0.25, 0, 0], lShoulder: [1.2, 0.4, 0.25], lElbow: [1.15, 0, 0], rShoulder: [-0.105, -1.325, 2.595], rElbow: [0.145, -0.1, 1.095], rWrist: [-0.245, 0.115, 0.285] },
  { t: 0.63, name: "6. 由下向上加速刷球前夕", desc: "身体腾空至最高点，左手收抱腹前以制动躯干旋转；拍头从最低点陡峭地由下向上、由左向右加速挥起。", pelvisPos: [-0.07, 1.15, -0.22], pelvisRot: [-0.1, -0.62, 0], waistRot: [0.08, 0.12, -0.12], headRot: [0.88, 0.08, 0], lHip: [0.08, 0, -0.04], lKnee: [-0.12, 0, 0], lAnkle: [-0.2, 0, 0], rHip: [-0.15, 0, 0.04], rKnee: [-0.22, 0, 0], rAnkle: [-0.18, 0, 0], lShoulder: [0.75, 0.65, 0.35], lElbow: [1.55, 0, 0], rShoulder: [-0.125, -1.255, 2.64], rElbow: [0.05, -0.1, 1.165], rWrist: [-0.23, 0.095, 0.315] },
  { t: 0.68, name: "7. 上旋击球点 (7→1点方向刷球)", desc: "关键击球瞬间！跳至最高点，拍面在头顶偏后上方以陡峭轨迹向上向右（7点→1点方向）猛烈摩擦球背，并配合前臂内旋产生强烈上旋！", pelvisPos: [-0.08, 1.3, -0.18], pelvisRot: [0.01, -0.285, 0], waistRot: [-0.08, 0.22, -0.16], headRot: [0.78, 0, 0], lHip: [0.12, 0, -0.04], lKnee: [-0.16, 0, 0], lAnkle: [-0.15, 0, 0], rHip: [-0.25, 0, 0.06], rKnee: [-0.3, 0, 0], rAnkle: [-0.12, 0, 0], lShoulder: [0.65, 0.7, 0.3], lElbow: [1.65, 0, 0], rShoulder: [-0.14, -0.91, 3.115], rElbow: [-0.215, 0.195, 0.5], rWrist: [-0.4, 0.31, 0.1] },
  { t: 0.78, name: "8. 前臂内旋与高随挥", desc: "击球后手臂继续向上向前内旋（Pronation），上旋发球挥拍轨迹偏高、偏身体右侧结束较多，随后自然向左侧收拍。", pelvisPos: [-0.1, 1.02, -0.38], pelvisRot: [0.05, 0.05, 0], waistRot: [0.15, 0.25, 0.08], headRot: [0.15, 0, 0], lHip: [0.35, 0, -0.04], lKnee: [-0.45, 0, 0], lAnkle: [0.1, 0, 0], rHip: [-0.45, 0, 0.1], rKnee: [-0.55, 0, 0], rAnkle: [0.1, 0, 0], lShoulder: [0.45, 0.4, 0.15], lElbow: [1.2, 0, 0], rShoulder: [-0.05, -0.75, 3.095], rElbow: [-0.06, 0.33, 0.62], rWrist: [-0.34, 0.32, 0.145] },
  { t: 0.9, name: "9. 场内落地缓冲", desc: "左脚率先踏入场内落地缓冲，右腿向后抬起维持前后平衡，球拍顺势挥至身体左前方完成随挥。", pelvisPos: [-0.12, 0.86, -0.45], pelvisRot: [0.12, 0.15, 0], waistRot: [0.22, 0.18, 0.12], headRot: [0.05, -0.05, 0], lHip: [0.55, 0, -0.04], lKnee: [-0.88, 0, 0], lAnkle: [0.33, 0, 0], rHip: [-0.55, 0, 0.08], rKnee: [-0.65, 0, 0], rAnkle: [0.15, 0, 0], lShoulder: [0.35, 0.2, -0.1], lElbow: [0.85, 0, 0], rShoulder: [0.95, 0.85, -0.55], rElbow: [0.95, 0.65, 0], rWrist: [0.15, 0.35, 0] },
  { t: 1.0, name: "10. 回位准备分腿垫步", desc: "发球完整周期结束，重心迅速恢复稳定，准备迎击对方接发球。", pelvisPos: [-0.12, 0.91, -0.42], pelvisRot: [0.08, 0.12, 0], waistRot: [0.12, 0.05, 0], headRot: [0, 0, 0], lHip: [0.28, 0.05, -0.05], lKnee: [-0.48, 0, 0], lAnkle: [0.2, 0, 0], rHip: [0.22, -0.05, 0.05], rKnee: [-0.38, 0, 0], rAnkle: [0.16, 0, 0], lShoulder: [0.75, 0.15, -0.2], lElbow: [1.05, 0, 0], rShoulder: [0.75, -0.15, 0.2], rElbow: [1.05, 0, 0], rWrist: [0, 0, 0] }
],
  flat: [
  { t: 0.0, name: "1. 准备姿势", desc: "侧身站于底线后，采用大陆式握拍。双脚与肩同宽，重心平稳，左手轻托网球与拍颈在身前汇合。", pelvisPos: [0, 0.92, 0], pelvisRot: [0.08, -1.25, 0], waistRot: [0.08, 0, 0], headRot: [0.05, 0.95, 0], lHip: [0.22, 0.1, -0.06], lKnee: [-0.38, 0, 0], lAnkle: [0.16, 0, 0], rHip: [0.15, -0.1, 0.06], rKnee: [-0.28, 0, 0], rAnkle: [0.13, 0, 0], lShoulder: [0.85, 0.2, -0.25], lElbow: [0.95, 0, 0], rShoulder: [0.92, -0.35, 0.22], rElbow: [1.05, 0, 0], rWrist: [0, 0, 0] },
  { t: 0.15, name: "2. 重心后移与引拍启动", desc: "重心移向后脚（右脚），双手同步向下分离：左手准备将球抛向头顶偏前右方，右手持拍下摆引拍。", pelvisPos: [0.05, 0.88, 0.12], pelvisRot: [0.1, -1.42, 0], waistRot: [0.06, -0.15, -0.08], headRot: [0.12, 1.05, 0], lHip: [0.3, 0.1, -0.08], lKnee: [-0.52, 0, 0], lAnkle: [0.22, 0, 0], rHip: [0.28, -0.1, 0.08], rKnee: [-0.5, 0, 0], rAnkle: [0.22, 0, 0], lShoulder: [0.45, 0.1, -0.1], lElbow: [0.35, 0, 0], rShoulder: [-0.35, -0.2, 0.45], rElbow: [0.55, 0, 0], rWrist: [0, 0, 0] },
  { t: 0.27, name: "3. 抛球出手", desc: "左手平稳向上伸展，将球抛至头顶略靠前、偏右的位置；同时屈膝蓄力，右臂经后下方画弧上升。", pelvisPos: [0.03, 0.81, 0.08], pelvisRot: [0.06, -1.52, 0], waistRot: [0.05, -0.22, -0.16], headRot: [0.55, 0.9, 0], lHip: [0.48, 0.08, -0.05], lKnee: [-0.82, 0, 0], lAnkle: [0.34, 0, 0], rHip: [0.45, -0.08, 0.05], rKnee: [-0.8, 0, 0], rAnkle: [0.35, 0, 0], lShoulder: [2.35, 0, -0.15], lElbow: [0.12, 0, 0], rShoulder: [-0.25, -0.75, 1.15], rElbow: [1.15, 0, 0], rWrist: [-0.2, 0, 0] },
  { t: 0.43, name: "4. 奖杯姿势 (Trophy Pose)", desc: "双膝深屈蓄满弹性能量，躯干向侧后方反弓，左臂高举追踪来球，右肘抬高、拍头置于背后。", pelvisPos: [-0.02, 0.74, 0.02], pelvisRot: [0.02, -1.48, 0], waistRot: [0.22, -0.26, -0.28], headRot: [0.85, 0.55, 0], lHip: [0.65, 0.08, -0.05], lKnee: [-1.12, 0, 0], lAnkle: [0.47, 0, 0], rHip: [0.62, -0.08, 0.06], rKnee: [-1.1, 0, 0], rAnkle: [0.48, 0, 0], lShoulder: [2.85, 0, -0.12], lElbow: [0.08, 0, 0], rShoulder: [-0.15, -1.35, 1.55], rElbow: [1.55, 0, 0], rWrist: [-0.35, 0.2, 0] },
  { t: 0.55, name: "5. 爆发蹬地与挥拍加速", desc: "双腿爆发蹬伸离地，胸廓率先打开，肩髋依次向前转动，前臂与手腕加速把拍头送向来球。", pelvisPos: [-0.05, 1.03, -0.12], pelvisRot: [-0.12, -1.05, 0], waistRot: [0.28, -0.15, -0.18], headRot: [0.95, 0.2, 0], lHip: [0.12, 0, -0.04], lKnee: [-0.15, 0, 0], lAnkle: [-0.25, 0, 0], rHip: [0.1, 0, 0.04], rKnee: [-0.18, 0, 0], rAnkle: [-0.25, 0, 0], lShoulder: [1.2, 0.4, 0.25], lElbow: [1.15, 0, 0], rShoulder: [0.345, -1.295, 2.57], rElbow: [0.15, -0.1, 1.19], rWrist: [0.025, -0.035, 0.335] },
  { t: 0.63, name: "6. 直线加速击球前夕", desc: "身体腾空至最高点，拍面正对来球，拍头沿前上方近直线轨迹全速冲向球心，几乎不做摩擦。", pelvisPos: [-0.07, 1.15, -0.22], pelvisRot: [-0.1, -0.62, 0], waistRot: [0.08, 0.12, -0.12], headRot: [0.88, 0.08, 0], lHip: [0.08, 0, -0.04], lKnee: [-0.12, 0, 0], lAnkle: [-0.2, 0, 0], rHip: [-0.15, 0, 0.04], rKnee: [-0.22, 0, 0], rAnkle: [-0.18, 0, 0], lShoulder: [0.75, 0.65, 0.35], lElbow: [1.55, 0, 0], rShoulder: [0.375, -1.295, 2.565], rElbow: [0.15, -0.1, 1.19], rWrist: [0.04, -0.03, 0.34] },
  { t: 0.68, name: "7. 平击击球点 (撞击球心)", desc: "关键击球瞬间！在头顶前上方用拍面中心穿透球心直接撞击，旋转极低，把全部力量转化为最高球速。", pelvisPos: [-0.08, 1.3, -0.22], pelvisRot: [0.01, -0.135, 0], waistRot: [-0.08, 0.245, -0.16], headRot: [0.78, 0, 0], lHip: [0.12, 0, -0.04], lKnee: [-0.16, 0, 0], lAnkle: [-0.15, 0, 0], rHip: [-0.25, 0, 0.06], rKnee: [-0.3, 0, 0], rAnkle: [-0.12, 0, 0], lShoulder: [0.65, 0.7, 0.3], lElbow: [1.65, 0, 0], rShoulder: [0.26, -1.06, 3.09], rElbow: [-0.19, 0.17, 0.5], rWrist: [-0.475, 0.285, 0.075] },
  { t: 0.78, name: "8. 前臂内旋与随挥", desc: "击球后手臂继续向前内旋，拍头顺势向右前下方伸展，再自然挥向身体左下方完成随挥。", pelvisPos: [-0.1, 1.02, -0.38], pelvisRot: [0.05, 0.05, 0], waistRot: [0.15, 0.25, 0.08], headRot: [0.15, 0, 0], lHip: [0.35, 0, -0.04], lKnee: [-0.45, 0, 0], lAnkle: [0.1, 0, 0], rHip: [-0.45, 0, 0.1], rKnee: [-0.55, 0, 0], rAnkle: [0.1, 0, 0], lShoulder: [0.45, 0.4, 0.15], lElbow: [1.2, 0, 0], rShoulder: [0.4, -0.955, 3.115], rElbow: [0.24, 0.31, 0.32], rWrist: [0.07, 0.225, -0.055] },
  { t: 0.9, name: "9. 场内落地缓冲", desc: "左脚率先踏入场内缓冲，右腿向后抬起维持平衡；平击球低平前冲、过网余量小、落地后快速滑行。", pelvisPos: [-0.12, 0.86, -0.45], pelvisRot: [0.12, 0.15, 0], waistRot: [0.22, 0.18, 0.12], headRot: [0.05, -0.05, 0], lHip: [0.55, 0, -0.04], lKnee: [-0.88, 0, 0], lAnkle: [0.33, 0, 0], rHip: [-0.55, 0, 0.08], rKnee: [-0.65, 0, 0], rAnkle: [0.15, 0, 0], lShoulder: [0.35, 0.2, -0.1], lElbow: [0.85, 0, 0], rShoulder: [0.95, 0.85, -0.55], rElbow: [0.95, 0.65, 0], rWrist: [0.15, 0.35, 0] },
  { t: 1.0, name: "10. 回位准备分腿垫步", desc: "发球完整周期结束，重心迅速恢复稳定，准备迎击对方接发球。", pelvisPos: [-0.12, 0.91, -0.42], pelvisRot: [0.08, 0.12, 0], waistRot: [0.12, 0.05, 0], headRot: [0, 0, 0], lHip: [0.28, 0.05, -0.05], lKnee: [-0.48, 0, 0], lAnkle: [0.2, 0, 0], rHip: [0.22, -0.05, 0.05], rKnee: [-0.38, 0, 0], rAnkle: [0.16, 0, 0], lShoulder: [0.75, 0.15, -0.2], lElbow: [1.05, 0, 0], rShoulder: [0.75, -0.15, 0.2], rElbow: [1.05, 0, 0], rWrist: [0, 0, 0] }
],
  slice: [
  { t: 0.0, name: "1. 准备姿势", desc: "侧身角度比平击更大，采用大陆式握拍。左手托球与拍头轻靠身前，为向外侧切削留出空间。", pelvisPos: [0, 0.92, 0], pelvisRot: [0.08, -1.25, 0], waistRot: [0.08, 0, 0], headRot: [0.05, 0.95, 0], lHip: [0.22, 0.1, -0.06], lKnee: [-0.38, 0, 0], lAnkle: [0.16, 0, 0], rHip: [0.15, -0.1, 0.06], rKnee: [-0.28, 0, 0], rAnkle: [0.13, 0, 0], lShoulder: [0.85, 0.2, -0.25], lElbow: [0.95, 0, 0], rShoulder: [0.92, -0.35, 0.22], rElbow: [1.05, 0, 0], rWrist: [0, 0, 0] },
  { t: 0.15, name: "2. 重心后移与引拍启动", desc: "重心移向后脚，双手分离：左手准备把球抛向身体右上方，右手持拍向右侧后方拉开引拍。", pelvisPos: [0.05, 0.88, 0.12], pelvisRot: [0.1, -1.42, 0], waistRot: [0.06, -0.15, -0.08], headRot: [0.12, 1.05, 0], lHip: [0.3, 0.1, -0.08], lKnee: [-0.52, 0, 0], lAnkle: [0.22, 0, 0], rHip: [0.28, -0.1, 0.08], rKnee: [-0.5, 0, 0], rAnkle: [0.22, 0, 0], lShoulder: [0.45, 0.1, -0.1], lElbow: [0.35, 0, 0], rShoulder: [-0.35, -0.2, 0.45], rElbow: [0.55, 0, 0], rWrist: [0, 0, 0] },
  { t: 0.27, name: "3. 抛球出手", desc: "左手将球抛向头顶右侧约 40–50 cm 处（右手持拍者），屈膝蓄力，右臂由后侧向外上方展开。", pelvisPos: [0.03, 0.81, 0.08], pelvisRot: [0.06, -1.52, 0], waistRot: [0.05, -0.22, -0.16], headRot: [0.55, 0.9, 0], lHip: [0.48, 0.08, -0.05], lKnee: [-0.82, 0, 0], lAnkle: [0.34, 0, 0], rHip: [0.45, -0.08, 0.05], rKnee: [-0.8, 0, 0], rAnkle: [0.35, 0, 0], lShoulder: [2.35, 0, -0.15], lElbow: [0.12, 0, 0], rShoulder: [-0.25, -0.75, 1.15], rElbow: [1.15, 0, 0], rWrist: [-0.2, 0, 0] },
  { t: 0.43, name: "4. 奖杯姿势 (Trophy Pose)", desc: "双膝深屈，躯干明显向侧后方扭转，左臂高举追踪来球，右肩外旋、拍头沉在右后下方。", pelvisPos: [-0.02, 0.74, 0.02], pelvisRot: [0.02, -1.48, 0], waistRot: [0.22, -0.26, -0.28], headRot: [0.85, 0.55, 0], lHip: [0.65, 0.08, -0.05], lKnee: [-1.12, 0, 0], lAnkle: [0.47, 0, 0], rHip: [0.62, -0.08, 0.06], rKnee: [-1.1, 0, 0], rAnkle: [0.48, 0, 0], lShoulder: [2.85, 0, -0.12], lElbow: [0.08, 0, 0], rShoulder: [-0.15, -1.35, 1.55], rElbow: [1.55, 0, 0], rWrist: [-0.35, 0.2, 0] },
  { t: 0.55, name: "5. 爆发蹬地与侧向加速", desc: "双腿蹬伸离地，身体由侧后向前转动，右臂由外向内横扫，拍面侧倾切入球的外侧。", pelvisPos: [-0.05, 1.03, -0.12], pelvisRot: [-0.12, -1.05, 0], waistRot: [0.28, -0.15, -0.18], headRot: [0.95, 0.2, 0], lHip: [0.12, 0, -0.04], lKnee: [-0.15, 0, 0], lAnkle: [-0.25, 0, 0], rHip: [0.1, 0, 0.04], rKnee: [-0.18, 0, 0], rAnkle: [-0.25, 0, 0], lShoulder: [1.2, 0.4, 0.25], lElbow: [1.15, 0, 0], rShoulder: [0.345, -1.41, 2.615], rElbow: [0.125, -0.05, 1.015], rWrist: [0.24, -0.16, 0.41] },
  { t: 0.63, name: "6. 切削加速前夕", desc: "腾空至最高点，拍头从身体右外侧沿斜向弧线加速，准备由左向右刷过球的右上方。", pelvisPos: [-0.07, 1.15, -0.22], pelvisRot: [-0.1, -0.62, 0], waistRot: [0.08, 0.12, -0.12], headRot: [0.88, 0.08, 0], lHip: [0.08, 0, -0.04], lKnee: [-0.12, 0, 0], lAnkle: [-0.2, 0, 0], rHip: [-0.15, 0, 0.04], rKnee: [-0.22, 0, 0], rAnkle: [-0.18, 0, 0], lShoulder: [0.75, 0.65, 0.35], lElbow: [1.55, 0, 0], rShoulder: [0.375, -1.41, 2.61], rElbow: [0.12, -0.05, 1.015], rWrist: [0.255, -0.18, 0.415] },
  { t: 0.68, name: "7. 切削击球点 (9→3 点侧刷)", desc: "关键击球瞬间！在头顶偏右上方以侧倾拍面由左向右擦刷球的右外侧，产生强侧旋：球在空中向左拐弯，落地后低平向外滑走。", pelvisPos: [-0.08, 1.28, -0.18], pelvisRot: [0.01, -0.285, 0], waistRot: [-0.08, 0.22, -0.16], headRot: [0.78, 0, 0], lHip: [0.12, 0, -0.04], lKnee: [-0.16, 0, 0], lAnkle: [-0.15, 0, 0], rHip: [-0.25, 0, 0.06], rKnee: [-0.3, 0, 0], rAnkle: [-0.12, 0, 0], lShoulder: [0.65, 0.7, 0.3], lElbow: [1.65, 0, 0], rShoulder: [0.26, -1.315, 2.935], rElbow: [-0.31, 0.05, 0.43], rWrist: [-0.325, 0.21, 0.1] },
  { t: 0.78, name: "8. 前臂内旋与随挥", desc: "击球后手臂继续向左前方横扫内旋，拍头自然挥落至身体左侧，完成侧旋切削随挥。", pelvisPos: [-0.1, 1.02, -0.38], pelvisRot: [0.05, 0.05, 0], waistRot: [0.15, 0.25, 0.08], headRot: [0.15, 0, 0], lHip: [0.35, 0, -0.04], lKnee: [-0.45, 0, 0], lAnkle: [0.1, 0, 0], rHip: [-0.45, 0, 0.1], rKnee: [-0.55, 0, 0], rAnkle: [0.1, 0, 0], lShoulder: [0.45, 0.4, 0.15], lElbow: [1.2, 0, 0], rShoulder: [0.34, -1.195, 2.965], rElbow: [0.185, 0.185, 0.27], rWrist: [0.405, 0.13, 0] },
  { t: 0.9, name: "9. 场内落地缓冲", desc: "左脚率先踏入场内缓冲，右腿后抬维持平衡；侧旋球弹跳低且继续向外滑行，把接发球员拉出场地。", pelvisPos: [-0.12, 0.86, -0.45], pelvisRot: [0.12, 0.15, 0], waistRot: [0.22, 0.18, 0.12], headRot: [0.05, -0.05, 0], lHip: [0.55, 0, -0.04], lKnee: [-0.88, 0, 0], lAnkle: [0.33, 0, 0], rHip: [-0.55, 0, 0.08], rKnee: [-0.65, 0, 0], rAnkle: [0.15, 0, 0], lShoulder: [0.35, 0.2, -0.1], lElbow: [0.85, 0, 0], rShoulder: [0.95, 0.85, -0.55], rElbow: [0.95, 0.65, 0], rWrist: [0.15, 0.35, 0] },
  { t: 1.0, name: "10. 回位准备分腿垫步", desc: "发球完整周期结束，重心迅速恢复稳定，准备迎击对方接发球。", pelvisPos: [-0.12, 0.91, -0.42], pelvisRot: [0.08, 0.12, 0], waistRot: [0.12, 0.05, 0], headRot: [0, 0, 0], lHip: [0.28, 0.05, -0.05], lKnee: [-0.48, 0, 0], lAnkle: [0.2, 0, 0], rHip: [0.22, -0.05, 0.05], rKnee: [-0.38, 0, 0], rAnkle: [0.16, 0, 0], lShoulder: [0.75, 0.15, -0.2], lElbow: [1.05, 0, 0], rShoulder: [0.75, -0.15, 0.2], rElbow: [1.05, 0, 0], rWrist: [0, 0, 0] }
]
}

// 参考系（球飞向 -z）中的旋转角速度 rad/s：上旋 ωx<0 使马格努斯力向下，
// 右手切削 ωy>0 使球向发球者左侧（-x）拐弯；平击仅带微量上旋。
const SPIN_RAD = {
  slice: { x: -110, y: 190, z: 0 },
  flat: { x: -40, y: 0, z: 0 },
  topspin: { x: -185, y: 0, z: 0 }
}
const NET_CLEAR = { slice: 0.32, flat: 0.35, topspin: 0.55 }
const FLIGHT_TAU = { slice: 0.55, flat: 0.46, topspin: 0.62 }
const GRAVITY = 9.81

export function lerp(a, b, t) {
  return a + (b - a) * t
}

export function smoothstep01(x) {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}

/** 构建发球专用解剖学骨架（踝/脚、腰、头、双肩肘腕、球拍甜点锚点）。 */
export function createServeRig() {
  const disposables = []
  const track = (item) => { disposables.push(item); return item }
  const std = (color, opts = {}) => track(new THREE.MeshStandardMaterial({ color, ...opts }))
  const basic = (color, opts = {}) => track(new THREE.MeshBasicMaterial({ color, ...opts }))

  const skinMat = std(0xf1c27d, { roughness: 0.55 })
  const jerseyMat = std(0x0284c7, { roughness: 0.5 })
  const shortsMat = std(0x0f172a, { roughness: 0.65 })
  const shoeMat = std(0xccff00, { roughness: 0.4 })
  const hairMat = std(0x1e293b, { roughness: 0.8 })
  const bandMat = std(0xf8fafc, { roughness: 0.5 })
  const gripMat = std(0x0f172a, { roughness: 0.8 })
  const frameMat = std(0xf43f5e, { metalness: 0.4, roughness: 0.3 })
  const accentMat = std(0x1e293b, { metalness: 0.3, roughness: 0.4 })

  const makeLimb = (len, rTop, rBot, mat) => {
    const g = new THREE.Group()
    const cyl = new THREE.Mesh(track(new THREE.CylinderGeometry(rTop, rBot, len, 14)), mat)
    cyl.position.y = -len / 2
    cyl.castShadow = true
    g.add(cyl)
    const joint = new THREE.Mesh(track(new THREE.SphereGeometry(rTop * 1.03, 12, 12)), mat)
    joint.castShadow = true
    g.add(joint)
    return g
  }

  const root = new THREE.Group()
  const pelvis = new THREE.Group()
  pelvis.rotation.order = 'YXZ'
  pelvis.position.set(0, 0.94, 0)
  root.add(pelvis)
  const pelvisMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.14, 0.18)), shortsMat)
  pelvisMesh.castShadow = true
  pelvis.add(pelvisMesh)

  const waist = new THREE.Group()
  waist.rotation.order = 'YXZ'
  waist.position.set(0, 0.07, 0)
  pelvis.add(waist)
  const torsoMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.175, 0.135, 0.42, 16)), jerseyMat)
  torsoMesh.position.y = 0.22
  torsoMesh.scale.set(1.12, 1, 0.72)
  torsoMesh.castShadow = true
  waist.add(torsoMesh)

  const chest = new THREE.Group()
  chest.position.set(0, 0.42, 0)
  waist.add(chest)
  const neck = new THREE.Group()
  neck.rotation.order = 'YXZ'
  neck.position.set(0, 0.03, 0)
  chest.add(neck)
  const neckCyl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.055, 0.1, 12)), skinMat)
  neckCyl.position.y = 0.05
  neckCyl.castShadow = true
  neck.add(neckCyl)

  const head = new THREE.Group()
  head.rotation.order = 'YXZ'
  head.position.set(0, 0.17, 0)
  neck.add(head)
  const headMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.105, 18, 18)), skinMat)
  headMesh.scale.set(0.92, 1.08, 0.98)
  headMesh.castShadow = true
  head.add(headMesh)
  const capDome = new THREE.Mesh(track(new THREE.SphereGeometry(0.108, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)), bandMat)
  capDome.position.y = 0.015
  head.add(capDome)
  const capBrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.015, 0.11)), bandMat)
  capBrim.position.set(0, 0.025, -0.11)
  capBrim.rotation.x = 0.12
  head.add(capBrim)
  const hairBack = new THREE.Mesh(track(new THREE.SphereGeometry(0.098, 12, 12)), hairMat)
  hairBack.position.set(0, 0, 0.02)
  head.add(hairBack)

  const makeLeg = (side) => {
    const hip = new THREE.Group()
    hip.rotation.order = 'YXZ'
    hip.position.set(0.10 * side, -0.05, 0)
    pelvis.add(hip)
    hip.add(makeLimb(0.43, 0.075, 0.058, shortsMat))
    const knee = new THREE.Group()
    knee.position.set(0, -0.43, 0)
    hip.add(knee)
    knee.add(makeLimb(0.42, 0.055, 0.038, skinMat))
    const ankle = new THREE.Group()
    ankle.position.set(0, -0.42, 0)
    knee.add(ankle)
    const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.095, 0.06, 0.23)), shoeMat)
    foot.position.set(0, -0.02, -0.055)
    foot.castShadow = true
    ankle.add(foot)
    return { hip, knee, ankle }
  }
  const L = makeLeg(-1)
  const R = makeLeg(1)

  const makeArm = (side) => {
    const shoulder = new THREE.Group()
    shoulder.rotation.order = 'ZXY'
    shoulder.position.set(0.21 * side, -0.02, 0)
    chest.add(shoulder)
    shoulder.add(makeLimb(0.28, 0.05, 0.042, skinMat))
    const elbow = new THREE.Group()
    elbow.rotation.order = 'YXZ'
    elbow.position.set(0, -0.28, 0)
    shoulder.add(elbow)
    elbow.add(makeLimb(0.26, 0.04, 0.032, skinMat))
    const wrist = new THREE.Group()
    wrist.rotation.order = 'YXZ'
    wrist.position.set(0, -0.26, 0)
    elbow.add(wrist)
    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 10, 10)), skinMat)
    hand.scale.set(0.85, 1.2, 0.65)
    hand.position.y = -0.03
    wrist.add(hand)
    return { shoulder, elbow, wrist }
  }
  const LA = makeArm(-1)
  const RA = makeArm(1)
  const wristband = new THREE.Mesh(track(new THREE.CylinderGeometry(0.037, 0.036, 0.06, 12)), bandMat)
  wristband.position.y = -0.22
  RA.elbow.add(wristband)

  const racketGroup = new THREE.Group()
  racketGroup.position.set(0, -0.04, 0)
  racketGroup.rotation.order = 'YXZ'
  racketGroup.rotation.set(0.95, 0.35, 0)
  RA.wrist.add(racketGroup)
  const handle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.017, 0.019, 0.21, 10)), gripMat)
  handle.position.y = -0.07
  handle.castShadow = true
  racketGroup.add(handle)
  for (const side of [-1, 1]) {
    const throat = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.01, 0.14, 8)), accentMat)
    throat.position.set(0.038 * side, -0.23, 0)
    throat.rotation.z = -0.42 * side
    racketGroup.add(throat)
  }
  const hoop = new THREE.Mesh(track(new THREE.TorusGeometry(0.132, 0.011, 10, 32)), frameMat)
  hoop.scale.set(0.92, 1.24, 1)
  hoop.position.y = -0.44
  hoop.castShadow = true
  racketGroup.add(hoop)

  const strCanvas = document.createElement('canvas')
  strCanvas.width = 128
  strCanvas.height = 128
  const sctx = strCanvas.getContext('2d')
  sctx.strokeStyle = 'rgba(248, 250, 252, 0.72)'
  sctx.lineWidth = 2
  for (let i = 0; i <= 128; i += 8) {
    sctx.beginPath(); sctx.moveTo(i, 0); sctx.lineTo(i, 128); sctx.stroke()
    sctx.beginPath(); sctx.moveTo(0, i); sctx.lineTo(128, i); sctx.stroke()
  }
  const strTex = track(new THREE.CanvasTexture(strCanvas))
  const stringMat = basic(0x38bdf8, { map: strTex, transparent: true, side: THREE.DoubleSide })
  const stringBed = new THREE.Mesh(track(new THREE.CircleGeometry(0.128, 28)), stringMat)
  stringBed.scale.set(0.92, 1.24, 1)
  stringBed.position.y = -0.44
  racketGroup.add(stringBed)

  const sweetSpot = new THREE.Object3D()
  sweetSpot.position.set(0, -0.44, 0)
  racketGroup.add(sweetSpot)
  const tipMarker = new THREE.Object3D()
  tipMarker.position.set(0, -0.58, 0)
  racketGroup.add(tipMarker)
  const throatMarker = new THREE.Object3D()
  throatMarker.position.set(0, -0.26, 0)
  racketGroup.add(throatMarker)
  const tossHandAnchor = new THREE.Object3D()
  tossHandAnchor.position.set(0, -0.05, -0.03)
  LA.wrist.add(tossHandAnchor)

  return {
    root, pelvis, waist, chest, neck, head,
    lHip: L.hip, lKnee: L.knee, lAnkle: L.ankle,
    rHip: R.hip, rKnee: R.knee, rAnkle: R.ankle,
    lShoulder: LA.shoulder, lElbow: LA.elbow, lWrist: LA.wrist,
    rShoulder: RA.shoulder, rElbow: RA.elbow, rWrist: RA.wrist,
    racketGroup, sweetSpot, tipMarker, throatMarker, tossHandAnchor, stringMat,
    dispose() {
      disposables.forEach((d) => d.dispose())
      root.removeFromParent()
    }
  }
}

/** 用 10 关键帧 + smoothstep 插值驱动全部关节，返回当前帧区间。 */
export function applyServePose(rig, frames, t) {
  const u = Math.max(0, Math.min(1, t))
  let i = 0
  while (i < frames.length - 2 && u > frames[i + 1].t) i += 1
  const k0 = frames[i]
  const k1 = frames[i + 1]
  const k = smoothstep01((u - k0.t) / Math.max(1e-4, k1.t - k0.t))
  const vecProps = ['pelvisPos']
  const rotProps = [
    'pelvisRot', 'waistRot', 'headRot', 'lHip', 'lKnee', 'lAnkle',
    'rHip', 'rKnee', 'rAnkle', 'lShoulder', 'rShoulder', 'rElbow', 'rWrist'
  ]
  for (const prop of vecProps) {
    rig.pelvis.position.set(
      lerp(k0[prop][0], k1[prop][0], k),
      lerp(k0[prop][1], k1[prop][1], k),
      lerp(k0[prop][2], k1[prop][2], k)
    )
  }
  for (const prop of rotProps) {
    const key = prop === 'pelvisRot' ? 'pelvis' : prop === 'waistRot' ? 'waist' : prop === 'headRot' ? 'head' : prop
    rig[key].rotation.set(
      lerp(k0[prop][0], k1[prop][0], k),
      lerp(k0[prop][1], k1[prop][1], k),
      lerp(k0[prop][2], k1[prop][2], k)
    )
  }
  rig.lElbow.rotation.x = lerp(k0.lElbow[0], k1.lElbow[0], k)
  rig.root.updateMatrixWorld(true)
  return { k0, k1 }
}

export function placeServeRig(rig, rootX, handSign, rootZ = 11.95) {
  rig.root.position.set(rootX, 0, rootZ)
  rig.root.scale.x = handSign
  rig.root.updateMatrixWorld(true)
}

/** 取锚点在指定父容器（通常是 wrapper）局部坐标系中的位置。 */
export function anchorInParent(rig, anchor, parent) {
  rig.root.updateMatrixWorld(true)
  parent.updateMatrixWorld(true)
  const v = new THREE.Vector3()
  rig[anchor].getWorldPosition(v)
  parent.worldToLocal(v)
  return v
}

function parentAnchor(rig, frames, t, anchor, parent) {
  applyServePose(rig, frames, t)
  return anchorInParent(rig, anchor, parent)
}

/** 采样三种发球的抛球出手点与拍面甜点击球点（wrapper 参考系坐标）。 */
export function computeServeAnchors(rig, rootX, handSign, parent = rig.root.parent) {
  placeServeRig(rig, rootX, handSign)
  const out = {}
  for (const kind of ['topspin', 'flat', 'slice']) {
    const frames = SERVE_KEYFRAMES[kind]
    out[kind] = {
      releasePos: parentAnchor(rig, frames, SERVE_TIMING.release[kind], 'tossHandAnchor', parent),
      contactPos: parentAnchor(rig, frames, SERVE_TIMING.contact, 'sweetSpot', parent)
    }
  }
  return out
}

function simulateServe(from, velocity, spin, surface, maxAfter = 0.42) {
  const pos = new THREE.Vector3(from.x, from.y, from.z)
  const vel = velocity.clone()
  const w = spin.clone()
  const points = [{ x: pos.x, y: pos.y, z: pos.z, t: 0 }]
  let t = 0
  let net = null
  let land = null
  for (let i = 0; i < 720 && t < 3; i += 1) {
    const prevX = pos.x, prevY = pos.y, prevZ = pos.z
    stepBall(pos, vel, w, FIXED_DT)
    t += FIXED_DT
    if (!net && prevZ > 0 && pos.z <= 0) {
      const k = prevZ / (prevZ - pos.z)
      net = {
        x: lerp(prevX, pos.x, k),
        y: lerp(prevY, pos.y, k),
        t: t - FIXED_DT * (1 - k)
      }
    }
    if (!land && pos.y < BALL.visualRadius && vel.y < 0) {
      land = { x: pos.x, y: BALL.visualRadius, z: pos.z, t, incoming: vel.clone() }
      bounceBall(pos, vel, w, surface)
      points.push({ x: pos.x, y: pos.y, z: pos.z, t })
      continue
    }
    points.push({ x: pos.x, y: pos.y, z: pos.z, t })
    if (land && t - land.t > maxAfter) break
  }
  return { points, net, land }
}

/**
 * 用真实重力 + 空气阻力 + 马格努斯力反解初速，使球从 contact 出发
 * 以指定过网净空过网并落在 target (x,z)。复用 physics.js 的积分与弹跳模型。
 * 阻尼 Newton 法：局部数值雅可比 + 二分回退线搜索，保证稳定收敛。
 */
function solve3(A, b) {
  const m = A.map((row, i) => [...row, b[i]])
  for (let col = 0; col < 3; col += 1) {
    let piv = col
    for (let r = col + 1; r < 3; r += 1) if (Math.abs(m[r][col]) > Math.abs(m[piv][col])) piv = r
    if (Math.abs(m[piv][col]) < 1e-9) return null
    ;[m[col], m[piv]] = [m[piv], m[col]]
    const d = m[col][col]
    for (let c = col; c < 4; c += 1) m[col][c] /= d
    for (let r = 0; r < 3; r += 1) {
      if (r === col) continue
      const f = m[r][col]
      for (let c = col; c < 4; c += 1) m[r][c] -= f * m[col][c]
    }
  }
  return [m[0][3], m[1][3], m[2][3]]
}

export function solveServeFlight({ from, kind, target, surface = SURFACES.hard }) {
  const spin = new THREE.Vector3(SPIN_RAD[kind].x, SPIN_RAD[kind].y, SPIN_RAD[kind].z)
  const tau0 = FLIGHT_TAU[kind]
  const targetNetY = netCordHeight(0) + NET_CLEAR[kind]
  const errorOf = (sim) => {
    if (!sim.net || !sim.land) return 99
    return Math.hypot(sim.net.y - targetNetY, sim.land.z - target.z, sim.land.x - target.x)
  }
  const residual = (sim) => [
    (sim.net ? sim.net.y : 0) - targetNetY,
    (sim.land ? sim.land.z : 0) - target.z,
    (sim.land ? sim.land.x : 0) - target.x
  ]
  let overall = null
  let overallErr = Infinity
  // 多组初值，避免单一线性化点落入局部极小
  for (const [tauMul, vyBias] of [[1, 0], [1.22, 0.8], [0.82, -0.6], [1.35, 2.0]]) {
    const tau = tau0 * tauMul
    const vel = new THREE.Vector3(
      (target.x - from.x) / tau,
      (BALL.visualRadius - from.y + 0.5 * GRAVITY * tau * tau) / tau + vyBias,
      (target.z - from.z) / tau
    )
    const solved = solveFromInitial(from, vel, spin, surface, target, targetNetY, errorOf, residual)
    if (solved.err < overallErr) { overall = solved; overallErr = solved.err }
    if (overallErr < 0.01) break
  }
  return overall
}

function solveFromInitial(from, vel, spin, surface, target, targetNetY, errorOf, residual) {
  let best = simulateServe(from, vel, spin, surface)
  let bestErr = errorOf(best)
  const eps = 0.06
  for (let iter = 0; iter < 30 && bestErr > 0.003; iter += 1) {
    if (!best.net || !best.land) {
      const nv = vel.clone(); nv.y += 0.5
      const cand = simulateServe(from, nv, spin, surface)
      if (errorOf(cand) < bestErr) { vel.copy(nv); best = cand; bestErr = errorOf(cand) }
      continue
    }
    const r = residual(best)
    const cols = []
    for (let j = 0; j < 3; j += 1) {
      const vv = vel.clone()
      vv.setComponent(j, vv.getComponent(j) + eps)
      const s = simulateServe(from, vv, spin, surface)
      cols.push(residual(s).map((x, k) => (x - r[k]) / eps))
    }
    const J = [0, 1, 2].map((row) => [0, 1, 2].map((col) => cols[col][row]))
    const delta = solve3(J, r.map((x) => -x))
    if (!delta || !delta.every(Number.isFinite)) break
    let improved = false
    for (let alpha = 1; alpha >= 1 / 256; alpha *= 0.5) {
      const nv = vel.clone()
      for (let j = 0; j < 3; j += 1) nv.setComponent(j, nv.getComponent(j) + delta[j] * alpha)
      const cand = simulateServe(from, nv, spin, surface)
      const err = errorOf(cand)
      if (err < bestErr) { vel.copy(nv); best = cand; bestErr = err; improved = true; break }
    }
    if (!improved) break
  }
  // 局部坐标抛光：进一步压低残余误差
  for (let pass = 0; pass < 3 && bestErr > 0.008; pass += 1) {
    for (const [axis, step] of [['y', 0.15], ['z', 0.4], ['x', 0.15]]) {
      for (const dir of [1, -1]) {
        const nv = vel.clone()
        nv[axis] += dir * step
        const cand = simulateServe(from, nv, spin, surface)
        const err = errorOf(cand)
        if (err < bestErr) { vel.copy(nv); best = cand; bestErr = err; break }
      }
    }
  }
  return {
    ...best,
    velocity: vel,
    spin,
    clear: best.net ? best.net.y - netCordHeight(best.net.x) : null,
    err: bestErr,
    speed: vel.length()
  }
}

/** 弹道点列 → CatmullRom 曲线（抽稀以控制控制点数量）。 */
export function pointsToCurve(points, maxPts = 28) {
  const stride = Math.max(1, Math.ceil(points.length / maxPts))
  const picked = points.filter((_, i) => i % stride === 0)
  const last = points[points.length - 1]
  if (picked[picked.length - 1] !== last) picked.push(last)
  return new THREE.CatmullRomCurve3(picked.map((p) => new THREE.Vector3(p.x, p.y, p.z)))
}

/** 按时间线性采样弹道点列。 */
export function sampleServePoints(points, t) {
  if (!points.length) return new THREE.Vector3()
  if (t <= points[0].t) return new THREE.Vector3(points[0].x, points[0].y, points[0].z)
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]
    const b = points[i]
    if (t <= b.t) {
      const k = (t - a.t) / Math.max(1e-6, b.t - a.t)
      return new THREE.Vector3(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k))
    }
  }
  const end = points[points.length - 1]
  return new THREE.Vector3(end.x, end.y, end.z)
}

/** 抛球位置：真实重力 9.81，从 tossHandAnchor 出手指到拍面甜点。 */
export function tossPositionAt(t, releasePos, contactPos, releaseT, contactT) {
  const s = (t - releaseT) / (contactT - releaseT)
  const dt = (contactT - releaseT) * SERVE_TIMING.duration
  const elapsed = s * dt
  const vy0 = (contactPos.y - releasePos.y) / dt + 0.5 * GRAVITY * dt
  return new THREE.Vector3(
    lerp(releasePos.x, contactPos.x, s),
    releasePos.y + vy0 * elapsed - 0.5 * GRAVITY * elapsed * elapsed,
    lerp(releasePos.z, contactPos.z, s)
  )
}

/** 抛球预测线（供教学轨迹图层使用）。 */
export function tossCurve(releasePos, contactPos, releaseT, contactT) {
  const pts = []
  for (let i = 0; i <= 24; i += 1) {
    const t = lerp(releaseT, contactT, i / 24)
    pts.push(tossPositionAt(t, releasePos, contactPos, releaseT, contactT))
  }
  return new THREE.CatmullRomCurve3(pts)
}
