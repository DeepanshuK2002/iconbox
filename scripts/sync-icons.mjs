#!/usr/bin/env node
/**
 * Incremental catalog sync - the "new icon shows up automatically" half of
 * the pipeline.
 *
 * The full compiler (compile-icons.mjs) downloads every package from npm,
 * which is right for CI but wrong for local drops: a recompile re-downloads
 * the world and wipes public/icons first, so a hand-placed SVG would not
 * survive it. This script only reads the tree on disk and reconciles
 * public/manifest.json with it:
 *
 *   node scripts/sync-icons.mjs                reconcile everything
 *   node scripts/sync-icons.mjs --dry-run      show what would change
 *   node scripts/sync-icons.mjs --allow-removal  bypass the partial-tree guard
 *
 * New files go through the exact same normalization pipeline as compiled
 * ones (sanitize -> single-colour currentColor -> root/viewBox fix), get
 * slugified names, collision-free ids and taxonomy categories. Nothing is
 * ever deleted from disk here - only manifest entries for files that are
 * really gone are dropped.
 *
 * scripts/watch-icons.mjs imports syncChanges() so a file landing during
 * `npm run dev` updates just that file instead of walking 169k paths.
 */
import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ICON_DIR,
  MANIFEST_PATH,
  ensureRoot,
  isColored,
  normalizeColors,
  sanitizeSvg,
  slug,
} from './compile-icons.mjs';
import { CATEGORIES, assignCategories, buildSynonymMap, categoryIndex } from './taxonomy.mjs';

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

/** "my-set" / "my_new_set" -> "My Set" (folder name only, never invented words). */
export function labelFromId(id) {
  return String(id)
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Best-effort license for a hand-dropped set: the compiler's own
 * "License: X" header first, then the opening lines of the license text.
 * "Custom" means "we could not tell" - it is shown verbatim in attribution.
 */
export function licenseFromText(text) {
  const declared = /^\s*License:\s*(.+)$/m.exec(text);
  if (declared) return declared[1].trim();
  const head = String(text).slice(0, 500);
  if (/Apache License/i.test(head)) return 'Apache-2.0';
  if (/\bMIT\b/i.test(head)) return 'MIT';
  if (/\bISC\b/i.test(head)) return 'ISC';
  if (/Mozilla Public License/i.test(head)) return 'MPL-2.0';
  if (/CC0/i.test(head)) return 'CC0-1.0';
  if (/Creative Commons/i.test(head)) return 'CC-BY-4.0';
  if (/Redistribution and use/i.test(head)) return 'BSD-3-Clause';
  if (/The Unlicense/i.test(head)) return 'Unlicense';
  if (/SIL Open Font License|\bOFL\b/i.test(head)) return 'OFL-1.1';
  return 'Custom';
}

async function pathExists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function readManifest(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return null;
  }
}

