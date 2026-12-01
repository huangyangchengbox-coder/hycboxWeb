export const MODES = [
  { id: 'fractal', en: 'FRACTALS', name: '分形画廊', hint: '放大不会把细节放大没' },
  { id: 'surface', en: 'SURFACES', name: '函数曲面', hint: '改一个系数，山就变了' },
  { id: 'linear', en: 'LINEAR ALG', name: '线性代数', hint: '矩阵是空间的变形机器' },
  { id: 'fourier', en: 'FOURIER', name: '傅里叶圆舞', hint: '方波是一串圆转出来的' },
  { id: 'prob', en: 'PROBABILITY', name: '概率实验', hint: '钉板、撒点、正态钟形' },
  { id: 'guide', en: 'GUIDE', name: '速查手册', hint: '微分方程 · 数论 · 复分析' }
]

export const JULIA_PRESETS = [
  { name: '经典', re: -0.7, im: 0.27 },
  { name: '螺旋', re: -0.4, im: 0.6 },
  { name: '雪花', re: 0.285, im: 0.01 },
  { name: '龙', re: -0.8, im: 0.156 },
  { name: '尘埃', re: 0.5, im: 0.866 }
]
