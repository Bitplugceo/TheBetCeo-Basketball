# STEP 2 — AUTOMATIC LEARNING FREEZE AND PRE-OVERHAUL STATE EXPORT

Status: IMPLEMENTED + DIRECTOR CORRECTION ROUND APPLIED (owner-side durable archive download PENDING) · Freeze version `OF-1` · Committed on `main`

Correction round summary (director review of commit `7303c12`):

1. Freeze-gate installation hardened — the ordinary `window.BB_ENGINE_OVERHAUL_FREEZE = gate` assignment fallback was REMOVED. The gate is published only through a successfully verified non-writable, non-configurable property descriptor; on installation or verification failure nothing replaceable is published and the failure is recorded non-writably at `window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR` (plus `console.error`). Guards already treat a missing/malformed gate as frozen; proven by a deterministic defineProperty-failure test.
2. Export completion semantics corrected — top-level `ok` now requires BOTH LocalStorage collection and runtime state collection to succeed; a new top-level `complete` flag is `false` unless durable archives AND R2/Worker vault verification succeeded (in practice always `false` with an explicit `completeReason`). A successful LocalStorage read is no longer describable as a complete durable-data backup.
3. Expected-store inventory added — `storeInventory` reports a real status per required store (`PRESENT_LOCALSTORAGE` / `PRESENT_INDEXEDDB` / `PRESENT_RUNTIME_ONLY` / `ABSENT_FROM_LOCALSTORAGE` / `ABSENT_FROM_INDEXEDDB` / `UNREADABLE` / `NOT_VERIFIED` / `NOT_APPLICABLE`), sourced from actual code inspection, not assumed key names.
4. Durable archive exports added — dedicated read-only IndexedDB archive downloads with per-archive schema version, timestamps, database/object-store identity, total/exported record counts, record keys, content-deterministic checksums, status and skipped/failed lists, plus a manifest.
5. Self-test result is now attached to subsequent exports (`freezeSelfTest`).

Final director correction round (applied on top of the above):

6. Fail-closed gate VALIDATION — all 25 mutation guards no longer decide from `isActive()` alone. A single verified helper, `window.__bbOverhaulFreezeAllowsMutation` (published only through a verified non-writable, non-configurable descriptor alongside the gate), returns true ONLY when the legitimate immutable OF-1 gate is verified-installed AND `isActive() === false`. Guards block when the helper is missing, malformed, or returns false — so an already-existing permissive fake gate (`isActive: () => false`) that blocks legitimate installation cannot unfreeze anything. Failure or uncertainty means BLOCK.
7. Storage-inventory status corrected — `BB_TEAM_RESULTS_V1` / `BB_QX_STORE_V1` / `BB_CROSSCHECK_V1` now report `PRESENT_INDEXEDDB` when the value exists only in IndexedDB (previously mislabeled `PRESENT_LOCALSTORAGE`); LocalStorage precedence applies only when the key actually exists in LocalStorage. The composite `BB_OMEGA_STATE_V1 + BB_OMEGA_DB_V1.kv` entry is split into two independent entries (`BB_OMEGA_STATE_V1`, `BB_OMEGA_DB_V1.kv`).
8. Download messaging corrected — archive/state download results and panel text now distinguish "collection succeeded", "download triggered", and "owner verified the file exists" (`downloadTriggered: true, downloadVerified: false` + explicit verify note); a programmatic anchor click is never reported as a saved file.
9. Regression tests for all required failure cases added (GATE-VM 32 checks; the mandatory pre-existing non-configurable fake-gate case included).

Baseline references:

- Repository: `Bitplugceo/TheBetCeo-Basketball`, branch `main`.
- Pre-change SHA: `6039729d96d8542ba6f6ef9d9be3a8ada0494570` (approved Step 1 correction commit).
- Original pre-overhaul baseline: `718b48803cc10c4a0a4caf59a9996b71abe9e61b`, preserved by tag `pre-engine-overhaul-step-1-20261210T083932Z` (untouched).
- Step 1 report: `docs/engine-overhaul/STEP-1-BASELINE.md` (unchanged, including `AUTO_PROMOTION_FREEZE_BLOCKED`, which this step resolves).

