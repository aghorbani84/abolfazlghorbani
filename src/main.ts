import { copy, statusLabel, type Copy } from './i18n';
import { featuredRepos, profile, repos, skillGroups, type Category, type Locale, type Repo } from './data/repos';
import { icon, languageColors } from './icons';
import { HeroScene } from './scene';
import '@fontsource-variable/vazirmatn';
import '@fontsource-variable/space-grotesk';
import './style.css';

const app = document.querySelector<HTMLDivElement>('#app')!;
const savedLocale = localStorage.getItem('portfolio-locale');
let locale: Locale = savedLocale === 'en' ? 'en' : 'fa';
let activeCategory: Category | 'all' = 'all';
let query = '';
let expanded = false;
let heroScene: HeroScene | undefined;
let dialog: HTMLDialogElement | null = null;

const t = (): Copy => copy[locale];
const number = (value: number) => new Intl.NumberFormat(locale === 'fa' ? 'fa-IR' : 'en-US').format(value);
const externalAttrs = 'target="_blank" rel="noopener noreferrer"';
const languageCount = new Set(repos.map((repo) => repo.language).filter((language) => language !== 'Markdown')).size;

function categoryText(category: Category | 'all'): string {
  return category === 'all' ? t().projects.all : t().projects[category];
}

function statusBadge(repo: Repo): string {
  if (!repo.status) return '';
  return `<span class="status status--${repo.status}"><i></i>${statusLabel(locale, repo.status)}</span>`;
}

function sectionHeading(kicker: string, title: string, description = ''): string {
  return `
    <div class="section-heading" data-reveal>
      <span class="section-kicker">${kicker}</span>
      <h2>${title.replace('\n', '<br>')}</h2>
      ${description ? `<p>${description}</p>` : ''}
    </div>`;
}

function renderHeader(): string {
  const navItems = [
    ['about', t().nav.about],
    ['featured', t().nav.featured],
    ['projects', t().nav.projects],
    ['skills', t().nav.skills],
    ['contact', t().nav.contact],
  ];
  const links = navItems.map(([id, label]) => `<a href="#${id}" data-nav="${id}">${label}</a>`).join('');

  return `
    <header class="site-header" id="site-header">
      <a class="brand" href="#top" aria-label="${profile.name[locale]}">
        <span class="brand-mark">AG</span>
        <span class="brand-word">abolfazl<span>.dev</span></span>
      </a>
      <nav class="desktop-nav" aria-label="${t().nav.about}">${links}</nav>
      <div class="header-actions">
        <button class="language-toggle" id="language-toggle" type="button" aria-label="${t().common.langSwitch}">
          ${icon('globe')}<span>${t().common.langSwitch}</span>
        </button>
        <a class="icon-button desktop-only" href="${profile.github}" ${externalAttrs} aria-label="GitHub">${icon('github')}</a>
        <button class="icon-button menu-toggle" id="menu-toggle" type="button" aria-expanded="false" aria-label="${t().menu}">${icon('menu')}</button>
      </div>
    </header>
    <div class="mobile-menu" id="mobile-menu">
      <nav>${links}</nav>
      <div class="mobile-menu-footer">
        <a href="${profile.github}" ${externalAttrs}>${icon('github')} GitHub</a>
        <a href="mailto:${profile.email}">${icon('mail')} ${t().contact.email}</a>
      </div>
    </div>`;
}

