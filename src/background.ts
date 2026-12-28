// src/background.ts
import { getApi } from "./browser-api";
import type { CssRect } from "./crop";

interface PendingCapture {
  id: string;
  dataUrl: string;
  initialCssRect: CssRect | null;
}

const api = getApi();
let pendingCapture: PendingCapture | null = null;

function newCaptureId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function openResultTab(dataUrl: string, initialCssRect: CssRect | null): Promise<void> {
  const id = newCaptureId();
  pendingCapture = { id, dataUrl, initialCssRect };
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
    void openResultTab(dataUrl, null)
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
      .then((raw) => openResultTab(raw, rect))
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
