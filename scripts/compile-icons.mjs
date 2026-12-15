#!/usr/bin/env node
/**
 * Iconbox compiler.
 *
 * Downloads every package in scripts/sources.mjs from the npm registry,
 * checks its declared license against the open-source allowlist, extracts
 * the SVGs, sanitizes and normalizes them, and writes:
 *
 *   public/icons/<set>/<variant>/<name>.svg   the served icons
 *   public/icons/<set>/LICENSE.txt           the set's own license text
 *   data/generated/manifest.json             the searchable catalog
 *
 * Nothing paid or proprietary can enter the catalog: a set whose license is
 * missing, unknown, non-commercial or not on the allowlist is skipped.
 *
 * Usage:
 *   node scripts/compile-icons.mjs              compile everything
 *   node scripts/compile-icons.mjs --inspect    show each package's layout
 *   node scripts/compile-icons.mjs --only=lucide,tabler-icons
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { SOURCES } from './sources.mjs';
import { CATEGORIES, assignCategories, buildSynonymMap, categoryIndex } from './taxonomy.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ICON_DIR = join(ROOT, 'public', 'icons');
const MANIFEST_PATH = join(ROOT, 'public', 'manifest.json');

// Licenses that let anyone use the icons for free. Anything else (including
// missing licenses and NonCommercial variants) is rejected.
const OPEN_LICENSES = new Set([
  '0BSD', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'BlueOak-1.0.0',
  'CC0-1.0', 'CC-BY-3.0', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'ISC', 'MIT', 'MIT-0',
  'MPL-2.0', 'OFL-1.1', 'Unlicense', 'WTFPL',
]);

const args = process.argv.slice(2);
const inspect = args.includes('--inspect');
const onlyArg = args.find((a) => a.startsWith('--only='));
const only = onlyArg ? new Set(onlyArg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean)) : null;

// ---------------------------------------------------------------------------
// tar.gz parsing (npm tarballs are plain ustar, sometimes with pax headers)
// ---------------------------------------------------------------------------

function readString(buf, start, len) {
  const slice = buf.subarray(start, start + len);
  const end = slice.indexOf(0);
  return slice.subarray(0, end === -1 ? len : end).toString('utf8').trim();
}

function parseOctal(buf, start, len) {
  const text = readString(buf, start, len);
  return text ? parseInt(text, 8) || 0 : 0;
}

function parsePax(data) {
  const out = {};
  let i = 0;
  while (i < data.length) {
    const space = data.indexOf(32, i);
    if (space === -1) break;
    const len = parseInt(data.subarray(i, space).toString('utf8'), 10);
    if (!len || len <= 0) break;
    const record = data.subarray(space + 1, i + len - 1).toString('utf8');
    const eq = record.indexOf('=');
    if (eq !== -1) out[record.slice(0, eq)] = record.slice(eq + 1);
    i += len;
  }
  return out;
}

function parseTar(buf) {
  const entries = [];
  let offset = 0;
  let paxPath = null;
  let longName = null;
  while (offset + 512 <= buf.length) {
    const header = buf.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const name = readString(header, 0, 100);
    const prefix = readString(header, 345, 155);
    const size = parseOctal(header, 124, 12);
    const type = String.fromCharCode(header[156] || 48);
    const data = buf.subarray(offset + 512, offset + 512 + size);
    offset += 512 + Math.ceil(size / 512) * 512;

    if (type === 'x') {
      paxPath = parsePax(data).path ?? paxPath;
      continue;
    }
    if (type === 'L') {
      longName = data.toString('utf8').replace(/\0+$/, '');
      continue;
    }
    const entryName = paxPath ?? longName ?? (prefix ? `${prefix}/${name}` : name);
    paxPath = null;
    longName = null;
    if (type === '0' || type === '\0' || type === '') entries.push({ name: entryName, data });
  }
  return entries;
}

// ---------------------------------------------------------------------------
// fetching
// ---------------------------------------------------------------------------

const packages = new Map();

async function packageFiles(pkg) {
  if (packages.has(pkg)) return packages.get(pkg);
  const metaRes = await fetch(`https://registry.npmjs.org/${pkg}/latest`);
  if (!metaRes.ok) throw new Error(`registry lookup failed for ${pkg}: HTTP ${metaRes.status}`);
  const meta = await metaRes.json();
  const tarRes = await fetch(meta.dist.tarball);
  if (!tarRes.ok) throw new Error(`tarball download failed for ${pkg}: HTTP ${tarRes.status}`);
  const entries = parseTar(gunzipSync(Buffer.from(await tarRes.arrayBuffer())));
  const value = { meta, files: new Map(entries.map((e) => [e.name, e.data])) };
  packages.set(pkg, value);
  return value;
}

// Declared licenses are written in many shapes; map the common ones to SPDX.
const LICENSE_ALIASES = [
  [/apache[-\s]*(license[-\s]*)?2(\.0)?/i, 'Apache-2.0'],
  [/cc[-\s]*0[-\s]*1(\.0)?/i, 'CC0-1.0'],
  [/cc[-\s]*by[-\s]*sa[-\s]*4(\.0)?/i, 'CC-BY-SA-4.0'],
  [/cc[-\s]*by[-\s]*4(\.0)?/i, 'CC-BY-4.0'],
  [/cc[-\s]*by[-\s]*3(\.0)?/i, 'CC-BY-3.0'],
  [/^mit$/i, 'MIT'],
  [/^isc$/i, 'ISC'],
  [/bsd[-\s]*3/i, 'BSD-3-Clause'],
  [/bsd[-\s]*2/i, 'BSD-2-Clause'],
  [/mpl[-\s]*2/i, 'MPL-2.0'],
  [/ofl[-\s]*1/i, 'OFL-1.1'],
  [/unlicense/i, 'Unlicense'],
];

function normalizeLicense(text) {
  const trimmed = (text ?? '').trim();
  for (const [pattern, spdx] of LICENSE_ALIASES) if (pattern.test(trimmed)) return spdx;
  return trimmed;
}

function licenseOf(meta) {
  const raw = meta.license;
  let text = '';
  if (typeof raw === 'string') text = raw;
  else if (raw && typeof raw === 'object') text = raw.type ?? '';
  if (!text.trim()) return 'UNKNOWN';
  // "(MIT OR Apache-2.0)" -> first allowlisted candidate
  const tokens = text.replace(/[()]/g, ' ').split(/\s+(?:OR|AND)\s+|\s+/).map((s) => s.trim()).filter(Boolean);
  for (const token of tokens) {
    const normalized = normalizeLicense(token);
    if (OPEN_LICENSES.has(normalized)) return normalized;
  }
  return normalizeLicense(text);
}

function licenseAllowed(license) {
  return OPEN_LICENSES.has(license);
}

// ---------------------------------------------------------------------------
// SVG normalization
// ---------------------------------------------------------------------------

const MONO_COLOR = /^(#(?:0{3,6}|111(?:111)?|222(?:222)?|333(?:333)?|212121|1a1a1a)|black|currentcolor)$/i;

function sanitizeSvg(svg) {
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\b(href|xlink:href)\s*=\s*("javascript:[^"]*"|'javascript:[^']*')/gi, '');
}

function normalizeColors(svg) {
  // Collect the literal colours first. A single-colour icon is monochrome:
  // its colour becomes currentColor, so it can be recoloured like any other.
  // currentColor counts as its own colour so a second pass over an already
  // normalized icon cannot flatten a two-tone icon into one colour.
  const colors = new Set();
  for (const match of svg.matchAll(/\b(?:fill|stroke)\s*=\s*"([^"]*)"/g)) {
    const value = match[1].trim();
    if (!value || value === 'none' || value.startsWith('url(')) continue;
    colors.add(value.toLowerCase());
  }

  if (colors.size === 1) {
    const [single] = colors;
    if (single === 'currentcolor') return svg;
    const escaped = single.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return svg.replace(new RegExp(`(fill|stroke)="\\s*${escaped}\\s*"`, 'gi'), '$1="currentColor"');
  }

  return svg.replace(/\b(fill|stroke)\s*=\s*"([^"]*)"/g, (match, attr, value) => {
    const v = value.trim();
    if (!v || v === 'none' || v.toLowerCase() === 'currentcolor') return match;
    if (MONO_COLOR.test(v)) return `${attr}="currentColor"`;
    return match;
  });
}

function ensureRoot(svg) {
  let out = svg
    .trim()
    .replace(/^\uFEFF/, '')
    .replace(/^<\?xml[^>]*\?>\s*/i, '')
    .replace(/^<!--[\s\S]*?-->\s*/, '');
  if (!/^<svg[\s>]/i.test(out)) return null;
  if (!/xmlns\s*=/.test(out)) out = out.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  if (!/viewBox\s*=/.test(out)) {
    const width = out.match(/\bwidth\s*=\s*"([\d.]+)(?:px)?"/i);
    const height = out.match(/\bheight\s*=\s*"([\d.]+)(?:px)?"/i);
    const box = width && height ? `0 0 ${width[1]} ${height[1]}` : '0 0 24 24';
    out = out.replace(/<svg\b/i, `<svg viewBox="${box}"`);
  }
  return out.replace(/\r\n?/g, '\n') + '\n';
}

