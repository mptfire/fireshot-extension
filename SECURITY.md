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
