// Builds the UnQuyt app icons and the in-app athlete mark from the artwork in ../logo.
// Run from torq/:  node scripts/make-brand-assets.mjs
import { mkdirSync } from "node:fs";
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

// ---- In-app mark: one copy per colour theme, so the glow matches the theme.
// The artwork's glow is violet; each theme rotates its hue (LCh) to the theme hue.
mkdirSync("public/brand", { recursive: true });
const THEMES = {
  violet: { hue: 0 },
  ember: { hue: 100 },
  ocean: { hue: -40 },
  forest: { hue: -155 },
  rose: { hue: 62 },
  mono: { grey: true },
};
for (const [name, t] of Object.entries(THEMES)) {
  let img = sharp(crop).resize({ height: 256 });
  img = t.grey
    ? img.modulate({ saturation: 0, brightness: 1.25 })
    : img.modulate({ hue: t.hue });
  await img.png({ compressionLevel: 9 }).toFile(`public/brand/mark-${name}.png`);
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
