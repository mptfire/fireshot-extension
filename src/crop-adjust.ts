import { MIN_SELECTION_PX, type PixelRect } from "./crop";

export type DragHandle = "move" | "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";

export const MIN_CROP_SIZE = Math.max(MIN_SELECTION_PX, 4);

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function clampRect(rect: PixelRect, boundsW: number, boundsH: number): PixelRect {
  const minW = Math.min(MIN_CROP_SIZE, boundsW);
  const minH = Math.min(MIN_CROP_SIZE, boundsH);
  const width = clamp(Math.round(rect.width), minW, boundsW);
  const height = clamp(Math.round(rect.height), minH, boundsH);
  const x = clamp(Math.round(rect.x), 0, Math.max(0, boundsW - width));
  const y = clamp(Math.round(rect.y), 0, Math.max(0, boundsH - height));
  return { x, y, width, height };
}

export function applyDragHandle(
  start: PixelRect,
  handle: DragHandle,
  dx: number,
  dy: number,
  boundsW: number,
  boundsH: number
): PixelRect {
  const base = clampRect(start, boundsW, boundsH);
  const rdx = Math.round(dx);
  const rdy = Math.round(dy);

  if (handle === "move") {
    return {
      x: clamp(base.x + rdx, 0, Math.max(0, boundsW - base.width)),
      y: clamp(base.y + rdy, 0, Math.max(0, boundsH - base.height)),
      width: base.width,
      height: base.height,
    };
  }

  const minW = Math.min(MIN_CROP_SIZE, boundsW);
  const minH = Math.min(MIN_CROP_SIZE, boundsH);
  let left = base.x;
  let top = base.y;
  let right = base.x + base.width;
  let bottom = base.y + base.height;

  if (handle.includes("w")) {
    left = clamp(base.x + rdx, 0, right - minW);
  }
  if (handle.includes("e")) {
    right = clamp(base.x + base.width + rdx, left + minW, boundsW);
  }
  if (handle.includes("n")) {
    top = clamp(base.y + rdy, 0, bottom - minH);
  }
  if (handle.includes("s")) {
    bottom = clamp(base.y + base.height + rdy, top + minH, boundsH);
  }

  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function nudgeCropRect(
  rect: PixelRect,
  key: string,
  shiftKey: boolean,
  ctrlKey: boolean,
  boundsW: number,
  boundsH: number
): PixelRect | null {
  const step = ctrlKey ? 10 : 1;
  switch (key) {
    case "ArrowLeft":
      return applyDragHandle(rect, shiftKey ? "e" : "move", -step, 0, boundsW, boundsH);
    case "ArrowRight":
      return applyDragHandle(rect, shiftKey ? "e" : "move", step, 0, boundsW, boundsH);
    case "ArrowUp":
      return applyDragHandle(rect, shiftKey ? "s" : "move", 0, -step, boundsW, boundsH);
    case "ArrowDown":
      return applyDragHandle(rect, shiftKey ? "s" : "move", 0, step, boundsW, boundsH);
    default:
      return null;
  }
}
