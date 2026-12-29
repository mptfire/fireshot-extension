# Manual test matrix — v0.1.0-beta.1 (owner, interactive)

**Serve the demo pages over localhost** (file:// pages block extension capture unless
"Allow access to file URLs" is enabled): `http://localhost:8907/demo.html` and
`http://localhost:8907/css-clobber.html` (server started in the repo demo/ folder).

Prepared unpacked builds (no install needed):

- Chromium/Brave: `dist/dev-chromium/` (from the packed zip)
- Firefox: `dist/dev-firefox/` (from the packed .xpi)

## Load

- **Brave/Chrome:** open `brave://extensions` → Developer mode ON → **Load unpacked** →
  select `~/dev/fireshot-extension/dist/dev-chromium`. Pin Fireshot.
- **Firefox:** open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** →
  select `~/dev/fireshot-extension/dist/dev-firefox/manifest.json`.

## Matrix (tick each)

| # | Test | Chromium | Firefox 128+ |
|---|---|---|---|
| 1 | Region drag on `demo/demo.html` → result view opens with correct crop — **VERIFIED 2026-12-28/29** | ☑ | ☑ |
| 2 | Esc during drag cancels (no result tab) — **VERIFIED 2026-12-29** | ☑ | ☐ |
| 3 | Tiny drag (<2 px) cancels without error — **VERIFIED 2026-12-29** | ☑ | ☐ |
| 4 | Capture Visible Tab → result view — **VERIFIED 2026-12-28** (owner downloads: 2560×1325 + 2513×1276 tab captures) | ☑ | ☐ |
| 5 | Popup "Copy Tab" (copy icon) → paste (no `clipboardWrite` declared) — **VERIFIED 2026-12-28**: pasted output 2560×1325 | ☑ | ☐ |
| 6 | Result view Copy → paste elsewhere — **VERIFIED 2026-12-29** (also: Save PNG landed fireshot_2026-12-29_02-09-45.png 934×349) | ☑ | ☐ |
| 7 | Result view **Save PNG** → lands in ~/Downloads as `fireshot_*.png` (VERIFIED 2026-12-28: 3 files, pattern correct, no save dialog) | ☑ | ☐ |
| 8 | Restricted page error path: `brave://settings` / `about:config`, click capture → **red error banner in the popup** (popup stays open), no crash — **VERIFIED 2026-12-29** (owner: red banner shown) | ☑ | ☐ |
| 9 | `demo/css-clobber.html` **via localhost**: overlay intact — **VERIFIED 2026-12-28**: drag box draws (CDP repro: 392 px box mid-drag, identical to demo control; owner's 916×353 region capture saved). | ☑ | ☐ |
| 10 | Browser zoom 110% + region drag → crop matches selection — **VERIFIED 2026-12-28** | ☑ | ☐ |
| 11 | Reload the result tab → "Capture expired" — **VERIFIED 2026-12-28** | ☑ | ☐ |
| 12 | Network check: zero requests (DevTools Network on background/result) — **VERIFIED 2026-12-28** | ☑ | ☐ |
| 13 | Interactive crop-adjust: drag 8 handles outward/inward, box drag-move, Full Tab reset, arrow nudge (1 px / Ctrl 10 px), Shift resize, Ctrl+C / Ctrl+S / Esc — export uses the ADJUSTED crop dimensions | ☑ | ☑ |

# Screenshots (1280×800, zero PII, demo page only) — DONE 2026-12-29

Captured headless from the real built extension (popup rendered from popup.html,
overlay mid-drag, result view with crop handles) + OG card via scripts/build-og.mjs.
Owner confirmed shutter-iris toolbar mark "looks lovely".

Save exactly to `~/dev/fireshot-extension/docs/screenshots/`:

1. `ext-popup.png` — demo page + Fireshot popup open
2. `ext-region.png` — mid-drag crosshair + selection rect on the demo page
3. `ext-result.png` — result view with a captured image

Then tell the agent — OG card (`node scripts/build-og.mjs`) and the store audit run next.
