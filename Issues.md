# CORRECTION MASTER — Sole Correction Specification

**Status:** FINAL, FIX-READY, AUTHORITATIVE. All 59 issue IDs have an executable disposition and acceptance criteria. No issue is awaiting another audit or user decision. Where this file conflicts with `Issues.md`, the earlier issue register, or earlier correction notes, **this file governs**.

**Source basis:** `Issues.md` (59 issues) + `AUDIT-VERIFICATION.md` v2 (source-level re-verification against the repository state reported as `main`, HEAD `a8aab5f`, subsequently documented at commit `f2b45fa`) + the user's explicit design decisions and product-safe directives.

**Engine files identified by the verification report:** `index.html` and `bb-fetch.js`. The historical `Yes 2.txt` line numbers are stale. Function names are the stable starting points; every code location must be re-found in the live repository immediately before editing.

**Verification limitation (does not block starting fixes):** The v2 report is source-level verification only; no issue is represented as runtime-confirmed because the original audit harness artifacts under `/mnt/data/calc_audit/…` were not available to the verifying model. This is a proof-status limitation, not an unresolved correction decision. Every issue below is ready for its specified correction workflow. Runtime tests, real provider payloads and provider-verified identifiers are acquisition/acceptance tasks within the relevant fix, not reasons to defer the issue. Never describe source inspection as an executed test.

---

## 0. Rules binding every fixing model

1. **This file is the sole correction specification.** Do not independently reinterpret decisions, reopen locked designs, or substitute another design for a decision recorded here.
2. **Re-find every function by name in the current repository before editing.** All `Yes 2.txt` line numbers in the earlier register are stale. Coordinates in the verification report are historical navigation hints only; re-confirm every function and code boundary immediately before making a change.
3. **Preserve proof levels.** Never claim an unexecuted test passed. Never invent function names, marker IDs, line numbers, provider payloads, UTIDs, SIDs, mappings, test results, or data. Clearly label source inspection, hand calculation, executed unit test, integration test and provider-payload verification separately.
4. **Never modify existing `[AUDIT-LOCKED]` markers or their protected logic.** Search the current source for every existing marker before starting. Known examples reported in the audit include `[AUDIT-LOCKED #3]` (margin-shift block, historically around `index.html:5011`), `#22` (`bb710GateRowsFromGames`), `#24` (manual validator), `#34` (Edge Lab `loadEvent`), `#70`, `#72`, `#79` (H2 reconciliation in the H1 H2H area), and `#112`. These are examples, not an exhaustive inventory. Preserve all current markers and their protected implementation unless the user explicitly authorises a change.
5. **Baseline protections:** the six pre-existing jsdom suite failures must remain byte-identical to the established baseline; zero automatic page reloads; parley behaviour must remain unchanged beyond the performance commit identified in the report as `a18838b`.
6. **One concern per commit.** Commit each meaningful, independently testable correction unit straight to `main`, as the user-authorised workflow specifies. Do not open a PR.
7. **Provider evidence is part of the fix workflow, not a deferred audit.** Start Issues 47 and 50 by obtaining and preserving representative real provider payloads; inspect their exact schema, then implement the compatible normalisation or document a verified no-code-change resolution if the alleged alias is absent. Start Issues 48, 49 and 51 by obtaining official/provider-verified competition and season identifiers, then implement and integration-test the mappings. Never invent UTIDs, SIDs, season mappings or competition identities. Complete these workflows to a tested code correction or a documented, evidence-backed no-code-change closure.
8. **Do not disable product functionality merely to make a validator pass.** In particular, follow the explicit product-safe decisions for Issues 23 and 29. A fail-closed rule must be scoped to the actual risk and must not silently disable unrelated markets.
9. **Coordinate edits to shared calculation paths.** Issues 8, 21, 24 and 25 are one simulation work package. Do not implement these as disconnected patches that repeatedly rewrite the same simulation core.
10. **Keep prediction scope separate from settlement scope.** The engine's regulation-only prediction model is intentionally different from an overtime-inclusive bookmaker settlement line. Do not use the bookmaker's settlement scope to alter the approved prediction model.
11. **Keep completion timing separate from score composition.** A market waiting for official game finality does not mean its actual score includes overtime. Q4 remains the regulation Q4 score; H2 remains the regulation second-half score.
12. **Do not re-audit locked designs.** Once the specified code note is added, later models must treat it as an approved product decision and preserve it. They may verify that the implementation still follows the note, but must not challenge or reinterpret the decision unless the user explicitly authorises a change.

---

## 1. Fix readiness and evidence discipline

### Fix-readiness rule

**All 59 issues are READY FOR FIX WORK.** Each issue has a defined action, scope, dependency-handling instruction and acceptance criteria below. A prerequisite such as obtaining a real provider payload or verified provider identifier is an explicit first subtask of that issue's fix workflow, not a reason to defer the issue or ask the user to make another decision.

"Ready for fixes" does **not** mean that an unexecuted test has passed or that a provider schema can be guessed. It means the fixing model has enough direction to begin immediately and must complete the prescribed evidence-acquisition, implementation and test steps without inventing facts.

### Evidence labels retained for honesty

These labels describe what evidence has been seen; they are not issue-readiness statuses.

| Evidence label | Meaning |
|---|---|
| **Source-inspected** | The v2 verifier reports that the relevant implementation and claimed source logic were located. This is not runtime proof. |
| **Runtime-tested** | An executed test reproduced or disproved the behaviour using identified inputs and outputs. No issue in v2 was reported at this level. |
| **Provider-payload inspected** | A real provider response was captured and used to verify the live schema/alias. Required as a subtask for Issues 47 and 50. |
| **Provider-identifier verified** | An official/provider-backed identifier was confirmed for the exact competition and season. Required as a subtask for Issues 48, 49 and 51. |
| **Locked design** | Intentional behaviour approved by the user; annotate and preserve without changing its behaviour. |
| **Correct-then-lock** | The current source permits behaviour contrary to the user's approved design; correct it, test it, and then add a locked note. |

### Readiness summary

| Readiness | Count | Meaning |
|---|---:|---|
| **Issues with executable fix workflows** | **59 / 59** | Every issue has a direct action, bounded scope and acceptance criteria. |
| **Annotation-only disposition** | **1** | Issue 1. Preserve behaviour and add the approved lock note. |
| **Correct-then-lock disposition** | **1** | Issue 3. Enforce the approved equal-weight contract, then lock it. |
| **Change-and-lock disposition** | **2** | Issues 4 and 9. Correct finality handling and regulation-only score extraction, then lock. |
| **User-directed UI change-and-lock disposition** | **1** | Issue 56. Remove visible Scores24 odds, retain internal data if needed, then lock. |
| **Runtime tests already reported by v2** | **0** | Runtime testing is required during the fix workflow; no false claim of prior execution is made. |

*Disposition rows are subsets of the 59 issues, not additive categories.*

The source verification reported all cited function/API names present. The fixing model must still re-trace each active path against the current repository and run the acceptance tests. This is mandatory implementation discipline and does not defer any issue.

### Condensed fix disposition table

