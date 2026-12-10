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

Enforcement pattern (fail-closed) used at every guarded site (final correction round, rev. 2):

```js
var _frzGn = window.BB_ENGINE_OVERHAUL_FREEZE;
if (!((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})())) {
  if (_frzGn && _frzGn.blocked) _frzGn.blocked("SYS", "action");
  /* blocked behaviour: no serving write; research retention where applicable */
} else {
  /* original write, byte-for-byte unchanged */
}
```

The trust anchor is the gate object itself, not any free-standing global helper. `allowsMutation` is a method OF the frozen OF-1 gate object (installed together with the gate under one verified non-writable/non-configurable descriptor). A guard authorises a write only when ALL of the following hold: the gate is present with the OF-1 brand and an `allowsMutation` function; `window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR` is absent; the gate's own property descriptor is still `value === gate, writable:false, configurable:false`; and `gate.allowsMutation() === true`. The gate method itself re-checks its closure `installOk` flag and the descriptor, and returns `isActive() === false`. The standalone global `window.__bbOverhaulFreezeAllowsMutation` (=== the gate's own `allowsMutation` function) is still published for diagnostics, but it is NOT the authorisation path: a pre-existing non-configurable helper — permissive, malformed or otherwise — fails helper publication, which sets `installOk = false`, records the installation error and blocks every mutation. A pre-existing configurable helper is simply replaced by the legitimate publication. A missing, malformed, replaced, mismatched or unverifiable helper state therefore BLOCKS. The same single rule is applied at all 25 guard sites (`_frzG` … `_frzG25`) plus the GOD ledger promotion-truth fix, and `__bbOverhaulStatus().installVerified` uses the same validation (gate + descriptor + sentinel + helper identity), so it can no longer report success after helper-publication failure (§16).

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
| `node harness_snippets.js` | 14/14 — each of 7 freshly re-extracted guard regions proven load-bearing twice: frozen → no serving write + research retained; simulated unfreeze (a legitimate-shape verified immutable gate with `isActive:()=>false` and `allowsMutation:()=>true`) → original write happens |
| `node harness_integration.js` | 14 ok incl. in-app `__bbRunOverhaulFreezeSelfTest` (now 18 checks) passing, `servingSnapshotEqual === true`, export schema/checksums/redaction/round-trip/no-mutation, `__bbOverhaulStatus` correct |
| `node harness_correction.js` | 41/41 — `complete === false` with reason; vault phase `NOT_VERIFIED`; archives phase `NOT_RUN_IN_THIS_EXPORT`; storeInventory populated with vault `NOT_VERIFIED`; `ok:false` + `runtimeStateIssues` when runtime capture throws; fake-IndexedDB inventory reports `PRESENT_INDEXEDDB` counts; IndexedDB-only stores now correctly report `PRESENT_INDEXEDDB` (not `PRESENT_LOCALSTORAGE`) and LocalStorage presence takes precedence only when the key exists; `BB_OMEGA_STATE_V1` and `BB_OMEGA_DB_V1.kv` reported as independent entries; download results carry `downloadTriggered:true, downloadVerified:false` with a verify note; archive collect returns records/keys/counts, content-deterministic checksum (two collects identical), `COMPLETE` status, source stores byte-unchanged; absent store → `ABSENT_FROM_INDEXEDDB`, archive `ok:false`/`FAILED`, never silent; `databases()` unavailable → `NOT_VERIFIED`; manifest lists 6 files, checksums for complete archives, `complete:false`; self-test report attached to export; counter notes present; BBAL/OMEGA serving state byte-identical; LocalStorage unchanged |
| `node harness_helper.js` | 61/61 — helper-collision and trust-validation regression (§16): normal legit install (helper === gate method, installVerified true, frozen blocks); pre-existing NON-CONFIGURABLE helper returning true (fake kept but not trusted, sentinel set, installVerified false, blocked, research kept, serving/other-state equal); pre-existing CONFIGURABLE helper returning true (legitimately replaced, installVerified true, frozen still blocks); malformed helper (42); helper publication failure via throwing defineProperty; helper silently missing (skipped defineProperty); gate installation failure; **pre-existing permissive fake gate + fake helper, both non-configurable (mandatory case — neither trusted, sentinel, blocked)**; cross-system sweep (BBAL threshold + projection blocked, research retained, no ledger writes, OMEGA/config/calibration fingerprint equal, installVerified true) |
| `git diff -U0 index.html` hunk audit | final correction round: 40 hunks, all within the gate block (~1450–1530), the 25 guard-site condition lines, the storage-inventory block, the download functions and the panel/status code in the final export block; zero calculation-code hunks. Helper-collision round (§16): 30 hunks — gate object (1), the 25 guard condition lines, 2 storage-inventory note lines, `installVerified` (1) — zero calculation-code hunks |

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

