/**
 * The only way images get into public/. Resizes, converts, applies the camera's
 * rotation and drops metadata such as GPS. Colours stay as they are in the source.
 *
 * Site photo - public/images/photos/<name>.webp (up to 2000px wide) plus
 * <name>-sm.webp (up to 1000px), sizes recorded in src/data/media.json:
 *   pnpm add-photo fidel-lounge "originals/public/фото бц/web (128).jpg"
 *   pnpm add-photo fidel-facade source.jpg --og     also the link-preview JPG
 *
 * Any other image - one file, up to 1600px wide (2600px for drawings):
 *   pnpm add-photo kitchen source.jpg --to offices/anm-602
 *   pnpm add-photo floor-plan source.png --to offices/anm-602
 *   pnpm add-photo new-tenant logo.svg --to tenants
 */
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const fail = (message) => { console.error(message); process.exit(1); };
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const kb = (info) => `${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { og: { type: 'boolean' }, to: { type: 'string' } },
});
const [name, source] = positionals;
if (!name || !source || !KEBAB.test(name)) fail('Usage: pnpm add-photo <kebab-case-name> <source file> [--og | --to <folder>]');
if (!existsSync(source)) fail(`No such file: ${source}`);

const input = readFileSync(source);
const resized = (width) => sharp(input).rotate().resize({ width, withoutEnlargement: true });

if (values.to) {
  if (values.og) fail('--og is only for site photos, not together with --to');
  if (!/^(offices\/[a-z0-9]+(-[a-z0-9]+)*|drawings|map|tenants)$/.test(values.to)) {
    fail('--to must be offices/<office>, drawings, map or tenants');
  }
  // Text and line art need a gentler compression than photographs.
  const isDrawing = values.to === 'drawings' || values.to === 'tenants' || /plan/.test(name);
  const dir = `public/images/${values.to}`;
  mkdirSync(dir, { recursive: true });
  const info = await resized(isDrawing ? 2600 : 1600)
    .webp({ quality: isDrawing ? 90 : 82, effort: 6, smartSubsample: true })
    .toFile(`${dir}/${name}.webp`);
  console.log(`/images/${values.to}/${name}.webp: ${kb(info)}`);
  process.exit(0);
}

const PHOTOS = 'public/images/photos';
const OG = 'public/images/og';
const MANIFEST = 'src/data/media.json';
const webp = (width, file) => resized(width).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(file);

mkdirSync(PHOTOS, { recursive: true });
const full = await webp(2000, `${PHOTOS}/${name}.webp`);
const smallFile = `${PHOTOS}/${name}-sm.webp`;
const smallWidth = Math.min(1000, full.width);
// Pages only ask for the small copy when it is smaller than the full one.
if (full.width > 1000) await webp(1000, smallFile);
else {
  rmSync(smallFile, { force: true });
  console.warn(`Warning: only ${full.width}px wide. Use a source of at least 1600px if there is one.`);
}

if (values.og) {
  mkdirSync(OG, { recursive: true });
  await resized(1200).jpeg({ quality: 82, mozjpeg: true, progressive: true }).toFile(`${OG}/${name}.jpg`);
}

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
manifest[name] = { w: full.width, h: full.height, smW: smallWidth };
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`/images/photos/${name}.webp: ${kb(full)}`);
