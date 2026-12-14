import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  // Determine root directory
  const rootDir = fileURLToPath(new URL('.', import.meta.url))
  
  // Load environment variables
  const env = loadEnv(mode, rootDir, '')
  
  // Set proxy targets
  const proxyTarget = env.VITE_PROXY_TARGET || 'http://localhost:8080'
  const wsTarget = env.VITE_WS_PROXY_TARGET || proxyTarget
  
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true
        },
        '/ws': {
          target: wsTarget,
          changeOrigin: true,
          ws: true
        }
      }
    }
  }
})