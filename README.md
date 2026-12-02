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

## Deploying to Cloudflare Pages

### Option A — Git integration (recommended)

1. Push this repository to GitHub.
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Pick the repository and use:
   - **Framework preset:** None (or Vite)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Deploy command:** leave **empty** (Pages uploads `dist/` itself)
   - **Node version:** 22 or newer (`NODE_VERSION=22` in environment variables)
4. Deploy. `public/_headers` is copied into `dist/` and applied automatically, enabling HSTS, a strict CSP and immutable asset caching.

> **Why there is no `wrangler.toml`:** for a Pages project built from Git, Cloudflare runs the build command and
> uploads the output directory — a Wrangler config is not needed and actively confuses the integration. If a
> `wrangler.toml` is present, Cloudflare may switch to Workers mode and run `npx wrangler deploy`, which fails with
> `Missing entry-point to Worker script or to assets directory` because this is a static Pages site.

#### Troubleshooting: “Executing user deploy command: npx wrangler deploy”

That error means the project's **Deploy command** field is set (Cloudflare only uses it for Workers) and the build
command did not run. Fix it in **Workers & Pages → your project → Settings → Build**:

| Field | Value |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Deploy command | *(clear the field — empty)* |
| Environment variable | `NODE_VERSION=22` |

Then **Deployments → Retry deployment**. If the UI insists on a deploy command, use
`npx wrangler pages deploy dist` instead — it requires the build above to have produced `dist/`.

### Option B — direct upload from your machine

```bash
npm run deploy   # builds, then: npx wrangler pages deploy dist --project-name abolfazlghorbani
```

Change `--project-name` if your Pages project uses another name (that name decides the `.pages.dev` subdomain).
Pass `--branch=main` to publish a production deployment rather than a preview one.

### Option C — Workers with static assets instead of Pages

If you would rather host this as a Worker, add a `wrangler.toml` like this and keep the build command `npm run build` —
`npx wrangler deploy` then uploads `dist/` as static assets:

```toml
name = "abolfazlghorbani"
compatibility_date = "2026-12-01"

[assets]
directory = "./dist"
not_found_handling = "404-page"
```

### Custom domain

The public URL lives in **one place**: the `SITE_URL` environment variable, consumed by `site.config.ts`.

1. Cloudflare dashboard → your Pages project → **Custom domains → Set up a custom domain** (`abolfazlghorbani.dev`, `www.…`, …). Cloudflare creates the DNS record and certificate.
2. Add `SITE_URL=https://your-domain.dev` to **Settings → Environment variables** (Production, and Preview if you want correct preview canonicals).
3. *Retry deployment* — the canonical link, `og:url`, `og:image`, `twitter:image`, the JSON-LD `Person.url`, `sitemap.xml` and `robots.txt` are all rebuilt from that value. No source edits, no duplicated strings.

Locally you can preview the switch without touching the repo:

```bash
SITE_URL=https://your-domain.dev npm run build
```

or copy `.env.example` to `.env` and edit it. The default stays `https://abolfazlghorbani.pages.dev`, defined once in `site.config.ts`.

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
