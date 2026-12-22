/**
 * Adds or replaces one photo of the site.
 *
 *   pnpm add-photo <name> <source file> [--og]
 *   pnpm add-photo fidel-lounge "originals/public/фото бц/web (128).jpg"
 *
 * Writes public/images/photos/<name>.webp (up to 2000px wide) and <name>-sm.webp
 * (up to 1000px), and records the size in src/data/media.json, which Img.astro
 * reads. --og also writes the JPG used in link previews (public/images/og).
 * Colours are left as they are in the source.
 */
import sharp from 'sharp';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const [name, source] = args.filter((a) => !a.startsWith('--'));
if (!name || !source || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
  console.error('Usage: pnpm add-photo <kebab-case-name> <source file> [--og]');
  process.exit(1);
}

const PHOTOS = 'public/images/photos';
const OG = 'public/images/og';
const MANIFEST = 'src/data/media.json';
const input = readFileSync(source);
const resized = (width) => sharp(input).rotate().resize({ width, withoutEnlargement: true });
const webp = (width, file) => resized(width).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(file);

mkdirSync(PHOTOS, { recursive: true });
const full = await webp(2000, `${PHOTOS}/${name}.webp`);
const small = await webp(1000, `${PHOTOS}/${name}-sm.webp`);

if (args.includes('--og')) {
  mkdirSync(OG, { recursive: true });
  await resized(1200).jpeg({ quality: 82, mozjpeg: true, progressive: true }).toFile(`${OG}/${name}.jpg`);
}

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
manifest[name] = { w: full.width, h: full.height, smW: small.width };
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`${name}: ${full.width}x${full.height}, ${Math.round(full.size / 1024)} KB + ${Math.round(small.size / 1024)} KB`);
