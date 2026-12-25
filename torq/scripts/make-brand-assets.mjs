import sharp from "sharp";
// Builds the UnQuyt app icons and the in-app athlete mark from the artwork in ../logo.
// Run from torq/:  node scripts/make-brand-assets.mjs
const SHEET = "../logo/UnQuyt Athlete Logo Asset Sheet.png";
const NEON = "../logo/UnQuyt Athletic Neon Logo.png";
// ---- App icon: square crop around the rounded tile, then a rounded mask to drop the painted checkerboard
const S = 486, left = 523, top = 482, inset = 7, R = Math.round(S * 0.215);
const tile = await sharp(SHEET).extract({ left, top, width: S, height: S }).png().toBuffer();
const { data } = await sharp(tile).raw().toBuffer({ resolveWithObject: true });
const px = (x, y) => { const i = (y * S + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
const bg = px(S - 70, 70); // deep navy in the tile top-right corner area
console.log("tile background", bg);
const mask = Buffer.from(`<svg width="${S}" height="${S}"><rect x="${inset}" y="${inset}" width="${S - 2 * inset}" height="${S - 2 * inset}" rx="${R}" ry="${R}" fill="#fff"/></svg>`);
const rounded = await sharp(tile).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
const hex = "#" + bg.map((v) => v.toString(16).padStart(2, "0")).join("");
const full = await sharp({ create: { width: S, height: S, channels: 4, background: hex } }).composite([{ input: rounded }]).png().toBuffer();
const onBg = (size) => sharp(full).resize(size, size).png({ compressionLevel: 9 });
await sharp(rounded).resize(64, 64).png({ compressionLevel: 9 }).toFile("src/app/icon.png");
await onBg(180).toFile("src/app/apple-icon.png");
await sharp(rounded).resize(192, 192).png({ compressionLevel: 9 }).toFile("public/icons/icon-192.png");
await sharp(rounded).resize(512, 512).png({ compressionLevel: 9 }).toFile("public/icons/icon-512.png");
await onBg(512).toFile("public/icons/maskable-512.png");
console.log("theme bg", hex);
// ---- In-app mark: the athlete + crescent from the transparent neon logo
const pad = 8;
await sharp(NEON).extract({ left: 57 - pad, top: 168 - pad, width: 578 + 2 * pad, height: 618 + 2 * pad })
  .resize({ height: 256 }).png({ compressionLevel: 9 }).toFile("src/assets/brand/unquyt-mark.png");