/** Write via a temp file so the dev server never reads a half-written manifest. */
async function writeManifest(path, manifest) {
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.tmp`;
  await writeFile(temp, JSON.stringify(manifest));
  await rename(temp, path);
}

function freshManifest() {
  return {
    generatedAt: '',
    totals: { icons: 0, sets: 0 },
    categories: CATEGORIES.map(({ id, label, parent }) => ({ id, label, ...(parent ? { parent } : {}) })),
    synonyms: buildSynonymMap(),
    sets: [],
    icons: [],
  };
}

/** Every path under dir (recursive), posix-separated; null when dir is absent. */
async function walkTree(dir) {
  try {
    const entries = await readdir(dir, { recursive: true });
    return entries.map((entry) => entry.split(sep).join('/'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

/**
 * The id a file would get, mirroring the compiler: everything must live in a
 * set folder, the name is slugged, variant folders are slugged too.
 * Returns null for files that are not icons (root-level drops, non-SVG).
 */
export function canonicalId(relPath) {
  const segments = relPath.split('/').filter(Boolean);
  if (segments.length < 2) return null;
  const file = segments.pop();
  if (!file.toLowerCase().endsWith('.svg')) return null;
  const setId = segments[0];
  const name = slug(file.slice(0, -4)) || 'icon';
  const variant = segments.slice(1).map(slug).filter((part) => part && part !== 'svg').join('/');
  return `${setId}/${variant ? `${variant}/` : ''}${name}`;
}

// ---------------------------------------------------------------------------
// per-file work
// ---------------------------------------------------------------------------

/**
 * Normalize one file, give it a canonical collision-free id (renaming the
 * file when needed, exactly like the compiler writes slugged paths) and
 * return its manifest entry. Updates ctx.ids as it goes.
 */
async function upsertFile(relPath, ctx) {
  const baseId = canonicalId(relPath);
  if (!baseId) return { skipped: relPath };

  const abs = join(ctx.iconDir, ...relPath.split('/'));
  let raw;
  try {
    raw = await readFile(abs, 'utf8');
  } catch {
    return { skipped: relPath };
  }

  const svg = ensureRoot(normalizeColors(sanitizeSvg(raw)));
  if (!svg) return { invalid: relPath };

  // Claim an id no other file owns: slug collisions get the compiler's -2.
  let id = baseId;
  let n = 1;
  for (;;) {
    const candidate = `${id}.svg`;
    if (candidate === relPath) break; // this file already owns its id
    if (!ctx.ids.has(id) && !(await pathExists(join(ctx.iconDir, ...candidate.split('/'))))) break;
    n += 1;
    id = `${baseId}-${n}`;
  }

  const targetRel = `${id}.svg`;
  const targetAbs = join(ctx.iconDir, ...targetRel.split('/'));
  const renamed = targetRel !== relPath;
  if (renamed && !ctx.dryRun) {
    await mkdir(dirname(targetAbs), { recursive: true });
    await rename(abs, targetAbs);
  }

  const wrote = svg !== raw;
  if (wrote && !ctx.dryRun) {
    await mkdir(dirname(targetAbs), { recursive: true });
    await writeFile(targetAbs, svg);
  }

  const segments = id.split('/');
  const setId = segments[0];
  const name = segments[segments.length - 1];
  const variant = segments.slice(1, -1).join('/');

  // Categories from the name, the variant folders and the set - the same
  // call the compiler makes, so drop-ins behave like compiled icons.
  const setLabel = ctx.setLabels.get(setId) ?? labelFromId(setId);
  const categories = assignCategories({ name, variant, setLabel, setId }).map(categoryIndex).filter((index) => index >= 0);
  if (isColored(svg)) {
    const colored = categoryIndex('colored');
    if (!categories.includes(colored)) categories.push(colored);
  }

  ctx.ids.add(id);
  return { id, setId, entry: { id, c: categories }, renamed, wrote };
}

/** Set entry for a folder we have never seen: derived label, honest license. */
async function makeSetEntry(setId, iconDir) {
  let license = 'Custom';
  try {
    const text = await readFile(join(iconDir, ...setId.split('/'), 'LICENSE.txt'), 'utf8');
    license = licenseFromText(text);
  } catch {
    // No license file: say "Custom" rather than invent an SPDX id.
  }
  return { id: setId, label: labelFromId(setId), license, source: '', npm: '', count: 0 };
}

/** Rebuild set counts and totals from the icon list (compile parity). */
async function applySetCounts(manifest, iconDir) {
  const counts = new Map();
  for (const entry of manifest.icons) {
    const setId = entry.id.split('/')[0];
    counts.set(setId, (counts.get(setId) ?? 0) + 1);
  }
  const existingById = new Map(manifest.sets.map((set) => [set.id, set]));
  const sets = [];
  for (const [setId, count] of counts) {
    const existing = existingById.get(setId) ?? (await makeSetEntry(setId, iconDir));
    sets.push({ ...existing, count });
  }
  sets.sort((a, b) => a.label.localeCompare(b.label));
  manifest.sets = sets;
  manifest.totals = { icons: manifest.icons.length, sets: sets.length };
}

function makeContext(manifest, iconDir, dryRun) {
  const setLabels = new Map(manifest.sets.map((set) => [set.id, set.label]));
  return {
    iconDir,
    dryRun,
    ids: new Set(manifest.icons.map((icon) => icon.id)),
    setLabels,
  };
}

function snapshot(manifest) {
  return JSON.stringify({ icons: manifest.icons, sets: manifest.sets, totals: manifest.totals });
}

// ---------------------------------------------------------------------------
// public API
// ---------------------------------------------------------------------------

/**
 * Reconcile the whole tree with the manifest.
 * status: "ok" | "no-tree" | "guarded"
 */
export async function syncAll(options = {}) {
  const iconDir = options.iconDir ?? ICON_DIR;
  const manifestPath = options.manifestPath ?? MANIFEST_PATH;
  const dryRun = !!options.dryRun;

  const files = await walkTree(iconDir);
  if (files === null) return { status: 'no-tree', iconDir };

  const previous = await readManifest(manifestPath);
  const manifest = previous ?? freshManifest();
  const before = previous ? snapshot(previous) : null;

  const svgFiles = files.filter((file) => file.toLowerCase().endsWith('.svg')).sort();
  const present = new Set(svgFiles.map((file) => file.slice(0, -4)));
  const ctx = makeContext(manifest, iconDir, dryRun);

  // 1. files on disk that the manifest does not know yet
  const added = [];
  for (const relPath of svgFiles) {
    const pathId = relPath.slice(0, -4);
    if (ctx.ids.has(pathId)) continue; // already catalogued
    const result = await upsertFile(relPath, ctx);
    if (!result.id) continue;
    manifest.icons.push(result.entry);
    present.delete(pathId); // the file may have been renamed to its slug
    present.add(result.id);
    added.push(result.id);
  }

  // 2. manifest entries whose file is gone
  const stale = manifest.icons.filter((entry) => !present.has(entry.id)).map((entry) => entry.id);

  // A tree missing most of the catalog is almost always a partial checkout,
  // an interrupted compile or a runaway delete - never rewrite on a hunch.
  const previousCount = previous?.icons?.length ?? 0;
  if (stale.length > 0 && previousCount >= 20 && stale.length > previousCount / 2 && !options.allowMassRemoval) {
    return { status: 'guarded', stale: stale.length, total: previousCount, iconDir };
  }

  if (stale.length > 0) {
    const drop = new Set(stale);
    manifest.icons = manifest.icons.filter((entry) => !drop.has(entry.id));
  }

  await applySetCounts(manifest, iconDir);
  manifest.icons.sort((a, b) => a.id.localeCompare(b.id));

  const changed = before !== snapshot(manifest);
  if (changed && !dryRun) {
    manifest.generatedAt = new Date().toISOString();
    await writeManifest(manifestPath, manifest);
  }

  return {
    status: 'ok',
    added: added.length,
    removed: stale.length,
    icons: manifest.icons.length,
    sets: manifest.sets.length,
    changed,
    dryRun,
  };
}

/**
 * Targeted sync for a batch of paths that just changed (relative to the
 * icon dir, either separator). Adds, updates, removes and rewrites only
 * what the batch touches - fast enough for a file watcher.
 */
export async function syncChanges(paths, options = {}) {
  const iconDir = options.iconDir ?? ICON_DIR;
  const manifestPath = options.manifestPath ?? MANIFEST_PATH;
  const dryRun = !!options.dryRun;

  const previous = await readManifest(manifestPath);
  if (!previous) return syncAll(options); // never synced: do a full pass

  const manifest = previous;
  const before = snapshot(manifest);
  const ctx = makeContext(manifest, iconDir, dryRun);
  const byId = new Map(manifest.icons.map((entry) => [entry.id, entry]));
  const setById = new Map(manifest.sets.map((set) => [set.id, set]));

  const added = [];
  const removed = [];
  const recategorised = [];
  let normalized = 0;
  let licenses = 0;

  const drop = (id) => {
    const entry = byId.get(id);
    if (!entry) return false;
    // fs.watch can emit spurious or partial paths on Windows; never drop an
    // icon whose SVG is still on disk.
    if (existsSync(join(iconDir, ...id.split('/')) + '.svg')) return false;
    const index = manifest.icons.indexOf(entry);
    if (index >= 0) manifest.icons.splice(index, 1);
    byId.delete(id);
    return true;
  };

  const queue = [...new Set(paths.map((path) => String(path).split('\\').join('/')).filter(Boolean))];

  for (const relPath of queue) {
    const lower = relPath.toLowerCase();

    if (lower.endsWith('.svg')) {
      const abs = join(iconDir, ...relPath.split('/'));
      if (await pathExists(abs)) {
        const pathId = relPath.slice(0, -4);
        const existing = byId.get(pathId);
        const result = await upsertFile(relPath, ctx);
        if (!result.id) continue;
        if (result.wrote) normalized += 1;
        if (existing && existing.id === result.id) {
          // Known icon whose content changed: reclassify in place.
          if (JSON.stringify(existing.c) !== JSON.stringify(result.entry.c)) {
            existing.c = result.entry.c;
            recategorised.push(result.id);
          }
        } else {
          manifest.icons.push(result.entry);
          byId.set(result.id, result.entry);
          added.push(result.id);
        }
        if (result.renamed && pathId !== result.id && drop(pathId)) removed.push(pathId);
      } else if (drop(relPath.slice(0, -4))) {
        removed.push(relPath.slice(0, -4));
      }
      continue;
    }

    if (/(^|\/)license\.txt$/i.test(relPath)) {
      const setId = relPath.split('/')[0];
      const entry = setById.get(setId);
      if (entry) {
        try {
          const parsed = licenseFromText(await readFile(join(iconDir, ...relPath.split('/')), 'utf8'));
          // Never downgrade a known SPDX id to "Custom" on a re-parse.
          if (parsed !== 'Custom' || entry.license === 'Custom') {
            entry.license = parsed;
            licenses += 1;
          }
        } catch {
          // License file removed: keep what the manifest already records.
        }
      }
      continue;
    }

    // A directory event: reconcile its subtree (folder dropped in, renamed
    // or deleted wholesale - file-level events do not always fire for these).
    const abs = join(iconDir, ...relPath.split('/'));
    const info = await stat(abs).catch(() => null);
    if (info?.isDirectory()) {
      const inner = await walkTree(abs);
      if (inner === null) continue;
      const svgRel = inner
        .filter((file) => file.toLowerCase().endsWith('.svg'))
        .map((file) => `${relPath}/${file}`)
        .sort();
      const subtreePresent = new Set(svgRel.map((file) => file.slice(0, -4)));
      for (const file of svgRel) {
        const pathId = file.slice(0, -4);
        if (ctx.ids.has(pathId)) continue;
        const result = await upsertFile(file, ctx);
        if (!result.id) continue;
        manifest.icons.push(result.entry);
        byId.set(result.id, result.entry);
        subtreePresent.delete(pathId);
        subtreePresent.add(result.id);
        added.push(result.id);
      }
      for (const entry of [...manifest.icons]) {
        if ((entry.id === relPath || entry.id.startsWith(`${relPath}/`)) && !subtreePresent.has(entry.id)) {
          if (drop(entry.id)) removed.push(entry.id);
        }
      }
      continue;
    }

    // Gone: everything that lived under this path goes with it.
    for (const entry of [...manifest.icons]) {
      if (entry.id === relPath || entry.id.startsWith(`${relPath}/`)) {
        if (drop(entry.id)) removed.push(entry.id);
      }
    }
  }

  const membershipChanged = added.length > 0 || removed.length > 0;
  if (membershipChanged) await applySetCounts(manifest, iconDir);

  const changed = before !== snapshot(manifest);
  if (changed && !dryRun) {
    manifest.generatedAt = new Date().toISOString();
    manifest.icons.sort((a, b) => a.id.localeCompare(b.id));
    await writeManifest(manifestPath, manifest);
  }

  return {
    status: 'ok',
    added: added.length,
    removed: removed.length,
    recategorised: recategorised.length,
    normalized,
    licenses,
    icons: manifest.icons.length,
    sets: manifest.sets.length,
    changed,
    dryRun,
    addedIds: added,
    removedIds: removed,
  };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
const selfPath = fileURLToPath(import.meta.url);
const isDirectRun =
  !!invokedPath && (process.platform === 'win32' ? invokedPath.toLowerCase() === selfPath.toLowerCase() : invokedPath === selfPath);

if (isDirectRun) {
  const result = await syncAll({
    dryRun: process.argv.includes('--dry-run'),
    allowMassRemoval: process.argv.includes('--allow-removal'),
  });

  if (result.status === 'no-tree') {
    console.log('No icon tree at public/icons - run npm run compile:icons first.');
  } else if (result.status === 'guarded') {
    console.warn(
      `Refusing to drop ${result.stale} of ${result.total} icons: public/icons looks incomplete. ` +
        'Run npm run compile:icons to rebuild, or pass --allow-removal if you really mean it.',
    );
    process.exitCode = 1;
  } else if (result.changed) {
    console.log(`Synced manifest: +${result.added} -${result.removed} -> ${result.icons} icons from ${result.sets} sets`);
  } else {
    console.log(`Manifest in step: ${result.icons} icons from ${result.sets} sets`);
  }
}
