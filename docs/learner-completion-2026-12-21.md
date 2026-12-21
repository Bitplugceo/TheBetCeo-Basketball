# Basketball learner — post-repair completion report (21 Dec 2026)

Start HEAD 36d7591 (repair 9b77af0, audit docs/learner-audit-2026-12-21.md). Work commits: 58b5650 (code) and this report commit.
Evidence labels: **[SRC]** verified by source code · **[TEST]** verified by automated test · **[SIM]** verified by synthetic simulation · **[REAL]** verified on real saved data · **[PROD]** verified in production · **[NOT]** not verified.

Synthetic results below show how the *procedure* behaves when the truth is known. They are not evidence that any setting makes money. A successful deploy is not evidence that the learner is statistically reliable.

## 1. Repairs preserved (§2)
- Incumbent-gated promotion, registry v2 (champion, challenger, history, rejected), safe reopen, buffer gating, and the Last-10 rebuild all still pass their original tests. learner-repair passes 72/72 and page learner-repair 13/13. **[TEST]**
- Two fixture changes were needed because the new checks are stricter. Neither weakens a test:
  - Fixture games are spaced 6 h apart instead of 1 h, so harm monitoring has at least 5 days of evidence.
  - Unverified "fake" games get their own team names, so the new duplicate filter does not merge them into real games.

## 2. Defects found after the repair and fixed (engine and inline copy byte-identical, checked by a parity test)
| # | Defect | Fix | Evidence |
|---|---|---|---|
| D1 | The canary and champion harm checks were a repeated one-sided 5% test, re-run on every run with no correction. In the 100-seed simulation of the old monitor, a setting of exactly equal value was rolled back 34–37% of the time. A genuinely better champion was rolled back 11–22% of the time. | `harmSequence`, `canaryMonitor` and `championMonitor` now use an always-valid one-sided normal-mixture confidence sequence. Its variance is max(plain, day-clustered, lag-1 Newey-West day-clustered). It needs at least 20 games over at least 5 game-days. Champions are also checked in 90-day epochs at α/2·6/(π²j²). | [SRC] [TEST] [SIM] |
| D2 | Canary PASS could be re-tested at every run. | Planned looks at 40, 80, 150 and 300 games at α/4 each, with a look ledger (`passLooksUsed`) kept in the registry. A delayed run tests once with the summed alpha. Expiry spends the unused alpha once. Re-running on the same evidence returns the same verdict and spends no look. | [TEST] [SIM] |
| D3 | The same game saved under two event keys was counted twice. | `dedupeGames` in `flatten` merges games with the same sorted team pair on the same UTC day. Across leagues they merge only when the finals agree. The count is reported as `duplicateRowsDropped`. | [TEST] [REAL]: 51 rows dropped in production |
| D4 | Last-10 settings were scored on games that had only 5–9 history games. | `windowOk` requires a history depth of at least the window, for both training scores and fresh diffs. Last-15 and Last-20 were removed from the report. Only windows 5 and 10 exist. | [SRC] [TEST] |
| D5 | Partial pooling was described but not wired into the search. | `projectionPrior` and `thresholdPrior` shrink league training scores toward other compatible-format leagues (mean final 0.8–1.25×). They use only games up to each league's training cut-off, never the league itself. Weight k = 40·m/(m+40). Validation and holdout stay strictly local. | [TEST] [SIM] |
| D6 | Threshold metrics mixed recorded plays with counterfactual opportunities (threshold-blocked and AUTO_PAUSE shadow picks). | `policyMetrics` now separates `recordedPlays` from `counterfactualOpportunities`, with an `autoPaused` count. AUTO_PAUSE returns are labelled counterfactual and never counted as betting results. | [SRC] [TEST] |
| D7 | Auto-pause: a sparse losing scope reopened again and again on the evidence-free cooldown. | One probation per pause chain. It resets only after a CUSUM recovery or after 20 decided picks at or above break-even. The pause **trigger** is unchanged. | [SIM] [TEST] |
| D8 | There was no read-only production check. `verify=1` uploads the report and advances the registry, so it is NOT a dry run. | `BB_EVIDENCE_DRY=1` (workflow input `dry_run`): every non-GET request except the PIN unlock is refused, every request is logged, the registry is re-read and compared, and runAll is checked to be deterministic. Any write fails the job. | [TEST] [PROD] |

