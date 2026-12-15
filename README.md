# Iconbox

Every open-source icon, in one place. A Next.js site plus a small compiler that
pulls openly licensed icon sets from npm, normalizes every SVG, and builds a
searchable catalog. Paid and proprietary sets can never enter it: the compiler
checks each package's license against an allowlist and skips anything else.

**Live site: [https://deepanshuk2002.github.io/iconbox/](https://deepanshuk2002.github.io/iconbox/)**

The interface borrows its design language (tokens, type scale, glass materials,
spring curves) from [SpotyHi](https://github.com/SpotyHi/SpotyHi-Windows).

## How it works

```
scripts/sources.mjs       the icon set registry (npm package + folder + label)
scripts/compile-icons.mjs downloads, license-checks, sanitizes, writes:
                            public/icons/<set>/<variant>/<name>.svg
                            public/icons/<set>/LICENSE.txt
                            public/manifest.json
app/                      the Next.js site (fully static export)
components/               catalog, search, icon detail dialog
```

Sources are either raw SVG packages or Iconify JSON collections
(`format: 'iconify'`, whose `info.json` carries the license).

Every icon comes from a package that declares an open-source license. The
compiler reads that declaration (npm metadata or the Iconify collection's
`info.json`) and skips anything not on the allowlist (MIT, ISC, Apache-2.0,
CC0, CC-BY, CC-BY-SA, MPL-2.0, OFL, ...). Missing, proprietary or
non-commercial licenses are rejected, so the "free + paid" libraries on the
registry contribute only their free, openly licensed set. Sets with no open
SVG/Iconify package (for example Apple's SF Symbols) are never included.

## Development

```bash
npm install
npm run compile:icons   # fetch the icon sets (needs network, once)
npm run dev             # http://localhost:3000
```

Useful compiler flags:

```bash
node scripts/compile-icons.mjs --inspect        # show each package's layout
node scripts/compile-icons.mjs --only=lucide    # rebuild one set, keep the rest
```

## Build

```bash
npm run compile:icons
npm run build           # static export into out/
```

`out/` can be served by any static host.

## Deploy

`.github/workflows/deploy.yml` compiles the catalog, builds the site and
publishes it to GitHub Pages on every push to `main`. Project pages are served
from `/<repo>/`, which the workflow passes as `NEXT_PUBLIC_BASE_PATH`.
