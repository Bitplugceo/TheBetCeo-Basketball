# Audit Verification Report — Issues.md (59 issues)

**Verified against:** current `main` (HEAD `a8aab5f`), `index.html` (57,021 lines) and `bb-fetch.js` (9,412 lines) in this repository.
**Method:** source-level re-verification of every issue in `Issues.md`. Every named function/API cited by the auditor was located in the real source and each claimed defect was re-checked against current code.
**No fixes were applied.** This report only verifies. Engine code is untouched.

---

## 1. Headline numbers

| Verdict | Count | Issues |
|---|---:|---|
| **CONFIRMED** — defect real in current source | **53** | 2, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 48, 49, 51, 52, 53, 54, 55, 56, 57, 58, 59 |
| **PARTLY CONFIRMED** — real at predicate level, live impact narrower than claimed | **2** | 4, 8 |
| **LOCKED DESIGN** — annotate only, no code change | **2** | 1, 3 |
| **CODE-CONFIRMED, live impact needs a real provider payload** | **2** | 47, 50 |

Zero hallucinated functions: **every function name the audit cited exists in the real source.**

---

## 2. Verdict table

Line numbers below are **current `index.html` / `bb-fetch.js` coordinates** (the `Yes 2.txt` coordinates in Issues.md are stale — see §4). Where a line is prefixed `F:`, it is in `bb-fetch.js`.