function renderHero(): string {
  return `
    <section class="hero" id="top" aria-labelledby="hero-title">
      <div class="hero-scene" id="hero-scene" aria-hidden="true"></div>
      <div class="hero-fade" aria-hidden="true"></div>
      <div class="container hero-layout">
        <div class="hero-copy">
          <div class="eyebrow"><span class="pulse-dot"></span>${t().hero.eyebrow}</div>
          <h1 id="hero-title">
            <span class="hero-greeting">${t().hero.greeting} <strong>${profile.name[locale]}</strong>${locale === 'fa' ? '؛' : ';'}</span>
            <span>${t().hero.titleA}</span>
            <span class="hero-accent">${t().hero.titleB}</span>
          </h1>
          <p class="hero-description">${t().hero.description}</p>
          <div class="hero-actions">
            <a class="button button-primary" href="#projects">${t().hero.primary}${icon('arrow')}</a>
            <button class="button button-ghost" type="button" data-print>${icon('download')}${t().hero.secondary}</button>
          </div>
          <div class="hero-now">
            <span class="now-icon">${icon('terminal')}</span>
            <span>${t().hero.now} <b>${t().hero.nowProjects}</b></span>
          </div>
        </div>
        <div class="hero-code" aria-hidden="true">
          <div class="code-dots"><i></i><i></i><i></i><span>focus.rs</span></div>
          <code><span class="code-purple">const</span> FOCUS: &[&str] = &[<span class="code-green">"Rust"</span>, <span class="code-green">"Go"</span>, <span class="code-green">"TS"</span>, <span class="code-green">"Kotlin"</span>];<br><br><span class="code-muted">${t().hero.codeComment}</span><br><span class="code-purple">fn</span> <span class="code-blue">principle</span>() { <span class="code-green">"${t().hero.codeLine}"</span> }</code>
        </div>
      </div>
      <div class="container hero-bottom">
        <div class="hero-stats">
          ${[
            [profile.repoCount, t().stats.repos],
            [profile.originalCount, t().stats.original],
            [profile.liveCount, t().stats.live],
            [languageCount, t().stats.languages],
          ].map(([value, label]) => `<div class="stat"><strong>${number(Number(value))}</strong><span>${label}</span></div>`).join('')}
        </div>
        <a class="scroll-cue" href="#about"><span>${t().hero.scroll}</span><i></i></a>
      </div>
    </section>`;
}

function renderAbout(): string {
  const principleIcons = ['box', 'shield', 'layers', 'spark'];
  return `
    <section class="section about" id="about">
      <div class="container">
        ${sectionHeading(t().about.kicker, t().about.title)}
        <div class="about-grid">
          <article class="manifesto" data-reveal>
            <p class="manifesto-lead">${t().about.lead}</p>
            <p>${t().about.body}</p>
            <p class="manifesto-quote"><span aria-hidden="true">~/</span>${t().about.quote}</p>
            <a class="text-link" href="${profile.github}" ${externalAttrs}>${t().about.github}${icon('arrowUp')}</a>
          </article>
          <div class="principles-grid">
            ${t().about.principles.map((item, index) => `
              <article class="principle-card" data-reveal style="--delay:${index * 70}ms">
                <span class="principle-icon">${icon(principleIcons[index])}</span>
                <h3>${item.title}</h3>
                <p>${item.text}</p>
              </article>`).join('')}
          </div>
          <article class="current-card" data-reveal>
            <div class="current-top"><span class="pulse-dot"></span><span>${t().about.currentTitle}</span>${icon('git')}</div>
            <p>${t().about.currentText}</p>
            <div class="avatar-row">
              <img src="${profile.avatar}" alt="${profile.name[locale]}" width="48" height="48" loading="lazy">
              <div><strong>@aghorbani84</strong><span>${t().hero.eyebrow}</span></div>
              ${icon('arrowUp')}
            </div>
            <a href="${profile.github}" ${externalAttrs} class="stretched-link" aria-label="GitHub"></a>
          </article>
        </div>
      </div>
      <div class="stack-marquee" aria-hidden="true">
        <div>${[...skillGroups[0].items, ...skillGroups[1].items, ...skillGroups[0].items, ...skillGroups[1].items].map((item) => `<span>${item}</span><i>✦</i>`).join('')}</div>
      </div>
    </section>`;
}

function projectVisual(repo: Repo, index: number): string {
  const glyphs: Record<string, string> = {
    Chapar: '{ }',
    Velora: '≋',
    Aurex: '⌁',
    APC: '>_',
    'aurelia-restaurant-os': 'A',
    Fazora: 'F',
    rustam: 'R',
    Anews: 'N',
  };
  const labels: Record<string, string> = {
    Chapar: 'LOCAL-FIRST API CLIENT',
    Velora: 'ANDROID · MEDIA3',
    Aurex: 'SAFE FILESYSTEM CORE',
    APC: 'TCP · IPv4 / IPv6',
    'aurelia-restaurant-os': 'MULTI-TENANT · RUST',
    Fazora: 'RUST · DIOXUS',
    rustam: 'RUST → WASM',
    Anews: 'FASTAPI · FLUTTER · KMP',
  };
  return `
    <div class="project-visual project-visual--${index + 1}">
      <div class="visual-grid"></div>
      <span class="visual-index">${String(index + 1).padStart(2, '0')}</span>
      <div class="visual-orbit"><i></i><i></i><b>${glyphs[repo.name] ?? '</>'}</b></div>
      <span class="visual-label">${labels[repo.name] ?? repo.language.toUpperCase()}</span>
    </div>`;
}

