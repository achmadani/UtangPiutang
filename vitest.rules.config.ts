import { defineConfig } from 'vitest/config'

// Test firestore.rules di emulator. Jalankan lewat `npm run test:rules` (bukan `npm test`).
export default defineConfig({
  test: {
    include: ['tests/rules/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
})
