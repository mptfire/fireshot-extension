// src/background.ts
import { blobToDataUrl, dataUrlToBlob, getApi } from "./browser-api";
import { computeCropRect, type CssRect } from "./crop";

interface PendingCapture {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
}

const api = getApi();
let pendingCapture: PendingCapture | null = null;

function newCaptureId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function normalizeAndCrop(
  rawDataUrl: string,
  rect: CssRect | null
): Promise<{ dataUrl: string; width: number; height: number }> {
  const blob = await dataUrlToBlob(rawDataUrl);
  const bitmap = await createImageBitmap(blob);
  try {
    const crop = rect
      ? computeCropRect(rect, bitmap.width, bitmap.height)
      : { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
    if (!crop) {
      throw new Error("Selected region is empty.");
    }
    const canvas = new OffscreenCanvas(crop.width, crop.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("2D canvas context unavailable.");
    }
    ctx.drawImage(
      bitmap,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      crop.width,
      crop.height
    );
    const outBlob = await canvas.convertToBlob({ type: "image/png" });
    return {
      dataUrl: await blobToDataUrl(outBlob),
      width: crop.width,
      height: crop.height,
    };
  } finally {
    bitmap.close();
  }
}

async function openResultTab(capture: { dataUrl: string; width: number; height: number }): Promise<void> {
  const id = newCaptureId();
  pendingCapture = { id, ...capture };
  const url = api.runtime.getURL(`result.html?id=${encodeURIComponent(id)}`);
  await api.tabs.create({ url });
}

async function openResultError(message: string): Promise<void> {
  const url = api.runtime.getURL(`result.html?error=${encodeURIComponent(message)}`);
  await api.tabs.create({ url });
}

api.runtime.onMessage.addListener((message: Record<string, unknown>, sender, sendResponse) => {
  if (message.type === "FIRESHOT_START_REGION") {
    const tabId = typeof message.tabId === "number" ? message.tabId : undefined;
    if (tabId === undefined) {
      sendResponse({ ok: false, error: "No active tab." });
      return false;
    }
    void api.scripting
      .executeScript({ target: { tabId }, files: ["overlay.js"] })
      .then(() => sendResponse({ ok: true }))
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Cannot capture this page.";
        sendResponse({ ok: false, error: msg });
      });
    return true;
  }

  if (message.type === "FIRESHOT_OPEN_VISIBLE") {
    const dataUrl = typeof message.dataUrl === "string" ? message.dataUrl : "";
    if (!dataUrl) {
      sendResponse({ ok: false, error: "Empty capture." });
      return false;
    }
    void normalizeAndCrop(dataUrl, null)
      .then((normalized) => openResultTab(normalized))
      .then(() => sendResponse({ ok: true }))
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Capture failed.";
        sendResponse({ ok: false, error: msg });
      });
    return true;
  }

  if (message.type === "FIRESHOT_REGION_SELECTED") {
    const windowId = sender.tab?.windowId;
    const rect = message.rect as CssRect | undefined;
    if (windowId === undefined || !rect) {
      return false;
    }
    void api.tabs
      .captureVisibleTab(windowId, { format: "png" })
      .then((raw) => normalizeAndCrop(raw, rect))
      .then((cropped) => openResultTab(cropped))
      .catch((err: unknown) => {
        pendingCapture = null;
        // Surface the failure — never close the overlay and do nothing.
        const msg = err instanceof Error ? err.message : "Capture failed.";
        void openResultError(`Capture failed — ${msg}`).catch(() => {});
      });
    return false;
  }

  if (message.type === "FIRESHOT_REGION_CANCELLED") {
    return false;
  }

  if (message.type === "FIRESHOT_TAKE_CAPTURE") {
    const id = typeof message.id === "string" ? message.id : "";
    if (pendingCapture && pendingCapture.id === id) {
      const payload = pendingCapture;
      pendingCapture = null; // Single-use handoff: wipe from SW memory immediately.
      sendResponse({ ok: true, capture: payload });
    } else {
      sendResponse({ ok: false, error: "Capture expired or already consumed." });
    }
    return false;
  }

  return false;
});