function renderFeatured(): string {
  return `
    <section class="section featured" id="featured">
      <div class="container">
        ${sectionHeading(t().featured.kicker, t().featured.title, t().featured.description)}
        <div class="featured-grid">
          ${featuredRepos.map((repo, index) => `
            <article class="featured-card ${index < 2 ? 'featured-card--wide' : ''}" data-reveal style="--delay:${(index % 2) * 90}ms">
              ${projectVisual(repo, index)}
              <div class="featured-content">
                <div class="featured-meta">${statusBadge(repo)}<span>${categoryText(repo.category)}</span></div>
                <h3>${repo.title ?? repo.name}</h3>
                <p>${repo[locale]}</p>
                <div class="stack-list">${(repo.stack ?? []).slice(0, index < 2 ? 6 : 4).map((item) => `<span>${item}</span>`).join('')}</div>
                <div class="featured-actions">
                  <button class="text-button" type="button" data-detail="${repo.name}">${t().featured.details}${icon('arrow')}</button>
                  <div>
                    <a class="icon-button" href="${repo.url}" ${externalAttrs} aria-label="${t().featured.github}">${icon('github')}</a>
                    ${repo.live ? `<a class="icon-button" href="${repo.live}" ${externalAttrs} aria-label="${t().featured.live}">${icon('arrowUp')}</a>` : ''}
                  </div>
                </div>
              </div>
            </article>`).join('')}
        </div>
        <div class="section-cta" data-reveal><a class="button button-ghost" href="#projects">${t().featured.all}${icon('arrow')}</a></div>
      </div>
    </section>`;
}

const categories: Array<Category | 'all'> = ['all', 'desktop', 'mobile', 'web', 'cloud', 'tools', 'research', 'meta', 'fork'];

function filteredRepos(): Repo[] {
  const normalized = query.trim().toLocaleLowerCase(locale === 'fa' ? 'fa-IR' : 'en-US');
  return repos.filter((repo) => {
    if (activeCategory !== 'all' && repo.category !== activeCategory) return false;
    if (!normalized) return true;
    const haystack = [repo.name, repo.title, repo.fa, repo.en, repo.language, repo.category, ...(repo.stack ?? []), ...(repo.topics ?? [])]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase(locale === 'fa' ? 'fa-IR' : 'en-US');
    return haystack.includes(normalized);
  });
}

function repoRow(repo: Repo): string {
  const color = languageColors[repo.language] ?? '#a7b2ac';
  return `
    <article class="repo-row" style="--repo-color:${color}">
      <div class="repo-primary">
        <div class="repo-name-line">
          <button type="button" data-detail="${repo.name}">${repo.title ?? repo.name}</button>
          ${repo.stars ? `<span class="stars">${icon('star')}${number(repo.stars)}</span>` : ''}
          ${statusBadge(repo)}
        </div>
        <p>${repo[locale]}</p>
        <div class="repo-tags">${(repo.stack ?? repo.topics ?? []).slice(0, 4).map((item) => `<span>${item}</span>`).join('')}</div>
      </div>
      <div class="repo-info">
        <span class="repo-language"><i></i>${repo.language}</span>
        <span>${categoryText(repo.category)}</span>
      </div>
      <div class="repo-links">
        ${repo.live ? `<a href="${repo.live}" ${externalAttrs} title="${t().projects.live}">${icon('arrowUp')}<span>${t().projects.live}</span></a>` : ''}
        <a href="${repo.url}" ${externalAttrs} title="${t().projects.source}">${icon('github')}<span>${t().projects.source}</span></a>
      </div>
    </article>`;
}

function renderArchiveResults(): void {
  const results = filteredRepos();
  const visible = expanded || query || activeCategory !== 'all' ? results : results.slice(0, 12);
  const list = document.querySelector<HTMLDivElement>('#repo-list');
  const count = document.querySelector<HTMLSpanElement>('#repo-count');
  const more = document.querySelector<HTMLButtonElement>('#repo-more');
  if (!list || !count || !more) return;

  count.textContent = `${number(results.length)} ${t().projects.results} / ${number(repos.length)}`;
  list.innerHTML = visible.length
    ? visible.map(repoRow).join('')
    : `<div class="empty-state">${icon('search')}<h3>${t().projects.empty}</h3></div>`;
  more.hidden = Boolean(query || activeCategory !== 'all' || results.length <= 12);
  more.innerHTML = `${expanded ? t().projects.less : t().projects.more}${icon('chevron')}`;
  more.setAttribute('aria-expanded', String(expanded));
}

