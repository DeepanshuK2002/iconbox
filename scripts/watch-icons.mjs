#!/usr/bin/env node
/**
 * Watches public/icons and keeps public/manifest.json in step while the
 * dev server runs: drop an SVG into a set folder (or a whole new folder)
 * and the next page load shows it - no compile, no download.
 *
 *   npm run watch:icons        on its own
 *   npm run dev                runs this next to `next dev`
 */
import { watch } from 'node:fs';
import { ICON_DIR } from './compile-icons.mjs';
import { syncAll, syncChanges } from './sync-icons.mjs';

const startup = await syncAll();
if (startup.status === 'no-tree') {
  console.error('[icons] No public/icons tree - run npm run compile:icons first.');
  process.exit(1);
}
if (startup.status === 'guarded') {
  console.error(
    `[icons] public/icons looks incomplete (${startup.stale} of ${startup.total} icons missing) - not touching the manifest. ` +
      'Run npm run compile:icons to rebuild.',
  );
  process.exit(1);
}
console.log(
  startup.changed
    ? `[icons] synced +${startup.added} -${startup.removed} -> ${startup.icons} icons from ${startup.sets} sets`
    : `[icons] manifest in step: ${startup.icons} icons from ${startup.sets} sets`,
);
console.log('[icons] watching public/icons - new SVGs appear on reload');

const pending = new Set();
let flushTimer = null;
let queue = Promise.resolve();

function log(message) {
  console.log(`[icons] ${message}`);
}

async function flush() {
  const paths = [...pending];
  pending.clear();
  if (paths.length === 0) return;

  queue = queue.then(async () => {
    try {
      const result = paths.length === 1 && paths[0] === '' ? await syncAll() : await syncChanges(paths);
      if (result.status === 'guarded') {
        log(`refusing to drop ${result.stale} of ${result.total} icons - tree looks incomplete`);
        return;
      }
      if (!result.changed && !result.normalized) return;
      const parts = [];
      if (result.added) parts.push(`+${result.added}`);
      if (result.removed) parts.push(`-${result.removed}`);
      if (result.recategorised) parts.push(`${result.recategorised} reclassified`);
      if (result.normalized) parts.push(`${result.normalized} normalized`);
      if (result.licenses) parts.push(`${result.licenses} license(s)`);
      log(`${parts.join(' ') || 'updated'} -> ${result.icons} icons from ${result.sets} sets`);
    } catch (error) {
      log(`sync failed: ${error.message}`);
    }
  });
  await queue;
}

let watcher;
try {
  watcher = watch(ICON_DIR, { recursive: true }, (_event, filename) => {
    // A null filename means "somewhere below" - fall back to a full pass.
    pending.add(filename ? String(filename) : '');
    clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, 300);
  });
} catch (error) {
  console.error(`[icons] cannot watch ${ICON_DIR}: ${error.message}`);
  process.exit(1);
}

function shutdown() {
  clearTimeout(flushTimer);
  watcher.close();
  // Let an in-flight sync finish so the manifest is never left half-written.
  queue.then(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