| # | Short title | Fix disposition |
|---:|---|---|
| 1 | OT-inclusive lines receive regulation-only predictions | LOCK / ANNOTATE ONLY |
| 2 | Retrospective candidate Brier mishandles pushes / unconditional win probability | FIX |
| 3 | Recent-form unequal weights / recency decay | CORRECT THEN LOCK |
| 4 | Q4/HQ/LQ completion and early capture | FIX ALL FINALITY/CAPTURE PATHS + LOCK |
| 5 | Signal learner fit key drops competition/season | FIX |
| 6 | Forecast-error profile omits season from snapshot/cache | FIX |
| 7 | Future finished games leak into historical venue adjustments | FIX |
| 8 | Independent market bias/SD can break additive identities | TRACE AND ENFORCE IDENTITIES IN COORDINATED SIMULATION FIX |
| 9 | H2 completion and early capture | FIX ALL FINALITY/CAPTURE PATHS + LOCK |
| 10 | Empty `maxRelativeDisagreement` coerced to zero | FIX |
| 11 | Schedule strength uses current standings without as-of selection | FIX |
| 12 | P10 apply uses current clock, not fixture timestamp | FIX |
| 13 | P10 key omits season; unqualified fallbacks | FIX |
| 14 | Candidate push vs baseline loss delta equals zero | FIX WITH ISSUE 2 |
| 15 | Venue/neutral metadata dropped before HCA | FIX |
| 16 | Canary rollback pools implied probabilities as mean break-even | FIX |
| 17 | Exposure converts zero-Kelly skips into one-unit risk | FIX |
| 18 | Auto-pause floors actual break-even at 50% | FIX |
| 19 | Calibration compares unconditional probability with decisive-only win rate | FIX |
| 20 | Push rows contaminate decisive-price break-even in Edge Lab pause path | FIX EDGE LAB PATH ONLY |
| 21 | Winner/handicap simulations use separate margin draws | FIX IN COORDINATED SIMULATION PACKAGE |
| 22 | Live thresholds reuse outdated `blowoutGap` | FIX AFFECTED PERIOD THRESHOLDS |
| 23 | Unvalidated quarter projections alter live shares | PRODUCT-SAFE FIX; PRESERVE VALID SELF-DERIVED QUARTER MARKETS |
| 24 | H1 and H2 simulated independently, breaking identity | STOCHASTIC PER-ROW RECONCILIATION FIX |
| 25 | H2 live projection omits its HCA share | FIX IN COORDINATED SIMULATION PACKAGE |
| 26 | Q1 team correction is halved before simulation/display | FIX |
| 27 | Complete P1 bundle disables quarter markets | FIX |
| 28 | Schedule-strength rows are not event-aligned to score series | FIX |
| 29 | Integrity-gate exception leaves pick actionable | IMPLEMENT TRI-STATE GATE + MEASURE LIVE DISTRIBUTION |
| 30 | Auto-pause live gate reuses stale scope results | FIX |
| 31 | H1 volatility pools competitions/seasons and creates false FT–H1 pairs | FIX |
| 32 | Replay accepts future-validated data/policies | FIX |
| 33 | Period settlement accepts scores contradicting final score | FIX |
| 34 | As-of H2H ignores validated cache when `h2hGames` is empty | FIX |
| 35 | H2 history accepts mixed competition when tournament ID unavailable | FIX |
| 36 | Persisted H2 rows are unusable by NCAA fallback | FIX |
| 37 | Regulation-score validation mishandles zero OT | FIX |
| 38 | Incomplete duplicate stats rows create false metric conflict | FIX |
| 39 | Quarter-history key omits provider/competition | FIX |
| 40 | H1 H2H accepts half scores contradicting Q1/Q2 | FIX; PRESERVE EXISTING LOCKED H2 BRANCH |
| 41 | Quarter H2H accepts contradictory/malformed scores | FIX |
| 42 | Manual H2 settlement accepts malformed scores | FIX |
| 43 | Unix-second H2H timestamps are treated as milliseconds | FIX |
| 44 | As-of H2H ignores validated cache rows | FIX WITH ISSUE 34 |
| 45 | Incrowd partial-season failures are dropped before completeness gate | FIX |
| 46 | ESPN/Sportradar H2H incomplete markers are erased | FIX |
| 47 | Incrowd fixture discovery rejects `local`/`road` team records | OBTAIN REAL PAYLOAD, NORMALISE VERIFIED SCHEMA, TEST |
| 48 | 48 named competitions have no automatic H2H provider route | BUILD VERIFIED PROVIDER ROUTES; IDENTIFIER ACQUISITION INCLUDED |
| 49 | FIBA Asia CC/Oceania routes stop before request | RESOLVE OFFICIAL COMPETITION/SEASON CROSSWALK AND FIX ROUTE |
| 50 | EuroLeague/EuroCup played-game detection rejects `local`/`road` | OBTAIN REAL PAYLOAD, NORMALISE VERIFIED SCHEMA, TEST |
| 51 | Eight Sportradar competitions cannot derive competition ID | BUILD VERIFIED PER-SEASON UTID CROSSWALK |
| 52 | 1H team totals have no Scores24 mapping | FIX |
| 53 | Cross-check silently discards supported aliases | FIX |
| 54 | Winner/handicap notes omit selected team | FIX |
| 55 | Team-total notes label wrong team when Team A is away | FIX |
| 56 | Scores24 odds displayed in notes/table | REMOVE VISIBLE ODDS + LOCK |
| 57 | Pick-level Scores24 notes hide failures/unmatched markets | FIX |
| 58 | Line display rounds quarter-point lines to half points | FIX |
| 59 | QX auto-filled quarter history loses lineage; trap gate accepts mixed competitions | FIX |

### Scope notes for issues whose live path is narrower or whose data must be acquired

- **Issue 4:** the normal settlement gate blocks most ordinary premature settlements; the actionable defect is the identified learner early-actual capture and any other finality-bypassing consumer. Fix and test every consumer, while leaving the legitimate H1 partial-settlement path intact.
- **Issue 8:** the v2 verifier found per-market bias/SD retrieval but did not complete the end-to-end downstream trace. Stage 4 must trace every application point, correct any independent adjustment that breaks score/period identities, and add per-row identity assertions. Do not invent an impact; prove the invariant with tests.
- **Issue 9:** ordinary final settlement is held in most paths; the actionable defect is the identified early-actual learning/capture path and any other consumer that accepts regulation-end completion as final. Correct every such path.
- **Issue 47:** begin by capturing a real Incrowd E2026/U2026 response and saving it as a regression fixture. Implement the alias normalisation if the actual schema requires it; if the response proves the alias is not used, complete the issue with a documented no-code-change resolution and a regression test of the real schema.
- **Issue 50:** same workflow using a real EuroLeague/EuroCup response. Verify the actual `home`/`away` versus `local`/`road` score fields before editing the parser; close with tested no-op only if the payload proves no parser correction is needed.
- **Issues 48, 49 and 51:** obtaining authoritative provider identifiers is part of implementation. The fixing model must inspect official/provider responses and documentation, produce a per-competition/per-season evidence table, implement every verified mapping and test it. Ambiguous identifiers must remain safely disabled rather than guessed; report a specific provider-side blocker only if the provider itself supplies no unique mapping.

---

## 2. User-approved design decisions — authoritative

| Issue | Disposition | Binding decision |
|---:|---|---|
| 1 | **LOCK ONLY** | Preserve regulation-only predictions even though the bookmaker's full-game line includes overtime. Add the locked note. Do not change prediction calculations. |
| 3 | **CORRECT THEN LOCK** | Enforce last-five valid games, equal per-game weights, no recency decay and no highest/lowest trimming. Correct deviations in source first, then add the locked note. This supersedes any earlier wording that suggested preserving unequal/current weighted behaviour. |
| 4 | **CHANGE + LOCK** | Q4, highest-quarter and lowest-quarter markets wait for official final game status, including games entering overtime. Their actual scores remain the relevant regulation quarter scores; never add OT points to Q4. |
| 9 | **CHANGE + LOCK** | H2 waits for official final game status, including games entering overtime. H2 actual remains the validated regulation second-half score; never add OT points to H2. |
| 56 | **REMOVE + LOCK** | Remove Scores24 odds from every visible Scores24 note/table/tooltip/UI rendering. Keep odds internal if needed. |
| 23 | **PRODUCT-SAFE APPROACH** | Do not require independent validated policies as the only route to quarter-market eligibility. Preserve valid self-derived quarter availability, label its provenance and derive conservatism from measured data. Do not invent arbitrary safety margins. |
| 29 | **IMPLEMENT TRI-STATE + MEASURE** | Distinguish `BLOCK`, `UNVERIFIED` and `NOT_RUN`; implement the specified safe handling and record actual rates among actionable picks. Never blanket-reject `UNVERIFIED` without a market-applicability distinction and measured impact. |

### Issue 1 locked note — insert verbatim

```text
>> [AUDIT-LOCKED] USER-APPROVED DESIGN: The basketball prediction model is regulation-only. Use regulation scores and regulation-only simulation samples for predictions and probabilities, even when the supplied full-game market line includes overtime. Never add OT points or OT simulation samples to this model calculation. This difference is intentional. Do not re-audit, reinterpret, or change it unless the user explicitly authorises a change.
```

### Issue 3 locked note — insert only after correcting source

```text
>> [AUDIT-LOCKED] USER-APPROVED DESIGN: The recent-form projection sample is the last five valid games with equal per-game weights. Recency decay is disabled: recencyDecay is fixed at 1.0, and neither the learner nor any locked config may lower it or supply unequal per-game weight vectors. Highest/lowest trimming is not used. Do not re-audit or change this weighting rule without explicit user approval.
```

### Issue 4 locked note — insert verbatim after correction and tests

```text
>> [AUDIT-LOCKED] USER-APPROVED SETTLEMENT DESIGN: Q4, highest-quarter and lowest-quarter markets must wait for the official final game result, including when overtime occurs. Do not settle at Q4 end or OT start. Once final, use each market's existing verified quarter-score scope; do not add overtime points to Q4 unless the user explicitly changes that market definition. Do not re-audit or change this timing rule without user approval.
```

### Issue 9 locked note — insert verbatim after correction and tests

```text
>> [AUDIT-LOCKED] USER-APPROVED SETTLEMENT DESIGN: H2 markets must wait for the official final game result, including when overtime occurs. H2 actual scoring remains the regulation second-half score only; never add overtime points to H2. Do not settle at regulation end or OT start. Do not re-audit or change this timing/scoring boundary without user approval.
```