function renderProjects(): string {
  return `
    <section class="section projects" id="projects">
      <div class="container">
        ${sectionHeading(t().projects.kicker, t().projects.title, t().projects.description)}
        <div class="archive-shell" data-reveal>
          <div class="archive-toolbar">
            <label class="search-box">
              ${icon('search')}
              <input id="repo-search" type="search" value="${query}" placeholder="${t().projects.search}" aria-label="${t().projects.search}" autocomplete="off">
              <kbd>/</kbd>
            </label>
            <span class="repo-count" id="repo-count"></span>
          </div>
          <div class="category-scroll" role="group" aria-label="${t().nav.projects}">
            ${categories.map((category) => `<button type="button" class="category-chip ${activeCategory === category ? 'active' : ''}" data-category="${category}" aria-pressed="${activeCategory === category}">${categoryText(category)}</button>`).join('')}
          </div>
          <div class="repo-list" id="repo-list"></div>
          <div class="archive-footer">
            <button class="button button-ghost" id="repo-more" type="button"></button>
            <span>${t().projects.synced} <time datetime="${profile.syncedAt}">${new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-GB', { dateStyle: 'medium' }).format(new Date(profile.syncedAt))}</time></span>
          </div>
        </div>
      </div>
    </section>`;
}

function renderSkills(): string {
  const repoText = repos.map((repo) => [repo.name, repo.language, ...(repo.stack ?? []), ...(repo.topics ?? [])].join(' ').toLowerCase());
  return `
    <section class="section skills" id="skills">
      <div class="container">
        ${sectionHeading(t().skills.kicker, t().skills.title, t().skills.description)}
        <div class="skills-grid">
          ${skillGroups.map((group, index) => {
            const count = repos.filter((_, repoIndex) => group.items.some((item) => repoText[repoIndex].includes(item.toLowerCase()))).length;
            return `
              <article class="skill-card" data-reveal style="--delay:${index * 80}ms">
                <div class="skill-card-head"><span>${icon(group.icon)}</span><small>${number(count)} ${t().skills.count}</small></div>
                <h3>${t().skills.groups[group.id as keyof Copy['skills']['groups']]}</h3>
                <div class="skill-tags">${group.items.map((item) => `<span>${item}</span>`).join('')}</div>
              </article>`;
          }).join('')}
          <article class="workflow-card" data-reveal>
            <div class="workflow-title">${icon('terminal')}<h3>${t().skills.principleTitle}</h3></div>
            <ol>${t().skills.principles.map((item, index) => `<li><span>${String(index + 1).padStart(2, '0')}</span>${item}</li>`).join('')}</ol>
          </article>
        </div>
      </div>
    </section>`;
}

function renderContact(): string {
  return `
    <section class="section contact" id="contact">
      <div class="container">
        <div class="contact-card" data-reveal>
          <div class="contact-glow" aria-hidden="true"></div>
          <span class="section-kicker">${t().contact.kicker}</span>
          <h2>${t().contact.title.replace('\n', '<br>')}</h2>
          <p>${t().contact.description}</p>
          <div class="contact-actions">
            <a class="button button-primary" href="mailto:${profile.email}">${icon('mail')}${profile.email}${icon('arrowUp')}</a>
            <button class="button button-ghost" id="copy-email" type="button">${icon('copy')}<span>${t().contact.copyEmail}</span></button>
          </div>
          <div class="social-grid">
            <a href="${profile.github}" ${externalAttrs}>${icon('github')}<span><small>GitHub</small><b>@aghorbani84</b></span>${icon('arrowUp')}</a>
            <a href="${profile.x}" ${externalAttrs}>${icon('x')}<span><small>${t().contact.x}</small><b>@sir_abolfazl</b></span>${icon('arrowUp')}</a>
            <a href="${profile.telegram}" ${externalAttrs}>${icon('telegram')}<span><small>${t().contact.telegram}</small><b>@aghorbani_84</b></span>${icon('arrowUp')}</a>
            <a href="${profile.youtube}" ${externalAttrs}>${icon('youtube')}<span><small>${t().contact.youtube}</small><b>Abolfazl Ghorbani</b></span>${icon('arrowUp')}</a>
            <div>${icon('pin')}<span><small>${t().contact.location}</small><b id="local-time">--:--</b></span>${icon('clock')}</div>
          </div>
        </div>
      </div>
    </section>`;
}

