# Iconbox for Figma

Search the whole Iconbox catalog inside Figma and click an icon to drop it on the canvas as an editable vector node - no image assets, no copy-paste.

## What it does

- Loads the public catalog (`manifest.json`) from the Iconbox CDN.
- Searches with the site's own engine: synonyms, multi-word queries, ranked matches and typo tolerance.
- Filters by style (outline, filled, duotone, colored, plain).
- Renders every tile as the real SVG through the colour engine, so stroke and colour changes preview live.
- Recolours with the site's colour engine: Border and Fill wells, fill opacity, swap, Original, plus a 1-5px stroke slider and a size picker.
- Inserts the real SVG via `figma.createNodeFromSvg`, resized, centred in your viewport and selected.

## Install it (local development plugin)

Figma only runs local plugins in the **desktop app**.

The easiest way is from the Iconbox site: [deepanshuk2002.github.io/iconbox/install](https://deepanshuk2002.github.io/iconbox/install/#figma) offers this folder as `iconbox-figma-plugin.zip`. Unzip it, then:

1. Open the Figma desktop app and any design file.
2. Go to **Plugins -> Development -> Import plugin from manifest...**
3. Select `iconbox-figma-plugin/manifest.json`.
4. Run **Plugins -> Development -> Iconbox**.

Working from the repository instead? Import `figma-plugin/manifest.json` directly.

### If Figma rejects the manifest id

Figma assigns plugin ids per account, so this repository ships a placeholder id. If the import complains:

1. In Figma, use **Plugins -> Development -> New plugin...** once - Figma creates a folder with a manifest that contains your own `id`.
2. Copy that `id` into `iconbox-figma-plugin/manifest.json` (keep `main: code.js` and `ui: ui.html`).
3. Import `iconbox-figma-plugin/manifest.json` again and run the Iconbox entry.

### "This plugin template uses TypeScript"

That message is from Figma's generated starter template, not from Iconbox - our plugin is plain JavaScript and needs no build. It means the plugin you ran is the folder Figma created in step 1, not the Iconbox folder you unzipped. Run **Iconbox** from Plugins -> Development instead (or delete the starter plugin so the two are not confused).

## Using it

- Type in the search box; press **Enter** to insert the first result.
- Pick a colour (applied to `currentColor` layers) or tick **Original** to keep the icon's authored colours.
- Pick a size (`Auto` keeps the authored dimensions).
- Click any icon: it lands in the centre of your viewport, selected.
- **Esc** closes the plugin.

## Notes

- The plugin reads the deployed CDN (`https://deepanshuk2002.github.io/iconbox`), declared in `manifest.json` under `networkAccess.allowedDomains`. It does not need a local server.
- Every icon keeps its set's open license and attribution; see the Iconbox About page for the provider list.
- Files: `manifest.json` (Figma plugin manifest), `code.js` (main thread), `ui.html` (the search panel).

## Rebuilding the download

`npm run plugin:zip` repacks this folder into `public/iconbox-figma-plugin.zip`; the production build runs it automatically. The packer embeds the site's brand mark and inlines `lib/search.js` and `lib/svg-colors.js` into `ui.html`, so the plugin runs the exact engines the catalog runs while the repository keeps one copy of each. Re-run it after changing any plugin file.
