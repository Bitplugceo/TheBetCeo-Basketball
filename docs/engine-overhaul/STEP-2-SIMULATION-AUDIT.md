# Step 2 Audit — Unified Full-Market Simulation (AUDIT ONLY, no live changes)

**Date:** 2026-12-13. **Mandate:** audit the existing simulation engine end to end,
record what exists, what is verified, what is assumed, and what must be repaired or
proven later — **without changing any live prediction code**. Every code reference below
was read in the shipped `index.html` at commit `1206fc0`.

---

## Stage 1 — What the simulation actually is

Entry point `bbBuildUnifiedFullMarketSimulation(opts)` (~:8664), config
`BB_UNIFIED_SIM_CONFIG` (Object.freeze, ~:8508):

| Property | Value |
|---|---|
| version | `unified_full_market_sim_v4_regulation_periods_ot_inclusive_ft` |
| simulations | 6,000 |
| minValid | 5,000 (samples below this are invalid, not silently used) |
| probabilityTolerance | 1e-9 |
| directionConfidenceZ | 1.96 |

It is a **paired full-game outcome sampler**, not a per-market re-sampler: Team A and
Team B regulation scores are drawn jointly once, and every market summary (total,
margin, winner, handicap, H1/H2, quarters, over/under/push) is derived from that same
sample array (`markets[mk] = bbUnifiedSimSummary(arr, line)`, ~:9169). Provenance is
independently checkable per pick via `bbVerifyUnifiedSimulationProvenance(p)` (~:9399).

**Calculation path upstream:** the simulation does NOT read any raw form windows itself.
It receives already-computed projections (`opts.teamAFT/teamBFT`, H1/H2 means, quarter
meta) from the main projection pipeline — which since BB-L5L10-BLEND-V1 /
BB-H2H-10-RAMP-V1 / the venue work uses the L10 recency blend, H2H ≤ 10 verified
meetings and sample-size-shrunk venue evidence.

## Stage 2 — Distribution coherence (invariants)

Verified by reading the generation and summary code:

- **Total = A + B and margin = A − B hold by construction**: full-game samples are the
  paired `(A, B)` draws; totals and margins are computed from the same pairs, never
  sampled separately.
- **Covariance is feasible or the simulation refuses**: `rawRho =
  (ftSd² − aSd² − bSd²) / (2·aSd·bSd)` must lie within ±0.85 or the run fails with
  "covariance is infeasible … refused instead of clipping" (same for H1). No silent
  covariance clipping exists.
- **H1/H2 reconcile with FT**: `[AUDIT-LOCKED I24]` — two-period simulations allocate
  H1/H2 per row with `H1 + H2 = FT` enforced exactly per team; `independentHalfMarkets`
  is permanently `false`. H1 means are proportionally rescaled to the FT anchors, so
  half markets cannot contradict the full game.
- **Quarters respect the competition format**: quarter sampling only activates when
  `periods === 4`, `quarterModelOk === true` and validated four-period history exists;
  quarter samples exclude overtime; offense/defense shape blending weights are clamped
  to 0.3–0.7. `quarterReason` records why quarters are on/off per run.
- **Settlement scope is explicit and user-approved**: `[AUDIT-LOCKED @:9461]` — the
  model is regulation-only by director-approved design; every pick carries
  `simulationSettlementStatus` distinguishing a regulation-only line from an
  operator's overtime-inclusive line, and an unverified competition format forces
  NO PLAY rather than an unsafe simulation.

**Audit finding (gap, not a defect):** these invariants are enforced in code but have
**no executable test file** — no test in `tests/` exercises
`bbBuildUnifiedFullMarketSimulation`. Stage 5's recommendation (below) is to add them
before any Step 2 repair work.

## Stage 3 — Uncertainty: what is measured vs assumed

`bbUnifiedSimParam(league, marketKey, fallback)` resolves every market's SD through
`bbSignalModelParams` (~:1971) in a strictly labelled priority chain, and the source is
carried on the result (`sd.source`):

