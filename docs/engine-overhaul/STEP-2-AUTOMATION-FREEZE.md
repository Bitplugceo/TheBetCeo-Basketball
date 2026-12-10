# STEP 2 — AUTOMATIC LEARNING FREEZE AND PRE-OVERHAUL STATE EXPORT

Status: IMPLEMENTED (owner-side export PENDING) · Freeze version `OF-1` · Committed on `main`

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
- Published via `Object.defineProperty` with `writable:false, configurable:false`: assignment, deletion and re-freeze are refused at runtime (proven by GATE-VM and the in-app self-test).
- API: `isActive()`, `blocked(system, action)` (200-entry ring buffer + `console.warn("[OVERHAUL FREEZE] blocked ...")`), `recentBlocked()`, `version`, `initAt`.
- Not overridable by LocalStorage, query string, stale browser config, boot sequences, or any UI control. There is no unfreeze button. Release requires a reviewed source change flipping `ENABLED` in `index.html:1453`.

Enforcement pattern (fail-closed) used at every guarded site:

```js
var _frzGn = window.BB_ENGINE_OVERHAUL_FREEZE;
if (!_frzGn || !_frzGn.isActive || _frzGn.isActive()) {
  if (_frzGn && _frzGn.blocked) _frzGn.blocked("SYS", "action");
  /* blocked behaviour: no serving write; research retention where applicable */
} else {
  /* original write, byte-for-byte unchanged */
}
```

A missing or defective gate therefore BLOCKS, never permits. 25 guard sites (`_frzG` … `_frzG25`) plus the GOD ledger promotion-truth fix.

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

## 8. State export feature (block 41, `index.html:109590–109977`)

- `window.__bbOverhaulCollectStateExport()` (109640): async, requires the gate active (refuses otherwise). Enumerates all LocalStorage keys matching `/^(BB_|bb_)/` excluding `/TOKEN|SECRET|COOKIE|PASSWORD|PASS_|APIKEY|API_KEY/i`. Per store: `{key, ok, bytes, count, value, checksum:{algo:"sha256"|"djb2-32", hex}}`. Runtime clones of `window.__bbALState`/`g_bbAL`, `bbOmega.state()`, `bbGODGetState()`. Freeze info + `recentBlocked()`. `missingOrFailed` and `runtimeStateIssues` arrays. No network. Source stores never mutated.
- `window.__bbOverhaulDownloadStateExport()` (109736): downloads `basketball-pre-overhaul-state-<timestamp>.json`.
- `window.__bbOverhaulStatus()` (109768): freeze version/enabled/initAt/gateFrozen/blockedAttemptsCount/recentBlocked/bbalMode/omegaLevel/exportFn.
- Schema: `SCHEMA_VERSION = "bb-pre-overhaul-state-v1"` (109593), generation timestamp, per-store record counts, integrity checksums, explicit missing-store reporting, secret redaction (proven: seeded `BB_FAKE_API_KEY` excluded).
- UI: fixed bottom-left panel (`renderPanel`, 109945) with `OVERHAUL FREEZE ACTIVE` badge, blocked-attempt count, and "Export state" / "Run freeze self-test" buttons.
- Scope note: this captures the complete LocalStorage learned-state surface plus runtime learner state. IndexedDB-backed archives (BBAL batches, OMEGA facts) are reported via counts/status where readable; full IndexedDB dumps remain available through the existing `bbDurable.backupNow` / `bbALExport` mechanisms and are listed in `runtimeStateIssues` if unreadable.

## 9. Exported stores and counts

Verified in the sandbox INTEGRATION-VM (5 seeded stores; real browsers will contain dozens):

| Store class | Included |
|---|---|
| Config/champion: `BB_LOCKED_CONFIG_V1`, `BB_LOCK_SHORTLIST_V1`, `BB_LEARNED_CONSTANTS`, `BB_VERIFIED_TUNINGS*`, tunables | Yes (key-pattern enumeration) |
| Calibration: `BB_MARKET_ECE`, `BB_MARKET_CALIB_BINS`, `BB_PLATT_CALIB`, `BB_CALIBRATION_METRICS*`, `BB_CONFIDENCE_MODEL_*` | Yes |
| BBAL: full `g_bbAL` runtime clone (models, multipliers, changes, canaries, researchOverrides) | Yes |
| OMEGA: full `S` state via `bbOmega.state()`; GOD via `bbGODGetState()` | Yes |
| Historical inventories (`BB_TEAM_RESULTS_V1`, `BB_QX_STORE_V1`, snapshots) | Yes (counts/bytes; values included for LocalStorage stores) |
| IndexedDB bulk records | Via counts/status only (see §8 scope note) |