Line numbers below are verified against the post-change working tree (`index.html`, 109,979 lines). A `git diff -U0` hunk audit maps every changed region to the inventories in this document; no hunk touches prediction-calculation code.

## 1. Freeze implementation

One source-controlled gate, defined in `<head>` at `index.html:1450–1495` (script block inserted between the head link tags and the early-debug block, before all app logic, BBAL/OMEGA boot included):

- `window.BB_ENGINE_OVERHAUL_FREEZE` — an IIFE-created frozen object, `__brand: "OVERHAUL-FREEZE-GATE"`.
- `ENABLED = true` (closure-private; default frozen). Version `"OF-1"`. `initAt` ISO timestamp.
- Published ONLY via `Object.defineProperty` with `writable:false, configurable:false`, followed by descriptor verification (`value === gate`, `writable === false`, `configurable === false`). There is NO ordinary assignment fallback: if installation or verification fails, nothing replaceable is published; the failure is recorded non-writably at `window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR` and via `console.error`, and every guard treats the absent gate as frozen. Assignment, deletion and re-freeze are refused at runtime (proven by GATE-VM and the in-app self-test).
- API: `isActive()`, `blocked(system, action)` (200-entry ring buffer + `console.warn("[OVERHAUL FREEZE] blocked ...")`), `recentBlocked()`, `version`, `initAt`.
- Not overridable by LocalStorage, query string, stale browser config, boot sequences, or any UI control. There is no unfreeze button. Release requires a reviewed source change flipping `ENABLED` in `index.html:1453`.

Enforcement pattern (fail-closed) used at every guarded site (final correction round):

```js
var _frzGn = window.BB_ENGINE_OVERHAUL_FREEZE;
if (!(typeof window.__bbOverhaulFreezeAllowsMutation === "function" && window.__bbOverhaulFreezeAllowsMutation())) {
  if (_frzGn && _frzGn.blocked) _frzGn.blocked("SYS", "action");
  /* blocked behaviour: no serving write; research retention where applicable */
} else {
  /* original write, byte-for-byte unchanged */
}
```

`window.__bbOverhaulFreezeAllowsMutation` is published (via a verified non-writable/non-configurable descriptor) ONLY when the legitimate gate installed successfully; at every call it re-validates that the global gate is still the verified immutable OF-1 object (descriptor value/writable/configurable re-checked) and returns `isActive() === false`. A missing helper, a malformed gate, a pre-existing permissive fake (`isActive: () => false`) that defeated installation, or any uncertainty therefore BLOCKS. The same single rule is applied at all 25 guard sites (`_frzG` … `_frzG25`) plus the GOD ledger promotion-truth fix.

Inference vs learning: only state-writing points are gated. Every read path (`getLockedParam`, `getTunableParam`, BBAL serving wrappers, OMEGA `S` reads, calibration reads) is untouched.

## 2. BBAL mutation-path inventory (block 27)

