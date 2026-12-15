# Iconbox for Figma

Search the whole Iconbox catalog inside Figma and click an icon to drop it on the canvas as an editable vector node - no image assets, no copy-paste.

## What it does

- Loads the public catalog (`manifest.json`) from the Iconbox CDN.
- Searches names, sets, categories and synonyms, with a simple ranked match.
- Renders live thumbnails with the theme's own colour.
- Inserts the real SVG via `figma.createNodeFromSvg`, optionally recoloured (every `currentColor` layer), resized, centred in your viewport and selected.

## Install it (local development plugin)

Figma only runs local plugins in the **desktop app**.

1. Clone this repository (or download this `figma-plugin` folder).
2. Open the Figma desktop app and any design file.
3. Go to **Plugins -> Development -> Import plugin from manifest...**
4. Select `figma-plugin/manifest.json`.
5. Run **Plugins -> Development -> Iconbox**.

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
