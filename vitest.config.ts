import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
    // Exercise CSS is imported with ?raw; keep its text instead of stubbing it out.
    css: { include: [/.+/] },
  },
});
