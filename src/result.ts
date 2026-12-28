// src/result.ts
import { dataUrlToBlob, getApi } from "./browser-api";
import { formatCaptureFilename } from "./filename";

const api = getApi();
const previewEl = document.getElementById("preview") as HTMLImageElement;
const dimsEl = document.getElementById("dims") as HTMLSpanElement;
const statusEl = document.getElementById("status") as HTMLSpanElement;
const copyBtn = document.getElementById("copyBtn") as HTMLButtonElement;
const downloadBtn = document.getElementById("downloadBtn") as HTMLButtonElement;
const closeBtn = document.getElementById("closeBtn") as HTMLButtonElement;

let currentBlob: Blob | null = null;

function setStatus(text: string, isError = false): void {
  statusEl.textContent = text;
  statusEl.className = isError ? "status err" : "status";
}

async function init(): Promise<void> {
  const error = new URLSearchParams(window.location.search).get("error");
  if (error) {
    setStatus(`Capture failed — ${error}`, true);
    copyBtn.disabled = true;
    downloadBtn.disabled = true;
    return;
  }
  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) {
    setStatus("No capture found.", true);
    copyBtn.disabled = true;
    downloadBtn.disabled = true;
    return;
  }
  const res = (await api.runtime.sendMessage({
    type: "FIRESHOT_TAKE_CAPTURE",
    id,
  })) as { ok?: boolean; error?: string; capture?: { dataUrl: string; width: number; height: number } };

  if (!res?.ok || !res.capture) {
    setStatus(res?.error ?? "Capture expired.", true);
    copyBtn.disabled = true;
    downloadBtn.disabled = true;
    return;
  }

  currentBlob = await dataUrlToBlob(res.capture.dataUrl);
  const objectUrl = URL.createObjectURL(currentBlob);
  previewEl.src = objectUrl;
  dimsEl.textContent = `${res.capture.width} × ${res.capture.height} px`;
}

copyBtn.addEventListener("click", async () => {
  if (!currentBlob) return;
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": currentBlob })]);
    setStatus("Copied to clipboard.");
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Clipboard copy failed.", true);
  }
});

downloadBtn.addEventListener("click", async () => {
  if (!currentBlob) return;
  try {
    const blobUrl = URL.createObjectURL(currentBlob);
    const filename = formatCaptureFilename();
    await api.downloads.download({ url: blobUrl, filename, saveAs: false });
    setStatus(`Saved ${filename}`);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Download failed.", true);
  }
});

closeBtn.addEventListener("click", () => window.close());
window.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") window.close();
});

void init();
