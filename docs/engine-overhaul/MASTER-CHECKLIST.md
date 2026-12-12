# BASKETBALL ENGINE — MASTER CHECKLIST (23 STEPS)

This document is the permanent execution record for the complete engine overhaul.
It is the single source of truth for what is done, what is in progress, and what must
never be started early. Update the status table at the end of every step.

- Repository: `Bitplugceo/TheBetCeo-Basketball`
- Objective: one connected basketball prediction engine that learns from verified
  historical scores, predicts every supported market from consistent calculations,
  discovers the best settings through genuine backtesting, and qualifies predictions
  with validated thresholds. One engine covering all 305 leagues — not 305 engines.
- Evidence discipline: **Confirmed** (static audit / executed verification) vs
  **Target design** vs **Not verified yet**. Never present one as another.

## Execution rules (binding)

1. **Sequential, no skipping.** Steps are executed strictly in order 1 → 23. A step
   must not begin before the previous step is finished and accepted.
2. **Finish permanently.** Once a step is started it must be completed permanently —
   including director review and acceptance — before the next step begins. Reopening
   a completed step requires a new director revision request.
3. **Step authorization.** Each step (and each revision within it) requires explicit
   director authorization. No step may self-authorize the next one.
4. **No silent re-scoping.** The 305 selectable leagues are the permanent master scope.
   No league is silently added, removed, or replaced.
5. **No fabricated data, no hidden inputs, no future leakage.** Every prediction must
   be reproducible from its saved inputs, formula version, configuration and market
   snapshot. Unverified data stays unverified. NO PLAY is honest.
6. **One authoritative configuration.** No independent learner (OMEGA, BBAL, GOD,
   coordinate tuner) may quietly overwrite an approved champion configuration.

## Standing requirements carried across steps

### R1 — Prediction-history repair job (director requirement, executes in Step 4)

For **every saved prediction snapshot**:

- Refetch / derive the participating teams' last **20 eligible completed games** as of
  that prediction's cutoff (strictly before it, completion-timestamp proven).
- Store the reconstruction with the ordered canonical game IDs and exact record versions
  so **L5, L10, L15 and L20** are all derivable from the same ordered history
  (nested windows: L5 = first 5, L10 = first 10, L15 = first 15, L20 = first 20).
- If fewer than 20 eligible games exist, store the honest available count. Never fabricate.
- History retrieved AFTER the original prediction was made is labelled
  `COUNTERFACTUAL_RECONSTRUCTION` and never presented as data the engine possessed
  at prediction time.
- The Step 3 ledger (`bb-hist-ledger-v1`, `reconstructAsOf`, nested `deriveWindows`)
  already provides the mechanism; Step 4 must populate it with verified, repaired data
  and run the repair job over all stored predictions.

### R2 — Backtest at the end

The full chronological backtest (Step 18) runs only after the ledger (Step 3/4),
settlement rules (Step 5), durable storage (Step 6), score-only model (Step 7–9),
window/blend/H2H research (Steps 10–12) and probability/market model (Steps 13–14)
are complete. No threshold tuning (Steps 16–17) before the replay foundation is ready.

---

## PHASE 1 — ESTABLISH THE FOUNDATION

### Step 1 — Freeze the current engine and protect everything that works
Save main engine + worker source, league/market inventory, prediction and learning
configurations, historical score and quarter-score records, model configurations, active
thresholds, market calculations and settlement rules; preserve the unified simulation;
freeze automatic model/threshold promotion.
**Deliverable:** protected baseline and rollback package.
**Status:** ✅ COMPLETE — recoverable tag `pre-engine-overhaul-step-1-20261210T083932Z`,
freeze gate `OF-1` (`index.html`, `ENABLED = true`), export block shipped; confirmed
intact at every Step 3 revision (0 deleted lines vs baseline).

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
(director-authorized A+C)". Suite now 340/340. Remaining honest limitations: real-browser
IndexedDB behaviour NOT VERIFIED (Node fake-IDB tests only); no competition→league
crosswalk; team alias tables need real provider data.

