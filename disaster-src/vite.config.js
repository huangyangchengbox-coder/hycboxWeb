import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// 产物输出到网站 public/disaster，用相对路径引用 JS/资源，适配 /web/ 前缀部署。
// `base: './'` 让构建产物可移植到任意静态目录。
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: '../public/disaster',
    emptyOutDir: true,
  },
})
