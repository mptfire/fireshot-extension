// src/crop.ts
export interface CssRect {
  x: number;
  y: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  dpr: number;
}

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const MIN_SELECTION_PX = 2;

export function computeCropRect(
  rect: CssRect,
  imageWidth: number,
  imageHeight: number
): PixelRect | null {
  if (imageWidth <= 0 || imageHeight <= 0) {
    return null;
  }
  const scaleX =
    rect.viewportWidth > 0 ? imageWidth / rect.viewportWidth : Math.max(rect.dpr, 1);
  const scaleY =
    rect.viewportHeight > 0 ? imageHeight / rect.viewportHeight : Math.max(rect.dpr, 1);

  const left = Math.max(0, Math.min(imageWidth, Math.round(rect.x * scaleX)));
  const top = Math.max(0, Math.min(imageHeight, Math.round(rect.y * scaleY)));
  const right = Math.max(0, Math.min(imageWidth, Math.round((rect.x + rect.width) * scaleX)));
  const bottom = Math.max(0, Math.min(imageHeight, Math.round((rect.y + rect.height) * scaleY)));
  // Reject non-finite geometry (NaN/Infinity from malformed input) before size checks.
  if (![left, top, right, bottom].every(Number.isFinite)) {
    return null;
  }

  const width = right - left;
  const height = bottom - top;
  if (width < MIN_SELECTION_PX || height < MIN_SELECTION_PX) {
    return null;
  }
  return { x: left, y: top, width, height };
}
