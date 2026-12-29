# Security & Privacy Audit — fireshot-extension (run-1)

- **Target:** repository working tree @ `8bb5857` (paths below are repository-relative) (pre-rewrite ref; history since scrubbed — see below)
- **Profile:** quick (one hunter wave + one coverage-critic pass + independent verification of every candidate)
- **Method:** source-first; no OS sandbox on the audit host, so dynamic checks are marked `needs_validation`. Compensating control: the extension was manually QA'd 12/12 on Chromium and smoke-tested on Firefox 128+ (see MANUAL-TEST.md), and the store audit pipeline scored the manifest (passed, 14/100, overprivilege 0).
- **Coverage ledger:** 6/6 units valid (`coverage-ledger.json`); `findings.json` validated against report-schema.json.
- **Delegation:** hunter-1 (wave 1), critic-1 (coverage critic + independent verification of all 6 candidates). No prior runs existed.

## Findings summary

| ID | Fingerprint | Severity | Status | Fix |
|---|---|---|---|---|
| C-01 | `crop-rect-nan-bypass:min-size-guard:src/crop.ts:27-39` | informational | confirmed, fixed | finite-geometry guard in `computeCropRect` |
| C-02 | `overlay-static-host-id:presence-fingerprinting:src/overlay.ts:5-14` | low | confirmed, fixed (residual accepted) | random id suffix + stopPropagation; presence detection documented |
| C-03 | `overlay-page-removal:stale-esc-interceptor:src/overlay.ts:63-75` | low | confirmed, fixed | `isConnected` liveness check deregisters stale listeners |
| C-04 | `release-assets-no-sha-pins:dist-untracked:.ngit/release.yaml:23-32` | medium | confirmed, fixed (process) | `scripts/verify-release-assets.mjs` publish preflight |
| C-05 | `no-background-message-layer-tests:src/background.ts` | low | confirmed, fixed | exported `createMessageHandler` + 3 message-layer tests |
| C-06 | `manual-test-owner-device-details:MANUAL-TEST.md:26-28` | low | confirmed, fixed (privacy) | device/QA specifics genericized |

**No critical or high findings. No telemetry, no network code, no secrets, no remote code.**

## Positive controls verified

- `externally_connectable` absent in both manifests — web pages and other extensions cannot message this extension's `onMessage`.
- Exactly three permissions (`activeTab`, `scripting`, `downloads`); zero host permissions; no `web_accessible_resources`; MV3 default CSP; no remote code, no eval, no innerHTML.
- Captures live in memory only; single-use handoff wipes the pending bitmap on read; `--no-storage` by design (no storage permission).
- Filename pattern `fireshot_YYYY-MM-DD_HH-MM-SS.png` cannot traverse; downloads use `blob:` URLs revoked after 5 s.
- Deterministic pack verified 3× byte-identical; zero runtime dependencies (dev deps only); `package-lock.json` reviewed (esbuild/typescript/vitest/@types + platform packages).
- Store pipeline: signed catalog pins Blossom content hashes; audit scored 14/100 (medium band), overprivilege 0, no findings.

## Privacy scrub (pre-publication)

- `docs/pack-sha256-v0.1.0.txt` contained absolute local machine paths → scrubbed from all history.
- `gemini-svg*.svg` strays (icon-candidate duplicates) removed from history; copies kept out of repo.
- `docs/e5-senior-dev-handover.md` (internal review correspondence with private-infra naming) removed from history; archived to the private drops/notes area.
- MANUAL-TEST.md device details genericized (C-06).
- History rewritten with `git filter-branch`, reflogs expired, `gc --prune=now --aggressive`; post-GC grep across all reachable blobs: **clean**. Gitea force-pushed to the rewritten history before any public push.

## Needs validation (platform assumptions)

1. Chromium/Firefox route same-extension `runtime.sendMessage` to `onMessage` and cross-origin messages exclusively to `onMessageExternal` — source-verified by manifest absence of `externally_connectable`; dynamic confirmation pending (harmless either way: both manifests declare no external messaging surface).
2. Absence of `web_accessible_resources` blocks page navigation/iframe access to `result.html`/`popup.html` — source-verified; runtime confirmation pending.
3. MV3 default CSP (`script-src 'self'`) applies to both browsers — source-verified by absence of a `content_security_policy` override; runtime confirmation pending.

These assumptions, if falsified, would not by themselves create a finding: there is no message handler that trusts page-origin input and no remote code path.

## Conclusion

APPROVED for public publication. The audit found one process-level medium (release-asset binding, now enforced by a publish preflight), four low/informational code items (all fixed), and one low privacy item (scrubbed before publication). Run artifacts: `findings.json`, `coverage-ledger.json`, `agents/hunter-1/scratch/candidates.json`, `agents/critic-1/scratch/verdict.json` (this directory, private).
