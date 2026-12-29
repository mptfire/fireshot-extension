# Fireshot extension — roadmap (2026-12-29)

Status: **v0.1.1 live** on the nBrowserExt store (https://nbrowserextstore.mptfire.de/store/dev.nbrowserext.fireshot/),
mirrored to GitHub (mptfire/fireshot-extension) and ngit. Security & privacy audit run-1
passed (no critical/high; all fixes shipped in v0.1.1).

## Shipped

- v0.1.0 — Scope A: visible tab + region capture (closed Shadow DOM overlay), result view,
  3 permissions, deterministic pack, store publication.
- v0.1.1 — audit hardening: finite-geometry guard (C-01), random overlay id + event
  isolation (C-02), stale-listener guard (C-03), release-asset preflight (C-04),
  background message-layer tests (C-05), privacy scrub (C-06).

## v0.2.0 candidates (owner prioritises)

| ID | Item | Note |
|---|---|---|
| V2-1 | **activeTab-only frozen-frame capture** | Capture on click, select on the frozen image in result.html — drops `scripting` + overlay.ts → audit score 2 (Low); desktop-parity UX. Senior-dev logged. |
| V2-2 | Lite editor (Canvas 2D) | Re-crop + solid Redact + arrow/rect on the captured image |
| V2-3 | Reproducible from-source rebuild | Upgrades audit `reproducibility` from `not_attempted` |
| V2-4 | CRX channel + updates.xml | Chromium one-click update channel (keypair + packing) |
| V2-5 | Full Firefox sweep | Complete the Firefox column of MANUAL-TEST.md |

## Decisions

- **Mobile (2026-12-29, owner): native app NO-GO.** The Android/FOSS space is crowded exactly
  where Fireshot would compete (built-in capture + markup, Screenshot Tile, Stitch, Sketches,
  Shots Studio), and the core differentiators (countdown overlay, auto re-capture, Wayland
  portal) barely translate to touch. **Someday-slice:** a tiny "share privately" companion
  (pick screenshot → solid Redact → share) — the one thing built-in markup does worst. The
  browser extension is the mobile-adjacent surface. (Desktop roadmap records the same decision.)
- Napp/web version: no-go (browser sandbox cannot capture the OS screen).
- AMO: skipped; Firefox beta ships unsigned (about:debugging / Dev / Nightly).
- Chromium channel: zip-only for v0.1.x; CRX + updates.xml = V2-4.

## Residual accepted trade-offs (documented in SECURITY.md)

- Page can detect the overlay's presence (light-DOM host) and disrupt its own capture UX;
  it cannot read page data, forge a selection, or receive drag geometry.
- Dependency install scripts run at npm ci time (dev-only, zero runtime deps).
- Reproducibility: `not_attempted` until V2-3.