1. **Verified forecast-error ledger** — per league + market-bucket, temporally safe
   (`bbSignalLearnedAt(cutoff)`; unresolved replay cutoffs fail closed to an empty
   learned set, audit-locked #60), scoped to competition/season when `n ≥
   BB_SIGNAL_MIN_FIT_EVENTS`, prior-shrunk `n/(n+BB_SIGNAL_PRIOR_EVENTS)`, carrying
   `forecastErrorSD`, `forecastErrorN`, bias and scope.
2. **League-scaled conservative prior** — `BB_SIGNAL_SD_DEFAULTS[bucket]` scaled by the
   league's volatility limit vs the NBA reference limit. This is an **assumption**, but
   an honest, bounded and documented one.
3. **Conservative fallback prior** — the hardcoded fallback (e.g. 10/12).

The engine therefore already distinguishes measured from assumed uncertainty and labels
which one produced a given run. **Audit finding:** no defect found in the honesty
machinery; the open question is empirical coverage per league×market (how often level 1
is actually available), which cannot be answered until settled archives accumulate.

## Stage 4 — Calibration: what is possible now vs later

Genuine probability calibration (Brier, log loss, reliability diagrams, interval
coverage, chronological out-of-sample) **requires settled predictions with their exact
pre-game snapshots**. This is exactly what Step 1's Decision 7 gate now produces: every
accepted pick's full snapshot and window identities are checksum-verified in R2
*before* its result is known. The historical baseline was reset (Step 4 retirement
purge), so:

- **Now:** mathematical invariants, distribution coherence and uncertainty-labelling
  can be verified (this audit + the Stage 5 tests below).
- **When sufficient verified settled picks accumulate:** run chronological calibration
  by league × market using the archived snapshots. Predictions labelled 70% must win
  ≈70% of the time; the archive preserves exactly what was claimed and what the inputs
  were, with no future-data leakage possible (the snapshot is sealed at prediction
  time and read-back verified).

The review's caution is adopted as a standing rule: **calibration numbers must not be
quoted from small, unrepresentative or non-chronological samples**, and the learner may
not change live weights before out-of-sample validation.

## Stage 5 — Recommended verification work (to authorise, not yet built)

1. New executable test file extracting the shipped simulation code and asserting, on
   deterministic seeds: total = A + B and margin = A − B for every sample; H1 + H2 = FT
   per team; winner/handicap/over/under probabilities derived from one sample set;
   probability mass within tolerance; minValid refusal below 5,000; covariance-refusal
   path; provenance verification; regulation-only scope flags.
2. Calibration harness consuming Decision 7 archived snapshots (deferred until the
   archive holds enough settled picks).
3. No changes to any `[AUDIT-LOCKED]` block (I24, #60, regulation-only design, bb710
   veto windows) without explicit director unlock.

## On the second review's "critical finding" (bb710 five-game caps)

The finding is **correct about the code but misattributed about the consequence**:

- `bb710RegulationRows` (`Math.min(5, …)`), `bb710FtSeries` (`h2h.slice(0, 5)`),
  `bb710Parse` (`.slice(0, 5)`) and `apRICollectCandidate`'s 5-game windows all serve
  the **710 protected-edge veto/form gate** (`BB_710.recentWindow/h2hWindow = 5` — a
  director-ratified, audit-locked same-market veto policy) and the **AP Reverse Intel
  diagnostic panel** (`BB_AP_REVERSE_INTEL_V1`, its own UI module).
- The unified simulation never calls any of them. Its inputs are the shipped L10
  blend + H2H ≤ 10 + shrunk venue projections.
- The archive captures the full `overallGameRows5` array (legacy name; up to 20 rows)
  in `windowIdentities`, so the exact 5 rows the veto gate consumed are always a
  recoverable subset of the archived evidence.

Changing the veto windows would alter live pick behaviour without backtest evidence and
break an audit lock, so — per this audit's mandate — **no code was changed**. If the
director later wants the veto gate re-scoped to the new windows, that is a separate,
explicitly authorised decision to be validated by the learner/backtest first.

## Bottom line

The simulation architecture is sound in structure (paired outcomes, refused-not-clipped
covariance, joint half allocation, format-gated quarters, honest uncertainty labels,
provenance checks). Its two open items are (a) no executable invariant tests —
recommended as the first authorised Step 2 work item, and (b) empirical calibration —
blocked until the Decision 7 archive accumulates sufficient verified settled picks,
which is now being collected automatically.
