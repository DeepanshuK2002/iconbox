/**
 * Find the icons that break under single-colour recolouring:
 *   node scripts/scan-cutouts.mjs
 *
 * Targets the two structural hazards:
 *   1. white knockout elements (a cut-out detail painted white on top of a
 *      dark shape) - recolouring both to the same colour erases the detail;
 *   2. mask contents - recolouring mask geometry changes its luminance and
 *      fades the masked shape away.
 * Also reports single-colour icons where every layer is faded (misclassified
 * as duotone, so the Secondary control hijacks the whole icon).
 */
import fs from "node:fs";
import path from "node:path";
import { analyseSvg } from "../lib/svg-colors.js";

const root = path.resolve("public/icons");

const cutouts = [];
const masks = [];
const fullyFaded = [];
const gradientsOnly = [];

function consider(file, text) {
  let analysis;
  try {
    analysis = analyseSvg(text);
  } catch {
    return;
  }
  const colors = analysis.palette.map((p) => p.color);
  const whiteIndex = colors.indexOf("#ffffff");

  if (analysis.kind === "duotone" && whiteIndex > 0) {
    cutouts.push(`${file} -> ${colors.join(" | ")}`);
  }
  if (/<mask[\s>]|mask="/.test(text)) {
    masks.push(`${file} -> ${analysis.kind}: ${colors.join(" | ")}`);
  }
  if (analysis.kind === "duotone" && analysis.palette.length === 1) {
    fullyFaded.push(file);
  }
  if (colors.every((c) => c.startsWith("url(")) && colors.length > 0) {
    gradientsOnly.push(file);
  }
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    if (!entry.name.endsWith(".svg")) continue;
    // Cheap pre-filter: only structures that can carry these hazards.
    const text = fs.readFileSync(full, "utf8");
    if (!/fill="(white|#fff|#ffffff)"/i.test(text) && !/<mask[\s>]|mask="/.test(text) && !/opacity="/.test(text)) continue;
    consider(path.relative(root, full), text);
  }
}

walk(root);

const show = (label, list) => {
  console.log(`\n${label} (${list.length}):`);
  for (const line of list.slice(0, 40)) console.log(`  ${line}`);
  if (list.length > 40) console.log(`  ... ${list.length - 40} more`);
};

show("WHITE KNOCKOUT (duotone with white as a non-main colour)", cutouts);
show("MASK usage", masks);
show("FULLY FADED single-colour icons (would be hijacked by Secondary)", fullyFaded);
show("gradient-only paints", gradientsOnly);
