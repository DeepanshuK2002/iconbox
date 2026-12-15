/**
 * Structural scan of the compiled catalog: node scripts/scan-structures.mjs
 *
 * Finds SVG structures the colour engine must be careful with (masks,
 * clip-paths, defs/use, gradients, knockout colours, opacity layers) and
 * classifies every icon whose file name contains "circle" to spot the
 * shapes that break when recoloured.
 */
import fs from "node:fs";
import path from "node:path";
import { analyseSvg } from "../lib/svg-colors.js";

const root = path.resolve("public/icons");

const FLAGS = [
  ["mask", /<mask[\s>]|mask="/],
  ["clipPath", /<clipPath|clip-path="/],
  ["defs", /<defs/],
  ["use", /<use[\s>]/],
  ["gradient", /Gradient/],
  ["style-block", /<style/],
  ["inline-style", /style="/],
  ["white-knockout", /fill="(white|#fff|#ffffff)"/i],
  ["black-fill", /fill="(black|#000|#000000)"/i],
  ["opacity", /opacity="/],
  ["fill-opacity", /fill-opacity="/],
];

const counts = {};
const samples = {};
const circleKinds = {};
const circleAnomalies = [];

let scanned = 0;

function classifyCircle(file, text) {
  let analysis;
  try {
    analysis = analyseSvg(text);
  } catch (error) {
    circleAnomalies.push(`${file}: analyse threw ${error.message}`);
    return;
  }
  const key = `${analysis.kind} (${analysis.palette.length} colours)`;
  circleKinds[key] = (circleKinds[key] || 0) + 1;
  const colors = analysis.palette.map((p) => p.color);
  const hasKnockout = colors.some((c) => c === "#ffffff" || c === "#000000");
  if (analysis.kind !== "mono" || hasKnockout) {
    circleAnomalies.push(`${file}: ${analysis.kind} -> ${colors.join(", ")}`);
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
    scanned += 1;
    let text;
    try {
      text = fs.readFileSync(full, "utf8");
    } catch {
      continue;
    }
    for (const [flag, re] of FLAGS) {
      if (re.test(text)) {
        counts[flag] = (counts[flag] || 0) + 1;
        const list = (samples[flag] = samples[flag] || []);
        if (list.length < 4) list.push(path.relative(root, full));
      }
    }
    if (/circle/i.test(entry.name)) classifyCircle(path.relative(root, full), text);
  }
}

walk(root);

console.log(`scanned ${scanned} svg files\n`);
console.log("structural flags:");
for (const [flag] of FLAGS) {
  console.log(`  ${flag.padEnd(16)} ${String(counts[flag] || 0).padStart(7)}  ${JSON.stringify(samples[flag] || [])}`);
}

console.log("\ncircle* icons by classification:");
for (const [key, n] of Object.entries(circleKinds).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${key.padEnd(24)} ${n}`);
}

console.log("\ncircle* anomalies (not plain mono, or containing white/black):");
for (const line of circleAnomalies.slice(0, 60)) console.log(`  ${line}`);
console.log(`  (${circleAnomalies.length} total)`);
