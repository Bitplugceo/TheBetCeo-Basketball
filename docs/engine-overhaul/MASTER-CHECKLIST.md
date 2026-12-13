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

**Closed (completed work — archived in `PHASE-1-CLOSED-RECORD.md`, no further work):**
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

**Result:** the remaining work is re-rendered as the 7 active steps below. Old Steps
8, 10, 11, 12 and 16 — together with the concepts of old Steps 18, 19, 21 and the
chronological backtest (old 23) — are combined into the LAST step: the learner and
backtest upgrade. That step is about how future predictions are evaluated and upgraded
after being backtested, and its detailed design will be agreed with the director
normally when the step opens.

---

## CLOSED PHASE 1 (record moved)

Old Steps 1–5 are CLOSED and archived verbatim in
[`PHASE-1-CLOSED-RECORD.md`](PHASE-1-CLOSED-RECORD.md) — all Phase 1 work is
committed to main. Final statuses: Step 1 ✅ COMPLETE; Step 2 🟢 OWNER ACCEPTED;
Step 3 ✅ COMPLETE (director acceptance 2026-12-11); Step 4 🟢 OWNER ACCEPTED
(with the recorded caveat that live iPhone Type D verification remains NOT RUN);
Step 5 🟡 DELIVERED — AWAITING OWNER ACCEPTANCE (`BB-SETTLEMENT-REGISTRY-V1`,
commit `f10f189`). No further Phase 1 work.

---

## ACTIVE ROADMAP (re-rendered 2026-12-12)

### DIRECTOR ORDER RECORD — input contract reduced to Last-10 (L15/L20 retired)

Recorded 2026-12-12 at the director's explicit instruction: "Let's make it last 5 and
last 10 alone... It will be the entire thing even labels."

Authorized scope, exactly as directed:

1. The entire system converts from L20 to L10 — identifiers, labels, validators,
   canonical history, worker cache gate, venue selection, parsers, store, tests.
2. Live predictions use the L5 window alone for output (unchanged approved formula);
   L10 is the verified input contract and window size. L10/L15/L20 are never blended
   into live output.
3. L5 and L10 are kept as separate averages for study; L15 and L20 are retired
   everywhere. The learner (Active Step 7) will later choose the best window from
   accumulated settled picks.
4. H2H stays Last 5. The BB-HIST-LAST20-V1 store markers (`BB-HIST-LAST20-V1`,
   `bb-last20-v1`, `BB_LAST20_V1`) are intentionally unchanged for data compatibility.

### DIRECTOR AUTHORIZATION RECORD — venue (home/away) ledger design choice (review Issue 5)

Recorded 2026-12-12 at the director's explicit instruction (quoted from the director's
written order during the Last-20 review): "That issue 5 is intentional so leave it
alone. Just add the locked notes straight. And mark it as design choice so another
model won't flag it as an issue again."

Authorization scope, exactly as directed:

First written order (2026-12-12): "That issue 5 is intentional so leave it
alone. Just add the locked notes straight. And mark it as design choice so another
model won't flag it as an issue again."

Director refinement, same day (answers the surfaced non-ESPN venue question):
"For the cross season — it should only do that if there are no more games for
the current season."

Final authorized venue design (all provider paths):

1. Venue (home/away) ledger rows are **current-season-first**: the newest
   current-season games for that venue side fill the sample first, up to 10.
2. **Previous-season rows pad the sample ONLY when the current season cannot
   supply 10 venue games** for that side (no more current-season games available).
3. On the ESPN path this falls out of the newest-first sort over all scanned
   seasons (`fetchScheduleCore`, `_venueCompleteSummaries`,
   `[AUDIT-LOCKED #180]` in `index.html`).
4. On the SofaScore path this is implemented explicitly (`ssBuildTeamHistory`,
   `bbVenueRowsCurrentFirst`): current-season venue games first, then
   previous-season padding only when short. When the fixture season identity is
   unknown the path fails closed (no padding).
