![Iconbox - every open-source icon, in one place](assets/banner.png)

# Iconbox

Every open-source icon, in one place. A Next.js site plus a small compiler that
pulls openly licensed icon sets from npm, normalizes every SVG, and builds a
searchable catalog. Paid and proprietary sets can never enter it: the compiler
checks each package's license against an allowlist and skips anything else.

**Live site: [https://deepanshuk2002.github.io/iconbox/](https://deepanshuk2002.github.io/iconbox/)**

The interface borrows its design language (tokens, type scale, glass materials,
spring curves) from [SpotyHi](https://github.com/SpotyHi/SpotyHi-Windows), with
an Apple-inspired, Iconaut-style landing layout.

## The site

169,019 icons from 57 open-source sets, all static:

- **Catalog** (`/`) - universal search, category and library filters, style
  filters, unified entries (one icon name, every set and style), the colour
  controls and the icon detail dialog with SVG/JSX/PNG export.
- **Install** (`/install`) - copy/download/CDN actions plus framework guides for
  SVG, React, React Native, Vue, Svelte, Angular and Flutter, and the Figma,
  GitHub and manifest docs.
- **Features** (`/features`) - live demos of the search engine, category
  filtering, the colour engine, stroke/size controls and export.
- **About** (`/about`) - the project, its creator, and every icon provider with
  a link to its source.

## How it works

```
scripts/sources.mjs       the icon set registry (npm package + folder + label)
scripts/taxonomy.mjs      categories, keyword hints, set hints, synonym groups
scripts/compile-icons.mjs downloads, license-checks, categorises, sanitizes, writes:
                            public/icons/<set>/<variant>/<name>.svg
                            public/icons/<set>/LICENSE.txt
                            public/manifest.json
scripts/sync-icons.mjs    reconciles the manifest with files dropped into public/icons/
scripts/watch-icons.mjs   watches public/icons/ and syncs on change
scripts/dev.mjs           runs the watcher and next dev together
scripts/test-*.mjs        taxonomy, search, colour and sync checks (npm test)
lib/search.js             the search engine (expansion, ranking, typo fallback)
lib/svg-colors.js         the in-browser colour engine
lib/provider-repos.ts     the verified GitHub repo of every icon set (About page)
app/                      the Next.js site (fully static export)
components/               catalog, search, detail dialog, colour picker, code blocks
figma-plugin/             a Figma plugin that searches the catalog and inserts icons
```

Sources are either raw SVG packages or Iconify JSON collections
(`format: 'iconify'`, whose `info.json` carries the license).

## Colour

`lib/svg-colors.js` parses each SVG, resolves inherited and `<style>` colours,
and classifies it as monotone, duotone, multicolour or unpainted. Monotone icons
take one colour; duotone icons get independent primary and secondary colours
plus secondary opacity and a swap; multicolour icons expose every detected
colour for individual editing; Original always returns the authored palette.

The grid, the detail dialog and the SVG/PNG exports all run the same engine, so
the preview is the file you get. For icons whose solid circle sits behind the
glyph (the Atlassian pattern), the disc is detected separately: the glyph takes
the primary colour and the circle becomes a dimmed tint, or gets its own colour
in the dialog.

## Catalog metadata

`manifest.json` stores each icon compactly as `{ id, c }`: the id carries
`set/variant/name`, and `c` holds category indices into the manifest's
`categories` array. Categories are assigned at compile time by
`scripts/taxonomy.mjs` from the icon's name tokens, its variant folders and its
set - never from the filename alone - and an icon can belong to several.

The same manifest ships a symmetric `synonyms` map used by `lib/search.js`:
multi-word AND search, semantic expansion ("money" also finds wallet, bank,
cash), partial matching, ranked results, and edit-distance fallback for typos
only when nothing else matches.

Every icon comes from a package that declares an open-source license. The
compiler reads that declaration (npm metadata or the Iconify collection's
`info.json`) and skips anything not on the allowlist (MIT, ISC, Apache-2.0,
CC0, CC-BY, CC-BY-SA, MPL-2.0, OFL, ...). Missing, proprietary or
non-commercial licenses are rejected, so the "free + paid" libraries on the
registry contribute only their free, openly licensed set. Sets with no open
SVG/Iconify package (for example Apple's SF Symbols) are never included. Each
set keeps its license and attribution, listed on the site.

## Development

```bash
npm install
npm run compile:icons   # fetch the icon sets (needs network, once)
npm run dev             # watcher + http://localhost:3000
```

`npm run dev` also watches `public/icons/`: drop an SVG into a set folder and it
appears on the site without recompiling. `public/icons/` and
`public/manifest.json` are gitignored (CI rebuilds them), so drop-ins stay
local.

Useful compiler flags:

```bash
node scripts/compile-icons.mjs --inspect        # show each package's layout
node scripts/compile-icons.mjs --only=lucide    # rebuild one set, keep the rest
npm run sync:icons                             # reconcile the manifest with disk
```

## Tests

```bash
npm test   # taxonomy, search, SVG colour engine, icon sync
```

## Build

```bash
npm run compile:icons
npm run build           # syncs drop-ins first, then static export into out/
```

`out/` can be served by any static host.

## Deploy

`.github/workflows/deploy.yml` compiles the catalog, builds the site and
publishes it to GitHub Pages on every push to `main`. Project pages are served
from `/<repo>/`, which the workflow passes as `NEXT_PUBLIC_BASE_PATH`.

## Figma plugin

`figma-plugin/` holds a Figma plugin that searches the catalog and inserts icons
as editable vector nodes. In the Figma desktop app: **Plugins -> Development ->
Import plugin from manifest...** and select `figma-plugin/manifest.json`. See
[`figma-plugin/README.md`](figma-plugin/README.md) for details.