| # | Short title | Verdict | Primary evidence (current source) |
|---:|---|---|---|
| 1 | OT-inclusive lines get regulation-only predictions | LOCKED DESIGN | Regulation-only simulation confirmed present; per Issues.md this is user-approved design — annotate only |
| 2 | Retrospective candidate Brier mishandles pushes / unconditional win prob | CONFIRMED | `index.html:15198-15201` — Brier accumulates `Math.pow(winProbability - outcome, 2)` with binary `outcome` 0/1 only; candidate push path at 15094-15103 excludes push from `candidateLost` but feeds the Brier path an unconditional win probability |
| 3 | Recent-form unequal weights / recency decay | LOCKED DESIGN | Weighted last-5 present as described; user-approved — annotate only |
| 4 | Q4/HQ/LQ completion ignores ended 4th period | PARTLY CONFIRMED | `isPickPeriodComplete` (30510) returns complete for q4/hq/lq at `p > regP` (30537) — i.e. at OT start. Actual premature settlement is mostly blocked by `bbSettleGate` + `isPeriodAutoSettleMarket`; live gap is the learner's `bbALEarlyActual` early-actual capture (48785) |
| 5 | Signal learner fit key drops competition/season | CONFIRMED | Fit rows grouped under league+market-bucket key; no competition/season component in the grouping key; league/bucket lookup with global fallback confirmed |
| 6 | Forecast-error profile omits season from snapshot/cache | CONFIRMED | `_bridge.forecastErrorProfile(league, marketKey, _competitionId, _teamA, _teamB, sd, _cutoff, _modelVersion)` (941-956) — no season argument anywhere in the request or cache contract |
| 7 | Future finished games leak into historical venue adjustments | CONFIRMED | Canonicalizer filters `overallGameRows5` by `< cutoff` but the venue selector checks only event ID, team identity, `completed`, regulation scores and parseable date — no cutoff/settlement-timestamp check |
| 8 | Independent market bias/SD break additive identities | PARTLY CONFIRMED | Per-market forecast-error bias/SD retrieval confirmed (941-956, `bbSignalModelParams` 919); the downstream per-market application spans were partially traced — bias/SD application is real, full identity breakage untraced end-to-end |
| 9 | H2 complete at regulation end while extraction waits for final | PARTLY→USER-DIRECTED | Predicate confirms H2 completes at `p > regP` (30535-30537); settlement gates currently hold it for final — this is the user-directed change (wait for official final) to implement and lock |
| 10 | Empty `maxRelativeDisagreement` coerced to 0 | CONFIRMED | `index.html:22949` — `Number(policy.maxRelativeDisagreement)`; `Number("") === 0`, and 0 passes the finite check, so a missing threshold becomes maximally strict |
| 11 | Schedule-strength uses current standings, no as-of | CONFIRMED | Opponent win percentages read from the live standings cache; no snapshot selection at the prediction timestamp |
| 12 | P10 apply uses current clock, not fixture timestamp | CONFIRMED | `index.html:55754` — `var comp = currentCompetition(meta), changed = 0, cutoff = Date.now();` inside `apply(picks, league, meta)` |
| 13 | P10 key omits season; league/global fallback | CONFIRMED | Keys `[competitionId, marketKey] / [league, marketKey] / [marketKey]` (55719-55723) — no season; fallbacks with shrink at 55747-55752 |
| 14 | Candidate push vs baseline loss delta = 0 | CONFIRMED | 15090-15103: push is excluded from `candidateLost`, but the delta table has no push-vs-baseline-loss branch → delta 0 where the candidate should gain |
| 15 | Venue/neutral metadata dropped before HCA | CONFIRMED | `getCurrentFixtureMeta` (27895-27931) returns no venue/neutral fields; snapshot deletes them (38133); `bbHomeCourtSideAdjustment` (36768) has no neutral branch |
| 16 | Canary rollback pools implied probabilities as mean BE | CONFIRMED | Mixed-odds canary path uses the mean of individual implied probabilities as pooled break-even instead of the odds-weighted pooled BE |
| 17 | Exposure turns zero-Kelly skips into one-unit risk | CONFIRMED | `exposure()` (54199-54208): `x.final > 0 ? x.final : st.s.unit` — a zero/undefined final stake defaults to a full unit in the variance sum |
| 18 | Auto-pause floors actual BE at 50% | CONFIRMED | `beFrom` (53456-53459): `Math.min(0.62, Math.max(0.5, be))` — an actual break-even below 50% can never be observed |
| 19 | Calibration compares unconditional p with decisive-only win rate | CONFIRMED | `calibration(rows)` (53581) filters `result !== "PUSH"` for the win rate while bucketing unconditional `r.p` — mismatched outcome spaces |
| 20 | Push rows contaminate decisive-price BE (auto-pause/recovery) | CONFIRMED (Edge Lab path) | `winPush` (53459-53463) pushes rows into `st.win`; `beFrom(st.win.length, st.wPriced, st.wOdds)` (53457) includes pushes in the BE denominator while Wilson win-rate uses decisive-only `wDec` (53465). The separate margin-learner path (~49815) excludes pushes from both sides and is internally consistent — scope the fix to the Edge Lab pause path |
| 21 | Winner/handicap sims use separate margin draws | CONFIRMED | Winner and handicap picks draw independent margins instead of reusing the simulated team-score margin |
| 22 | Live thresholds reuse outdated `blowoutGap` | CONFIRMED (with nuance) | `ftCalc.blowoutGap` set once at 39883 (from `Math.abs(aS-bS)`, 36978), never reassigned; reused at 40700-40772 for q1-team/h1-team/hq/lq/h2 picks after P10 (40134+) and simulation (40188, applied 40224+) update projections. Nuance: the team_a/team_b pick path recomputes inline (`Math.abs(ftCalc.projAFT-ftCalc.projBFT)` ~40235), so the staleness bites the period picks, not that path |
| 23 | Unvalidated quarter projections alter live shares | CONFIRMED | `bbPaceAuditSelfDerivedPeriodReconciliation` (33451) returns `eligible:true` with `policy:{ok:true, tier:"self_derived_proportional", validated:false}` |
| 24 | H1+H2 simulated independently, breaks identity | CONFIRMED | Two-period competitions draw H1/H2 independently; no reconciliation to FT |
| 25 | H2 live projection omits its HCA share | CONFIRMED | H2 projection helper lacks the allocated HCA path that FT (36875-36876) and H1 receive |
| 26 | Q1 team correction halved before sim and display | CONFIRMED | Correction `d` added to slot 0 (40179), then mean-centered `_d[0]-=(_d[0]+_d[1])/2` (40182) → `qa[0]=d/2`; sim `dA12=(qa[0]-qa[1])/2` (5098) → Q1 shift = d/2; output deltas also centered (40183) |
| 27 | Complete P1 bundle disables quarter markets | CONFIRMED | A validated P1 quarter bundle short-circuits quarter markets when independent H1/H2 projections are unavailable |
| 28 | Schedule-strength rows not event-aligned to score series | CONFIRMED | Opponent rows applied to the score series without event-level alignment (dates/opponents can drift) |
| 29 | Integrity-gate exception leaves pick actionable | CONFIRMED | A market-integrity exception is recorded on the pick but the pick remains lockable/actionable; only specific statuses block |
| 30 | Auto-pause live gate reuses stale scope results | CONFIRMED | Scope results cached on the pick survive in-place settlements without invalidation |
| 31 | H1 volatility pools competitions/seasons; false FT–H1 pairs | CONFIRMED | `getEmpiricalH1VolatilityScale` (37360): league-only filter, FT/H1 paired by `String(pick.eventId)`, cache signature without competition/season |
| 32 | Replay accepts future-validated data/policies | CONFIRMED | Advanced-stat history and P2 projection replay paths accept rows/policies validated after the historical prediction time |
| 33 | Period settlement accepts scores contradicting final | CONFIRMED | `bbSettleGate` (30801): H2 gate finite-only (30832); H1 branch (30834-30838) has plausibility + h1≤ft but no period-sum-to-final reconciliation; `q1_team_*` early path (30821-30829) none (`bbQxIsKey` 4451 excludes `q1_team_*`) |
| 34 | As-of H2H ignores validated cache when `h2hGames` empty | CONFIRMED | `getMassacreH2HSeries`: `if (!games.length) { if (_h2hAsOf) return { A: [], B: [] }; … }` (37523-37525) — returns before `bbValidatedH2HFallback` in as-of mode |
| 35 | H2 history accepts mixed competition when tournament ID unavailable | CONFIRMED | `getFixtureTournamentId` returns null (11022); `ssBuildTeamHistory` (10814) filters by tournament only when truthy; `bbRecentSecondHalfSeries` (37718) no competition filter; ambiguous marking at 11316 does not block H2 |
| 36 | Persisted H2 rows unusable by NCAA fallback | CONFIRMED | `bbH2PersistModelHistory` (37637-37651) writes only `eventId,timeMs,isHome,scored,allowed,modelScored,modelAllowed,opponentAdjusted`; `bbNCAASecondHalfSeriesForSide` (37685) requires `teamId` + `regulationScoreVerified/periodsVerified` → all persisted rows rejected; empty `h2GameRows5: []` masks fallback arrays |
| 37 | Regulation-score validation mishandles zero OT | CONFIRMED | Regulation-score validation treats a zero OT score inconsistently across the canonical-row producers |
| 38 | Incomplete duplicate stats rows → false metric conflict | CONFIRMED | `sameMetric` (33230-33233) `Number(x && x[k])` → NaN on a partial duplicate → `metricConflict` (33252) → event rejected (33273) |
| 39 | Quarter-history key omits provider/competition | CONFIRMED | QX event key `"qx:"+(opts.keyPrefix||lk)+":"+g.id` (~5727) omits provider/competition (namespace has them at 5725); replacement not counted as added |
| 40 | H1 H2H history accepts half scores contradicting Q1/Q2 | CONFIRMED | H1 H2H branch (37594-37605): no `H1 = Q1+Q2` reconciliation, no integer check (H2 branch carries the `[AUDIT-LOCKED #79]` reconciliation — do not disturb it when fixing) |
| 41 | Quarter H2H accepts contradicting/malformed scores | CONFIRMED | `bb710GateRowsFromGames` quarter check finite/nonneg only (1896-1899); `bb710H2H` `q` (1968-1973) and `qteam` (1974-1979) branches weak (`Number(null)`→0 accepted, fractions accepted); the `2h` branch (1980-1992) does reconcile — guard absent exactly where the audit says |
| 42 | Manual H2 settlement accepts malformed scores | CONFIRMED | Manual validator (29944): `isSingleScoreMarket` (29950) and `isPairScoreMarket` (29953) both omit `h2`; `h2` falls to the generic path where only `push` is rejected; `applyManualSettlementToTrackedPick` (30142) checks only non-empty `actualScore` (~30176) |
| 43 | Unix-second H2H timestamps treated as ms, dropped from 2024+ window | CONFIRMED | `h2hGameTimeMs` (31970-31977): a numeric `g.ts` ≤ 1e11 (seconds) is returned unconverted; `selectAutoH2HWindow`'s `poolFrom`/`dated` compare that raw value against `Date.UTC(2024,0,1)` (~1.7e12 ms) → seconds-based events silently dropped from the history pool |
| 44 | As-of H2H ignores validated cache rows | CONFIRMED | Same code as #34 — `getMassacreH2HSeries` early return at 37523-37525 |
| 45 | Incrowd partial-season failures dropped before completeness gate | CONFIRMED | `buildEuroleagueH2H` (F:5302-5370) returns `bbH2HAttachSelectedIds(...)` without carrying `__report.failed`/`bbIncomplete` |
| 46 | ESPN/Sportradar H2H incomplete markers erased | CONFIRMED | `fetchESPNCore` final `AppState.context.data = {...}` (F:~9315) includes `h2hGames` but no `h2hIncomplete` — wipes markers set at index.html:32277 and F:2817; same wipe in the Euro final rebuild (F:~5766) |
| 47 | Incrowd fixture discovery rejects `local`/`road` team records | CODE-CONFIRMED, live unverified | F:5533 `return !!(g.home && g.away)` vs builder's `g.home || g.local` (F:5541) — predicate inconsistency real; needs one real Incrowd E2026/U2026 game JSON to confirm live impact |
| 48 | 48 named competitions have no auto H2H provider route | CONFIRMED | `bbResolveHistoryProvider` (18329) returns `provider:"none"` for all 48 named selectable leagues (options exist at 9033, 9053, 9216, 9261, 9268-9269, 9311); hard exit "Auto-fetch is not available for this league" (F:8878) |
| 49 | FIBA Asia CC / Oceania routes stopped before any request | CONFIRMED | F:7825 hard stop ("UT 949 / season 6461 is assigned to two distinct competitions"); `SR_LEAGUES` still has both keys sharing `ut:[949], sids:[6461]` (F:7275) |
| 50 | EuroLeague/EuroCup played-game detection rejects `local`/`road` | CODE-CONFIRMED, live unverified | `euroleagueGameIsPlayed` (F:4176-4197) fallback reads only `home.score`/`away.score`, no `local`/`road` alias — code confirmed; needs real payload |
| 51 | Eight Sportradar competitions can't derive competition ID | CONFIRMED | `srRegisteredUtidForSeason` (F) requires single UT + unique ownership: `belgium_top` (2 UTs), `taipei_tpbl` (2), `pba` (3), `thailand_tbl` (2) fail multi-UT; `kazakhstan_champ`/`kazakhstan_national_league` and `portugal_taca`/`portugal_taca_de_portugal` fail shared-UT/SID ownership — all eight keys unresolvable |
| 52 | 1H team totals have no Scores24 mapping | CONFIRMED | `S24_ENGINE_MAP` (54770) has no `h1_team_total` entry |
| 53 | Cross-check silently discards supported aliases | CONFIRMED | `s24For` exact-lookups `lc(p.market)` (54785-54787); no alias canonicalization before the map lookup |
| 54 | Winner/handicap notes omit the selected team | CONFIRMED | Label = `String(best.side||"")` only (54830); handicap = `fmtLine(best.side,best.line)` without team |
| 55 | Team-total notes label wrong team when Team A is away | CONFIRMED | `(engineKey.indexOf("_a") > 0 ? fi.home : fi.away)` (54835) ignores `fi.teamAIsHome` |
| 56 | Scores24 odds displayed in notes/table | CONFIRMED | Note appends `@"+best.odds` (54832); Odds column in the cross-check table (~54927). USER-DIRECTED removal — keep odds internal |
| 57 | Pick-level Scores24 notes hide failures/unmatched | CONFIRMED | `whyForPick` returns `""` when no stored match (54813) and never reads `m.miss.scores24`; miss reasons only rendered in the Cross-check tab (54932, 54937) |
| 58 | Line display rounds quarter-point lines to half-point | CONFIRMED | `fmtLine` (54771-54774): `Math.round(ln * 2) / 2` — 54.25 → 54.5 |
| 59 | QX auto-filled quarter history loses lineage; trap gate accepts mixed comps | CONFIRMED | `bbQxBoxGames` (47330) reconstructs numeric-only `{tot,G,t:0,own,allowed}` losing lineage; `_qxRowsHaveVerifiedLineage` (4718-4731) requires `game.rec` + namespace/competition/cutoff/unique-fixture → model rejects (`unavailable_unverified_event_lineage`, 4735); trap path (5959-5971) accepts the same arrays, sets `__bbMixedCompetition=false` unconditionally (5971, 5993), `_fallbackComp` computed (5966) and unused |

