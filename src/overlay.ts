// src/overlay.ts
// Injected on demand via scripting.executeScript under activeTab.
// Never reads page content; returns only drag geometry after removing itself.
(() => {
  const HOST_PREFIX = "__fireshot_region_overlay_host__";
  // Per-injection random suffix: a hostile page cannot hard-target a fixed id.
  // Residual: the host element is page-visible (light DOM) and carries a stable
  // data attribute for stale-overlay dedupe, so extension-presence detection by
  // the page remains possible — accepted trade-off, documented in SECURITY.md.
  const host = document.createElement("div");
  host.dataset.fireshotOverlay = "1";
  document.querySelectorAll("[data-fireshot-overlay]").forEach((el) => {
    if (el !== host) el.remove();
  });
  host.style.cssText =
    "position:fixed;inset:0;z-index:2147483647;margin:0;padding:0;border:0;pointer-events:auto;";
  const shadow = host.attachShadow({ mode: "closed" });

  const style = document.createElement("style");
  style.textContent = `
    .backdrop {
      position: fixed; inset: 0; cursor: crosshair; user-select: none;
      background: rgba(17, 17, 17, 0.28);
    }
    .selection {
      position: fixed; display: none; box-sizing: border-box;
      border: 2px solid #ff6a3d; background: rgba(255, 106, 61, 0.12);
      pointer-events: none;
    }
    .hint {
      position: fixed; top: 16px; left: 50%; transform: translateX(-50%);
      padding: 8px 14px; border-radius: 8px;
      background: rgba(20, 20, 24, 0.9); color: #ffffff;
      font: 600 13px/1.3 system-ui, -apple-system, sans-serif;
      border: 1px solid rgba(255, 106, 61, 0.65); pointer-events: none;
    }
  `;

  const backdrop = document.createElement("div");
  backdrop.className = "backdrop";
  const box = document.createElement("div");
  box.className = "selection";
  const hint = document.createElement("div");
  hint.className = "hint";
  hint.textContent = "Drag to select region — Esc to cancel";

  shadow.append(style, backdrop, box, hint);
  document.documentElement.append(host);

  let startX = 0;
  let startY = 0;
  let dragging = false;

  const send = (payload: Record<string, unknown>): void => {
    const g = globalThis as unknown as {
      browser?: { runtime: typeof chrome.runtime };
      chrome?: { runtime: typeof chrome.runtime };
    };
    const runtime = (g.browser ?? g.chrome)?.runtime;
    if (runtime) {
      void runtime.sendMessage(payload);
    }
  };

  const cleanup = (): void => {
    window.removeEventListener("keydown", onKeyDown, true);
    host.remove();
  };

  const onKeyDown = (ev: KeyboardEvent): void => {
    // If the page removed the host mid-selection, drop our stale window listener
    // instead of keeping an Esc interceptor alive on a dead overlay.
    if (!host.isConnected) {
      window.removeEventListener("keydown", onKeyDown, true);
      return;
    }
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      cleanup();
      send({ type: "FIRESHOT_REGION_CANCELLED" });
    }
  };

  backdrop.addEventListener("pointerdown", (ev: PointerEvent) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    dragging = true;
    startX = ev.clientX;
    startY = ev.clientY;
    backdrop.setPointerCapture(ev.pointerId);
    box.style.display = "block";
    box.style.left = `${startX}px`;
    box.style.top = `${startY}px`;
    box.style.width = "0px";
    box.style.height = "0px";
  });

  backdrop.addEventListener("pointermove", (ev: PointerEvent) => {
    if (!dragging) return;
    ev.stopPropagation();
    const x = Math.min(startX, ev.clientX);
    const y = Math.min(startY, ev.clientY);
    const w = Math.abs(ev.clientX - startX);
    const h = Math.abs(ev.clientY - startY);
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    box.style.width = `${w}px`;
    box.style.height = `${h}px`;
    hint.textContent = `${Math.round(w)} × ${Math.round(h)} px — Release to capture, Esc to cancel`;
  });

  backdrop.addEventListener("pointerup", (ev: PointerEvent) => {
    if (!dragging) return;
    ev.stopPropagation();
    dragging = false;
    const x = Math.min(startX, ev.clientX);
    const y = Math.min(startY, ev.clientY);
    const width = Math.abs(ev.clientX - startX);
    const height = Math.abs(ev.clientY - startY);
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;

    cleanup();
    if (width < 2 || height < 2) {
      send({ type: "FIRESHOT_REGION_CANCELLED" });
      return;
    }

    // Wait 2 animation frames so compositor clears the overlay before captureVisibleTab.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        send({
          type: "FIRESHOT_REGION_SELECTED",
          rect: { x, y, width, height, viewportWidth, viewportHeight, dpr },
        });
      });
    });
  });

  window.addEventListener("keydown", onKeyDown, true);
})();