## 3. Sequential harm monitoring (§3) — 1,000 seeded runs per cell, Wilson 95% CI [SIM]
Tool: `node tools/monitor-sim.js` (`--old` compares against the previous monitor, `--full` runs end-to-end through advancePromotions).

| Scenario | Canary rollback | Canary PASS | Champion rollback (within about 1 yr) | Median games to decision |
|---|---|---|---|---|
| identical setting | 0 [0, 0.4%] | 0 | 0 [0, 0.4%] | — |
| equal value | 1.0% [0.5, 1.8] | 4.1% [3.0, 5.5] = false promotion | 1.1% [0.6, 2.0] | canary 180 games / 60 days (expiry) |
| slightly better | 0.2% | 10.0% [8.3, 12.0] | 0.2% | — |
| materially better | 0 | 37.4% [34.5, 40.4] | 0 | — |
| slightly worse | 3.1% (correct) | 1.4% [0.8, 2.3] false promotion | 11.7% (correct) | champion 535 |
| materially worse | 34.5% (correct), 0 PASS | 0 | 99.6% [99.0, 99.8] | champion 306 games / 102 days |
| random daily noise | 1.3% | 2.7% | 1.6% | — |
| changes over time (better for 60 days, then worse) | 0 | 18.5% (it really was better during the canary window) | 63.7% caught after the turn | 779 |
| missing observations | 0.4% [0.2, 1.0] | 2.9% | 0.4% | — |
| delayed / skipped runs | 0.9% [0.5, 1.7] | 3.8% | 1.0% [0.5, 1.8] | — |

- With the old monitor (100 seeds), the same scenarios gave false rollbacks of 24–37% and rolled back a better champion 11–22% of the time.
- End-to-end runs through `advancePromotions` agreed with the stand-alone monitor in 40/40 runs (1,000-seed file) and 50/50 runs (100-seed file). A game cannot be counted twice: events are deduplicated, and each look is spent once.
- **Trade-off (stated plainly):** harm is now detected more slowly. A materially worse champion is rolled back with a median of about 306 games, against 42 before. A canary that is only slightly worse usually *expires* rather than being rolled back, so it never becomes champion. That is safe, but a canary that is only slightly better also usually expires: PASS rates are 10% for slightly better and 37% for materially better.

## 4. Partial pooling (§4) — 200 seeds per cell [SIM], `node tools/pooling-sim.js`
Pooled and unpooled searches run on identical games. The chosen setting is scored against the truth measured on 4,000 games. "Gain" is the true change in MAE in points (negative is better).

| League / size | Correct window chosen (pooled vs unpooled) | Truly better top pick | True gain of top pick | Validated | False validation |
|---|---|---|---|---|---|
| fast, 100 (small) | 63% vs 48% | 76% vs 63% | −0.125 vs −0.093 | 0 vs 0 | 0 vs 0 |
| fast, 250 (medium) | 65% vs 55% | 95% vs 91% | −0.239 vs −0.233 | 6.0% vs 4.5% | 0 vs 0 |
| fast, 600 (large) | 67% vs 61% | 100% vs 100% | −0.283 vs −0.288 | 17% vs 16% | 0 vs 0 |
| stable, 100 | 90% vs 78% | 52% vs 41% | +0.038 vs +0.093 | 0 vs 0 | 0 vs 0 |
| stable, 250 | 96% vs 94% | 55% vs 53% | +0.006 vs +0.020 | 1.5% vs 1.5% | 0.5% vs 0.5% |
| stable, 600 | 99% vs 99% | 57% vs 57% | −0.006 vs −0.001 | 4% vs 4% | 2% vs 2% |