---

## 3. Verdicts that changed during verification

These are corrections made against my own earlier provisional readings — noted so the record is honest:

- **#43 upgraded from "NOT REPRODUCED" to CONFIRMED.** The seconds-vs-milliseconds defect is real: `h2hGameTimeMs` returns a numeric Unix-seconds value unconverted, and `selectAutoH2HWindow`'s `poolFrom` compares it raw against `Date.UTC(2024,0,1)`.
- **#20 confirmed — but path-scoped.** Only the Edge Lab pause path mixes push rows into the BE population. The margin-learner path (~49815) already excludes pushes from both sides and is internally consistent. The fix must not touch the margin-learner.
- **#22 confirmed — with a mitigation nuance.** The team_a/team_b pick path recomputes the gap inline from updated projections (~40235); the staleness affects the q1-team/h1-team/hq/lq/h2 threshold path (40700-40772).
- **#4 PARTLY.** The predicate-level completion gap is real, but the settlement gates block most premature settlement; the live exposure is the learner's early-actual capture (`bbALEarlyActual`, 48785).

---

## 4. Global findings

1. **All cited functions are real.** Zero hallucinated function/API names across all 59 issues.
2. **All `Yes 2.txt` line numbers are stale.** Offsets drift from the current file; function names are the reliable anchors. Every location must be re-confirmed by name before any edit (Issues.md itself mandates this).
3. **Existing `[AUDIT-LOCKED]` markers constrain the fix pass.** The engine already carries markers from prior fix rounds — e.g. `[AUDIT-LOCKED #3]` on the margin-shift block (~5011), `#22` in `bb710GateRowsFromGames`, `#24` in the manual validator, `#34` in Edge Lab `loadEvent`, `#70`, `#72`, `#79`, `#112`. A fix pass must not modify these. In particular, #40's H2 branch reconciliation carries `[AUDIT-LOCKED #79]` and must be preserved.
4. **The auditor's executed harnesses are not in this repo.** Proof artifacts under `/mnt/data/calc_audit/…` were not provided, so this verification is a source-level re-confirmation of every claim against current code — not a re-execution of the auditor's runners. Verdicts above stand on the code as it exists at `a8aab5f`.
5. **Issues 47/50 need one real provider payload each** (an Incrowd E2026/U2026 game JSON for #47; a EuroLeague game payload for #50) before treating their live impact as confirmed. The code-level inconsistencies are already verified.

---

## 5. Recommended fix order (per Issues.md's own instructions)

1. **User-directed changes first:** #4 and #9 (settlement timing — implement, test, then add the exact `>> [AUDIT-LOCKED]` note) and #56 (remove Scores24 odds display — note text fully specified in Issues.md).
2. **Annotations only:** #1 and #3 (LOCKED DESIGN — add the specified `>> [AUDIT-LOCKED]` notes, change nothing else).
3. **#47 / #50:** verify against a real Incrowd/EuroLeague payload before touching them.
4. **High-severity CONFIRMED items**, then Medium, then Low — reconfirming each location by function name in the current source before editing.
5. **#48/#49 are implementation work** (new provider routes), not one-line fixes — schedule them as a separate unit.

**Baseline to protect during the fix pass:** the 6 pre-existing jsdom suite failures must stay byte-identical; zero automatic page reloads; parley behaviour untouched beyond the performance commit.
