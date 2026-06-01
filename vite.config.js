import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/feedback-dashboard/',
  plugins: [react()],
  server: {
    port: 3000,
    open: true
  }
})
