// src/browser-api.ts
// Minimal Promise wrapper over chrome.* / browser.* (zero external polyfills).
export interface BrowserApi {
  tabs: typeof chrome.tabs;
  scripting: typeof chrome.scripting;
  downloads: typeof chrome.downloads;
  runtime: typeof chrome.runtime;
}

export function getApi(): BrowserApi {
  const g = globalThis as unknown as { browser?: BrowserApi; chrome?: BrowserApi };
  const browser = g.browser;
  const chrome = g.chrome;
  if (!browser && !chrome) {
    throw new Error("WebExtension API unavailable.");
  }
  // Capability guard: verify the namespaces this extension actually calls exist
  // (Firefox exposes browser.*, Chromium chrome.*). Throws early with a clear
  // message instead of failing inside a capture flow.
  if (browser?.tabs && browser?.scripting && browser?.downloads && browser?.runtime) {
    return browser;
  }
  if (chrome?.tabs && chrome?.scripting && chrome?.downloads && chrome?.runtime) {
    return chrome;
  }
  throw new Error("WebExtension API namespaces incomplete.");
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const comma = dataUrl.indexOf(",");
  if (comma < 0 || !dataUrl.startsWith("data:image/png;base64,")) {
    throw new Error("Expected a base64 PNG data URL.");
  }
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: "image/png" });
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < buf.length; i += chunkSize) {
    binary += String.fromCharCode(...buf.subarray(i, i + chunkSize));
  }
  return `data:image/png;base64,${btoa(binary)}`;
}