| Path | Guard line | Behaviour while frozen |
|---|---|---|
| `bbALTrainAll` PROVEN projection-model apply | 94795 | Model NOT written to serving; retained as `g_bbAL.researchOverrides[mk] = {at, version, globalBias, n}` (94800). Unfrozen path unchanged. |
| Threshold auto-apply after training | 94853 | Candidate multiplier retained as `researchOverrides["threshold:"+bucket]` (94858); apply branch runs only when unfrozen. |
| `bbALCheckCanaries` auto-rollback | 94965 | `canary.recommendation = {type:"ROLLBACK_RECOMMENDED", ...}` + `researchOverrides["rollback:"+bucket]` (94978); canary stays WATCHING; no serving change. |
| `bbALMarginForwardRollback` forward rollback | 94527 | Frozen → `rule.forwardRecommendation` recorded, rule stays active; no rollback write. |
| `bbALRunMarginGateLab` cached-lab rollback call | 94576 | Rollback call suppressed while frozen. |
| `bbALRunMarginGateLab` live promotion | 94620 | `activeRules` pinned to `prior.activeRules \|\| {}` when frozen; lab result still computed. |
| `bbALRunMarginGateLab` lab-record write | 94646/94650 | `g_bbAL.marginGateLab` written with the pinned `activeRules` and a matching note. |
| `bbALSetMode` | 96261 | Actual mode changes return `false` + `g_bbAL.lastNotice`; idempotent same-mode calls return `true` (preserves boot re-assert). |
| Boot / recurring `state.mode = "GUARD"` direct fallback | 103459 (OMEGA block) | Gated — no direct BBAL state write while frozen. |

Additions: `researchOverrides: {}` in the `g_bbAL` initializer (89282); read-only handle `window.__bbALState = g_bbAL` (89313) for export/status.

Preserved inference: existing `g_bbAL.models`, `g_bbAL.thresholdMultipliers`, active mode and serving corrections are never modified or reset; all read wrappers untouched.

## 3. OMEGA mutation-path inventory (block 28)

| Path | Guard line | Behaviour while frozen |
|---|---|---|
| Core settings promotion loop (PROVEN candidates) | 100019 | `blocked("OMEGA","core settings promotion for "+key)` + `continue`; results retained in `S.core.last`; no `S.core` write. |
| `coreCanary` auto-rollback | 100092 | Frozen → rollback recommendation logged, applied value kept, canary kept, `save()` only; unfrozen → original rollback + `S.core.canary = null`. |
| Calibration refit after settlement | 101090 | `S.calibFit = refitCalibration(...)` suppressed; existing live calibration preserved. `S.calib` measurement (observational) still updates. |
| `setLevel` | 102265 | Actual level changes blocked (returns without change); idempotent same-level calls pass (preserves fresh-install boot `setLevel(3)`). |
| GOD `runCycle` BBAL mode re-assert | 103128 | `bbALSetMode("GUARD")` / direct `state.mode` fallback gated; idempotent when already GUARD. |
| OMEGA boot re-assert | 103450 | Same treatment as above. |

Preserved inference: existing core weights, blend settings, `S.calibFit`, scoped multipliers and level are read exactly as before; nothing is reset to defaults. Retained level: whatever is currently effective (no forced change; boot `setLevel(3)` still passes for fresh installs because it is idempotent).

Data collection preserved: `tick`, `save()`, historical fact storage, `S.calib` measurement, canary evaluation (WATCHING + recommendations), recovery and read-only `bbOmega.state()` all continue.

## 4. Other learners and configuration writers

| Path | Guard line | Behaviour while frozen |
|---|---|---|
| `saveLockedConfig` | 20065 | Blocked. |
| `clearLockedConfig` | 20096 | Blocked. |
| `setTunableParam` | 20186 | Blocked (returns false-equivalent; registry read paths `getTunableParam` untouched). |
| `applyTunerProposal` (coordinate ascent) | 20583 | Returns `{ok:false, reason:"Overhaul freeze active: ..."}`. |
| `applyPhase2SimulatorProposalFromUI` (`BB_VERIFIED_TUNINGS*` silos) | 20983 | Alert + return false. |
| `applyEngineConstantProposal` | 20910 | Blocked. |
| `applyConfidenceModelProposal` (`BB_CONFIDENCE_MODEL_LIVE/COEFF/PLATT_CALIB/COEFF_N/THRESHOLDS/GRADE_WIN_RATES`) | 21148 | Returns `{ok:false}`. |
| `promoteConfigToLock` | 21513 | Same `{ok:false, reason:"Overhaul freeze active: ..."}` contract. |
| `setTunableConstant` (`BB_LEARNED_CONSTANTS`) | 21969 | Blocked. |
| `recordMarketECE` (`BB_MARKET_ECE` — inference-affecting via `applyD13EceGradeCap` ~55307) | 22679 | Blocked (store byte-equality proven in INTEGRATION-VM). |
| `recordMarketCalibrationBins` (`BB_MARKET_CALIB_BINS` — feeds probability correction ~1945) | 22704 | Blocked. |
| GOD ledger promotion path (~2539) | (not a guard; truth fix) | `entry.promoted = !!setTunableParam(...)` — the ledger can no longer claim success when the write was blocked. |
| GOD `scanAndResearch` scoped-threshold promotion | 103141 | Frozen → pushed to `S.researchProposals` (capped 100), `return`; no `S.scopedThresholdMultipliers` write. |
| GOD `processCanaries` rollback | 103059 | Frozen → `c.recommendation = {type:"ROLLBACK_RECOMMENDED", ...}`, canary stays WATCHING. |

