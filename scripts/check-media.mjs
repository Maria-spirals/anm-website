/**
 * Keeps public/ down to what the site shows. Run after a build:
 *
 *   pnpm build && pnpm check:media
 *
 * Fails when a file in public/ is not requested by any built page, when a page
 * asks for a file that does not exist, or when a file is not web-ready.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const MAX_IMAGE = 1_000_000;
const MAX_VIDEO = 12_000_000;
const ALLOWED = new Set(['.webp', '.svg', '.mp4', '.woff2', '.ico', '.json', '.txt']);
/** Fetched by convention, with nothing linking to them. */
const CONVENTIONAL = new Set(['robots.txt', 'llms.txt', 'favicon.ico']);

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);

const files = walk('public').map((f) => relative('public', f)).filter((f) => !f.endsWith('.DS_Store'));
const built = new Set(walk('dist').map((f) => relative('dist', f)));
const requested = new Map();
for (const page of built) {
  if (!/\.(html|css|js|json)$/.test(page)) continue;
  const text = readFileSync(join('dist', page), 'utf8');
  for (const [, path] of text.matchAll(/(?:\/anm-website)?\/((?:images|video|fonts|data|_astro)\/[^"'`<>\n\\,;&)]+?\.[a-z0-9]+)(?![\w.])/g)) {
    requested.set(decodeURI(path), page);
  }
}

const problems = [];
for (const [path, page] of requested) {
  if (!built.has(path)) problems.push(`missing: ${path} (asked for by ${page})`);
}
for (const file of files) {
  const ext = extname(file);
  const { size } = statSync(join('public', file));
  if (!requested.has(file) && !CONVENTIONAL.has(file)) problems.push(`unused: ${file}`);
  if (!ALLOWED.has(ext) && !file.startsWith('images/og/')) problems.push(`not a web format: ${file}`);
  if (!/^[A-Za-z0-9/_.-]+$/.test(file)) problems.push(`rename to plain kebab-case: ${file}`);
  if (size > (ext === '.mp4' ? MAX_VIDEO : MAX_IMAGE)) problems.push(`too heavy (${(size / 1e6).toFixed(1)} MB): ${file}`);
}

const manifest = JSON.parse(readFileSync('src/data/media.json', 'utf8'));
for (const name of Object.keys(manifest)) {
  if (!files.includes(`images/photos/${name}.webp`)) problems.push(`in media.json without a file: ${name}`);
}
for (const file of files) {
  const name = file.match(/^images\/photos\/(.+?)(?:-sm)?\.webp$/)?.[1];
  if (name && !manifest[name]) problems.push(`not in media.json, add it with pnpm add-photo: ${file}`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
const total = files.reduce((sum, f) => sum + statSync(join('public', f)).size, 0);
console.log(`public/: ${files.length} files, ${(total / 1e6).toFixed(1)} MB, all used`);
