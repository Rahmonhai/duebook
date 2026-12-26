import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative asset URLs work at a domain root and under any GitHub Pages
  // repository path without configuration.
  base: './',
  plugins: [react(), tailwindcss()],
  test: {
    // A zone with daylight saving, so date tests cover clock changes.
    env: { TZ: 'Australia/Sydney' },
  },
})