Verified unchanged/no automatic caller on current main (rechecked): `BB_VERIFIED_TUNINGS` has no automatic writer besides the now-gated phase2 UI path; GOD proposals and coordinate-ascent remain evidence-gated; config-lock promotion had no automatic invocation. All such paths are now additionally gated at the write point.

Observational stores deliberately still running: `BB_CALIBRATION_METRICS*`, `bb_engine_accuracy_log`, `S.calib`, OMEGA/GOD ledgers, BBAL batch/settlement capture.

## 5. Preserved inference

- No prediction-calculation code changed: the 47-hunk `git diff -U0` audit shows changes only in the gate block (1450), the 25 guards, `g_bbAL` additions (89282/89313), the GOD ledger truth fix (2539), and the export block (109590).
- Serving-state snapshot equality: vm harnesses deep-JSON-snapshot `{mode, models, thresholdMultipliers, changes, canaries}` (BBAL) and `{level, core, calibFit, calib, scoped}` (OMEGA) before/after triggering every mutation path — identical in all runs; in-app self-test `servingSnapshotEqual === true`.
- Read paths proven still working in OTHERS-VM: `getLockedParam`, `getTunableParam` return stored values while writes are blocked.
- Research-retention isolation: BBAL `g_bbAL.researchOverrides`, OMEGA/GOD `S.researchProposals`, canary `recommendation` objects are never read by inference.

Limitation: parity is proven by diff-scope audit + serving-snapshot equality in Node vm harnesses. A full end-to-end browser prediction run against golden fixtures was NOT executed (no browser/DOM in sandbox). The formula itself is untouched by construction.

## 6. Capture and settlement continuity

Untouched by design and by diff-scope audit: prediction capture, NO PLAY capture, match result retrieval, settlement, historical score/quarter ingestion, data repair, prediction archive writes, learner dashboards, `bbALExport`/`bbDurable.backupNow`, and the export feature itself. OMEGA `tick`/`save()`/historical facts continue (OMEGA-VM "tick settled"). Only active-configuration writes are intercepted.

## 7. Service worker / stale runtime behaviour

`sw.js` inspected (240 lines): navigations are network-first with `cache:"reload"` (`NAV_TIMEOUT_MS = 30e3`), `CACHE_NAME = "bb-engine-v113_sw_freshnav_20261209"`. No `sw.js` change was needed: the next reload fetches fresh `index.html` from Pages.

Limitation: an already-open tab keeps running the pre-freeze JavaScript until the owner reloads it. A running old context cannot be retro-frozen. Owner action: reload the app (or close and reopen the tab) after Pages publishes, then confirm `OVERHAUL FREEZE ACTIVE`.

## 8. State export feature (block 41, final script block before `</body>`; correction round expanded it to ~109585–110530)

