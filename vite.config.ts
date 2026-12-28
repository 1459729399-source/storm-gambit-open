import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: './',
  define: {
    __STORM_MEDIA__: JSON.stringify(
      readdirSync('public', { recursive: true, encoding: 'utf8' })
        .map((f) => f.replaceAll('\\', '/'))
        .filter((f) =>
          /^(art|skills|affinity|props|voices|sounds|realms)\/[a-zA-Z0-9_一-龥.-]+\.(mp3|png|webp)$/.test(f),
        ),
    ),
  },
  optimizeDeps: { include: ['pixi.js'] },
  plugins: [react()],
  server: {
    watch: {
      ignored: [
        '**/audio/**',
        '**/spine/**',
        '**/characters/**',
        '**/data/**',
        '**/release/**',
        '**/artifacts/**',
        '**/.cache/**',
        '**/cg/**',
        '**/items/**',
        '**/psychubes/**',
      ],
    },
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 1100 },
})
