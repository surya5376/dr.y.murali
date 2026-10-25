/**
 * Generates neutral placeholder photos (no text) at the exact sizes the site
 * expects. Real photos replace these files one-for-one; existing real photos
 * are never overwritten.  Usage: node scripts/make-placeholders.mjs
 */
import sharp from 'sharp';
import { existsSync, mkdirSync } from 'node:fs';

const dir = 'src/assets/photos';
mkdirSync(dir, { recursive: true });

const files = [
  ['doctor-portrait.jpg', 960, 1200],
  ['doctor-at-desk.jpg', 960, 1200],
  ...[1, 2, 3, 4, 5].map((n) => [`clinic-${n}.jpg`, 1200, 900]),
];

for (const [name, w, h] of files) {
  const out = `${dir}/${name}`;
  if (existsSync(out)) continue;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stop-color="#e4ebe5"/><stop offset="1" stop-color="#c9d8cf"/>
      </linearGradient>
      <radialGradient id="r" cx="0.7" cy="0.25" r="0.7">
        <stop offset="0" stop-color="#f7f4ee" stop-opacity="0.75"/><stop offset="1" stop-color="#f7f4ee" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <rect width="100%" height="100%" fill="url(#r)"/>
    <ellipse cx="${w * 0.5}" cy="${h * 1.02}" rx="${w * 0.42}" ry="${h * 0.34}" fill="#0f3d3e" fill-opacity="0.07"/>
    <circle cx="${w * 0.5}" cy="${h * 0.45}" r="${Math.min(w, h) * 0.16}" fill="#0f3d3e" fill-opacity="0.05"/>
  </svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toFile(out);
  console.log('created', out);
}
