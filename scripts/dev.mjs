#!/usr/bin/env node
/**
 * `npm run dev` = next dev + the icon watcher, together.
 *
 * Drop an SVG into public/icons while the dev server runs and the manifest
 * updates in the background; reload the page to see it. The watcher is
 * advisory: if it dies, the dev server keeps running.
 *
 * Extra arguments are forwarded to `next dev` (e.g. npm run dev -- --port 3001).
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nextBin = join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
const forwarded = process.argv.slice(2);

const children = [];
let shuttingDown = false;

function stopAll(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) child.kill();
  process.exit(code);
}

function launch(label, args, { prefix = false, fatal = true } = {}) {
  const child = spawn(process.execPath, args, {
    cwd: root,
    env: process.env,
    stdio: prefix ? ['ignore', 'pipe', 'pipe'] : 'inherit',
  });
  children.push(child);

  if (prefix) {
    // Line-buffered passthrough: the watcher labels its own lines.
    const forward = (stream, out) => {
      let buffer = '';
      stream.on('data', (chunk) => {
        buffer += chunk;
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';
        for (const line of lines) out.write(`${line}\n`);
      });
    };
    forward(child.stdout, process.stdout);
    forward(child.stderr, process.stderr);
  }

  child.on('error', (error) => {
    console.error(`[dev] ${label} failed to start: ${error.message}`);
    if (fatal) stopAll(1);
  });
  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    if (!fatal) {
      console.warn(`[dev] icon watcher stopped (${signal ?? code}) - run "npm run watch:icons" to restart it.`);
      return;
    }
    console.log(`\n[dev] ${label} exited (${signal ?? code})`);
    stopAll(code ?? 0);
  });
}

launch('icons', [join(root, 'scripts', 'watch-icons.mjs')], { prefix: true, fatal: false });
launch('next', [nextBin, 'dev', ...forwarded]);

const onSignal = () => stopAll(0);
process.on('SIGINT', onSignal);
process.on('SIGTERM', onSignal);
