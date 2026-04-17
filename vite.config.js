import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import federation from '@originjs/vite-plugin-federation'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [
    vue(),
    federation({
      name: 'assureMfe',
      filename: 'remoteEntry.js',
      exposes: {
        './AssureApp': './src/App.vue',
        './DashboardView': './src/views/DashboardView.vue',
        './TestProjectsView': './src/views/TestProjectsView.vue',
        './TestProjectDetailView': './src/views/TestProjectDetailView.vue',
      },
      shared: ['vue', 'vue-router']
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 3003,
    strictPort: true,
    cors: true,
    hmr: { port: 3003 }
  },
  build: {
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
    modulePreload: false
  }
})
