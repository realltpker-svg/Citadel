import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#020617"/>
      <stop offset="55%" stop-color="#0b1b33"/>
      <stop offset="100%" stop-color="#04101f"/>
    </linearGradient>
    <linearGradient id="cyan" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#67e8f9"/>
      <stop offset="100%" stop-color="#0ea5e9"/>
    </linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="8" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="512" height="512" rx="108" fill="url(#bg)"/>
  <g fill="none" stroke="url(#cyan)" stroke-width="18" stroke-linejoin="round" filter="url(#glow)">
    <path d="M256 78 L402 150 L402 286 C402 360 338 420 256 448 C174 420 110 360 110 286 L110 150 Z"/>
    <path d="M256 148 L348 192 L348 278 C348 322 310 360 256 378 C202 360 164 322 164 278 L164 192 Z" opacity="0.9"/>
  </g>
  <circle cx="256" cy="268" r="28" fill="url(#cyan)" filter="url(#glow)"/>
  <circle cx="256" cy="268" r="10" fill="#020617"/>
  <path d="M256 210 L256 236" stroke="url(#cyan)" stroke-width="10" stroke-linecap="round"/>
  <path d="M210 292 L236 268" stroke="url(#cyan)" stroke-width="10" stroke-linecap="round" opacity="0.7"/>
  <path d="M302 292 L276 268" stroke="url(#cyan)" stroke-width="10" stroke-linecap="round" opacity="0.7"/>
</svg>`;

await mkdir("public/icons", { recursive: true });
await writeFile("public/icons/emblem.svg", svg);

const sizes = [180, 192, 256, 384, 512];
for (const size of sizes) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(`public/icons/icon-${size}.png`);
}
await sharp(Buffer.from(svg)).resize(180, 180).png().toFile("public/apple-touch-icon.png");
await sharp(Buffer.from(svg)).resize(32, 32).png().toFile("public/favicon.png");
await sharp(Buffer.from(svg)).resize(16, 16).png().toFile("public/favicon-16.png");

// iOS splash — dark navy with centered emblem
const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1290 2796">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#020617"/>
      <stop offset="100%" stop-color="#0a1628"/>
    </linearGradient>
  </defs>
  <rect width="1290" height="2796" fill="url(#bg)"/>
  <g transform="translate(389,1142)">
    ${svg.replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">', '').replace('</svg>', '')}
  </g>
</svg>`;
await sharp(Buffer.from(splashSvg)).png().toFile("public/icons/splash-1290x2796.png");
console.log("icons generated");