- Pooling helps most in small leagues, does little by 250 games, and is neutral by 600, which is what partial pooling should do.
- Pooling does not change false validation. The 0.5–2% in the stable league is the same with and without pooling, comes from the validation stage, and involves near-zero true differences.
- The small-format league (base 75) was excluded from the parent every time. **[TEST]** covers training-only parents, no self-pooling, insufficient-parent labelling, and duplicate prevention.
- **[REAL]** In production, pooling was used 0 times and not used 29 times. No league scope yet has 30 or more compatible parent games before its cut-off together with enough local data to reach the research tier. So pooling is wired in and safe, but has no effect on today's data.

## 5. Last 5 and Last 10 only (§5)
- **[SRC]** I traced the data path:
  - The page's `bbStrictL10Window` sorts newest first, removes duplicate events and keeps one season.
  - `parseSeries` keeps at most 10 values (both copies).
  - `captureSeries` feeds `omegaCtx.series`, which becomes `seriesDepth` on the stored record.
  - The engine's `windowOk` then gates every score.
- A team with 6 games has seriesDepth 6. It is never scored as Last-10, and is scored only by Last-5 settings. **[TEST]** (completion test D4).
- **[REAL]** The production data has 5,918 Last-10-eligible events and 1,236 Last-5-only events. No other window exists in the engine, the report or the page.

## 6. Power analysis (§6) — threshold learner, 1,000 seeds × 3,000 games per scenario [SIM], `node tools/learner-sim.js`
| Scenario | Validated | Became champion | False promotion |
|---|---|---|---|
| genuine (4 → 6 is a real but modest gain) | 9.7% [8.0, 11.7] | 1.7% [1.1, 2.7] | — |
| genuine_strong | 77.8% [75.1, 80.3] | 54.6% [51.5, 57.7] | — |
| neutral, slightly_worse, much_worse, noise, invalid_identity, train_win_forward_fail, non_stationary, slightly_harmful_candidate | 0 [0, 0.4%] each | 0 [0, 0.4%] each | 0 [0, 0.4%] each |

- In both genuine scenarios the median canary decision came after about 301 fresh games.
- **Conclusion:** the learner is conservative.
  - Zero false promotions across 8,000 null runs.
  - Strong real gains are usually found.
  - A modest real gain is missed about 90% of the time on 3,000 games. That is the price of the current bounds.
- **ROI-bound A/B (not adopted):** I loosened only the candidate-profitability bound (`alpha: ALPHA/family` → `2·ALPHA/family`) and ran 200 seeds.
  - genuine: validated 27.5% (champion 5%).
  - genuine_strong: validated 94.5% (champion 63.5%).
  - 0 false promotions in 7 null scenarios (each with an upper CI of 1.9%).
  - This would be a safeguard relaxation made only to promote more often. The brief forbids that without the owner's decision, so **the bound is unchanged**. The owner can decide; the data to decide with is here.

## 7. Threshold experiments (§7)
- **[SRC] [TEST]** AUTO_PAUSE rows are counterfactual: they are shadow picks that were not played. They now count only in `counterfactualOpportunities` (with an `autoPaused` count), never in `recordedPlays`.
- **[SRC] [TEST]** Thresholds are pooled as multiples of each league's own threshold.
- **[SRC]** The profitability bound is unchanged.
- **[REAL]** 4 threshold scopes are PROMISING, all held back for too few validation plays (3–17): ALL|ft thrmult, ALL|q2, ALL|q3 and ncaa|ft.

## 8. Buffer provenance (§8)
**[SRC]**:
- `bbBufMidLine`, `bbBufMidEdge`, `bbBufMidPick` and `bbBufMidPrice` are captured before the line moves.
- Every `bbBuf*` key is in the capture list.
- The engine's `BUFFER_MARKETS` matches the page's `BB_BUFFER_MARKETS`. The page buffer-line test passes 20/20.

