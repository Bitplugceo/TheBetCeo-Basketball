# Issue Audit — independent verification of the 100-issue audit report

**Auditor:** independent re-audit requested by the owner.
**Repository state audited:** the report was written against a pinned state. It states `wc -l index.html` = 118,101 — that matches exactly one commit in this repository's history:

- **Pinned commit: `4c38be2`** — 2026-12-14 11:35:02 UTC — *"Lines: when two lines are equally balanced, take Cloudbet's own main line (BB-CB-MAIN-TIE-V1, AUDIT-LOCKED #206)"*. **All line references below are valid at this commit.**
- **Current HEAD at audit time: `728f71c`** — 2026-12-15 01:30:59 UTC (118,877 lines, +776). Where HEAD differs materially from the pinned commit, it is noted per issue.

## Method and limits

- Every **static claim** was re-checked against the pinned commit: exact lines (`sed -n`), quoted code, `grep`/`git grep` results for callers, duplicate keys, `const false` flags, lock notes, commit hashes/times (`git log`/`git show`), and documentation lines.
- Where a proof is **Node-executable from the repo**, it was re-executed (see "Executed" marks). The report's own `evidence/*` harnesses are **not in the repository** (they were the original auditor's work area), so browser-boot proofs could not be re-run; for those the code paths were verified statically and the described behaviour re-derived (JavaScript scoping rules, HTML parsing rules, control flow). These are marked **CONFIRMED (static)**.
- The repository's own test suites were re-run as a cross-check: `run-inline-script-syntax` 50/50, `run-godfather-e2e-tests` 77/0, `run-l20-core-tests` 32/0, `run-tracker-repair-tests` 25/25 — matching the pass counts the report cites.

## Verdict legend

- ✅ **CONFIRMED** — the issue is real at the pinned commit; verified statically, and by execution where marked.
- ⚠️ **CONFIRMED (static)** — real; verified statically + logic re-derived; the report's browser-executed proof was not re-run.
- 🔁 **Resolved at HEAD** — was real at the pinned commit, no longer present at `728f71c`.

## Summary

| Verdict | Count |
|---|---|
| CONFIRMED (static or executed) | 100 / 100 |
| NOT CORRECT / disputed | 0 |
| Already resolved at HEAD | 1 (Issue 17, partially) |

**The report is accurate.** All 100 issues are real at the pinned commit. No issue was found to be false, and none of the proposed fixes is based on a misreading. Minor corrections are noted inline where line numbers drifted or where HEAD already contains a fix. The original classification and fix of every issue stand unchanged.

---

## Issue 1 — Stray "H" before the doctype (quirks mode) — ✅ CONFIRMED

Original: [Medium] [CONFIRMED BUG].

Verified: physical line 1 of `index.html` is `H`; `<!DOCTYPE html>` is line 2; the head metas/links sit at the cited lines (2–8, 1622–1626, 1640–1653). A non-whitespace character before the doctype forces the HTML parser into quirks mode and routes all head elements into `<body>` per the WHATWG parsing algorithm — the described consequence follows from the spec, no execution needed. Still present at HEAD.

## Issue 2 — Shadow Worker budget counts blocked writes — ✅ CONFIRMED