- `window.__bbOverhaulCollectStateExport()`: async, requires the gate active (refuses otherwise). Enumerates all LocalStorage keys matching `/^(BB_|bb_)/` excluding `/TOKEN|SECRET|COOKIE|PASSWORD|PASS_|APIKEY|API_KEY/i`. Per store: `{key, ok, bytes, count, value, checksum:{algo:"sha256"|"djb2-32", hex}}`. Runtime clones of `window.__bbALState`/`g_bbAL`, `bbOmega.state()`, `bbGODGetState()`. Freeze info + `recentBlocked()` + attached self-test report. No network. Source stores never mutated.
- Top-level semantics (correction round): `ok` is true only when LocalStorage collection AND runtime-state collection both fully succeeded; `complete` is a separate archival-completeness flag that stays `false` (with `completeReason`) until durable archive downloads are produced and the R2/Worker vault is independently verified. `phases` reports each collection stage: `localStorageCollection`, `runtimeStateCollection`, `indexedDbInventory`, `durableArchiveExport` (`NOT_RUN_IN_THIS_EXPORT` until archives are downloaded), `vaultVerification` (always `NOT_VERIFIED` from the browser).
- `storeInventory`: per required store, one of `PRESENT_LOCALSTORAGE`, `PRESENT_INDEXEDDB`, `PRESENT_RUNTIME_ONLY`, `ABSENT_FROM_LOCALSTORAGE`, `ABSENT_FROM_INDEXEDDB`, `UNREADABLE`, `NOT_VERIFIED`, `NOT_APPLICABLE`. Inventory built from actual source inspection (see §9). `indexedDbInventory` enumerates via `indexedDB.databases()` and reports per-database/per-store presence and counts; when `databases()` is unavailable every IndexedDB status is `NOT_VERIFIED`.
- `runtimeCounterNotes` documents the captured counters: `g_bbAL.batches.length` (current local in-memory rows; NOT distinct games), `lastTrainingBatchCount` (snapshot of rows when training last completed), `vault.lastVaultCount` (remote vault batch-id listing — different scope, cross-device sync pool), `lastPushAt`/`lastRestoreAt` (null = no push/restore completed this session). These counts are different scopes and are not expected to be equal; all are preserved as captured.
- `window.__bbOverhaulDownloadStateExport()`: downloads `basketball-pre-overhaul-state-<timestamp>.json` (returns `ok` and `complete` from the collected data).
- Durable archive exports (correction round, read-only; source records unchanged):
  - `__bbOverhaulCollectArchive(id)` / `__bbOverhaulDownloadArchive(id)` / `__bbOverhaulDownloadAllArchives()` over `ARCHIVE_DB_SPECS` (`index.html:~109610`): `bb-durable-ls` (BB_DURABLE_V1/ls — contains the raw BB_TEAM_RESULTS_V1 / BB_QX_STORE_V1 / BB_CROSSCHECK_V1 big strings), `bb-durable-ledger` (BB_DURABLE_V1/ledger+meta), `bbal-batches` (BB_AUTONOMOUS_LEARNER_DB_V1/batches+meta + LocalStorage fallback keys), `omega-kv` (BB_OMEGA_DB_V1/kv), `autoparlay-kv` (BB_AUTOPARLAY_DB/kv), `bbengine-trackerstore` (BBEngineData/trackerStore).
  - Each archive file: `schemaVersion "bb-pre-overhaul-archive-v1"`, generation timestamp, database and per-object-store identity, `totalCount`/`exportedCount`, records with stable keys, content-deterministic checksum (sha256, djb2-32 fallback; computed over content, excluding the timestamp), export status (`COMPLETE`/`PARTIAL`/`FAILED`), and `skippedOrFailed` list. Absent stores are reported (`ABSENT_FROM_INDEXEDDB`, archive `ok:false`), never silently omitted.
  - `__bbOverhaulDownloadAllArchives()` downloads all six files plus `basketball-pre-overhaul-archives-manifest-<stamp>.json` listing each artifact with its checksum and `complete:false` until the R2/Worker vault is independently verified.