### Step 4 — Retrieve, repair and verify the historical records
Retrieve available history for all supplied leagues; check duplicates, missing games,
team-name/ID mismatches, competition assignment, season boundaries; verify final and
quarter scores separately; identify OT games, missing regulation/OT separation,
suspicious dates, provider corrections; preserve originals with correction reason.
Data statuses: VERIFIED / CORRECTED / UNVERIFIED / UNRECOVERABLE.
**Includes requirement R1 (prediction-history repair job: refetch last 20 per team for
every saved prediction so L5/L10/L15/L20 all work).**
Coverage reports by league, season, team, window, market, period availability.
**Deliverable:** verified and repairable historical database with coverage reports.
**Status:** 🔶 IN PROGRESS — R1 enablement (evidence-based verification) delivered
directly on `main` after rev 1 + Part C close-out. Director requirement R1 implemented
(`BB-HIST-REPAIR-V1` block in `index.html`): for every saved prediction, each team's
latest 20 eligible completed games strictly before the prediction cutoff are re-derived
from the verified historical archive and stored as an L20 snapshot from which
L5/L10/L15/L20 all derive (nested windows, one ordered history, via the Step 3 ledger's
strict as-of machinery, append-only revisions, idempotent reruns). Data statuses
VERIFIED / CORRECTED / UNVERIFIED / UNRECOVERABLE are recalculated honestly; coverage
reports by league/team/window/status. **R1 enablement:** the PROVIDER_OBSERVED gap is
closed — backfilled games can now reach the windows through an explicit, auditable
evidence-verification path (`ledger.verifyFromEvidence` under the rule
`internally-consistent-provider-evidence`, full audit object, supersede on any later
score change, bulk pass via `BB-HIST-EVIDENCE-V1`, backfill `maxPage` option), never by
fabricating completion timestamps or scores. Part C close-out delivered: source wiring
(tracker + learner stores, read-only), cutoff provenance, verification checks
(C4), precise snapshot statuses, counterfactual `knownAtPrediction` views, extended
coverage reports, resumable/rate-limited/idempotent backfill with raw-response
preservation, owner-side export command. 66/66 Step 4 tests + 340/340 Step 3 (after
the director-authorized A+C eligibility rule) + 77/77 Step 2 + 17/17 Part D + 44/44
Part B + 59/59 Part C, local and CI. Honest open items: production-browser execution
NOT VERIFIED; real-network backfill NOT VERIFIED (sandbox has no network); real-run
counts awaiting the owner's export file; competition→league crosswalk still absent.
NOT complete — **DELIVERED — AWAITING OWNER ACCEPTANCE**; Steps 5–23 NOT STARTED.
Console-less owner enablement: the `BB-HIST-PIPELINE-V1` block (2026-12-11) gives the
owner a one-tap 🧰 badge in the tracker header that runs the whole pipeline
(wire → backfill from ledger-derived SofaScore team aliases → evidence verify →
repair → verify → export), exports the report, and bulk-deletes SofaScore
manual-JSON predictions (inputSource "sofascore") through the tracker's own
deletion machinery with a prior backup. Director zero-tap order (2026-12-11): the
pipeline now auto-starts on page open (30-min throttle), SofaScore manual-JSON
predictions are auto-deleted (backup kept) before each run, and a fixed top progress
bar shows "Repairing… X / Y (Z to go)" via the repair job's new onProgress callback
with chunked, phone-friendly driving — 22/22 pipeline tests + 67/67 Step 4 + all
suites green. Honest limit: iOS Safari suspends closed pages, so true 24/7
background operation would need a Worker-side scheduled fetch (not built yet).

### Step 5 — Establish the actual market and settlement rules for every league
Full-game, half, quarter and derived markets; per-league/season verification of period
structure, OT scope per market, half/quarter availability; bookmaker-offered ≠
model-validated (shadow forecasts only when required data exists). Explicit per-market
OT scope: regulation-only vs regulation+OT; never mixed.
**Deliverable:** league-season-market eligibility and settlement registry.
**Status:** 🟡 DELIVERED — AWAITING OWNER ACCEPTANCE (`BB-SETTLEMENT-REGISTRY-V1` shipped in `index.html`: 17-market catalog, fail-closed `bbSettlementRuleForMarket`, model OT scope REGULATION_ONLY for every market, official scope UNVERIFIED until verified overrides exist; generated registry `STEP-5-SETTLEMENT-REGISTRY.json`, 256 leagues × 17 markets = 4,352 rules; `tests/run-step5-tests.js` 28/28 + dedicated CI workflow).