5. Euro/KBL provider paths already load primary + previous seasons and build
   venue rows newest-first over them, which conforms to the same rule.
6. This is a **recorded design choice, not a defect**. Future auditors/AI models
   must not re-flag it as an issue.

Binding constraints that come with the authorization:

1. Venue rows remain **descriptive metadata**. No venue-based prediction adjustment
   is authorized; any venue feature stays subject to the approved evidence process
   and explicit director authorization.
2. Cross-season venue rows must **never bypass the strict current-season overall
   L10 requirement** — the overall window and its gates are unchanged.
3. Any change to this design requires a new director revision request.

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

### DIRECTOR ORDER RECORD — simulation roadmap step retired (2026-12-13)

Recorded at the director's explicit instruction ("delete step 2 also then renumber the
list"): the roadmap's Active Step 2 (Score distribution and probability model, old
Step 13) is deleted, together with `STEP-2-SIMULATION-AUDIT.md`. The live engine's
existing paired-score simulation stays exactly as shipped — this order changes no live
model behaviour. The step's outstanding verification concerns (executable simulation
invariant tests; probability calibration once the Decision 7 archive has accumulated
settled picks) fold into the learner and backtest step (now Active Step 7). Active
Steps 3–8 were renumbered 2–7. The old Phase 1 `STEP-2-*` records are closed history
and are untouched.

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
**Status:** 🟡 IN PROGRESS — **updated 2026-12-12 (BB-ARCHIVE-V1 shipped):** the
browser-side R2 writer is restored in `index.html` (block `BB-ARCHIVE-V1`, replacing the
retired `BB-HIST-R2SYNC-V1`), pushed through the existing `/hist-sync/v1/` Worker
endpoints (kinds: ledger, repair, picks, samples). Shipped and test-verified
(`tests/run-archive-tests.js`, 31/31):
- **Decision 7 gate:** every accepted non-shadow pick is stored as a full reproducible
  snapshot (schema `bb-archive-pick-v1`) with its complete config, event identity and the
  **exact ordered game identities** of every input window (L5/L10 overall + venue rows,
  H2H gate rows — eventId, date, competitionId, seasonId, venue side, scores). Queued
  picks (cap 400) are pushed to R2 as `samples`, read back, and canonical-checksum
  compared before `archive.status` moves from `preview` to `r2_verified`; a tampered or
  missing read-back keeps the queue and retry (boot + every 10 minutes).
- **Tracker backup** (`picks` kind) and **device game-index ledger backup** (`ledger`
  kind) auto-push with fingerprint idempotency over stable content (no wall-clock
  fields), debounced/scheduled from `saveTrackedPicks`.
- Pushes retry transient failures (502/503/504/429) only; `maintenance_*` blocks and 4xx
  rejections fail closed without retries; gzip for bodies over 60 KB.
**Still outstanding (honest gaps):** the remaining archive categories below (raw
fixtures, historical lines/odds, experiment configs, backtest results,
champion/challenger configs, approval/rollback history) still have no writer, and the
live contents of the `thebetceobrain` bucket have not yet been verified from this repo
(§5 of `STEP-1-GAP-REPORT.md`). The full archive migration remains outstanding.

### Active Step 2 — Make every supported market come from the same underlying score model (old Step 14)
FT = A+B; team totals from the same team distributions; margin/handicap/winner from the
same margin distribution; 1H = Q1+Q2, 2H = Q3+Q4, FT = 1H+2H; quarters from actual
period data (never FT/4); highest/lowest quarter from simulated quarters; per-market OT
scope per the Step 5 settlement registry. Final arithmetic invariants after all
transformations — violations → invalid / NO PLAY.
**Deliverable:** one connected market calculation engine with final invariants.
**Status:** ⛔ NOT STARTED.

