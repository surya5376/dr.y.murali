/**
 * Builds favicons and touch icons from the brand icon (src/assets/brand/icon.png):
 *   public/favicon.ico (16 + 32), public/favicon-32.png, public/apple-touch-icon.png (180, on ivory),
 *   public/icon-192.png, public/icon-512.png (web app manifest), public/logo.png (for structured data)
 * Usage: npm run icons
 */
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const ICON = 'src/assets/brand/icon.png';
const LOGO = 'src/assets/brand/logo.png';
const IVORY = { r: 247, g: 244, b: 238, alpha: 1 };
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
/** Palette PNG: about a quarter of the size with no visible difference. */
const SMALL = { palette: true, quality: 95, effort: 10 };

/** Square icon of `size`, artwork padded by `pad` (fraction) on `background`. */
const square = (size, pad, background) => {
  const inner = Math.round(size * (1 - pad * 2));
  return sharp(ICON)
    .resize(inner, inner, { fit: 'contain', background: CLEAR })
    .extend({ top: Math.round(size * pad), bottom: size - inner - Math.round(size * pad), left: Math.round(size * pad), right: size - inner - Math.round(size * pad), background })
    .flatten(background.alpha === 1 ? { background } : false)
    .png();
};

const png16 = await square(16, 0, CLEAR).toBuffer();
const png32 = await square(32, 0, CLEAR).toBuffer();
writeFileSync('public/favicon-32.png', png32);
await square(180, 0.12, IVORY).toFile('public/apple-touch-icon.png');
await square(192, 0.1, CLEAR).png(SMALL).toFile('public/icon-192.png');
await square(512, 0.1, CLEAR).png(SMALL).toFile('public/icon-512.png');
await sharp(LOGO).resize({ width: 600 }).png(SMALL).toFile('public/logo.png');

// ICO container holding 16×16 and 32×32 PNGs
const images = [png16, png32];
const header = Buffer.alloc(6 + 16 * images.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let offset = header.length;
images.forEach((img, i) => {
  const size = i === 0 ? 16 : 32;
  const e = 6 + 16 * i;
  header.writeUInt8(size, e);
  header.writeUInt8(size, e + 1);
  header.writeUInt8(0, e + 2);
  header.writeUInt8(0, e + 3);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(img.length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += img.length;
});
writeFileSync('public/favicon.ico', Buffer.concat([header, ...images]));
console.log('icons written');
