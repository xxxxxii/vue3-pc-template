import {fileURLToPath, URL} from 'node:url'

import {defineConfig} from 'vite'
import {VitePlugins} from "./vite/plugins.js";

// https://vite.dev/config/
export default defineConfig({
  plugins: VitePlugins(),
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: false,
    hmr: {
      overlay: true,
      clientPort: 5173,
    },
  },
})
