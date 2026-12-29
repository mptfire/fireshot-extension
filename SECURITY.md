# Security Policy

## Supported Versions

| Version | Supported |
|---|---|
| 0.1.x | yes |

## Reporting a Vulnerability

Report privately via GitHub Security Advisories (`https://github.com/mptfire/fireshot-extension/security/advisories/new`) or email the maintainer (`mptfire`). Do not open public issues for security bugs.

## Threat Model

- **Zero network stack:** No `fetch`, `XMLHttpRequest`, `WebSocket`, remote fonts, or telemetry.
- **Minimal permissions:** `activeTab`, `scripting`, and `downloads` only. No `<all_urls>`, no `host_permissions`, no `tabs`, no `storage`, no `offscreen`.
- **Page isolation:** The region selector mounts inside a `closed` Shadow DOM, never reads page DOM/text, removes itself before capture, and returns only crop coordinates.
- **No persistence:** Captured bitmaps live in memory for a single-use handoff to `result.html` and are wiped immediately upon read.

## Audit

A source security & privacy audit (run-1, quick profile, 2026-12-29) covered message
validation, content injection, capture-data handling, manifest permissions, the release
supply chain, and a privacy scrub: **no critical or high findings**; hardening fixes and
the residual accepted trade-offs below shipped in v0.1.1. See
[docs/security-privacy-audit.md](docs/security-privacy-audit.md) and the machine-readable
report in the store's `/reports/` for the shipped version.

## Residual trade-offs (accepted, by design)

- The region overlay mounts a host element in the page's light DOM: the page can detect
  that a capture overlay exists (extension-presence fingerprinting) and can remove it to
  disrupt its own capture UX. It cannot read page data through the overlay, cannot forge a
  selection, and never receives drag geometry (isolated world + closed Shadow DOM +
  stopPropagation).
- Dependency install scripts run at `npm ci` time (esbuild/fsevents); all 124 packages are
  dev-only with zero runtime dependencies, and the deterministic pack contains only bundled
  extension code.