function renderFooter(): string {
  return `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-main">
          <a class="brand" href="#top"><span class="brand-mark">AG</span><span class="brand-word">abolfazl<span>.dev</span></span></a>
          <p>${t().footer.rights}</p>
          <a class="back-top" href="#top">${t().footer.top}${icon('arrowUp')}</a>
        </div>
        <div class="footer-bottom">
          <span>${t().footer.built}</span>
          <span class="footer-separator"></span>
          <span>${t().footer.hosted}</span>
          <a href="${repos[0].url}" ${externalAttrs}>${t().footer.source} ${icon('github')}</a>
        </div>
      </div>
    </footer>`;
}

function renderPage(): void {
  heroScene?.destroy();
  heroScene = undefined;
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'fa' ? 'rtl' : 'ltr';
  document.title = t().metaTitle;
  document.querySelector('meta[name="description"]')?.setAttribute('content', locale === 'fa'
    ? 'رزومه و نمونه‌کارهای ابوالفضل قربانی؛ توسعه‌دهنده Rust، Go، TypeScript و Kotlin.'
    : 'Abolfazl Ghorbani’s résumé and project archive — Rust, Go, TypeScript and Kotlin developer.');

  app.innerHTML = `
    ${renderHeader()}
    <main id="main">${renderHero()}${renderAbout()}${renderFeatured()}${renderProjects()}${renderSkills()}${renderContact()}</main>
    ${renderFooter()}
    <dialog class="project-dialog" id="project-dialog" aria-label="${t().featured.details}"></dialog>`;

  dialog = document.querySelector<HTMLDialogElement>('#project-dialog');
  bindPageEvents();
  renderArchiveResults();
  setupReveal();
  setupCounters();
  updateClock();

  requestAnimationFrame(() => {
    const host = document.querySelector<HTMLElement>('#hero-scene');
    if (host) {
      try {
        heroScene = new HeroScene(host);
      } catch {
        host.classList.add('webgl-fallback');
      }
    }
  });
}