- `window.__bbOverhaulStatus()`: freeze version/enabled/initAt/gateFrozen/blockedAttemptsCount/recentBlocked/bbalMode/omegaLevel/exportFn.
- `window.__bbRunOverhaulFreezeSelfTest()` (now 18 checks incl. export-not-complete-backup) stores its report at `window.__BB_OVERHAUL_LAST_SELF_TEST`, which is attached to subsequent exports as `freezeSelfTest`.
- Schema: `SCHEMA_VERSION = "bb-pre-overhaul-state-v1"`, generation timestamp, per-store record counts, integrity checksums, explicit missing-store reporting, secret redaction (proven: seeded `BB_FAKE_API_KEY` excluded).
- UI: fixed bottom-left panel with `OVERHAUL FREEZE ACTIVE` badge, blocked-attempt count, and "Export state" / "Download archives" / "Run freeze self-test" buttons.
- Existing mechanisms inspected (correction round): `bbDurable.backupNow` (~index.html:963) downloads `bb-full-backup-<date>.json` = `{format:"BB_FULL_BACKUP_V1", ls: collectLs(), big: {BB_TEAM_RESULTS_V1, BB_QX_STORE_V1, BB_CROSSCHECK_V1}, ledger: {batches from in-memory bbALGetState(), tunableRegistry, learner state}}` — it does NOT dump the BBAL IndexedDB `batches` store, the OMEGA `BB_OMEGA_DB_V1/kv` store, `BB_AUTOPARLAY_DB`, or `BBEngineData/trackerStore`, and its ledger rows come from memory rather than the raw store. It remains useful as a companion full-app backup; the dedicated archives above cover what it omits.

## 9. Expected-store inventory (verified from source) and export coverage

Actual storage locations discovered from source (correction round):

| Store | Actual location | State export | Dedicated archive |
|---|---|---|---|
| `BB_TEAM_RESULTS_V1` | LocalStorage + `BB_DURABLE_V1`/`ls` (BIG store) | Full value + checksum when in LocalStorage | `bb-durable-ls` (raw IDB records) |
| `BB_QX_STORE_V1` | LocalStorage + `BB_DURABLE_V1`/`ls` | Same | `bb-durable-ls` |
| `BB_CROSSCHECK_V1` | `BB_DURABLE_V1`/`ls` (BIG) | Inventory status | `bb-durable-ls` |
| `BB_DURABLE_V1` `ledger`/`meta` | IndexedDB | Inventory status | `bb-durable-ledger` |
| BBAL batches (`BB_AUTONOMOUS_LEARNER_DB_V1`, stores `batches` keyPath `id`, `meta`) + fallback LocalStorage keys | IndexedDB + LocalStorage fallback | Runtime clone + inventory | `bbal-batches` |
| OMEGA (`BB_OMEGA_STATE_V1` LocalStorage; `BB_OMEGA_DB_V1` store `kv`) | LocalStorage + IndexedDB | Full runtime clone + LS value | `omega-kv` |
| Auto-Parlay (`BB_AUTOPARLAY_DB`, store `kv`) | IndexedDB | Inventory status | `autoparlay-kv` |
| Tracker (`bb_engine_tracker_state_*` LocalStorage keys; `BBEngineData` store `trackerStore`) | LocalStorage + IndexedDB | Full LS value + inventory | `bbengine-trackerstore` |
| Config/champion + calibration stores (`BB_LOCKED_CONFIG_V1`, `BB_LOCK_SHORTLIST_V1`, `BB_LEARNED_CONSTANTS`, `BB_VERIFIED_TUNINGS*`, `BB_CONFIDENCE_MODEL_*`, `BB_PLATT_CALIB`, `BB_MARKET_ECE`, `BB_MARKET_CALIB_BINS`, `BB_CALIBRATION_METRICS*`) | LocalStorage | Full value + checksum | — (covered by state export) |
| BBAL cloud vault (Worker `/learn-sync/v1`, server-side R2/DO) | Worker/R2 | `NOT_VERIFIED` | NOT VERIFIED — server-side contents cannot be verified from the browser; a local vault count is not proof of R2 contents |

