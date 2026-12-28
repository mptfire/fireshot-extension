#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const ICON_DIR = join(ROOT, "assets/icons");
const variant = process.argv[2] || "shutter-iris";
const candidateSvg = join(ICON_DIR, "candidates", `${variant}.svg`);
const activeSvg = join(ICON_DIR, "fireshot-mark.svg");

if (!existsSync(candidateSvg)) {
  throw new Error(`Unknown icon variant "${variant}". Expected ${candidateSvg}`);
}

mkdirSync(ICON_DIR, { recursive: true });
copyFileSync(candidateSvg, activeSvg);

function hasCmd(cmd) {
  try {
    execFileSync("which", [cmd], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

const useRsvg = hasCmd("rsvg-convert");
const useMagick = !useRsvg && hasCmd("magick");
if (!useRsvg && !useMagick) {
  throw new Error("Install librsvg2-tools (rsvg-convert) or ImageMagick (magick).");
}

for (const size of [16, 32, 48, 128]) {
  const output = join(ICON_DIR, `icon${size}.png`);
  if (useRsvg) {
    execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), activeSvg, "-o", output]);
  } else {
    execFileSync("magick", [
      "-background", "none",
      "-density", "384",
      activeSvg,
      "-resize", `${size}x${size}`,
      "-strip",
      output,
    ]);
  }
  console.log(`Built ${output} from ${variant}.svg (${size}x${size})`);
}
