/**
 * Iconbox's search engine.
 *
 * Plain JS on purpose: the site imports it and the Node tests import it
 * directly. Three layers:
 *
 * 1. exact/partial matching over a prepared haystack (name, set, variant,
 *    category labels), with multi-word AND semantics;
 * 2. semantic expansion - each query word is widened through the synonym
 *    map shipped in the manifest ("money" also tries wallet, bank, cash...);
 * 3. typo tolerance - only when layers 1-2 find nothing, words of 4+ letters
 *    are matched with a small edit distance.
 *
 * Results are ranked: exact name > name prefix > whole-token > substring.
 */

/**
 * @typedef {import('./types').Category} Category
 * @typedef {import('./types').IconEntry} IconEntry
 * @typedef {import('./types').RawIcon} RawIcon
 * @typedef {import('./types').IconSet} IconSet
 * @typedef {{ icon: IconEntry, hay: string, name: string, words: string[] }} IndexEntry
 */

/**
 * Turn the manifest's compact icons into full entries. The id is
 * "<set>/<variant...>/<name>", so nothing else needs storing per icon.
 *
 * @param {RawIcon[]} rawIcons
 * @param {Category[]} categories
 * @returns {IconEntry[]}
 */
export function deriveIcons(rawIcons, categories) {
  return rawIcons.map((raw) => {
    const segments = String(raw.id).split('/');
    const set = segments[0];
    const name = segments[segments.length - 1];
    const variant = segments.slice(1, -1).join('/');
    return {
      id: raw.id,
      name,
      set,
      variant,
      categories: (raw.c ?? []).map((index) => categories[index]?.id).filter(Boolean),
    };
  });
}

/**
 * Prepare the searchable text for every icon once.
 *
 * @param {IconEntry[]} icons
 * @param {Map<string, Category>} categoriesById
 * @param {Map<string, IconSet>} setsById
 * @returns {IndexEntry[]}
 */
export function buildIndex(icons, categoriesById, setsById) {
  return icons.map((icon) => {
    const categoryLabels = icon.categories.map((id) => categoriesById.get(id)?.label ?? id);
    const hay = `${icon.id} ${icon.variant} ${categoryLabels.join(' ')} ${setsById.get(icon.set)?.label ?? icon.set}`
      .replace(/[/_.-]+/g, ' ')
      .toLowerCase();
    return {
      icon,
      hay: ` ${hay.replace(/\s+/g, ' ').trim()} `,
      name: icon.name.toLowerCase(),
      words: icon.name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean),
    };
  });
}

/** Crude singular form, good enough for icon names ("arrows" -> "arrow"). */
export function normalizeWord(word) {
  const w = String(word).toLowerCase().trim();
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

/**
 * Widen one query word: itself, its singular, and everything its synonym
 * group contains.
 *
 * @param {string} word
 * @param {Record<string, string[]>} synonyms
 * @returns {string[]}
 */
export function expandWord(word, synonyms) {
  const lower = String(word).toLowerCase();
  const base = normalizeWord(lower);
  const terms = new Set([lower, base]);
  for (const candidate of [lower, base]) {
    for (const extra of synonyms[candidate] ?? []) {
      terms.add(extra);
      terms.add(normalizeWord(extra));
    }
  }
  return [...terms].filter(Boolean);
}

/**
 * Ranked search. Returns every match (the caller paginates).
 *
 * @param {IndexEntry[]} index
 * @param {string} query
 * @param {Record<string, string[]>} synonyms
 * @returns {IconEntry[]}
 */
export function searchIcons(index, query, synonyms) {
  const words = String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return index.map((entry) => entry.icon);

  const groups = words.map((word) => expandWord(word, synonyms));
  const results = [];

  for (const entry of index) {
    let score = 0;
    let matched = true;
    for (const group of groups) {
      let best = 0;
      for (const term of group) {
        if (entry.name === term) {
          best = Math.max(best, 100);
          break;
        }
        if (entry.name.startsWith(term)) best = Math.max(best, 60);
        else if (entry.hay.includes(` ${term} `)) best = Math.max(best, 30);
        else if (entry.hay.includes(term)) best = Math.max(best, 12);
      }
      if (best === 0) {
        matched = false;
        break;
      }
      score += best;
    }
    if (matched) results.push({ icon: entry.icon, score, length: entry.name.length });
  }

  results.sort((a, b) => b.score - a.score || a.length - b.length || a.icon.name.localeCompare(b.icon.name));
  return results.map((result) => result.icon);
}

/**
 * Bounded edit distance; returns max + 1 once it can't be within budget.
 *
 * @param {string} a
 * @param {string} b
 * @param {number} max
 * @returns {number}
 */
export function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
      rowMin = Math.min(rowMin, current[j]);
    }
    if (rowMin > max) return max + 1;
    previous = current;
  }
  return previous[b.length];
}

/**
 * Last-resort typo tolerance: every query word must be within `maxDistance`
 * of one of the icon name's words. Only call when normal search is empty.
 *
 * @param {IndexEntry[]} index
 * @param {string} query
 * @param {number} [maxDistance]
 * @returns {IconEntry[]}
 */
export function fuzzySearch(index, query, maxDistance = 1) {
  const words = String(query).trim().toLowerCase().split(/\s+/).filter((word) => word.length >= 4);
  if (words.length === 0) return [];

  const results = [];
  for (const entry of index) {
    let total = 0;
    let all = true;
    for (const word of words) {
      let best = maxDistance + 1;
      for (const nameWord of entry.words) {
        best = Math.min(best, editDistance(word, nameWord, maxDistance));
        if (best === 0) break;
      }
      if (best > maxDistance) {
        all = false;
        break;
      }
      total += best;
    }
    if (all) results.push({ icon: entry.icon, distance: total });
  }

  results.sort((a, b) => a.distance - b.distance || a.icon.name.length - b.icon.name.length);
  return results.map((result) => result.icon);
}
