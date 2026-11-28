import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { normalizeBasePath } from './src/utils/basePath';

export { normalizeBasePath };

export default defineConfig({
  base: normalizeBasePath(process.env.VITE_BASE_PATH),
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: true,
  },
});
