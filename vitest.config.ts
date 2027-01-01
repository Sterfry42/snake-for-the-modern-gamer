import { defineConfig } from 'vitest/config'
import { resolve } from 'node:path'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // Cap test concurrency and each worker's heap so the full suite
    // stays within reasonable memory. Override with `--maxWorkers`.
    // Keep 2 workers x 1024MB plus the capped main process (~1536MB via
    // the `test` script) so a full run stays well under a few GB total.
    maxWorkers: 2,
    execArgv: ['--max-old-space-size=1024'],
    include: ['**/*.test.ts', '**/*.spec.ts'],
    // Nested node_modules (e.g. local tooling trees) must stay excluded too.
    exclude: ['tests/e2e/**', '**/node_modules/**', 'dist/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html']
    }
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src')
    }
  }
})
