# BASKETBALL ENGINE — MASTER CHECKLIST (RE-RENDERED 2026-12-12)

This document is the permanent execution record for the complete engine overhaul.
It is the single source of truth for what is done, what is in progress, and what must
never be started early. Update the status table at the end of every step.

- Repository: `Bitplugceo/TheBetCeo-Basketball`
- Objective: one connected basketball prediction engine that predicts every supported
  market from consistent calculations, proves its settings through genuine evaluation,
  and qualifies predictions with validated thresholds. One engine covering all
  selectable leagues — not one engine per league.
- Evidence discipline: **Confirmed** (static audit / executed verification) vs
  **Target design** vs **Not verified yet**. Never present one as another.

---

## DIRECTOR AMENDMENT — ROADMAP RE-RENDER (director order, 2026-12-12)

The original 23-step plan was written while saved games existed for backtesting.
The application-owned historical/prediction/learner data is now at a zero-data
baseline, so the research steps that assumed a historical backtest archive no longer
apply as written. By director order:

**Closed (completed work — record preserved below, no further work):**
old Steps 1, 2, 3, 4, 5.

**Deleted as standalone steps (concepts preserved where noted):**

| Old # | Step | Disposition | Reason (director) |
|---|---|---|---|
| 7 | Score-only input policy | DELETED | The engine already has how it predicts normally; no rebuild |
| 9 | Baseline score formula (w=0.5) | DELETED | Same — the current prediction method stays |
| 8 | Chronological replay engine | MERGED into final step | Written for the saved-games era; concept reused in the learner/backtest upgrade |
| 10 | L5/L10/L15/L20 window research | MERGED into final step | Same |
| 11 | Scoring/conceding weight research | MERGED into final step | Same |
| 12 | H2H as separate candidate | MERGED into final step | Same (H2H itself stays Last 5) |
| 16 | Minimum Edge Threshold research | MERGED into final step | Current thresholds stay in use; the learner/backtest will do more when that step opens |
| 18 | Champion configuration selection | DELETED (concept preserved) | Cannot run again without saved games; concept used in the learner/backtest upgrade |
| 19 | Central learning architecture | DELETED (concept preserved) | Same |
| 21 | Research UI redesign | DELETED (concept preserved) | Same |
| 23 | Full chronological backtest | FOLDED into final step | The historical backtest cannot run on an empty baseline; evaluation moves forward |

**Result:** the remaining work is re-rendered as the 8 active steps below. Old Steps
8, 10, 11, 12 and 16 — together with the concepts of old Steps 18, 19, 21 and the
chronological backtest (old 23) — are combined into the LAST step: the learner and
backtest upgrade. That step is about how future predictions are evaluated and upgraded
after being backtested, and its detailed design will be agreed with the director
normally when the step opens.

---

## CLOSED STEPS — IMMUTABLE RECORD (old plan, Steps 1–5)

### Step 1 — Freeze the current engine and protect everything that works
Save main engine + worker source, league/market inventory, prediction and learning
configurations, historical score and quarter-score records, model configurations, active
thresholds, market calculations and settlement rules; preserve the unified simulation;
freeze automatic model/threshold promotion.
**Deliverable:** protected baseline and rollback package.
**Status:** ✅ COMPLETE — recoverable tag `pre-engine-overhaul-step-1-20261210T083932Z`,
freeze gate `OF-1` (`index.html`, `ENABLED = true`), export block shipped; confirmed
intact at every Step 3 revision (0 deleted lines vs baseline). Visible badge/panel
retired by owner directive 2026-12-12; freeze logic, protections and self-test active.

### Step 2 — Establish the exact 305 leagues as the master league list
Official competition identity, internal league ID, provider competition ID, aliases,
country/classification, season identity, competition format + verification status
(VERIFIED / CODE-OBSERVED / ASSUMED / UNKNOWN), supported markets, historical sources.
The non-selectable 306th registry entry is documented, not silently selectable.
**Deliverable:** master league registry and league coverage matrix.
**Status:** 🔶 IN PROGRESS — ⏸️ DEFERRED / NOT ACCEPTED by the director's explicit
sequencing override (Step 3 Rev 6 directive): Step 2 work is paused, must be resumed
later, and is not complete. The Rev 4
evidence corrections were committed to `main` (commits through the Rev 4 correction
round), but the director has NOT accepted Step 2. It is NOT complete. The registry,
evidence, tests and coverage files are frozen untouched while Step 3 proceeds.
Full master-registry investigation to date: shipped `#leagueSelect` audited at 304 real
competitions + 1 `unknown` catch-all + 1 placeholder; 306 internal registry entries
reconciled; registry-only `el_salvador_liga_mayor_de_baloncesto_femenino` documented;
270-vs-269 STANDARD_FIBA discrepancy resolved; master registry
(`STEP-2-MASTER-REGISTRY.json`), coverage matrix, report and test suite delivered.
The earlier "✅ COMPLETE" note was premature: the 305-row
`tests/fixtures/league-registry.json` in PR #13 counts the catch-all as selectable —
it is not 305 real leagues.
**CLOSED 2026-12-12:** 🟢 OWNER ACCEPTED by director order; the historical-provider
retirement (50 no-provider records) is committed and enforced (`s14` suite).