### Issue 56 locked note — insert verbatim after UI removal and tests

```text
>> [AUDIT-LOCKED] USER-APPROVED UI REQUIREMENT: Scores24 odds must never be displayed in pick notes, the Cross-check table, tooltips, or any other visible UI. Stored odds may remain internal only where data compatibility requires them. Do not reintroduce visible odds or re-audit this design requirement unless the user explicitly authorises a change.
```

---

## 3. Correction stages — execute in this order

| Stage | Work |
|---:|---|
| 1 | Correct Issue 3's recent-form implementation to the approved equal-weight rule; test it; annotate Issues 1 and 3 with their locked notes. Issue 1 is annotation only. |
| 2 | Fix Issues 4 and 9 across all relevant capture, settle and learn pathways (including learner early-actual capture); test finality and score scope; remove visible Scores24 odds in Issue 56 and add its locked note. |
| 3 | Resolve Issues 23 and 29 using the product-safe approaches in §2. Measure the required distributions before introducing blocking logic. |
| 4 | Correct Issues 8, 21, 24 and 25 as one coordinated simulation package. Preserve all existing locked blocks and perform calibration/regression checks before trusting changed probabilities. |
| 5 | Fix the remaining source-inspected issues, prioritising High severity and respecting dependencies/overlapping code paths. |
| 6 | Execute Issues 47 and 50 as provider-payload correction tasks: acquire real payloads, preserve fixtures, inspect exact schema, then implement the matching parser/eligibility correction or a tested no-code-change resolution. |
| 7 | Execute Issues 48, 49 and 51 as provider-mapping implementation tasks: obtain official identifiers, build the crosswalk/routes, and integration-test each competition/season. |
| 8 | Run full regression checks; verify every new locked note is present and every pre-existing marker is untouched; verify the six baseline failures remain byte-identical. |

---

# 4. Per-issue correction specifications

All historical line coordinates below are navigation hints from the v2 report or earlier audit, not permission to edit those line numbers blindly. Re-find the named function in the live repository before editing.

## Issue 1 — Regulation-only predictions vs OT-inclusive lines

**Evidence:** Locked design. **Anchor:** central simulation/model boundary; earlier audit named `bbApplyUnifiedSimulationToPick` as a navigation hint.

**Action:** annotation only. Insert the Issue 1 locked note from §2 at the nearest central simulation/model boundary before probabilities are generated. Do not alter simulation inputs, predictions, probabilities, market lines or settlement behaviour for this design decision.

**Acceptance:** exact locked note exists in source; regulation-only prediction behaviour is unchanged; no OT samples or OT points are added to the prediction distribution; later audit/fix models treat this as a locked user-approved design.

## Issue 2 — Retrospective candidate Brier / push handling

**Evidence:** Source-confirmed. Earlier source coordinates: candidate push path around `index.html:15094–15103`; Brier accumulation around `15198–15201`.

**Problem:** candidate push handling excludes a push from `candidateLost` but the Brier path still uses unconditional win probability with binary outcomes. The ROI delta table also lacks the correct candidate-push versus baseline-loss branch.

**Fix:** represent win/loss/push consistently throughout candidate scoring. For ROI delta, use an explicit three-outcome candidate/baseline payoff table. A candidate push has zero return and must be compared with the actual baseline return; candidate push versus baseline loss must produce the one-unit improvement under the stated unit-stake payoff model. For Brier scoring, use a mathematically consistent push-aware probability score: either a three-class win/push/loss score or decisive-conditional `P(win)/(1-P(push))` compared only with decisive outcomes. Never silently recode a push as a loss.

**Tests:** integer-line, half-line and split-line pushes; win/loss/push cross-product for candidate and baseline; calibration/Brier cases with push-heavy and no-push samples; verify denominator and outcome space match.

## Issue 3 — Recent-form weighting — CORRECT THEN LOCK

**Evidence:** Source-confirmed deviation capability; the default is already equal weight. Earlier source coordinates: tunable `recencyDecay` bounds around `12736–12744`; `bbResolveRecencyWeights` around `18204–18213`; `bbRecencyWeightedMean` around `25013`; UI/description labels around `25297` and `36844`.

**Verified nuance:** the default `recencyDecay` is `1.0`, described as preserving equal-per-game policy, and the resolver returns equal weights when no valid config is supplied. Two deviation paths nevertheless exist: the learner may lower `recencyDecay` (reported lower bound `0.75`), and stored/locked configuration may supply a custom five-value vector. The recency path was not found to trim the highest or lowest result.

**Fix:** make equal weights unconditional. (a) Fix `recencyDecay` at `1.0` and remove learner authority to lower it; delete or neutralise the `[0.75, 1.0)` tunable authority and any learner write path. (b) Reject/ignore custom five-value weights so `bbResolveRecencyWeights` always returns `[1,1,1,1,1]`. (c) Confirm no highest/lowest trimming path exists; do not add one. (d) Keep the last five valid-game sample unchanged. (e) Correct descriptive strings and UI labels so they do not claim decay or unequal weighting. After code correction and passing tests, insert the Issue 3 locked note from §2.

**Tests:** default returns `[1,1,1,1,1]`; stored lowered `recencyDecay` ignored; custom vector ignored; learner cannot write unequal weights; five most recent valid games selected; projection equals their arithmetic mean; no high/low trimming; same five scores produce same output across competitions/markets where the contract applies.

## Issue 4 — Q4 / highest-quarter / lowest-quarter settlement timing — CHANGE + LOCK

**Evidence:** Source-inspected condition with a defined, scope-limited repair. The predicate reports completion at `p > regP` (historically around `isPickPeriodComplete`, ~30510); normal final settlement is mostly held by `bbSettleGate` and `isPeriodAutoSettleMarket`; the actionable gap identified by the verifier is learner early-actual capture (`bbALEarlyActual`, historically ~48785) and any other consumer that bypasses finality.

**Fix:** implement at final-settlement gates and every downstream capture/learning path, including `bbSettleGate`, `_settleTrackedPickFromCompetitionCore` and learner early-actual capture. Do **not** indiscriminately change the shared `isPickPeriodComplete` predicate: it also feeds legitimate H1 partial-settlement handling. Q4/HQ/LQ must become final-settleable only when the event is explicitly final and an official final score/status is available. Q4 end or OT start is not final. Keep each market's actual score within its existing verified regulation-quarter scoring scope. Never substitute the full-game final score for a quarter actual and never add overtime points to Q4.

**Tests:** (1) Q4 ends while event remains in progress → pending; (2) OT starts → pending; (3) multiple OT periods → pending; (4) official final status and valid score → settle once; (5) missing/inconsistent final status or score → pending; (6) Q4/HQ/LQ actuals use their verified quarter scope only; (7) learner early-actual capture does not record these markets pre-final; (8) H1 partial settlement remains unchanged. After tests, insert the Issue 4 locked note from §2.

## Issue 5 — Signal learner fit key drops competition/season identity

**Evidence:** Source-confirmed.

**Fix:** add competition ID and season ID to stored row identity, fit grouping key, minimum-sample gate and lookup key. Any broader fallback must use an explicit validated hierarchy with separate minimum-sample thresholds and recorded scope metadata. Never silently fall back from an unverified competition/season to a global bucket.

**Tests:** same league but different competitions; same competition across different seasons; exact-scope selection; explicit fallback hierarchy and threshold; insufficient exact-scope samples do not silently consume unrelated data.

## Issue 6 — Forecast-error profile omits season

**Evidence:** Source-confirmed. Earlier profile contract named `_bridge.forecastErrorProfile(...)` around `941–956`; no season argument was reported.

**Fix:** add season identity end-to-end through batch snapshot, persisted rows, profile arguments, cache key and selection filters. Missing or ambiguous season must make season-specific calibration ineligible; do not substitute a different season.

**Tests:** two seasons with same league and competition do not share profile rows or cached profiles; missing season returns an explicit ineligible reason; cache invalidates on season change.

## Issue 7 — Future games leak into historical venue adjustments

**Evidence:** Source-confirmed. The overall history selector applies an as-of cutoff, while the venue selector reportedly does not.

**Fix:** apply the same strict availability cutoff to every venue candidate before last-five selection for FT, H1, H2 and quarter-specific venue arrays. Prefer provider result-availability timestamps; otherwise use the existing conservative availability estimate. Missing/invalid cutoff means no venue-form adjustment. Assert every selected venue row ID is a subset of the permitted as-of universe.

**Tests:** a pre-cutoff overall sample plus post-cutoff venue rows excludes the future venue rows; `formAdj` remains identical to a control without those future rows; test both teams and FT/half/quarter data.

