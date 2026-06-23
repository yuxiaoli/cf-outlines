import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// For GitHub Pages project sites the app is served from /<repo>/.
// Override with VITE_BASE at build time if your repo name differs.
const base = process.env.VITE_BASE ?? '/cf-outlines/'

export default defineConfig({
  base,
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    // Local dev proxy to a `wrangler dev` API on 8787.
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
})
