// src/background.ts
import { getApi, type BrowserApi } from "./browser-api";
import type { CssRect } from "./crop";

export interface PendingCapture {
  id: string;
  dataUrl: string;
  initialCssRect: CssRect | null;
}

export interface PendingCaptureState {
  pending: PendingCapture | null;
}

function newCaptureId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function openResultTab(api: BrowserApi, capture: PendingCapture): Promise<void> {
  const url = api.runtime.getURL(`result.html?id=${encodeURIComponent(capture.id)}`);
  await api.tabs.create({ url });
}

async function openResultError(api: BrowserApi, message: string): Promise<void> {
  const url = api.runtime.getURL(`result.html?error=${encodeURIComponent(message)}`);
  await api.tabs.create({ url });
}

// Exported for unit tests: the message layer carries the extension's security
// claims (sender window binding, single-use handoff, wipe-on-read).
export function createMessageHandler(api: BrowserApi, state: PendingCaptureState) {
  return (
    message: Record<string, unknown>,
    sender: { tab?: { windowId?: number } },
    sendResponse: (response: Record<string, unknown>) => void
  ): boolean => {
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
      const id = newCaptureId();
      state.pending = { id, dataUrl, initialCssRect: null };
      void api.tabs
        .create({ url: api.runtime.getURL(`result.html?id=${encodeURIComponent(id)}`) })
        .then(() => sendResponse({ ok: true }))
        .catch((err: unknown) => {
          state.pending = null;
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
        .then((raw) => {
          const id = newCaptureId();
          state.pending = { id, dataUrl: raw, initialCssRect: rect };
          return api.tabs.create({ url: api.runtime.getURL(`result.html?id=${encodeURIComponent(id)}`) });
        })
        .catch((err: unknown) => {
          state.pending = null;
          // Surface the failure — never close the overlay and do nothing.
          const msg = err instanceof Error ? err.message : "Capture failed.";
          void openResultError(api, `Capture failed — ${msg}`).catch(() => {});
        });
      return false;
    }

    if (message.type === "FIRESHOT_REGION_CANCELLED") {
      return false;
    }

    if (message.type === "FIRESHOT_TAKE_CAPTURE") {
      const id = typeof message.id === "string" ? message.id : "";
      if (state.pending && state.pending.id === id) {
        const payload = state.pending;
        state.pending = null; // Single-use handoff: wipe from SW memory immediately.
        sendResponse({ ok: true, capture: payload });
      } else {
        sendResponse({ ok: false, error: "Capture expired or already consumed." });
      }
      return false;
    }

    return false;
  };
}

const api = getApi();
const handlerState: PendingCaptureState = { pending: null };
api.runtime.onMessage.addListener(createMessageHandler(api, handlerState));