## 10. Unavailable runtime data and export limitations

- The sandbox contains no real owner data; all counts/checksums above are from seeded test stores.
- IndexedDB contents are summarised, not fully dumped, by the new export (use `bbDurable.backupNow`/`bbALExport` for full archives).
- Owner-side export not yet performed (see §13).

## 11. Test commands and results

Harnesses live in `/tmp/bbstep2/` (Node `vm` sandbox with stubbed `window`/`document`/`localStorage`); they are NOT committed.

| Command | Result |
|---|---|
| `node --check blocks/allNN.js` (41 extracted script blocks) | 41/41 parse clean |
| `node harness_gate.js` | 9/9 (present, active, frozen, OF-1, assignment/delete refused, still active after tamper, blocked-log) |
| `node harness_others.js` | 19/19 (all config/tuner/calibration blockers; read paths work; blocked systems logged: CONFIG-LOCK, TUNER, CALIBRATION) |
| `node harness_bbal.js` | PASS (train/canary/schedule/margin-lab triggers leave BBAL serving JSON identical; setMode→OFF blocked; research/notice recorded) |
| `node harness_omega.js` | PASS (setLevel(3) idempotent passes, setLevel(1) blocked; tick/run/calibrate/refit/recoverHistory leave OMEGA serving identical; GOD cannot re-assert BBAL mode; GOD scoped thresholds unchanged) |
| `node harness_snippets.js` | 14/14 — each of 7 extracted guard regions proven load-bearing twice: frozen → no serving write + research retained; simulated unfreeze (`{isActive:()=>false}`) → original write happens |
| `node harness_integration.js` | 14 ok incl. in-app `__bbRunOverhaulFreezeSelfTest` 17/17, `servingSnapshotEqual === true`, export schema/checksums/redaction/round-trip/no-mutation, `__bbOverhaulStatus` correct |
| `git diff -U0 index.html` hunk audit | 47 hunks, all within §5-listed regions; zero calculation-code hunks |

Not run: live-browser prediction run (no browser in sandbox); `cloudbet-test.yml` cannot be triggered from the sandbox.

## 12. Prediction parity evidence

1. Diff-scope audit: no hunk touches prediction-calculation code (§5).
2. Serving-config snapshot equality across all triggered mutation paths (§5, §11).
3. SNIPPET-VM proves guards are conditional: simulating an unfrozen gate restores the original write, so no behaviour was silently removed.
4. Residual limitation: no golden-fixture browser parity run (sandbox limitation, stated honestly).

## 13. Owner-side actions required

1. Wait for GitHub Pages to publish the new `main`.
2. Reload the basketball app (hard refresh or reopen the tab) — an already-open old tab is not frozen.
3. Confirm the `OVERHAUL FREEZE ACTIVE` badge (bottom-left panel) and `window.__bbOverhaulStatus()`.
4. Click "Export state" in the panel (or run `__bbOverhaulDownloadStateExport()` in the console).
5. Download and preserve `basketball-pre-overhaul-state-<timestamp>.json`.
6. Verify the export reports no critical failed stores (`missingOrFailed` empty) and `runtimeStateIssues` is understood.
7. Provide the artifact to the project director.

## 14. Known limitations

- Old open tabs run pre-freeze code until refreshed (§7).
- Blocked BBAL threshold path leaves `g_bbAL.lastNotice` at its normal completion text; the research override + `[OVERHAUL FREEZE]` console warning carry the real record.
- `applyConfidenceModelProposalFromUI` alert shows the freeze reason.
- `BB_VERIFIED_TUNINGS_TEST` silo key used by the self-test is harmless (its write is blocked anyway).
- BBAL full `bbALTrainAll` PROVEN-path freeze is proven by the snippet harness, not by reaching a live PROVEN fit in vm (requires identity-verified batch data).
- No end-to-end browser parity run (§12).

## 15. Step 3 dependencies

- Director approval of Step 2, plus the completed owner-side export artifact (§13) as the reference snapshot of the learned state.
- The freeze must remain `ENABLED = true` through subsequent steps unless the director explicitly approves a release change.
- No Step 3 work (last-20 backfill, prediction redesign, league/venue changes) has been started; all remain out of scope.
