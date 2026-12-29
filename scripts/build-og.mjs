#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const iconB64 = readFileSync(join(ROOT, "assets/icons/icon128.png")).toString("base64");
const shotB64 = readFileSync(join(ROOT, "docs/screenshots/ext-result.png")).toString("base64");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640">
  <rect width="1280" height="640" fill="#1c1815"/>
  <rect x="0" y="0" width="1280" height="6" fill="#ff6a3d"/>
  <image x="72" y="96" width="88" height="88" href="data:image/png;base64,${iconB64}"/>
  <text x="180" y="138" fill="#f3f0ec" font-family="system-ui, sans-serif" font-size="44" font-weight="800">Fireshot</text>
  <text x="180" y="176" fill="#ff6a3d" font-family="system-ui, sans-serif" font-size="22" font-weight="600">for your browser</text>
  <text x="72" y="254" fill="#d8cfc7" font-family="system-ui, sans-serif" font-size="24">Visible tab &amp; region capture.</text>
  <text x="72" y="290" fill="#d8cfc7" font-family="system-ui, sans-serif" font-size="24">3 minimal permissions. Zero telemetry.</text>
  <rect x="72" y="340" width="160" height="36" rx="8" fill="#2a2320" stroke="#ff6a3d" stroke-width="1.5"/>
  <text x="152" y="364" text-anchor="middle" fill="#f3f0ec" font-family="system-ui, sans-serif" font-size="16" font-weight="600">Chromium MV3</text>
  <rect x="246" y="340" width="130" height="36" rx="8" fill="#2a2320" stroke="#4a3d35" stroke-width="1.5"/>
  <text x="311" y="364" text-anchor="middle" fill="#f3f0ec" font-family="system-ui, sans-serif" font-size="16" font-weight="600">Firefox</text>
  <rect x="72" y="544" width="380" height="1" fill="#332a24"/>
  <text x="72" y="582" fill="#9c8f85" font-family="monospace" font-size="16">fireshot.mptfire.de · MIT · nBrowserExt Store</text>
  <defs>
    <clipPath id="shotClip"><rect x="568" y="120" width="640" height="400" rx="14"/></clipPath>
  </defs>
  <rect x="566" y="118" width="644" height="404" rx="16" fill="#2a2320" stroke="#ff6a3d" stroke-width="2"/>
  <image x="568" y="120" width="640" height="400" preserveAspectRatio="xMidYMid meet"
         clip-path="url(#shotClip)" href="data:image/png;base64,${shotB64}"/>
</svg>`;

const tmpSvg = join(ROOT, "docs/screenshots/.ext-og.tmp.svg");
const outPng = join(ROOT, "docs/screenshots/ext-og.png");
writeFileSync(tmpSvg, svg);
try {
  try {
    execFileSync("rsvg-convert", ["-w", "1280", "-h", "640", tmpSvg, "-o", outPng]);
  } catch {
    // rsvg-convert not installed — ImageMagick fallback (same render)
    execFileSync("magick", ["-background", "none", "-density", "144", tmpSvg, "-resize", "1280x640!", outPng]);
  }
  console.log(`Built ${outPng}`);
} finally {
  rmSync(tmpSvg, { force: true });
}
