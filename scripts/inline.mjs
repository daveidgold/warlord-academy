// Inline the built JS and CSS into dist/index.html so the game is one file
// (easy to share, open offline, or publish anywhere).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
let html = readFileSync(join(dist, 'index.html'), 'utf8');
const assets = join(dist, 'assets');
for (const f of readdirSync(assets)) {
  const body = readFileSync(join(assets, f), 'utf8');
  if (f.endsWith('.js')) {
    html = html.replace(new RegExp(`<script[^>]*src="\\./assets/${f}"[^>]*></script>`),
      () => `<script type="module">${body}</script>`);
  } else if (f.endsWith('.css')) {
    html = html.replace(new RegExp(`<link[^>]*href="\\./assets/${f}"[^>]*>`), () => `<style>${body}</style>`);
  }
}
writeFileSync(join(dist, 'game.html'), html);
console.log(`dist/game.html: ${(html.length / 1024).toFixed(1)} KB`);
