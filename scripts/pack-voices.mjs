// Pack the voice clips in dist/voice into ~150 KB bundles so the published game has a few
// hundred files instead of thousands. Writes dist/voice/index.json: key -> [pack, offset, length].
// The game fetches a pack once and slices each clip out of it.
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../dist/voice/', import.meta.url).pathname;
const linesFile = new URL('../voice/lines.json', import.meta.url).pathname;
if (!existsSync(join(dir, 'manifest.json'))) process.exit(0);
const keys = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
// Keep clips that play together close: numbers and word pieces, then each voice's lines.
const meta = new Map(JSON.parse(readFileSync(linesFile, 'utf8')).lines.map((l) => [l.key, l]));
const order = { number: 0, fragment: 1, sentence: 2 };
const sortKey = (k) => {
  const l = meta.get(k);
  if (!l) return [9, '', 0, k];
  return [order[l.kind], l.voice, l.kind === 'number' ? parseInt(l.text, 10) : 0, l.text];
};
keys.sort((a, b) => {
  const x = sortKey(a), y = sortKey(b);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
});
const LIMIT = 150_000;
const index = {};
let pack = 0, parts = [], size = 0;
const flush = () => {
  if (!parts.length) return;
  writeFileSync(join(dir, `p${pack}.mp3`), Buffer.concat(parts));
  pack++; parts = []; size = 0;
};
for (const k of keys) {
  const buf = readFileSync(join(dir, `${k}.mp3`));
  if (size + buf.length > LIMIT) flush();
  index[k] = [pack, size, buf.length];
  parts.push(buf);
  size += buf.length;
}
flush();
for (const f of readdirSync(dir)) if (/^[0-9a-z]+\.mp3$/.test(f) && !/^p\d+\.mp3$/.test(f)) rmSync(join(dir, f));
rmSync(join(dir, 'manifest.json'));
writeFileSync(join(dir, 'index.json'), JSON.stringify(index));
console.log(`dist/voice: ${keys.length} clips in ${pack} packs`);
