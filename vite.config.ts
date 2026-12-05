import { defineConfig } from 'vite-plus'

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    include: ['test/**/*.test.ts'],
  },

  lint: {
    ignorePatterns: [
      '**/node_modules/**',
      '**/src/repos/**',
      'scripts/**',
      '**/build/**',
      '**/dist/**',
    ],
  },
  fmt: {
    ignorePatterns: ['**/src/repos/**', '**/node_modules/**', '**/build/**', '**/dist/**'],
    semi: false,
    singleQuote: true,
  },
  staged: {
    '*': 'vp check --fix',
  },
})
