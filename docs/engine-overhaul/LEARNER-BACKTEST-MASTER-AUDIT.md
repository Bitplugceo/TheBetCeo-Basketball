# Learner & Backtest Master Audit and Rebuild Record

Date: 2026-12-14
Branch: `claude/nifty-hopper-xuqfm5`
Scope: every learning, tuning, calibration, backtest and post-game-review path in `index.html` and `new-worker.js`. Two inputs: the earlier model's analysis (the `index-fixed.zip` / `new-worker-fixed.zip` review) and the director's request to make every config, blend, grade and edge threshold discoverable from evidence instead of guessed.

This document has four jobs:

0. **Second pass, 2026-12-14:** the owner's answers, the Durable Object limit email, live Last-10, the promotion path and shadow slates are in **§11**.
1. Check every claim in the earlier analysis against the code as it stands in this repository (§2).
2. List every additional finding, numbered so each can be reviewed and ticked off one at a time (§3, §4, §5).
3. Answer the director's direct questions plainly (§1).
4. Record exactly what was built and changed in this pass, what it may and may not do, how it is tested, and what is still open (§6–§10).

Line numbers refer to `index.html` at the commit this file was added in. They drift with every edit, so search for the quoted symbol if a number no longer matches.

---

## 0. Executive summary (read this first)

**The short version.** The engine has six separate things that "learn" (§3.1). None of them shares a data model, a validation method or a promotion rule with the others. One of them was quietly changing live picks with no multiple-testing control (the bbBr "brain veto"). That one is now shadow-only. The main learner store (BBAL) only receives a row when someone opens the app and runs a prediction by hand. That means:

- there is no learning while the app is closed;
- there is no data at all for leagues or markets nobody clicks;
- NO PLAY rows without a line are thrown away, so the engine can never learn whether its NO PLAY decisions were right.

The Last-10 "repair" (v1) could leak the result of the very game being predicted, mixed periods, and could not tell the two teams apart. It has been rewritten (v2).

**What was built in this pass.**

- **One Evidence Engine** (`shared/bb-evidence-engine.js`). The same code runs in three places: in the browser (inside a background Web Worker), in Node (a GitHub Actions job every 6 hours, so it works with the app closed), and in the test suite. It:
  - grades every stored prediction VERIFIED / PARTIAL / QUARANTINED / UNREPAIRABLE;
  - rebuilds the point-in-time Last-10 window;
  - replays candidate settings against the exact stored predictions;
  - splits data chronologically by game;
  - corrects for testing many settings at once;
  - assigns every candidate change a state (RESEARCH → PROMISING → VALIDATED → CANARY → CHAMPION / REJECTED / ROLLED_BACK).
- **Update 2026-12-14 (second pass):** after the owner's go-ahead, proven settings now go live through CANARY (20% of games) → CHAMPION with automatic rollback. §11.4 has the details; everything else in the report stays research only.
- **Report storage**: a new Worker route `/evidence/v1/report` stores the report in R2, keeping the latest plus full history.
- **Learning card**: the Tracker → Analytics/Configs panel now shows a "Learning Evidence" card with coverage, experiments, calibration/grades, the NO PLAY lab, shadow veto, replay parity, teams struggling and the hard gates.
- **Repair v2**: Last-10 point-in-time, period-correct, team-correct, refuses ambiguous identities.
- **bbBr veto** moved to SHADOW. It is still computed and stored on every pick (`bbBrShadowVeto`) so its value can be measured, but it no longer removes live picks.
- **Tests**: 114 new checks (88 engine, 26 learner fixes). They plant real effects and confirm they are found, and plant pure noise and confirm it is never promoted.

**What could not be done from this container, and why.**

- The real R2 data could not be read, so the "2,000 settled games" count could not be verified. The engine counts it for you (unique games, not market rows) on its first run.
- The scheduled job needs one GitHub secret, `BB_ENGINE_USER`. Until it is added, the job exits cleanly and says "not configured".
- The Worker deploys only on push to `main`. The new route goes live only when this branch is merged.

**Owner decisions needed** are listed in §9. The biggest one: whether the *live* projection should switch from L5 to L10 now (a standing director order says live = L5) or only once the evidence engine validates L10 for each league.

---

## 1. Direct answers to the director's questions

### 1.1 "I have over 2,000 settled games. Is that enough?"

It depends what you want to learn. The honest answer is **enough for some global questions, far too little for per-league-per-market settings.**

The quantity that matters is **independent games per scope**, not market rows. One game produces up to 13 total markets (FT, H1, H2, Q1–Q4, team A/B, H1 team A/B, Q1 team A/B), and their outcomes are strongly correlated: if FT goes over, H2 and team totals usually do too. 2,000 games × 13 markets is not 26,000 independent tests. It behaves like roughly 2,000–4,000 effective samples. The engine therefore counts and resamples **by game** (event-clustered bootstrap), never by row.

What sample size buys (two-sided, 80% power, α = 0.05; standard binomial and normal approximations):

| Question | Effect you're trying to detect | Independent games needed in that scope |
|---|---|---|
| Is the hit rate above 52.4% (−110 break-even)? | true 55% vs 52.4% | ~1,400 |
| Is the hit rate above 52.4%? | true 57% vs 52.4% | ~450 |
| Does setting X lower MAE by 0.5 pt (FT total SD ≈ 17)? | Δ = 0.5 pt, paired | ~600–900 (paired designs are cheaper) |
| Does setting X lower MAE by 0.2 pt? | Δ = 0.2 pt | ~4,000+ |
| Is the edge threshold 7 better than 6 (ROI)? | ±3% ROI | ~2,000+ per league |
| Calibration: is the 70% bucket actually 70%? | ±4% | ~500 picks in that bucket |

The engine uses three tiers (`TIERS` in the engine), counted in unique settled games per scope:

- **60 games** (research): below this an experiment isn't run at all (`INSUFFICIENT_EVIDENCE`).
- **150 games** (validation): the minimum for a VALIDATED verdict. This is enforced in both the projection and threshold experiments: a scope that passes every statistical test with fewer games stays PROMISING, and the report says why.
- **240 games** (promotion): the coverage matrix labels a scope `PROMOTION_READY`. This is the size the director should expect before authorising a CANARY.

These are floors, not guarantees. Above them, a candidate must still pass the significance and forward tests (§7.3).

**Practical consequence.** With 2,000 games spread over many leagues:

