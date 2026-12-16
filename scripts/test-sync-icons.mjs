/**
 * Incremental sync checks (new icons appear without a full compile):
 * node scripts/test-sync-icons.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { canonicalId, labelFromId, licenseFromText, syncAll, syncChanges } from './sync-icons.mjs';
import { normalizeColors } from './compile-icons.mjs';
import { categoryIndex } from './taxonomy.mjs';

let passed = 0;
let failed = 0;

async function check(label, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`ok   ${label}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${label}: ${error.message}`);
  }
}

const MONO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#000000" d="M5 12h14M13 6l6 6-6 6"/></svg>';
const MULTI = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect fill="#ff0000" width="12" height="12"/><rect x="12" fill="#0000ff" width="12" height="12"/></svg>';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'iconbox-sync-'));
  const iconDir = join(root, 'icons');
  mkdirSync(iconDir, { recursive: true });
  return { root, iconDir, manifestPath: join(root, 'manifest.json') };
}

function read(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function drop(f, relPath, svg) {
  const abs = join(f.iconDir, ...relPath.split('/'));
  mkdirSync(join(abs, '..'), { recursive: true });
  writeFileSync(abs, svg);
  return relPath;
}

// --- pure helpers ----------------------------------------------------------

await check('canonicalId mirrors the compiler id rules', () => {
  assert.equal(canonicalId('set/arrow.svg'), 'set/arrow');
  assert.equal(canonicalId('set/outline/arrow.svg'), 'set/outline/arrow');
  assert.equal(canonicalId('set/My Icon.svg'), 'set/my-icon');
  assert.equal(canonicalId('loose.svg'), null, 'root-level drops are not icons');
  assert.equal(canonicalId('set/notes.txt'), null);
});

await check('labelFromId and licenseFromText are honest', () => {
  assert.equal(labelFromId('my-new-set'), 'My New Set');
  assert.equal(licenseFromText('MIT License\n\nPermission is hereby granted'), 'MIT');
  assert.equal(licenseFromText('Some Set icons\nLicense: CC0-1.0\nhttps://example.com'), 'CC0-1.0');
  assert.equal(licenseFromText('no hints here'), 'Custom', 'unknown stays Custom, never invented');
});

// --- full reconciliation ---------------------------------------------------

await check('a dropped icon is added with categories and a set entry', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/arrow-right.svg', MONO);
    const result = await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.status, 'ok');
    assert.equal(result.added, 1);

    const manifest = read(f.manifestPath);
    assert.equal(manifest.icons.length, 1);
    assert.equal(manifest.icons[0].id, 'my-set/arrow-right');
    assert.ok(manifest.icons[0].c.includes(categoryIndex('arrows')), 'name-derived category');
    assert.equal(manifest.totals.icons, 1);
    assert.equal(manifest.sets.length, 1);
    assert.deepEqual(
      { id: manifest.sets[0].id, label: manifest.sets[0].label, license: manifest.sets[0].license, count: manifest.sets[0].count },
      { id: 'my-set', label: 'My Set', license: 'Custom', count: 1 },
    );
    assert.equal(typeof manifest.categories.length, 'number');
    assert.ok(Array.isArray(Object.keys(manifest.synonyms)));
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('drop-ins go through the compiler normalization pipeline', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/arrow-right.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    const written = readFileSync(join(f.iconDir, 'my-set', 'arrow-right.svg'), 'utf8');
    assert.match(written, /currentColor/, 'single colour becomes currentColor');
    assert.doesNotMatch(written, /#000000/);
    assert.match(written, /xmlns=/, 'root gets an xmlns');
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('multi-colour drop-ins get the colored category', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/brand.svg', MULTI);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    const manifest = read(f.manifestPath);
    assert.ok(manifest.icons[0].c.includes(categoryIndex('colored')));
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('non-slug filenames are renamed to their canonical id', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/My Icon.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.ok(!existsSync(join(f.iconDir, 'my-set', 'My Icon.svg')), 'old name gone');
    assert.ok(existsSync(join(f.iconDir, 'my-set', 'my-icon.svg')), 'slug name in place');
    const manifest = read(f.manifestPath);
    assert.equal(manifest.icons[0].id, 'my-set/my-icon');
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('slug collisions get a -2 suffix and keep both files', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/my-icon.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    drop(f, 'my-set/My Icon.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    const manifest = read(f.manifestPath);
    const ids = manifest.icons.map((icon) => icon.id).sort();
    assert.deepEqual(ids, ['my-set/my-icon', 'my-set/my-icon-2']);
    assert.ok(existsSync(join(f.iconDir, 'my-set', 'my-icon.svg')));
    assert.ok(existsSync(join(f.iconDir, 'my-set', 'my-icon-2.svg')));
    assert.equal(manifest.totals.icons, 2);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('deleted files leave the manifest and their empty set', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/arrow-right.svg', MONO);
    drop(f, 'my-set/brand.svg', MULTI);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    unlinkSync(join(f.iconDir, 'my-set', 'arrow-right.svg'));
    unlinkSync(join(f.iconDir, 'my-set', 'brand.svg'));
    const result = await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.removed, 2);
    const manifest = read(f.manifestPath);
    assert.equal(manifest.icons.length, 0);
    assert.equal(manifest.sets.length, 0);
    assert.equal(manifest.totals.icons, 0);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('root-level files are skipped, not catalogued', async () => {
  const f = fixture();
  try {
    drop(f, 'loose.svg', MONO);
    const result = await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.added, 0);
    const manifest = read(f.manifestPath);
    assert.equal(manifest.icons.length, 0);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('no icon tree means no manifest (fresh checkout untouched)', async () => {
  const root = mkdtempSync(join(tmpdir(), 'iconbox-sync-'));
  try {
    const result = await syncAll({ iconDir: join(root, 'missing'), manifestPath: join(root, 'manifest.json') });
    assert.equal(result.status, 'no-tree');
    assert.ok(!existsSync(join(root, 'manifest.json')));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

await check('a mostly-missing tree is refused instead of wiped', async () => {
  const f = fixture();
  try {
    for (let i = 0; i < 40; i += 1) drop(f, `my-set/icon-${i}.svg`, MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    for (let i = 1; i < 40; i += 1) unlinkSync(join(f.iconDir, 'my-set', `icon-${i}.svg`));
    const result = await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.status, 'guarded');
    assert.equal(read(f.manifestPath).icons.length, 40, 'manifest untouched');
    const allowed = await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath, allowMassRemoval: true });
    assert.equal(allowed.status, 'ok');
    assert.equal(allowed.removed, 39);
    assert.equal(read(f.manifestPath).icons.length, 1);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('existing set metadata survives a sync, only counts move', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/one.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    const manifest = read(f.manifestPath);
    manifest.sets = [
      { id: 'my-set', label: 'Exact Label', license: 'MIT', source: 'https://example.com', npm: 'pkg@1.0.0', count: 1 },
    ];
    writeFileSync(f.manifestPath, JSON.stringify(manifest));
    drop(f, 'my-set/two.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    const after = read(f.manifestPath);
    const set = after.sets[0];
    assert.equal(set.label, 'Exact Label');
    assert.equal(set.license, 'MIT', 'never downgraded to Custom');
    assert.equal(set.source, 'https://example.com');
    assert.equal(set.npm, 'pkg@1.0.0');
    assert.equal(set.count, 2);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

// --- targeted changes (what the watcher sends) ------------------------------

await check('syncChanges adds one file without a full pass', async () => {
  const f = fixture();
  try {
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    drop(f, 'my-set/one.svg', MONO);
    const result = await syncChanges(['my-set/one.svg'], { iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.added, 1);
    assert.equal(read(f.manifestPath).icons[0].id, 'my-set/one');
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('syncChanges removes a deleted file and accepts backslash paths', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/one.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    unlinkSync(join(f.iconDir, 'my-set', 'one.svg'));
    const result = await syncChanges(['my-set\\one.svg'], { iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.removed, 1);
    assert.equal(read(f.manifestPath).icons.length, 0);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('syncChanges reclassifies an edited file', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/thing.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    const before = read(f.manifestPath).icons[0].c;
    assert.ok(!before.includes(categoryIndex('colored')));
    drop(f, 'my-set/thing.svg', MULTI);
    const result = await syncChanges(['my-set/thing.svg'], { iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.recategorised, 1);
    assert.ok(read(f.manifestPath).icons[0].c.includes(categoryIndex('colored')));
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('syncChanges reconciles a whole folder dropped in at once', async () => {
  const f = fixture();
  try {
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    drop(f, 'new-set/a.svg', MONO);
    drop(f, 'new-set/nested/b.svg', MONO);
    const result = await syncChanges(['new-set'], { iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.added, 2);
    const manifest = read(f.manifestPath);
    assert.deepEqual(manifest.icons.map((icon) => icon.id).sort(), ['new-set/a', 'new-set/nested/b']);
    assert.equal(manifest.sets[0].label, 'New Set');
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('syncChanges drops everything under a deleted folder', async () => {
  const f = fixture();
  try {
    drop(f, 'gone-set/a.svg', MONO);
    drop(f, 'gone-set/nested/b.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    rmSync(join(f.iconDir, 'gone-set'), { recursive: true, force: true });
    const result = await syncChanges(['gone-set'], { iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.removed, 2);
    assert.equal(read(f.manifestPath).icons.length, 0);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('license updates upgrade freely but never downgrade to Custom', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/one.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(read(f.manifestPath).sets[0].license, 'Custom');

    // A compiler-style header upgrades Custom to a real SPDX id.
    drop(f, 'my-set/LICENSE.txt', 'my-set icons\nLicense: CC0-1.0\nhttps://example.com\n');
    let result = await syncChanges(['my-set/LICENSE.txt'], { iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.licenses, 1);
    assert.equal(read(f.manifestPath).sets[0].license, 'CC0-1.0');

    // Unparseable replacement text must not erase the known license.
    drop(f, 'my-set/LICENSE.txt', 'all rights reserved, ask nicely');
    result = await syncChanges(['my-set/LICENSE.txt'], { iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.licenses, 0);
    assert.equal(read(f.manifestPath).sets[0].license, 'CC0-1.0');
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

await check('normalization is idempotent: a two-tone icon keeps its second tone', () => {
  const twoTone = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#333" d="M0 0h1"/><path fill="#E6E6E6" d="M0 0h1"/></svg>';
  const once = normalizeColors(twoTone);
  assert.match(once, /fill="currentColor"/, 'the main tone becomes currentColor');
  assert.match(once, /#E6E6E6/, 'the second tone survives the first pass');
  assert.equal(normalizeColors(once), once, 'a second pass changes nothing');

  const mono = normalizeColors('<svg xmlns="http://www.w3.org/2000/svg"><path fill="#000000" d="M0 0h1"/></svg>');
  assert.match(mono, /fill="currentColor"/, 'a single colour still becomes currentColor');
  assert.equal(normalizeColors(mono), mono, 'and stays put on the next pass');
});

await check('a spurious watcher path never drops an icon whose file exists', async () => {
  const f = fixture();
  try {
    drop(f, 'my-set/one.svg', MONO);
    await syncAll({ iconDir: f.iconDir, manifestPath: f.manifestPath });
    // fs.watch can report a path without its extension or mid-rename; the
    // file is still there, so the entry must survive.
    const result = await syncChanges(['my-set/one'], { iconDir: f.iconDir, manifestPath: f.manifestPath });
    assert.equal(result.removed, 0);
    assert.equal(read(f.manifestPath).icons.length, 1);
    assert.equal(read(f.manifestPath).icons[0].id, 'my-set/one');
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
