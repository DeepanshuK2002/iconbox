/**
 * Render every icon through the colour engine (all modes) and fail loudly
 * on crashes or surviving <style> blocks:
 *   node scripts/smoke-render.mjs
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderSvg } from '../lib/svg-colors.js';

const ROOT = join(process.cwd(), 'public', 'icons');
let total = 0;
let styled = 0;
let problems = 0;

for (const set of readdirSync(ROOT)) {
  const dir = join(ROOT, set);
  let files;
  try {
    files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.svg'));
  } catch {
    continue;
  }
  for (const file of files) {
    const rel = `${set}/${file}`;
    const svg = readFileSync(join(dir, file), 'utf8');
    total += 1;
    if (/<style[\s>]/i.test(svg)) styled += 1;
    try {
      const out = renderSvg(svg, { primary: '#34c759', secondary: '#0a84ff', secondaryOpacity: 0.5, strokeWidth: 2 });
      if (/<style[\s>]/i.test(out)) {
        console.log(`style survived: ${rel}`);
        problems += 1;
      }
      renderSvg(svg, { mode: 'original', primary: '#123456' });
      renderSvg(svg, {});
      renderSvg(svg, { primary: '#123456', swap: true, overrides: { '#ff0000': '#00ff00' } });
    } catch (error) {
      console.log(`FAIL ${rel}: ${error.message}`);
      problems += 1;
    }
  }
}

console.log(`rendered ${total} icons (${styled} contain style blocks), ${problems} problems`);
process.exit(problems > 0 ? 1 : 0);
