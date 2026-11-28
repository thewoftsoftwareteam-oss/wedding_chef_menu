import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { normalizeBasePath } from './src/utils/basePath';
import { injectSiteMetaPlaceholders, resolveSiteMetaUrls } from './src/utils/siteMeta';

export { normalizeBasePath };

function siteMetaHtmlPlugin() {
  return {
    name: 'site-meta-html',
    transformIndexHtml(html: string) {
      const urls = resolveSiteMetaUrls(
        process.env.VITE_SITE_URL,
        process.env.VITE_BASE_PATH,
      );
      return injectSiteMetaPlaceholders(html, urls);
    },
  };
}

export default defineConfig({
  base: normalizeBasePath(process.env.VITE_BASE_PATH),
  plugins: [react(), siteMetaHtmlPlugin()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: true,
  },
});
