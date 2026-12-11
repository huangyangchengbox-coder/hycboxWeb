import glsl from 'vite-plugin-glsl';

export default {
  // 产物放到网站 public/weatherworld，用相对路径引用 JS/资源，适配 /web/ 前缀部署
  base: './',
  plugins: [glsl()],
  build: {
    outDir: '../public/weatherworld',
    emptyOutDir: true,
  },
};
