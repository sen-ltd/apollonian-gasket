import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/portfolio/apollonian-gasket/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  test: {
    testTimeout: 120000,
  },
});