Record counts verified in sandbox harnesses use seeded stores; real-browser counts come from the owner-side run.

## 10. Unavailable runtime data and export limitations

- The sandbox contains no real owner data; all counts/checksums above are from seeded test stores.
- When `indexedDB.databases()` is unsupported/unavailable, IndexedDB presence is reported `NOT_VERIFIED`, never guessed.
- `complete` is intentionally always `false` until the vault is independently verified; archives + manifest alone still do not claim completeness.
- Owner-side export and durable archive downloads not yet performed on the corrected build (see §13).

## 11. Test commands and results

Harnesses live in `/tmp/bbstep2/` (Node `vm` sandbox with stubbed `window`/`document`/`localStorage`); they are NOT committed.

| Command | Result |
|---|---|
| `node --check blocks/allNN.js` (41 extracted script blocks) | 41/41 parse clean |
| `node harness_gate.js` | 32/32 — base 9 (present, active, frozen, OF-1, assignment/delete refused, still active after tamper, blocked-log); fail-install 5 (no global published, no writable fallback, non-writable error sentinel, missing-gate blocks); final fail-closed validation 18: normal OF-1 install (helper present, allows=false while frozen, mutations blocked, no error sentinel), defineProperty failure with no prior gate, **defineProperty failure with a pre-existing non-configurable permissive fake gate (`isActive: () => false`) — fake not trusted, sentinel set, mutations blocked, research retained**, malformed brand-spoofed gate under the gate name, gate entirely unavailable; BBAL serving snapshot identical in every case |
| `node harness_others.js` | 19/19 (all config/tuner/calibration blockers; read paths work; blocked systems logged: CONFIG-LOCK, TUNER, CALIBRATION) |
| `node harness_bbal.js` | PASS (train/canary/schedule/margin-lab triggers leave BBAL serving JSON identical; setMode→OFF blocked; research/notice recorded) |
| `node harness_omega.js` | PASS (setLevel(3) idempotent passes, setLevel(1) blocked; tick/run/calibrate/refit/recoverHistory leave OMEGA serving identical; GOD cannot re-assert BBAL mode; GOD scoped thresholds unchanged) |
| `node harness_snippets.js` | 14/14 — each of 7 extracted guard regions proven load-bearing twice: frozen → no serving write + research retained; simulated unfreeze (`{isActive:()=>false}`) → original write happens |
| `node harness_integration.js` | 14 ok incl. in-app `__bbRunOverhaulFreezeSelfTest` (now 18 checks) passing, `servingSnapshotEqual === true`, export schema/checksums/redaction/round-trip/no-mutation, `__bbOverhaulStatus` correct |
| `node harness_correction.js` | 41/41 — `complete === false` with reason; vault phase `NOT_VERIFIED`; archives phase `NOT_RUN_IN_THIS_EXPORT`; storeInventory populated with vault `NOT_VERIFIED`; `ok:false` + `runtimeStateIssues` when runtime capture throws; fake-IndexedDB inventory reports `PRESENT_INDEXEDDB` counts; IndexedDB-only stores now correctly report `PRESENT_INDEXEDDB` (not `PRESENT_LOCALSTORAGE`) and LocalStorage presence takes precedence only when the key exists; `BB_OMEGA_STATE_V1` and `BB_OMEGA_DB_V1.kv` reported as independent entries; download results carry `downloadTriggered:true, downloadVerified:false` with a verify note; archive collect returns records/keys/counts, content-deterministic checksum (two collects identical), `COMPLETE` status, source stores byte-unchanged; absent store → `ABSENT_FROM_INDEXEDDB`, archive `ok:false`/`FAILED`, never silent; `databases()` unavailable → `NOT_VERIFIED`; manifest lists 6 files, checksums for complete archives, `complete:false`; self-test report attached to export; counter notes present; BBAL/OMEGA serving state byte-identical; LocalStorage unchanged |
| `git diff -U0 index.html` hunk audit | final correction round: 40 hunks, all within the gate block (~1450–1530), the 25 guard-site condition lines, the storage-inventory block, the download functions and the panel/status code in the final export block; zero calculation-code hunks |

