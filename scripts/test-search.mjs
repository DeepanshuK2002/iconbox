/**
 * Search relevance, typo tolerance and performance checks:
 * node scripts/test-search.mjs
 */
import assert from 'node:assert/strict';
import { buildIndex, deriveIcons, editDistance, fuzzySearch, searchIcons } from '../lib/search.js';

let passed = 0;
let failed = 0;

function check(label, fn) {
  try {
    fn();
    passed += 1;
    console.log(`ok   ${label}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${label}: ${error.message}`);
  }
}

const categories = [
  { id: 'finance', label: 'Finance' },
  { id: 'commerce', label: 'Shopping & Commerce' },
  { id: 'interface', label: 'Interface' },
  { id: 'arrows', label: 'Arrows' },
];
const categoriesById = new Map(categories.map((c) => [c.id, c]));
const sets = [
  { id: 'lucide', label: 'Lucide' },
  { id: 'tabler-icons', label: 'Tabler Icons' },
];
const setsById = new Map(sets.map((s) => [s.id, s]));

// Derived from ids exactly like the site does it.
const icons = deriveIcons(
  [
    { id: 'lucide/wallet', c: [0] },
    { id: 'lucide/bank', c: [0] },
    { id: 'lucide/shopping-cart', c: [1] },
    { id: 'lucide/search', c: [2] },
    { id: 'lucide/arrow-left', c: [3] },
    { id: 'lucide/arrow-right', c: [3] },
    { id: 'tabler-icons/outline/home', c: [] },
  ],
  categories,
);
const index = buildIndex(icons, categoriesById, setsById);
const synonyms = {
  money: ['wallet', 'bank', 'cash', 'currency'],
  wallet: ['money'],
  search: ['find', 'magnifier'],
  find: ['search', 'magnifier'],
};

const names = (list) => list.map((icon) => icon.name);

check('derives name/set/variant from the id', () => {
  const home = icons.find((icon) => icon.name === 'home');
  assert.equal(home.set, 'tabler-icons');
  assert.equal(home.variant, 'outline');
  assert.deepEqual(home.categories, []);
});

check('exact name ranks first', () => {
  assert.equal(names(searchIcons(index, 'wallet', synonyms))[0], 'wallet');
});

check('partial matching', () => {
  assert.ok(names(searchIcons(index, 'shopp', synonyms)).includes('shopping-cart'));
});

check('multi-word AND', () => {
  assert.deepEqual(names(searchIcons(index, 'arrow left', synonyms)), ['arrow-left']);
  assert.deepEqual(names(searchIcons(index, 'arrow left right', synonyms)), []);
});

check('semantic expansion: money finds wallet', () => {
  assert.ok(names(searchIcons(index, 'money', synonyms)).includes('wallet'));
  assert.ok(names(searchIcons(index, 'money', synonyms)).includes('bank'));
});

check('category label is searchable', () => {
  assert.ok(names(searchIcons(index, 'finance', synonyms)).includes('wallet'));
});

check('set label is searchable', () => {
  assert.ok(names(searchIcons(index, 'tabler', synonyms)).includes('home'));
});

check('typo tolerance finds near names', () => {
  assert.deepEqual(searchIcons(index, 'arow', synonyms), []);
  assert.ok(names(fuzzySearch(index, 'arow')).includes('arrow-left'));
});

check('fuzzy needs 4+ letters', () => {
  assert.deepEqual(fuzzySearch(index, 'aro'), []);
});

check('edit distance', () => {
  assert.equal(editDistance('kitten', 'sitting', 3), 3);
  assert.equal(editDistance('home', 'home', 1), 0);
  assert.equal(editDistance('home', 'hme', 1), 1);
  assert.equal(editDistance('home', 'xyz', 1), 2);
});

// --- performance on a catalog-sized index --------------------------------
check('searches a 150k-entry index quickly', () => {
  const big = [];
  for (let i = 0; i < 150000; i += 1) {
    big.push({ id: `set-${i % 40}/outline/icon-${i}-arrow-left-up`, c: [i % 4] });
  }
  const bigIcons = deriveIcons(big, categories);
  const bigIndex = buildIndex(bigIcons, categoriesById, setsById);

  const start = performance.now();
  const result = searchIcons(bigIndex, 'icon-12345', synonyms);
  const elapsed = performance.now() - start;
  assert.ok(result.length > 0);
  assert.ok(elapsed < 1000, `took ${elapsed.toFixed(0)}ms`);
  console.log(`     (150k icons searched in ${elapsed.toFixed(0)}ms, ${result.length} matches)`);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
