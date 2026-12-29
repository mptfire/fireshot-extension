#!/usr/bin/env node
// Release-asset preflight (audit C-04): assert that the artifacts in dist/ are
// exactly the ones recorded in docs/pack-sha256-v0.1.0.txt before they are
// published. Run this right before `ngit release publish`.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const version = pkg.version;
const log = readFileSync(join(ROOT, "docs", `pack-sha256-v${version}.txt`), "utf8");

const recorded = new Map();
for (const m of log.matchAll(/(fireshot-[^:\s]+)\s+sha256=([0-9a-f]{64})/g)) {
  recorded.set(m[1], m[2]);
}

let failures = 0;
for (const kind of ["chromium.zip", "firefox.xpi"]) {
  const name = `fireshot-${version}-${kind}`;
  const path = join(ROOT, "dist", name);
  if (!existsSync(path)) {
    console.error(`MISSING: dist/${name}`);
    failures += 1;
    continue;
  }
  const actual = createHash("sha256").update(readFileSync(path)).digest("hex");
  const expected = recorded.get(name);
  if (!expected) {
    console.error(`NO RECORD: ${name} is not in docs/pack-sha256-v${version}.txt`);
    failures += 1;
  } else if (actual !== expected) {
    console.error(`MISMATCH: dist/${name} ${actual} != recorded ${expected}`);
    failures += 1;
  } else {
    console.log(`OK: ${name} sha256=${actual}`);
  }
}

process.exit(failures === 0 ? 0 : 1);