### Step 6 — Move the complete historical research archive into durable R2 storage
Raw fixtures/scores, verified scores, quarter + reg/OT data, historical lines and
genuine odds, prediction snapshots, model calculations, experiment configs, backtest
results, settlements, threshold experiments, champion/challenger configs, approval and
rollback history. Every record: schema version, unique ID, source, retrieval timestamp,
competition/season, fixture ID, checksum, correction lineage. Append-only. Server-side
scheduled orchestration with durable queues, retries, idempotency.
**Deliverable:** one durable historical and research archive; browser becomes a cache.
**Status:** ⛔ NOT STARTED.

## PHASE 2 — BUILD THE PREDICTION MATHEMATICS

### Step 7 — Remove everything that is not part of the agreed prediction foundation
Score-only model: verified points scored/conceded by both teams, selected window,
tested blend, H2H only as separate validated candidate. REMOVE from champion
calculation: venue advantage, home bonuses, home/away form or splits, injuries, pace,
offensive/defensive/net rating, arbitrary recency weighting, outlier trimming.
Team A/B identity kept only for matching and market labels — never the predicted score.
**Deliverable:** clean feature-input policy enforced across live, learning, backtest.
**Status:** ⛔ NOT STARTED.

### Step 8 — Build one historical replay engine
Mode A: historical reproduction (requires original inputs; else unrecoverable, labelled).
Mode B: counterfactual research (never labelled as actual old predictions). Strict
chronological procedure; cutoff-verified histories; only pre-cutoff bookmaker quotes;
prediction frozen before result reveal. No future information ever enters.
**Deliverable:** one chronological replay system used by every experiment.
**Status:** ⛔ NOT STARTED (Step 3's `reconstructAsOf` is the foundation).

### Step 9 — Build the basic score prediction formula
A_est = w·A_scored_avg + (1−w)·B_allowed_avg; B_est = w·B_scored_avg + (1−w)·A_allowed_avg.
Baseline w = 0.5. Total = A+B; margin = A−B derived from the same projections.
Challengers must beat this baseline with real evidence.
**Deliverable:** canonical score formula + working baseline prediction.
**Status:** ⛔ NOT STARTED.

### Step 10 — Research the L5, L10, L15 and L20 history windows
Same eligible target fixtures for all four windows; equal weighting within window;
honest sample sizes; compare team-score, total, margin errors and O/U vs genuine lines.
**Deliverable:** window comparison results by league and supported market.
**Status:** ⛔ NOT STARTED.

### Step 11 — Research the scoring-versus-conceding weights
Candidate blends 30/70 → 70/30; per league-market scope; bounded, recorded search;
validated on later data; explicit INSUFFICIENT EVIDENCE where applicable.
**Deliverable:** validated blend research.
**Status:** ⛔ NOT STARTED.

### Step 12 — Test H2H as a separate prediction feature
Verified meetings only, same competition preferred, five most recent eligible in 24
months to start, ≥ 3 meetings required, no venue split, blend weights 0–40% (0% = base).
Must prove stable improvement or stay out.
**Deliverable:** evidence-based H2H decision.
**Status:** ⛔ NOT STARTED.

## PHASE 3 — CONNECTED PREDICTION SYSTEM

### Step 13 — Build the score distribution and probability model
Paired Team A/B simulation (never independent contradictory samples); total, margin,
winner from the same pairs; uncertainty from verified historical errors; calibration
measured (Brier, log loss, reliability, interval coverage/width). Edge size ≠ probability.
**Deliverable:** tested paired-score distribution with calibrated probabilities.
**Status:** ⛔ NOT STARTED.

### Step 14 — Make every supported market come from the same underlying score model
FT = A+B; team totals from the same team distributions; margin/handicap/winner from the
same margin distribution; 1H = Q1+Q2, 2H = Q3+Q4, FT = 1H+2H; quarters from actual
period data (never FT/4); highest/lowest quarter from simulated quarters; per-market OT
scope. Final arithmetic invariants after all transformations — violations → invalid /
NO PLAY.
**Deliverable:** one connected market calculation engine with final invariants.
**Status:** ⛔ NOT STARTED.

## PHASE 4 — BOOKMAKER MARKETS

### Step 15 — Clean up bookmaker lines, odds and market comparisons
Separate records for bookmaker, fixture, market, selection, actual line, actual price,
timestamps, source, selection ID, estimated-line and verified-price flags. Estimated
lines never get fabricated odds. Team-total centres imply a split — compared, never
copied. Line ranges: midpoint shown as reference only; edges computed against the exact
offered line; raw provider payload required; no invented ranges around integer lines.
**Deliverable:** clean bookmaker data, true prices, exact-line comparisons.
**Status:** ⛔ NOT STARTED.

## PHASE 5 — THRESHOLDS

### Step 16 — Research and optimise the Minimum Edge Threshold per league and market
Signed edge = projection − exact line. Candidate grid 1.0–10.0 points. Descriptive edge
bands are labels, not probabilities. Separate research per market type and league; Over
and Under examined separately; full experiment loop including losses, pushes and NO
PLAYs; validated on later data.
**Deliverable:** tested threshold per sufficiently supported scope, else NOT VALIDATED.
**Status:** ⛔ NOT STARTED.

### Step 17 — Research the other decision thresholds
Probability floors (52.5–70%), uncertainty ceilings, minimum sample bands (evidence
descriptions, not proof), H2H eligibility (≥ 3 meetings), market-consistency checks
(hard math failure vs bookmaker-disagreement warnings), real-odds/value threshold
(genuine prices only — synthetic odds never enter).
**Deliverable:** complete, tested decision-threshold policy.
**Status:** ⛔ NOT STARTED.

## PHASE 6 — PROVE IT WORKS

### Step 18 — Run full chronological backtesting across the 305 leagues
Per fixture: eligible pre-cutoff histories, candidate formula, all supported markets,
probabilities/uncertainty, genuine timestamped lines, prediction saved before reveal,
settlement. Three periods: development / validation / untouched final test. Metrics:
MAE/RMSE/bias, O/U hit rate + pushes, Brier + log loss, interval coverage, ROI only
with genuine odds, stability by league/season/team/range. Identical fixtures across
candidates; paired statistics acknowledging repeated teams.
**Deliverable:** complete chronological backtest report.
**Status:** ⛔ NOT STARTED (see standing requirement R2).

### Step 19 — Select the champion settings for each league and market
One champion + challengers + defined fallback + validation status per scope
(League → Market → Champion). Fallback hierarchy: validated league-market → league →
demonstrated-transfer family → simple baseline (marked unvalidated) → NO PLAY when
data missing. Full champion records with rollback target. Human approval required for
activation; OMEGA/BBAL/GOD/tuner may not overwrite.
**Deliverable:** auditable champion/challenger registry.
**Status:** ⛔ NOT STARTED.

## PHASE 7 — CONSOLIDATE AND INTEGRATE

### Step 20 — Consolidate all learning systems into one central research architecture
Central pipeline: Historical Data Ledger → Chronological Replay Engine → Experiment
Engine → Independent Validation Gate → Champion/Challenger Registry → Live Prediction
Engine, with Edge Lab and Engine Health against the same records. Existing systems
(OMEGA, BBAL, GOD, coordinate tuner, Edge Lab, Backtest, Engine Health) feed the centre;
none may independently change live settings.
**Deliverable:** one central, auditable learning and configuration architecture.
**Status:** ⛔ NOT STARTED.

### Step 21 — Integrate the finished model into the live prediction process
Normal prediction flow uses the approved league-market configuration end-to-end;
displayed configuration = actual configuration used; complete prediction snapshot saved.
**Deliverable:** live predictions driven by the approved champion registry.
**Status:** ⛔ NOT STARTED.

### Step 22 — Redesign the Learner, Backtest, Edge Lab and Engine Health screens
Research made visible: per-league data and results, champion/challenger status and
reasons, backtest periods and metrics, Edge Lab line/price/edge/threshold/qualification
with explanations, Engine Health monitors. NO PLAY reasons enumerated
(NO_MARKET_LINE … UNSUPPORTED_SETTLEMENT); no-line rows captured for research.
**Deliverable:** one understandable research and monitoring interface.
**Status:** ⛔ NOT STARTED.

## PHASE 8 — MONITOR

### Step 23 — Establish continuous data, prediction and settlement monitoring
Data health, prediction health (finite, reconciled, calibrated, drift), settlement
health (pushes, OT scope, official period scores, corrections recorded), champion
health. Challenger promotion only through the full controlled process with rollback.
**Deliverable:** continuous monitoring, controlled improvement, dependable rollback.
**Status:** ⛔ NOT STARTED.

---

## Status table (update after every step)

| # | Step | Status | Evidence |
|---|---|---|---|
| 1 | Freeze & rollback | ✅ COMPLETE | tag `pre-engine-overhaul-step-1-20261210T083932Z`, gate `OF-1` |
| 2 | 305-league master registry | 🟢 OWNER ACCEPTED (director order 2026-12-12). Evidence: close-out Part D batch 1 `e844ef7`: VERIFIED 86 / CODE-OBSERVED 211 / ASSUMED 8 / UNKNOWN 1; 219 real competitions honestly still non-VERIFIED with documented gaps | `STEP-2-MASTER-REGISTRY.json` + 77/77 + 17/17 Part D tests, CI green |
| 3 | Historical match ledger | 🔶 DELIVERED — AWAITING OWNER ACCEPTANCE (rev 6 + close-out Part B `5d70053`: crosswalk, alias candidates, B3 timestamps report, storage self-test) | 319/319 + 44/44 tests, CI green |
| 4 | Retrieve/repair/verify (+ R1 repair job) | 🟢 OWNER ACCEPTED (director order 2026-12-12) with RECORDED CAVEAT: the live iPhone (Type D) verification of the strict L20 fetch/persist/read-back pipeline remains NOT RUN and unclaimed; all code-level suites green (strict-L20 25, last20 27, l20-core 28, godfather e2e 77, IDB 21+21) | 47/47 + 59/59 tests, CI green; fetch-failure repair commit `a170687` |
| 5 | Market & settlement rules | 🟡 DELIVERED — AWAITING OWNER ACCEPTANCE (`BB-SETTLEMENT-REGISTRY-V1`: 17-market catalog, fail-closed resolver, REGULATION_ONLY model scope, UNVERIFIED official scope; 256×17 = 4,352 rules; 28/28 tests) | `STEP-5-SETTLEMENT-REGISTRY.json` + `tests/run-step5-tests.js`, CI green |
| 6 | Durable R2 research archive | 🔶 IN PROGRESS — director pulled forward: hist ledger + Step 4 repair snapshots now auto-pushed to R2 (`hist/<user>/{ledger,repair}/`, 5 versions retained) after every pipeline run via `BB-HIST-R2SYNC-V1` + Worker `/hist-sync/v1/`; full research-archive migration (Step 6 proper) still outstanding | 21/21 r2sync tests, CI green |
| 7 | Score-only input policy | ⛔ NOT STARTED | — |
| 8 | Chronological replay engine | ⛔ NOT STARTED | — |
| 9 | Baseline score formula (w=0.5) | ⛔ NOT STARTED | — |
| 10 | L5/L10/L15/L20 research | ⛔ NOT STARTED | — |
| 11 | Scoring/conceding blend research | ⛔ NOT STARTED | — |
| 12 | H2H as separate candidate | ⛔ NOT STARTED | — |
| 13 | Paired distribution & probability | ⛔ NOT STARTED | — |
| 14 | Connected market invariants | ⛔ NOT STARTED | — |
| 15 | Bookmaker lines/prices cleanup | ⛔ NOT STARTED | — |
| 16 | Minimum Edge Threshold research | ⛔ NOT STARTED | — |
| 17 | Other decision thresholds | ⛔ NOT STARTED | — |
| 18 | Champion configuration selection | ⛔ NOT STARTED | — |
| 19 | Central learning architecture | ⛔ NOT STARTED | — |
| 20 | Live integration | ⛔ NOT STARTED | — |
| 21 | Research UI redesign | ⛔ NOT STARTED | — |
| 22 | Continuous monitoring | ⛔ NOT STARTED | — |
| 23 | Full chronological backtest (R2) — DIRECTOR ORDER: LAST STEP | ⛔ NOT STARTED | — |

## The five governing rules

1. The score model is independent: Team A and Team B predicted from verified historical
   points scored and conceded; bookmaker lines are for comparison, edge and settlement
   research — never hidden inputs.
2. Every market must reconcile; unavailable period data means the market is marked
   unavailable, never invented.
3. The learner must prove its decisions through chronological research and later
   validation; impressive in-sample results approve nothing.
4. Every league and market carries its own evidence status within the 305-league scope.
5. The live engine uses one authoritative configuration; every prediction is reproducible
   from its saved inputs, formula version, configuration and market snapshot.

Final calibration: 100% perfect predictions cannot be guaranteed. 100% mathematical
consistency, no fabricated data, no hidden inputs, no future-data leakage, and no
promotion without independent evidence CAN be guaranteed — and will be enforced.

## Execution-order amendment (director order, 2026-12-11)

The full chronological backtest (formerly Step 18) is now the LAST step (Step 23).
Everything else — champion selection, central learning architecture, live integration,
research UI redesign and continuous monitoring — must be completed first, so the
backtest validates the finished engine once, at the end, on the verified historical
ledger. No backtest may run before then.
