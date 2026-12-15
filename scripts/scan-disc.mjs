/**
 * Find mono icons that contain a large centred disc painted together with
 * other shapes in the same colour (the "Atlassian blob" pattern): the disc
 * should become a 40% tint behind a full-strength glyph.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyseSvg } from '../lib/svg-colors.js';

const ROOT = join(process.cwd(), 'public', 'icons');
let scanned = 0;
const hits = [];

for (const set of readdirSync(ROOT)) {
  const dir = join(ROOT, set);
  let files;
  try { files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.svg')); } catch { continue; }
  for (const file of files) {
    const svg = readFileSync(join(dir, file), 'utf8');
    scanned += 1;
    let analysis;
    try { analysis = analyseSvg(svg); } catch { continue; }
    if (analysis.disc) hits.push(`${set}/${file}`);
  }
}

console.log(`scanned ${scanned} icons, ${hits.length} with a background disc`);
const bySet = new Map();
for (const h of hits) {
  const set = h.split('/')[0];
  bySet.set(set, (bySet.get(set) ?? 0) + 1);
}
console.log([...bySet.entries()].sort((a, b) => b[1] - a[1]).map(([s, n]) => `  ${s}: ${n}`).join('\n'));
console.log('samples:');
console.log(hits.slice(0, 40).map((h) => `  ${h}`).join('\n'));
