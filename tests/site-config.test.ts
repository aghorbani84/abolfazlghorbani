import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_URL, absoluteUrl, buildRobots, buildSitemap, normalizeSiteUrl } from '../site.config';

describe('site config', () => {
  it('falls back to the Cloudflare Pages default', () => {
    expect(normalizeSiteUrl(undefined)).toBe(DEFAULT_SITE_URL);
    expect(normalizeSiteUrl('')).toBe(DEFAULT_SITE_URL);
    expect(normalizeSiteUrl('   ')).toBe(DEFAULT_SITE_URL);
  });

  it('trims whitespace and trailing slashes from a custom domain', () => {
    expect(normalizeSiteUrl(' https://abolfazlghorbani.dev/ ')).toBe('https://abolfazlghorbani.dev');
    expect(normalizeSiteUrl('https://abolfazlghorbani.dev///')).toBe('https://abolfazlghorbani.dev');
    expect(normalizeSiteUrl('http://localhost:5173')).toBe('http://localhost:5173');
  });

  it('joins paths without duplicating slashes', () => {
    expect(absoluteUrl('https://abolfazlghorbani.dev/', '/og-image.png')).toBe('https://abolfazlghorbani.dev/og-image.png');
    expect(absoluteUrl('https://abolfazlghorbani.dev', 'og-image.png')).toBe('https://abolfazlghorbani.dev/og-image.png');
    expect(absoluteUrl('https://abolfazlghorbani.dev', '/')).toBe('https://abolfazlghorbani.dev/');
  });

  it('derives the sitemap and robots entries from the same origin', () => {
    const sitemap = buildSitemap('https://example.dev/', '2026-12-02');
    expect(sitemap).toContain('<loc>https://example.dev/</loc>');
    expect(sitemap).toContain('<lastmod>2026-12-02</lastmod>');
    expect(sitemap).not.toContain('abolfazlghorbani.pages.dev');

    const robots = buildRobots('https://example.dev/');
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain('Sitemap: https://example.dev/sitemap.xml');
  });
});
