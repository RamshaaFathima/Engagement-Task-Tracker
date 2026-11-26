/**
 * scripts/generate-icons.mjs
 *
 * Generates PWA icons for the Wedding Tracker app.
 *
 * Usage:
 *   node scripts/generate-icons.mjs
 *
 * Requires: sharp  (npm install --save-dev sharp)
 *
 * If sharp is not installed the script falls back to copying the SVG files
 * and printing a reminder to convert them manually.
 */

import { createRequire } from "module";
import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const iconsDir = join(root, "public", "icons");

// Ensure icons dir exists
if (!mkdirSync) throw new Error("fs not available");
mkdirSync(iconsDir, { recursive: true });

// ─── SVG source ───────────────────────────────────────────────────────────────

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <circle cx="256" cy="256" r="256" fill="#B76E79"/>
  <circle cx="256" cy="256" r="148" fill="none" stroke="#FAF8F5" stroke-width="28"/>
  <polygon points="256,120 320,200 256,290 192,200" fill="#FAF8F5" stroke="#96545F" stroke-width="4"/>
  <line x1="192" y1="200" x2="256" y2="290" stroke="#EAE1DF" stroke-width="3"/>
  <line x1="320" y1="200" x2="256" y2="290" stroke="#EAE1DF" stroke-width="3"/>
  <line x1="192" y1="200" x2="256" y2="168" stroke="#EAE1DF" stroke-width="2"/>
  <line x1="320" y1="200" x2="256" y2="168" stroke="#EAE1DF" stroke-width="2"/>
  <line x1="220" y1="200" x2="256" y2="290" stroke="#EAE1DF" stroke-width="1.5" opacity="0.5"/>
  <line x1="292" y1="200" x2="256" y2="290" stroke="#EAE1DF" stroke-width="1.5" opacity="0.5"/>
  <rect x="220" y="285" width="72" height="22" rx="4" fill="#FAF8F5"/>
  <path d="M 220 307 Q 256 340 292 307" fill="none" stroke="#FAF8F5" stroke-width="12" stroke-linecap="round"/>
</svg>`;

// Write / refresh the SVG master
writeFileSync(join(iconsDir, "icon.svg"), svgContent, "utf8");
console.log("✓ Written  public/icons/icon.svg");

const svgBuffer = Buffer.from(svgContent);

// ─── PNG sizes to generate ────────────────────────────────────────────────────

const targets = [
  { name: "icon-192x192.png", size: 192 },
  { name: "icon-512x512.png", size: 512 },
  { name: "apple-touch-icon.png", size: 180 },
];

// ─── Try sharp ────────────────────────────────────────────────────────────────

let sharp;
try {
  const require = createRequire(import.meta.url);
  sharp = require("sharp");
} catch {
  sharp = null;
}

if (sharp) {
  console.log("Using sharp to rasterise SVG → PNG…\n");
  for (const { name, size } of targets) {
    const dest = join(iconsDir, name);
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(dest);
    console.log(`✓ Written  public/icons/${name}  (${size}x${size})`);
  }
  console.log("\nAll icons generated successfully.");
} else {
  // ─── Fallback: write SVG copies with png extension noted, plus tiny stub PNGs ─
  console.warn(
    "[warn] sharp is not installed. Falling back to SVG copies.\n" +
    "       Install sharp and re-run:  npm install --save-dev sharp\n"
  );

  // Copy SVGs as named PNGs — browsers that support SVG-based icons will use them;
  // for production build you should run this script after installing sharp.
  for (const { name, size } of targets) {
    const dest = join(iconsDir, name);
    writeFileSync(dest, svgContent, "utf8");
    console.log(`~ Written  public/icons/${name}  (SVG content — replace with real PNG)`);
  }

  console.log(
    "\nTo generate proper PNG icons run:\n" +
    "  npm install --save-dev sharp\n" +
    "  node scripts/generate-icons.mjs\n"
  );
}
