# abolfazlghorbani.dev

Bilingual (Persian / English) portfolio and full GitHub archive for **Abolfazl Ghorbani** — built with TypeScript, Vite and Three.js, and ready to deploy on **Cloudflare Pages**.

- Persian is the default language (`dir="rtl"`), English is one click away, and the choice is remembered in `localStorage`.
- Every one of the 44 public repositories is catalogued, searchable and filterable — nothing is hidden behind a "showcase" shortcut.
- The hero is a live Three.js scene (wireframe core, orbital rings, particle field). It reacts to the pointer, pauses when off-screen, and renders a single static frame when `prefers-reduced-motion` is set.
- Print stylesheet produces a clean, paginated PDF résumé (one Projects section, no interactive chrome).

## Stack

| Layer | Choice |
| --- | --- |
| Build | Vite 7 |
| Language | TypeScript (strict) |
| 3D | Three.js (WebGL, no post-processing) |
| Type | Vazirmatn (Persian), Space Grotesk (Latin), both self-hosted via Fontsource |
| Styling | Hand-written CSS — custom properties, logical properties for RTL, container-free fluid layout |
| Hosting | Cloudflare Pages (static, no functions required) |

No UI framework, no CSS framework, no analytics. The production bundle is roughly a small application shell plus a lazily chunked Three.js payload.

Requires **Node.js 22+** (jsdom, used by the test suite, relies on the Node 22 Web Streams implementation).

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build in dist/
npm run preview    # serve dist/ on 0.0.0.0
```

## Project layout

```
index.html               # document shell, SEO/social meta, JSON-LD Person schema
src/main.ts              # rendering, i18n wiring, archive search/filter, dialog
src/scene.ts             # Three.js hero scene (dispose-safe, visibility-aware)
src/i18n.ts              # all Persian and English copy in one typed object
src/data/repos.ts        # curated catalogue of all 44 repositories
src/icons.ts             # inline SVG icon set + language colours
src/style.css            # design tokens, layout, responsive rules, print
public/                  # favicon, social image, manifest, sitemap, robots, headers
scripts/sync-github.mjs  # audit the catalogue against the GitHub API
```

## Content model

Each repository in `src/data/repos.ts` carries both languages plus metadata used for filtering and the detail dialog:

```ts
{
  name: 'Chapar',
  title: 'Chapar — چاپار',
  fa: '…',
  en: '…',
  language: 'Rust',
  category: 'desktop',        // desktop | mobile | web | cloud | tools | research | meta | fork
  url: 'https://github.com/aghorbani84/Chapar',
  live: 'https://aghorbani84.github.io/Chapar/',
  stack: ['Rust', 'Tauri 2', 'SvelteKit'],
  topics: ['api-client', 'desktop-app', 'rust', 'tauri'],
  featured: true,
  status: 'active',           // active | wip | research | placeholder | automated | fork | sample
}
```

The eight flagship projects (Chapar, Velora, Aurex, APC, AURELIA, Fazora, Rustam, ANews) appear in **Selected work**; everything else lives in the archive. Statuses are deliberately honest — work-in-progress, research and placeholder repositories are labelled as such rather than presented as shipped products.

## Keeping the archive up to date

```bash
npm run sync:github                      # report drift only
GITHUB_TOKEN=… npm run sync:github -- --write   # also write src/data/github-snapshot.json
```

The audit prints any repository that exists on GitHub but is missing from the catalogue, and any catalogue entry that has disappeared upstream. It exits non-zero when there is drift, so it can run as a scheduled check.

## Deploying to Cloudflare Pages

### Option A — Git integration (recommended)

1. Push this repository to GitHub.
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Pick the repository and use:
   - **Framework preset:** None (or Vite)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Node version:** 22 or newer (`NODE_VERSION=22` in environment variables)
4. Deploy. `public/_headers` is copied into `dist/` and applied automatically, enabling HSTS, a strict CSP and immutable asset caching.

### Option B — direct upload

```bash
npm run build
npm run deploy          # npx wrangler pages deploy, config from wrangler.toml
```

`wrangler.toml` pins the Pages project name (`abolfazlghorbani`) and the build output directory (`dist`), so the
deploy command needs no flags. Rename the project there if you prefer a different `.pages.dev` subdomain.

### Custom domain

Add `abolfazlghorbani.dev` (or any domain) under **Custom domains**; Cloudflare provisions the certificate. Update the canonical URL, `og:url`, `og:image`, `robots.txt` and `sitemap.xml` if the final domain differs from `abolfazlghorbani.pages.dev`.

### GitHub Pages (alternative)

The build is a plain static bundle with `base: '/'`. For project pages served from `/<repo>/`, set `base: '/<repo>/'` in `vite.config.ts` and publish `dist/` with an Actions workflow; `_headers` is ignored by GitHub Pages.

## Accessibility & performance notes

- Semantic landmarks, a skip link, visible focus rings, and a `dialog` element with focus trapping for project details.
- Keyboard: `/` focuses the archive search, `Esc` closes the menu or dialog.
- The WebGL canvas is `aria-hidden`; if WebGL is unavailable the layout degrades to the CSS-only background.
- Fonts are self-hosted and subset by Fontsource; Three.js is split into its own chunk.
- `prefers-reduced-motion` disables the scene animation, marquee, reveal transitions and counters.
- Without JavaScript the site still renders a static `<noscript>` résumé with the featured projects and contact links, so the page is never blank for crawlers or no-JS visitors.

## License

Content and design © Abolfazl Ghorbani. Code may be reused with attribution.