### Active Step 3 — Clean up bookmaker lines, odds and market comparisons (old Step 15)
Separate records for bookmaker, fixture, market, selection, actual line, actual price,
timestamps, source, selection ID, estimated-line and verified-price flags. Estimated
lines never get fabricated odds. Team-total centres imply a split — compared, never
copied. Line ranges: midpoint shown as reference only; edges computed against the exact
offered line; raw provider payload required; no invented ranges around integer lines.
**Deliverable:** clean bookmaker data, true prices, exact-line comparisons.
**Status:** ⛔ NOT STARTED.

### Active Step 4 — Decision thresholds policy (old Step 17)
Probability floors, uncertainty ceilings, minimum sample bands, H2H eligibility,
market-consistency checks (hard math failure vs bookmaker-disagreement warnings),
real-odds/value threshold (genuine prices only — synthetic odds never enter).
Re-rendered note: the CURRENT thresholds remain authoritative and in use; this step
documents, tests and locks them. Any future change to them flows only through
Active Step 7's evidence process.
**Deliverable:** complete, tested decision-threshold policy.
**Status:** ⛔ NOT STARTED.

### Active Step 5 — Live integration lock (old Step 20)
Normal prediction flow uses one authoritative configuration end-to-end; displayed
configuration = actual configuration used; complete prediction snapshot saved (feeds
Active Step 1's R2 snapshots). Existing systems (OMEGA, BBAL, GOD, coordinate tuner,
Edge Lab, Backtest, Engine Health) feed the centre; none may independently change live
settings.
**Deliverable:** live predictions driven by one auditable configuration.
**Status:** ⛔ NOT STARTED.

### Active Step 6 — Continuous data, prediction and settlement monitoring (old Step 22)
Data health, prediction health (finite, reconciled, calibrated, drift), settlement
health (pushes, OT scope, official period scores, corrections recorded), configuration
health. Controlled improvement with rollback only through the established approval
process.
**Deliverable:** continuous monitoring, controlled improvement, dependable rollback.
**Status:** ⛔ NOT STARTED.

### Active Step 7 — LEARNER AND BACKTEST UPGRADE (LAST — merges old Steps 8, 10, 11, 12, 16; carries the concepts of old Steps 18, 19, 21 and the chronological backtest)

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
  of backward: L5/L10 window comparison (old 10, both derived from one verified L10
  history; L15/L20 retired by director order 2026-12-12 — live predictions run on L5
  alone, L5 and L10 are kept as separate study averages), scoring-vs-conceding weight
  research (old 11), H2H as a separate candidate feature (old 12), and Minimum Edge
  Threshold research (old 16) — the current thresholds stay in use until research
  proves a better setting.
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
| 1 | Durable R2 research archive (+ Decision 7 prediction snapshots) | 6 | 🟡 IN PROGRESS (browser-side R2 writer + Decision 7 read-back gate shipped in `BB-ARCHIVE-V1`; overflow-protected queue, configs archive and live R2 round-trip probe shipped 2026-12-13; remaining: backtest-result/champion-challenger/approval-history writers — those subsystems do not exist yet — and director-run live verification via the AFDB "R2 Round-Trip" button; see STEP-1-GAP-REPORT.md) | STEP-1-GAP-REPORT.md (2026-12-13) |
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
   future predictions (Active Step 7).
4. Every league and market carries its own evidence status within the master scope.
5. The live engine uses one authoritative configuration; every prediction is reproducible
   from its saved inputs, formula version, configuration and market snapshot.

Final calibration: 100% perfect predictions cannot be guaranteed. 100% mathematical
consistency, no fabricated data, no hidden inputs, no future-data leakage, and no
promotion without independent evidence CAN be guaranteed — and will be enforced.

## Superseded amendment (historical record)

The 2026-12-11 execution-order amendment ("chronological backtest runs last as
Step 23") is superseded by the 2026-12-12 re-render above: the historical backtest
cannot run on the empty data baseline, and its concept now lives inside Active Step 7
as forward evaluation.