### Step 3 — Build the master historical basketball data ledger
One canonical, append-only, versioned game record: fixture identity (canonical +
provider IDs), competition/season, teams (canonical + raw + normalized), schedule +
actual completion time, status lifecycle, score components (finals, regulation, OT,
period rows — never manufactured), venue as metadata only, provenance, verification
state, correction history. Strict as-of reconstruction with nested L5/L10/L15/L20 from
one ordered history; counterfactual labelling; deduplication and identity integrity;
idempotent safe writes.
**Deliverable:** canonical historical match ledger.
**Status:** ✅ COMPLETE — director acceptance received ("no more reviews, complete
Step 3, then move to Step 4"), 2026-12-11. Rev 6 audit-correction round delivered on
`main` (commits `39c9bbf`, `fff43ea`): all eight director findings (A canonical identity
invariance, B completion-time conflict integrity, C partial period-row enrichment,
D encapsulation, E IndexedDB mirror + startup recovery, F duplicate resolution,
G raw observation preservation, H reconstruction revision history) implemented with
negative regression tests. 319/319 Step 3 ledger tests + 77/77 Step 2 registry tests,
local and CI. Close-out B3 carried limitation resolved by director-authorized A+C rule
(committed after acceptance): COMPLETED games with valid scores and a known scheduled
start are eligible from scheduled start + 3.5h (labelled scheduled-start-plus-bound
proof), and fresh finished observations record labelled completion EVIDENCE — no
completion timestamp is ever fabricated; see STEP-3-HISTORICAL-LEDGER.md "Implemented
(director-authorized A+C)". Suite now 340/340.

### Step 4 — Retrieve, repair and verify the historical records
Retrieve available history for all supplied leagues; check duplicates, missing games,
team-name/ID mismatches, competition assignment, season boundaries; verify final and
quarter scores separately; identify OT games, missing regulation/OT separation,
suspicious dates, provider corrections; preserve originals with correction reason.
Data statuses: VERIFIED / CORRECTED / UNVERIFIED / UNRECOVERABLE.
**Included requirement R1 (prediction-history repair job), implemented
(`BB-HIST-REPAIR-V1`) and superseded in practice by the strict verified L20 pipeline.**
**Deliverable:** verified and repairable historical database with coverage reports.
**Status:** 🟢 OWNER ACCEPTED (director order 2026-12-12) with RECORDED CAVEAT: the
live iPhone (Type D) verification of the strict L20 fetch/persist/read-back pipeline
remains NOT RUN and unclaimed. Code-level record: strict verified L20 retrieval
(current-season-only, exact competition, newest-first, fail-closed), BBLast20
persistence with write/read-back verification, uppercase team-ID gate binding, provider
equivalence (ESPN, Incrowd, KBL, Sportradar), KBL real season/competition identities,
five-game bottleneck removal, IndexedDB migration repair, IDB harness determinism fix
(commit `a170687`; Military Raid button restored `b94ae5f`). Suites green: strict-L20
25, last20 27, l20-core 28, godfather e2e 77, IDB 21+21, tracker 8+31, maintenance 57.
Pre-existing `run-closeout2-tests.js` failure recorded (obsolete markers, owner-ordered
Step-4 retirement commit `1f75060`).

### Step 5 — Establish the actual market and settlement rules for every league
Full-game, half, quarter and derived markets; per-league/season verification of period
structure, OT scope per market, half/quarter availability; bookmaker-offered ≠
model-validated (shadow forecasts only when required data exists). Explicit per-market
OT scope: regulation-only vs regulation+OT; never mixed.
**Deliverable:** league-season-market eligibility and settlement registry.
**Status:** 🟡 DELIVERED — AWAITING OWNER ACCEPTANCE (`BB-SETTLEMENT-REGISTRY-V1`
shipped in `index.html`: 17-market catalog, fail-closed `bbSettlementRuleForMarket`,
model OT scope REGULATION_ONLY for every market, official scope UNVERIFIED until
verified overrides exist; generated registry `STEP-5-SETTLEMENT-REGISTRY.json`,
256 leagues × 17 markets = 4,352 rules; `tests/run-step5-tests.js` 28/28 + dedicated
CI workflow; commit `f10f189`).

---

## ACTIVE ROADMAP (re-rendered 2026-12-12)

Execution rules (binding, unchanged in substance):

1. **Sequential, no skipping.** Active steps run strictly in order 1 → 8. A step must
   not begin before the previous step is finished and accepted.
2. **Finish permanently.** Reopening a closed step requires a new director revision
   request.
3. **Step authorization.** Each step (and each revision within it) requires explicit
   director authorization. No step may self-authorize the next one.
4. **No silent re-scoping.** The selectable leagues are the permanent master scope.
5. **No fabricated data, no hidden inputs, no future leakage.** Every prediction must
   be reproducible from its saved inputs, formula version, configuration and market
   snapshot. Unverified data stays unverified. NO PLAY is honest.
6. **One authoritative configuration.** No independent learner (OMEGA, BBAL, GOD,
   coordinate tuner) may quietly overwrite an approved champion configuration.

### Active Step 1 — Move the complete research archive into durable R2 storage (old Step 6)
Raw fixtures/scores, verified scores, quarter + reg/OT data, historical lines and
genuine odds, prediction snapshots, model calculations, experiment configs, backtest
results, settlements, threshold experiments, champion/challenger configs, approval and
rollback history. Every record: schema version, unique ID, source, retrieval timestamp,
competition/season, fixture ID, checksum, correction lineage. Append-only. Server-side
scheduled orchestration with durable queues, retries, idempotency. Includes the
director's Decision 7 requirement: every accepted prediction stores its complete
reproducible input snapshot in R2, read back and checksum-verified before the pick is
treated as accepted — otherwise it remains an unpersisted preview.
**Deliverable:** one durable historical and research archive; browser becomes a cache.
**Status:** 🟡 IN PROGRESS — hist ledger + repair snapshots auto-push to R2
(`hist/<user>/{ledger,repair}/`, 5 versions retained) via `BB-HIST-R2SYNC-V1` +
Worker `/hist-sync/v1/` (21/21 r2sync tests); the full archive migration and the
Decision 7 prediction-snapshot requirement are still outstanding.

### Active Step 2 — Score distribution and probability model (old Step 13)
Paired Team A/B simulation (never independent contradictory samples); total, margin,
winner from the same pairs; uncertainty from verified errors; calibration measured
(Brier, log loss, reliability, interval coverage/width). Re-rendered note: the live
engine already simulates; this step formalizes and verifies that behaviour against
this specification — it does not rebuild or silently change the approved model.
Edge size ≠ probability.
**Deliverable:** tested paired-score distribution with calibrated probabilities.
**Status:** ⛔ NOT STARTED.

### Active Step 3 — Make every supported market come from the same underlying score model (old Step 14)
FT = A+B; team totals from the same team distributions; margin/handicap/winner from the
same margin distribution; 1H = Q1+Q2, 2H = Q3+Q4, FT = 1H+2H; quarters from actual
period data (never FT/4); highest/lowest quarter from simulated quarters; per-market OT
scope per the Step 5 settlement registry. Final arithmetic invariants after all
transformations — violations → invalid / NO PLAY.
**Deliverable:** one connected market calculation engine with final invariants.
**Status:** ⛔ NOT STARTED.

### Active Step 4 — Clean up bookmaker lines, odds and market comparisons (old Step 15)
Separate records for bookmaker, fixture, market, selection, actual line, actual price,
timestamps, source, selection ID, estimated-line and verified-price flags. Estimated
lines never get fabricated odds. Team-total centres imply a split — compared, never
copied. Line ranges: midpoint shown as reference only; edges computed against the exact
offered line; raw provider payload required; no invented ranges around integer lines.
**Deliverable:** clean bookmaker data, true prices, exact-line comparisons.
**Status:** ⛔ NOT STARTED.

### Active Step 5 — Decision thresholds policy (old Step 17)
Probability floors, uncertainty ceilings, minimum sample bands, H2H eligibility,
market-consistency checks (hard math failure vs bookmaker-disagreement warnings),
real-odds/value threshold (genuine prices only — synthetic odds never enter).
Re-rendered note: the CURRENT thresholds remain authoritative and in use; this step
documents, tests and locks them. Any future change to them flows only through
Active Step 8's evidence process.
**Deliverable:** complete, tested decision-threshold policy.
**Status:** ⛔ NOT STARTED.

### Active Step 6 — Live integration lock (old Step 20)
Normal prediction flow uses one authoritative configuration end-to-end; displayed
configuration = actual configuration used; complete prediction snapshot saved (feeds
Active Step 1's R2 snapshots). Existing systems (OMEGA, BBAL, GOD, coordinate tuner,
Edge Lab, Backtest, Engine Health) feed the centre; none may independently change live
settings.
**Deliverable:** live predictions driven by one auditable configuration.
**Status:** ⛔ NOT STARTED.

### Active Step 7 — Continuous data, prediction and settlement monitoring (old Step 22)
Data health, prediction health (finite, reconciled, calibrated, drift), settlement
health (pushes, OT scope, official period scores, corrections recorded), configuration
health. Controlled improvement with rollback only through the established approval
process.
**Deliverable:** continuous monitoring, controlled improvement, dependable rollback.
**Status:** ⛔ NOT STARTED.

### Active Step 8 — LEARNER AND BACKTEST UPGRADE (LAST — merges old Steps 8, 10, 11, 12, 16; carries the concepts of old Steps 18, 19, 21 and the chronological backtest)

The original research steps assumed a saved-games archive for backtesting. That
baseline no longer exists, so evaluation is re-rendered as a FORWARD system: it
accumulates its own evidence from future predictions and upgrades the engine only on
proven results.

Core shape (to be designed in detail jointly with the director when this step opens —
"we will still talk about that normally"):

- **Forward evaluation ledger:** every future prediction is snapshotted completely
  (inputs, formula version, configuration, market line/odds provenance — via Active
  Step 1's R2 snapshots) and settled chronologically as real results arrive.
  Prediction frozen before the result exists; no future information ever enters.
- **Chronological out-of-sample research** on that growing verified ledger — the
  concept of the old backtest and replay engine (old 8, 18, 23), run forward instead
  of backward: L5/L10/L15/L20 window comparison (old 10, all derived from one verified
  L20 history), scoring-vs-conceding weight research (old 11), H2H as a separate
  candidate feature (old 12), and Minimum Edge Threshold research (old 16) — the
  current thresholds stay in use until research proves a better setting.
- **Champion/challenger selection (concept of old 19):** one champion + challengers +
  fallback per league-market scope, validated on later forward data, with human
  approval for activation and rollback targets; no learner may overwrite silently.
- **One central learning architecture (concept of old 19/20):** all systems feed one
  auditable pipeline; independent promotion is impossible.
- **Research made visible (concept of old 21):** the Learner/Backtest/Edge Lab/Engine
  Health screens eventually show per-league evidence, champion status and NO PLAY
  reasons — redesigned only when the architecture exists.

**Deliverable:** the perfect learner and backtest — a forward evaluation architecture
that upgrades future predictions only on proven chronological evidence.
**Status:** ⛔ NOT STARTED — deliberately LAST; detailed design to be agreed with the
director when opened.

---

## Active status table (update after every step)

| # | Step | Old # | Status | Evidence |
|---|---|---|---|---|
| 1 | Durable R2 research archive (+ Decision 7 prediction snapshots) | 6 | 🟡 IN PROGRESS (r2sync partial; full migration + snapshots outstanding) | 21/21 r2sync tests, CI green |
| 2 | Score distribution & probability model | 13 | ⛔ NOT STARTED | — |
| 3 | Connected market invariants | 14 | ⛔ NOT STARTED | — |
| 4 | Bookmaker lines/prices cleanup | 15 | ⛔ NOT STARTED | — |
| 5 | Decision thresholds policy (current thresholds stay) | 17 | ⛔ NOT STARTED | — |
| 6 | Live integration lock | 20 | ⛔ NOT STARTED | — |
| 7 | Continuous monitoring | 22 | ⛔ NOT STARTED | — |
| 8 | Learner & backtest upgrade (LAST — forward evaluation) | 8+10+11+12+16 (+18/19/21/23 concepts) | ⛔ NOT STARTED | — |

## The governing rules (unchanged)

1. The score model is independent: Team A and Team B predicted from verified historical
   points scored and conceded; bookmaker lines are for comparison, edge and settlement
   research — never hidden inputs.
2. Every market must reconcile; unavailable period data means the market is marked
   unavailable, never invented.
3. The learner must prove its decisions through chronological research and later
   validation; impressive in-sample results approve nothing. With the historical
   backtest archive gone, validation evidence is accumulated FORWARD from settled
   future predictions (Active Step 8).
4. Every league and market carries its own evidence status within the master scope.
5. The live engine uses one authoritative configuration; every prediction is reproducible
   from its saved inputs, formula version, configuration and market snapshot.

Final calibration: 100% perfect predictions cannot be guaranteed. 100% mathematical
consistency, no fabricated data, no hidden inputs, no future-data leakage, and no
promotion without independent evidence CAN be guaranteed — and will be enforced.

## Superseded amendment (historical record)

The 2026-12-11 execution-order amendment ("chronological backtest runs last as
Step 23") is superseded by the 2026-12-12 re-render above: the historical backtest
cannot run on the empty data baseline, and its concept now lives inside Active Step 8
as forward evaluation.
