# Fireshot (browser extension)

Clean-room MV3 screenshot extension for Chromium and Firefox: capture the visible tab
or a dragged region (closed Shadow DOM overlay), crop locally in memory, copy or download
the PNG. Zero telemetry, zero network requests.

Part of the Fireshot family alongside the desktop Qt app
([fireshot](https://github.com/mptfire/fireshot), fireshot.mptfire.de). Distributed
through the nBrowserExt store (https://nbrowserextstore.mptfire.de/store/).

## Permissions (v0.1)

`activeTab`, `scripting`, `downloads` — nothing else. Every declared permission maps to an
invoked API (audit `overprivilege_ratio: 0`). Clipboard writes use the focused extension
document + user gesture; no `clipboardWrite`, no `offscreen`, no `storage`, no
`host_permissions`, no `tabs`.

## Development

```sh
npm install        # dev tooling only (typescript, esbuild, vitest)
npm run typecheck  # tsc --noEmit, strict
npm test           # vitest: crop math, filename, manifest parity
npm run verify:pack  # deterministic build + 3x byte-identical sha256 verification
```

Packed artefacts land in `dist/`: `fireshot-<version>-chromium.zip` and
`fireshot-<version>-firefox.xpi` (same content, browser-specific manifest).

## Firefox install note

The beta .xpi is **unsigned** (AMO unlisted signing deliberately skipped): load it via
`about:debugging` (temporary) on release Firefox, or permanently on Firefox Developer
Edition / Nightly (`xpinstall.signatures.required = false`). Release-channel installs
would need AMO self-distribution signing later — tracked as a follow-up, not a blocker.

## Manual test matrix

Load `dist/fireshot-0.1.0-chromium.zip` content unpacked (or `manifests/` + built JS) in
Brave/Chrome and Firefox 128+, then verify: clipboard PNG paste without `clipboardWrite`,
`chrome://` / `about:` pages give clean errors, aggressive `* { all: unset !important }`
pages leave the overlay intact, non-100% browser zoom crops correctly, reload of
`result.html` shows "Capture expired" (single-use handoff).

## Release

`.ngit/release.yaml` targets the nBrowserExt store pipeline (Blossom + NIP-82 via
`ngit release publish`). Store audit report must be attached before catalog listing.
See `SECURITY.md` for the threat model.

## License

MIT. Written from scratch; no code from other extensions.
