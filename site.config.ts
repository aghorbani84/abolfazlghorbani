/**
 * Single source of truth for the site's public URL.
 *
 * The build reads `SITE_URL` (environment variable) and falls back to the
 * deployed Worker's workers.dev default. Every absolute URL in the HTML shell, sitemap and
 * robots file is derived from it, so moving to a custom domain is a one-line
 * change in the hosting environment — no source edits.
 */

export const DEFAULT_SITE_URL = 'https://abolfazlghorbani.abolfazlghorbani-4fc.workers.dev';

/** Trim whitespace and trailing slashes so joins never double up. */
export function normalizeSiteUrl(input: string | undefined): string {
  const value = (input ?? '').trim();
  const candidate = value || DEFAULT_SITE_URL;
  return candidate.replace(/\/+$/, '');
}

/** `/`-prefixed path joined to the site origin. */
export function absoluteUrl(siteUrl: string, path = '/'): string {
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${normalizeSiteUrl(siteUrl)}${suffix}`;
}

export function buildSitemap(siteUrl: string, lastmod: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${absoluteUrl(siteUrl, '/')}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
}

export function buildRobots(siteUrl: string): string {
  return `User-agent: *
Allow: /

Sitemap: ${absoluteUrl(siteUrl, '/sitemap.xml')}
`;
}
