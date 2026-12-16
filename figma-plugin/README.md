# Iconbox for Figma

Search the whole Iconbox catalog inside Figma and click an icon to drop it on the canvas as an editable vector node - no image assets, no copy-paste.

## What it does

- Loads the public catalog (`manifest.json`) from the Iconbox CDN.
- Searches names, sets, categories and synonyms, with a simple ranked match.
- Renders live thumbnails with the theme's own colour.
- Inserts the real SVG via `figma.createNodeFromSvg`, optionally recoloured (every `currentColor` layer), resized, centred in your viewport and selected.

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
2. Copy that `id` into `figma-plugin/manifest.json` (or run this plugin's code from the generated folder by pointing its `main`/`ui` fields here).
3. Import the manifest again.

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

`npm run plugin:zip` repacks this folder into `public/iconbox-figma-plugin.zip`; the production build runs it automatically. Re-run it after changing any plugin file so the site's download stays current.
