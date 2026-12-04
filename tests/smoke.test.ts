/**
 * DOM smoke test: boots the real app in jsdom and checks that the rendered
 * page is complete in both languages.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { repos, profile, featuredRepos } from '../src/data/repos';
import { copy } from '../src/i18n';

class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

beforeAll(async () => {
  vi.stubGlobal('IntersectionObserver', Observer);
  vi.stubGlobal('ResizeObserver', Observer);
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    }),
  });
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
  };
  window.print = () => {};
  document.body.innerHTML = '<a class="skip-link"></a><div id="app"></div>';
  await import('../src/main');
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('rendered portfolio', () => {
  it('renders the Persian layout by default', () => {
    expect(document.documentElement.lang).toBe('fa');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.querySelectorAll('main section').length).toBe(6);
    expect(document.querySelector('h1')?.textContent).toContain(profile.name.fa);
  });

  it('shows every repository in the archive', () => {
    expect(document.querySelectorAll('.repo-row').length).toBe(12);
    expect(document.querySelector('#repo-count')?.textContent).toBe('۴۴ مخزن / ۴۴');
  });

  it('renders all eight featured projects with working detail buttons', () => {
    const cards = document.querySelectorAll('.featured-card');
    expect(cards.length).toBe(featuredRepos.length);
    const button = cards[0].querySelector<HTMLElement>('[data-detail]')!;
    expect(button.dataset.detail).toBe(featuredRepos[0].name);
  });

  it('filters the archive by category', () => {
    const chip = document.querySelector<HTMLButtonElement>('[data-category="mobile"]')!;
    chip.click();
    const rows = [...document.querySelectorAll('.repo-row')];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(repos.length);
    expect(document.querySelector('#repo-count')?.textContent).toContain(
      new Intl.NumberFormat('fa-IR').format(rows.length),
    );
    document.querySelector<HTMLButtonElement>('[data-category="all"]')!.click();
  });

  it('searches the archive by technology', () => {
    const input = document.querySelector<HTMLInputElement>('#repo-search')!;
    input.value = 'rust';
    input.dispatchEvent(new Event('input'));
    const rows = [...document.querySelectorAll('.repo-row')];
    expect(rows.length).toBeGreaterThan(3);
    const rustCount = rows.length;
    input.value = 'zzzz-not-a-repo';
    input.dispatchEvent(new Event('input'));
    expect(document.querySelector('.empty-state')).not.toBeNull();
    input.value = '';
    input.dispatchEvent(new Event('input'));
    expect(document.querySelectorAll('.repo-row').length).toBe(12);
    expect(rustCount).toBeLessThan(repos.length);
  });

  it('switches to English and back without losing content', () => {
    document.querySelector<HTMLButtonElement>('#language-toggle')!.click();
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.querySelector('h1')?.textContent).toContain(profile.name.en);
    expect(document.querySelectorAll('.featured-card').length).toBe(featuredRepos.length);

    document.querySelector<HTMLButtonElement>('#language-toggle')!.click();
    expect(document.documentElement.lang).toBe('fa');
  });

  it('keeps the catalogue and the copy in sync', () => {
    expect(repos.length).toBe(44);
    expect(profile.repoCount).toBe(44);
    expect(profile.originalCount).toBe(42);
    expect(profile.liveCount).toBe(19);
    expect(new Set(repos.map((repo) => repo.name)).size).toBe(44);
    for (const repo of repos) {
      expect(repo.fa.length, repo.name).toBeGreaterThan(20);
      expect(repo.en.length, repo.name).toBeGreaterThan(20);
      expect(repo.url).toMatch(/^https:\/\/github\.com\/aghorbani84\//);
    }
    for (const locale of ['fa', 'en'] as const) {
      expect(copy[locale].hero.titleB.length).toBeGreaterThan(5);
    }
  });

  it('keeps the public URL in one place', () => {
    const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
    expect(html).not.toContain('abolfazlghorbani.pages.dev');
    expect(html).toContain('%SITE_URL%');
    expect(existsSync(join(process.cwd(), 'public/sitemap.xml'))).toBe(false);
    expect(existsSync(join(process.cwd(), 'public/robots.txt'))).toBe(false);
  });

  // The deployed project is a Worker with static assets, so wrangler must point
  // at dist/ and the deploy script must run `wrangler deploy` (not pages deploy).
  it('ships a valid Worker static-assets config', () => {
    const wrangler = readFileSync(join(process.cwd(), 'wrangler.toml'), 'utf8');
    expect(wrangler).toContain('name = "abolfazlghorbani"');
    expect(wrangler).toContain('[assets]');
    expect(wrangler).toContain('directory = "./dist"');
    // Workers Builds may run no build command at all, so wrangler must build.
    // The build must run during `npm ci` (Workers Builds installs deps, then
    // only runs the deploy command), not inside wrangler.
    expect(wrangler).not.toContain('[build]');
    expect(wrangler).not.toContain('main =');
    // assets-only Workers reject `binding = "ASSETS"` ("Cannot use assets with a
    // binding in an assets-only Worker") — wrangler --dry-run enforces it.
    expect(wrangler).not.toContain('binding =');

    const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8'));
    expect(pkg.scripts.deploy).toContain('wrangler deploy');
    expect(pkg.scripts.deploy).not.toContain('pages deploy');
    expect(pkg.scripts.build).toContain('vite build');
    // prepare must not depend on tsc: Cloudflare's install step runs it, and a
    // type-check failure there would block deployment of an otherwise valid site.
    expect(pkg.scripts.prepare).toBe('vite build');
    expect(pkg.scripts.typecheck).toBe('tsc --noEmit');
    expect(pkg.scripts.build).toContain('npm run typecheck');
    expect(readFileSync(join(process.cwd(), '.nvmrc'), 'utf8').trim()).toBe('22');
  });

  it('deploys the Worker from CI (no Pages commands left)', () => {
    const workflow = readFileSync(join(process.cwd(), '.github/workflows/ci.yml'), 'utf8');
    expect(workflow).not.toContain('pages deploy');
    const actionRefs = [...workflow.matchAll(/^\s+uses:\s+([^\s#]+)(?:\s+#.*)?$/gm)].map((match) => match[1]);
    expect(actionRefs.length).toBeGreaterThan(0);
    for (const ref of actionRefs) {
      expect(ref, `Action must use a full immutable SHA: ${ref}`).toMatch(/^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/);
    }
    expect(actionRefs.some((ref) => ref.startsWith('cloudflare/wrangler-action@'))).toBe(true);
    expect(workflow).not.toContain('secrets.GITHUB_TOKEN');
    expect(workflow).toContain('command: deploy');
    expect(workflow).toContain('npm run check:worker');
  });

  it('ships a readable fallback for visitors without JavaScript', () => {
    const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('<noscript>');
    expect(html).toContain('Chapar');
    expect(html).toContain('Velora');
    expect(html).toContain('mailto:abolfazlghorbani369@gmail.com');
    expect(html).toContain('github.com/aghorbani84');
  });

  it('links the X profile in contact', () => {
    const link = document.querySelector<HTMLAnchorElement>('.social-grid a[href="https://x.com/sir_abolfazl"]');
    expect(link).not.toBeNull();
    expect(link?.textContent).toContain('@sir_abolfazl');
  });

  it('opens a project dialog with metadata', () => {
    const button = document.querySelector<HTMLElement>('[data-detail="Chapar"]')!;
    button.click();
    const dialog = document.querySelector<HTMLDialogElement>('#project-dialog')!;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Chapar');
    expect(dialog.querySelectorAll('.stack-list span').length).toBeGreaterThan(2);
  });
});
