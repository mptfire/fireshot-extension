// src/result.ts
import { dataUrlToBlob, getApi } from "./browser-api";
import { computeCropRect, type CssRect, type PixelRect } from "./crop";
import { applyDragHandle, nudgeCropRect, type DragHandle } from "./crop-adjust";
import { formatCaptureFilename } from "./filename";

const api = getApi();
const wrapEl = document.getElementById("canvasWrap") as HTMLDivElement;
const previewEl = document.getElementById("preview") as HTMLImageElement;
const cropBoxEl = document.getElementById("cropBox") as HTMLDivElement;
const dimsEl = document.getElementById("dims") as HTMLSpanElement;
const statusEl = document.getElementById("status") as HTMLSpanElement;
const fullBtn = document.getElementById("fullBtn") as HTMLButtonElement;
const copyBtn = document.getElementById("copyBtn") as HTMLButtonElement;
const downloadBtn = document.getElementById("downloadBtn") as HTMLButtonElement;
const closeBtn = document.getElementById("closeBtn") as HTMLButtonElement;

let imgW = 0;
let imgH = 0;
let cropRect: PixelRect | null = null;
let dragState: {
  handle: DragHandle;
  startX: number;
  startY: number;
  startRect: PixelRect;
  scaleX: number;
  scaleY: number;
} | null = null;

function setStatus(text: string, isError = false): void {
  statusEl.textContent = text;
  statusEl.className = isError ? "status err" : "status";
}

function setActionsDisabled(disabled: boolean): void {
  fullBtn.disabled = disabled;
  copyBtn.disabled = disabled;
  downloadBtn.disabled = disabled;
}

function renderCropBox(): void {
  if (!cropRect || imgW <= 0 || imgH <= 0) return;
  cropBoxEl.style.left = `${(cropRect.x / imgW) * 100}%`;
  cropBoxEl.style.top = `${(cropRect.y / imgH) * 100}%`;
  cropBoxEl.style.width = `${(cropRect.width / imgW) * 100}%`;
  cropBoxEl.style.height = `${(cropRect.height / imgH) * 100}%`;
  dimsEl.textContent = `${cropRect.width} × ${cropRect.height} px`;
}

function exportCroppedPng(): Promise<Blob> {
  if (!cropRect || imgW <= 0 || imgH <= 0) {
    return Promise.reject(new Error("No capture loaded."));
  }
  const canvas = document.createElement("canvas");
  canvas.width = cropRect.width;
  canvas.height = cropRect.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return Promise.reject(new Error("2D canvas context unavailable."));
  }
  ctx.drawImage(
    previewEl,
    cropRect.x,
    cropRect.y,
    cropRect.width,
    cropRect.height,
    0,
    0,
    cropRect.width,
    cropRect.height
  );
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not encode PNG."));
    }, "image/png");
  });
}

async function doCopy(): Promise<void> {
  try {
    const blob = await exportCroppedPng();
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setStatus("Copied to clipboard.");
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Clipboard copy failed.", true);
  }
}

async function doDownload(): Promise<void> {
  try {
    const blob = await exportCroppedPng();
    const blobUrl = URL.createObjectURL(blob);
    const filename = formatCaptureFilename();
    await api.downloads.download({ url: blobUrl, filename, saveAs: false });
    setStatus(`Saved ${filename}`);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Download failed.", true);
  }
}

cropBoxEl.addEventListener("pointerdown", (ev: PointerEvent) => {
  if (ev.button !== 0 || !cropRect) return;
  const target = ev.target as HTMLElement | null;
  const handle = (target?.dataset.handle as DragHandle | undefined) ?? "move";
  const box = previewEl.getBoundingClientRect();
  if (box.width <= 0 || box.height <= 0) return;

  ev.preventDefault();
  cropBoxEl.setPointerCapture(ev.pointerId);
  dragState = {
    handle,
    startX: ev.clientX,
    startY: ev.clientY,
    startRect: { ...cropRect },
    scaleX: imgW / box.width,
    scaleY: imgH / box.height,
  };
});

cropBoxEl.addEventListener("pointermove", (ev: PointerEvent) => {
  if (!dragState) return;
  const dx = (ev.clientX - dragState.startX) * dragState.scaleX;
  const dy = (ev.clientY - dragState.startY) * dragState.scaleY;
  cropRect = applyDragHandle(dragState.startRect, dragState.handle, dx, dy, imgW, imgH);
  renderCropBox();
});

const endDrag = (ev: PointerEvent): void => {
  if (!dragState) return;
  if (cropBoxEl.hasPointerCapture(ev.pointerId)) {
    cropBoxEl.releasePointerCapture(ev.pointerId);
  }
  dragState = null;
};
cropBoxEl.addEventListener("pointerup", endDrag);
cropBoxEl.addEventListener("pointercancel", endDrag);

fullBtn.addEventListener("click", () => {
  if (imgW <= 0 || imgH <= 0) return;
  cropRect = { x: 0, y: 0, width: imgW, height: imgH };
  renderCropBox();
  setStatus("Selection reset to full tab.");
});

copyBtn.addEventListener("click", () => void doCopy());
downloadBtn.addEventListener("click", () => void doDownload());
closeBtn.addEventListener("click", () => window.close());

window.addEventListener("keydown", (ev: KeyboardEvent) => {
  if (ev.key === "Escape") {
    window.close();
    return;
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "c") {
    ev.preventDefault();
    void doCopy();
    return;
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "s") {
    ev.preventDefault();
    void doDownload();
    return;
  }
  if (cropRect) {
    const next = nudgeCropRect(cropRect, ev.key, ev.shiftKey, ev.ctrlKey, imgW, imgH);
    if (next) {
      ev.preventDefault();
      cropRect = next;
      renderCropBox();
    }
  }
});

async function init(): Promise<void> {
  const error = new URLSearchParams(window.location.search).get("error");
  if (error) {
    setStatus(`Capture failed — ${error}`, true);
    setActionsDisabled(true);
    return;
  }
  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) {
    setStatus("No capture found.", true);
    setActionsDisabled(true);
    return;
  }
  const res = (await api.runtime.sendMessage({
    type: "FIRESHOT_TAKE_CAPTURE",
    id,
  })) as {
    ok?: boolean;
    error?: string;
    capture?: { dataUrl: string; initialCssRect: CssRect | null };
  };

  if (!res?.ok || !res.capture) {
    setStatus(res?.error ?? "Capture expired.", true);
    setActionsDisabled(true);
    return;
  }

  const blob = await dataUrlToBlob(res.capture.dataUrl);
  const objectUrl = URL.createObjectURL(blob);
  previewEl.addEventListener(
    "load",
    () => {
      URL.revokeObjectURL(objectUrl);
      imgW = previewEl.naturalWidth;
      imgH = previewEl.naturalHeight;
      const initial = res.capture?.initialCssRect
        ? computeCropRect(res.capture.initialCssRect, imgW, imgH)
        : null;
      cropRect = initial ?? { x: 0, y: 0, width: imgW, height: imgH };
      wrapEl.hidden = false;
      renderCropBox();
    },
    { once: true }
  );
  previewEl.src = objectUrl;
}

void init();
