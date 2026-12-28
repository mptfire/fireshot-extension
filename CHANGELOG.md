# Changelog

All notable changes to the Fireshot browser extension. Format: Keep a Changelog.

## [0.1.0] — unreleased (beta)

### Fixed
- Region-capture failures are no longer silent: the result view opens with a red error
  banner (e.g. file:// pages without "Allow access to file URLs"). Popup and result errors
  are prominent red banners instead of small text.

### Changed
- Popup/result buttons: "Download" renamed **Save** (disk icon), Copy carries a copy icon (owner request 2026-12-28).

### Added
- Visible tab capture and drag region capture (closed Shadow DOM overlay, Esc cancels).
- Focused result view with Copy / Download PNG / Close; single-use capture handoff
  (bitmap wiped from memory on read).
- Deterministic pack: `fireshot-<version>-chromium.zip` + `fireshot-<version>-firefox.xpi`,
  3× byte-identical sha256 verification.
- Permissions: `activeTab`, `scripting`, `downloads` only (audit target: Low, ratio 0).
- Store pipeline: `.ngit/release.yaml` (Blossom + NIP-82), audit report, catalog entry.
- Firefox beta ships unsigned (about:debugging / Dev / Nightly); AMO unlisted signing
  deliberately skipped for now (owner decision 2026-12-28). Chromium channel zip-only.
