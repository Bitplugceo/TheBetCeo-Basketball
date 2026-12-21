# Basketball learner — post-repair completion (21 Dec 2026, work in progress)

Start HEAD: 36d7591. Committed early at the owner's request; full power analysis and production dry run NOT yet run.

## Defects confirmed and fixed (engine + inline copy in sync)
- D1 Repeated one-sided 5% harm looks inflated false rollbacks (SIM, 100 seeds, old monitor): equal setting rolled back 34–37%, genuinely better champion 11–22%. Fixed: always-valid one-sided normal-mixture confidence sequence, day-clustered + lag-1 Newey-West variance, 90-day epoch sequences for champions (`harmSequence`, `canaryMonitor`, `championMonitor`). New monitor (SIM, 1,000 seeds where finished): false rollback 0.4–1% with missing observations and delayed runs; 0–3% elsewhere (100 seeds). Trade-off: harm is detected later (materially worse champion: 99% rolled back within a year, median ~310 games).
- D2 Canary PASS looks now used once each (ledger `passLooksUsed` in the registry); delayed runs test once with summed alpha; expiry spends unused alpha; re-runs on the same evidence never re-test.
- D3 Same game under two event keys counted twice: `dedupeGames` in `flatten`.
- D4 Last-10 settings were scored on games with only 5–9 history games: `windowOk`; L15/L20 removed from the report; only Last-5 and Last-10 exist.
- D5 Partial pooling was not in the search: `projectionPrior` / `thresholdPrior` shrink league training scores toward compatible-format leagues, training cut-off only; validation stays local.
- D6 Threshold metrics now separate recorded plays from counterfactual (threshold-blocked, AUTO_PAUSE) opportunities.
- D7 Auto-pause: sparse losing scopes reopened repeatedly on the evidence-free cooldown (40% scope: 5.4 reopens, 173/200 picks played). Now one probation per pause chain: 1.1 reopens, 61 picks; 60% scope still plays 193/200. Pause trigger unchanged.
- Job: `BB_EVIDENCE_DRY=1` / workflow input `dry_run` is a verified read-only run (writes refused, registry re-read and compared). `verify=1` is NOT a dry run.

## Tests
New: tests/bb-learner-completion.test.mjs (41), tests/bb-evidence-dryrun.test.mjs (8). Tools: monitor-sim.js, pooling-sim.js, sync-inline-engine.js, learner-sim.js extended.

## NOT VERIFIED yet
Full power analysis (1,000 seeds/scenario), pooling simulation results, ROI-bound A/B (bound left unchanged), production dry run, first scheduled Evidence Engine run on repaired code (last scheduled run 05:41 UTC on 5d1b88c, before both repairs). Live registry and live settings were not touched by this work.
