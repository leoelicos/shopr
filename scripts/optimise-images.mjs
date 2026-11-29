// Turns assets-src/images/*.jpg into responsive AVIF/WebP/JPEG at 320w and 640w.
// Run with `npm run images` after adding or replacing a product photo.
import { mkdir, readdir } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';

const SRC = 'assets-src/images';
const OUT = 'public/images';
const WIDTHS = [320, 640];

await mkdir(OUT, { recursive: true });
for (const file of await readdir(SRC)) {
  if (!/\.(jpe?g|png)$/i.test(file)) continue;
  const name = basename(file, extname(file));
  for (const width of WIDTHS) {
    // Normalise every photo to 3:2 so the grid never shifts (CLS = 0).
    const base = sharp(join(SRC, file)).resize({ width, height: Math.round((width * 2) / 3), fit: 'cover' });
    await Promise.all([
      base
        .clone()
        .avif({ quality: 55, effort: 6 })
        .toFile(join(OUT, `${name}-${width}.avif`)),
      base
        .clone()
        .webp({ quality: 74 })
        .toFile(join(OUT, `${name}-${width}.webp`)),
      base
        .clone()
        .jpeg({ quality: 78, mozjpeg: true })
        .toFile(join(OUT, `${name}-${width}.jpg`)),
    ]);
  }
  console.info(`optimised ${name}`);
}