## 16. Final director correction — helper collision and trust validation

Base commit `10814ed2cdf67a37bca9a2f9cdcb743c04808c5b`. The previous correction protected against a pre-existing fake `BB_ENGINE_OVERHAUL_FREEZE` gate but not against a pre-existing non-configurable `__bbOverhaulFreezeAllowsMutation` helper: the legitimate installer detected the collision (`installOk = false`, error recorded), yet every guard still trusted "any function at the helper name", so a stale permissive helper returning `true` could authorise writes, and `installVerified` could report `true` because it only checked the helper's type and the gate's brand.

### 16.1 Correction

1. `allowsMutation` is now a method OF the frozen OF-1 gate object itself (added to the frozen literal at `index.html:1483`). The gate object is installed under one verified non-writable/non-configurable descriptor, so the helper identity can no longer be separated from the gate identity.
2. All 25 guard sites were rewritten to one identical trusted rule (§1): gate present with OF-1 brand AND `allowsMutation` function AND no installation-error sentinel AND descriptor re-verified (`value === gate`, `writable:false`, `configurable:false`) AND `gate.allowsMutation() === true`. Anything else BLOCKS.
3. Helper publication semantics are unchanged and still fail-closed: the standalone global is published (as the gate's own function object) only after successful gate installation and only through a verified immutable descriptor; a publication failure flips `installOk = false`, records `window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR = "freeze helper publication failed"` and blocks every mutation. A pre-existing configurable helper is replaced; a pre-existing non-configurable helper cannot be trusted and cannot authorise.
4. `__bbOverhaulStatus().installVerified` now validates the full installation state (gate brand + `allowsMutation` + sentinel absent + descriptor + helper identity `window.__bbOverhaulFreezeAllowsMutation === gate.allowsMutation`). It reports `false` whenever the legitimate installation is not fully verified and `true` only after successful installation.
5. Storage-inventory note fix: `BB_OMEGA_STATE_V1` with status `NOT_VERIFIED` now reports "value presence could not be verified in this browser" instead of "no value stored in this browser" (`index.html:110058`). The same false-absence wording was corrected for the enumerated configuration/calibration LocalStorage keys (`index.html:110088`), which share the identical `NOT_VERIFIED` path. No inventory status values, data or store contents were changed.

### 16.2 Regression results (helper collision)

`node harness_helper.js` — 61/61 (listed in §11). Highlights:

- Normal legit install: helper === gate method, `installVerified === true`, frozen mutations blocked, research retained.
- Pre-existing non-configurable permissive helper: fake still present and returns `true`, but is NOT trusted; sentinel `freeze helper publication failed`; `installVerified === false`; `gate.allowsMutation() === false`; BBAL threshold mutation blocked; research override retained; serving snapshot identical; OMEGA/config/calibration fingerprint identical.
- Pre-existing configurable permissive helper: legitimately replaced by the gate's own function; `installVerified === true`; frozen mutation still blocked.
- Malformed helper (non-function, non-configurable): sentinel; `installVerified === false`; blocked.
- Helper publication failure via throwing `defineProperty`, and helper silently missing via a skipped `defineProperty`: gate installed, sentinel, `installVerified === false`, blocked.
- Gate installation failure: no gate, no helper, sentinel, blocked.
- Pre-existing permissive fake gate + fake helper (both non-configurable, mandatory case): neither trusted, sentinel set, mutation blocked, research retained, serving state identical.
- Cross-system sweep: BBAL threshold promotion and BBAL projection-correction apply both blocked with research retention and empty change ledgers; OMEGA/configuration/calibration fingerprint byte-identical before/after; `installVerified === true` only in the normal case.

Full suite after the correction (fresh re-extraction of all blocks and all 7 guard snippets from the current `index.html` — the stale-snippet problem the director identified is fixed; `snip_*.js` regions were re-cut by anchor from the current source): 192 checks, 0 failures (GATE-VM 32, HELPER-COLLISION-VM 61, OTHERS-VM 19, BBAL-VM 5, OMEGA-VM 6, SNIPPET-VM 14, INTEGRATION-VM 14, CORRECTION-VM 41). 41/41 script blocks parse clean. `git diff --check` clean.

### 16.3 Scope audit and limitations

- The diff touches only the gate object (1 line), the 25 guard condition lines, the 2 inventory note lines and `installVerified` (1 line). Zero prediction-calculation, model-value, market, settlement, venue or historical-record changes.
- The SNIPPET-VM unfreeze simulation was updated to install a legitimate-shape unfrozen gate (verified immutable descriptor + brand + `allowsMutation`), because the new trusted rule correctly refuses the old simulation's freely-spoofable fake gate. This proves guards are still conditional and no write behaviour was silently removed.
- Unchanged limitations: old open tabs run pre-freeze code until refreshed; R2/Worker vault contents remain NOT VERIFIED; owner-side fresh exports and archive downloads from this corrected build are still required before Step 2 final approval.

### 16.4 Single-file bundle download (owner-side Safari workaround)

Owner-side testing found that iOS Safari silently drops most of the 7 programmatic anchor-click downloads triggered by "Download archives" (only some files are saved). The download logic itself is correct \u2014 this is Safari's multi-download blocking. A new additive download path was added:

- `window.__bbOverhaulDownloadBundle` + a new **"Download all (1 file)"** panel button. One tap collects the state export, all 6 durable archives and a manifest into ONE file: `basketball-pre-overhaul-bundle-<timestamp>.json` (`schemaVersion: "bb-pre-overhaul-bundle-v1"`), plus a deterministic bundle checksum over the state-export status, ordered archive IDs and their embedded per-archive checksums.
- The existing "Export state" and "Download archives" buttons are unchanged and still produce the separate files the director's archive requirements specify; the bundle is additive and downloads one file per tap, which Safari reliably saves.
- Semantics preserved: `downloadVerified: false` until the owner confirms the file exists; `complete` mirrors the state export (`false` while the R2/Worker vault remains NOT VERIFIED); per-archive statuses/checksums are embedded and cross-checked against the embedded manifest; the bundle reports `ok:false` with the error if any archive collection fails.
- Source data is read-only: the bundle harness proves the fake IndexedDB and LocalStorage snapshots are byte-identical after collection.

New regression harness `harness_bundle.js`: 16/16 \u2014 schema, all 6 archive IDs present and `COMPLETE` with checksums matching the embedded manifest, state export embedded, bundle checksum present and deterministic across two collects, `complete:false` with the vault reason, download flagged `downloadVerified:false`, no source-store mutation, JSON round-trip valid, and `ok:false` when an archive collection throws. Full suite after this addition: **208 checks, 0 failures** (GATE 32, HELPER 61, BUNDLE 16, OTHERS 19, BBAL 5, OMEGA 6, SNIPPETS 14, INTEGRATION 14, CORRECTION 41). Diff audit: 3 hunks, all within the final export/panel script block; zero calculation-code changes.

Owner instruction: after refreshing the app, tap **"Download all (1 file)"** once \u2014 that single file contains everything the director needs (state export + 6 archives + manifest), and its embedded manifest checksums can be verified independently if the separate files are ever re-exported.

### 16.5 One-button-per-archive download (owner request)

The freeze panel was reorganised so every artifact downloads with a single tap (one programmatic download per tap, which Safari reliably saves):

- Row 1: **Export state**, **Run freeze self-test** (unchanged behaviour).
- Row 2 (new): six per-archive buttons \u2014 `1 \u00b7 Durable LS`, `2 \u00b7 Ledger`, `3 \u00b7 BBAL batches`, `4 \u00b7 OMEGA`, `5 \u00b7 Autoparlay`, `6 \u00b7 Tracker` \u2014 each calling the existing `__bbOverhaulDownloadArchive(id)` (collect + one download), plus a **Manifest** button backed by the new `__bbOverhaulDownloadManifest()` (collects all six archives, builds the manifest with content-deterministic per-archive checksums, downloads only the manifest).
- Row 3: **Download all (1 file)** (bundle, \u00a716.4) and **Download archives (7 files)** (original batch path) remain available.

Archive checksums are content-deterministic, so the manifest's checksums match individually downloaded archive files even though each download carries its own timestamp. Panel wiring, download semantics (`downloadTriggered` vs `downloadVerified:false` until the owner confirms the file exists) and the vault NOT-VERIFIED note are unchanged.

Regression coverage extended in `harness_bundle.js` (+15 checks): the manifest function returns `ok:true` with 6 files whose checksums match the bundle's embedded archive checksums, is flagged `downloadTriggered/downloadVerified:false`; each of the six per-archive downloads returns `ok/collectionOk/downloadTriggered/downloadVerified:false` with the correct `bb-pre-overhaul-archive-<id>-` filename. Full suite: **223 checks, 0 failures**. Diff audit: all hunks within the final export/panel script block; zero calculation-code changes.
