import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // three.js (~140 kB gzip) is a lazy chunk loaded only by the landing
  // scroll story; the app's own entry stays small.
  build: { chunkSizeWarningLimit: 600 },
  test: {
    include: ['tests/**/*.test.js'],
    environment: 'node',
  },
})
