import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false, // try next port if 5173 is taken

    proxy: {
      // All /api/* requests → Node API server on port 8787
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,       // rewrites Host header → no CORS issue
        secure: false,
        // Gemini may retry one primary model and one fallback (30 s per try).
        timeout: 360_000,
        proxyTimeout: 360_000,
        configure: (proxy) => {
          proxy.on('error', (err, req) => {
            // Readable error when the API server is not running
            console.error(
              `\n[Vite proxy] ❌ Could not reach API server at http://127.0.0.1:8787\n` +
              `   Request : ${req.method} ${req.url}\n` +
              `   Reason  : ${err.message}\n` +
              `   Fix     : run "npm run dev:api" or "npm run dev" in a terminal\n`
            )
          })
          proxy.on('proxyReq', (_, req) => {
            console.log(`[Vite proxy] → ${req.method} ${req.url}`)
          })
          proxy.on('proxyRes', (res, req) => {
            console.log(`[Vite proxy] ← ${res.statusCode} ${req.url}`)
          })
        },
      },
    },
  },
})
