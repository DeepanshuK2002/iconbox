/**
 * Categorisation accuracy checks: node scripts/test-taxonomy.mjs
 *
 * Each case asserts the icon lands in the expected categories (it may land
 * in others too - the system is multi-category by design), and that style
 * words never create categories.
 */
import assert from 'node:assert/strict';
import { assignCategories, buildSynonymMap, CATEGORIES, splitWords } from './taxonomy.mjs';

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

function expectCategories(name, expected, context = {}) {
  const categories = assignCategories({ name, ...context });
  for (const category of expected) {
    assert.ok(categories.includes(category), `${name} -> [${categories.join(', ')}], missing ${category}`);
  }
}

// --- name-driven ---------------------------------------------------------
check('arrow-left is an arrow', () => expectCategories('arrow-left', ['arrows']));
check('wallet is finance', () => expectCategories('wallet', ['finance']));
check('cloud-rain is weather first', () => {
  const [first] = assignCategories({ name: 'cloud-rain' });
  assert.equal(first, 'weather');
});
check('heart is both health and social', () => expectCategories('heart', ['health', 'social']));
check('user-circle is people', () => expectCategories('user-circle', ['people']));
check('terminal is development', () => expectCategories('terminal', ['development']));
check('shopping-cart is commerce', () => expectCategories('shopping-cart', ['commerce']));
check('mail is communication', () => expectCategories('mail', ['communication']));
check('sun is weather', () => expectCategories('sun', ['weather']));
check('flag is objects and travel', () => expectCategories('flag', ['objects', 'travel']));
check('pie-chart is finance', () => expectCategories('pie-chart', ['finance']));
check('bug is development', () => expectCategories('bug', ['development']));
check('settings is interface', () => expectCategories('settings', ['interface']));
check('coffee is food', () => expectCategories('coffee', ['food']));
check('github is a brand', () => expectCategories('github', ['brands']));
check('github is not social-spammed', () => {
  const categories = assignCategories({ name: 'github' });
  assert.ok(!categories.includes('misc'), 'should not fall back to misc');
});

// --- metadata-driven, not just filenames ----------------------------------
check('variant folder contributes (action -> interface)', () => expectCategories('action', ['interface'], { variant: 'action/svg' }));
check('set hint contributes (twemoji -> emoji)', () => expectCategories('1st-place-medal', ['emoji'], { setId: 'twemoji', setLabel: 'Twemoji' }));
check('set hint contributes (devicon -> development)', () => expectCategories('react', ['development'], { setId: 'devicon', setLabel: 'Devicon' }));
check('style words never categorise', () => {
  const categories = assignCategories({ name: 'home', variant: 'filled/round/sharp/24' });
  assert.deepEqual(categories, assignCategories({ name: 'home' }));
});
check('unknown icons fall back to misc', () => {
  assert.deepEqual(assignCategories({ name: 'qwertyuiop' }), ['misc']);
});

// --- structural ----------------------------------------------------------
check('every icon gets at least one category', () => {
  for (const name of ['', 'x', 'a-b-c', '123']) {
    assert.ok(assignCategories({ name }).length >= 1);
  }
});
check('categories are capped', () => {
  assert.ok(assignCategories({ name: 'user-heart-star-cloud-arrow-home' }).length <= 5);
});
check('unique category ids', () => {
  const ids = CATEGORIES.map((category) => category.id);
  assert.equal(new Set(ids).size, ids.length);
});
check('parents exist', () => {
  const ids = new Set(CATEGORIES.map((category) => category.id));
  for (const category of CATEGORIES) if (category.parent) assert.ok(ids.has(category.parent), `${category.id} parent ${category.parent}`);
});
check('splitWords handles camelCase and separators', () => {
  assert.deepEqual(splitWords('ArrowLeftUp_24.svg'), ['arrow', 'left', 'up', '24', 'svg']);
});

// --- synonyms ------------------------------------------------------------
check('synonym map is symmetric', () => {
  const map = buildSynonymMap();
  assert.ok(map.money.includes('wallet'));
  assert.ok(map.wallet.includes('money'));
  assert.ok(map.search.includes('find'));
  assert.ok(map.find.includes('search'));
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
