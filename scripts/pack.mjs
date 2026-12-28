#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import * as esbuild from "esbuild";

const ROOT = resolve(import.meta.dirname, "..");
const DIST = join(ROOT, "dist");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const VERSION = pkg.version;
const VERIFY = process.argv.includes("--verify");

function getEpoch() {
  if (process.env.SOURCE_DATE_EPOCH) {
    return Number(process.env.SOURCE_DATE_EPOCH);
  }
  try {
    const ts = execFileSync("git", ["log", "-1", "--format=%ct"], { cwd: ROOT, encoding: "utf8" }).trim();
    if (/^\d+$/.test(ts)) return Number(ts);
  } catch {
    // Fallback for uninitialized repos
  }
  return 1735689600;
}

const EPOCH = getEpoch();

function walkSorted(dir, base = dir) {
  const entries = readdirSync(dir).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const files = [];
  for (const name of entries) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      chmodSync(full, 0o755);
      utimesSync(full, EPOCH, EPOCH);
      files.push(...walkSorted(full, base));
    } else {
      chmodSync(full, 0o644);
      utimesSync(full, EPOCH, EPOCH);
      files.push(relative(base, full));
    }
  }
  return files;
}

async function stageAndZip(target, outFile) {
  const stage = mkdtempSync(join(tmpdir(), `fireshot-stage-${target}-`));
  try {
    await esbuild.build({
      entryPoints: [
        join(ROOT, "src/background.ts"),
        join(ROOT, "src/popup.ts"),
        join(ROOT, "src/result.ts"),
        join(ROOT, "src/overlay.ts"),
      ],
      outdir: stage,
      bundle: true,
      format: "esm",
      target: target === "firefox" ? "firefox128" : "chrome120",
      sourcemap: false,
      minify: false,
      legalComments: "none",
    });

    for (const staticFile of ["popup.html", "popup.css", "result.html", "result.css"]) {
      copyFileSync(join(ROOT, "src", staticFile), join(stage, staticFile));
    }
    copyFileSync(join(ROOT, "manifests", `${target}.json`), join(stage, "manifest.json"));

    const iconsDir = join(stage, "icons");
    mkdirSync(iconsDir, { recursive: true });
    for (const size of [16, 32, 48, 128]) {
      copyFileSync(
        join(ROOT, "assets/icons", `icon${size}.png`),
        join(iconsDir, `icon${size}.png`)
      );
    }

    const fileList = walkSorted(stage);
    rmSync(outFile, { force: true }); // Never update an archive in place.
    execFileSync("zip", ["-X", "-q", "-9", "-@", outFile], {
      cwd: stage,
      input: fileList.join("\n") + "\n",
      env: { ...process.env, TZ: "UTC", LC_ALL: "C" },
    });

    const hash = createHash("sha256").update(readFileSync(outFile)).digest("hex");
    return hash;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

mkdirSync(DIST, { recursive: true });
const outputs = [
  { target: "chromium", file: join(DIST, `fireshot-${VERSION}-chromium.zip`) },
  { target: "firefox", file: join(DIST, `fireshot-${VERSION}-firefox.xpi`) },
];

for (const { target, file } of outputs) {
  const hash1 = await stageAndZip(target, file);
  console.log(`${target}: ${file}  sha256=${hash1}`);
  if (VERIFY) {
    const tmpDir = mkdtempSync(join(tmpdir(), "fireshot-verify-"));
    try {
      const hash2 = await stageAndZip(target, join(tmpDir, "run2.zip"));
      const hash3 = await stageAndZip(target, join(tmpDir, "run3.zip"));
      if (hash1 !== hash2 || hash1 !== hash3) {
        throw new Error(`Non-deterministic pack for ${target}: ${hash1} vs ${hash2} vs ${hash3}`);
      }
      console.log(`  verified 3x byte-identical (${hash1})`);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  }
}
