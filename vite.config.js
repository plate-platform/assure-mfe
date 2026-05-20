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
      // Consume the enterprise overlay so its manifest setup() can register
      // extensions into this MFE's <ExtensionSlot>s. Federation works in a
      // built bundle (vite build + vite preview), not vite dev.
      remotes: {
        assureEnterpriseMfe: 'http://localhost:3103/assets/remoteEntry.js',
      },
      shared: ['vue', 'vue-router']
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // Resolve shell-sdk from source during dev — no separate build step
      // needed (mirrors shell/vite.config.ts). Plan 03 Phase 2e.
      '@plate/shell-sdk': fileURLToPath(new URL('../shell-sdk/src/index.ts', import.meta.url))
    }
  },
  server: {
    port: 3003,
    strictPort: true,
    cors: true,
    hmr: { port: 3003 }
  },
  preview: {
    port: 3003,
    strictPort: true,
    cors: true,
  },
  build: {
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
    modulePreload: false
  }
})