## 9. Auto-pause (§9) — 2,000 runs × 200 picks [SIM], trigger unchanged
| Scope | Rate | Reopens (before → after) | Picks played (before → after) |
|---|---|---|---|
| 40% win | 3 picks/day | about 0.03 → about 0.03 | essentially unchanged |
| 40% win | 0.5/day | 4.17 → 1.09 | 139.6 → 61.2 |
| 40% win | 0.2/day | 5.4 → 1.1 | 172.6 → 61.1 |
| 60% win | 0.2/day | 0.72 → 0.66 | 196.4 → 193 |

A losing scope with few picks no longer bleeds through repeated cooldowns. A winning scope is almost unaffected. Auto-pause stays live.

## 10. Production verification (§10)
- **[PROD]** Deploy and Pages runs on 58b5650 succeeded: 50815546796 (Deploy basketball worker) and 50815542909 (Pages).
- **[PROD] [REAL]** I ran a genuine read-only dry run as run 50815666880 on 58b5650 (workflow_dispatch, `dry_run=1`).
  - Requests sent: PIN unlock POST ×1, batch GETs ×6, base GET ×1, promotions GET ×2.
  - **0 writes sent; stored registry unchanged; runAll deterministic.**
  - Data: 4,783 records → 12,435 rows, 1,954 games, 1,075 settled, 814 gate-verified settled.
  - Experiments: 2,200 experiments, 21 tested this run: 18 REJECTED, 4 PROMISING, 1 VALIDATED, 2,177 insufficient evidence.
  - VALIDATED: `projection:ALL|h1_team_b`, setting Last-10, offence weight 0.5, H2H cap 0.15, λ 0.9.
    - It cut error by 0.16 pts/game on 119 unseen games (95% CI −0.244 to −0.073, Holm p=0.00047).
    - It held on 115 later games.
  - The stored registry holds 1 entry: canary `projection:ALL|h1`, still COLLECTING (10 games over 2 days).
- **[NOT] What will happen next without anyone acting:** no scheduled Evidence Engine run has used the repaired code yet. The last one was 05:41 UTC on 5d1b88c, and the schedule is `17 */6 * * *`. The next scheduled run will upload the report and **start a 20% canary for `projection:ALL|h1_team_b`**. That is normal operation of the existing system, not something this work triggered. I did not write to the registry, change live settings, or trigger a promotion.

## 11. Tests (§11) [TEST]
Full suite: **24 files, 369 checks, 0 failures**, including every page test. Baseline before this work was 22 files and 320 checks.
- New: `tests/bb-learner-completion.test.mjs` (41) and `tests/bb-evidence-dryrun.test.mjs` (8: mock worker plus spawned job).
- `node tools/sync-inline-engine.js --check` keeps the page's inline engine identical to `shared/bb-evidence-engine.js`.

## 12. Architecture (§12)
- AUDIT-LOCKED sections, the pause trigger, CFG and live settings are untouched.
- No research-only learner was activated. The browser still runs `runAll` with `advancePromotions:false`.
- Engine VERSION is still bb-evidence-v2.0.0. The new registry fields (`passLooksUsed`, `monitorPolicy`) are additive.

## 13. What is NOT verified / honest limits
- **[NOT]** Whether any learned setting improves real betting returns. Nothing here shows profitability.
- **[NOT]** Behaviour of the first scheduled run on the repaired code, including the h1_team_b canary start.
- **[NOT]** Real-world calibration of the harm monitor. Its error rates are synthetic and assume day-level clustering with lag-1 dependence.
- **[NOT]** Pooling's effect on real data. It has not yet been used in production.
- Power at histories longer than 3,000 games was not rerun at 1,000 seeds.
- Accepted costs of the stricter design: harm is detected later (§3), and modest real gains are often missed (§6).

## 14. Reproduce
```
node tools/monitor-sim.js --seeds 1000 --json        # §3
node tools/pooling-sim.js --seeds 200 --json         # §4
node tools/learner-sim.js --seeds 1000 --events 3000 --json   # §6
for t in tests/*.test.mjs; do node $t; done          # §11
gh workflow run evidence-engine.yml -f dry_run=1     # §10, read-only
```
