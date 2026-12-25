// Builds the UnQuyt app icons and the in-app athlete mark from the artwork in ../logo.
// Run from torq/:  node scripts/make-brand-assets.mjs
import sharp from "sharp";

const NEON = "../logo/UnQuyt Athletic Neon Logo.png"; // transparent background
// The athlete + crescent, left of the wordmark (found by scanning the alpha channel).
const MARK = { left: 57, top: 168, width: 578, height: 618 };
const PAD = 8;

const crop = await sharp(NEON)
  .extract({
    left: MARK.left - PAD,
    top: MARK.top - PAD,
    width: MARK.width + 2 * PAD,
    height: MARK.height + 2 * PAD,
  })
  .png()
  .toBuffer();

// ---- In-app mark as two masks, coloured by CSS:
//  shape: the whole athlete (shown in the text colour, white in the header)
//  glow:  the bright crescent and rim light (shown in the theme colour)
{
  const { data, info } = await sharp(crop)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const shape = Buffer.alloc(data.length);
  const glow = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    const bright = Math.max(data[i], data[i + 1], data[i + 2]);
    const f = Math.min(1, Math.max(0, (bright - 45) / (190 - 45)));
    shape.fill(255, i, i + 3);
    shape[i + 3] = a;
    glow.fill(255, i, i + 3);
    glow[i + 3] = Math.round(a * f);
  }
  const raw = { raw: { width: info.width, height: info.height, channels: 4 } };
  await sharp(shape, raw)
    .resize({ height: 256 })
    .png({ compressionLevel: 9 })
    .toFile("src/assets/brand/mark-shape.png");
  await sharp(glow, raw)
    .resize({ height: 256 })
    .png({ compressionLevel: 9 })
    .toFile("src/assets/brand/mark-glow.png");
}

// ---- App icons: the purple athlete mark
const BG = "#0b0714"; // near-black violet, like the neon artwork's backdrop
async function icon(size, { pad, background }) {
  const inner = Math.round(size * (1 - 2 * pad));
  const art = await sharp(crop)
    .resize(inner, inner, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .toBuffer();
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: background ?? { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: art, gravity: "center" }])
    .png({ compressionLevel: 9 });
}
// Browser tab: transparent, as large as possible
await (await icon(64, { pad: 0.02 })).toFile("src/app/icon.png");
// Home-screen icons sit on a dark tile (iOS/Android round the corners)
await (await icon(180, { pad: 0.1, background: BG })).toFile("src/app/apple-icon.png");
await (await icon(192, { pad: 0.1, background: BG })).toFile("public/icons/icon-192.png");
await (await icon(512, { pad: 0.1, background: BG })).toFile("public/icons/icon-512.png");
// Maskable: keep the art inside the 80% safe circle
await (await icon(512, { pad: 0.18, background: BG })).toFile("public/icons/maskable-512.png");
