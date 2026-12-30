#!/usr/bin/env node
/* Regenerate the PNG app icons from icon.svg / icon-maskable.svg.
 * Requires devDependency `sharp` (npm install && npm run icons). */
"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.join(__dirname, "..");
const SIZES = [16, 24, 32, 48, 64, 96, 128, 192, 256, 512];

async function main() {
  const svg = fs.readFileSync(path.join(ROOT, "icon.svg"));
  for (const size of SIZES) {
    const out = path.join(ROOT, "icon-" + size + ".png");
    await sharp(svg, { density: 384 }).resize(size, size).png().toFile(out);
    console.log("wrote", path.basename(out));
  }
  const mask = fs.readFileSync(path.join(ROOT, "icon-maskable.svg"));
  const outMask = path.join(ROOT, "icon-maskable-512.png");
  await sharp(mask, { density: 384 }).resize(512, 512).png().toFile(outMask);
  console.log("wrote", path.basename(outMask));
}

main().catch((e) => { console.error(e); process.exit(1); });
