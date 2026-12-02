# abolfazlghorbani.dev

Bilingual (Persian / English) portfolio and full GitHub archive for **Abolfazl Ghorbani** — built with TypeScript, Vite and Three.js, and deployed as a **Cloudflare Worker with static assets**.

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
| Hosting | Cloudflare Workers (static assets, `wrangler.toml`) |

No UI framework, no CSS framework, no analytics. The production bundle is roughly a small application shell plus a lazily chunked Three.js payload.

Requires **Node.js 22+** (jsdom, used by the test suite, relies on the Node 22 Web Streams implementation).

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build in dist/
npm run preview    # serve dist/ on 0.0.0.0
npm run check:worker  # wrangler deploy --dry-run: validates wrangler.toml offline
```

## Project layout

```
index.html               # document shell, SEO/social meta, JSON-LD Person schema
src/main.ts              # rendering, i18n wiring, archive search/filter, dialog
src/scene.ts             # Three.js hero scene (dispose-safe, visibility-aware)
src/i18n.ts              # all Persian and English copy in one typed object
src/data/repos.ts        # curated catalogue of all 44 repositories
src/icons.ts             # inline SVG icon set + language colours
site.config.ts           # public URL (SITE_URL) + sitemap/robots builders
src/style.css            # design tokens, layout, responsive rules, print
public/                  # favicon, social image, manifest, headers, redirects
                         # (sitemap.xml and robots.txt are generated at build time)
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

## Deployment (Cloudflare Workers, static assets)

The site is deployed as a **Worker with static assets**, which is what
`abolfazlghorbani.abolfazlghorbani-4fc.workers.dev` serves. `wrangler.toml` declares it:

```toml
name = "abolfazlghorbani"
compatibility_date = "2026-12-02"
workers_dev = true

[assets]
directory = "./dist"
```

There is no Worker script — Workers serves `dist/` directly and parses the `_headers` and `_redirects` files inside
it, exactly like Pages did. That gives HSTS, a strict CSP, immutable asset caching and the `/en/*` fallback.

### Git integration (what this repo uses)

In the Cloudflare dashboard → **Workers & Pages → the `abolfazlghorbani` Worker → Settings → Build**:

| Field | Value |
| --- | --- |
| Build command | *leave empty — the build runs during `npm ci`* |
| Deploy command | `npx wrangler deploy` |
| Build output directory | *not used by Workers — `assets.directory` in `wrangler.toml` decides* |
| Environment variable | `NODE_VERSION=22` |

`package.json` defines `"prepare": "vite build"`. npm runs `prepare` during `npm ci`, which Cloudflare always
performs before the deploy command, so `dist/` exists by the time `wrangler deploy` runs — the deploy step only
uploads. Nothing has to be configured in the dashboard, and there is no second build.

`prepare` deliberately calls Vite directly rather than `npm run build`: type checking stays in `npm run build` /
`npm run typecheck` (run by CI and before local commits), so a TypeScript-only problem can never block a deployment
of a site that Vite can produce perfectly well.

Verified locally from a clean tree: `npm ci` → `dist/index.html` exists → `wrangler deploy --dry-run` reads 21 files.

> **The earlier failures:** the build ran `npx wrangler deploy` with nothing to upload, because `wrangler.toml` had
> no `[assets]` block and no build produced `dist/`. Declaring `[build] command = "npm run build"` in the config
> instead pushes the build into wrangler's own custom-build path, which is an extra failure point in CI — so the
> build now happens during `npm ci` via `prepare`, and the deploy command does nothing but upload.

### Deploy from your machine

```bash
npm run deploy     # npm run build && npx wrangler deploy
```

Requires `wrangler login` once (or `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` in the environment). Add
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as GitHub repository secrets to let the Actions workflow publish
on every push to `main`.

### Custom domain

The public URL lives in **one place**: `SITE_URL`, consumed by `site.config.ts` (default:
`https://abolfazlghorbani.abolfazlghorbani-4fc.workers.dev`).

1. Worker → **Settings → Domains & Routes → Add → Custom domain** (`abolfazlghorbani.dev`, `www.…`, …). Cloudflare
   creates the DNS record and certificate when the zone is on your account.
2. Add `SITE_URL=https://your-domain.dev` to **Settings → Variables and Secrets** (build-time).
3. *Retry deployment* — canonical, `og:url`, `og:image`, `twitter:image`, JSON-LD `Person.url`, `sitemap.xml` and
   `robots.txt` are all rebuilt from that single value.

Preview locally without editing anything:

```bash
SITE_URL=https://your-domain.dev npm run build
```

or copy `.env.example` to `.env` and edit it.

### Alternative hosts

- **Cloudflare Pages:** works too — delete `wrangler.toml`, set build command `npm run build` and output directory
  `dist`, and leave the deploy command empty.
- **GitHub Pages:** the build is a plain static bundle with `base: '/'`. For project pages served from `/<repo>/`,
  set `base` accordingly and publish `dist/`; `_headers` is ignored there.

## Accessibility & performance notes

- Semantic landmarks, a skip link, visible focus rings, and a `dialog` element with focus trapping for project details.
- Keyboard: `/` focuses the archive search, `Esc` closes the menu or dialog.
- The WebGL canvas is `aria-hidden`; if WebGL is unavailable the layout degrades to the CSS-only background.
- Fonts are self-hosted and subset by Fontsource; Three.js is split into its own chunk.
- `prefers-reduced-motion` disables the scene animation, marquee, reveal transitions and counters.
- Without JavaScript the site still renders a static `<noscript>` résumé with the featured projects and contact links, so the page is never blank for crawlers or no-JS visitors.

## License

Content and design © Abolfazl Ghorbani. Code may be reused with attribution.
