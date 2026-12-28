import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { computeCropRect } from "../src/crop";
import { applyDragHandle, nudgeCropRect } from "../src/crop-adjust";
import { formatCaptureFilename } from "../src/filename";

const ROOT = resolve(import.meta.dirname, "..");

describe("crop math", () => {
  it("scales CSS pixels using bitmap/viewport ratio (zoom & fractional DPR safe)", () => {
    const res = computeCropRect(
      { x: 100, y: 50, width: 200, height: 100, viewportWidth: 1000, viewportHeight: 500, dpr: 1.5 },
      1500,
      750
    );
    expect(res).toEqual({ x: 150, y: 75, width: 300, height: 150 });
  });

  it("clamps out-of-bounds drag coordinates", () => {
    const res = computeCropRect(
      { x: -10, y: -10, width: 500, height: 500, viewportWidth: 400, viewportHeight: 300, dpr: 1 },
      400,
      300
    );
    expect(res).toEqual({ x: 0, y: 0, width: 400, height: 300 });
  });

  it("rejects accidental sub-2px clicks", () => {
    expect(
      computeCropRect(
        { x: 10, y: 10, width: 1, height: 1, viewportWidth: 100, viewportHeight: 100, dpr: 1 },
        100,
        100
      )
    ).toBeNull();
  });
});

describe("filename formatting", () => {
  it("formats deterministic PNG filenames", () => {
    const d = new Date(2026, 11, 28, 9, 5, 3);
    expect(formatCaptureFilename(d)).toBe("fireshot_2026-12-28_09-05-03.png");
  });
});

describe("manifest security & parity", () => {
  const chromium = JSON.parse(readFileSync(resolve(ROOT, "manifests/chromium.json"), "utf8"));
  const firefox = JSON.parse(readFileSync(resolve(ROOT, "manifests/firefox.json"), "utf8"));

  it("matches version and minimal permissions across browsers", () => {
    expect(chromium.version).toBe(firefox.version);
    expect(chromium.permissions).toEqual(["activeTab", "scripting", "downloads"]);
    expect(firefox.permissions).toEqual(["activeTab", "scripting", "downloads"]);
    expect(chromium.host_permissions).toBeUndefined();
    expect(firefox.host_permissions).toBeUndefined();
  });

  it("uses browser-specific MV3 background fields and gecko ID", () => {
    expect(chromium.background.service_worker).toBe("background.js");
    expect(firefox.background.scripts).toEqual(["background.js"]);
    expect(firefox.browser_specific_settings.gecko.id).toBe("fireshot@mptfire.de");
  });
});

describe("interactive crop adjust", () => {
  const start = { x: 100, y: 100, width: 200, height: 150 };

  it("moves without shrinking at edges", () => {
    expect(applyDragHandle(start, "move", 500, -500, 500, 400)).toEqual({
      x: 300,
      y: 0,
      width: 200,
      height: 150,
    });
  });

  it("expands outward and shrinks while respecting minimum crop size", () => {
    expect(applyDragHandle(start, "nw", -40, -30, 500, 400)).toEqual({
      x: 60,
      y: 70,
      width: 240,
      height: 180,
    });
    expect(applyDragHandle(start, "se", -999, -999, 500, 400)).toEqual({
      x: 100,
      y: 100,
      width: 4,
      height: 4,
    });
  });

  it("supports keyboard move (1px / 10px) and Shift resize", () => {
    expect(nudgeCropRect(start, "ArrowRight", false, true, 500, 400)).toEqual({
      x: 110,
      y: 100,
      width: 200,
      height: 150,
    });
    expect(nudgeCropRect(start, "ArrowDown", true, false, 500, 400)).toEqual({
      x: 100,
      y: 100,
      width: 200,
      height: 151,
    });
  });
});
