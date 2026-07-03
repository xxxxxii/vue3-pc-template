import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath, URL} from 'node:url'

import {defineConfig} from 'vite'
import {VitePlugins} from "./vite/plugins.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    ...VitePlugins(),
    {
      name: 'screens-json-write',
      configureServer(server) {
        server.middlewares.use('/api/screens', (req, res, next) => {
          if (req.method !== 'POST') {
            res.statusCode = 404
            res.end(JSON.stringify({ success: false, message: 'Only POST is supported' }))
            return
          }

          let body = ''
          req.on('data', (chunk) => {
            body += chunk
          })

          req.on('end', () => {
            try {
              const targetPath = path.resolve(__dirname, 'public/screens.json')
              fs.writeFileSync(targetPath, body, 'utf-8')
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, path: 'public/screens.json' }))
            } catch (error) {
              console.error('写入 screens.json 失败:', error)
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, message: error.message }))
            }
          })
        })
      }
    }
  ],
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
