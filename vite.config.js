import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { dashboardMiddleware, upstream } from './src/services/goldMiddleware.js'

const dashboard = {
  name: 'gold-dashboard',
  configureServer(server) {
    server.middlewares.use(dashboardMiddleware)
  },
  configurePreviewServer(server) {
    server.middlewares.use(dashboardMiddleware)
  },
}

const proxy = {
  '/v3/api-docs': { target: upstream.origin, changeOrigin: true },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), dashboard],
  server: { host: '127.0.0.1', port: 5174, strictPort: true, proxy },
  preview: { host: '127.0.0.1', port: 4175, proxy },
})
