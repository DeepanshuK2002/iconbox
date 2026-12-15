/**
 * Debug sheet: why do background-disc circles not show?
 * node scripts/debug-disc.mjs then screenshot the HTML.
 */
import fs from "node:fs";
import path from "node:path";
import { renderSvg, analyseSvg } from "../lib/svg-colors.js";

const root = path.resolve("public/icons");
const out = path.join(process.env.TEMP || process.env.TMP || ".", "opencode", "debug-disc.html");

const check = fs.readFileSync(path.join(root, "atlassian-icons/check-circle.svg"), "utf8");
const codekit = fs.readFileSync(path.join(root, "vs-code-icons/file-type-codekit.svg"), "utf8");

const primary = renderSvg(check, { primary: "#34c759" });
const both = renderSvg(check, { primary: "#34c759", secondary: "#0a84ff" });

console.log("analysis:", JSON.stringify(analyseSvg(check)));
console.log("\n--- authored ---\n" + check);
console.log("\n--- primary ---\n" + primary);
console.log("\n--- primary+secondary ---\n" + both);

const cell = (label, html) => `<div class="cell"><div class="lbl">${label}</div><div class="art">${html}</div></div>`;

const html = `<!doctype html>
<meta charset="utf-8">
<style>
  body { margin: 0; background: #fff; font: 12px system-ui; color: #111; }
  .grid { display: flex; flex-wrap: wrap; gap: 10px; padding: 10px; }
  .cell { border: 1px solid #ddd; border-radius: 8px; padding: 6px; width: 240px; }
  .lbl { color: #666; margin-bottom: 4px; }
  .art { width: 200px; height: 200px; display: grid; place-items: center; background: #f6f6f8; }
  .art svg { width: 180px; height: 180px; }
</style>
<div class="grid">
  ${cell("authored (inline)", check)}
  ${cell("primary green", primary)}
  ${cell("primary+secondary", both)}
  ${cell("codekit authored", codekit)}
  ${cell("plain circle control", '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#000"/></svg>')}
  ${cell("img-tag authored", `<img src="data:image/svg+xml,${encodeURIComponent(check)}" width="180" height="180">`)}
</div>
`;

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log("\n" + out);