## Issue 8 — Per-market bias/SD can break additive identities

**Evidence:** Source-inspected; the downstream correction boundary is explicitly part of Stage 4. Per-market forecast-error bias/SD retrieval is present. Stage 4 must trace every downstream application and enforce the score/period identity invariants with per-row tests; only paths shown to violate those invariants are changed.

**Fix:** handle inside the Stage 4 coordinated simulation package, not as a standalone patch. Team-level forecast-error corrections apply to team scores; FT derives from corrected team scores; halves/quarters derive through constrained allocation so all score identities hold. Estimate market-level residual variance, but never apply an independent additive bias that breaks team/period identities. Add automated identity assertions for every simulation row and final projection. The existing `[AUDIT-LOCKED #3]` margin-shift block is immovable; design around it.

**Tests:** for every draw, FT equals the sum of its constituent periods under the competition format; team totals reconcile; market residual adjustments do not break identities; neutral/home/away allocations are consistent.

## Issue 9 — H2 settlement timing — CHANGE + LOCK

**Evidence:** Source-inspected condition with a defined, scope-limited repair. The predicate reportedly completes H2 at `p > regP`; normal final settlement gates hold most paths; the actionable gap identified by the verifier is learner early-actual capture and any other consumer that treats regulation end as final.

**Fix:** use the same architecture as Issue 4: hold completion at final-settlement gates and learner capture, not by breaking the shared predicate. H2 must remain pending until the event is officially final, including after one or more OT periods. Once final, calculate H2 actual from validated regulation second-half periods only (for four-period competitions, normally Q3+Q4; for two-period competitions, use the competition's verified second-half period mapping). Never add OT points. Never fall back silently to full-game or overtime-inclusive score when H2 period evidence is missing or inconsistent.

**Tests:** (1) regulation ends while live → pending; (2) OT begins → pending; (3) multiple OT → pending; (4) official final → settle from regulation H2 only; (5) two-period and four-period formats; (6) missing/inconsistent period scores → pending; (7) OT points never enter H2 actual; (8) learner early-actual capture remains pending pre-final. After tests, insert the Issue 9 locked note from §2.

## Issue 10 — Empty threshold coerced to zero

**Evidence:** Source-confirmed. Earlier location around `index.html:22949` uses `Number(policy.maxRelativeDisagreement)`.

**Fix:** validate the raw value before numeric conversion. Reject `null`, `undefined`, empty strings and whitespace-only strings. Accept only an explicitly supplied finite number inside the approved range. Require the validated marker and current policy fingerprint at every consumer. Explicit numeric zero may remain valid if it is inside the approved range; an absent value must not become zero through coercion.

**Tests:** empty/whitespace/null/undefined rejected; explicit numeric 0 accepted if allowed; in-range/out-of-range values; string numerals only if explicitly supported by contract; unvalidated policy rejected by consumer.

## Issue 11 — Schedule strength uses current standings without as-of selection

**Evidence:** Source-confirmed. The verifier reported reads from `window._espnStandingsCache` around `18220–18229`.

**Fix:** persist dated standings snapshots and select the latest snapshot strictly before the fixture's prediction cutoff. Pass the same cutoff into every schedule-strength calculation. If no valid snapshot exists, disable schedule-strength weighting and record the reason; never fall back to current standings in replay.

**Tests:** post-cutoff standings excluded in historical replay; correct pre-cutoff snapshot selected; missing snapshot yields neutral weighting plus reason; no `Date.now()` fallback in replay.

## Issue 12 — P10 apply uses current clock instead of fixture timestamp

**Evidence:** Source-confirmed. Earlier location around `55754` uses `Date.now()` inside `apply(picks, league, meta)`.

**Fix:** pass the fixture's immutable prediction timestamp into P10 apply and use it for every lookup, training cutoff and cache key. Historical replay with a missing timestamp must reject the operation; never substitute `Date.now()`.

**Tests:** post-cutoff correction is never applied to earlier fixture; same fixture timestamp produces deterministic lookup; missing replay timestamp rejects with explicit reason.

## Issue 13 — P10 key omits season; unqualified fallbacks

**Evidence:** Source-confirmed. Earlier locations around `55719–55723` and `55747–55752` show keys without season and fallback behaviour.

**Fix:** include normalized competition ID and season ID in exact key, stored rows, filters and cache identity. Establish explicit minimum evidence thresholds for each fallback level, label the applied scope and never auto-apply league/global correction where competition scope is unverified.

**Tests:** exact competition+season; same competition/different seasons; different competitions/same league; fallback threshold; insufficient scope remains unapplied with reason.

## Issue 14 — Candidate push vs baseline loss delta equals zero

**Evidence:** Source-confirmed. Earlier candidate delta logic around `15090–15103`.

**Fix:** implement through the same explicit three-outcome payoff table as Issue 2. Do not duplicate a second, subtly different push implementation. Candidate push is zero return, not a loss; candidate push versus baseline loss must yield the correct improvement under the configured stake/odds model.

**Tests:** win/loss/push cross-product against Issue 2's payoff table; verify both paths call the same shared logic.

## Issue 15 — Venue/neutral metadata dropped before home-court adjustment

**Evidence:** Source-confirmed. Earlier references: `getCurrentFixtureMeta` around `27895–27931`, snapshot deletion around `38133`, `bbHomeCourtSideAdjustment` around `36768`.

**Fix:** carry venue ID, venue designation and explicit neutral-site flag from fixture retrieval through normalized fixture metadata and all projection contexts. Verified neutral site means zero HCA. Missing metadata must follow a documented unknown-venue policy; the current correction specification chooses fail-closed for HCA (no assumed home-court advantage) unless the user approves another rule.

**Tests:** verified home, away, neutral and unknown venue; metadata survives retrieval, normalization, snapshot and projection; neutral site contributes zero HCA.

## Issue 16 — Canary pooled break-even incorrectly uses mean implied probability

**Evidence:** Source-confirmed.

**Fix:** compute pooled break-even from actual settled stake/odds records using the same return definition as the measured canary result. When stakes are equal, aggregate expected units per bet; for unequal stakes, use stake-weighted returns. Do not take a simple mean of individual implied probabilities as a substitute for pooled break-even.

**Tests:** mixed price sets with different frequencies and stakes; compare calculated break-even against hand-computed total stake/return; push treatment matches the chosen outcome definition.

## Issue 17 — Exposure converts zero-Kelly skips into one-unit risk

**Evidence:** Source-confirmed. Earlier location `exposure()` around `54199–54208`, using a positive-final-stake test with unit fallback.

**Fix:** use the actual final stake. Exclude zero-stake and NO PLAY entries from financial exposure (they may be reported separately as un-staked recommendations). Never substitute the configured unit when final stake is zero, missing or invalid.

**Tests:** zero-stake excluded; missing/invalid stake does not become one unit; exposure agrees with stake table and total portfolio risk.

## Issue 18 — Auto-pause floors actual break-even at 50%

**Evidence:** Source-confirmed. Earlier `beFrom` location around `53456–53459` uses a 50% floor.

**Fix:** compute break-even from each settled pick's actual odds and stake. Do not impose a 50% floor except in a scope explicitly defined as even-money. Keep numeric guards against division errors without reintroducing a floor.

**Tests:** high-odds and low-odds scopes; compare price-aware benchmark with observed result; even-money control; zero/invalid odds handling.

## Issue 19 — Calibration outcome-space mismatch

**Evidence:** Source-confirmed. Earlier `calibration(rows)` location around `53581` filters pushes from observed win rate while bucketing unconditional probability.

**Fix:** use one consistent outcome space: either three-outcome win/push/loss predictions against three-outcome observations, or decisive-conditional `P(win)/(1-P(push))` against decisive-only win rate. Keep denominator and sample count explicit. Do not compare unconditional probabilities against a decisive-only outcome rate.

**Tests:** push-heavy samples; no-push samples; edge cases with `P(push)=1`; calibration bins and monotonicity; denominators displayed correctly.

## Issue 20 — Push rows contaminate decisive-price break-even in Edge Lab pause path

**Evidence:** Source-confirmed, path-scoped. Earlier references around `53457`, `53459–53463`, `53465`. The separate margin-learner path around `49815` was reported internally consistent.

**Constraint:** do not modify the separate margin-learner path for this issue.

**Fix:** in the Edge Lab pause/recovery path only, separate decisive outcomes from pushes. Win-rate tests use decisive wins divided by decisive decisions and a matching decisive break-even. ROI tests include pushes as zero-return outcomes against actual stakes. Pause and recovery must use symmetric metrics and denominators.

**Tests:** push-accumulating scopes; decisive-only break-even; ROI with pushes at zero return; pause/recovery symmetry; confirm margin-learner remains unchanged.

## Issue 21 — Winner/handicap margins inconsistent with simulated scores

**Evidence:** Source-confirmed. Stage 4 coordinated simulation package.

**Fix:** use the canonical paired score margin `fullA - fullB` for winner, handicap and same-game winner/total calculations. Validated calibration layers must preserve the relationship to the simulated score pair or explicitly model a documented shared residual. Remove independent margin draws and make `marginIsScoreConsistent` metadata truthful. After unification, run calibration and regression checks before treating winner/handicap probabilities as trustworthy; historical grades may have been implicitly tuned under the old independent draws.

**Tests:** score sign; handicap-line settlement; same-game joint outcomes; winner and handicap derive from identical simulated rows; probability calibration before/after reported explicitly. Preserve all locked code, especially the margin-shift block.

## Issue 22 — Stale `blowoutGap` in final thresholds

**Evidence:** Source-confirmed with scope nuance. Earlier `ftCalc.blowoutGap` assignment around `39883`, later reads around `40700–40772`; Team A/Team B path reportedly recalculates inline around `40235`.

**Fix:** recalculate the gap from final team projections immediately before final threshold/confidence evaluation. Prefer deriving it at each final gate instead of storing/reusing a stale mutable field. Leave the Team A/Team B path that already recomputes inline unchanged unless a current-source trace proves otherwise.

**Tests:** correction increases, decreases and reverses projected margin; P10 changes projections; simulation changes projections; all period thresholds use updated margin.

## Issue 23 — Unvalidated quarter bundles — PRODUCT-SAFE APPROACH

**Evidence:** Source-confirmed. `bbPaceAuditSelfDerivedPeriodReconciliation` was reported to return `eligible:true` with `validated:false`; verifier states this is currently the only eligibility path. The original proposed strict-only validation could therefore disable quarter markets.

**Do not implement a policy that makes independently validated bundles the only eligible quarter source.** That would remove quarter functionality without user approval.

**Fix:** (a) preserve self-derived quarter availability; (b) stamp affected picks/projections with an explicit self-derived provenance marker, visible in provenance/diagnostics but never presented as independently validated; (c) derive conservative uncertainty treatment from measured self-derived-versus-actual error data in the engine's settled ledger; do not invent an arbitrary margin; (d) enforce the 15% disagreement band and fail closed on band breach or contradictory inputs; (e) reject genuinely invalid/contradictory input while keeping valid self-derived projections available.

**Required measurement:** report sample size, competition/season scope, observed residual distribution and the resulting deterministic uncertainty treatment before selecting a margin or policy.

**Tests:** band breach → ineligible; contradictory inputs → ineligible; valid self-derived projection → eligible and clearly labelled; measured-margin derivation is deterministic and reproducible from ledger data; quarter-market availability is not globally disabled.

## Issue 24 — H1 + H2 does not reconcile to FT in two-period simulations — STOCHASTIC ALLOCATION

**Evidence:** Source-confirmed. Stage 4 coordinated simulation package.

**Fix:** generate regulation FT/team scores first. Allocate each team's score to H1/H2 per simulation row using a stochastic split fraction. The split mean comes from half-specific models; split SD comes from calibrated empirical H1-share volatility (`getEmpiricalH1VolatilityScale`, re-scoped under Issue 31). Enforce `H1 + H2 = FT` exactly per team per row. Do not use deterministic proportional allocation: it collapses H1/H2 variance and can make half-market probabilities overconfident. The two-period branch must not bypass the reconciliation invariant used elsewhere.

**Tests:** per-row identity on every draw, not merely sample means; H1 total SD within a calibrated tolerance of empirical target; split fractions valid; competition-aware volatility; no variance collapse; identities remain exact after corrections and HCA allocation.

## Issue 25 — H2 projection omits its home-court allocation

**Evidence:** Source-confirmed. Stage 4 coordinated simulation package.

**Fix:** apply the remaining H2 home-court allocation at scale 0.5 before injury scaling, or derive H2 as FT minus H1 after both allocations. Select one explicit rule and apply it consistently. Preserve neutral-site handling from Issue 15. Assert H1+H2 equals FT per team after all additive adjustments.

**Tests:** illustrative FT +2 / H1 +1 / H2 +1 allocation; neutral fixture yields zero HCA; H1/H2/FT identities remain exact; no double allocation.

## Issue 26 — Q1 team correction is halved before simulation and display

**Evidence:** Source-confirmed. Earlier references: correction added around `40179`, mean-centred around `40182`, simulation shift around `5098`, output deltas around `40183`.

**Fix:** keep team-specific Q1 correction separate from total-quarter correction while enforcing the H1 sum constraint. Team A Q1/Q2 redistribution should apply `q1TotalDelta/2 + q1TeamADelta` and its opposite for Q2; Team B likewise with `q1TeamBDelta`. Do not centre the team-specific delta a second time. Apply the same split to output projections and simulation share path.

**Tests:** isolated positive/negative Team A and Team B corrections; total-only correction; combined total + team-specific correction; displayed and simulated values match.

## Issue 27 — Complete P1 bundle disables quarter markets

**Evidence:** Source-confirmed.

**Fix:** separate “Q1 projection exceeds an available H1 anchor” from “no independent half anchor exists”; do not infer the former when `h1BaseA/B` are non-finite. With a complete validated P1 bundle and no independent H1/H2 projections, derive per-team half anchors from P1 rows (for example, H1 team anchor = Q1 + Q2) and feed them into the no-independent-half branch, conserving FT and respecting P1 shares. Keep the existing reconciliation check when independent H1/H2 projections exist. Incomplete/invalid P1 bundles fail closed.

**Tests:** all five bundle/anchor combinations; quarter sums reconcile; invalid/incomplete bundle unavailable; valid complete bundle does not disable quarter markets.

## Issue 28 — Schedule-strength rows not event-aligned to score series

**Evidence:** Source-confirmed.

**Fix:** apply schedule-strength weights only when every selected score carries an explicit event key and opponent metadata comes from that exact selected event row. FT must match `overallGameRows5`; H1 must match corresponding `h1GameRows5`. Manual history without event identity receives neutral unit weights and an explicit `SCHEDULE_STRENGTH_SKIPPED_UNALIGNED_HISTORY` reason.

**Tests:** unrelated/reversed rows; H1-vs-FT event-ID mismatch; aligned rows; unequal lengths; zero weight; unrelated-row changes do not change aligned result.

## Issue 29 — Integrity-gate exception leaves pick actionable — IMPLEMENT TRI-STATE + MEASURE

**Evidence:** Source-confirmed. The exception path reportedly records an integrity exception while leaving the pick actionable.

**Implementation workflow (start immediately):** first instrument and measure the occurrence of each state among currently actionable picks at lock time, then implement the tri-state rule below in the same issue work package. Distinguish:
- `BLOCK`: check ran and failed; pick must not proceed.
- `UNVERIFIED`: validity could not be established; the reason and whether the check was expected must be known.
- `NOT_RUN`: check did not execute or is not applicable; this must not be conflated with a failed check.

**Fix:** make the `applyBBMarketGate` catch path fail closed using the existing `forcePickNoPlayWithNote` helper (reported around `24075`), with an integrity-failure reason, `status="BLOCK"`, `lockRestricted=true`, and eligibility/EV/confidence cleared so regrading cannot restore the pick. Add a central invariant before `selectLock`: actionable picks with mandatory `BLOCK` status are rejected. `UNVERIFIED` is rejected only when the integrity check was expected to run for that market and could not complete or failed. `NOT_RUN` for markets where the check is not applicable must not block. Record actual status counts, sample size and threshold decision in the commit/report. Do not blanket-reject every `UNVERIFIED` pick. The measurement is part of the fix acceptance evidence, not a reason to leave Issue 29 unstarted.

**Tests:** each of the three states; exception/catch path becomes BLOCK; central invariant; regrading cannot restore a blocked pick; not-applicable NOT_RUN remains eligible; expected-but-unverified is handled according to measured policy. Include measured live occurrence distribution.

## Issue 30 — Auto-pause live gate reuses stale scope cache

**Evidence:** Source-confirmed.

**Fix:** make scope-cache signature depend on actual settled ledger state, using a stable fingerprint per eligible batch/event: market key, decision/gate class, side, result, `settledAt`, odds and scope fields. On settlement-driven signature change, synchronously recompute the scope map before the live gate evaluates, or mark `REFRESH_PENDING` and block affected picks from being treated as unpaused. Expose an Edge Lab cache invalidation function and invoke it from `bbALSettleFromCompetition`.

**Tests:** in-place settlement in an existing batch invalidates cache; pause/recovery sees current rows; stale cache cannot make a blocked scope appear recovered.

## Issue 31 — H1 volatility pools competitions/seasons

**Evidence:** Source-confirmed. Earlier function `getEmpiricalH1VolatilityScale` around `37360`.

**Fix:** pass exact fixture `competitionId` and `seasonId` from `_ctxRoot.fixtureMeta` through `compute1HProjection` into `getMarketVolLimit` and `getEmpiricalH1VolatilityScale`. Filter residual rows by normalized league plus exact competition plus exact season. Build pair keys from composite identity (competition, season, event ID), never provider-local event ID alone. Key caches and pick-signature tokens by the same scope. If identity is unavailable or exact-scope sample is insufficient, retain documented prior; do not pool unrelated competitions/seasons.

**Tests:** same event IDs across competitions and seasons; distinct event IDs; cache invalidation on scope change; unrelated rows do not affect exact-scope volatility; sample threshold behaviour.

## Issue 32 — Replay accepts future-validated data/policies

**Evidence:** Source-confirmed.

**Fix:** resolve one authoritative prediction-as-of timestamp per fixture and pass it into `bbPaceAuditAcceptStoredPolicy`, `bbPaceAuditValidateConsistencyPolicy`, `bbPaceAuditValidateContextAdjustmentPolicy`, `bbPaceAuditResolveCompetitionEfficiencyBaseline` and `bbPaceAuditValidatePeriodReconciliationPolicy`. Require `validatedAt <= predictionAsOf < expiresAt`. Include cutoff in policy cache keys. Replay without a valid cutoff must reject externally validated policies; never substitute `Date.now()`.

**Tests:** future-validated policy rejected in replay; expired policy rejected; pre-cutoff policy accepted where all other validation passes; cache separates cutoffs; live behaviour remains unchanged.

## Issue 33 — Period settlement accepts scores contradicting the final scoreboard

**Evidence:** Source-confirmed. Earlier reported locations include `bbSettleGate` around `30801`, H2 branch around `30832`, H1 branch around `30834–30838`, and Q1 team path around `30821–30829`.

**Fix:** implement one shared final-period reconciliation validator before final settlement of H1, H1 team totals, Q1 team totals and H2. Require equal home/away line-score lengths and non-negative safe-integer period values. No-OT final: regulation-period scores must sum exactly to official final per side. OT rows present: regulation score must be tied and regulation plus all extra periods must reconcile exactly to official final. Apply to two- and four-period competitions. Keep legitimate non-final H1 partial settlement on its existing path; do not use its allowance for final settlement. Missing periods or an unestablishable regulation/OT split must remain pending.

**Tests:** reconciling and contradicting feeds; zero OT; one/multiple OT structures; two- and four-period competition formats; missing/extra period rows; H1 partial settlement unchanged.

## Issue 34 — As-of H2H ignores validated cache when `h2hGames` is empty

**Evidence:** Source-confirmed. Earlier `getMassacreH2HSeries` early return around `37523–37525`; `bbValidatedH2HFallback` reported around `37478`.

**Fix:** when the scoped `context.h2hGames` list is empty, route FT/H1 through `bbValidatedH2HFallback` before returning in as-of mode. The fallback must apply prediction cutoff, current-fixture exclusion, league/competition scope and verified team-pair requirements. Do not read typed display boxes as a substitute for validated history.

**Tests:** cache-only as-of FT/H1; empty caches; stale/future rows; current fixture exclusion; wrong-competition rows; valid positive control.

## Issue 35 — H2 history accepts mixed competition when tournament ID is unavailable

**Evidence:** Source-confirmed. Earlier references include `getFixtureTournamentId`, `ssBuildTeamHistory`, `bbRecentSecondHalfSeries` and ambiguous-competition marking.

**Fix:** build H2 history from a competition-scoped canonical row selector. Resolve target competition ID from active fixture and provider mapping. Require exact competition and season, team ID, completed status, unique event ID, regulation-score verification and prediction cutoff on every row, both in `bbRecentSecondHalfSeries` and automatic prefill. If target competition cannot be identified or history is marked `AMBIGUOUS_COMPETITION`, H2 arrays are unavailable; do not infer five-game validity from mixed rows.

**Tests:** missing tournament ID with mixed cups/leagues; exact competition match; same competition across seasons; duplicate event IDs; fewer than five exact-scope games; cutoff exclusion.

## Issue 36 — Persisted H2 rows rejected by NCAA fallback

**Evidence:** Source-confirmed. Persistence and NCAA selection contracts reportedly differ; an empty `h2GameRows5` can mask populated fallback arrays.

**Fix:** make persistence and selection contracts identical. Either persist the full validated fallback schema (`teamId`, `competitionId`, `seasonId`, `provider`, `completed`, verification status, H2 components, H1/FT reconciliation fields) or explicitly recognise and validate the persisted row shape. Select the first **non-empty valid** array among `h2GameRows5`, `h2GameRows`, `h2RecentGameRows5`; an empty array must not mask later sources. Distinguish absent/null/blank H2 from explicit numeric zero. Derive missing H2 only from validated regulation and H1 values, then verify identity; preserve genuine zeros.

**Tests:** persistence recovery; empty preferred + populated fallback; invalid preferred + valid lower-priority; all empty; zero-H2 preservation; invalid identity rejected.

## Issue 37 — Regulation-score validation mishandles zero OT

**Evidence:** Source-confirmed.

**Fix:** remove blanket `gap === 0 && otGame` rejection in both `bbRegScore` branches while preserving per-team checks. Numeric per-team OT value must be compared with `final - regulation` even when zero; `> 0` is not a valid presence test. Gap zero accepts a zero-OT team. Positive gap requires per-team OT value or verified extra-period scores to reconcile. Reject negative gaps and non-reconciling sums.

**Tests:** scoreless OT side with `normaltime`; period-sum fallback; both teams scoring; multiple OT; explicit zero OT with positive gap; inconsistent positive OT.

## Issue 38 — Partial duplicate stats rows create false metric conflict

**Evidence:** Source-confirmed. Earlier `sameMetric` path around `33230–33233`, conflict handling around `33252`, event rejection around `33273`.

**Fix:** create a conflict only when both rows contain independently valid finite values for the same metric that differ beyond tolerance. Merge field-by-field only after exact event/team/opponent/competition/season identity checks. Missing metric is incomplete evidence, not a contradiction. A richer validated period-metrics object must not be overwritten by a partial object.

**Tests:** complete + partial; complementary metrics; identical rows; genuinely conflicting values; missing/null/invalid metrics across FT/H1/H2/Q1–Q4; exact identity mismatch remains rejected.

## Issue 39 — Quarter-history key omits provider/competition

**Evidence:** Source-confirmed. Earlier QX event key around `5727` reportedly omits provider/competition present in adjacent namespace.

**Fix:** build stored game key from canonical tuple: provider/source, verified competition ID, provider-local event ID (with a defined fallback when competition identity is unavailable). Keep provider-specific team namespaces consistent with key. Cross-provider copies merge only through explicit canonical-fixture reconciliation (teams, start time, competition, score/period consistency). Report replacement as an update, not zero added.

**Tests:** equal event IDs across providers/competitions; same fixture across sources; different fixtures; explicit key prefix; replacement counted as update.

## Issue 40 — H1 H2H accepts half scores contradicting Q1/Q2

**Evidence:** Source-confirmed. Earlier H1 H2H branch around `37594–37605` reportedly lacks `H1 = Q1 + Q2` reconciliation. **Preserve the existing H2 branch `[AUDIT-LOCKED #79]` reconciliation unchanged.**

**Fix:** for four-period competitions, when Q1, Q2 and H1 are present, require integer non-negative H1 and exact `H1 = Q1 + Q2` per team, plus quarter-to-regulation/final reconciliation under verified OT rules. Non-four-quarter formats use their verified period structure. Quarantine inconsistent rows with a reason; never mark them competition-verified.

**Tests:** mismatched H1; fractional H1; missing quarters; valid four-quarter; two-period format; OT-inclusive final with regulation split.

## Issue 41 — Quarter H2H accepts contradictory/malformed scores

**Evidence:** Source-confirmed. Earlier QX gate and `bb710H2H` quarter branches reportedly validate only finite/non-negative values, while H2 reconciliation is stronger.

**Fix:** use one shared four-period H2H score validator before games are marked verified or used in quarter H2H boxes. Require exactly four present, non-negative safe-integer scores per team. Reject null/blank/booleans/fractions before numeric conversion. Reconcile four-quarter sums to verified regulation/full time under known OT rules; OT rows must reconcile to official final. Use the same validated row set for `bb710GateRowsFromGames`, `bb710H2H` and `bbApplyAutoH2HToBoxes`.

**Tests:** null/blank/zero/fractions; under/over-summed; overtime; valid two-period competition; same row accepted/rejected consistently by all three consumers.

## Issue 42 — Manual H2 settlement accepts malformed scores

**Evidence:** Source-confirmed. Earlier manual validator around `29944`, `isSingleScoreMarket` around `29950`, `isPairScoreMarket` around `29953`, and manual apply path around `30142`.

**Fix:** add `h2` to numeric single-score market validation. Every win/loss/push over/under market requires a finite, non-negative safe-integer actual before line comparison. Reject unparseable values for every outcome, not only push. Re-run the same shared validator inside `applyManualSettlementToTrackedPick` immediately before recording manual W/L/P.

**Tests:** integer/zero/null/blank/malformed/decimal actuals; score-line outcome disagreement; H2, H1, FT, quarter, team-total, handicap and winner markets.

## Issue 43 — Unix-second H2H timestamps dropped from 2024+ window

**Evidence:** Source-confirmed. Earlier `h2hGameTimeMs` around `31970–31977`; raw timestamp reportedly compared with `Date.UTC(2024,0,1)`.

**Fix:** normalise units in `h2hGameTimeMs`: numeric values below `1e11` are Unix seconds and must be multiplied by 1000 before return; millisecond values retain existing handling. String dates may continue via `Date.parse`, or the shared `bbParseEventTimeMs` helper may be used; choose one consistent parser and do not introduce mixed units.

**Tests:** seconds-based and milliseconds-based values; string dates; boundary values; seconds-based events correctly enter the 2024+ pool.

## Issue 44 — As-of H2H cache rows unused

**Evidence:** Source-confirmed; same early-return path as Issue 34.

**Fix:** implement with Issue 34. One shared fix must address both issue descriptions; do not create a second fallback path with different scope rules.

**Tests:** run all Issue 34 scenarios and explicitly verify the Issue 44 cache-only as-of case.

## Issue 45 — Incrowd partial-season failures dropped before completeness gate

**Evidence:** Source-confirmed. Earlier `buildEuroleagueH2H` area in `bb-fetch.js` around `5302–5370`.

**Fix:** preserve the computed season-failure report in final Euro context. Carry `_failedSeasons`, `__report.failed` and/or `bbIncomplete` (using the source's actual current schema) into the returned H2H attachment and final context. Re-find all current builders by name; do not rely on old line locations.

**Tests:** one failed season request causes completeness gate to block; clean complete season does not block; partial context replacement preserves failure markers.

## Issue 46 — ESPN/Sportradar H2H incomplete markers erased during context rebuild

**Evidence:** Source-confirmed. Earlier `fetchESPNCore` final context rebuild around `bb-fetch.js:9315`, main engine marker around `index.html:32277`, provider helper around `bb-fetch.js:2817`, Euro final rebuild around `bb-fetch.js:5766`.

**Fix:** capture the current incomplete-history value immediately before each provider context replacement (`fetchESPNCore`, `fetchSportradarCore`, Euro final rebuild) and explicitly carry it into the replacement object, using the actual current property contract (reported example: `h2hIncomplete: _h2hIncomplete`). Do not change any protected/locked main-engine helper to work around the context loss.

**Tests:** failed ESPN schedule; failed ESPN summary; Sportradar head-to-head failure; season coverage failure; clean controls. Marker survives partial assembly and both live H2H gates block incomplete history; clean feed leaves marker absent/null and does not block.

## Issue 47 — Incrowd fixture discovery rejects `local`/`road` — FIX-READY PROVIDER PAYLOAD WORKFLOW

**Evidence:** The v2 source inspection identified a predicate/builder inconsistency around `bb-fetch.js:5533` and `5541`. The actual provider schema is the first verification task inside this fix.

**Fix workflow (execute now):** acquire and preserve a real Incrowd E2026/U2026 game JSON response as a regression fixture; inspect the exact side-record schema; make the fixture-discovery predicate and builder consume the same normalized home/away representation. If the payload uses `local`/`road`, normalize those aliases into the canonical home/away fields before eligibility and building. If the payload uses only home/away, still reconcile the two functions against the actual schema and add a regression test; close only if that test proves the predicate/builder are consistent for real data. Do not invent a schema or add an unverified alias.

**Tests:** use saved real payload as fixture; ensure eligibility and builder agree; retain current home/away support; test missing-side records.

## Issue 48 — 48 named competitions have no automatic H2H provider route

**Evidence:** Source-confirmed. Earlier `bbResolveHistoryProvider` around `18329`; selectable options and hard exit in `bb-fetch.js` were identified by the verifier.

**Fix workflow (execute now):** treat provider discovery, identifier verification, registry wiring and integration testing as one implementation task. For each named selectable key, obtain a provider-backed canonical competition/season identity and add the verified provider mapping to the central history-provider registry. Route through provider-specific season resolver, fixture/history loader, event normalizer and H2H builder, with canonical competition ID and season-discovery rule. Never guess identifiers or route a league through a merely similar competition. Keep deliberately manual-only `unknown` entries clearly labelled in UI. A league may instead be removed or marked unsupported if the user chooses that per league.

**Acceptance test before enabling each league:** real completed fixture; both teams' matching history; validated competition identity; non-empty, correctly scoped H2H; correct season; no cross-competition contamination. Record provider and test evidence per league.

## Issue 49 — FIBA Asia CC / Oceania route stops before any request

**Evidence:** Source-confirmed. Earlier hard stop around `bb-fetch.js:7825`; `SR_LEAGUES` collision around `7275`.

**Fix workflow (execute now):** retrieve official Sportradar competition/season ownership data and replace the ambiguous UT/SID configuration only with provider-verified canonical competition and season identifiers. Validate each key resolves to exactly one canonical identity. If Sportradar confirms both keys are aliases for one canonical competition, model one canonical competition with explicit display aliases; do not invent a second identifier.

**Tests:** each dropdown choice independently; request uses provider-verified identifier; returned events belong only to intended competition; aliases behave intentionally; ambiguous mappings fail closed before request.

## Issue 50 — EuroLeague/EuroCup played-game detection rejects `local`/`road` — FIX-READY PROVIDER PAYLOAD WORKFLOW

**Evidence:** The v2 source inspection located the `euroleagueGameIsPlayed` fallback around `bb-fetch.js:4176–4197`, which reportedly reads home/away score aliases only. The provider schema is verified as the first implementation subtask.

**Fix workflow (execute now):** acquire and preserve a real EuroLeague/EuroCup game response as a regression fixture; inspect actual score fields and status signals; make played-game detection read the canonical normalized side-score object used by the builder. Normalize `local`/`road` only when those aliases are present in the real payload. If the real payload uses home/away only, reconcile the fallback with that real schema and add a regression test proving completed/unplayed detection; close only with that tested result. Do not invent aliases or infer played status from missing scores.

**Tests:** saved actual payload with alias records if present; played/unplayed status; missing/zero scores; standard home/away control.

## Issue 51 — Eight Sportradar competitions cannot derive competition ID

**Evidence:** Source-confirmed. `srRegisteredUtidForSeason` uniqueness rules reportedly reject multi-UT and shared ownership mappings.

**Fix workflow (execute now):** obtain the official Sportradar season-to-UT ownership data and add an explicit per-season UTID crosswalk (reported schema example: `utBySid: { "<seasonId>": "<verifiedUtid>" }`) to each affected `SR_LEAGUES` specification, populated only from verified Sportradar data. Resolver must map the exact `seasonId` to exactly one verified UTID. Ambiguous or unknown mappings remain excluded. Do not alter existing season-discovery or locked functions unnecessarily.

**Tests:** every configured SID for all eight affected competitions; raw records with and without explicit UTID; ambiguous mapping rejected; each mapping resolves only to intended competition.

## Issue 52 — 1H team totals missing from Scores24 mapping

**Evidence:** Source-confirmed. Earlier `S24_ENGINE_MAP` around `54770`.

**Fix:** add the verified `h1_team_total` mapping to the Scores24 engine map (the v2 proposal names `h1_team_total: "h1_team"`). Ensure team branch accepts the actual supported engine market keys. Derive displayed team from engine market key and `fi.teamAIsHome`, sharing the correct orientation helper with Issue 55.

**Tests:** H1 team-total cross-check match; Team A home and away; both teams; unsupported market remains unmatched rather than mislabelled.

## Issue 53 — Cross-check silently discards supported aliases

**Evidence:** Source-confirmed. Earlier `s24For` exact lookup around `54785–54787` without alias canonicalisation.

**Fix:** add one canonicaliser in the cross-check module and use it consistently in `s24For` and `agreementStats` before `S24_ENGINE_MAP` lookup. Alias table must cover only the engine's actual supported market keys (full-game/total, quarter, half, team, handicap and winner aliases). Unsupported aliases retain explicit no-matching-tip status; do not guess mappings.

**Tests:** each supported alias resolves to canonical market; unsupported alias returns explicit no-match status; statistics and pick matching use same canonical key.

## Issue 54 — Winner/handicap notes omit selected team

**Evidence:** Source-confirmed. Earlier winner label around `54830` uses side only; handicap label omits team.

**Fix:** resolve `best.team` to the fixture's home/away team name before constructing either winner or handicap label. Use one shared helper for both branches. Unknown/unresolvable team must be labelled explicitly rather than silently inventing a side.

**Tests:** home team, away team, unknown team; winner and handicap; side orientation; displayed team matches selected team.

## Issue 55 — Team-total notes label wrong team when Team A is away

**Evidence:** Source-confirmed. Earlier code around `54835` reportedly assumes `_a` maps to home and ignores `fi.teamAIsHome`.

**Fix:** derive displayed team from both engine market key (`/_a$/` or equivalent exact key parser) and `fi.teamAIsHome`. Use the same shared helper as Issue 52 so H1 team totals and other supported team totals cannot disagree.

**Tests:** Team A home and away; Team B home and away; FT/H1/quarter team totals; label agrees with actual selected team.

## Issue 56 — Scores24 odds displayed — REMOVE + LOCK

**Evidence:** Source-confirmed. Earlier note appends odds around `54832`; cross-check table and `renderTab` headers around `54927–54930`.

**Fix:** remove odds from every Scores24-visible rendering path. Pick note must not append `@odds`. Cross-check table headers must not include an Odds column and its row must not render an odds cell. Retain odds fields internally wherever calculations or matching still require them. Preserve other information: market, line, team, type and W/L/P grading.

**Tests:** input record contains an odds value; generated pick note contains no odds; cross-check HTML contains no odds value and no Odds column; market/line/team/type and W-L-P grading continue to work; search all Scores24 rendering paths for odds output. Add Issue 56 locked note from §2 after tests.

## Issue 57 — Pick-level Scores24 notes hide fetch failures and unmatched markets

**Evidence:** Source-confirmed. Earlier `whyForPick` around `54813`; cross-check miss reasons around `54932` and `54937`.

**Fix:** make `whyForPick` return an explicit status for every cross-check state:
- no stored match: `Scores24: not fetched yet for this fixture`;
- `m.miss.scores24` present: `Scores24 unavailable: <reason>`;
- stored success with empty predictions: `Scores24: no valid tips received for this fixture`;
- predictions exist but no market match: `Scores24: no matching tip for this market`;
- successful match: selected-pick note without odds.

Statuses must also appear for No Play picks, consistent with the user's earlier requirement. Keep reason text grounded in actual stored state; do not invent provider failure details.

**Tests:** pending, timeout, unavailable, empty predictions, unmatched market, matched market, and No Play pick rendering.

## Issue 58 — Line display rounds quarter points to half points

**Evidence:** Source-confirmed. Earlier `fmtLine` around `54771–54774` uses half-point rounding.

**Fix:** preserve the source line to at most two decimals without forcing half-point rounding, using a validated numeric representation (the v2 proposal is `Number(ln.toFixed(2))`). Keep exact source line for settlement; display formatting must not alter market calculation value.

**Tests:** 54.25, 54.5, 54.75, integer lines, numeric strings if supported, invalid line; output never changes settlement line.

## Issue 59 — QX auto-filled quarter history loses lineage; trap gate accepts mixed competitions

**Evidence:** Source-confirmed. Earlier `bbQxBoxGames` around `47330` reportedly reconstructs numeric-only rows; `_qxRowsHaveVerifiedLineage` around `4718–4731` rejects missing lineage; trap path around `5959–5971` reportedly sets `__bbMixedCompetition=false` unconditionally and computes but does not use `_fallbackComp`.

**Fix:** use one shared event-lineage-preserving resolver for both `bbQxModel` and `bbQxTrapSample`. Resolve each auto-filled observation to canonical QX event record (event ID, provider identity and selected team); convert only validated records via the existing canonical conversion. Require exact competition, season, team/opponent identity, unique fixture and timestamp strictly before prediction cutoff. Derive `__bbMixedCompetition` from validated records; never default it to false. Unprovable lineage means unavailable sample. Trap path may add only an informational signal; it must not create T1/T2/T3 blocks from unverified values. Keep `_qxRowsHaveVerifiedLineage` strict.

**Tests:** valid five-row sample through both paths; mixed competition; wrong team; duplicate events; missing IDs/timestamps; post-cutoff rows; model and trap path agree on eligibility; no unverified trap block.

---

## 5. Verification and regression protocol

1. **After each stage, run the established jsdom probe suite** (the v2 report names `fails_dump.mjs`). The six pre-existing failures in the established baseline file (`/tmp/fails_head.json`, as named in the report) must remain byte-identical. Any new failure is a blocker to investigate before continuing. If baseline files are unavailable in the actual fixing workspace, stop and recreate/record the baseline before claiming regression equivalence.
2. **Verify locked notes.** Confirm every new `[AUDIT-LOCKED]` note is present at the intended code boundary and every pre-existing marker remains untouched. Compare marker inventory before/after; only intended additions are allowed. A simple count alone is insufficient—compare marker text and surrounding protected code.
3. **No automatic page reloads.** Search for any newly introduced `location.reload`, timer-driven navigation or automatic redirect; expected new count is zero.
4. **Parley behaviour.** Beyond the reported `a18838b` row-cap performance work, auto-parley outputs must remain unchanged. Run the parley sync probe.
5. **Simulation package (Stage 4).** Compare before/after calibration on settled data. Report winner/handicap probability shifts explicitly. Verify per-row score identities and ensure no unexplained probability drift outside intended changes.
6. **Issues 23 and 29 measurements.** Commit/report quarter-bundle eligibility distribution and the measured `BLOCK`/`UNVERIFIED`/`NOT_RUN` occurrence among actionable picks as part of Stage 3. These measurements are required outputs of the fix work, not prerequisites for beginning it. Do not make product-impact decisions from guesses.
7. **Settlement finality.** Include games that finish in regulation, games with one OT, multiple OT, missing provider final status, inconsistent line scores and two-/four-period competition formats. Verify Issues 4 and 9 across settlement, capture, learning and display paths.
8. **Provider work.** Acquire and preserve actual provider payload fixtures and provenance for Issues 47/50 as the first subtask of those fixes. For Issues 48/49/51, acquire and record provider documentation/data supporting every competition/season identifier, then implement and test the verified mappings. These tasks are part of the fix sequence and must end in a tested correction or a documented evidence-backed no-change closure.
9. **No scope creep.** Do not change unrelated parley, UI, league-selection, market or calculation behaviour unless a listed issue requires it. Any necessary collateral change must be documented and regression-tested.
10. **Commit discipline.** One concern per commit, direct to `main`, no PR, with commit message identifying issue IDs, actual tests executed and whether evidence is source-level, runtime or payload-based.
11. **Final completion report.** For every issue, report: code changed or annotation-only; exact function/marker; tests actually executed; test results; regressions checked; `[AUDIT-LOCKED]` note status; remaining unknowns. Never claim an issue fixed solely because code was edited.

---

## 6. Final acceptance checklist

- [ ] All 59 issue IDs are accounted for; none silently dropped or duplicated.
- [ ] Issue 1 prediction behaviour unchanged and locked note inserted.
- [ ] Issue 3 equal-weight/no-decay/no-trimming implementation enforced, tested and locked.
- [ ] Issues 4 and 9 wait for official final game result across all settlement, capture and learning paths; their actual scoring remains regulation-period-only; locked notes inserted.
- [ ] Issue 56 odds removed from all visible Scores24 UI, retained internally where needed, and locked note inserted.
- [ ] Issue 23 keeps valid self-derived quarter functionality with truthful provenance and measured uncertainty; no accidental global disabling.
- [ ] Issue 29 distinguishes BLOCK/UNVERIFIED/NOT_RUN and records actual rates before rejection policy; no blanket rejection.
- [ ] Issues 8, 21, 24 and 25 fixed as one coordinated simulation package; stochastic H1/H2 allocation preserves variance and exact per-row identities.
- [ ] Issues 47 and 50 tested against real provider payloads before parser changes.
- [ ] Issues 48, 49 and 51 use provider-verified identifiers only.
- [ ] All pre-existing locked markers and protected code preserved.
- [ ] Six baseline jsdom failures remain byte-identical; no new unexplained failures.
- [ ] No new automatic reload/navigation behaviour.
- [ ] Parley behaviour unchanged beyond explicitly authorised performance work.
- [ ] Every final claim is supported by an executed test, source inspection or payload evidence label.

**This document is the sole correction authority. All 59 issues are ready for the correction workflow; there are no partially-confirmed issue statuses and no further user decision is required for the instructions recorded here. Begin with Stage 1 and follow the sequence above. Do not ask another model to re-audit or reinterpret the locked design decisions.**
