# Changelog

All notable changes to the Fireshot browser extension. Format: Keep a Changelog.

## [0.1.1] — 2026-12-29

Ships the security & privacy audit run-1 hardening (no behaviour changes beyond the fixes).

### Fixed
- C-01: NaN geometry from malformed input is rejected in the crop math (finite guard).
- C-02: overlay host uses a per-injection random id; backdrop events stop propagation (drag coordinates never reach page listeners). Presence detection by the page remains possible and is documented.
- C-03: a page-removed overlay now deregisters its stale Esc interceptor.
- C-04: release preflight (scripts/verify-release-assets.mjs) binds dist/ artifacts to the recorded build hashes before publish.
- C-05: background message layer is testable and covered (single-use handoff, wipe-on-read, rejection paths).

### Changed
- Privacy scrub: QA evidence genericized; repository history rewritten pre-publication (no personal paths in any blob).

## [0.1.0] — unreleased (beta)

### Changed
- Store audit: **passed** — permission risk 14/100 (activeTab 2 + scripting 6 + downloads 6,
  Medium band), overprivilege 0, zero critical findings, zero discrepancies
  (docs/audit-report-v0.1.0.json). capability guard in getApi() validates namespaces at
  runtime, which also makes chrome.*/browser.* literals visible to the store's
  over-declaration scanner.

### Fixed
- Region-capture failures are no longer silent: the result view opens with a red error
  banner (e.g. file:// pages without "Allow access to file URLs"). Popup and result errors
  are prominent red banners instead of small text.

### Changed
- Popup/result buttons: "Download" renamed **Save** (disk icon), Copy carries a copy icon (owner request 2026-12-28).

### Added
- Interactive crop adjustment in the result view: 8 resize handles, drag to move,
  Full Tab reset, arrow-key nudge (1 px / Ctrl 10 px, Shift resizes east/south edge),
  Ctrl+C copy, Ctrl+S save, Esc close. The service worker hands the full tab bitmap plus
  the initial drag rectangle to result.html — crops expand outward, shrink, and apply at
  Copy/Save time (senior-dev approved for v0.1.0).
- Icon mark redesigned: **shutter-iris** (owner pick 2026-12-28) — clean-room geometric
  shutter squircle in the #ff6a3d palette; replaces the flame for the extension
  (16/32/48/128 regenerated from the SVG master). Desktop app keeps the flame pending
  a desktop-side adoption decision.
- Visible tab capture and drag region capture (closed Shadow DOM overlay, Esc cancels).
- Focused result view with Copy / Download PNG / Close; single-use capture handoff
  (bitmap wiped from memory on read).
- Deterministic pack: `fireshot-<version>-chromium.zip` + `fireshot-<version>-firefox.xpi`,
  3× byte-identical sha256 verification.
- Permissions: `activeTab`, `scripting`, `downloads` only (audit target: Low, ratio 0).
- Store pipeline: `.ngit/release.yaml` (Blossom + NIP-82), audit report, catalog entry.
- Firefox beta ships unsigned (about:debugging / Dev / Nightly); AMO unlisted signing
  deliberately skipped for now (owner decision 2026-12-28). Chromium channel zip-only.