function viewBoxOf(svg) {
  const match = svg.match(/viewBox\s*=\s*"([^"]+)"/i);
  return match ? match[1].trim().replace(/\s+/g, ' ') : '0 0 24 24';
}

/**
 * True when the SVG still paints a literal colour after normalization -
 * i.e. it is a multi-colour icon (a brand mark, an emoji) that cannot be
 * recoloured by currentColor.
 */
function isColored(svg) {
  for (const match of svg.matchAll(/\b(?:fill|stroke)\s*=\s*"([^"]*)"/g)) {
    const value = match[1].trim();
    if (!value || value === 'none' || value.toLowerCase() === 'currentcolor' || value.startsWith('url(')) continue;
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// naming
// ---------------------------------------------------------------------------

function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[-._]+|[-._]+$/g, '')
    .replace(/-{2,}/g, '-');
}

function setSlug(label) {
  return slug(label);
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

async function main() {
  const selected = SOURCES.filter((s) => !only || only.has(setSlug(s.label)) || only.has(s.pkg));
  console.log(`Iconbox compiler: ${selected.length} source(s)${inspect ? ' (inspect only)' : ''}\n`);

  const manifestIcons = [];
  const manifestSets = [];

  for (const source of selected) {
    const id = setSlug(source.label);
    try {
      const { meta, files } = await packageFiles(source.pkg);

      // Collect the set's icons: raw .svg files, or an Iconify collection
      // (icons.json bodies + info.json license metadata).
      let license = licenseOf(meta);
      let licenseText = null;
      let entries = [];

      if (source.format === 'iconify') {
        const info = JSON.parse(files.get('package/info.json')?.toString('utf8') ?? '{}');
        const collection = JSON.parse(files.get('package/icons.json')?.toString('utf8') ?? '{}');
        if (info.license?.spdx) license = normalizeLicense(info.license.spdx);
        licenseText =
          `${source.label} icons\nLicense: ${info.license?.title ?? license}` +
          `${info.license?.url ? `\n${info.license.url}` : ''}\nGathered via Iconify (https://iconify.design).\n`;
        const width = collection.width ?? 16;
        const height = collection.height ?? 16;
        entries = Object.entries(collection.icons ?? {}).map(([name, icon]) => ({
          variant: '',
          name,
          svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${icon.width ?? width} ${icon.height ?? height}">${icon.body}</svg>`,
        }));

        if (inspect) {
          console.log(`${source.label}  [${source.pkg}@${meta.version}]  license: ${license}  icons: ${entries.length}`);
          console.log(`    sample: ${entries.slice(0, 4).map((entry) => entry.name).join(', ')}\n`);
          continue;
        }
      } else {
        const prefix = source.root ? `package/${source.root.replace(/^\/+|\/+$/g, '')}/` : 'package/';
        const svgs = [...files.entries()]
          .filter(([name]) => name.startsWith(prefix) && name.toLowerCase().endsWith('.svg'))
          .map(([name, data]) => ({ rel: name.slice(prefix.length), data }))
          .filter(({ rel }) => (!source.include || source.include.test(rel)) && (!source.exclude || !source.exclude.test(rel)))
          .sort((a, b) => a.rel.localeCompare(b.rel));

        if (inspect) {
          console.log(`${source.label}  [${source.pkg}@${meta.version}]  license: ${license}  svgs: ${svgs.length}`);
          console.log(`    e.g. ${svgs.slice(0, 3).map((entry) => entry.rel).join(', ')}`);
          const dirs = new Map();
          for (const { rel } of svgs) {
            const parts = rel.split('/');
            const key = parts.slice(0, Math.min(2, parts.length - 1)).join('/') || '(root files)';
            dirs.set(key, (dirs.get(key) ?? 0) + 1);
          }
          for (const [dir, count] of [...dirs.entries()].sort()) console.log(`    ${dir}: ${count}`);
          console.log('');
          continue;
        }

        const licenseEntry = [...files.entries()].find(([name]) => /^package\/(license|licence|copying)(\.|$)/i.test(name));
        if (licenseEntry) licenseText = licenseEntry[1].toString('utf8');

        entries = svgs.map(({ rel, data }) => {
          const segments = rel.split('/');
          const file = segments.pop().replace(/\.svg$/i, '');
          return {
            variant: segments.map(slug).filter((segment) => segment && segment !== 'svg').join('/'),
            name: slug(file) || 'icon',
            svg: data.toString('utf8'),
          };
        });
      }

      if (!licenseAllowed(license)) {
        console.warn(`SKIP ${source.label}: license "${license}" is not open source\n`);
        continue;
      }
      if (entries.length === 0) {
        console.warn(`SKIP ${source.label}: no icons found\n`);
        continue;
      }

      const usedIds = new Set();
      let count = 0;
      for (const entry of entries) {
        const svg = ensureRoot(normalizeColors(sanitizeSvg(entry.svg)));
        if (!svg) continue;

        const variant = entry.variant;
        const name = slug(entry.name) || 'icon';
        let iconId = `${id}/${variant ? `${variant}/` : ''}${name}`;
        if (usedIds.has(iconId)) {
          let n = 2;
          while (usedIds.has(`${iconId}-${n}`)) n += 1;
          iconId = `${iconId}-${n}`;
        }
        usedIds.add(iconId);

        const filePath = join(ICON_DIR, `${iconId}.svg`);
        await mkdir(dirname(filePath), { recursive: true });
        await writeFile(filePath, svg);

        // Categories come from the name, the variant folders and the set -
        // never from the filename alone. Colored icons get their own
        // category straight from the drawing.
        const categories = assignCategories({ name, variant, setLabel: source.label, setId: id })
          .map(categoryIndex)
          .filter((index) => index >= 0);
        if (isColored(svg)) {
          const colored = categoryIndex('colored');
          if (!categories.includes(colored)) categories.push(colored);
        }
        manifestIcons.push({ id: iconId, c: categories });
        count += 1;
      }

      // Keep the set's license text next to its icons for attribution.
      if (licenseText) {
        await mkdir(join(ICON_DIR, id), { recursive: true });
        await writeFile(join(ICON_DIR, id, 'LICENSE.txt'), licenseText);
      }

      const repo = typeof meta.repository === 'string' ? meta.repository : meta.repository?.url;
      manifestSets.push({
        id,
        label: source.label,
        license,
        source: source.homepage ?? (repo ? repo.replace(/^git\+/, '').replace(/\.git$/, '') : `https://www.npmjs.com/package/${source.pkg}`),
        npm: `${source.pkg}@${meta.version}`,
        count,
      });
      console.log(`OK   ${source.label}: ${count} icons  (${license})\n`);
    } catch (error) {
      console.warn(`SKIP ${source.label}: ${error.message}\n`);
    }
  }

  if (inspect) return;

  // A --only run keeps every set it did not rebuild. (Loops, not spread:
  // pushing 150k+ entries as arguments overflows the call stack.)
  if (only) {
    try {
      const previous = JSON.parse(await readFile(MANIFEST_PATH, 'utf8'));
      const selectedIds = new Set(selected.map((s) => setSlug(s.label)));
      for (const set of previous.sets ?? []) if (!selectedIds.has(set.id)) manifestSets.push(set);
      for (const icon of previous.icons ?? []) {
        const set = String(icon.id).split('/')[0];
        if (!selectedIds.has(set)) manifestIcons.push(icon);
      }
    } catch {
      // no previous manifest: the run's output is the whole catalog
    }
  }

  manifestIcons.sort((a, b) => a.id.localeCompare(b.id));
  manifestSets.sort((a, b) => a.label.localeCompare(b.label));
  const manifest = {
    generatedAt: new Date().toISOString(),
    totals: { icons: manifestIcons.length, sets: manifestSets.length },
    categories: CATEGORIES.map(({ id, label, parent }) => ({ id, label, ...(parent ? { parent } : {}) })),
    synonyms: buildSynonymMap(),
    sets: manifestSets,
    icons: manifestIcons,
  };
  await mkdir(dirname(MANIFEST_PATH), { recursive: true });
  await writeFile(MANIFEST_PATH, JSON.stringify(manifest));
  console.log(`Wrote ${manifestIcons.length} icons from ${manifestSets.length} sets -> public/manifest.json`);
}

// Only wipe and recompile when this file is the entry point. sync-icons.mjs
// imports the helpers above without triggering a rebuild.
const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
const selfPath = fileURLToPath(import.meta.url);
const isDirectRun =
  !!invokedPath && (process.platform === 'win32' ? invokedPath.toLowerCase() === selfPath.toLowerCase() : invokedPath === selfPath);

if (isDirectRun) {
  if (!inspect) {
    if (only) {
      for (const source of SOURCES.filter((s) => only.has(setSlug(s.label)) || only.has(s.pkg))) {
        await rm(join(ICON_DIR, setSlug(source.label)), { recursive: true, force: true });
      }
    } else {
      await rm(ICON_DIR, { recursive: true, force: true });
    }
  }
  await main();
}

// Imported (not run) by scripts/sync-icons.mjs: the incremental sync reuses
// the exact same normalization pipeline so dropped-in icons behave exactly
// like compiled ones.
export {
  ICON_DIR,
  MANIFEST_PATH,
  OPEN_LICENSES,
  ensureRoot,
  isColored,
  licenseAllowed,
  licenseOf,
  normalizeColors,
  normalizeLicense,
  sanitizeSvg,
  setSlug,
  slug,
};