function bindPageEvents(): void {
  document.querySelector('#language-toggle')?.addEventListener('click', () => {
    const scroll = window.scrollY;
    locale = locale === 'fa' ? 'en' : 'fa';
    localStorage.setItem('portfolio-locale', locale);
    activeCategory = 'all';
    query = '';
    expanded = false;
    renderPage();
    window.scrollTo(0, scroll);
  });

  const menu = document.querySelector<HTMLDivElement>('#mobile-menu');
  const menuToggle = document.querySelector<HTMLButtonElement>('#menu-toggle');
  const closeMenu = () => {
    menu?.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  };
  menuToggle?.addEventListener('click', () => {
    const open = !menu?.classList.contains('open');
    menu?.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  });
  menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));

  document.querySelectorAll<HTMLElement>('[data-print]').forEach((button) => button.addEventListener('click', () => window.print()));

  const searchInput = document.querySelector<HTMLInputElement>('#repo-search');
  searchInput?.addEventListener('input', () => {
    query = searchInput.value;
    expanded = false;
    renderArchiveResults();
  });
  document.querySelectorAll<HTMLButtonElement>('[data-category]').forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.category as Category | 'all';
      expanded = false;
      document.querySelectorAll<HTMLButtonElement>('[data-category]').forEach((chip) => {
        const active = chip === button;
        chip.classList.toggle('active', active);
        chip.setAttribute('aria-pressed', String(active));
      });
      renderArchiveResults();
    });
  });
  document.querySelector('#repo-more')?.addEventListener('click', () => {
    expanded = !expanded;
    renderArchiveResults();
    if (!expanded) document.querySelector('#projects')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.querySelector('#copy-email')?.addEventListener('click', async (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    const label = button.querySelector('span')!;
    try {
      await navigator.clipboard.writeText(profile.email);
    } catch {
      const input = document.createElement('textarea');
      input.value = profile.email;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    label.textContent = t().contact.copied;
    button.classList.add('copied');
    window.setTimeout(() => {
      label.textContent = t().contact.copyEmail;
      button.classList.remove('copied');
    }, 2200);
  });

  const dialogElement = dialog;
  dialogElement?.addEventListener('click', (event) => {
    if (event.target === dialogElement) dialogElement.close();
  });
}

function openProject(name: string): void {
  const repo = repos.find((item) => item.name === name);
  if (!repo || !dialog) return;
  const color = languageColors[repo.language] ?? '#b9f572';
  dialog.style.setProperty('--dialog-accent', color);
  dialog.innerHTML = `
    <div class="dialog-top"><span class="dialog-language"><i></i>${repo.language}</span>${statusBadge(repo)}<button class="icon-button" type="button" data-close aria-label="${t().dialog.close}">${icon('close')}</button></div>
    <div class="dialog-glyph" aria-hidden="true">${(repo.title ?? repo.name).slice(0, 2)}</div>
    <h2 id="dialog-title">${repo.title ?? repo.name}</h2>
    <p class="dialog-description">${repo[locale]}</p>
    ${repo.stack?.length ? `<h3>${t().dialog.stack}</h3><div class="stack-list">${repo.stack.map((item) => `<span>${item}</span>`).join('')}</div>` : ''}
    ${repo.topics?.length ? `<h3>${t().dialog.topics}</h3><div class="stack-list topics">${repo.topics.map((item) => `<span>#${item}</span>`).join('')}</div>` : ''}
    <div class="dialog-actions">
      <a class="button button-primary" href="${repo.url}" ${externalAttrs}>${icon('github')}${t().dialog.open}</a>
      ${repo.live ? `<a class="button button-ghost" href="${repo.live}" ${externalAttrs}>${icon('external')}${t().dialog.live}</a>` : ''}
    </div>`;
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.querySelector('[data-close]')?.addEventListener('click', () => dialog?.close());
  dialog.showModal();
}

function setupReveal(): void {
  const elements = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    elements.forEach((element) => element.classList.add('revealed'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -45px' });
  elements.forEach((element) => observer.observe(element));
}

function setupCounters(): void {
  const stats = document.querySelector('.hero-stats');
  if (!stats || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const values = [profile.repoCount, profile.originalCount, profile.liveCount, 7];
  const nodes = stats.querySelectorAll<HTMLElement>('strong');
  let played = false;
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || played) return;
    played = true;
    values.forEach((value, index) => {
      const start = performance.now();
      const duration = 900 + index * 120;
      const tick = (now: number) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        nodes[index].textContent = number(Math.round(value * eased));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    observer.disconnect();
  });
  observer.observe(stats);
}

function updateClock(): void {
  const clock = document.querySelector('#local-time');
  if (!clock) return;
  clock.textContent = new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-GB', {
    timeZone: 'Asia/Tehran',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
}

function bindGlobalEvents(): void {
  document.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-detail]');
    if (target?.dataset.detail) openProject(target.dataset.detail);
  });

  document.addEventListener('keydown', (event) => {
    const input = document.querySelector<HTMLInputElement>('#repo-search');
    if (event.key === '/' && input && document.activeElement !== input && !dialog?.open) {
      event.preventDefault();
      input.focus();
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (event.key === 'Escape') {
      document.querySelector('#mobile-menu')?.classList.remove('open');
      document.body.classList.remove('menu-open');
    }
  });

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      document.querySelector('#site-header')?.classList.toggle('scrolled', window.scrollY > 24);
      const marker = window.scrollY + window.innerHeight * 0.35;
      let current = '';
      ['about', 'featured', 'projects', 'skills', 'contact'].forEach((id) => {
        const section = document.getElementById(id);
        if (section && section.offsetTop <= marker) current = id;
      });
      document.querySelectorAll('[data-nav]').forEach((link) => link.classList.toggle('active', link.getAttribute('data-nav') === current));
      ticking = false;
    });
  }, { passive: true });

  window.addEventListener('beforeprint', () => {
    expanded = true;
    renderArchiveResults();
  });
  window.addEventListener('afterprint', () => {
    expanded = false;
    renderArchiveResults();
  });

  window.setInterval(updateClock, 30_000);
  window.addEventListener('pagehide', () => heroScene?.destroy(), { once: true });
}

renderPage();
bindGlobalEvents();