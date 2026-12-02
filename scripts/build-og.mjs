#!/usr/bin/env node
/** Rasterises public/og-image.svg into a 1200×630 PNG for social previews. */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = await readFile(join(root, 'public/og-image.svg'));
const png = new Resvg(svg, {
  fitTo: { mode: 'width', value: 1200 },
  font: { loadSystemFonts: true },
}).render().asPng();

await writeFile(join(root, 'public/og-image.png'), png);
console.log(`public/og-image.png — ${(png.length / 1024).toFixed(0)} kB`);