- NBA and maybe 2–4 other leagues will have enough evidence for their own FT settings.
- Every experiment runs twice: once on **all leagues pooled** (scope `ALL|<market>`) and once **per league**. A small league that is `INSUFFICIENT_EVIDENCE` on its own should follow the pooled result. Team and team-pair records are shrunk toward the league rate (`shrink(local, n, parent, k)`: the estimate is the league rate nudged toward the team's own record by n/(n+k)). Automatic league→global shrinkage of the *settings themselves* is not built yet (roadmap R-14).
- Quarter markets per league per team will almost never have enough data on their own. They should be learned pooled or per league tier.

**Also important:** after Step 4 was retired (2026-12-12), the local learner DBs were purged (the "zero-data baseline"). If the 2,000 games are in R2 learn-sync, the job reads them. If they exist only in a device's old IndexedDB that was purged, they are gone from the learner's point of view. The first scheduled run prints the exact count (`coverage.uniqueEvents`, `coverage.settledEvents`).

### 1.2 "Can stored Last-5 records be refetched as of the original prediction time to complete Last 10?"

**Scores: yes. Everything else: mostly no.**

- **Scores (team totals, halves, quarters).** These are historical facts that never change once a game is final. Given a stored prediction with its timestamp, the engine can rebuild "the 10 most recent games for team A that had *finished* before that timestamp" from the facts store or the Step 3 ledger. "Finished" is defined conservatively: the recorded completion time; else the observed-finished time; else scheduled start + 3.5 h (`COMPLETION_BOUND_MS`). Repair v2 now does exactly this, and the evidence engine's `pointInTimeWindow` is the reference implementation, tested against late-finishing games, competitions, periods and duplicates.
- **Lines and odds at prediction time.** Cannot be refetched. Bookmakers don't publish historical line snapshots through the APIs this app uses, and SportyBet line fetching has been permanently removed (`BB-NOSBLINES-V1`). The stored line is the only line we will ever have for that prediction. If it is missing, that row can be replayed for projection accuracy but never for edge or ROI.
- **Injuries and lineups at prediction time.** Cannot be reconstructed reliably. "Who was injured on 3 March at 18:00" is not recoverable from end-of-season data. Rows replayed with repaired L10 inputs therefore keep their *stored* injury adjustments. That is why the engine uses **delta replay** (§7.2) instead of rebuilding the whole prediction.
- **Team identity.** Recoverable only when the team name maps to exactly one team in that league. If two teams normalise to the same key (e.g. reserve or women's sides), repair v2 refuses with `AMBIGUOUS_TEAM_IDENTITY` and does not guess.

Each repaired row records its result in `repairedInputs.quality`: COMPLETE_LAST10 when both teams have 10 eligible games; PARTIAL when fewer exist (e.g. early season), with the exact count; or the refusal reason.

### 1.3 "Why is 60% = grade A?"

**In the current code it isn't.** Grades are computed against a fixed reference price (around `index.html:55945`):

```
BB_GRADE_DEFAULT_ODDS = 1.5          → 1/1.5 = 66.7%
breakEven = min(0.65, max(0.45, 0.667)) = 0.65
grade B  ≥ breakEven + gradeBandB (0.02) = 67%
grade A  ≥ breakEven + gradeBandA (0.05) = 70%
```

The result is then capped by `applyD13EceGradeCap` when calibration (ECE) isn't proven. So a 60% pick is grade **C** today.

Neither 60% nor 70% is evidence-based:

- At real totals prices (~1.87–1.95 decimal), break-even is **51.3–53.5%**, not 65%. A *calibrated* 60% at 1.91 has +14.6% EV; a 70% pick at 1.50 has +5% EV. Grade should come from **calibrated probability × actual price** (EV), not probability alone.
- Even then it only means something if the probability is calibrated: when the engine says 60%, the pick must win about 60% of the time. The new calibration lab (§7.6) measures exactly this, per probability bucket: Brier score, log-loss, ECE and the actual hit rate per grade.
- EV-based betting eligibility is **permanently switched off** in `bbRegradeWithPrice`. The price-integrity check is a stub that always fails, by recorded design choice `[AUDIT-LOCKED #141]`. So even when a price exists, no EV is used. The engine's threshold lab separates `ACTUAL_PRICES` from `REFERENCE_PRICE` (−110) results for this reason. A threshold can only reach VALIDATED on actual prices.

What the learner should do (and the engine now measures): grade A means "calibrated probability gives EV ≥ X at the actual price, *and* historically A-grade picks hit at a rate consistent with that". X is learned from the grade table, not typed in.

### 1.4 "Why is NBA FT edge 7+? Why 60/40 vs 20/80 per league?"

**Edge thresholds.** They come from a hand-typed table, `LEAGUE_EDGE_POINT_THRESHOLDS` (`index.html:24766`, 257 leagues). For NBA: FT 6, H1/H2 4.5, team 4.5, quarters 3, and "strong" FT 9.5. The default row is FT 6.5. The "7+" you see in practice comes from those values plus the protected floor.

Crucially, `bbProtectedEdgeFloor` (`:30598`) returns the table value, and tuned values are applied as `max(floor, tuned)`. So **the learner can only ever raise a threshold, never lower it**. If the truth is "NBA FT edges of 4 are already profitable", the current system cannot discover it.

The threshold lab (§7.5) scans 0–12 points per league×market, maximises ROI × coverage on training data, and tests the winner on later validation data with a Bonferroni-corrected interval. It reports the learned threshold next to the current one.

**Blend weights** (recent vs H2H, offense vs defense). `FIXED_BLEND` (`:19478`) is recent 0.65 / H2H 0.35 / off 0.5 / def 0.5. `getDynamicWeights` (`:19445`) reads `teamWeightBase`, clamped to 0.2–0.8. Nothing in the code derives 65/35 from data. The projection experiment (§7.3) varies window (5/10), offense weight, H2H cap and a shrink factor (149 candidates). It finds the best combination per league×market on training data, then must beat the live baseline on held-out data after a multiple-testing correction.

### 1.5 "30% recent / 70% H2H fixing 50 NBA FT losses while keeping the wins"

This is the textbook overfitting trap. With enough knobs you can always find a setting that flips 50 specific past losses. The question is whether it flips *future* losses. The engine guards against it in four ways:

1. **Chronological split.** Settings are chosen on the oldest 60% of games, checked on the next 20%, and confirmed on the most recent 20%. A setting that only fixes the 50 losses it was fitted on fails on games it never saw.
2. **Paired comparison on the same games.** Candidate and baseline are scored on identical rows. "Keeps the wins" is measured directly: wins lost, losses fixed, and net.
3. **Multiple-testing correction.** Testing 149 settings and keeping the best inflates false positives roughly 149×. The engine shortlists 3 on training data and applies Holm's correction across them on validation data.
4. **Forward check.** Even after validation, the newest 20% must show the candidate still improving (at least 20 games, mean paired improvement in the right direction). If it doesn't, the candidate stays PROMISING.
5. **Minimum size.** Fewer than 150 settled games in the scope means PROMISING at best.

If 30/70 is genuinely better for NBA FT, it passes all four, and the report shows it with its confidence interval. If it doesn't, the report says so, which is just as valuable.

### 1.6 "Shadow mode: keep researching NO PLAY and disabled leagues/markets"

Agreed, and partly built:

- **NO PLAY lab** (§7.7). Every stored NO PLAY row that has a line is scored as a counterfactual ("if we had played the side the projection pointed to, would it have won?"). Results are grouped into 11 reason categories (brain veto, threshold, grade, volatility, injury, disabled scope, data quality, identity, settlement, market integrity, line missing). Each category is marked learnable or not: data-quality, identity, settlement, integrity and missing-line blocks are never proposed for unblocking, whatever their counterfactual record.
- **Shadow veto lab.** The bbBr veto is now recorded but not applied. The lab measures whether picks it *would* have vetoed actually lost more than picks it left alone.
- **Gap (owner decision §9.3).** NO PLAY rows *without* a line are dropped at capture and purged by `bbALPurgeNoLineRecords`. Without a line there is no side to score, but the projection can still be scored for accuracy (MAE vs final). Keeping them needs a schema decision.
- **Gap (owner decision §9.4).** Disabled leagues get no shadow data at all, because predictions are only captured when a human runs one. Real shadow research on disabled leagues requires an automatic slate predictor (§10, item R-6).

### 1.7 "Must work 24/7 even with the app closed"

The Cloudflare Worker runs every 5 minutes but has a CPU budget of about 8 ms per tick on the current plan. A bootstrap over 2,000 games × 149 candidates is billions of operations. **It cannot run on the Worker.**

The solution built here:

- A GitHub Actions workflow (`.github/workflows/evidence-engine.yml`) runs every 6 hours (`17 */6 * * *`) and can also be started manually.
- It downloads all learn-sync batches from the Worker, runs the full evidence engine in Node, and uploads the report to R2 through the new `/evidence/v1/report` route.
- The app reads that report on open, so research continues with every device closed.
- The browser also runs the engine locally (2 minutes after boot, then every 30 minutes while visible) and shows whichever report is newer.

### 1.8 "Give the learner maximum power, but only backed by ultra-strong evidence"

That is the design. Power is granted in stages, each with its own gate (§7.8, §7.9):

| State | Live effect | Gate to enter (as coded in `projectionExperiment`, `thresholdExperiment`, `evaluatePromotion`, `canaryMonitor`) |
|---|---|---|
| RESEARCH / INSUFFICIENT_EVIDENCE | none | scope has < 60 games, or the experiment hasn't run |
| PROMISING | none | improved on training and survived part of the checks: not significant after Holm, forward not yet confirming, or < 150 games |
| VALIDATED | none | top-3 training candidates tested on unseen validation; best has ≥ 20 validation games, mean improvement, 95% clustered CI entirely on the improving side, Holm-adjusted p ≤ 0.05; forward period ≥ 20 games and still improving; scope ≥ 150 games. Thresholds additionally need ≥ 90% real prices. |
| CANARY | applied to a small share of picks, compared live | VALIDATED + explicit authorisation (`authorizedForCanary`) + no hard gate failed (§7.9). Recommended: scope `PROMOTION_READY` (≥ 240 games). |
| CHAMPION | full live | canary monitor PASS: ≥ 40 fresh games after promotion, mean paired difference not worse; plus explicit authorisation (`authorizedForChampion`) |
| ROLLED_BACK | reverted | canary or champion monitor: candidate *significantly* worse than the previous champion on fresh games (clustered CI lower bound > 0) |
| REJECTED | none | no candidate improved training, the shortlist failed validation, evidence contradicted it, or a hard gate failed |

REJECTED and ROLLED_BACK are terminal: a new idea has to start again in RESEARCH.

In this pass the engine computes states up to VALIDATED and evaluates CANARY eligibility, but **writes nothing live**. The freeze (`BB_ENGINE_OVERHAUL_FREEZE`, Step 2, OF-1) is a director decision, and the step order in `MASTER-CHECKLIST.md` puts learner promotion last. Wiring CANARY into live settings is item R-1 in §10, and should happen once the first real report shows VALIDATED candidates.

---

## 2. Verification of the earlier analysis, claim by claim

Legend: ✅ confirmed, ⚠️ confirmed with correction or nuance, ❌ not accurate.

| # | Claim | Verdict | Evidence / correction |
|---|---|---|---|
| A1 | The global freeze `BB_ENGINE_OVERHAUL_FREEZE` blocks learner promotion | ⚠️ | True (`index.html:1543–1632`, `ENABLED = true`, about 30 guard pairs). But it is **intentional**: installed by the director in Step 2 (`STEP-2-AUTOMATION-FREEZE.md`, OF-1) to stop flawed learners writing live while the overhaul is in progress. It is not a bug, and it should only be lifted per system, with evidence. |
| A2 | Multiple separate learners (BBAL, OMEGA, bbBr, GOD, old tuner, a disabled legacy page) | ⚠️ | Confirmed, and there is a **sixth live one** the analysis missed: **P10 independent ledger calibration** (`bb-priority-10-independent-prediction-ledger-calibration`, `:107851`). It applies projection corrections before simulation (`:77274`, `:94962`) and is **not** behind the freeze. Unlike bbBr it is well-gated: chronological holdout, BH-FDR at q = 0.05, exact competition+season+model-version scope, `maxAbs` 3 pt, and it blocks direction reversals. After the purge it is in GATHERING state. See §3.1. |
| A3 | Last-10 repair `BB_INPUT_REPAIR_VERSION=1` is untrustworthy | ✅ | All five defects confirmed in code (§3.3). Fixed in v2. |
| A3a | 8-game minimum | ✅ | `BB_INPUT_REPAIR_MIN_GAMES = 8` meant teams with 1–7 eligible games were silently unrepaired. v2 repairs with what exists and labels it PARTIAL with the exact count. |
| A3b | 2 h cutoff using the scheduled date | ✅ | It used the *scheduled tip-off* and admitted any game scheduled < 2 h before the cutoff, including a game still in progress or one that went to overtime. v2 uses `completion < cutoff`, where completion = recorded completion > observed finished > scheduled + 3.5 h. |
| A3c | Period markets use full-game scores | ✅ | H1 markets got FT histories. v2 uses the H1 period for h1 markets. For markets whose period isn't in the source, it refuses with `PERIOD_UNAVAILABLE`. |
| A3d | Either-team comparison | ✅ | The stored-vs-repaired comparison could match team A's stored series against team B's repaired one. v2 compares team-to-team. |
| A3e | No refetch | ⚠️ | True of v1. v2 doesn't refetch from the network either; it rebuilds from the **facts store** (full team histories) and falls back to the **Step 3 ledger** (FT only). Both were already on the device and simply unused. Network refetch of missing history is roadmap R-8. |
| A4 | OMEGA `coreProj` uses `slice(0,5)` | ✅ | `:100917`. The live projection uses L5. Note the standing director order: "live = L5; L10 = verified input contract". The engine treats the window as a learnable dimension (5 vs 10), with a test proving its replica matches `coreProj` exactly (400 random cases). |
| A5 | Worker alarm only runs `repairTick`/`settleTick` | ✅ | `new-worker.js:931–932`. No learning, tuning or backtest server-side. Partly addressed by the scheduled job (§1.7); the Worker only stores and serves. |
| A6 | Tuner snapshot covers 24 of ~61 params | ⚠️ | Snapshot = 24 keys (`getTunerConfigSnapshot`, `:20517`). The registry `TUNABLE_PARAM_REGISTRY` has **56** real parameters (the 62 object keys include market sub-objects). So 32 tunables are not in the snapshot, and **14 are never read by any engine code** (§4.2). |
| A7 | R2 split between learn-sync and hist-sync with a 3000 cap | ✅ | `LEARN_LIST_MAX 5000` for the id list, `LEARN_ALL_MAX 3000` for bulk, `HIST_MAX_BYTES 24 MB`. The evidence job lists with `?list=1` (5000) and fetches in pages of 40, so it isn't hit by the 3000 cap until 5000 batches. |
| A8 | bbBr backtester traps are contaminated and veto live picks in GUARD mode | ✅ | `bbBrApply` (`:98386`) was called from `bbALApplyProjectionCorrections` in default GUARD mode, **outside the freeze**, so it was the only learner actively removing live picks. Its trap selection uses late-period rates inside the selection itself (look-ahead within the period) and applies no multiple-testing correction across the traps it scans. **Now SHADOW** (§6.2). `bbBrApply` itself is unchanged (`[AUDIT-LOCKED #15]`). |
| A9 | 14-step roadmap (ledger, PIT repair, replay, registry, chrono validation, pooling, calibration lab, edge lab, NO PLAY/shadow, forensics, promotion states, safety gates, 24/7 jobs, command centre) | ✅ direction | Items 1–3, 5–11, 13 and 14 now exist in a first version inside one engine (§6). Item 4 (experiment registry) exists as the report's experiment list but isn't persisted as a separate registry. Item 12 (hard gates) exists as evaluation, not enforcement, because nothing writes live yet. See the mapping in §8. |

---

## 3. Findings — learning system architecture

Each finding has an ID, severity (S1 = can damage live picks, S2 = makes learning wrong or impossible, S3 = wastes data or hides information, S4 = hygiene), and status.

### 3.1 Learner inventory

| ID | Learner | Where | Live effect today | Validation quality | Finding |
|---|---|---|---|---|---|
| L-01 | **BBAL** (active learner, capture + projection corrections) | `bbALCapturePredictionBatch` `:93047`, `bbALApplyProjectionCorrections` `:94931` | Corrections are behind the freeze | Per-scope means, no chronological holdout across the whole set | Main data store. All other learners read its batches. Capture only happens on a manual prediction (F-010). |
| L-02 | **OMEGA** | `coreProj` `:100917`, series in `omegaCtx.series[mk]` | Projection core: always live | n/a (it is the model) | Captures up to 10 values per series at prediction time. That is the basis for delta replay. |
| L-03 | **bbBr** (brain backtester and veto) | `bbBrApply` `:98386` | **Was removing live picks (GUARD); now SHADOW** | Look-ahead in trap selection, no FDR | S1, fixed this pass (§6.2). |
| L-04 | **GOD / Godfather** | Operation Godfather blocks (AUDIT-LOCKED) | Behind the freeze | Has e2e tests (77 passing) | Overlaps with P10 and BBAL. |
| L-05 | **Old tuner** (`TUNABLE_PARAM_REGISTRY` + `getParam`) | `:19484–20516` | Behind the freeze; the registry values are what is live | No out-of-sample validation | 14 params dead (§4.2); snapshot incomplete. |
| L-06 | **P10 ledger calibration** | `:107851` | **Live, not frozen** | Good: chronological expanding folds, BH-FDR, exact scope, 3 pt cap, reversal block | Missed by the earlier analysis. Gated well enough that leaving it live is defensible, but it is a sixth source of truth and must be folded into the same promotion ledger (R-3). |
| L-07 | Legacy disabled page | — | none | — | Dead code; candidate for removal once R-3 is done. |

**F-001 (S2).** Six learners, six data shapes, six validation methods. Two learners can each correct the same projection for the same scope; the order of application then decides the result. *Status:* the evidence engine is now the single place that measures everything. Merging the appliers is roadmap R-3.

**F-002 (S1, fixed).** bbBr veto active outside the freeze (A8).

**F-003 (S3).** P10 is outside the freeze but sound; it should report into the same promotion ledger so the director sees every live correction in one place.

### 3.2 Data capture

**F-010 (S2).** BBAL capture runs only inside the `buildResultRows` wrapper, i.e. when a user runs a prediction in the browser. No automatic slate prediction exists. Consequences: no data for leagues nobody opens; no shadow data for disabled leagues; sample sizes bound by human clicks; selection bias, because users open games they already find interesting.

**F-011 (S3).** NO PLAY rows without a line are dropped at capture, and `bbALPurgeNoLineRecords` (`:91901`) deletes any that slipped in. That makes the NO PLAY decision unauditable for line-less rows. *Owner decision §9.3.*

**F-012 (S3).** A game can be captured several times (re-runs). The engine keeps one row per game × market: the latest *pregame* capture; an in-game capture is used only when no pregame one exists, and is then QUARANTINED (`captured_at_or_after_start`). Earlier captures with a different line are not compared, so closing-line value isn't measured yet (R-11).

**F-015 (S2, fixed while writing this audit).** The engine's first version kept simply the latest capture, so re-running a prediction after tip-off would have replaced a valid pregame row with an in-game one that is then quarantined, silently deleting good evidence. `flatten` now ranks pregame captures first. Covered by two tests.

**F-013 (S3).** Box-score-level inputs (possessions/pace, eFG%, TOV%, ORB%, FT rate, player minutes) are not captured per prediction. Without them the learner can tell *that* a prediction missed but not *why* (forensics is limited to period-level patterns). Roadmap R-9.

**F-014 (S3).** The prediction timestamp is present on batches, but some older batches lack a reliable `predictionAsOfMs`. Without it, point-in-time repair can't run and the row is QUARANTINED (`NO_PREDICTION_TIME`).

### 3.3 Last-10 repair

**F-020–F-024 (S2, fixed in v2):** the five defects in A3a–A3e.

**F-025 (S2, fixed).** v1 ignored the facts store (`loadFacts` `:99703`, built from BB_QX_STORE_V1, which has full team histories with quarter scores) and the Step 3 ledger (`BB-HIST-LEDGER-V1`, `:113228`, with correct as-of eligibility). It used only the series stored on other predictions. v2 reads the facts store first, then the ledger.

**F-026 (S3, fixed).** The OMEGA repaired-series fallback ignored the period, so H1 markets could read repaired FT series. It now honours `repairedInputs.period`.

**F-027 (S3, open).** The Worker has its own repair (`repairTick`, `new-worker.js:1031`) that is v1-era logic. It fixes stored *settlement* data, not inputs, so it doesn't leak, but it should get the same completion-bound rule. Roadmap R-10.

**F-028 (S4).** The now-unused v1 helpers `bbIRHarvestStoredSeries` and `bbIRSeriesDelta` are left in place (not deleted) to keep the diff reviewable. Remove them after one release.

### 3.4 Replay and backtest

**F-030 (S2).** There was no replay that reproduces a stored prediction exactly. bbBr "backtests" recompute from current state, not from what the engine knew at the time. *Fixed:* the engine's `deltaReplay` takes the stored projection and adds `replica(candidate) − replica(baseline)`. The parts of the prediction we can't replicate (injuries, market corrections, simulation) cancel out. `replayParity` reports, per market, how often `replica(baseline)` lands within 1.5 pts of the stored *final* projection. A low parity share means the non-core layers move projections a lot, which is itself a finding.

**F-030b (S3, open).** Parity is reported but not yet used to filter rows out of experiments. Because delta replay only applies the *difference* between candidate and baseline, a low-parity row is still a fair paired comparison as long as the layers on top are additive. If the first real report shows low parity, the next step is to exclude rows above a parity tolerance from projection experiments (one line in `projectionExperiment`).

**F-031 (S2).** Splits were random or by row, never by time and game. *Fixed:* `chronoSplit` 60/20/20 by game start time; all markets of a game stay in the same fold.

**F-032 (S2).** No multiple-testing control anywhere except P10. *Fixed* in the engine: Holm on the shortlist, Bonferroni intervals on threshold scans, BH available for scope-level families.

**F-033 (S2).** A design bug found while building the engine: a bootstrap p-value can never be smaller than 1/(B+1) ≈ 0.001. With Holm over 149 candidates, the bar is 0.05/149 = 0.00034, so **nothing could ever pass**. *Fixed:* analytic one-sided p-value (`pNotBetter`, normal approximation on the paired differences), with Holm applied across the 3-candidate shortlist on independent validation data. The bootstrap is still used for confidence intervals.

### 3.5 Parameters, thresholds, grades, EV

**F-040 (S2).** Edge floors can only rise (`max(floor, tuned)`). See §1.4.

**F-041 (S2).** EV and betting eligibility are permanently disabled (`[AUDIT-LOCKED #141]`, the price-integrity stub). Without them grades can't reflect price. A price validator is roadmap R-7.

**F-042 (S2).** Grades use a fixed 1.5 reference price → A ≥ 70%, B ≥ 67%. See §1.3.

**F-043 (S3).** 14 tunables are never read (§4.2). Tuning them changes nothing, so any "improvement" the old tuner reported for them was noise.

**F-044 (S3).** The tuner snapshot captures 24 of 56 parameters, so a stored prediction can't be fully replayed from its snapshot.

**F-045 (S3).** `h2hMaxWeight` has min = max = 0.35, so it is registered as tunable but pinned.

### 3.6 Infrastructure

**F-050 (S2).** The Worker CPU budget (~8 ms per tick) rules out statistics on the Worker. *Addressed* by the GitHub Actions job.

**F-051 (S3).** The Worker deploys only on push to `main` (deploy-worker.yml). The new route is not live until merge.

**F-052 (S3).** learn-sync is authenticated only by `X-Engine-User` (an 8–120 character key). The evidence route uses the same scheme. The job reads it from a GitHub secret, never from the repository.

**F-053 (S4).** Two pre-existing test failures, identical on the base commit: `tests/run-archive-tests.js` (TypeError at line 232) and `tests/run-closeout2-tests.js` (looks for the retired Step 4 markers). Neither is in CI.

---

## 4. Parameter call-site map

### 4.1 Live parameters (read through `getParam` or registry lookups)

Reference counts are occurrences of the quoted name outside the registry block.

| Parameter | Refs | What it controls |
|---|---|---|
| h2hFactor | 8 | overall H2H blend scale |
| h2hMaxWeight | 5 | H2H cap (pinned at 0.35, F-045) |
| h2hTierInsufficientPenalty / h2hTierThinPenalty | 4 / 1 | penalty when H2H sample is thin |
| h2hDivergenceThreshold / Slope | 1 / 1 | H2H vs form divergence risk (via local `param()` at `:49775`) |
| h2hInjuryRiskSlope, h2hVolRiskSlope | 1 / 1 | H2H risk multipliers (`:49791–49794`) |
| h2hBlowoutGapThreshold / h2hBlowoutRisk / h2hPaceRisk | 2 / 1 / 1 | H2H blowout and pace risk |
| pickBlowoutGapThreshold / pickBlowoutThresholdMult | 2 / 2 | blowout handling on picks |
| trapVolRatioThreshold / trapEdgePctMin / trapEdgePctMax | 1 each | trap detection |
| h2hLookbackSeasons | 2 | H2H depth |
| recencyWeights / recencyDecay / recencyBlendLambda | 5 / 1 / 2 | recency weighting |
| venueReliabilityK / h2hReliabilityK | 1 / 1 | shrinkage constants |
| schedStrengthWeight / schedStrengthMaxTilt | 2 / 1 | strength of schedule |
| marketCalibrationCorrection | 1 | market correction |
| teamWeightBase | 2 | recent/H2H blend base (clamped 0.2–0.8) |
| injuryOppBoostFactor / injuryUsageRedistribution / injuryMult | 6 / 1 / 2 | injury model |
| underEdgeFactor | 6 | under-side edge factor |
| gradeBandA / gradeBandB | 1 / 1 | grade margins above break-even |
| homeCourtPoints / homeCourtFormWeight / homeCourtFormMaxPoints | 1 each | home court |
| edgeFT/H1/Team/WinnerPointThreshold | 4/4/4/2 | tuned thresholds (can only raise, F-040) |
| maxVolRatioOver | 2 | volatility cap |

### 4.2 Dead parameters (registered, never read)

`h2hContextFloor`, `halfShareH1`, `paceClampMinNbaNcaa`, `paceClampMaxNbaNcaa`, `paceClampMinOther`, `paceClampMaxOther`, `advancedBlendWeight`, `advBetaOffense`, `advBetaDefense`, `edgeMult`, `teamVolScale`, `fatigueShortRestPenalty`, `fatigueMarketScale`, `fatigueB2BPenalty`.

These are exactly the basketball concepts the engine most lacks: pace clamping, advanced-stat blending, fatigue/back-to-back, first-half share. They were designed, registered and never wired. Each should either be wired behind an experiment (so the engine can test whether it helps) or removed. Roadmap R-4.

Note: an earlier internal count during this audit put the dead set at about 22 by treating the H2H risk slopes as unread. They are read, through the local `param()` helper at `:49775`, which calls `getParam`. The correct count is 14.

---

## 5. Basketball research inventory — what the engine knows vs what moves totals

The engine is essentially "recent points scored/allowed + H2H + home court + injuries + volatility gates". Below is what basketball analytics says drives totals and period totals, and where the engine stands. Each line is a candidate experiment, not a recommendation to hard-code anything.

### 5.1 Possession and pace (the biggest single driver of totals)

| ID | Factor | Engine today | Gap |
|---|---|---|---|
| B-01 | Possessions per 40/48 min (pace) | Not captured; `paceClamp*` dead | Totals = pace × efficiency × 2. Without pace, a fast team against a slow team is averaged blindly. |
| B-02 | Pace interaction (fast vs slow; the slower team usually controls more) | none | Needs pace per team (B-01). |
| B-03 | Pace by period (Q4 fouling, garbage time, Q3 adjustments) | Quarter scores exist in the facts store | The engine can learn period shares per team (the "Paris slow in Q3 vs Monaco" example) from the facts store **now**; see the team-market memory (§7.10). |
| B-04 | Overtime probability and OT points | Handled in margin markets (`_p10OTTeamA/B`) | FT totals include OT in most books; the variance of close games is underpriced. |

### 5.2 Efficiency (Four Factors)

| ID | Factor | Engine | Gap |
|---|---|---|---|
| B-10 | Offensive/defensive rating (points per 100 possessions) | Points only | Points conflate pace and efficiency. |
| B-11 | eFG% | none | |
| B-12 | Turnover rate | none | |
| B-13 | Offensive rebounding rate | none | |
| B-14 | Free-throw rate and FT% | none | Matters most in late Q4 (fouling) and for H2 totals. |
| B-15 | 3PA rate and 3P% variance | none | High 3PA teams have higher total variance, which affects thresholds. |
| B-16 | Regression of shooting to the mean | none | Hot-shooting L5 windows overstate; L10 plus shrinkage helps. Testable now. |

### 5.3 Opponent adjustment and schedule

| ID | Factor | Engine | Gap |
|---|---|---|---|
| B-20 | Opponent-adjusted form (scored vs opponents' allowed average) | Partly (Q1 team markets: `p1OpponentAdjustedProjectionUsed`) | Not for FT/H1 in the core. |
| B-21 | Strength of schedule | `schedStrengthWeight` live | Not validated. |
| B-22 | Home/away splits | home court constants | Venue current-season-first is a recorded design choice; learnable per league. |
| B-23 | Competition context (league vs cup vs European) | `competitionId` in facts | PIT window filters by competition; whether to mix competitions is learnable. |

### 5.4 Fatigue, rest, travel

| ID | Factor | Engine | Gap |
|---|---|---|---|
| B-30 | Back-to-back | `fatigueB2BPenalty` dead | Well-documented effect on totals in the NBA. |
| B-31 | Rest days difference | dead (`fatigueShortRestPenalty`) | |
| B-32 | Travel distance / time zones | none | |
| B-33 | Schedule density (3 games in 4 nights, EuroLeague double weeks) | none | Big in Europe. |

### 5.5 Players and lineups

| ID | Factor | Engine | Gap |
|---|---|---|---|
| B-40 | Injury impact weighted by usage/minutes | `injuryUsageRedistribution`, `injuryOppBoostFactor` | Injury lists at prediction time can't be reconstructed for replay (§1.2). |
| B-41 | Starting lineup confirmation timing | none | Lines move at lineup release. |
| B-42 | Minutes restrictions, load management | none | |
| B-43 | Rotation depth (bench scoring) | none | |

### 5.6 Game state and match-up

| ID | Factor | Engine | Gap |
|---|---|---|---|
| B-50 | Expected margin → blowout → garbage time → Q4 pace | `pickBlowoutGapThreshold` etc. | Learnable per league (the "Chicago by 15+ vs Houston" example → `matchupMarginProfile`, §7.10). |
| B-51 | Close game → fouling → Q4 inflation | none | |
| B-52 | Style match-ups (pace, 3PT, size) | H2H only | |
| B-53 | Motivation (tanking, clinched seeds, dead rubbers) | none | |

### 5.7 Market intelligence

| ID | Factor | Engine | Gap |
|---|---|---|---|
| B-60 | Closing line value | not captured (F-012) | The best single test of whether a model has an edge. |
| B-61 | Line movement direction | none | |
| B-62 | Price per side (vig, asymmetric pricing) | EV disabled (F-041) | |
| B-63 | Market-derived pace (total ÷ efficiency) | none | |

### 5.8 Statistical method

| ID | Item | Status |
|---|---|---|
| B-70 | Hierarchical shrinkage (league → global) | Partial: experiments run pooled and per league; team and team-pair records are shrunk (`shrink`). Settings-level shrinkage is R-14. |
| B-71 | Distribution of totals (normal vs skewed; per-league SD) | `sdFT` hand-typed per league; learnable from residuals (`residualProfile`). |
| B-72 | Calibration (Brier, log-loss, ECE) | Built. |
| B-73 | Event-clustered resampling | Built. |
| B-74 | Multiple-testing correction | Built. |
| B-75 | Concept drift (season-start, rule changes) | Forward check plus canary monitor; per-season effects are not modelled yet. |

---

## 6. What was implemented in this pass

### 6.1 Files

| File | Status | Purpose |
|---|---|---|
| `shared/bb-evidence-engine.js` | new | The engine (UMD: Node `module.exports`, browser `window.BBEvidence`). Source of truth. |
| `index.html` | changed | Repair v2; bbBr veto → shadow; inline copy of the engine (`#bb-evidence-engine-v1`, `:108965`) and runner/UI (`#bb-evidence-runner-v1`, `:110102`). |
| `new-worker.js` | changed | `BB-EVIDENCE-ROUTE-V1`: `/evidence/v1/report` GET/POST to R2. |
| `tools/evidence-job.js` | new | Node job: download → slim → `runAll` → upload. |
| `.github/workflows/evidence-engine.yml` | new | Tests on push; scheduled job every 6 h. |
| `tests/run-evidence-tests.js` | new | 88 engine checks. |
| `tests/run-learner-fix-tests.js` | new | 26 checks: repair v2, shadow veto, runner safety. |

### 6.2 Live-behaviour changes (exactly two)

1. **bbBr veto → SHADOW.** `const BB_BRAIN_VETO_MODE = "SHADOW"` (`:94916`). `bbBrShadowEvaluate` runs `bbBrApply` on *clones* of the picks and stores `bbBrShadowVeto` / `bbBrShadowMode` on the real picks; nothing is removed. Setting the constant to `"LIVE"` restores the old behaviour exactly. The two new fields are added to the BBAL capture feature list, so the shadow lab can score them.
   *Effect you may notice:* picks the brain used to veto will now show. That is intended: the veto had never been validated (A8), and the shadow lab will now tell us whether it should come back.
2. **Repair v2** changes what `repairedInputs` contains for stored predictions. The OMEGA fallback reads repaired series only when the stored series is missing, so new live predictions with a complete stored series are not affected.

Everything else (the engine, runner, card, route and job) is read-only with respect to live settings. A test enforces that the runner never calls a live setter.

### 6.3 Tests and results (run in this container)

- `run-evidence-tests.js`: **88 passed, 0 failed.** Covers: inline copy byte-identical to `shared/`; statistics primitives; PIT window (late-finishing game excluded, 10 vs 9, Q3 period, competition filter, duplicates); record quality; dedup and coverage (a re-run after tip-off never displaces the pregame capture); replica == OMEGA `coreProj` on 400 random cases; **a planted L10 + 70/30 effect is VALIDATED; pure noise is never validated over 6 seeds; the same real effect on only 130 games is not VALIDATED (tier floor)**; the threshold lab finds 3–7 in a stale-line world and validates only with real prices; no-information edges never validated; EV examples; NO PLAY lab; match-up shrinkage; promotion and canary rules; slim == full; shadow veto lab; threshold map from `index.html`; `runAll` deterministic.
- `run-learner-fix-tests.js`: **26 passed, 0 failed.** Repair v2 against fake facts: a game finishing after the cutoff is excluded; A = 10 COMPLETE; B = 9 PARTIAL; H1 rows use H1; PERIOD_UNAVAILABLE; AMBIGUOUS; SKIP_TIMING; ledger fallback. Also: shadow veto leaves picks intact; runner wired and has no live setters.
- Existing suites: inline-syntax (46 scripts), closeout, espn-season, gate-sample, godfather-e2e, idb-migration, idb, l20-core, l20-repair, last20, maintenance, partd, step2, step3, step5, strict-l20, tracker-export, tracker-import and tracker-repair all pass. `archive` and `closeout2` fail identically on the base commit (F-053).
- `node --check new-worker.js`: OK.
- End-to-end mock: the job ran against a local mock Worker (95 batches), produced a 37.5 KB report in 14 ms of compute, and posted it. Without the secret it prints "not configured" and exits 0.

---

## 7. How the Evidence Engine works

### 7.1 Record quality (`classifyRecord`)

Every flattened row (one game × market; the latest capture before tip-off) gets one label:

- **UNREPAIRABLE**: no event date and no event id, so it can't be placed in time.
- **QUARANTINED**: any hard problem:
  - `capture_time_missing`;
  - `captured_at_or_after_start` (not a pregame prediction);
  - `home_away_reversed_warning`;
  - `team_a_equals_team_b`;
  - `market_unknown`;
  - `result_without_actual_value`;
  - `grading_mismatch` (the stored WIN/LOSS disagrees with the line and the actual score).

  These rows are excluded from every experiment and counted in the report with their reasons.
- **PARTIAL**: honest gaps that don't make the row wrong: `event_identity_unverified`, `competition_id_missing`, `no_market_line`, `no_captured_input_series`, `series_last5_only` (5–9 games), `series_short` (< 5). PARTIAL rows still take part in experiments where the missing piece isn't needed (e.g. a row without a line still counts for MAE).
- **VERIFIED**: none of the above. A missing price (`no_price`) is recorded but doesn't block VERIFIED, because prices only matter to the threshold and EV labs, which check for them separately.

The coverage matrix shows league × market: unique games, rows, settled games, VERIFIED settled games, the tier reached (`RESEARCH`, `VALIDATION_READY`, `PROMOTION_READY`), and the top reasons.

### 7.2 Delta replay and parity

`replay = stored projection + replica(candidate settings) − replica(live baseline settings)`

- The replica (`coreProjection`) is an exact copy of OMEGA's `coreProj`, proved identical on 400 random cases by a test that extracts the live function from `index.html`.
- It runs on the series that were captured with the prediction (`omegaCtx.series`, up to 10 values per team side). That is why the L10 window can be tested on old predictions: the stored series already holds up to 10 games, and the live engine only used the first 5.
- The live baseline is `window 5, offense weight 0.5, H2H cap 0.35, ρ 1` (`LIVE_BASELINE`).
- Parity: per market, the share of rows where `replica(baseline)` is within 1.5 pts of the stored final projection, plus the median gap.

### 7.3 Projection experiments (`projectionExperiment`)

- **Rows:** settled, not QUARANTINED, total markets only, with a captured series, a stored projection and an actual result.
- **Grid:** window {5, 10} × offense weight × H2H cap × shrink ρ. That is 150 combinations minus the live baseline = 149 candidates.
- **Split:** chronological by game start, 60% train / 20% validation / 20% forward; all markets of a game stay in one fold.
- **Train:** each candidate's paired absolute-error difference vs the baseline per game; keep candidates with ≥ 30 training games and a mean improvement; shortlist the best 3.
- **Validation:** for each of the 3, the paired differences on unseen games; one-sided p-value (`pNotBetter`); Holm across the 3; 95% event-clustered bootstrap CI (1,000 resamples, seeded, so reruns give the same answer).
- **Verdict:** see the table in §1.8.
- **Output per scope:** status, reasons, chosen candidate and its settings, the validation table (n, mean Δ, CI, p, Holm p for each shortlisted candidate), and the forward result.

### 7.4 Why the engine did not write live settings in the first pass (superseded by §11.4)

- The freeze is a director decision, and the checklist orders learner promotion last.
- The real data hasn't been seen yet. The first report may show large QUARANTINED counts that need fixing first.
- It is a one-way door: once a learner writes live, a bad promotion costs real picks. `evaluatePromotion` and `canaryMonitor` already define the safe path. The missing piece is a small write path that applies a CANARY setting to a deterministic subset of picks (e.g. a hash of the event id mod 10 == 0) and records which arm each pick was in (R-1).

### 7.5 Threshold lab (`thresholdExperiment`)

- **Rows:** settled plays (not NO PLAY) with a line, an edge and an actual result.
- **Grid:** 0, 0.5, … 7.5, 8, 9, 10, 12 points (20 values).
- **Train:** for each threshold, play only picks whose |edge| ≥ threshold; utility = ROI × coverage. A threshold needs a minimum number of training plays to count, so the lab can't win by picking two lucky bets.
- **Validation:** ROI of the chosen threshold on unseen games with an event-clustered CI at α / (number of thresholds tried) (Bonferroni). The lower bound must be above zero, with ≥ 20 validation plays.
- **Forward:** ≥ 15 plays and positive ROI.
- **Prices:** each result is labelled `ACTUAL_PRICES` (≥ 90% priced), `MIXED_ACTUAL_AND_REFERENCE_1.909` or `REFERENCE_1.909_ONLY`. **Only ACTUAL_PRICES can reach VALIDATED.** Everything else tops out at PROMISING with an explicit reason.
- **Size:** ≥ 150 games for VALIDATED.
- **The current threshold** is shown next to the learned one: from `getLeagueEdgePointThreshold` in the browser, and from the parsed `LEAGUE_EDGE_POINT_THRESHOLDS` table in the scheduled job.

### 7.6 Calibration and grade lab (`calibrationLab`)

- Brier score and log-loss of `winProbability`.
- ECE over 10 equal-width bins.
- A reliability table: per bin, n, mean predicted, actual hit rate.
- A grade table: per stored grade, n, hit rate, Wilson CI, ROI at actual price or reference.

This is how "is 70% really 70%" and "does grade A really beat grade B" get answered.

### 7.7 NO PLAY lab and shadow veto lab

- **NO PLAY lab:** settled NO PLAY rows are scored as if the side the projection pointed to had been played.
  - Per reason category it reports blocked count, gradable count, counterfactual wins/losses/pushes, hit rate and Wilson CI.
  - Verdict, against −110 break-even (52.38%):
    - `COLLECTING` (< 30 graded);
    - `BLOCK_IS_PROTECTIVE` (CI entirely below break-even);
    - `BLOCK_MAY_BE_COSTING_WINS` (CI entirely above, learnable category);
    - `HARD_GATE_KEPT_REGARDLESS` (CI above, but a non-learnable category);
    - `INCONCLUSIVE`.
- **Shadow veto lab:** picks the bbBr veto *would* have removed (now recorded as `bbBrShadowVeto`) are scored against break-even. If vetoed picks win at or above break-even, the veto was destroying value. If they lose clearly, the veto earns a path back through CANARY.

### 7.8 Promotion (`evaluatePromotion`) and canary (`canaryMonitor`)

Pure functions with no side effects. Rules as in the §1.8 table. `canaryMonitor` takes per-game paired differences collected **only after** promotion:

- fewer than 40 games → `COLLECTING`;
- clustered CI entirely worse → `ROLLBACK`;
- mean not worse → `PASS`;
- otherwise → `WATCH`.

### 7.9 Hard gates (`HARD_GATES`) — never learnable

These are integrity invariants. No amount of evidence lets the learner relax them; a failed gate forces REJECTED.

1. `identity_verified`: team, competition and event identities must be verified; reversed or equal teams block.
2. `pregame_capture`: a prediction captured at or after the scheduled start is never a pregame record.
3. `pit_inputs`: no input may come from a game whose final result wasn't available before the prediction cutoff.
4. `settlement_rules`: unsupported settlement scopes (split lines, unknown OT scope) are never graded or traded.
5. `critical_inputs`: missing critical inputs (scores, lines for betting decisions) can't be imputed by the learner.
6. `price_provenance`: only fixture-, market- and line-matched prices may enter EV decisions.
7. `market_math`: market arithmetic must hold (FT = A + B, 1H = Q1 + Q2, …).
8. `no_source_rewrite`: the learner controls versioned configuration values only, never source code.

The statistical requirements (§7.3, §7.5) are the evidence gates; these eight are the safety gates. Both must pass.

**Recommended extra gates for the CANARY write path (R-1), not yet coded:**

- bounded step size per promotion (e.g. threshold ±2 pts, weight ±0.15);
- no single team supplying more than ~10% of the scope's validation games;
- at most one live canary per league × market at a time.

### 7.10 Forensics, team memory, match-up profile

- **Forensics** (`forensics`, newest 60 settled plays). Labels only from measurable facts; it never invents pace or shooting causes it has no data for:
  - `CONFIRMED_CAUSE` when the record failed a hard check, or the league × market has a systematic bias whose CI excludes zero;
  - `POSSIBLE_CAUSE` when the prediction used fewer than 10 games, the game was an outlier (> 2 typical errors: "check lineup, overtime and pace"), or the bookmaker line was closer to the result than the model (the market may have priced something the model lacks);
  - `DATA_MISSING` / `NO_EVIDENCE` otherwise.
- **Team-market memory** (`teamMarketMemory`). Per team × market × side, the record of played picks, shrunk toward the league × market rate (strength 20 games), with a Wilson CI. "How bad are we on Houston FT unders?" without letting 4 games create a rule. Reported only, never applied.
- **Match-up margin profile** (`matchupMarginProfile`). For a team pair, P(margin ≥ 1, 6, 11, 15, 20) from completed games, with Beta shrinkage toward league-wide margin frequencies (strength 8). That answers "Chicago beats Houston by 15+". It is available as `BBEvidence.matchupMarginProfile(games, teamA, teamB)` but **not yet run inside the report**, because it needs completed-game lists from the facts store rather than learner batches (R-15).
- **Period-share patterns** ("Paris slow in Q3 vs Monaco") need per-team quarter residuals from the facts store. That isn't in the report yet either (R-15).

## 8. Mapping to the earlier 14-step roadmap

| Step | Status |
|---|---|
| 1 Evidence Ledger | ✅ v1: report-level ledger (coverage, quality, reasons). A persisted per-row ledger is R-2. |
| 2 PIT L10 repair | ✅ repair v2 plus the engine's `pointInTimeWindow` |
| 3 Deterministic replay | ✅ delta replay plus parity. The three modes are STORED / REPAIRED / CANDIDATE. |
| 4 Experiment registry | ⚠️ in the report; not persisted separately |
| 5 Chrono validation, clustered bootstrap, multiple testing | ✅ |
| 6 Hierarchical pooling | ⚠️ pooled + per-league experiments; team/match-up shrinkage; settings-level shrinkage is R-14 |
| 7 Calibration/grade/EV lab | ✅ measurement; EV live blocked by #141 |
| 8 Edge threshold lab | ✅ |
| 9 NO PLAY / shadow | ✅ for rows with lines; gaps F-010, F-011 |
| 10 Forensics | ✅ v1 (scope bias, outliers, short windows, market-vs-model); period-level causes are R-15 |
| 11 Promotion states | ✅ evaluation |
| 12 Hard gates | ✅ 8 integrity invariants plus statistical gates; extra canary gates in §7.9 are for R-1 |
| 13 24/7 jobs | ✅ GitHub Actions plus R2 (needs secret) |
| 14 Command centre UI | ✅ v1 card in Tracker → Analytics |

---

## 9. Owner decisions (answered 2026-12-14) and what was built for each

| # | Question | Owner answer | What was built |
|---|---|---|---|
| 9.1 | Live L5 → L10? | "Let live predictions switch to last 10 for every league" | §11.2 |
| 9.2 | `BB_ENGINE_USER` secret | "I will use my tracker key" | Not needed any more: the jobs read the tracker key pinned in `index.html` (`TRACKER_FIXED_USER_KEY`), which every device already uses. The secret, if added, overrides it. §11.6 |
| 9.3 | Keep line-less NO PLAY rows? | "Yes, keep for accuracy" | §11.3 |
| 9.4 | Automatic whole-slate shadow predictions? | "Yes" | §11.5 |
| 9.5 | Let proven settings go live? | "Yes" | §11.4 |
| 9.6 | EV price validator | not yet answered | still open (R-7) |
| 9.7 | Commit to `main` | "Always commit to main from now on, never PR" | Everything is on `main`; the Worker deploys on push. |

---

## 10. Remaining roadmap (ordered)

| ID | Item | Why |
|---|---|---|
| R-1 | ~~CANARY write path~~ **DONE 2026-12-14** (§11.4) | — |
| R-2 | Persisted per-row evidence ledger in R2 (one record per game × market with quality, PIT window ids, replay values) | Auditable history; faster reruns |
| R-3 | Fold BBAL corrections, P10, GOD and the tuner into one applier that reads only CHAMPION/CANARY settings | One source of truth (F-001) |
| R-4 | Wire or delete the 14 dead tunables; extend the snapshot to all 56 | F-043, F-044 |
| R-5 | Unpin `h2hMaxWeight`; replace `max(floor, tuned)` with evidence-bounded steps | F-040, F-045 |
| R-6 | ~~Automatic slate predictor (shadow)~~ **DONE 2026-12-14** (§11.5) | — |
| R-7 | Price capture plus integrity validator → EV-based grades | F-041, F-042 |
| R-8 | Network refetch of missing team histories for PIT repair | A3e |
| R-9 | Capture pace and Four Factors per game | §5.1–5.2 |
| R-10 | Worker repair completion-bound rule | F-027 |
| R-11 | Capture every line seen per game (closing-line value) | F-012, B-60 |
| R-12 | Remove the v1 repair helpers and the legacy learner page | F-028, L-07 |
| R-13 | Fix or retire the `archive` and `closeout2` test suites | F-053 |
| R-14 | League → global shrinkage of learned settings (small leagues inherit the pooled setting until their own evidence is strong) | §1.1 |
| R-15 | Feed facts-store game lists into the report: match-up margin profiles, per-team quarter residuals (period-share patterns), PIT coverage of every league | §7.10 |
| R-16 | Use replay parity to filter rows if the first real report shows low parity | F-030b |

| R-17 | Promote the shadow-slate runner into an in-app option for desktop/Android (hidden instance), if the 3-hourly server runs prove insufficient | §11.5 |
| R-18 | Threshold canary monitoring is on ROI, which is noisy; consider a minimum of 80 fresh plays before CHAMPION for thresholds | §11.4 |
| R-20 | **Turn the ~1,900 legacy tracker batches into RECONSTRUCTED evidence rows** (point-in-time Last-10 rebuilt from facts/ledger, tracked line and result) and upload them to the vault so the 24/7 job sees them | F-068: the fastest way to real evidence |
| R-19 | The stray `H` before `<!DOCTYPE html>` (line 1 of `index.html`) puts the page in quirks mode; remove it after a visual check | new finding F-060 |

---

## 11. Second pass (2026-12-14, after the owner's answers)

### 11.1 Why the "Durable Objects daily operation limit exceeded" email arrived

**It was not R2.** R2 storage is a separate product with its own large free allowance. The email is about **Durable Object requests**: the free plan allows 100,000 per day, and requests "return errors until the limit resets" (the 2026-12-13 email).

The Worker has one Durable Object, `SportyBetGate`. Every one of these counts as one Durable Object request:

| Source | Volume before the fix |
|---|---|
| **The DO alarm re-firing in a loop** (root cause, F-061) | When a repair or settle tick returned early because the maintenance flag could not be read (the 2026-12-12/13 bad-flag-schema incident, self-healed on the 13th), it never refreshed its `nextAlarmAt`. `alarm()` then took the minimum of "5 minutes from now" and the **stale past time**, scheduled the alarm in the past, and Cloudflare fired it again immediately — an unbounded loop. Reproduced by `tests/run-do-budget-tests.js`: on the old code 20 of 20 consecutive alarms were scheduled in the past. A loop like this alone can burn 100,000 requests in hours. |
| Settle timer while idle | Once any device synced learner data, settle was armed with a 10 s gap and kept waking every 10 s even with nothing to do: 8,640 a day. |
| Repair timer while idle | Every 30 s while enabled: 2,880 a day. |
| Live page | Every SportyBet live call costs a lease + a report request (2), a feed poll can try 4 endpoints, polls run every 15 s while the Live page is open (also in background tabs), and a waiting request polls the gate every 1–2 s. One open Live page could cost tens of thousands a day. |
| Cron `*/5` | 288 a day (harmless). |

**Fixes (live on `main` since commit `e5391de`, Worker deployed successfully):**

1. The alarm ignores stale times and is never scheduled less than 10 s ahead (`SB_ALARM_MIN_GAP_MS`).
2. Frozen ticks refresh their next wake-up.
3. Idle repair and settle sleep until their next rescan (30 min / 60 min) instead of every 10–30 s.
4. `/sporty/live` shares one upstream fetch between polls within 12 s, and concurrent requests wait on the same in-flight fetch.
5. The Live page stops polling while hidden.

**What I could not check:** the separate `bb-engine` Worker (the `/bb/` routes proxy to it) is not in this repository, so I can't tell whether it uses Durable Objects too. Cloudflare's dashboard (Workers & Pages → Durable Objects → Metrics) shows per-object request counts if the email returns.

### 11.2 Live Last-10 everywhere (owner order)

**Finding F-062:** a headless run of the real app showed the live full-game projection **already averaged all 10 games**:
- 10 games of 100 → 100;
- 5 games of 110 → 110;
- 110×5 then 90×5 → 104.22. That is the `bbL10RecencyBlendMean` with λ = 0.8: a flat mean pulled toward a recency-weighted mean by n/(n+2).

So the "live = L5" record in the checklist was out of date, and so was the engine's first replica (OMEGA's L5 flat mirror).

**What still used 5 games live, now 10** (one constant: `BB_LIVE_FORM_WINDOW = 10`):

| Site | What it does live |
|---|---|
| `bbTrapSample` + `bbSampleStats` | trap gates T1/T2/T3 that can turn a pick into NO PLAY |
| `filterSeriesForCurrentCompetition` (manual path) | feeds the trap sample |
| `bb710BuildRecentFormComponents(limit)` | now honours its `limit` argument (it was hard-coded to 5); diagnostics still ask for 5 |
| booking-code recommender (`apRICollectCandidate`, `apRIMean`) | recent projection for ladder lines |
| OMEGA `coreProj` and `bbOmegaQxSeriesFor` | the learner's mirror of the live formula |
| `bbResolveRecencyWeights` | **bug fix:** with `recencyDecay` set, the weight vector had 5 entries, so games 6–10 got weight 1 and outweighed decayed games 2–5. It now has 10 decaying weights; legacy 5-entry vectors carry the 5th weight forward. |

H2H keeps its own window (unchanged director order). Verified in the browser: trap sample length 10, statistics n = 10, recency weights 10, projection unchanged, no page errors.

**Engine:** the replica now mirrors the live formula exactly. A test extracts the shipped `bbL10RecencyBlendMean` from `index.html` and matches it on 800 cases. The live baseline is `window 10, λ 0.8, offence 0.5, H2H cap 0.35`, and the grid searches window {5, 10} × λ {0, 0.7, 0.8, 0.9} × offence × H2H (199 candidates).

### 11.3 Forecast-only NO PLAY rows (owner order)

NO PLAY rows without a bookmaker line are now captured when they have a projection (`forecastOnly: true`), and the no-line purge keeps them. They settle as `OBSERVED`: the final value is recorded, but they are never graded WIN/LOSS, so they never touch betting statistics (31 explicit WIN/LOSS checks in the app; OBSERVED is counted separately). The engine counts them as `observed` for projection-accuracy experiments and residuals only.

### 11.4 Proven settings go live — the promotion path (owner order)

```
experiment VALIDATED (Holm p ≤ 0.05, 95% CI excludes 0, forward holds, ≥150 games, thresholds need real prices)
      │  24/7 evidence job (every 6 h)
      ▼
CANARY   — applied to a fixed 20% of games (event-hash arm, identical on every device);
           the other 80% keep the previous setting.
      │  ≥ 40 fresh games after promotion, candidate not worse (event-clustered bootstrap)
      ▼
CHAMPION — applied to every game; the next experiments use it as the baseline to beat.
      │  fresh games significantly worse (CI entirely worse)
      ▼
ROLLED_BACK — removed from live immediately; the same setting can't return for 30 days.
```

- **Who decides:** only the evidence engine's `advancePromotions`, run by the 24/7 job. Each run it continues from the stored registry. The Worker saves the registry beside the report (`evidence/v1/<user>/promotions.json`, `GET /evidence/v1/promotions`). Devices only read it; the in-app runner never advances promotions.
- **How a projection setting is applied:** before the market simulation, through the same pre-simulation path P10 uses. The correction is `replica(promoted) − replica(live)` on the game's own input boxes, capped at ±12 pts. Simulation, edges, probabilities and picks are then re-derived by the normal pipeline, and team and half projections are reconciled. Verified in the browser: a CHAMPION `L5 flat` setting moved a 208.4 projection to 219.9 and stamped the pick.
- **How a threshold is applied:** at the decision layer. It may always block a play whose edge is below it. It may revive a NO PLAY only when the threshold was the sole blocker, the pick is not simulation-finalized, the line exists, and market integrity is not blocked; the probability is then recomputed.
- **Explanation:** every touched pick carries `evidencePromotion` (setting, arm, correction, plain-language reason). The Learning card shows "Live changes made by the learner" with each setting, its state, the fresh-game check and the last change. The capture stores `bbEvLiveCfg`/`bbEvArm`, so replay subtracts the setting that was really live (tested).
- **Emergency off:** the button on the card (or `localStorage BB_EVIDENCE_PROMOTIONS_OFF = "1"`) stops every live change on that device immediately.
- **Tests:** a planted real effect goes CANARY → CHAMPION; when the world reverts, it is ROLLED_BACK; pure noise never creates a promotion (4 datasets); the applier's correction equals the replica difference; ROLLED_BACK and kill-switch states apply nothing; simulation-final NO PLAYs are never revived.

### 11.5 Whole-slate shadow predictions (owner order)

- **Where it runs:** `.github/workflows/shadow-slate.yml` runs every 3 hours on GitHub (the repo is public, so Actions minutes are free). It opens the real app headless as a **shadow instance** (`index.html?bbShadowSlate=1`) using `tools/shadow-slate-job.js`.
- **What it does:** for every league with an automatic fixture provider (ESPN, Incrowd, KBL, Sportradar), it loads today's and tomorrow's fixtures. For every game starting 10 minutes to 8 hours ahead that has not been captured yet (max 60 per run), it does exactly what a user does: select the match → the app fetches stats and lines → Run. The learner captures the prediction marked `shadowSlate: true` (PLAY and NO PLAY, enabled and disabled markets) and uploads it to R2.
- **Protection for your tracker (first script on the page):** in a shadow instance every Worker write is blocked except `POST /learn-sync/v1/batches` (the learner upload) and the stats-pack reads. Tracker saves are skipped, so a shadow run can't add, change or delete a tracked pick or the learner's settings. `alert`/`confirm` are silenced. Tested.
- **Report:** the evidence report gets a `shadowSlate` summary (rows, games, leagues, observed, NO PLAY).
- **Verified on GitHub with the live providers (2026-12-14):**
  - **Dry run:** all **256** leagues with a fixture provider were scanned, with real fixtures found (e.g. NBA 12, NCAA 16, CBA 8, Russia 6, KBL 2, Japan B1 4).
  - **Real run 1:** 4 games predicted and captured. The guard blocked **311 writes** that would have hit your data: tracker cloud-sync, pick-history records and learner settings. Its sync-chain upload timed out, so the runner now uploads directly.
  - **Real run 2:** the vault restored (1,900 batches known), the 2 KBL games from run 1 were recognised and skipped, 4 new NBA games were predicted, and **4 of 4 were uploaded to R2**.
- **Speed:** listing is about 5 s per league; prediction is about 6–12 s per game. Tomorrow's list is loaded only when the window crosses midnight. Each run has a 105-minute budget (free on a public repo) and rotates its starting league, so every league is reached across runs.

### 11.6 The engine user key

The app pins its tracker key in the code (`TRACKER_FIXED_USER_KEY` in `index.html`), and every device uses that same key for the tracker and the learner vault. The repository is public and the key ships to every browser, so it is not a secret. Both jobs now read it from `index.html` (like the Worker URL), so **no GitHub secret is needed**. A `BB_ENGINE_USER` secret, if you add one, overrides it.

### 11.6b First real evidence run (2026-12-14, GitHub job on the live R2 data)

```
Saved learner batches listed: 52
Coverage: 52 market rows, 25 unique games, 14 settled games, 0 fully VERIFIED settled games.
Experiments: {"INSUFFICIENT_EVIDENCE":61}
Live promotions: 0
```

**The learner's server store holds 25 games, not 2,000** (F-068). A likely contributor is F-069: until this fix, every new browser that opened the app re-ran the Step 4 cloud purge.

**Where the ~2,000 games are:** a shadow run's restored profile held **1,900 learner batches**. The app imports your **tracked picks** into the learner on every device ("legacy tracker import", `bbALTryLegacyMigration`), so the in-app Evidence card sees them, but they are not in the server vault the 24/7 job reads. They carry league, teams, line, side, result and usually the projection, but **not the input series**, so they can feed the threshold, calibration and NO PLAY labs, but not projection replay until R-20 rebuilds their inputs.

What this means:
- Nothing can be promoted yet (every scope is below 60 games). That is the correct, safe outcome.
- From now on the learner fills quickly: every manual prediction, plus every shadow-slate game (up to 60 per 3-hour run). Expect the first scopes (NBA and the largest European leagues) to reach 150 games within a few weeks.
- **Biggest single unlock (R-20):** turn the 2,000 settled tracker picks into evidence rows by rebuilding each game's Last-10 inputs point-in-time from the facts store / Step 3 ledger (the same rule as repair v2). Scores are recoverable that way; injuries and the exact line at prediction time are not (the tracked line is used). That gives projection-accuracy and threshold evidence immediately, clearly labelled `RECONSTRUCTED`.

### 11.7 New findings in this pass

| ID | Severity | Finding | Status |
|---|---|---|---|
| F-060 | S4 | `index.html` line 1 is a stray `H` before `<!DOCTYPE html>`, which puts browsers in quirks mode | open (R-19), needs a visual check before removal |
| F-061 | S1 | DO alarm re-fire loop on a stale `nextAlarmAt` (root cause of the 100k-request lockout) | fixed + test |
| F-062 | S2 | Live projection already used L10; the checklist's "live = L5" record and the engine's L5 replica were wrong | fixed (engine), recorded here |
| F-063 | S2 | 5-entry recency-decay weights made games 6–10 outweigh games 2–5 whenever `recencyDecay` was set | fixed |
| F-064 | S2 | `bb710BuildRecentFormComponents(mk, limit)` ignored `limit` (always 5) | fixed |
| F-065 | S1 | Every prediction run auto-saves picks to the tracker, so any automated run would have polluted it | shadow runs skip persistence; guard blocks tracker writes |
| F-066 | S3 | The engine's first `flatten` kept the latest capture even after tip-off (fixed in the first pass) | fixed + test |
| F-069 | **S1** | **The retired Step 4 cloud purge re-ran from every new browser.** `POST /purge/v1` deleted `learn/`, `hist/` and `kv/tk3:` (tracker cloud state) with no server-side "already done" check; the app called it from every browser lacking a local flag (new phone, cleared cache, private window, reinstall). Found when the shadow guard blocked it in the first headless run. Likely why the learner store holds only 25 games. | **fixed** (BB-PURGE-RETIRED-V1): the Worker returns 410 and deletes nothing; the app no longer calls it; 3 tests |
| F-068 | S2 | The R2 learner store holds 52 batches / 25 games; the ~2,000 settled games exist only on devices as legacy tracker imports (1,900 batches), without input series | R-20 |
| F-067 | S3 | Engine evidence comparisons used the stored projection as the incumbent; after a promotion the incumbent is the champion replay | fixed: experiments compare against `deltaReplay(row, champion)` |

---

## 12. Third pass (2026-12-14): debug errors, Cloudbet lines, rebuilding the saved games, locked notes

### 12.1 The "[archive] pending-snapshot queue full (1200)" flood (F-070, fixed)

**What the debug page showed:** hundreds of identical `[ERROR] [ALERT] [archive] pending-snapshot queue full (1200) — new pick NOT archived` lines within two seconds.

**Cause:**
1. The 10-minute archive sweep (`bbArchiveVerifyPendingPicks`) tries to queue every tracker pick not yet verified in R2 (~1,900).
2. The queue caps at 1,200, and `bbArchiveQueueInsert` raised one alert **per refused pick**.
3. The queue never drained: a flush stopped at the first failed record, so during the 12–13 Dec maintenance-flag outage (when every hist-sync write was refused) it filled, and anything permanently rejected at the head blocked it for good.
4. The queue lives in iPhone localStorage (~5 MB), so 1,200 full pick records can also starve the tracker's own saves.

**Fix (BB-ARCHIVE-QUEUE-V2, locked #201):**
- Alerts are throttled: one per 30 minutes, with a count of suppressed repeats.
- Old picks trickle in: at most 100 per sweep, and only while fewer than 150 are queued. New picks are always queued.
- A record the Worker permanently rejects (4xx other than 408/429) goes to a 50-item dead-letter list instead of blocking the rest.
- A save that shrinks the queue is always allowed, so draining can't be blocked by the byte cap.

**Tests:** `tests/run-archive-tests.js` crashed before this pass. It was written against an older archive design, and its fake server didn't implement the current content-addressed record store or chunked ledger. It's now brought up to the real Worker contract and passes **44/0**, including 5 new checks: a 1,900-pick backlog queues 200 over 3 sweeps with zero queue-full alerts; 60 refused new picks produce one alert; dead-letter; shrink-safe save.

The other line, `tracker cloud sync rejected: offline / network error — will retry`, is a single transient warning (the phone was offline at that moment), not a defect.

### 12.2 Cloudbet market lines: live audit of every league / match / market

**Tool:** `tools/cloudbet-lines-audit.js` with `.github/workflows/cloudbet-lines-audit.yml` (daily, and on demand). For every upcoming Cloudbet basketball game in all 49 competitions with events, it compares three things:
1. Cloudbet's **raw** API markets;
2. what the **deployed Worker** serves (`/sporty/event`);
3. what the **real app's picker** chooses for every engine field (index.html run headless).

**Findings (150 games, 36 h; and 38 games, 12 h):**

| Finding | Evidence | Status |
|---|---|---|
| Every line Cloudbet's API lists **with prices** is filled | 0 "missing but listed" across all 11 fields, both runs | ✓ |
| **Mid-line picker defect (F-071)** | It compared only the two lines at the ladder's positional middle. On lopsided ladders it picked 158 instead of 158.5 (Göttingen v Giessen, your screenshot) and 70.5 instead of 70 (live case) | **fixed** (BB-MIDLINE-V2, #202): most balanced line of the whole ladder, min \|ln(over/under)\|; ties go to the lower line |
| **FT total "not in the Cloudbet line feed" (F-072)** | The `basketball.totals` market exists in 36 of 38 games, but in 33 every selection is `SELECTION_DISABLED` with **price 0, probability 0, maxStake 0** (698 disabled vs 70 enabled) | The API sends **no price**, so no main line can be identified. Code cannot recover it; see the options below |
| Disabled selections that still carry prices were dropped | Worker filtered every non-enabled selection | **fixed** (BB-CB-SUSPENDED-LINES-V1, Worker #11 + app #202): a submarket with no enabled selection is served as lines marked `suspended`; enabled lines always win; suspended prices are never betting prices; the status line names such fields |
| 2H total missing in the Göttingen screenshot | Same root as F-072 (the 2H market was disabled/unpriced at fetch time); the 2H plausibility check passes when FT is unknown | Covered by the fix above when priced; otherwise same as F-072 |

**F-072, why the website shows lines the API doesn't:** with `maxStake 0` on every disabled selection, the most likely cause is that Cloudbet closes these markets to this API key's account (or opens them to the API later than on the website). Two ways forward need an owner decision:
- **(a)** Check the Cloudbet account/key behind `CLOUDBET_API_KEY` (betting limits, market access), or ask Cloudbet support why `basketball.totals` comes as disabled with price 0 while the site shows it priced.
- **(b)** Fill a missing FT total from the two team-total main lines (A + B, both balanced lines Cloudbet does price; Göttingen 80.5 + 77.5 = 158, matching SportyBet's 157.5/158.5), clearly labelled "derived". This needs your approval: the current recorded policy forbids estimated lines in production (`cbDeriveMarkets` is diagnostic-only).

**Tests:** `tests/run-cloudbet-lines-tests.js`, 11 checks. They run the shipped functions on your screenshot ladders and on the live audit cases, and fail on the old code.

### 12.3 Rebuilding the saved settled games' Last-10 inputs (BB-L10-RECONSTRUCT-V1, #199)

- **Source:** the learner's legacy tracker import holds **559 settled games** (from the 1,904 settled picks: several markets per game).
- **Method (run headless on GitHub, `.github/workflows/reconstruct-last10.yml`):**
  1. Select each past game the way a fixture tap does, with its original date. Fixture lists only show games that haven't started, so past games are selected directly.
  2. The app fetches both teams from the original provider into its game store.
  3. The Evidence Engine's `pointInTimeWindow` builds every market's window at the **original prediction time**: only games whose final was available (start + 3.5 h) before the prediction; newest 10 (games 11–20 stripped); no padding; periods only from period scores; H2H only from earlier meetings.
- **Output:** a `RECONSTRUCTED` learner record per game, carrying the pick's original line, projection, price and result, uploaded to R2. The engine prefers it over the series-less legacy record of the same prediction.
- **Refusals** are counted and never uploaded: no provider for the league, team not in the store, ambiguous identity, fewer than 3 games before the prediction.
- **First tries:** reading the input boxes failed the point-in-time check for every game (for a past game the boxes show today's latest 10); the store-based method passed 11 of 12 in a dry run.
- **Tests:** 6 unit checks in `tests/run-learner-fix-tests.js`, including a game that finished 1.5 h after the prediction never entering the window.
- **Resumable:** runs twice daily until every game is rebuilt.

### 12.4 Locked notes

| File | Numbers | Notes |
|---|---|---|
| `index.html` | #189–#202 added for every fix of this session (repair v2, brain-veto shadow, evidence engine, runner, live L10, 10-game recency weights, Live polling, forecast-only NO PLAY, promotion applier, shadow guard, shadow runner + rebuild, purge retired, archive queue v2, mid line/suspended lines) | #194 explicitly supersedes the unnumbered 2026-12-03 "last-five recency weighting" lock, by your Last-10 order |
| `new-worker.js` | Own sequence from #1: the stray **#18** (it continued index.html's numbering) is now **#7**; new #8 DO budget, #9 evidence route, #10 purge retired, #11 Cloudbet suspended lines | Worker #1–#11 are contiguous |

`index.html` keeps its historical numbers. Its duplicates (15, 61, 111, 148, 178, 180, 183, 185, 187) are the same item noted at several code sites, not collisions. Its gaps (#1, 29, 32, 91, 101–103, 121) are left alone because docs, tests and director records cite existing numbers (e.g. #111, #180).

### 12.5 Rebuild V2: venue windows, strict current season, exact competition (BB-L10-RECONSTRUCT-V2, #199)

The second pass rebuilt every saved game again, so the rebuilt inputs match the live engine's strict rules:

- **Overall Last-10:** current season only (the live `bbStrictL10Window`), filtered to the game's exact competition id. A team with fewer than 10 current-season games before the prediction is marked `CURRENT_SEASON_INCOMPLETE`; the live engine gives NO PLAY in that case. Last season's games never fill the overall window.
- **Venue (home/away) windows:** one per team, for the side it actually played in that game. They are built like the live venue rows: current season first, topped up from the previous season only when there are fewer than 10 ([AUDIT-LOCKED #180]), with the FT/half/quarter cohorts ([AUDIT-LOCKED #148]) and the same point-in-time cut. `formEligibleN` (venue rows inside the overall window) is stored for the home-court form.

**Results of run 49245957870 (2026-12-14, 08:37–10:45 UTC):**

| Measure | Games |
|---|---|
| Legacy settled games | 559 |
| Rebuilt and stored in R2 (V2) | **365** |
| Full current-season Last-10 (FT) | 279 |
| Current season incomplete (live would give NO PLAY) | 86 |
| Exact competition match | 365 (0 by league only) |
| Both venue windows full (10 each) | 307 |
| Venue windows partial | 58 |
| Venue windows topped up from the previous season (#180 rule) | 267 |
| Full 1H / Q1 / Q4 windows | 279 / 211 / 211 |
| Refused (never uploaded) | 194 |

Each chunk (a fresh browser) retried the games refused by earlier chunks, so the run's refusal counts (627 / 348 / 142 / 18) count the same games several times. Since commit 9eaf8d2, later chunks skip games already refused in the same run, and the job reports unique refusals by league. The next scheduled run still retries them.

### 12.6 iPhone input fixes (#203, #204)

- **No zoom on tap or double tap (#203):** iOS Safari zooms into any input whose text is smaller than 16 px, and old code had 7 such inputs. On touch devices every input, select and textarea is now at least 16 px. Inputs, buttons, links and sections get `touch-action: manipulation`, which turns off double-tap zoom. Pinch zoom still works.
- **Handicap box keyboard (#204):** `#hcpMarket` used a numbers-only keyboard with no minus or plus sign. It now opens the normal text keyboard (`inputmode="text"`), with autocorrect and autocapitalise off.
- Checked in an iPhone 13 emulation: 0 inputs under 16 px, and the handicap box opens the text keyboard.

### 12.7 Workers daily request limit (F-073, fixed: BB-WORKER-BUDGET-V1, #206)

- **Symptom:** at 11:02 UTC on 2026-12-14, Cloudflare warned that the account had used 94% of the Workers free plan's 100,000 daily requests.
- **Cause:** the new headless jobs. Each game load fetches the teams' stats through the Worker's provider proxy (`/?url=`, `/bb/c?url=`) and looks up Cloudbet lines (`/sporty/*`). Each fresh browser also restores the learner vault (about 90 requests).
- **Today's main user:** the rebuild runs, with about 1,700 game loads between 07:11 and 11:04 UTC. About 940 of those loads were the same refused games being retried by later chunks; that was fixed at 10:46 UTC (9eaf8d2).
- **Also wasted:** headless pages polled `/sporty/live`, and the rebuild looked up lines for past games that never use them.
- **Fix:**
  - The shadow guard counts every Worker request by route and caps each page session (`?workerCap`).
  - The job counts in the browser too and caps each run (`BB_WORKER_RUN_CAP`): rebuild 5,000, slate 4,000.
  - Finished learner uploads are never cut off by the cap.
  - A game whose fetch the cap interrupted is refused (rebuild) or not uploaded (slate), so no partial inputs reach the learner.
  - `/sporty/live` is never polled in headless runs, and `/sporty/*` is skipped when rebuilding.
  - The slate runs every 6 h (was 3 h) and the rebuild once a day at 02:11 UTC (was twice). That is at most about 21,000 requests a day for the headless jobs.
- **Today only:** both headless workflows were paused at 11:05 UTC until the 00:00 UTC reset.
- **Partial result from the cancelled retry run 49268480378:** it rebuilt 98 games that the V2 pass had refused (temporary fetch failures), so about 463 of 559 games are now rebuilt.

### 12.8 Fast re-predict from the shadow job's saved inputs (BB-FAST-REPREDICT-V1, #207)

Owner order (2026-12-14): re-predicting a game the shadow job already predicted should not start from scratch.

- **Capture (shadow page):** the snapshot is taken after the stats fetch and before the engine runs. It holds:
  - every stats input box (both sides, H2H, quarters, checkboxes);
  - the match state the fetch set: team ids, fetch meta, fetch context, injuries, and every `window.__*` value that changed from the fresh page (e.g. the strict L10 verification);
  - the two teams' games from the quarter store (≤ 250);
  - the fixture option;
  - for the check only: the lines and the resulting pick signature (market, pick, line, projection, edge, grade).
- **Check (clean page, `verifyFast=1`):** before upload, the job opens a separate page that has no fetched data, uploads nothing and looks up no lines. That page applies each snapshot through the normal fixture tap, sets the same lines, runs the engine and compares signatures. Only identical results are marked `verified`; anything else is removed before upload, and the job logs the first difference.
- **Use (owner's device):** `pickFixture` applies a snapshot instead of the stats fetch only when all of these hold:
  - it is verified;
  - it is under 18 h old (no team plays twice within 18 h, so neither team can have played since);
  - the game has not started.

  The lines are still fetched at that moment. The status shows when the stats were saved, with a **Refresh stats** button that forces a full fetch.
- **Housekeeping:** snapshots are capped at 200 KB. Expired snapshots are pruned from the device's saved learner records.
- **One upload per record:** shadow pages upload only through the runner's own calls, which carry a marker the guard strips before sending. The learner's background sync can't upload, so no record is uploaded before its snapshot is checked.
- **Tests:**
  - `tests/run-fast-repredict-tests.js` runs the real app headless. A snapshot from one page, opened through the fixture tap on a fresh page, skips the stats fetch and gives identical picks; stale, unchecked and started-game snapshots are refused.
  - `tests/run-learner-fix-tests.js` has 5 guard and flow checks.
  - A manual run of the check page passed a good snapshot and rejected a tampered one with the first difference.

### 12.9 Auto picks in Tracked Picks (BB-AUTO-PICKS-V1, #208)

The owner's orders (2026-12-14):
- "show normally in tracked picks page and engine as normal predictions";
- "Let it count";
- "Don't let No play games show in the tracked picks page … It should be known to the learner only".

How it works:
- **Shadow run:** it still writes nothing to the tracker. With each learner record it keeps the picks a normal tap would have tracked (`autoTrackedPicks`), using the same filter as a normal run: real picks only, never NO PLAY.
- **Owner's device:** `bbAutoPicks.importAuto` runs 90 s after boot and then every 10 min, in step with the learner vault sweep. It adds those picks through `addTrackedPicks` and `forceTrackerSaveNow`, the path every normal prediction uses, so they sync, settle and count in the main record like any pick.
  - Each pick is marked `autoPick`, shown with an **AUTO** badge, and covered by an **All / My picks / Auto** filter.
  - A game and market the owner already holds a pick for is never replaced.
  - A learner record is imported once.
  - Records older than 7 days are not imported.
- **NO PLAY** rows stay in the learner only.
- **Tests:**
  - `tests/run-auto-picks-tests.js` runs the real app headless and makes 7 checks: import, NO PLAY excluded, owner pick kept, no duplicates, badge, filter rows, no page errors.
  - `tests/run-learner-fix-tests.js` has 2 static checks.

### 12.10 Later-game leak in rebuilt and repaired windows (F-074, fixed: V3, input repair v3)

- **Defect:** the app's game store keeps start times in Unix **seconds**. The Last-10 rebuild (`rStoreSeries`) and the input-repair path (`bbIRFactsTeamGames`, repair v2) passed them to `pointInTimeWindow`, whose cutoff is in **milliseconds**. Every stored game therefore looked finished long before the prediction, so a window could include games played after the pick.
- **Affected:** every rebuilt record (V1, V2; about 463 games) and every input repair v2.
- **Fix:**
  - The Evidence Engine converts any time below 1e11 from seconds to milliseconds (`asMs`) for both availability and ordering. The shared file and its inline copy stay byte-identical.
  - The rebuild converts store times explicitly too.
  - The engine accepts only `BB-L10-RECONSTRUCT-V3` rebuilds. V1/V2 records are ignored and the legacy record of the same game stays in use until its V3 rebuild exists.
  - `BB_INPUT_REPAIR_VERSION` is now 3, so every older repair is ignored and redone.
- **Settled rows without a final value (884 rows were quarantined for `result_without_actual_value`):**
  - The V3 rebuild fills the missing final value from the stored final of the same game (`rStoreScores`, `rFillActuals`). It uses the learner's own settlement functions (`bbALActualForMarket`, `bbALScoreResult`).
  - A value is filled only when its grade equals the saved result. A disagreement is recorded as `actualValueConflict` and never filled.
  - Full-time totals of overtime games are never filled, because the store has no OT points.
  - The rebuilt record also gets the exact competition id when the rebuild has it.
- **Tests:**
  - Evidence: seconds and milliseconds give the same window; a later game never enters; pre-V3 rebuilds are ignored; slimmed V3 rebuilds are accepted.
  - Learner fix: a store in seconds gives exactly the same windows; 5 final-value checks (fill, conflict, overtime, away side, inconsistent periods).

### 12.11 Settlement while the app is closed; paused markets; debug page

- **Finished games "waiting for result":** the Worker's settler (DO `settleTick`) only *fetches and stages* final results in R2 (`settle/<eventId>`). Applying them to the learner records happened only in the owner's open app (`bbSettlePull` and `bbOmega.catchUpSettle`), so finished games waited while the app was closed.
  - Now every whole-slate run (every 6 h) runs those same settle passes headless before it predicts (`settleHeadless`, BB-HEADLESS-SETTLE-V1):
    - the staged Worker results;
    - provider result feeds;
    - the game store.
  - It uploads only the records whose results changed, through marked uploads. The job logs how many records were settled and how many finished games are still waiting.
  - Games no source can settle within 7 days are still removed by the existing 7-day purge (`bbALPurgeUnsettledRecords`), so nothing waits forever.
- **Paused markets (verified, no change needed):** a paused pick becomes NO PLAY for the owner, but the learner records it as `gateClass: AUTO_PAUSE` and grades it after settlement.
  - The scope recovers by itself after 20 decided paused picks reach at least 55% (or break-even + 2%), or after a 28-day cooldown (probation).
  - No step asks for permission.
  - Headless settlement now keeps this running while the app is closed.
- **Debug page:**
  - The manual "☁️ R2 Round-Trip" button was removed (owner order). The probe function stays for tests.
  - An offline headless boot logs no non-network errors.
  - Service-worker registration no longer reports an error when the browser gives no registration object.

### 12.12 A real PIN lock (BB-PIN-LOCK-V2; Worker #15, index.html #209)

- **Before:**
  - The PIN's salted SHA-256 sat in index.html, so anyone could brute-force it offline in under a second (at most 10^6 PINs).
  - Setting `engineUnlocked=yes` in browser storage skipped the lock.
- **Now:**
  - **Where the PIN lives:** the PIN is a Worker secret (`BB_ENGINE_PIN`, synced from the GitHub secret of the same name by `deploy-worker.yml`) and never appears in the page.
  - **Checking a PIN:** `POST /lock/v1/unlock` compares it in constant time.
  - **Lockout:** after 4 free wrong tries, each wrong PIN doubles a wait, from 30 s up to 1 h. The counter is kept in R2 by hashed IP.
  - **Unlock token:** a correct PIN returns a 12 h HMAC-signed token (`v2.<exp>.<hmac>`, keyed by the PIN, so changing the PIN revokes every token).
  - **Every app open:** the app re-checks its token with `GET /lock/v1/check`, one Worker request. A storage flag alone never unlocks.
  - **No connection:** if the lock server can't be reached, only a still-unexpired Worker token or legacy session opens the app.
  - **Until the secret is set:** the Worker answers `configured:false` and the earlier local lock stays in force.
- **Tests:** `tests/run-pin-lock-tests.js` has 11 Worker checks and 6 app checks (real app, headless).

### 12.13 Learning & Backtest page redesign (BB-LEARN-TIDY-V1, #214)

- **"At a glance" card at the top:**
  - predictions saved (NO PLAY included);
  - settled;
  - games waiting for results (settled automatically every 6 h);
  - distinct games;
  - a line saying everything runs automatically and nothing needs permission.
- **Detail boxes collapsed by default:** the OMEGA `sec()` boxes now default closed, and the observer collapses any other box once. A box the owner opens stays open on later visits.
- **No duplicates:** the Copy/Download buttons appear once.
- **Lighter cards:** card spacing and radius are softened.
- **Core Lab:** its title now says "Last 10" (the live engine uses Last 10).
- **Result:** the page is 3,976 px tall on a phone, down from 8,188.
- **Display only:** every box still computes and runs exactly as before.

### 12.14 Permanent deletion of unrepairable records (BB-PURGE-UNREPAIRABLE-V1, #219)

- **Owner order (2026-12-14):** "delete all 137 truly unfixable records permanently".
- **What counts as unrepairable:** a learner record whose every market the Evidence Engine classifies `UNREPAIRABLE`. That means no game date and no game ID, so it can never be placed in time, rebuilt or settled.
- **How it is deleted:** on the owner's device, 3 min after boot and then daily, through `bbALDeleteBatches`. That removes the record locally, tombstones it, and deletes it from R2.
- **Kept deleted:** the legacy tracker importer now skips tombstoned ids, so a deleted record never returns.
- **Never touched:** anything repairable or gradable. The pass never runs in shadow pages.