Not run: live-browser prediction run (no browser in sandbox); `cloudbet-test.yml` cannot be triggered from the sandbox. All export/archive/inventory tests are Node vm simulations with a fake IndexedDB — real-browser behaviour must be confirmed by the owner-side run.

## 12. Prediction parity evidence

1. Diff-scope audit: no hunk touches prediction-calculation code (§5).
2. Serving-config snapshot equality across all triggered mutation paths (§5, §11).
3. SNIPPET-VM proves guards are conditional: simulating an unfrozen gate restores the original write, so no behaviour was silently removed.
4. Residual limitation: no golden-fixture browser parity run (sandbox limitation, stated honestly).

## 13. Owner-side actions required (corrected build)

1. Wait for GitHub Pages to publish the corrected `main`.
2. Reload the basketball app (hard refresh or reopen the tab) — an already-open old tab is not frozen.
3. Confirm the `OVERHAUL FREEZE ACTIVE` badge (bottom-left panel) and `window.__bbOverhaulStatus()`.
4. Click "Run freeze self-test" — it must pass (18 checks); the result is attached to the next state export.
5. Click "Export state" — download `basketball-pre-overhaul-state-<timestamp>.json`; verify `ok:true`, `missingOrFailed` empty, `runtimeStateIssues` understood, and `completeReason` read.
6. Click "Download archives" — six `bb-pre-overhaul-archive-*.json` files plus `basketball-pre-overhaul-archives-manifest-<timestamp>.json`; verify every manifest entry and per-file checksum.
7. Optionally also run the existing "Back up now" (Learner panel) `bb-full-backup-<date>.json` as a companion whole-app backup.
8. Provide all artifacts to the project director. R2/Worker vault contents remain NOT VERIFIED unless server-side archive evidence is supplied; a local vault count is not proof of R2 contents.

Do not report the owner-side durable archive backup as complete until the actual files have been downloaded and their integrity checked.

## 14. Known limitations (correction round included)

- Old open tabs run pre-freeze code until refreshed (§7).
- Blocked BBAL threshold path leaves `g_bbAL.lastNotice` at its normal completion text; the research override + `[OVERHAUL FREEZE]` console warning carry the real record.
- `applyConfidenceModelProposalFromUI` alert shows the freeze reason.
- `BB_VERIFIED_TUNINGS_TEST` silo key used by the self-test is harmless (its write is blocked anyway).
- BBAL full `bbALTrainAll` PROVEN-path freeze is proven by the snippet harness, not by reaching a live PROVEN fit in vm (requires identity-verified batch data).
- No end-to-end browser parity run (§12).
- Owner-exported counter findings preserved as captured (2,199 local rows vs 2,185 last-training snapshot vs 2,202 vault listing are different scopes; 65 VERIFIED / 2,134 LEGACY_NO_IMMUTABLE_SNAPSHOT integrity classifications; 223 batches with both-team L10 histories; no L15/L20 arrays in batch snapshots). No count represents distinct games; no legacy snapshot was relabelled and no prediction was recomputed.
- BBAL vault push/restore timestamps null in the owner export = no completed push/restore in that session; informational, not an error.
- R2/Worker vault contents remain NOT VERIFIED; the state export and archives report `complete:false` for this reason.

## 15. Step 3 dependencies

- Director approval of Step 2, plus the completed owner-side export artifact (§13) as the reference snapshot of the learned state.
- The freeze must remain `ENABLED = true` through subsequent steps unless the director explicitly approves a release change.
- No Step 3 work (last-20 backfill, prediction redesign, league/venue changes) has been started; all remain out of scope.
