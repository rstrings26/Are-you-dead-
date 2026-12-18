// Draws the app icons. Run again only when the icon changes: node scripts/make.mjs
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const sharp = createRequire(createRequire(import.meta.url).resolve('miniflare'))('sharp');
mkdirSync('public/icons', { recursive: true });

const HUES = ['#ff6b3d', '#ffc23d', '#3fe0a0', '#35b6ff', '#7f9bff', '#ff6fb5'];
const PULSE = '6,32 30,32 40,12 54,52 64,22 70,32 94,32';
function icon(r) {
  const blobs = HUES.map((c, i) => {
    const a = (20 + i * 60) * Math.PI / 180;
    return `<circle cx="${256 + Math.sin(a) * r * .75}" cy="${256 - Math.cos(a) * r * .75}" r="${r * .62}" fill="${c}"/>`;
  }).join('');
  const w = r * 1.3, k = w / 100;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${r * .17}"/></filter><clipPath id="c"><circle cx="256" cy="256" r="${r}"/></clipPath>
    <radialGradient id="s" cx=".32" cy=".2" r=".6"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <rect width="512" height="512" fill="#050505"/>
    <g clip-path="url(#c)"><rect width="512" height="512" fill="#ffb08a"/><g filter="url(#b)">${blobs}</g><circle cx="256" cy="256" r="${r}" fill="url(#s)"/></g>
    <polyline transform="translate(${256 - w / 2} ${256 - 32 * k}) scale(${k})" points="${PULSE}" fill="none" stroke="#050505" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const save = (svg, size, name) => sharp(Buffer.from(svg)).resize(size, size).png().toFile(`public/icons/${name}.png`);
await save(icon(196), 192, '192');
await save(icon(196), 512, '512');
await save(icon(196), 180, '180');
await save(icon(160), 512, 'maskable'); // smaller, so round masks never cut it
await save(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512"><polyline transform="translate(0 18)" points="${PULSE}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`, 96, 'badge');
console.log('icons drawn');
