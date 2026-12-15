import { sitePages } from './scripts/site-pages'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
//@ts-ignore
import viteCompression from 'vite-plugin-compression'

// https://vitejs.dev/config/
export default defineConfig({
  base: '/', //打包路径
  plugins: [
    vue(),
    sitePages(),
    // gzip压缩 生产环境生成 .gz 文件
    viteCompression({
      verbose: true,
      disable: false,
      threshold: 10240,
      algorithm: 'gzip',
      ext: '.gz',
    }),
  ],
  // 提前扫描懒加载页面，减少切页时发现新依赖导致的二次预构建。
  optimizeDeps: {
    entries: ['index.html', 'src/pages/**/*.vue'],
    include: ['vue', 'vue-router', 'pinia', 'ant-design-vue', '@ant-design/icons-vue'],
  },
  // 配置别名
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
    // cnpm nests a second vue under @vue-flow; two copies crash the editor renderer
    dedupe: ['vue'],
  },
  css: {
    preprocessorOptions: {
      scss: {
        // 只注入 Sass 变量。含 CSS 的 tokens 由 global.scss 加载一次。
        additionalData: '@use "@/pages/canvas/styles/variables.scss" as *;',
        // ponytail: Vite 2 内部调用 sass.render。升级 Vite 5+ 后改 api: 'modern-compiler'，再删本行。
        silenceDeprecations: ['legacy-js-api'],
      },
    },
  },
  //启动服务配置
  server: {
    host: '0.0.0.0',
    open: true,
    https: false,
    proxy: {
      '/admin-api': {
        //target: "https://try-clothes.cn/",
        //target: "http://10.8.0.18:48080",
        target: "http://127.0.0.1:8082",
        changeOrigin: true,
      },
    },
  },
  // 生产环境打包配置
  //去除 console debugger
  build: {
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },
})
