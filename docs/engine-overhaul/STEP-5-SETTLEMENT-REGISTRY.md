# STEP 5 — League-Season-Market Eligibility and Settlement Registry

**Version:** BB-SETTLEMENT-REGISTRY-V1
**Status:** DELIVERED — AWAITING OWNER ACCEPTANCE
**Shipped in:** `index.html` (`/* === BB-SETTLEMENT-REGISTRY-V1 (Step 5) BEGIN === */` block)
**Tests:** `tests/run-step5-tests.js` (28 checks) · CI: `.github/workflows/step5-tests.yml`
**Generated artifact:** `STEP-5-SETTLEMENT-REGISTRY.json` (deterministic, no timestamp)

## What it is

A fail-closed registry that answers, for any (league, market, season) triple, whether the
market is eligible for prediction/settlement and under which scope rules. It executes
`bbSettlementRuleForMarket(league, marketKey, seasonKey)` and
`bbSettlementRegistryReport()` shipped in `index.html`.

## Sources of truth (no invented rules)

- **League period structure:** the existing verified `BB_LEAGUE_FORMAT_REGISTRY`
  (256 league entries; `periods` 2 or 4 with `basis` STANDARD_FIBA / VERIFIED).
  Leagues without a verified entry fail closed as `UNKNOWN_FORMAT`.
- **Market gating:** the code-observed gating in `bbApplyNcaaMen2HRestrictions`
  (quarter markets need four periods; half-team markets are unavailable for the WNBA
  family and NCAA men).
- **Market identity:** the shipped `bbALLegacyMarketKey` alias map (now also covering
  `full_time_total` and `ft_total` spellings).

## Market catalog (17 canonical markets)

`ft`, `handicap`, `winner`, `team_a`, `team_b`, `h1`, `h2`, `h1_team_a`, `h1_team_b`,
`q1`, `q2`, `q3`, `q4`, `q1_team_a`, `q1_team_b`, `hq`, `lq`.

Each declares `requiredPeriods` (the period records settlement must verify), `minPeriods`
(2 or 4) and `modelOtScope`. `hq`/`lq` are derived markets requiring all four quarter
records. `h2` composes regulation **Q3+Q4** only.

## OT scope — never mixed

- **Model scope:** `REGULATION_ONLY` for every market. Overtime is never blended into
  samples or projections (standing Decision 5). H2 = Q3+Q4 regulation.
- **Official scope:** defaults to `UNVERIFIED` for every league-season. Bookmaker-offered
  is never treated as model-validated. A verified `REGULATION_ONLY` or
  `REGULATION_PLUS_OT` official scope can only come from an explicit entry in
  `BB_SETTLEMENT_SEASON_OVERRIDES` (currently empty — no official scope has been
  verified yet). The resolver exposes `modelValidated: false` and
  `bookmakerOfferedEqualsModelValidated: false` unconditionally.

## Current coverage (from the generated artifact)

- 256 leagues × 17 markets = **4,352 rules**: 4,280 ELIGIBLE, 72 INELIGIBLE,
  0 UNKNOWN_FORMAT, 0 UNKNOWN_MARKET.
- The 72 ineligible rules are quarter/derived markets on two-period leagues plus
  half-team markets on NCAA/WNBA-family leagues.
- Selectable leagues absent from the format registry (the honest Step 2 gap) fail closed
  as `UNKNOWN_FORMAT` — they are never assumed playable.

## Honest open items

- Official (bookmaker/competition) settlement scopes are **UNVERIFIED for every
  league-season** until authoritative evidence is supplied; no scope was invented.
- Live-device settlement behaviour is **NOT RUN** (Type D) — this deliverable is
  code-level; the real device run remains mandatory before any later step consumes it.
- Per-season overrides exist structurally but none are populated (no verified evidence).
