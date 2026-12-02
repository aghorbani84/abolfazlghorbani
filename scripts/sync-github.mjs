#!/usr/bin/env node
/**
 * Audits src/data/repos.ts against the live GitHub API.
 *
 *   node scripts/sync-github.mjs            # report drift
 *   GITHUB_TOKEN=... node scripts/sync-github.mjs --write
 *
 * Without --write it only prints a report, so it is safe to run in CI.
 * With --write it stores the raw snapshot in src/data/github-snapshot.json
 * (repo metadata only) and prints the repositories that are missing from
 * the curated catalogue, so the site never silently drops a project.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const USER = 'aghorbani84';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataFile = join(root, 'src/data/repos.ts');
const snapshotFile = join(root, 'src/data/github-snapshot.json');
const shouldWrite = process.argv.includes('--write');

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'abolfazlghorbani-portfolio-sync',
  'X-GitHub-Api-Version': '2022-11-28',
};
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get(path) {
  const response = await fetch(`https://api.github.com${path}`, { headers });
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status} for ${path}: ${await response.text()}`);
  }
  return response.json();
}

const [user, repos] = await Promise.all([
  get(`/users/${USER}`),
  get(`/users/${USER}/repos?per_page=100&sort=updated&type=owner`),
]);

const source = await readFile(dataFile, 'utf8');
const catalogued = new Set([...source.matchAll(/^\s{4}name: '([^']+)'/gm)].map((match) => match[1]));
const live = repos.map((repo) => repo.name);

const missing = live.filter((name) => !catalogued.has(name));
const stale = [...catalogued].filter((name) => !live.includes(name));
const pages = repos.filter((repo) => repo.has_pages).map((repo) => repo.name);

console.log(`@${user.login} — ${user.public_repos} public repositories`);
console.log(`Catalogue entries: ${catalogued.size}`);
console.log(`GitHub Pages: ${pages.length}`);
if (missing.length) console.log(`\nMissing from catalogue (${missing.length}):\n  ${missing.join('\n  ')}`);
if (stale.length) console.log(`\nNo longer on GitHub (${stale.length}):\n  ${stale.join('\n  ')}`);
if (!missing.length && !stale.length) console.log('\nCatalogue matches GitHub. ✅');

if (shouldWrite) {
  const snapshot = {
    syncedAt: new Date().toISOString(),
    user: {
      login: user.login,
      name: user.name,
      bio: user.bio,
      location: user.location,
      publicRepos: user.public_repos,
      followers: user.followers,
      avatar: user.avatar_url,
      htmlUrl: user.html_url,
    },
    repos: repos.map((repo) => ({
      name: repo.name,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      fork: repo.fork,
      archived: repo.archived,
      homepage: repo.homepage,
      topics: repo.topics,
      hasPages: repo.has_pages,
      htmlUrl: repo.html_url,
      pushedAt: repo.pushed_at,
    })),
    pages,
  };
  await writeFile(snapshotFile, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  console.log(`\nSnapshot written to ${snapshotFile}`);
}

if (missing.length || stale.length) process.exitCode = 1;
