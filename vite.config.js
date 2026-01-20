import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import federation from '@originjs/vite-plugin-federation'

export default defineConfig({
  plugins: [
    vue(),
    federation({
      name: 'assureMfe',
      filename: 'remoteEntry.js',
      exposes: {
        './AssureApp': './src/App.vue',
      },
      shared: ['vue', 'vue-router']
    })
  ],
  server: {
    port: 3003,
    cors: true
  },
  build: {
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
    modulePreload: false
  }
})
