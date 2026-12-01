import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // In dev, send /api calls to the Express server so the frontend uses the same URLs as on Vercel
  server: { proxy: { '/api': 'http://localhost:5001' } },
})
