import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Sin el plugin de React: Vitest usa su propia versión de Vite y solo hace falta compilar JSX.
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    testTimeout: 20_000,
  },
})