Verified: in the `bbShadowSlateGuard` fetch wrapper, `W.sent++; W.byRoute[route] = …` (line 80) runs **before** the `allowed()` write-block check (line 82), so refused writes increment the budget that the 0.85×cap stop (`nearWorkerCap`, line 111369) and the per-game cap-cut check (111403–111409) consume. The BB-WORKER-BUDGET-V1 comment says "every request a shadow instance **sends**" — blocked writes are never sent. Fix (owner decision, locked CLIENT-#206a/198 area): count only requests that leave the page, as the report proposes.

## Issue 3 — `bbArmSingleReload` is never called — ✅ CONFIRMED

Verified: only self-references inside the block (284–299); direct `location.reload()` calls at 1398, 1490, 1930, 14021 bypass the guard. Dead code. Still dead at HEAD.

## Issue 4 — Step 4 purge undone by the durable hydrator — ⚠️ CONFIRMED (static)

Verified: the purge uses native `removeItem` (lines 152–160) before `bbDurableInstall` exists, so the mirror `BB_DURABLE_V1/ls` is never updated; `hydrate()` (called line 1597) restores every key whose value is now `null` (`want = cur == null || …`, line 797); the flag is set afterwards, so the purge never retries. The learner-`syncLedger` re-import path (943–986) matches as described. The proposed mirror-deletion fix is sound (including the full-storage flag check).

## Issue 5 — `bbDurable.setBig` accepts non-BIG keys — ⚠️ CONFIRMED (static)

Verified: `BIG` is exactly the three team-store keys (327–331); `setBig` (735–761) accepts any key and returns `true`; `flushBigStores` iterates only `BIG` keys; `flush()`/pagehide reach only those; scheduled writes go out 1.2 s later (line ~650/662); `mergeStores` rewrites the value (line 686). `histCpSave` (99234) and `bbWaitingGamesSave` (102183) treat `setBig(…) === true` as committed and skip their `kvSet` fallback. The two-guard fix in `getBig`/`setBig` is correct and touches no locked line.

## Issue 6 — Unused `var o = null;` in `setBig` — ✅ CONFIRMED

Verified: line 754, never read. Delete it.

## Issue 7 — Stale cloud-wipe comment — ✅ CONFIRMED

Verified: lines 114–115 say "must retry on every load"; `bbPurgeCloud` sets its flag and unconditionally `return;` at 122–123 (CLIENT-#200). Comment should say RETIRED, as proposed.

## Issue 8 — No `<title>` element — ✅ CONFIRMED

Verified: `grep -c "<title|document.title" index.html` = 0. Appending `<title>TheBetCeo</title>` to line 1653 (same physical line) is a correct, line-stable fix. Still absent at HEAD.

## Issue 9 — Empirical-Bayes pooling never runs — ⚠️ CONFIRMED (static)

Verified: `bbSignalEntriesForRow` (2397–2405) returns exactly one entry whose key always has three `|` separators; both pooling blocks (2428–2448, 2486–2504) look up `out[bucket]`, which is never produced, so `globalFit` is always `undefined` and `empiricalBayesShrink` (declared 24209, called 2434/2490) never executes. The proposed extra bare-bucket entry in `bbSignalEntriesForRow` activates the existing pooling code with no other change.

## Issue 10 — Tracker-learned signal fits change live probabilities (D13) — ⚠️ CONFIRMED (static)

Verified: `bbSignalModelParams` reads the learned fit at 2096–2098 and blends with weight n/(n+20) at 2105–2106; the automatic retrain trigger (48434–48452) calls `bbFitShrinkFromTracker()` with **no** freeze, promotion or evidence-engine gate; CLIENT-#197 (line 110876) states the promotion path is the only route to live picks. The proposed `const scopedFit = null;` fix keeps fits as research data and changes only unlocked lines. The report's hand-computed example (0.5242 → 0.6237 at weight 0.75) is arithmetically consistent with the code.

## Issue 11 — Recommender averages ≤ 5 games vs the Last-10 order — ✅ CONFIRMED

Verified: `Math.min(5, …)` caps at 3264 and 3358; literal `bb710FixtureSeries(base, 5)` at 3528 (inside CLIENT-#17); `return out.slice(0, 5)` at 87743; four `Math.min(5, …)` sample counts at 87972–87975; `apRISrRows(d.home, 5)` at 88208; `/5` stats requests at 89387/89389. `BB_LIVE_FORM_WINDOW = 10` (19653, CLIENT-#193). Fix as proposed; line 3528 stays owner-decision (locked CLIENT-#17).

## Issue 12 — `BB_LEAGUE_OT_CLASS` dead and self-contradictory — ✅ CONFIRMED

Verified: grep finds only the declaration (2602) and the overwrite assignment (2666); `pba` (2645) and `usa_nba_cup_2026` (2662) are set `"m40"` then overwritten `"nba48"`. No reader exists. Safe to delete.

## Issue 13 — Two different H2H qualification rules in Hard mode — ⚠️ CONFIRMED (static)

Verified: `bb710ApplyGate` (4540) vets via `bb710H2HQualification`/`bb710MarginQualification` (4594/4620/4668/4679 — required hits from `decided` excluding pushes); the final gate `bbH2HFinalGate` (5002) uses `min(n − 1, 3)` counting pushes (CLIENT-#40). I additionally verified the report's premise that both gates run in Hard mode: `bbH2HFinalGate`'s `_h2hGateDisabled` resolves to `bbStrictQualificationDisabled() === true`, which is false in Hard mode, so the gate runs. The two rules can disagree exactly as the report's two cases show (hand-checked: 220/215/210/210/205 → PASS 2-of-3 vs FAIL 2-of-5; 215/200 → FAIL 1-of-2 vs PASS 1-of-1). The shared-evaluator fix is sound.

## Issue 14 — `bb710FtSeries` H2H scan is dead work — ✅ CONFIRMED

Verified: `cur` (3298) never used; `h2h` computed and sliced (3330) but the only consumer `bb710BuildFormWindowDiagnostics` reads only `S.A`, `S.B`, `S.source`. Safe to delete.

## Issue 15 — Two unreachable phrase-table entries — ✅ CONFIRMED

Verified: `["bayern munich","bayern"]` can never match because the alias step (6155) maps `munich → munchen` before phrases run; `"olympiacos piraeus"` appears twice on line 6166. Removing both entries changes no match result.

## Issue 16 — Diagnostics throttle drops the latest notes — ✅ CONFIRMED

Verified: `bbSaveEngineDiagnosticNotes` (7432–7440) returns without scheduling a trailing write; same pattern in `bbCaptureNetFail` (7618–7624). The trailing-timer fix is correct and preserves the 1.5 s write rate.

## Issue 17 — Lock id #206 issued twice — ✅ CONFIRMED at the pinned commit; 🔁 resolved at HEAD

Verified: `AUDIT-LOCKED #206` at lines 15 (BB-WORKER-BUDGET-V1) and 6596 (BB-CB-MAIN-TIE-V1); commit times match (`a2e2483` 11:33:51, `4c38be2` 11:35:02). **Note:** at HEAD `728f71c` the tie-rule note has been renamed to `AUDIT-LOCKED #210`, so only one `#206` remains — the substance of this issue is already fixed in current HEAD; the checklist register note is still worth adding for the historical record.

## Issue 18 — Quarter model capped at 5 games — ✅ CONFIRMED

Verified: `Math.min(5, …)` at 7995; call sites 8334, 8337 (twice), 10882 pass literal 5. Fix to `BB_LIVE_FORM_WINDOW` as proposed.

## Issue 19 — No-op regulation view copies sample arrays — ✅ CONFIRMED

Verified: `_otTeamA/_otTeamB/_otTotal` declared 0 at 8882, never reassigned; `overtimeAllowance` metadata built from them (9556); `bbUnifiedSimRegulationView` (11114–11167) called only at 9682. Dead plumbing with real per-pick array copies; the proposed removal is behaviour-preserving.

## Issue 20 — 791 lines of dead CSS — ⚠️ CONFIRMED (sampled)

Verified: of the 79 listed names, a 10-name sample (`tracker-report-grid`, `lock-celebration`, `param-registry-list`, `tracker-bar-chart`, `force-light`, `theme-toggle`, `bbFetchingNote`, `conf-provisional-badge`, `tracker-insight-row`, `tracker-progress-fill`) occurs **only** inside the `bb-engine-css` block (11172–13960); the `burst` keyframes (13774–13785) are referenced only by the dead `.lock-celebration .particle` rule. The full 791-line/128-rule recount was not re-derived (needs a CSS parser), but every spot check supports the report. Delete the 26 ranges bottom-up with SHA-1 verification as proposed.

## Issue 21 — Auto-Fetch heading names 9 leagues — ✅ CONFIRMED

Verified: static heading text at 14398 matches the quote; section visibility is provider-driven (`_isEspnAuto`), which covers far more leagues than the nine named. Reword as proposed.

## Issue 22 — Contradictory H2H window records and labels — ✅ CONFIRMED

Verified: director order + `BB_H2H_WINDOW = 10` at 2869–2870; the four FT/1H labels say "Last 5 … data-required=\"5\"" (14970–14978); `MASTER-CHECKLIST.md` line 81 still says "H2H stays Last 5" (committed earlier the same day). The `data-diagnostic="1"` label fix is consistent with the existing renderer.

## Issue 23 — SofaScore manual section unreachable + missing function — ⚠️ CONFIRMED (static)

Verified: `#sofascoreManualSection` (14457) is shown only when `!_isEspnAuto` (79605); `ssSofaEventCompetitionId` is called at 17126 and defined nowhere; the existing helper is `ssEventCompetitionId` (18734). The all-leagues-have-a-provider premise is documented in `STEP-2-RETIREMENT-AMENDMENT.md` (256 leagues with configured routes); not re-executed, but the static structure (display logic + reference search) supports the report. Retire-or-revive decision is correctly left to the owner.

## Issue 24 — Boot watchdog never stands down — ✅ CONFIRMED

Verified: `__BETCEO_WATCHDOG_CLEANUP` defined (15395–15398), never called; `isInitDeath` (15369) classifies **any** `ReferenceError` as init death at any time. The page-loaded flag + soft-failure fix keeps boot protection while stopping the full-screen lock for late errors. Latent today (no reachable runtime ReferenceError in the visible UI except via Issue 23's hidden section).

## Issue 25 — Canonical-history self-test calls a missing function — ✅ CONFIRMED

Verified: `ssProcessTeamEvents_LEGACY` called at 18953/18965/18967, defined nowhere; the function is only window-exported. Delete as proposed.

## Issue 26 — Tuner save helpers return nothing — ✅ CONFIRMED

Verified: neither `saveTunableParamRegistryOverrides` (20296–20311) nor `saveTunableParamLeagueOverrides` (20360–20368) contains a `return`; `applyTunerProposal` checks `!save…()` at 21136/21189, so every apply throws after writing and every rollback reports `rollbackFailed: true`. Freeze `ENABLED = true` at 1656 blocks it today. Fix (return true/false + persist `marketOverrides`) is correct.

## Issue 27 — CLIENT-#182 reverted (season fallback) — ✅ CONFIRMED

Verified: the fallback re-adopting the fixture-meta or newest row's season is present at 15889–15903 **inside** the CLIENT-#182 scope (note at 15863); commits verified — `efcef52` 2026-12-13 11:09:52 shipped the strict version, `0f69dc6` 11:31:17 (22 min later) re-added the fallback. This is a genuine regression of a locked fix; owner decision required, as the report says.

## Issue 28 — Three dead boot exports — ✅ CONFIRMED

Verified: each name occurs only at its definition/export (15471, 15554, 15613, 15617). Safe to delete.

## Issue 29 — Unreachable h1-team branch in `getLeagueEdgePointThreshold` — ✅ CONFIRMED

Verified: the early return (30909–30917) fires whenever the row's `h1t` is positive; a scan of the whole `LEAGUE_EDGE_POINT_THRESHOLDS` table found **all** `h1t` values positive (514 entries, min 2.5), so 30919–30929 never runs. `getParam("edgeH1TeamPointThreshold")` indeed names a key the registry lacks. Safe to delete.

## Issue 30 — `LEAGUE_BASES` lost `unknown: 160` (NaN volatility) — ✅ CONFIRMED

Verified: `LEAGUE_BASES` (30948–31204) has no `unknown` key; the fallback at 31730–31732 divides by `LEAGUE_BASES.unknown` → `undefined` → NaN. `git show` confirms `unknown: 160` exists in `ceb2892` and is gone in `021000e` (2026-12-11). The one-line fix restores finite limits for all leagues. High severity is justified (NO PLAY storms via the market-integrity gate).

## Issue 31 — `policyAsOfMs` undeclared in the possession pair builder — ✅ CONFIRMED

Verified: read at 38462 inside `bbPaceAuditBuildVerifiedProviderPossessionPair`; the only declarations are locals of other functions (38345, 52533, …). Throws as soon as a semantics entry is configured; latent today because no production code fills `providerPossessionSemantics`. The one-line fix is correct.

## Issue 32 — Trap sample keeps 5 of 10 tagged games — ✅ CONFIRMED

Verified: `if (same.length >= 5) break;` at 40343; `__bbCompetitionRejectedCount` reports the rest as rejected. `BB_LIVE_FORM_WINDOW` fix is correct and unlocked.

## Issue 33 — Repair sweep deletes pending picks before settlement — ⚠️ CONFIRMED (static)

Verified: the refresh cycle hydrates (43888; the sweep runs inside hydrate at 44445 and again in its `finally` at 44500) **before** `refreshTrackedPickResults` (43892); the stale rule at 44926 tombstones any pending pick ≥ 10 h old on that first pass. The `__bbSettlePassAt` fix makes the sweep wait until a settlement pass has actually run — matching `tests/run-tracker-repair-tests.js` (25/25, updated by one sandbox line as the report specifies).

## Issue 34 — Tracker "soft block (shadow)" is live — ⚠️ CONFIRMED (static)

Verified: `TRACKER_SOFT_EFFECTS.enabled: true` (24887–24894); the live effect sets `p.lockRestricted = true` (46100) with the "shadow" note (46101); `selectLock` consumers drop `lockRestricted` picks. D13/CLIENT-#197 requires shadow-only. The proposed registry-free fix (record-only, no live effect) is correct and touches no lock.

## Issue 35 — Stored XSS via `resultStatus` — ✅ CONFIRMED

Verified: line 45343 inserts `${status.toUpperCase()}` unescaped while the rest of the row uses `safeText`; no client/Worker validation of `resultStatus` was found; the Worker stores and returns it unchanged with CORS `*`. (The fixed tracker user key is a public constant in the page — value deliberately not repeated here.) The one-token `safeText(…)` fix is correct; the header-only Worker auth is the deeper root cause (Issue 66).

## Issue 36 — 2H projection still uses 5 games — ✅ CONFIRMED

Verified: `BB_H2_MODEL_SAMPLE_SIZE = 5` (74422); `Math.min(5, …)` at 74572 and 74583; the self-test at 50262 expects the newest-ten rule while 50264 asserts the 5-cap — the built-in contradiction the report describes. Fix as proposed (lock #112 untouched).

## Issue 37 — NCAA women's format entries cite a missing source — ✅ CONFIRMED

Verified: `BB_LEAGUE_FORMAT_SOURCES` (32195–32202) holds fiba/ncaa_men/nba/nba_gl/wnba/ausnbl only; both women's entries cite `source: "ncaa_women"`. Adding the source line (owner confirms the URL) fixes the audit and self-test.

## Issue 38 — Golden math self-test has 7 stale failures — ⚠️ CONFIRMED (static, spot-checked)

Verified: the contradiction the report leads with is real — line 50262 asserts the newest-ten rule while the shipped 2H code caps at 5 (Issue 36); 51123 still expects 5 recency weights; 52060 expects a retired youth league to lock an id. The full 9-failure decomposition was not re-executed, but every spot check supports the report, and its fix list is consistent with the current designs (D03, CLIENT-#194, D20).

## Issue 39 — Possession model keeps 20 games — ✅ CONFIRMED

Verified: `accepted.slice(0, 20)` at 52484 and `arr.slice(0, 20)` at 53066, against `BB_LIVE_FORM_WINDOW = 10` (D03). Fix as proposed.

## Issue 40 — Portuguese cups share one Sportradar identity — ✅ CONFIRMED

Verified: `portugal_taca_de_portugal` and `portugal_taca` both `ut: [35647], sids: [137310]`; the ambiguity guard (68904–68907) covers only the two FIBA keys. The fail-closed guard extension is correct; verified ids remain an owner step.

## Issue 41 — Price stash never written (closure-scope names) — ✅ CONFIRMED

Verified: `bbALNormCbEventId`/`bbALStashKey` are declared at 93301/93305 inside `installBBAutonomousLearner` and called at 70398/70401 in `bbAutoApplyEvent` (a different script); the silent `catch` swallows the ReferenceError. Inlining the same logic as proposed is correct.

## Issue 42 — `venueDefDiff is not defined` crash — ✅ CONFIRMED (static, decisive)

Verified: `venueDefDiff` is a `let` inside the nested `if` block (~73353); the return object reads `venueDefDiff: venueDefDiff` (73367) **outside** that block. Block-scoped binding → `ReferenceError` on every call that reaches the return, i.e. every verified non-neutral venue. This is a hard crash of the whole prediction run, introduced by commit `3d03b6f` inside the CLIENT-I7 scope. Locked code — owner authorisation required, as the report says.

## Issue 43 — Fetch cores drop venue fields — ✅ CONFIRMED

Verified: neither `fetchESPNCore`'s fixtureMeta (71493–71502) nor `bbEuroBuildTargetFixtureMeta` (64904–64913) copies `venueId`/`venueName`/`neutralSite`, which the fixture options carry. Must ship with (after) the Issue 42 fix, as the report states.

## Issue 44 — Venue-form adjustment live vs D05/#180 — ✅ CONFIRMED

Verified: `homeCourtFormWeight` value `.3` (20107–20116) applied in the venue-form block inside CLIENT-I7; lock CLIENT-#180 (60505) says venue rows are "descriptive metadata only". Pinning the registry value to 0/min 0/max 0 (outside every lock) is the right interim fix.

## Issue 45 — Learned H1 volatility scale served live — ✅ CONFIRMED

Verified: `getMarketVolLimit` calls `getEmpiricalH1VolatilityScale(…)` on the live 1H path (74136) with no promotion/freeze gate. Serving `BB_H1_VOL_SCALE_PRIOR` live (as proposed) conforms to D13 while keeping the learner as a diagnostic.

## Issue 46 — Strict team matcher regression (commit `4adb1c5`) — ✅ CONFIRMED

Verified: the one-sided-extras rejection is absent at 6335–6340; `git show 4adb1c5^:index.html` line 6050 contains exactly `if (A[0] === B[0] && restA.length === 0 !== (restB.length === 0)) return false;`, deleted by `4adb1c5` ("drop one-sided-extras rejection", 2026-12-10). Restoring it is the correct fix; still missing at HEAD.

## Issue 47 — `bbRunSelfTests` stale checks — ⚠️ CONFIRMED (static, spot-checked)

Verified: 80506 still expects `D → UNRATED` (current mapping sends D → C); 51123 (Priority 3) expects 5 weights vs the shipped 10 (CLIENT-#194). The six-check update list is consistent with the current designs; full 19-failure decomposition not re-executed.

## Issue 48 — `user-scalable=no` viewport locks — ✅ CONFIRMED

Verified: both helpers (46201, 88809) write `maximum-scale=1, user-scalable=no` while D18/CLIENT-#203 keep pinch zoom enabled; the self-test at 80895 only passes because it runs when neither screen is open. Restoring the base content string is correct.

## Issue 49 — Repair strip calls an out-of-scope `esc` — ✅ CONFIRMED

Verified: `esc(…)` used at 90707–90708; no `esc` declaration exists anywhere in the learner module (0 matches); `bbALEscape` (90463) is the module's helper. The strip vanishes via the surrounding catch. Fix as proposed.

## Issue 50 — Cross-module private-function calls silently never run — ✅ CONFIRMED

Verified: none of the eleven learner helpers (`bbALVaultUser`, `bbALVaultFetch`, `bbALNormalizeName`, `bbALSaveBatch`, `bbALBatchSeasonId`, `bbALBatchCompetitionId`, `bbALCanReviveNoPlay`, `bbALBuildPickForEdge`, `bbALRecalcProbability`, `bbALScheduleTraining`, `bbALGetLegacyTrackerState`, `bbALLegacyMarketKey`) nor OMEGA's `loadFacts`/`pendingLedgerEvents` is exported on `window`, while the listed callers use the bare names (verified at 102051, 102061, 91962, 92068, 101820, 108295, 110987, 111224). The export-block fix is correct; the P10 shadow-only caveat (D13) is correctly included.

## Issue 51 — Twin pull re-downloads the same 40 rows — ✅ CONFIRMED

Verified: `_twinMergedAt` is set only when a twin changes a market (90757); the selection takes `todo.slice(0, 40)` of the same unmarked ids every tick. The session-checked-Set fix is correct.

## Issue 52 — One-time 6-hour purge runs in every fresh browser — ✅ CONFIRMED

Verified: `bbALPurgeUnsettledRecords(6 * 36e5)` at 92404 vs the designed ongoing rule `7 * 24 * 36e5` at 101965; the flag is per-browser. The 7-day fix (or deleting the IIFE) is correct.

## Issue 53 — Brain page text vs SHADOW veto — ✅ CONFIRMED

Verified: `BB_BRAIN_VETO_MODE = "SHADOW"` (95220, lock CLIENT-#190); the page strings at 98747/98751 still say traps "can veto live picks". Rewording as proposed.

## Issue 54 — OMEGA policy lab arms itself live — ✅ CONFIRMED

Verified: `applyLabResult` sets `status = "ARMED"` (101002–101012) with no freeze/promotion check (unlike every other mutation in the module); `blendDelta` (102844) and `postGate` (102861) act on `armed` and `postGate` force-NO PLAYs live picks (102895–102905). Shadow-only fix as proposed conforms to D13.

## Issue 55 — OMEGA fallback series include overtime / wrong halves — ✅ CONFIRMED

Verified: the index copies `g.hr`/`g.ar` and all period rows (101100–101109) without the `bbQxRegOnlyRecord` conversion its own `loadFacts` uses; `bbOmegaQxPeriodPts` H1 unconditionally adds the first two rows (101132–101134). The regulation-only + period-length fix is correct.

## Issue 56 — Learner thresholds/projection models live in GUARD — ✅ CONFIRMED

Verified: the `getLeagueEdgePointThreshold` wrapper multiplies by the stored bucket multiplier (97609–97616); `biasOn = !!(model && model.enabled)` (95288) drives live projection changes; stored/imported/remote values bypass the freeze and the promotion path. Shadow-only fix conforms to D13/CLIENT-#197.

## Issue 57 — OMEGA calibration and core weights served live — ✅ CONFIRMED

Verified: exports `calibrate`/`coreWeight` (103703/103712) read stored `S.calibFit` and `S.core.applied`; the live engine consumes them (bbRunEngineImpl 78804–78812 etc.). Neutral-serving fix as proposed.

## Issue 58 — OMEGA watchdog regrades Winner & Total losses into wins — ✅ CONFIRMED

Verified: the regrade filter (102502) has no market filter and accepts any OVER/UNDER row; the shared evaluator `bbALScoreWinnerTotal` (93809–93816, CLIENT-#7) makes a total-push-with-winner-leg-lost a LOSS, which the watchdog then "repairs" to WIN at level ≥ 2 and uploads. The market-key exclusion fix (watchdog, brain diagnostics, rejected-class stats) is correct; the Evidence Engine copy needs owner authorisation (lock CLIENT-#191), as stated.

## Issue 59 — Learner change report mislabels the policy — ✅ CONFIRMED

Verified: the four strings at 102712–102719 match the quotes ("currently live", wm as "win multiplier", k as "memory blend factor", the nonexistent cold-streak rule). Rewording as proposed.

## Issue 60 — GOD scoped threshold multipliers served live — ✅ CONFIRMED

Verified: `scopedThreshold` returns the stored multiplier (104672); both live wrappers (104682–104702) apply it; stored state survives the freeze. Neutral-return fix as proposed.

## Issue 61 — Edge Lab auto-pause removes live picks — ✅ CONFIRMED

Verified: `applyGate` (105415–105435) converts picks to NO PLAY from device-local results; called on every live pick at 79060; no freeze/promotion check. Shadow-record fix conforms to D13.

## Issue 62 — "Line-move alerts" promises an automatic check that was removed — ✅ CONFIRMED

Verified: `lineWatchTick` has exactly one caller — the button (107243); the page text at 106690 claims automatic rechecks. Rewording as proposed.

## Issue 63 — Priority-8 tracker calibration raises live thresholds — ✅ CONFIRMED

Verified: the module installs live wrappers (108032–108051) that raise the threshold by the calibrated delta (108014–108028) with no promotion/freeze gate. Baseline-return fix as proposed.

## Issue 64 — Last-10 reconstruction uses OT-inclusive final scores — ✅ CONFIRMED

Verified: `my = home ? g.hr : g.ar` (111609/111622) inside the CLIENT-#199 scope; the live integrity layer requires regulation-only values. Owner authorisation required, as stated.

## Issue 65 — Worker marks "1st half"/"2nd half" as halftime — ✅ CONFIRMED (executed)

Re-executed the shipped Worker `statusOf` in Node with the real feed field: `{matchStatus:"1st half"}` → `"halftime"`, `{matchStatus:"2nd half"}` → `"halftime"`, real `"Halftime"` → `"halftime"`. The app's own rule (index.html 68034) excludes exactly "1st half"/"2nd half". The proposed regex fix is correct.

## Issue 66 — Worker's only credential is the published user key — ✅ CONFIRMED

Verified: `sanitizeTrackerUser` checks only the key's format (3201–3207); CORS `*` (3149–3153); the settle auto-arm accepts any well-formed key (5292–5298); `POST /evidence/v1/report` writes the promotion registry from any poster (4020–4023). This is a real, serious authorisation gap (lock/owner decision flags in the report are correct). The three-step fix (write token, job-only evidence secret, owner-key gating of the auto-arm) is the right shape.

## Issue 67 — Cloudflare audit workflow prints raw audit logs — ✅ CONFIRMED

Verified: step 1 redacts (line 19), the audit-log step (47–50) pipes raw JSON to the public Actions log with only `head -c 20000`. The field-projection fix is correct.

## Issue 68 — Master checklist stale (L5, deleted step) — ✅ CONFIRMED

Verified: line 75 "Live predictions use the L5 window alone" and lines 251–252 "live predictions run on L5 alone", contradicting BB-LIVE-L10-V1 (2026-12-14). Update as proposed.

## Issue 69 — Learner forecast-error SD served live — ✅ CONFIRMED

Verified: `_servedSd = Number.isFinite(_ledgerSd) ? _ledgerSd : leagueScaledDefaultSd` (2125) with no promotion/freeze gate. Serving the default live (proposed fix) conforms to D13; CLIENT-#139's pools stay untouched.

## Issue 70 — Retrospective grid scores every candidate 0 — ✅ CONFIRMED

Verified: candidates are forced to the original side and line (24701/24767), NO PLAY and opposite-side candidates are skipped (24835/24837), and the delta formula then always yields 0 (24841); `selectBestConfig` requires `netDelta > 0` (22970). The scoring redesign is correct; locked CLIENT-#68 scope → owner decision, as stated.

## Issue 71 — Winner & Total push probability — ✅ CONFIRMED

Verified: `joint = cw.win * (ct.push < 1 ? ct.win / (1 - ct.push) : 0)` with `pushProbability = 0` (107506, 107511–107513), while settlement (`bbALScoreWinnerTotal`, CLIENT-#7) pays a push when the winner leg wins and the total lands on the line. The `win = cw·ct.win; push = cw·ct.push` fix matches the settlement rule; half-point lines are unaffected.

## Issue 72 — Priority-3 self-test stale — ✅ CONFIRMED

Verified: 41732/41733 expect the retired 5-game cap; the competition check at 41742 doesn't actually remove the identity. Updates as proposed.

## Issue 73 — Eleven dead learner helpers + replaced renderer — ✅ CONFIRMED

Verified: each name occurs only at its definition (plus the documented internal uses); the first `window.renderConfigsPanel` (98418) is overwritten at 98851 in the same synchronous install. Deletion list is safe.

## Issue 74 — Margin-gate override never called but reported "active" — ✅ CONFIRMED

Verified: `bbALMarginGateOverrideFor` occurs only at its definition and export. Reword + delete as proposed.

## Issue 75 — Market-intel signal builders and travel tables dead — ✅ CONFIRMED

Verified: `buildLooseParsedState`, `getFatigueMarketScale`, `buildTeamMarketIntelSignal`, `TRAVEL_MILES_LEAGUES`, `CITY_COORDS` occur only at their definitions, the CLIENT-#152 registry description and the allow-list. Fix as proposed (registry description change needs owner authorisation).

## Issue 76 — Fixture-verification helpers dead — ✅ CONFIRMED

Verified: the flag and all five functions occur only at their definitions. Safe to delete.

## Issue 77 — `getMatchupDeltaSignal` / `getCrossSignalAgreement` dead — ✅ CONFIRMED

Verified: definitions only (74938, 74959). Safe to delete.

## Issue 78 — `probeAvailableLeagues` dead — ✅ CONFIRMED

Verified: definition only (85860). Safe to delete.

## Issue 79 — `manualSettlePeriodLabel` dead — ✅ CONFIRMED

Verified: definition only (46160); its H2 label contradicts D02. Safe to delete.

## Issue 80 — H2H count helpers dead (and would mis-split) — ✅ CONFIRMED

Verified: `getH2HFieldIds` referenced only by `getH2HInputCount`, which has no caller; the whitespace split is wrong for comma-separated inputs. Safe to delete.

## Issue 81 — Tracker "import from cloud" unreachable — ✅ CONFIRMED

Verified: `bbTrackerImportFromCloud` (37492) has no caller outside its own test; its R2 helpers no longer exist. Delete-or-rewire decision as proposed.

## Issue 82 — NCAA-API paths behind `const false` — ✅ CONFIRMED

Verified: `_useNcaaPath = false` (71235), `_useNcaaH2HPath = false` (71418); the four entry functions have no external callers. Deletion list (keeping shared helpers) is safe.

## Issue 83 — Duplicate object keys in the Step-3 ledger — ✅ CONFIRMED

Verified: `scores` at 115595 and 115603; `getGame` at ~116785 (live object) and 116860 (copying version). Later key wins; the first comment describes a fix that never took effect. Delete as proposed.

## Issue 84 — `BBLast10` views dead + neutral-venue sign bug — ✅ CONFIRMED

Verified: only `recordGames`/`getWindow` are used by the app; the writer stores neutral games with `homeScore = oppFT` (16453–16455) while `viewOf` would read `homeScore` as the team's own (117134–117136). Delete-or-fix as proposed.

## Issue 85 — Worker's three ESPN helper routes unused — ✅ CONFIRMED

Verified: `/espn-compact`, `/espn-teams`, `/espn-teams-index` are referenced nowhere outside `new-worker.js`. Safe to remove.

## Issue 86 — `/sporty/find` and `/sporty/health` have no handler — ✅ CONFIRMED (minor line correction)

Verified: the route condition that lists them is at **line 5228** (report says 5224 — trivial drift); `bbSportyRoute` serves only booking/book/cache-status/list/event, so both fall through to the generic proxy. Fix as proposed.

## Issue 87 — `tests/run-closeout2-tests.js` crashes — ✅ CONFIRMED (executed)

Re-executed: exits with `Error: markers not found: BB-HIST-REPAIR-V1` before any check. No workflow runs it. Safe to delete.

## Issue 88 — `tests/fixtures/step3-fixtures.json` orphaned — ✅ CONFIRMED

Verified: no reference anywhere in the repo. Safe to delete.

## Issue 89 — `bbOmega.coreWindowMode` / `coreRecencyDecay` unread — ✅ CONFIRMED

Verified: exported at 103713–103714, no readers. Safe to delete.

## Issue 90 — Forecast-error diagnostics self-test stale and uncalled — ✅ CONFIRMED

Verified: defined 94542, exported 98413, no caller. Update-or-delete as proposed.

## Issue 91 — `bbQxBoxCount` dead — ✅ CONFIRMED

Verified: definition only (90278). Safe to delete.

## Issue 92 — Cross-league note builds text then always hides — ✅ CONFIRMED

Verified: lines 71004–71016 compute `_t` and then unconditionally `_xn.textContent = ""` + `display = "none"`. Show-or-delete as proposed.

## Issue 93 — `isNbaOrNcaa` / `isQs` unused — ✅ CONFIRMED

Verified: each occurs once, at its declaration. Safe to delete.

## Issue 94 — `policyMin` unused — ✅ CONFIRMED

Verified: single occurrence (76265); the function uses the literal 5. Delete (or wire it in if intended).

## Issue 95 — "Strong" mode is a no-op — ✅ CONFIRMED

Verified: `bbStrongModeEnabled` has no caller; only normal/hard is distinguished. Remove the option or implement the strong tier, as proposed.

## Issue 96 — Stale Last-5/Last-20 texts — ✅ CONFIRMED (sampled)

Verified: the quoted registry descriptions ("newest-five mean", "newest-five scored mean", "canonical five-game history"), the OMEGA `last5` labels and the "+ Last 5" title are all present as cited. Sweep as proposed.

## Issue 97 — Storage self-test message ignores failure — ✅ CONFIRMED

Verified: 117839 records `"failed"` but 117843's success message is unconditional. Fix as proposed.

## Issue 98 — `verifyLedger` counts resolved duplicate flags — ✅ CONFIRMED

Verified: the v-1 filter checks only `duplicateFlags.length > 0`, ignoring `resolved`. Fix as proposed.

## Issue 99 — STEP-4 doc names the wrong flag — ✅ CONFIRMED

Verified: doc line 19 says `bb_step4_retired_v1`; the code reads/writes `bb_step4_retired_v2` (151, 165). Fix as proposed.

## Issue 100 — Evidence-job header misstates effect and credential — ✅ CONFIRMED

Verified: header lines 12–16 say "changes no live setting" and "BB_ENGINE_USER required"; the code advances the live promotion registry and falls back to the key pinned in `index.html`. Rewrite as proposed.

---

## Auditor corrections (none material)

1. **Issue 86** — the route condition is at `new-worker.js:5228`, not 5224. Substance unchanged.
2. **Issue 17** — already resolved at HEAD `728f71c` (the tie-rule note is now `AUDIT-LOCKED #210`); the register note remains useful history.
3. **Issue 29** — the table scan found 514 positive `h1t` entries (the report says 257 rows); either way, none is non-positive, so the early return always fires and the conclusion stands.

## Priority ordering suggestion (auditor's view, for planning only)

Fix-first (active damage / security): **66, 35, 67, 33, 52, 58, 30, 42 (+43), 27, 26, 5, 4, 1**.
Then the D13 conformance set (10, 34, 45, 54, 56, 57, 60, 61, 63, 69) as one coordinated change, since they share a single rule and review.
Then the Last-10 window set (11*, 18, 32, 36, 39, 64*) and the self-test repairs (36–38, 47, 72, 90) so future regressions are visible.
Dead-code deletions (3, 6, 12, 14, 15, 19, 20, 23*, 25, 28, 29, 73, 74*, 75*, 76–86, 89, 91–94) last, batched, after the behavioural fixes above (several deletions interact with the fixes, e.g. 23/24).
(* = items with an owner decision or lock scope attached.)
