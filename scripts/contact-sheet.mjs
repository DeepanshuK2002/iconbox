/**
 * Visual regression sheet for the colour engine:
 *   node scripts/contact-sheet.mjs
 * then screenshot the generated HTML in a headless browser.
 *
 * Each row shows one icon three ways: as authored, with a primary colour
 * applied, and with independent primary + secondary colours. Icons that
 * vanish or invert under recolouring stand out immediately.
 */
import fs from "node:fs";
import path from "node:path";
import { inlineStyles, renderSvg } from "../lib/svg-colors.js";

const root = path.resolve("public/icons");
const out = path.join(process.env.TEMP || process.env.TMP || ".", "opencode", "contact-sheet.html");

const FILES = [
  "akar-icons/circle.svg",
  "akar-icons/circle-fill.svg",
  "akar-icons/circle-alert-fill.svg",
  "ant-design-icons/filled/check-circle.svg",
  "ant-design-icons/outlined/login.svg",
  "ant-design-icons/outlined/dot-net.svg",
  "atlassian-icons/camera-rotate.svg",
  "atlassian-icons/core/chart-pie.svg",
  "bootstrap-icons/circle.svg",
  "coolicons/circle.svg",
  "coolicons/accessibility-alt-bulk-round.svg",
  "eva-icons/fill/smiling-face.svg",
  "feather/circle.svg",
  "font-awesome-regular/circle.svg",
  "griddy-icons/circle.svg",
  "humbleicons/circle.svg",
  "iconaut/circle.svg",
  "iconoir/regular/circle.svg",
  "line-awesome/circle.svg",
  "lucide/circle.svg",
  "material-design-icons/circle.svg",
  "material-symbols/circle.svg",
  "pixelarticons/circle.svg",
  "phosphor-icons/regular/circle.svg",
  "radix-icons/circle.svg",
  "simple-icons/circle.svg",
  "streamline-freebies/circle.svg",
  "tabler-icons/outline/circle.svg",
  "tabler-icons/filled/circle.svg",
  "tdesign/circle.svg",
  "thesvg/circle.svg",
  "devicon/android/android-original.svg",
  "devicon/kubernetes/kubernetes-original.svg",
  "devicon/jekyll/jekyll-original.svg",
  "emojione/a-button.svg",
  "mingcute-icons/system/loading_fill.svg",
  "noto-emoji/fire.svg",
  "akar-icons/behance-fill.svg",
  // Background-disc icons: blob as authored, 40% tint + glyph with a
  // primary, independent circle colour with primary+secondary.
  "atlassian-icons/add-circle.svg",
  "atlassian-icons/check-circle.svg",
  "atlassian-icons/question-circle.svg",
  "vs-code-icons/file-type-codekit.svg",
  "svg-logos/cirrus-ci.svg",
  "openmoji/1f311.svg",
  // Control: side-by-side dots must NOT be treated as a background.
  "svg-loaders/svg-css-loaders/three-dots.svg",
];

const cell = (html, cls) => `<div class="cell ${cls}">${html}</div>`;

const rows = [];
for (const rel of FILES) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    rows.push(`<div class="row"><div class="label">${rel}</div><div class="cell">MISSING</div></div>`);
    continue;
  }
  const svg = fs.readFileSync(full, "utf8");
  const green = renderSvg(svg, { primary: "#34c759" });
  const both = renderSvg(svg, { primary: "#34c759", secondary: "#0a84ff" });
  rows.push(
    `<div class="row"><div class="label">${rel}</div>` +
      cell(inlineStyles(svg), "orig") +
      cell(green, "green") +
      cell(both, "both") +
      `</div>`,
  );
}

const html = `<!doctype html>
<meta charset="utf-8">
<title>colour engine contact sheet</title>
<style>
  body { margin: 0; background: #fff; font: 12px/1.3 system-ui, sans-serif; color: #111; }
  .row { display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #eee; padding: 6px 10px; }
  .label { width: 340px; flex: none; color: #666; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cell { width: 84px; height: 84px; flex: none; display: grid; place-items: center; border: 1px solid #f0f0f0; border-radius: 8px; }
  .cell svg { width: 64px; height: 64px; }
  .orig { color: #111; background: #fff; }
  .green, .both { background: #fafafa; }
  .head { display: flex; gap: 8px; padding: 6px 10px; font-weight: 600; background: #f5f5f7; position: sticky; top: 0; }
</style>
<div class="head"><div class="label">icon</div><div class="cell">as authored</div><div class="cell">primary</div><div class="cell">primary+secondary</div></div>
${rows.join("\n")}
`;

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(out);
