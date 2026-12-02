import { defineConfig, loadEnv, type Plugin } from 'vite';
import { buildRobots, buildSitemap, normalizeSiteUrl } from './site.config';

/**
 * Replaces `%SITE_URL%` in the HTML shell and emits `sitemap.xml` / `robots.txt`
 * from the same value, so the public URL is never duplicated by hand.
 */
function siteMeta(siteUrl: string): Plugin {
  return {
    name: 'site-meta',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replaceAll('%SITE_URL%', siteUrl);
      },
    },
    generateBundle() {
      const lastmod = new Date().toISOString().slice(0, 10);
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemap(siteUrl, lastmod) });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: buildRobots(siteUrl) });
    },
  };
}

export default defineConfig(({ mode }) => {
  // `loadEnv` merges .env files with the process environment, so SITE_URL can be
  // set either locally or in the Cloudflare Pages build environment.
  const env = loadEnv(mode, '.', '');
  const siteUrl = normalizeSiteUrl(env.SITE_URL);

  return {
    base: '/',
    plugins: [siteMeta(siteUrl)],
    build: {
      target: 'es2022',
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
          },
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: false,
      allowedHosts: true,
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
      allowedHosts: true,
    },
  };
});
