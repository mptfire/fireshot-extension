// src/popup.ts
import { dataUrlToBlob, getApi } from "./browser-api";
import { formatCaptureFilename } from "./filename";

const api = getApi();
const statusEl = document.getElementById("status") as HTMLParagraphElement;

function setStatus(text: string, isError = false): void {
  statusEl.textContent = text;
  statusEl.className = isError ? "status err" : "status";
}

async function getActiveTab(): Promise<chrome.tabs.Tab> {
  const tabs = await api.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  if (!tab || tab.id === undefined || tab.windowId === undefined) {
    throw new Error("No active tab available.");
  }
  return tab;
}

document.getElementById("regionBtn")?.addEventListener("click", async () => {
  try {
    const tab = await getActiveTab();
    const res = (await api.runtime.sendMessage({
      type: "FIRESHOT_START_REGION",
      tabId: tab.id,
    })) as { ok?: boolean; error?: string };
    if (!res?.ok) {
      setStatus(res?.error ?? "Browser internal pages cannot be captured.", true);
      return;
    }
    window.close();
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Could not start region picker.", true);
  }
});

document.getElementById("visibleBtn")?.addEventListener("click", async () => {
  try {
    const tab = await getActiveTab();
    const dataUrl = await api.tabs.captureVisibleTab(tab.windowId, { format: "png" });
    const res = (await api.runtime.sendMessage({
      type: "FIRESHOT_OPEN_VISIBLE",
      dataUrl,
    })) as { ok?: boolean; error?: string };
    if (!res?.ok) {
      setStatus(res?.error ?? "Capture failed.", true);
      return;
    }
    window.close();
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Browser internal pages cannot be captured.", true);
  }
});

document.getElementById("copyTabBtn")?.addEventListener("click", async () => {
  try {
    const tab = await getActiveTab();
    const dataUrl = await api.tabs.captureVisibleTab(tab.windowId, { format: "png" });
    const blob = await dataUrlToBlob(dataUrl);
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setStatus("Copied to clipboard.");
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Clipboard copy failed.", true);
  }
});

document.getElementById("downloadTabBtn")?.addEventListener("click", async () => {
  try {
    const tab = await getActiveTab();
    const dataUrl = await api.tabs.captureVisibleTab(tab.windowId, { format: "png" });
    const blob = await dataUrlToBlob(dataUrl);
    const blobUrl = URL.createObjectURL(blob);
    await api.downloads.download({
      url: blobUrl,
      filename: formatCaptureFilename(),
      saveAs: false,
    });
    setStatus("Downloaded PNG.");
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Download failed.", true);
  }
});
