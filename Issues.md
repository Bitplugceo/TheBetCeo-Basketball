# Basketball Engine Audit — Complete Issue and Correction Register

**Total issue entries:** 59
**Issue IDs:** 1–59 (consecutive; no gaps or duplicates)
**Purpose:** One authoritative issue register and correction specification for the fixing model.

## User-approved design decisions and correction boundaries

| Issue | Disposition | Required treatment |
|---:|---|---|
| 1 | **LOCKED DESIGN — preserve as-is** | Use regulation-only model scores and simulation even when the supplied full-game line includes overtime. Do not add OT to the prediction calculation. |
| 3 | **LOCKED DESIGN — preserve as-is** | The current configured recent-form weighting, including unequal weights and recency-decay behaviour, is intentional. Do not replace it with equal weights unless the user authorises that change. |
| 4 | **USER-DIRECTED CHANGE — then lock** | Q4, highest-quarter and lowest-quarter markets must wait for the official final game result before settlement, including when the game enters OT. |
| 9 | **USER-DIRECTED CHANGE — then lock** | H2 markets must wait for the official final game result before settlement. Keep the H2 score itself limited to the regulation second half. |
| 56 | **USER REQUIREMENT — remove display, then lock** | Do not display Scores24 odds in pick notes, tables, tooltips or other Scores24 UI. Keep the odds internal only if needed for compatibility. |

### Mandatory instruction to every fixing model

Treat the user-approved decisions above as authoritative product requirements, not audit hypotheses. Do not reinterpret, reopen, independently re-audit, or change Issues 1 and 3. Implement the requested behaviour for Issues 4, 9 and 56, test it, and then place the exact `>> [AUDIT-LOCKED]` note beside the relevant implementation. Once that note is present and the specified tests pass, no later model may audit or change those locked behaviours unless the user explicitly authorises it.

For all remaining issues, verify the current source location before editing. Preserve the proof level stated in each issue: an earlier source-level finding is not to be described as a fresh runtime test. Do not invent function names, line numbers, markers, test output or successful results. For Issues 47 and 50, verify the suspected provider-shape/status behaviour before treating it as confirmed. For Issues 48 and 49, treat the recorded missing provider routes as implementation work, subject to current-source confirmation.

### Settlement and prediction scopes must not be confused

- **Prediction scope (Issue 1):** the model intentionally predicts using regulation-only scoring/simulation, even where the market line supplied to it is OT-inclusive.
- **Settlement timing (Issues 4 and 9):** these markets wait for the official final game state, so an OT game is not prematurely finalised at the end of regulation. Waiting for game final does not authorise adding OT points to a Q4 or H2 actual. Keep each market’s score extraction scope as specified below.

---

Issue 1 :

**[High] [LOCKED DESIGN] OT-inclusive full-game markets receive probabilities from regulation-only simulation samples**

**Disposition:** **LOCKED DESIGN — NO CODE CHANGE**

**User-approved design:** The prediction engine intentionally uses regulation scores only and excludes overtime entirely from the prediction calculation, even when the supplied full-game bookmaker line includes overtime.

**Required behaviour:** Keep the supplied market line unchanged as the comparison line. Keep projected scores, simulation samples, distributions, probabilities, winner/handicap/total/team-total calculations and pick decisions on the regulation-only model basis. Do not append simulated or actual OT points to the prediction inputs, and do not switch to an OT-inclusive model distribution.

**Code location to annotate:** `Yes 2.txt` — `bbApplyUnifiedSimulationToPick` around line 5204 and the OT-sensitive market branch; also annotate the nearest central simulation/model boundary if needed so the rule is visible before probabilities are generated.

**Exact locked note to add:**

```text
>> [AUDIT-LOCKED] USER-APPROVED DESIGN: The basketball prediction model is regulation-only. Use regulation scores and regulation-only simulation samples for predictions and probabilities, even when the supplied full-game market line includes overtime. Never add OT points or OT simulation samples to this model calculation. This difference is intentional. Do not re-audit, reinterpret, or change it unless the user explicitly authorises a change.
```

**Verification boundary:** Confirm that a fixture that enters overtime still receives regulation-only model projections and probabilities against the unchanged supplied line. This is a preservation check, not a request to make the prediction distribution match the bookmaker's OT-inclusive settlement scope.

**Historical audit note:** This was originally flagged as an incorrect formula because prediction scope and market-line scope differ. The user has confirmed that the difference is deliberate. The earlier audit's proposed OT-inclusive simulation fix is withdrawn and must not be applied.

---

Issue 2 :

**[Medium] [INCORRECT FORMULA] Retrospective candidate Brier scoring mishandles pushes and uses unconditional win probability**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — retrospective candidate scoring/Brier update path. The earlier audit recorded the scorer and its probability/outcome handling, but the exact function boundary and line range were not preserved in the current issue archive.

- **Why it's an issue:** A push is a third settlement outcome, not a loss and not a decisive win. The candidate scorer treats an integer-line push as a loss in its scoring path and evaluates the prediction using unconditional win probability even where the appropriate comparison is conditional on a decisive result or must explicitly account for push probability. This mixes incompatible outcome definitions in the Brier comparison.

- **Proof:** Prior audit finding. The raw proof runner/output and exact earlier source span are not present in the current workspace; no fresh execution is claimed in this merge.

- **Damage to the engine:** Candidate models can be incorrectly rewarded or penalized, so tuning selection and stored model comparisons may favor the wrong probability calibration. Push-heavy markets are especially exposed.

- **Permanent fix:** Represent outcomes as win, loss and push throughout the candidate-scoring path. Use the appropriate multiclass/Brier treatment or a clearly specified decisive-outcome conditional score. Do not recode a push as a loss, and do not compare unconditional probabilities against a decisive-only outcome denominator. Add exact integer-line, half-line and split-line tests.

- **Improvement after the fix:** Candidate comparisons will use consistent settlement semantics and probability definitions, preventing pushes from distorting model selection.

---

Issue 3 :

**[High] [LOCKED DESIGN] Five-game recent-form calculation accepts unequal weights and exponential recency decay**

**Disposition:** **LOCKED DESIGN — NO CODE CHANGE**

**User-approved design:** The recent-form weighting behaviour reported in this issue is intentional. Preserve the current five-game recent-form calculation with its configured weights, including unequal weights and the `recencyDecay` behaviour where configured. Do not force every game to equal weight and do not remove the weighting mechanism as part of this correction pass.

**Code locations to annotate:** `Yes 2.txt` — `bbResolveRecencyWeights` at lines 18121–18130 and `bbRecencyWeightedMean` at lines 24927–24937, plus any live caller/configuration boundary that controls the selected weights.

**Exact locked note to add:**

```text
>> [AUDIT-LOCKED] USER-APPROVED DESIGN: The current five-game recent-form weighting model is intentional. Preserve its configured per-game weights, including unequal weights and the recencyDecay weighting behaviour where configured. Do not replace it with equal weights, remove recency decay, or reinterpret this as a formula defect unless the user explicitly authorises a change. Do not re-audit this design decision.
```

**Verification boundary:** Confirm only that the existing configured weighting path remains connected to the intended five-game recent-form sample and that this correction pass does not alter it. Do not run a fix that forces `[1,1,1,1,1]` or removes `recencyDecay`.

**Historical audit note:** The earlier audit classified unequal weights and exponential recency decay as a contract violation. The user has now identified this behaviour as a design choice. The earlier proposed equal-weight fix is withdrawn.

---

Issue 4 :

**[Medium] [USER-DIRECTED CORRECTION] Q4, highest-quarter and lowest-quarter completion checks ignore an ended fourth period**

**Disposition:** **USER-DIRECTED CHANGE REQUIRED — LOCK AFTER TESTING**

**User-approved behaviour:** Q4, highest-quarter and lowest-quarter markets must wait for the official final game result before settlement. If the game enters overtime, these markets must remain pending until the final scoreboard/status is available. Do not settle them merely because Q4 ended or because overtime began.

**Score-scope boundary:** This is a settlement-timing rule. It does not authorise adding overtime points to Q4 or changing the existing quarter-scoring definition for Q4/highest-quarter/lowest-quarter markets. Extract the actual quarter values using the market's existing verified scoring scope, then settle only after official game final.

**Location:** `Yes 2.txt` — `isPickPeriodComplete` at lines 30435–30459, particularly the `hq`/`lq`/`q4` predicate, plus the final-score extraction and settlement caller that consumes this predicate.

**Required fix:** Change the completion/settlement path so `q4`, `hq` and `lq` cannot become final at the end of regulation period 4. They become eligible for final settlement only when the event is explicitly final and an official final score is available. An OT-period transition is not game final. If the feed has not yet supplied a trustworthy final status/score, leave the market pending. Preserve the existing score extractor's quarter scope; do not add OT points into Q4 merely because settlement is delayed.

**Required tests:** (1) Q4 ends with no OT but event remains in-progress: still pending; (2) game enters OT: still pending; (3) multiple OT periods: still pending; (4) official final arrives: settle once from the correct quarter data; (5) missing/inconsistent final status or score: remain pending; (6) verify Q4/HQ/LQ do not accidentally use the full-game final score as their quarter actual.

**Exact locked note to add after the fix passes:**

```text
>> [AUDIT-LOCKED] USER-APPROVED SETTLEMENT DESIGN: Q4, highest-quarter and lowest-quarter markets must wait for the official final game result, including when overtime occurs. Do not settle at Q4 end or OT start. Once final, use each market's existing verified quarter-score scope; do not add overtime points to Q4 unless the user explicitly changes that market definition. Do not re-audit or change this timing rule without user approval.
```

**Historical audit note:** The earlier recommendation to settle Q4/HQ/LQ immediately when the fourth period ends is superseded by this user instruction.

---

Issue 5 :

**[High] [DATA INTEGRITY RISK] Signal learner drops competition and season identity when grouping fitted parameters**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — signal-fit row grouping in `bbSignalEntriesForRow` and `bbSignalGroupRows` at lines 1120–1130; fit lookup in `bbSignalModelParams` at lines 904–916.

- **Why it's an issue:** Signal-fit rows are grouped under a global market bucket and a normalized league-plus-market-bucket key. Competition identity and season identity are not part of the fit key. The live model then looks up league/bucket first and can use the global bucket fallback. Distinct competitions or seasons under the same league key can therefore contribute to a pooled fit without a verified same-competition/same-season evidence boundary.

- **Proof:** Source-level proof from the grouping and lookup keys at the cited lines. The earlier raw fit dataset/test output was not retained in the current workspace, so no new execution is claimed.

- **Damage to the engine:** A model fit learned on one competition or season can influence another competition or season with different scoring patterns, rules or data quality. This can bias live probabilities and conceal small-sample or stale-sample issues.

- **Permanent fix:** Add competition ID and season ID to the stored row identity, grouping key, minimum-sample gate and lookup key. Permit a broader fallback only through an explicit, validated hierarchy with separate sample thresholds and recorded scope metadata. Do not silently fall back from an unverified competition to a global bucket.

- **Improvement after the fix:** Signal parameters will be trained and applied within traceable competition/season boundaries, with any broader fallback being explicit and auditable.

---

Issue 6 :

**[High] [DATA INTEGRITY RISK] Forecast-error profile omits season identity from its snapshot and cache contract**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — live profile retrieval through `bbSignalModelParams` at lines 925–961 (especially the call at lines 935–937). The earlier audit traced the forecast-error batch snapshot, stored rows, function arguments, cache key and filtering path; the exact storage-side line ranges were not retained in this workspace.

- **Why it's an issue:** The forecast-error profile is requested with league, market, competition, teams, default SD, cutoff and model version, but the traced profile snapshot/rows/cache contract omits season identity. Without season in the snapshot, rows, arguments, cache key and filters, records from separate seasons can be merged or reused as though they belonged to one season.

- **Proof:** Prior audit finding and source-level caller evidence at lines 925–961. The original cache/batch excerpts and raw test output are not present in the current workspace; no fresh execution is claimed.

- **Damage to the engine:** Forecast-error bias and SD estimates can be stale or contaminated across seasons, distorting probability distributions and making a season-specific validation sample appear larger or more representative than it is.

- **Permanent fix:** Add season identity end-to-end: batch snapshot, each persisted row, profile function arguments, cache key and all selection filters. Treat missing/ambiguous season identity as ineligible for season-specific calibration. Add tests proving that two seasons with the same league and competition do not share cached profile rows.

- **Improvement after the fix:** Forecast-error profiles will be reproducible and season-scoped; stale or cross-season data will no longer leak into live variance and bias estimates.

---

Issue 7 :

**[High] [DATA INTEGRITY RISK] Future finished games can leak into historical venue-form adjustments**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `installBBStage10CanonicalHistory` begins at line 56541. `_venueRowsFromStats` at lines 56699–56725 selects home/away and period-specific venue rows without applying the as-of cutoff, then writes those rows into the canonical output. The live consumer is `bbHomeCourtSideAdjustment` at lines 36661–36695, which reads `homeGameRows5` / `awayGameRows5` independently of the filtered overall sample.

- **Why it's an issue:** The canonicalizer explicitly filters its main `overallGameRows5` sample by result-availability time `< cutoff`. However, its venue selector only checks that each venue row has an event ID, correct team/home-away identity, `completed === true`, valid regulation scores and a parseable date. It never checks the prediction cutoff or the row's settlement/availability timestamp. The resulting home/away arrays can therefore contain games that were not known at the historical prediction time, even while the overall sample is correctly filtered. The home-court adjustment then combines those future venue rows with the as-of overall rows.

- **Proof:** Executed the production `canonicalize` function and `bbHomeCourtSideAdjustment` with a fixed prediction cutoff, E045. The canonical overall sample correctly retained only three pre-cutoff rows. The same canonical output's home-venue sample also included two post-cutoff completed games because the venue selector did not apply the cutoff. With old home scores of 80 and future home scores of 120, the live home-court `formAdj` changed from **0.00** (control containing only eligible rows) to the **+10.00-point cap** (sample containing the two future rows). Raw runner: `/mnt/data/calc_audit/run_e045_stage10_venue_cutoff_proof.js`; output: `/mnt/data/calc_audit/E045-output.json`. This is a controlled synthetic test of the exact production canonicalizer and HCA consumer, not a claim about the user's current stored rows.

- **Damage to the engine:** Historical replay can use future home/away scoring performance to modify FT and H1 projections. This creates look-ahead bias even when the primary last-five overall history is properly cutoff-filtered. It can change expected scores and all dependent totals, spreads and probabilities.

- **Permanent fix:** Apply the same strict availability cutoff to every venue candidate before sorting and taking the last five. Prefer provider result-availability timestamps; otherwise use the existing conservative availability estimate. If the cutoff is missing or invalid, do not use venue-form adjustments. Apply the same rule to home/away FT, H1, H2 and quarter-specific venue arrays, and assert that every venue row ID is a subset of the permitted as-of history universe.

- **Improvement after the fix:** Overall and venue samples will use the same as-of boundary. A future completed fixture will no longer alter a historical home-court adjustment or replayed projection.

---

Issue 8 :

**[High] [INCORRECT FORMULA] Independent market forecast-error biases and standard deviations break additive projection identities**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — market-specific forecast-error profile retrieval and return values in `bbSignalModelParams` at lines 925–961; downstream period/team/quarter market application. The exact downstream call-site spans were not retained in the cumulative issue record.

- **Why it's an issue:** Each market can receive its own forecast-error bias and SD. If independently applied to FT, team, half and quarter distributions, those corrections do not necessarily reconcile. An additive team-score correction should flow consistently into the FT total; H1 and H2 must add to FT; quarter totals must add to their corresponding halves and full game. Separate market-specific bias shifts can break these identities.

- **Proof:** Source-level evidence for independent per-market profile returns at lines 925–961, plus prior audit finding on the downstream identity break. The earlier numerical harness/output is not present in the current workspace.

- **Damage to the engine:** Market projections can disagree with each other for the same simulated game. For example, the sum of team projections may not equal FT, or halves/quarters may not reconcile. This causes contradictory picks and probabilities across linked markets.

- **Permanent fix:** Use a coherent hierarchical correction system. Apply team-level forecast-error corrections to team scores, derive FT from the corrected team scores, and derive periods/quarters through constrained allocation so identities hold. Estimate residual variance at the market level where appropriate, but do not apply independent additive biases that violate score identities. Add automated identity assertions for every simulation row and final projection.

- **Improvement after the fix:** Related market projections will reconcile to one underlying game score model, reducing contradictions and ensuring the same scoring outcome drives totals, team totals, halves and quarters.

---

Issue 9 :

**[High] [USER-DIRECTED CORRECTION] H2 markets can be marked complete at regulation end while score extraction still requires game final**

**Disposition:** **USER-DIRECTED CHANGE REQUIRED — LOCK AFTER TESTING**

**User-approved behaviour:** H2 markets must wait for the official final game result before settlement. If the game goes to overtime, H2 remains pending until the final scoreboard/status is available.

**Score-scope boundary:** H2's actual score remains the regulation second-half score (the validated competition-format H2 periods, such as Q3+Q4 in a four-period competition). Do not add overtime points to H2. Waiting for official game final controls settlement timing only; it does not redefine the H2 scoring period.

**Location:** `Yes 2.txt` — H2 completion logic in `isPickPeriodComplete` at lines 30447–30450, together with H2 settlement score extraction and `_settleTrackedPickFromCompetitionCore` / final settlement gates. The exact score-extractor line range was not preserved in the earlier issue archive and must be verified in the current file.

**Required fix:** Keep H2 pending after regulation ends, including when the game proceeds into overtime. Mark H2 eligible for final settlement only when the event is explicitly final and the official final scoreboard is available. At that point, extract only the regulation H2 points using the verified two-period/four-period competition structure. If the feed has no trustworthy final status/score or the H2 period data is inconsistent, leave the market pending; do not silently fall back to the full-game score or an OT-inclusive score.

**Required tests:** (1) regulation ends and event remains live: pending; (2) OT begins: pending; (3) game has multiple OT periods: pending; (4) official final arrives: settle from regulation H2 only; (5) two-period and four-period competition formats; (6) missing/inconsistent period scores: pending; (7) ensure OT points never enter the H2 actual.

**Exact locked note to add after the fix passes:**

```text
>> [AUDIT-LOCKED] USER-APPROVED SETTLEMENT DESIGN: H2 markets must wait for the official final game result, including when overtime occurs. H2 actual scoring remains the regulation second-half score only; never add overtime points to H2. Do not settle at regulation end or OT start. Do not re-audit or change this timing/scoring boundary without user approval.
```

**Historical audit note:** The earlier recommendation to settle H2 immediately at the regulation boundary is superseded by this user instruction.

---

Issue 10 :

**[Medium] [SILENT FAILURE] Empty `maxRelativeDisagreement` value is coerced to zero and passes a policy gate**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — pace/reconciliation policy validation around lines 22857–22888 and policy construction/verification around lines 22909–22923. The comparison path also consumes the threshold in the nearby reconciliation logic.

- **Why it's an issue:** The policy path converts the stored threshold with `Number(...)`. An empty string is coerced to numeric zero. A missing/empty threshold can therefore be treated as a real, maximally strict zero-disagreement threshold and may pass a finite-number check instead of being rejected as missing configuration.

- **Proof:** Source-level proof from the policy coercion and validation path recorded in the prior audit. The earlier direct runtime case is not retained in the current workspace; no fresh execution is claimed.

- **Damage to the engine:** An incomplete or corrupted policy record can silently become an apparently valid threshold. That can incorrectly accept/reject reconciliation and distort downstream eligibility of pace/quarter projections.

- **Permanent fix:** Validate the raw value before conversion. Reject `null`, `undefined`, empty and whitespace-only strings; accept only an explicitly supplied finite number inside the approved range. Require the validated marker and current policy fingerprint at every consumer.

- **Improvement after the fix:** Missing configuration will fail explicitly instead of masquerading as a valid zero threshold, and reconciliation eligibility will be based only on validated policies.

---

Issue 11 :

**[High] [DATA INTEGRITY RISK] Schedule-strength weights use current standings without an as-of cutoff**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbScheduleStrengthGameWeights` at lines 18132–18160, especially the current `_espnStandingsCache` lookup at lines 18133–18140; recent-form caller at line 25215.

- **Why it's an issue:** The weighting function reads opponent win percentages from the current standings cache and does not select a standings snapshot valid at the prediction timestamp. Historical/replay calculations can therefore weight past opponents using standings that include games played after the historical prediction date.

- **Proof:** Source-level proof from the cache lookup and absence of an as-of argument/filter in the cited function. The earlier replay fixture harness/output is not retained in the current workspace.

- **Damage to the engine:** Historical recent-form projections can contain future standings information, creating look-ahead bias and contaminating the schedule-strength adjustment.

- **Permanent fix:** Store dated standings snapshots and select the latest snapshot strictly before the prediction cutoff. Pass the same cutoff through every schedule-strength calculation. If no valid snapshot exists, disable the schedule-strength weighting and record the reason; do not fall back to current standings in replay.

- **Improvement after the fix:** Schedule-strength adjustments will be temporally valid and reproducible in historical runs, eliminating future-standings leakage.

---

Issue 12 :

**[High] [DATA INTEGRITY RISK] P10 correction application ignores the fixture prediction timestamp and uses the current time cutoff**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — P10 projection-correction application, including the live call around line 40002 and the correction implementation around line 49317 / definition around line 55228. The precise internal line range where `Date.now()` is selected was recorded in the earlier audit but is not retained in this workspace.

- **Why it's an issue:** The P10 correction application resolves its training/evidence cutoff using the current clock rather than the fixture's prediction timestamp. For historical/replay analysis, the correction set can therefore contain evidence recorded after the historical prediction time.

- **Proof:** Prior audit finding and traced live caller/application path. The prior raw replay harness/output is not present in the current workspace; no fresh execution is claimed.

- **Damage to the engine:** Historical projections can be corrected using future observations, producing look-ahead bias in predictions and retrospective performance evaluation.

- **Permanent fix:** Pass the fixture's immutable prediction timestamp into the P10 apply function and use it for every lookup, training cutoff and cache key. In replay mode, reject missing timestamps rather than substitute `Date.now()`. Include cutoff identity in diagnostics and test that a post-cutoff correction is never applied.

- **Improvement after the fix:** P10 will use only correction evidence available at the fixture's prediction time, aligning historical and live behavior.

---

Issue 13 :

**[High] [DATA INTEGRITY RISK] P10 correction key omits season and falls back to league/global corrections without exact evidence**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — P10 correction lookup/application path around line 49317 and implementation around line 55228. The earlier audit identified the key construction and fallback path; its exact full line span is not retained in the current workspace.

- **Why it's an issue:** The P10 exact lookup key does not include season. When an exact match is unavailable, the application can fall back to league-level or global learned corrections and apply them to a competition without exact evidence. That collapses distinct seasons/competitions into one correction scope.

- **Proof:** Prior audit source trace. The exact cache records and raw test output are not present in the current workspace; no new execution is claimed.

- **Damage to the engine:** Corrections learned from different seasons or competitions can be applied to a fixture with different scoring/rule behavior, biasing live projections and hiding the lack of directly relevant evidence.

- **Permanent fix:** Include normalized competition ID and season ID in the P10 exact key, stored rows, filters and cache identity. Require an explicit minimum evidence threshold for each fallback level and label the applied scope. Do not automatically apply a league/global correction where the competition scope is unverified.

- **Improvement after the fix:** P10 corrections will be tied to the correct competition and season, and any broader fallback will be controlled, transparent and evidence-qualified.

---

Issue 14 :

**[Medium] [INCORRECT FORMULA] Candidate push is not credited correctly against a baseline loss in retrospective scoring**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — candidate outcome comparison at lines 15000–15025, where `candidatePush` and `candidateLost` are derived and the candidate/baseline delta is assigned; the associated Brier scoring path is part of the retrospective candidate scorer.

- **Why it's an issue:** The code recognizes `candidatePush` and excludes it from `candidateLost`, but the delta logic leaves a candidate push against a baseline loss at zero. Under the recorded candidate ROI-delta comparison, a push is a neutral candidate outcome while the baseline lost, so the candidate should receive the corresponding one-unit improvement rather than no credit. The adjacent Brier path also must not pass that push into a binary loss outcome.

- **Proof:** Source-level proof for the zero-delta branch at lines 15009–15021, plus prior audit analysis of the associated Brier outcome. The earlier numeric runner/output is not in the current workspace; no fresh execution is claimed.

- **Damage to the engine:** Candidate tuning scores understate the benefit of a candidate that converts a baseline loss into a push. This distorts candidate ranking and can favor inferior configurations.

- **Permanent fix:** Implement an explicit three-outcome candidate/baseline payoff table. For ROI delta, compute candidate and baseline units under the same odds and settlement rules; a candidate push must be scored as zero return, not a loss, and compared against the actual baseline return. Separately use a push-aware probability score for Brier evaluation. Add win/loss/push cross-product tests.

- **Improvement after the fix:** Candidate rankings will correctly reflect push outcomes and the actual change in return, without treating pushes as binary losses or ignoring improvements over a baseline loss.

---

Issue 15 :

**[Medium] [INCORRECT FORMULA] Venue and neutral-site metadata are dropped before home-court adjustment**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `getCurrentFixtureMeta` lines 27811–27859; `getFixtureSideRole` lines 35463–35478; home-court adjustment helper `bbHomeCourtSideAdjustment` at lines 36661–36695; full-game adjustment call around lines 36748–36751; H1 adjustment call around lines 37078–37081; fixture snapshot field removal around line 38006. The H2 projection helper has a separate missing allocated HCA path (Issue 25).

- **Why it's an issue:** `getCurrentFixtureMeta` constructs a new metadata object containing team and competition identity but omits `venue`, `venueName`, venue location fields, `neutralSite` and `neutral`. Even when the selected fixture option contains those fields, they do not reach `bbHomeCourtSideAdjustment`. `getFixtureSideRole` therefore still labels the listed home/away teams as home/away, and the HCA helper applies the ordinary positive/negative base shift without a neutral-site check. The fixture snapshot path also deletes the venue/neutral properties before persistence.

- **Proof:** Executed E051 with the exact production `getCurrentFixtureMeta`, `getFixtureSideRole` and `bbHomeCourtSideAdjustment` functions. A controlled fixture option explicitly supplied `neutralSite=true`, `neutral=true` and a neutral venue; the metadata getter returned none of those fields. The helper applied `+1` to the listed home side and `-1` to the away side with `homeCourtPoints=2`, exactly the same as the non-neutral control. See `/mnt/data/calc_audit/E051-evidence-summary.md` and raw output `E051-output.json`. This confirms the in-file metadata/HCA failure; external provider population remains unverified because `bb-fetch.js` is unavailable.

- **Damage to the engine:** Neutral-site games can receive a normal home-court advantage, shifting team scores, full-game margin, winner/handicap probabilities and period projections in the wrong direction.

- **Permanent fix:** Preserve venue ID, venue designation and explicit neutral-site flag from fixture retrieval through normalized fixture metadata and all projection contexts. Apply zero home-court advantage for a verified neutral site; fail closed or use an explicitly documented unknown-venue policy when metadata is absent. Test home, away, neutral and unknown venue cases.

- **Improvement after the fix:** Home-court adjustments will reflect the actual venue, eliminating spurious home advantage at neutral sites and making period/full-game projections consistent.

---

Issue 16 :

**[Medium] [INCORRECT FORMULA] Mixed-odds canary rollback uses the mean of individual implied probabilities as pooled break-even**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — Edge Lab mixed-odds canary/rollback calculations in the canary and recovery logic around lines 49756–49964. Exact smallest function boundaries were not retained in the prior issue record.

- **Why it's an issue:** The rollback logic uses an arithmetic mean of individual implied probabilities as the break-even benchmark for a pooled sample of bets with different prices. The correct break-even rate for a mixed-odds portfolio is weighted by the actual odds/exposure of the settled rows; a simple average of per-row break-even rates does not represent the pooled expected return.

- **Proof:** Prior audit finding; raw E021 runner/output is not present in the current workspace, so no new execution is claimed.

- **Damage to the engine:** Canary rollback decisions can be triggered too early or too late because a mixed-odds result is compared with an incorrect profitability threshold. This can reject viable candidates or retain losing ones.

- **Permanent fix:** Calculate pooled break-even from the actual settled stake/odds records using the same return definition as the measured canary result. If stakes are equal, aggregate per-bet expected loss/win units rather than averaging implied probabilities. Define and test mixed price sets with different frequencies and stakes.

- **Improvement after the fix:** Canary and rollback decisions will use the true portfolio break-even point for the observed odds distribution.

---

Issue 17 :

**[Medium] [INCORRECT FORMULA] Exposure calculation turns zero-Kelly skip picks into one-unit risk**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — Edge Lab `exposure` at lines 53981–53990, especially the stake substitution at line 53983.

- **Why it's an issue:** The exposure calculation uses `x.final > 0 ? x.final : st.s.unit`. A zero final stake means the stake calculator skipped the selection, but the exposure function substitutes the default unit stake anyway. The rendered risk summary therefore includes exposure for a pick the staking engine explicitly assigned zero stake.

- **Proof:** Source-level proof at line 53983. The earlier E022/Evidence runner was not present in the current workspace; no fresh execution is claimed.

- **Damage to the engine:** Pending exposure and daily-cap reporting can be overstated, and risk summaries can contradict suggested stakes. Users may believe they have risk on selections that were actually skipped.

- **Permanent fix:** Use the actual final stake as the exposure amount. Exclude zero-stake/NO PLAY entries from financial exposure, while optionally reporting them separately as un-staked recommendations. Do not replace a zero stake with the configured unit.

- **Improvement after the fix:** Exposure, daily cap and correlation-risk summaries will represent only actual suggested stakes and will agree with the stake table.

---

Issue 18 :

**[High] [INCORRECT FORMULA] Auto-pause guard floors actual break-even at 50%**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — Edge Lab auto-pause/rollback break-even and scope guard calculations around lines 53383–53620. The exact guard expression's full line range was not preserved in the current workspace.

- **Why it's an issue:** The auto-pause guard floors the break-even requirement at 50%. For odds above even money, the true break-even win rate is below 50%; applying a 50% floor can classify a profitable higher-odds scope as failing the guard. The pause decision is therefore inconsistent with the actual prices of the selections.

- **Proof:** Prior audit finding. The E023 runner/output is not present in the current workspace; no new execution is claimed.

- **Damage to the engine:** Profitable or acceptable higher-odds scopes can be paused incorrectly, suppressing picks and distorting the recovery/reopen process.

- **Permanent fix:** Compute break-even from each settled pick's actual odds and stake, aggregate using the same return metric used by the pause rule, and compare the observed result against that price-aware benchmark. Do not impose a 50% floor unless the scope is explicitly restricted to even-money prices.

- **Improvement after the fix:** Auto-pause and recovery decisions will match the actual odds mix and will not penalize profitable higher-odds markets for winning less than 50% of the time.

---

Issue 19 :

**[High] [INCORRECT FORMULA] Edge Lab calibration compares unconditional win probability with decisive-only win rate**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — Edge Lab calibration aggregation/rendering around lines 53592–53607 and its underlying ledger tally/calibration helpers. The exact probability numerator/denominator line range was not retained in the earlier issue record.

- **Why it's an issue:** The calibration path compares unconditional model win mass with an observed decisive win rate after pushes have been excluded from the outcome denominator. These are different quantities. If pushes are removed from observed outcomes, predicted probabilities must also be conditioned on a decisive result, or the calibration must include push probability as a separate outcome.

- **Proof:** Prior audit finding. The E024 runner/output is not present in the current workspace; no fresh execution is claimed.

- **Damage to the engine:** Calibration charts and summaries can make the model appear over- or under-confident simply because pushes are treated differently in predicted and observed rates. This can mislead model evaluation and tuning.

- **Permanent fix:** Use one consistent outcome space. Either compare three-outcome probabilities `(win, push, loss)` with three-outcome observations or transform win probability to conditional decisive probability using `P(win)/(1-P(push))` and compare it against decisive-only win rate. Keep the denominator and sample count explicit.

- **Improvement after the fix:** Calibration reports will compare like with like and will correctly account for pushes.

---

Issue 20 :

**[High] [DATA INTEGRITY RISK] Push rows contaminate decisive-price break-even used by auto-pause and recovery**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — Edge Lab auto-pause, trigger and recovery calculations around lines 53383–53620, including the scope statistics consumed by the pause view and guard.

- **Why it's an issue:** Push rows are included in a decisive-price break-even calculation even though the measured decisive win rate excludes pushes (or treats them under a different denominator). The trigger and recovery logic therefore compares statistics built from inconsistent settlement populations.

- **Proof:** Prior audit finding. The E025 runner/output is not present in the current workspace; no fresh execution is claimed.

- **Damage to the engine:** Auto-pause may be activated or cleared on the basis of an incorrect break-even comparison. A scope's recovery record may also be misrepresented when pushes accumulate.

- **Permanent fix:** Separate decisive outcomes from pushes in the scope ledger. For win-rate tests, compute decisive wins divided by decisive decisions and use a matching decisive break-even probability. For ROI tests, include pushes as zero-return outcomes and calculate realized units against the actual stake/odds. Use the same defined metric for pause and recovery.

- **Improvement after the fix:** Pause and recovery logic will compare consistent populations and settlement metrics, preventing pushes from distorting the state of a scope.

---

Issue 21 :

**[High] [INCORRECT FORMULA] Winner and handicap simulations use separate margin draws instead of the simulated team-score margin**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbBuildUnifiedFullMarketSimulation` around lines 5038–5044 and 5075–5076; `bbUnifiedSimJointWou` around lines 4847–4862; `bbApplyUnifiedSimulationToPick` around lines 5225–5230; simulation metadata around line 5156; live caller around lines 40080–40082.

- **Why it's an issue:** Each simulation draw creates team scores and stores the canonical score margin as `fullA - fullB` at line 5074. It then creates separate independent `winner_margin` and `handicap_margin` draws at lines 5075–5076 using separate SDs and random noise. Winner and handicap probabilities are therefore not calculated from the margin implied by the same simulated team scores. The metadata flag `marginIsScoreConsistent: true` contradicts the implemented independent margin paths.

- **Proof:** Prior audit evidence E022: `run_live_margin_coherence_proof.js` with raw output `live-margin-coherence-output.txt`. The earlier audit reported 6,000 deterministic simulations: paired score-margin win rate 71.03%, winner-market margin win rate 97.80%, handicap 79.92%, score/winner sign disagreement 30.20%, and winner/handicap disagreement 21.45%. Those runner/output files are not present in the current workspace, so this consolidation does not claim a fresh rerun. The reported SDs were test parameters, not claims about current production tunings.

- **Damage to the engine:** Winner, handicap, same-game winner/total and score projections can describe mutually incompatible versions of the same simulated game. A team can win the simulated score more often than its winner probability suggests, or the margin distribution used for handicap can disagree with the score pair.

- **Permanent fix:** Use the canonical paired score margin `fullA - fullB` for winner, handicap and same-game winner/total calculations. If a validated calibration layer is applied, it must preserve the relationship to the simulated score pair or explicitly model a documented shared residual. Remove independently sampled winner/handicap margins and correct the consistency metadata. Test score sign, handicap line, and same-game joint outcomes on identical simulation rows.

- **Improvement after the fix:** Winner, handicap and total markets will be derived from coherent game outcomes, restoring cross-market consistency and making probabilities interpretable against the same simulated score distribution.

---

Issue 22 :

**[Medium] [CONFIRMED BUG] Final live thresholds use an outdated blowout gap after simulation changes projections**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — initial blowout gap calculation around line 36930; P10 projection changes around lines 40011–40016; simulation projection updates around lines 40000–40002; final pick refresh around lines 40163–40180; threshold helper around lines 34265–34290; final confidence/threshold consumers around lines 40252–40412.

- **Why it's an issue:** `ftCalc.blowoutGap` is captured before P10 and the unified simulation can update the team projections. The later final pick/threshold path uses the stored gap without recomputing it from the final adjusted team projections. The threshold can therefore be based on an obsolete expected margin.

- **Proof:** Prior audit evidence E023: `run_live_stale_blowout_threshold_proof.js`, output `live-stale-blowout-threshold-output.txt`. The earlier example changed the projections from 105–95 (gap 10) to 115–85 (gap 30), while the threshold path retained the stale gap and produced 2.00 instead of the final-gap-based 2.30 under the test boundary/multiplier. The runner/output are not present in the current workspace, so no fresh execution is claimed.

- **Damage to the engine:** Confidence and market thresholds can be too lenient or too strict after projections change, affecting pick eligibility and grade decisions on the final output.

- **Permanent fix:** Recalculate `blowoutGap` after all P10 and simulation projection updates, immediately before final threshold/confidence evaluation. Prefer deriving it directly from the final team projections at each final gate rather than storing a stale mutable field. Add regression tests where corrections increase, decrease and reverse the projected margin.

- **Improvement after the fix:** Final pick thresholds will reflect the same projections shown and used by the final simulation, eliminating stale-margin gating.

---

Issue 23 :

**[Medium] [DATA INTEGRITY RISK] Unvalidated advanced quarter projections alter live Q1–Q4 simulation shares**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbPaceAuditSelfDerivedPeriodReconciliation` around lines 33335–33367; `bbPaceAuditBuildQuarterProjectionBundle` around lines 33392–33410; live caller around lines 39880–39889; quarter model consumption around lines 4702–4708.

- **Why it's an issue:** The fallback quarter bundle accepts self-derived quarter projections within a 15% disagreement band, rescales them to FT anchors and can return `eligible: true` even when the policy's validated flag is false. The live quarter model then consumes the bundle based on `eligible` alone. The self-derived projections can therefore change live simulation shares without independently validated competition-specific reconciliation policy.

- **Proof:** Prior audit evidence E024: `run_live_p1_unvalidated_quarter_bundle_proof.js`. The runner/output is not present in the current workspace, so this consolidation does not claim a fresh execution.

- **Damage to the engine:** Unverified pace/period estimates can shift Q1–Q4 means and variances and alter quarter/half/FT probabilities while appearing eligible as though they passed the required validation.

- **Permanent fix:** Require an independently validated, current competition/season reconciliation policy before a quarter bundle can be marked eligible for live use. Self-derived quarter bundles may remain diagnostic-only and must not enter the simulation unless the policy validation succeeds. Carry the validation status and policy fingerprint through the consumer, and test invalid/missing/stale policies.

- **Improvement after the fix:** Live quarter shares will be driven only by validated competition-specific evidence; unvalidated estimates will no longer silently alter predictions.

---

Issue 24 :

**[High] [INCORRECT FORMULA] Two-period competitions simulate H1 and H2 independently, breaking H1 + H2 = FT identity**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — two-period competition selection around lines 4898–4909; reconciliation bypass around lines 4910–4918; independent half generation around lines 5042–5053; FT sample generation around line 5074; live caller around lines 40053–40055.

- **Why it's an issue:** In the independent-half branch, H1 and H2 are generated with separate random draws rather than being constrained to sum to the regulation full-game score. The FT draw is generated independently from the team score model. The resulting simulation rows do not reliably satisfy `H1 + H2 = FT` for two-period competitions.

- **Proof:** Prior audit evidence E025: `run_live_two_period_half_identity_proof.js`. The earlier audit reported 6,000 NCAA simulations: mean FT 190.146, mean H1 95.094, mean H2 105.104, mean H1+H2 200.198, mean difference +10.052, correlation 0.0163, and only 104/6,000 exact identity rows (98.27% violated). The runner/output are not present in the current workspace, so no fresh execution is claimed.

- **Damage to the engine:** H1, H2 and FT distributions can describe incompatible game totals. This corrupts half/full totals, team half projections and cross-market correlations.

- **Permanent fix:** Generate the regulation FT/team score first, then split each team's regulation points into H1 and H2 using the half-specific models as allocation weights while enforcing the per-row identity. Ensure the two-period competition branch does not bypass the same reconciliation invariant used elsewhere. Test every draw, not just sample means.

- **Improvement after the fix:** Every simulated two-period game will satisfy H1+H2=FT exactly for both teams and totals, while half-specific model information still influences the split.

---

Issue 25 :

**[Medium] [INCORRECT FORMULA] Second-half live projection omits its share of the home-court adjustment**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — full-game home-court adjustment around lines 36748–36751; H1 home-court adjustment around lines 37078–37081; `bbComputeSecondHalfProjection` at lines 37630–37753.

- **Why it's an issue:** The full-game projection applies the home-court adjustment with scale 1, and H1 applies it with scale 0.5. The H2 projection helper does not apply the corresponding 0.5 share or an equivalent residual allocation. A home-court effect therefore appears in FT and H1 but is missing from H2.

- **Proof:** Prior audit evidence E026: `run_live_h2_homecourt_allocation_proof.js`. The earlier isolated example used a 2-point home-court setting with Team A home and Team B away: FT A–B shift +2, H1 shift +1, H2 shift 0. The runner/output are not present in the current workspace, so no fresh execution is claimed.

- **Damage to the engine:** H2 projections are biased relative to FT and H1, and the period decomposition can fail to allocate the total home-court effect consistently. This affects H2 totals/team totals and related simulations.

- **Permanent fix:** Apply the remaining H2 home-court allocation at scale 0.5 before injury scaling, or allocate the validated FT home-court effect between H1 and H2 using a single explicit rule. Preserve neutral-site handling and assert that H1+H2 equals FT for each team after all additive adjustments.

- **Improvement after the fix:** The full home-court effect will be distributed coherently across H1 and H2, with neutral fixtures receiving no unintended advantage and FT/half projections remaining reconcilable.

---

Issue 26 :

**[Medium] [INCORRECT FORMULA] Live Q1 team-specific calibration correction is cut in half before simulation and display**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — Q1 Team A/B correction candidate creation at lines 39996–39997; live correction allocation at lines 40049–40056; simulation share adjustment at lines 5011–5023; Q1 team output update at lines 40121–40122; additive correction semantics at lines 55054–55060.

- **Why it's an issue:** The P10 correction applied to a Q1 team projection is an additive points correction (`pick.proj = projection + delta`). The live calculation copies the full Q1 team correction into the selected team's Q1 correction slot, then subtracts the average of Q1 and Q2 corrections from both periods. The downstream simulation computes the Q1 share shift as half the difference between the centered Q1/Q2 correction entries. For a lone Q1 Team A correction `d`, the resulting Q1 Team A projection shift is `d/2`, not `d`.

- **Proof:** The retained E027 evidence-log entry describes execution of `run_live_q1_team_correction_split_proof.js` against the exact production correction block (lines 40049–40056) and downstream share application (lines 5011–5023). Reported result: an isolated +4.0 point Q1 Team A or Team B correction changes the corresponding Q1 team mean by only +2.0 points; a +4.0 point Q1 total correction is correctly distributed as +2.0 per team. The evidence-log entry exists, but the runner and raw output are not present in the current workspace, so this consolidation does not claim a fresh rerun.

- **Damage to the engine:** When a validated Q1 team-specific correction is available, the live Q1 team projection, corresponding edge, pick decision and unified simulation split receive only half of the validated correction. The final probability distribution is therefore calibrated with a smaller shift than the correction ledger supplied.

- **Permanent fix:** Keep the team-specific Q1 correction separate from the total-quarter correction while enforcing the H1 sum constraint. For Team A, build the Q1/Q2 redistribution as `q1TotalDelta / 2 + q1TeamADelta` and its opposite for Q2; for Team B, use `q1TotalDelta / 2 + q1TeamBDelta` and its opposite for Q2. Do not center the team-specific additive delta a second time. Apply the same split to the output projection and simulation share path. Test isolated positive/negative Team A and Team B corrections, total-only corrections, and combined total-plus-team corrections.

- **Improvement after the fix:** The entire validated team-specific correction will reach the corresponding Q1 team projection and simulation distribution, while Q1+Q2 remains unchanged for each team and the separate Q1-total correction remains correctly allocated.

---

Issue 27 :

**[Medium] [CONFIRMED BUG] A complete validated P1 quarter bundle disables all quarter markets when independent H1/H2 projections are unavailable**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbResolveQ1TeamTotalProjection` lines 33271–33315; live quarter model/bundle construction lines 39880–39889; Q1 team market resolution lines 39942–39959; live simulation arguments lines 40071–40076; `bbBuildUnifiedFullMarketSimulation` half availability and Q1 anchors lines 4898–4900 and 4944–4975; quarter-disable gate line 5010; quarter sample generation lines 5077–5108; `bbApplyUnifiedSimulationToPick` missing-distribution gate lines 5235–5242; live application caller lines 40912–40924.

- **Why it's an issue:** The live pipeline can accept a complete P1 quarter bundle that is eligible and reconciles each team's Q1–Q4 projections to its FT projection. `bbResolveQ1TeamTotalProjection` then returns the P1 Q1 team values as available/used, and the live caller passes those values into the simulation. However, when neither a separate H1 nor H2 team projection is available, `hasH1` and `hasH2` are both false (lines 4898–4900), so `h1BaseA` and `h1BaseB` become `NaN` (lines 4946–4947). The Q1 P1 acceptance checks cannot mark the two team projections as used; line 4952 nevertheless records `p1_q1_team_projection_exceeds_simulated_half_mean`, even though no half mean exists to compare against. The complete four-quarter bundle is then tested against unavailable H1/H2 baselines at lines 4969–4973 and fails reconciliation for the same missing-anchor reason. Line 5010 converts that reason into `quarterEnabled = false`. The simulator only creates Q1, Q2, Q3, Q4, highest-quarter, lowest-quarter and Q1 team sample arrays inside the `quarterEnabled` block at lines 5077–5108. The final probability applier sees no distributions and forces all eight affected markets to NO PLAY at lines 5235–5242. This is an avoidable failure: the complete P1 bundle itself contains enough per-team Q1–Q4 values to derive the first-half anchors (`Q1 + Q2`) and second-half anchors (`Q3 + Q4`) while preserving the FT reconciliation. The simulator also has a no-independent-half sampling branch (lines 5091–5108), proving quarter generation is otherwise supported without separately calculated half projections.

- **Proof:** Executed against the exact production functions in `/mnt/data/calc_audit/run_live_p1_q1_missing_half_market_block_proof.js`; raw output: `/mnt/data/calc_audit/live-p1-q1-missing-half-market-block-output.txt`; evidence-log entry E028. The fixture uses a complete P1 bundle marked with the validated chronological walk-forward policy contract, where Team A Q1–Q4 sum to 100, Team B Q1–Q4 sum to 98, and the accepted FT anchors are 100 and 98. `bbResolveQ1TeamTotalProjection` accepts Team A Q1=24 and Team B Q1=23 as P1-sourced. With no independent H1/H2 projections, the production simulator returns `quarterMarketsEnabled=false`, the erroneous `p1_q1_team_projection_exceeds_simulated_half_mean` reason, and zero samples for all eight markets. The production pick applier then converts all eight to NO PLAY with null probabilities. Controls: (1) the same no-half simulation without the P1 bundle produces 6,000 samples for each of the eight quarter markets; (2) the same complete P1 bundle with H1 projections supplied produces 6,000 samples for each market and uses both P1 Q1 team projections. The runner directly executes the extracted production resolver, simulation builder and probability applier; regulation/OT and model-parameter services are isolated with deterministic stubs. This is not a full browser/UI execution.

- **Damage to the engine:** A valid and fully reconciled period-native P1 bundle can make every quarter market unavailable solely because independent H1/H2 projections were not produced. That blocks Q1–Q4 totals, highest/lowest quarter and Q1 team totals even though the engine's non-P1 quarter branch can simulate the same fixture. It can create an apparent data-availability regression precisely when stronger quarter-specific projection data is available.

- **Permanent fix:** Separate “Q1 projection exceeds an available H1 anchor” from “no independent half anchor exists”; do not assign the former reason when `h1BaseA/B` are non-finite. When a complete, validated P1 bundle is present and independent H1/H2 projections are absent, derive per-team half anchors from the P1 rows (`H1_A = Q1_A + Q2_A`, `H2_A = Q3_A + Q4_A`, and likewise for Team B). Feed those anchors and the P1 per-team quarter shares into the no-independent-half simulation branch so each simulated team's regulation score is allocated across quarters while conserving its FT score and respecting the P1 quarter proportions. Keep the existing independent-half reconciliation check when H1/H2 projections are available. If the P1 bundle is incomplete or fails its actual validation/reconciliation policy, retain the fail-closed behavior. Add regression tests for (a) valid P1 bundle/no H1 or H2, (b) valid P1 bundle/H1 only, (c) valid P1 bundle/H2 only, (d) valid P1 bundle/both halves, (e) invalid/missing P1 bundle, and verify all eight arrays have the expected sample count and per-row quarter sums reconcile to each simulated team regulation total.

- **Improvement after the fix:** Quarter markets will remain available when a complete, validated P1 bundle can supply the missing half anchors, without bypassing validation or weakening fail-closed checks. Each simulation row will preserve quarter-to-half and quarter-to-FT score identities, and a usable P1 projection bundle will no longer disable all quarter probabilities.

---

Issue 28 :

**[Medium] [DATA INTEGRITY RISK] Schedule-strength weighting applies opponent rows to score series without event-level alignment**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbScheduleStrengthGameWeights` at lines 18132–18160, especially its row-count-only check at lines 18128–18142; `bbP3RowsForSeries` at lines 24989–25006; `bbP3LegacyEqualWeightAverage` at lines 25210–25216; `getDateAwareOrFallbackAverage` at lines 25273–25278; manual FT selector `getOverallSeries` at lines 34245–34263; manual H1 selector `getManualSeries_RAW` at lines 35808–35818; live FT mean callers at lines 36696–36725 and live H1 mean callers at lines 37007–37019. The schedule-strength tunable is shipped with `value: 0` and can be enabled up to 0.5 at lines 12660–12677.

- **Why it's an issue:** When fetched history is not authoritative, the live selectors can return user-entered score arrays without event IDs. However, `bbP3LegacyEqualWeightAverage` still calls `bbScheduleStrengthGameWeights` for scored observations (line 25215). The weighting helper takes `root[side].overall.overallGameRows5` and accepts it whenever its length matches the score array (lines 18128–18131); it does not verify that the manual values correspond, in the same order, to those rows' event IDs/opponents. It then uses each row's opponent win percentage to weight the score at the same array index (lines 18137–18150). The same misalignment also affects fetched H1 history: `bbP3RowsForSeries` selects `h1GameRows5` for H1 when valid direct rows exist (lines 24992–24999), but the schedule-weight helper still reads the separate FT `overallGameRows5` list (line 18130). If the five H1 rows and five FT rows cover different events, FT opponents are applied positionally to unrelated H1 scores. The defect is reachable in FT and H1 scored means. This finding is conditional: the shipped schedule-strength weight is zero, but the live path changes when a learned/configured positive weight is active. It is distinct from Issue 11: Issue 11 concerns timestamp validity of standings; this issue concerns whether the score and opponent metadata belong to the same event at all.

- **Proof:** Executed the exact production manual selectors and averaging helpers in `/mnt/data/calc_audit/run_live_schedule_strength_manual_alignment_proof.js`; raw output `/mnt/data/calc_audit/live-schedule-strength-manual-alignment-output.txt`; evidence-log entry E033. With manual scores `[110,90,80,70,60]`, no event IDs, and schedule-strength weight 0.5, changing only the unrelated five opponent rows changed the production weighted mean from 85.2941 to 79.4118 (difference −5.8824). The same occurred through the H1 manual selector/mean path. With the shipped default weight 0, both row orders returned 82. A second executed test of the production fetched-H1 selector and live mean path is recorded in E034: runner `/mnt/data/calc_audit/run_live_schedule_strength_h1_fetched_alignment_proof.js`; raw output `/mnt/data/calc_audit/live-schedule-strength-h1-fetched-alignment-output.txt`. H1 score rows were for events E2–E6, while FT opponent rows were E1–E5. Reordering only the unrelated FT opponent rows changed the H1 scored mean from 82.0833 to 77.9167 (difference −4.1667). With schedule-strength weight zero, both orderings returned 80. These are controlled function-level production tests, not full browser runs and not proof that the user's current tunable is enabled. At the default 50:50 scored/allowed blend, a 5.8824-point change to only the manual scored mean would move that team's pre-injury baseline by 2.9412 points if the allowed input remains unchanged; a 4.1667-point change to a fetched H1 scored mean would move its 50:50 baseline by 2.0833 points. These are hand-computed effects from the 50:50 blend.

- **Damage to the engine:** When schedule-strength weighting is enabled, a manual recent-form series or fetched H1 period series can be shifted using opponent standings from rows that have not been proven to represent those same games. Reordering or replacing unrelated rows can change FT/H1 projection inputs despite identical selected scores. This can alter team projections, combined totals, market edges and downstream simulation distributions.

- **Permanent fix:** Apply schedule-strength weights only when every selected score carries an explicit event key and the opponent metadata is obtained from that exact selected event row. For FT, match against the selected `overallGameRows5` events; for H1, use the corresponding selected `h1GameRows5` rows rather than the separate FT list. For manual history without event identity, use neutral unit weights and record `SCHEDULE_STRENGTH_SKIPPED_UNALIGNED_HISTORY`. Add regression tests for manual scores paired with unrelated/reversed same-length rows, H1 histories whose event IDs differ from FT history, exactly aligned FT/H1 rows, unequal row lengths, and schedule-strength weight zero. Assert projections remain invariant to unrelated row changes while aligned fetched rows retain intended schedule weighting.

- **Improvement after the fix:** Manual, mixed, and H1 recent-form projections will no longer inherit schedule strength from unrelated fetched games. Schedule adjustments will only apply where the per-game event/opponent relationship is proven; all other paths remain equal-weight and deterministic.

---

Issue 29 :

**[Medium] [SILENT FAILURE] A market-integrity gate exception leaves the pick actionable and lockable**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `applyBBMarketGate` lines 24571–24755, specifically the exception handler at lines 24739–24751; live caller at lines 40949–40952; `validateFinalPredictionIntegrity` at lines 40993–41056; `selectLock` at lines 34473–34508, especially its candidate filter at lines 34476–34480.

- **Why it's an issue:** If any dependency inside the per-pick market-integrity evaluation throws after the gate starts, the catch block records `marketIntegrity.status = "UNVERIFIED"` and a `GATE_ERROR` diagnostic, but does not force the pick to NO PLAY, clear its probability, or set `lockRestricted`. The live pipeline then runs final validation, price regrading, confidence gating and lock selection. `validateFinalPredictionIntegrity` checks finite projection/edge/probability and model provenance, but does not reject `marketIntegrity.status === "UNVERIFIED"`. `selectLock` checks pick text, edge, line, probability and `lockRestricted`, but also does not inspect market-integrity status. The unverified pick can therefore remain displayed as a play and be selected as the lock.

- **Proof:** Executed the exact production `applyBBMarketGate` and `selectLock` functions using `/mnt/data/calc_audit/run_live_market_gate_dependency_exception_proof.js`; raw output: `/mnt/data/calc_audit/live-market-gate-dependency-exception-output.txt`; evidence-log entry E035. The harness injected an exception from the `bbRecentFormEvidence` dependency after the gate had started, then passed the resulting pick to the exact production `selectLock`. Result: `pick="OVER"`, `marketIntegrity.status="UNVERIFIED"`, `GATE_ERROR` recorded, original `winProbability=0.64` retained, `lockRestricted=false`, `selectLock` returned index 0, and `isLock=true`. This is an intentional dependency-failure injection to exercise the explicit production catch branch; it is not evidence that this exception has occurred in the user's actual browser session. Source tracing confirms the live caller at line 40949 and the downstream validation/lock behavior cited above.

- **Damage to the engine:** A calculation or data failure inside a mandatory market-integrity check can silently degrade into an apparently normal actionable pick. The diagnostic says the gate is unverified, but the final picker and lock selector do not honor that state. This defeats the purpose of recording an unverified integrity result and can elevate a pick whose trap/integrity checks did not complete.

- **Permanent fix:** Make the `applyBBMarketGate` catch fail closed for that pick: preserve `blockedPick`, call `forcePickNoPlayWithNote` with a reason that the market-integrity check failed, set `marketIntegrity.status="BLOCK"` (or retain `UNVERIFIED` with an explicit mandatory block flag), set `lockRestricted=true`, clear final eligibility/EV fields and confidence, and prevent downstream regrading from restoring eligibility. Add a central final invariant before `selectLock` that rejects every actionable pick whose mandatory market-integrity status is `UNVERIFIED` or `BLOCK`.

- **Improvement after the fix:** If volatility/trap/recent-form/H2H integrity evaluation fails at runtime, the affected market will become an explicit NO PLAY and cannot be selected as the game lock. The engine will no longer represent an incomplete check as a cleared, bettable prediction.

---

Issue 30 :

**[Medium] [DATA INTEGRITY RISK] Automatic-pause live gate reuses stale scope results after in-place settlements**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — Edge Lab `ledgerRows` at lines 53262–53280; `computeScopes` at lines 53335–53354; scope-cache signature and freshness check in `scopes` at lines 53356–53365; live `pauseFor` and `applyGate` at lines 53367–53389; live auto-pause caller at line 41105. Settlement mutates existing market rows at lines 48682–48695, then calls `bbALInvalidateCaches(true)` and saves the same batches at lines 48703–48704. The BBAL invalidator at lines 47345–47354 does not invalidate the separate Edge Lab `scopeCache`. The asynchronous refresher is invoked only through `scopes` when the cache no longer qualifies for the 90-second fast-return branch (lines 53360–53363; refresher wiring at lines 53773–53777).

- **Why it's an issue:** `scopes` builds its cache signature from `state.batches.length` only. The live settlement routine does not append a new batch; it mutates the existing batch's market rows by adding `actualValue`, `settledAt` and `result`. A settlement can therefore materially change the rows consumed by `ledgerRows` while leaving the cache signature unchanged. For up to 90 seconds, `scopes(false)` returns the old map without checking those changed market results or starting the async refresher. `applyGate` then treats a previously active market as unpaused and leaves a live pick actionable even though the newly settled evidence now meets the automatic-pause trigger. Once the TTL expires, the code starts an asynchronous refresh but still returns the stale map for that current call, so the first live gate invocation after expiry can also see stale status.

- **Proof:** Executed exact production `ledgerRows`, `computeScopes`, `scopes`, `pauseFor` and `applyGate` functions using `/mnt/data/calc_audit/run_live_autopause_cache_staleness_proof.js`; raw output `/mnt/data/calc_audit/live-autopause-cache-staleness-output.txt`; evidence-log entry E036. The test created 20 pregame-verified batches with unsettled FT rows and cached the resulting empty/ACTIVE scope map. It then simulated the exact settlement mutation pattern by filling `actualValue`, `settledAt` and `result="LOSS"` on those same market rows without changing `batches.length` (20 before and after). A fresh production `computeScopes(ledgerRows(state))` classified `lm|nba|ft` as `PAUSED` at 0 wins from 20 decisive results, below the configured 53% break-even reference. The actual cached `applyGate` returned `false`, made zero async-refresh calls, and left the pick as `OVER`. After supplying the freshly computed scope map, the same production `applyGate` blocked the pick and changed it to `NO PLAY`. This is a controlled function-level reproduction of the cache/settlement interaction, not a claim that a particular user session currently has a paused scope.

- **Damage to the engine:** A market or league scope that has just crossed the automatic-pause threshold can continue producing actionable picks until the cache is refreshed. The exact duration depends on when the settlement arrives relative to the cache timestamp, and the first call after the TTL can still use the stale result while an asynchronous refresh runs. This defeats the automatic-pause gate for affected runs and can also delay reopening after recovery.

- **Permanent fix:** Make the scope-cache signature depend on the actual settled ledger state, not only the number of batches. Include a stable fingerprint of each eligible batch/event and its market key, decision/gate class, side, result, `settledAt`, odds and relevant scope fields. On any signature change caused by settlement, synchronously recompute the scope map before the live gate evaluates the pick, or explicitly mark the scope state `REFRESH_PENDING` and prevent an affected pick from being treated as unpaused until the refreshed result is available. Also expose an Edge Lab cache invalidation method and call it from `bbALSettleFromCompetition` after rows are mutated; do not have `scopes` return an old map as a valid current result after detecting changed settlement data.

- **Improvement after the fix:** Newly settled outcomes will affect automatic-pause eligibility on the next live run, even when they update rows inside an existing tracker batch. Previously paused scopes will not keep passing picks on a stale cache, and recovered scopes will reopen from current rather than outdated results.

---

Issue 31 :

**[Medium] [DATA INTEGRITY RISK] H1 empirical volatility calibration pools separate competitions/seasons and can create false FT–H1 event pairs**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** Prior evidence is in `Yes 2.txt` — `getEmpiricalH1VolatilityScale` at lines 37233–37304; current-source confirmation is in the newly uploaded `Yes 2.txt` — `getEmpiricalH1VolatilityScale` at lines 37253–37324. In the current file, the league-only settled-pick filter is at 37271–37276; event grouping by `String(pick.eventId)` is at 37277–37292; FT/H1 pair construction is at 37295–37299; the league-only cache key and scope-incomplete pick signature are at 37261–37270. Downstream consumers include `getMarketVolLimit` at lines 37325 onward and live `compute1HProjection` calls at lines 37006 and 37118; H1 volatility also affects H2H blend weighting in the H1 projection path.

- **Why it's an issue:** The estimator filters settled tracker rows only by normalized league. It does not filter the rows by the target fixture's competition ID or season ID. More specifically, it groups FT and H1 residuals solely by `eventId`, then treats an FT row and H1 row with the same event ID as observations from the same game. If a provider or imported tracker data reuses an event ID in different competitions or seasons under the same normalized league key, the function can construct a false pair from two unrelated games. Its cache signature also omits competition and season, so a scope change may not invalidate the cached value. The resulting empirical H1 volatility scale changes the H1 volatility limit and downstream H1 volatility/H2H weighting even though the target competition/season has no such paired evidence. This strengthens the original Issue 31 scope-pooling defect with a more specific false-pairing mechanism.

- **Proof:** **Executed.** Existing E037 executed the production estimator and downstream H1 H2H weight path: mixing settled rows from a second NCAA competition or season changed the empirical scale from 0.603553 to 0.762764, H1 limit from 6.035534 to 7.627644, and H1 H2H blend weight from 0.256389 to 0.290357 under controlled inputs. New E075 extracted and executed the current `Yes 2.txt` production `getEmpiricalH1VolatilityScale` function. In the collision case, four synthetic settled picks from two distinct scopes (`ncaa-d1/2026` for FT and `ncaa-d2/2025` for H1) reused two event IDs across scopes; the estimator returned `0.824642528351407` instead of the documented prior `0.7071067811865476`. In the control, changing only the H1 event IDs so they no longer collided made the estimator return the documented prior exactly. Exact-scope grouping produces zero valid FT/H1 pairs in both cases. Runner: `calc_audit/run_e075_h1_volatility_cross_comp_pairing.js`; raw output: `calc_audit/E075-output.json`; evidence summary: `calc_audit/E075-evidence-summary.md`. E075 uses synthetic, schema-valid rows to prove the code behavior if IDs collide; it does not establish the frequency of such collisions in live tracker data.

- **Damage to the engine:** An unrelated competition or season can alter the H1 volatility scale for a target fixture. Event-ID reuse can also create an artificial FT/H1 residual relationship where no same-game pair exists. This can distort volatility normalization, the H1 H2H volatility-risk penalty, H1 blending weights and downstream H1 team projections. Because the cache omits scope identifiers, the contamination can also persist across scope changes until another cache-signature component changes.

- **Permanent fix:** Pass the target fixture's exact `competitionId` and `seasonId` from `_ctxRoot.fixtureMeta` through `compute1HProjection` into `getMarketVolLimit` and `getEmpiricalH1VolatilityScale`. Filter settled residual rows by normalized league, exact competition ID and exact season ID. Build the pair key from a composite canonical identity containing competition, season and event ID; never pair solely on a provider-local event ID. Key the cache by that same scope and include competition/season in every relevant pick-signature token. If exact-scope identity is unavailable or the minimum exact-scope paired sample is not met, retain the documented prior. Regression-test same IDs across different competitions/seasons, distinct IDs in exact scope, cache invalidation after scope changes, and downstream H1 limit/H2H-weight invariance when unrelated rows are added.

- **Improvement after the fix:** H1 volatility calibration will use only valid FT/H1 pairs from the target competition and season. Reused event IDs, unrelated competitions and historical seasons will no longer create artificial residual pairs or change the target fixture's volatility limit and H2H projection weight.

---

Issue 32 :

**[Medium] [DATA INTEGRITY RISK] H2 and Q1 team-total picks skip adverse first-seen line-movement checks**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `getLineMoveAgainstSide` at lines 34408–34435, especially the `totalMarket` allow-list at lines 34426–34430; `rememberMarketLine` at lines 34378–34406; live first-seen line storage at lines 39720–39727; `applyBBMarketGate` T7 call and two-warning decision at lines 24701–24703 and 24718–24735.

- **Why it's an issue:** The live run explicitly stores first-seen lines for `h2`, `q1_team_a` and `q1_team_b` in `_lineMap` (lines 39720–39727). The market-integrity gate then calls `getLineMoveAgainstSide` for each directional total pick (lines 24701–24703). But the helper's `totalMarket` allow-list (lines 34426–34430) omits `h2` and both Q1 team-total keys. Those supported markets therefore return `available:false` even when a valid first-seen line exists and the side convention is the same simple OVER/UNDER total convention as the other included markets. The missing T7 warning can change the gate outcome because `applyBBMarketGate` blocks at two warnings (line 24718).

- **Proof:** Executed exact production `rememberMarketLine`, `getLineMoveAgainstSide` and `applyBBMarketGate` using `/mnt/data/calc_audit/run_live_h2_q1team_line_movement_gate_proof.js`; raw output `/mnt/data/calc_audit/live-h2-q1team-line-movement-gate-output.txt`; evidence-log entry E038. With the same +1 point adverse move for an OVER pick and one independent T2 warning, FT generated T2+T7 and was converted to `NO PLAY` with `lockRestricted=true`. H2, Q1 Team A and Q1 Team B had their first-seen lines stored, but their line-move result was `available:false`; they generated only T2, remained `WARNING`, retained the OVER pick and were not lock-restricted. The test used a controlled sample to isolate the gate interaction; it is not evidence that a user's current fixture contains such a line move.

- **Damage to the engine:** H2 and Q1 team-total picks can avoid an adverse-line warning that is available to FT/H1/other total markets. When another independent warning is present, the omitted T7 signal can leave the market at `WARNING` instead of `BLOCK`, allowing an actionable pick and potential lock to survive a condition that blocks equivalent total markets.

- **Permanent fix:** Replace the handwritten `totalMarket` allow-list with a shared market-family classifier used by line extraction, first-seen storage, integrity checks and settlement. At minimum, include `h2`, `q1_team_a` and `q1_team_b` as OVER/UNDER totals. Add regression cases for both OVER and UNDER: adverse moves must create T7, favorable moves must not, and a second warning must trigger the same block behavior across all eligible total markets.

- **Improvement after the fix:** Every market for which the engine records a first-seen total line will receive consistent directional line-movement integrity checks. H2 and Q1 team-total picks will no longer bypass a warning that can materially change the final gate decision.

---

Issue 33 :

**[Medium] [DATA INTEGRITY RISK] Historical replay accepts future-validated data and model policies across advanced-stat history and P2 projection**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbPaceAuditValidateConsistencyPolicy` (22854–22894; current-clock checks 22872–22886); `bbPaceAuditAcceptStoredPolicy` (22916–22928); live advanced-history consumer `getPeriodAdvancedSeries` (33089–33214; it applies the stored policy at 33173–33178 after filtering event dates by the fixture cutoff); `bbPaceAuditValidateContextAdjustmentPolicy` (33216–33240; current-clock checks 33225–33232); `bbPaceAuditValidatePeriodReconciliationPolicy` (33316–33333; current-clock checks 33324–33329); `bbPaceAuditResolveCompetitionEfficiencyBaseline` (33421–33467; current-clock checks 33452–33456); and consumers `bbPaceAuditBuildQuarterProjectionBundle` (33392–33413) and `bbComputePaceAdjustedMatchupProjection` (33513–33515, 33592–33597, 33600–33624). The replay cutoff is available through `resolvePredictionAsOf` / `bbResolvePredictionCutoffMs` (35518–35533, 35571–35599), but is not passed into these policy validators.

- **Why it's an issue:** The stored possession-consistency validator and the three P2/quarter policy validators compare policy dates with `Date.now()`, not with the replay fixture's prediction-as-of timestamp. In `getPeriodAdvancedSeries`, historical event rows are correctly filtered to dates before the fixture cutoff, but their stored consistency policies are revalidated without that cutoff. A policy validated after the prediction can therefore make old advanced-stat observations eligible. Separately, the contextual pace policy can add rest/schedule possessions that were not validated at the replay time; the competition efficiency baseline can be accepted and used to normalize matchup ORtg/DRtg; and the period-reconciliation policy can set the acceptance tolerance for a quarter bundle despite being validated later. These are the same missing-as-of contract across one advanced-stat policy boundary, not four unrelated defects.

- **Proof:** Executed exact production functions with synthetic, schema-valid policy metadata. The historical-series runner is `/mnt/data/calc_audit/run_live_advanced_history_policy_asof_leak_proof.js`; raw output `/mnt/data/calc_audit/live-advanced-history-policy-asof-output.txt`. The combined P2-policy runner is `/mnt/data/calc_audit/run_live_advanced_p2_asof_full_chain_proof.js`; raw output `/mnt/data/calc_audit/live-advanced-p2-asof-full-chain-output.txt`. Both are recorded under evidence-log entry E040. In the first test, the fixture cutoff was `2026-10-01T12:00:00Z`, five eligible event rows were dated before it, and every row carried a structurally valid competition-season consistency policy with `validatedAt=2026-11-01T00:00:00Z`. Exact `getPeriodAdvancedSeries` accepted all five rows and returned them as eligible history even though the policy was validated after the replay cutoff. In the second test, contextual, competition-efficiency and period-reconciliation policies all had the same post-cutoff validation date and were all accepted. The contextual policy contributed +1.0 possession. The exact P2 projection consumed the future-validated competition baseline: with that policy alone, Team A's matchup ORtg/projection changed from 110/110 to 115/115 (+5 points at 100 possessions). With both the future baseline and contextual pace policy, projected Team A points became 116.15. The period validator accepted the post-cutoff policy with a 1-point tolerance. The P2 harness stubbed only the competition-identity resolver and diagnostic-only multi-horizon summarizer; the validators, advanced-history selector and P2 projection arithmetic were extracted production functions. These tests do not claim that the user's current registry contains these exact timestamps.

- **Damage to the engine:** Historical advanced-stat samples can be admitted using policy knowledge that did not exist at prediction time. P2 and quarter projections can also receive future-validated possession adjustments, competition efficiency means and reconciliation tolerances. This introduces look-ahead bias into historical replay and can overstate the chronological performance of the calculation engine.

- **Permanent fix:** Resolve one authoritative prediction-as-of timestamp for each fixture and pass it into `bbPaceAuditAcceptStoredPolicy` / `bbPaceAuditValidateConsistencyPolicy`, `bbPaceAuditValidateContextAdjustmentPolicy`, `bbPaceAuditResolveCompetitionEfficiencyBaseline` and `bbPaceAuditValidatePeriodReconciliationPolicy`. Require `validatedAt <= predictionAsOf < expiresAt`, and include the cutoff in any policy cache key. In live mode use the same immutable prediction-time snapshot across all these consumers. In replay mode, if the cutoff is unavailable, reject externally validated policies rather than substituting `Date.now()`; use the clearly labelled structural fallback only where the existing contract permits it.

- **Improvement after the fix:** Historical advanced-stat rows, contextual possessions, competition efficiency baselines and quarter-reconciliation decisions will all be based only on policies available at the original prediction time. Replay results become chronologically reproducible instead of benefiting from later validation work.

---

Issue 34 :

**[High] [DATA INTEGRITY RISK] Final H1, H1 team-total, Q1 team-total and H2 settlement accept period scores that contradict the final scoreboard**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbSettleScoresFromCompetition` (30641–30695), H1 extraction (30664–30683) and H2 extraction (30684–30693); `bbSettleGate` (30717–30749), H2 finite-value gate (30740), H1/H1-team plausibility and final-score checks (30741–30745), and Q1 team-total key handling (30720, 30731–30732, 30747); `_settleTrackedPickFromCompetitionCore` H1 actual-score grading (31023–31025), H2 actual-score grading (31026–31038), and Q1 Team A/B extraction (31085–31091). The comparison path `bbQxQuartersFromCompetition` / `bbQxQuartersFromLinescores` (5329–5361) rejects the same internally inconsistent four-period score record.

- **Why it's an issue:** The final H1 gate checks that the calculated H1 values are plausible and do not exceed the official FT score, but it does not reconcile the complete period score record to the official final. The same H1 branch is used for `h1`, `h1_team_a` and `h1_team_b`, so all three can be settled from the unchecked H1 period values. The H2 gate checks only that `sc.h2H` and `sc.h2A` are finite. Neither path verifies that all supplied regulation period scores reconcile to the official final score, nor that any additional overtime rows explain a final-score difference. The settlement core then grades H1 from Q1+Q2 and H2 from Q3+Q4 (four-period competitions), or from period one / period two (two-period competitions), even when the full period record contradicts the event's final scoreboard. The Q1 Team A/B grading branches read only period one, and those keys do not enter the full-quarter reconciliation branch (`bbQxIsKey` recognizes Q1–Q4 totals/extrema but not `q1_team_a`/`q1_team_b`). The quarter-score path rejects the same four-period record, so settlement eligibility is inconsistent across period markets.

- **Proof:** Two executed production-function tests establish the shared gap. **E041**: `/mnt/data/calc_audit/run_e041_h2_settlement_reconciliation.js`; raw output `/mnt/data/calc_audit/E041-output.json`. It reproduced the H2 gate accepting contradictory final score and line-score records in both two-period and four-period controlled fixtures, while the quarter reconciliation rejected the four-period record. **E049**: `/mnt/data/calc_audit/run_e049_settlement_reconciliation_matrix.js`; raw output `/mnt/data/calc_audit/E049-output.json`; evidence summary `/mnt/data/calc_audit/E049-evidence-summary.md`. **E052**: `/mnt/data/calc_audit/run_e052_q1_team_settlement_reconciliation.js`; raw output `/mnt/data/calc_audit/E052-output.json`; evidence summary `/mnt/data/calc_audit/E052-evidence-summary.md`. The four-period controlled fixture had an official final of 110–90, but regulation period scores summed to 100–80 and contained no overtime row. The exact production gate passed H1 total (`OVER 70`, actual 80), H1 Team A (`OVER 35`, actual 40), H1 Team B (`OVER 35`, actual 40), and H2 (`OVER 85`, actual 100); each was graded `win`. The same fixture was rejected by the Q1 quarter-total gate / full-quarter reconciliation path. **E052** extended the same test fixture to Q1 Team A and Q1 Team B: both final team-total gates passed and both were graded `win` from Q1 line scores even though complete period sums contradicted the official final; the Q1 quarter-total market was blocked. The extracted production score parser, gate and grading functions were executed in isolated Node harnesses with controlled stubs for competition format, eligibility, final status and diagnostics. No provider transport or full-browser integration run is claimed.

- **Damage to the engine:** Final H1 total, H1 Team A, H1 Team B, Q1 Team A, Q1 Team B and H2 picks can be marked win/loss using period scores that conflict with the same event's official final scoreboard. This can corrupt settled tracker results, market-performance statistics, empirical volatility/calibration inputs and downstream learning based on those outcomes.

- **Permanent fix:** Add one shared final-period reconciliation validator before final settlement of H1, H1 team totals, Q1 team totals and H2. Require equal home/away line-score lengths and non-negative safe-integer values for every supplied period. For a no-overtime final, require all regulation period scores to sum exactly to the official final for each side. When overtime rows are present, require the regulation score to be tied and all additional period scores to reconcile exactly to the official final. Apply the check to both two-period and four-period competitions. Keep legitimate non-final H1 partial settlement on its existing period-completion path, but do not use that exception for final settlement. If the feed omits required periods or cannot establish the regulation/overtime split, leave the final market pending rather than grading it.

- **Improvement after the fix:** H1 totals, H1 team totals, Q1 team totals and H2 will be settled only from period data that reconciles to the official final and overtime structure. Contradictory or incomplete final score feeds will remain pending instead of contaminating tracker and calibration records.

---

Issue 35 :

**[Medium] [DATA INTEGRITY RISK] H2 projection history accepts mixed-competition rows when the fixture tournament identifier is unavailable**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `getFixtureTournamentId` (10937–10943); `reprocessBothTeamsFromEvents` (11294–11312); `ssBuildTeamHistory` (10729–10730, 10777–10778, 10796–10797, 10808–10820); `updateTeamUIFromStats` (11218–11234); `bbRecentSecondHalfSeries` (37591–37600); `bbPrefillSecondHalfInputs` (37602–37621); `bbQxFillQuarterInputs` caller (47220–47240, especially 47238); H2 manual-sample acceptance and conversion in `bbComputeSecondHalfProjection` (37637–37640 and 37683–37685); live H2 projection caller (39841–39850).

- **Why it's an issue:** `getFixtureTournamentId` returns `null` when the Sofa tournament ID input and `window.__fixtureTournamentId` are absent (10937–10943); it does not resolve the identifier from the current fixture metadata. `reprocessBothTeamsFromEvents` passes that possibly-null value into `ssProcessTeamEvents` (11298–11312). Inside `ssBuildTeamHistory`, competition filtering is conditional: a row is rejected for not matching the fixture tournament only when `fixtureTid` is truthy (10777–10778). When it is null, completed team games from multiple competitions can enter the same `games` array and the five-row `overallGameRows5` history.

   `updateTeamUIFromStats` detects multiple competition IDs and marks `teamCompetitionId` null / `p3HistoryIdentityStatus` as `AMBIGUOUS_COMPETITION` (11224–11231), but it still stores those mixed rows as `overall.overallGameRows5` (11211–11217, 11233–11234). The H2 row selector `bbRecentSecondHalfSeries` reads that array and filters for verified regulation scores, integer H2 values and cutoff time, but does not filter rows to the fixture's competition or reject an ambiguous `teamCompetitionId` (37591–37600). The automatic H2 prefill similarly selects rows from `overallGameRows5` using only `regulationScoreVerified` and integer H2 scored/allowed values (37607–37621). It does not check `fixtureMeta.competitionId`, `teamCompetitionId`, season, or competition identity.

   The prefill result can report five samples and `ok:true` even though some of the five events belong to another competition. The live H2 projection accepts five scored and five allowed manual entries by length alone (37637–37640), converts them to model rows (37683–37685), and the live orchestration calls the H2 projection (39841–39850). Thus, the ambiguous multi-competition state is identified by one part of the engine but is not enforced by the H2 data path.

- **Proof:** Executed the exact production functions `getFixtureTournamentId`, `ssBuildTeamHistory`, `bbRecentSecondHalfSeries`, and `bbPrefillSecondHalfInputs` using `/mnt/data/calc_audit/run_e046_h2_competition_scope_proof.js`; raw output `/mnt/data/calc_audit/E046-output.json`; evidence summary `/mnt/data/calc_audit/E046-evidence-summary.md`. Deterministic stubs were used only for event normalization, competition metadata extraction, period/score extraction, DOM fields and model-history persistence; no external provider request or full browser run is claimed. The controlled five-event fixture contained three target-competition rows and two rows from a different competition, with `fixtureMeta.competitionId='comp-target'` but no Sofa tournament identifier. `getFixtureTournamentId()` returned `null`; `ssBuildTeamHistory` retained all five rows; `bbRecentSecondHalfSeries` returned all five, including both foreign rows; and `bbPrefillSecondHalfInputs` returned `{ok:true,sampleA:5,sampleB:5}` and populated `a2HScored` with `[52,53,51,68,67]`. The source's multi-competition state was separately confirmed by its identity logic: more than one competition ID results in `teamCompetitionId=null` and `p3HistoryIdentityStatus='AMBIGUOUS_COMPETITION'`, without clearing or blocking the H2 rows. Control: supplying `fixtureTournamentId='comp-target'` to the same exact history builder retained only three target rows; prefill then returned `ok:false` with three samples. This is a controlled function-level reproduction of the reachable missing-identifier branch, not proof that every live fixture experiences mixed-competition history.

- **Damage to the engine:** H2 scored and allowed averages can blend domestic-league, cup, playoff or other competition results into the selected fixture's second-half projection. The sample can still appear to satisfy the full five-game requirement. If competition scoring environments or period rules differ, the resulting H2 team projections, combined H2 total, H2 edge and simulated probability can be shifted by games that do not belong to the target competition. The ambiguity flag does not currently prevent this H2 path from using the rows.

- **Permanent fix:** Build the H2 history from a competition-scoped canonical row selector. Resolve the target competition ID from the active fixture and provider mapping; require every selected row to match the exact target competition and season as well as the selected team ID, completed status, unique event ID, regulation verification and prediction cutoff. Apply the same validation to both `bbRecentSecondHalfSeries` and the automatic prefill. If the target competition cannot be identified, or the team history is marked `AMBIGUOUS_COMPETITION`, leave the H2 arrays unavailable and prevent five-game manual validity from being inferred from the mixed rows. Add tests for missing tournament ID with mixed cups/leagues, exact competition match, same competition across multiple seasons, duplicate event IDs, and fewer than five exact-scope games.

- **Improvement after the fix:** H2 projections will use five verified games from the fixture's own competition and season. Ambiguous or mixed-competition histories will fail closed instead of being silently promoted into valid H2 samples.

---

Issue 36 :

**[Medium] [SILENT FAILURE] Persisted H2 history rows cannot be consumed by the NCAA H2 fallback selector**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbH2PersistModelHistory` (37510–37527, especially persisted row construction at 37514–37521); `bbNCAASecondHalfSeriesForSide` fallback selection and required-field validation (37558–37588, especially 37564–37581); `bbPrefillSecondHalfInputs` persistence caller (37602–37621, especially 37617); `bbComputeSecondHalfProjection` fallback invocation and failure path (37644–37657); H2 projection persistence caller (37667–37671).

- **Why it's an issue:** `bbH2PersistModelHistory` writes `h2RecentGameRows5` with only `eventId`, `timeMs`, `isHome`, `scored`, `allowed`, `modelScored`, `modelAllowed` and `opponentAdjusted` (37515–37521). However, `bbNCAASecondHalfSeriesForSide` explicitly falls back to `h2RecentGameRows5` when `h2GameRows5` and `h2GameRows` are missing (37564–37565), then rejects rows unless `row.teamId` matches the side's team ID and either `regulationScoreVerified` or `periodsVerified` is true (37569–37570). If those fields were present, it still requires `h2`/`oh2` values or the alternative H1-plus-FT fields to establish H2 score integrity (37577–37583), and it filters by competition ID when the side has one (37571). The persistence helper does not write any of those required identity/verification/period fields; it also omits `competitionId`, `provider`, `h1`, `oh1`, `regulationScore` and `opponentRegulationScore`. Thus, the fallback selector's persisted-history branch cannot accept rows written by the production persistence helper.

   The live H2 calculation calls this helper when the provider team IDs cannot be resolved (37644–37657). If the raw H2 game-row arrays are absent but the persisted `h2RecentGameRows5` array remains available, the intended fallback returns zero rows and the H2 calculation exits with `team_ids_unresolved`, even when five H2 observations were previously persisted. There is a second source-selection failure in the same fallback: line 37564 chooses `h2GameRows5` whenever it is an array, without checking whether it contains any rows. An empty `h2GameRows5: []` therefore masks a populated `h2GameRows` array and also prevents the selector from reaching `h2RecentGameRows5`. This has been independently reproduced with five valid rows; the exact selector returned zero with the empty preferred array present and all five when that empty array was removed. This finding concerns the H2 cache/fallback schema and source-selection boundary, not the calculation's Last-5 averaging rule.

- **Proof:** Executed the exact production `bbH2ModelRows`, `bbH2ProjectionValues`, `bbH2RawValues`, `bbH2PersistModelHistory` and `bbNCAASecondHalfSeriesForSide` functions using `/mnt/data/calc_audit/run_e047_h2_persisted_fallback_schema_proof.js`; raw output `/mnt/data/calc_audit/E047-output.json`; evidence summary `/mnt/data/calc_audit/E047-evidence-summary.md`. Five valid source observations were passed through the exact persistence helper. It persisted five rows, but the exact fallback selector returned zero. The persisted row keys were `eventId`, `timeMs`, `isHome`, `scored`, `allowed`, `modelScored`, `modelAllowed` and `opponentAdjusted`; missing selector-required fields included `teamId`, `competitionId`, `regulationScoreVerified`/`periodsVerified`, `h2`/`oh2`, `h1`/`oh1`, and regulation/opponent regulation scores. A control that added the required identity, competition and period-reconciliation fields to the same five rows caused the exact selector to return all five event IDs. Separately, E056 executed the exact production `bbNCAASecondHalfSeriesForSide` with `h2GameRows5: []` and five otherwise valid `h2GameRows`: it returned zero; removing the empty preferred array caused it to return all five. Runner: `/mnt/data/calc_audit/run_e056_h2_empty_preferred_array_masks_fallback.js`; raw output: `/mnt/data/calc_audit/E056-output.json`; evidence summary: `/mnt/data/calc_audit/E056-evidence-summary.md`. Both were isolated exact-function tests, not full browser runs; actual provider frequency of these exact stored shapes remains unverified because the external adapter is unavailable. E057 additionally executed the same exact selector with a verified row whose regulation total and H1 imply H2=26 for both teams. When `h2`/`oh2` properties were absent, the helper correctly derived 26/26; when they were explicitly `null` or blank strings, it converted them to numeric zero before its missing-value derivation check and rejected the row. A control with genuine zero H2 and regulation scores equal to H1 passed, as did explicit 26/26. Runner: `/mnt/data/calc_audit/run_e057_h2_null_placeholders.js`; raw output: `/mnt/data/calc_audit/E057-output.json`; evidence summary: `/mnt/data/calc_audit/E057-evidence-summary.md`. This confirms a helper-level fallback defect; whether live provider payloads actually supply explicit null/blank H2 fields remains unverified because `bb-fetch.js` is unavailable. E058 additionally executed the exact `bbH2ProjectionValues` and `bbH2PersistModelHistory` helpers. With raw H2 values 26/24 and explicit `modelScored:null` / `modelAllowed:null` (or blank strings), the direct helper returns 0/0 and the persistence helper writes model arrays 0/0 while preserving raw arrays 26/24. When model fields are absent or negative, the raw values 26/24 are correctly used; a genuine explicit numeric zero with raw zero remains zero. This is another null/blank-versus-zero failure in the same H2 fallback family, not a new numbered issue. Runner: `/mnt/data/calc_audit/run_e058_h2_projection_null_fallback.js`; raw output: `/mnt/data/calc_audit/E058-output.json`; evidence summary: `/mnt/data/calc_audit/E058-evidence-summary.md`. The orchestration callers are marked `[AUDIT-LOCKED #70]` and `[AUDIT-LOCKED #112]`; neither locked body was inspected. This proves the helper behavior for the tested input shape, not that the missing external `bb-fetch.js` actually emits null/blank model placeholders.

- **Damage to the engine:** When the H2 fallback path is needed, the engine can discard all five stored observations either because persisted rows do not match the selector's schema or because an empty higher-priority array masks a populated lower-priority source. It can therefore suppress the H2 projection despite available history, reducing H2 market coverage and causing inconsistent behavior between runs with identical stored scores.

- **Permanent fix:** Make persistence and selection contracts identical. Either persist the full validated fallback schema (`teamId`, `competitionId`, `seasonId`, `provider`, `completed`, verification status, H2 components and the corresponding H1/FT reconciliation fields), or explicitly recognize and validate the persisted row shape using its stored `scored`/`allowed`, `eventId`, `timeMs`, competition and source-provenance fields. In addition, select the first **non-empty valid** array among `h2GameRows5`, `h2GameRows` and `h2RecentGameRows5`; do not let an empty array mask later sources. Do not waive identity or score-integrity checks; map stored values to the selector's canonical shape only after those fields are validated. Add regressions for exact persistence recovery, empty preferred arrays with populated fallback arrays, invalid preferred rows with valid lower-priority rows, and all sources empty. In the NCAA fallback helper, distinguish an absent/null/blank H2 field from an explicit numeric zero before applying `Number()`; when the H2 component is missing, derive it only from validated regulation and H1 values, then verify the identity. Preserve genuine zero-valued H2 periods when the regulation/H1 reconciliation confirms them.

- **Improvement after the fix:** The H2 fallback will be able to reuse its own persisted validated history instead of rejecting every stored row because of a schema mismatch. H2 availability will remain consistent when raw provider arrays are temporarily absent, without weakening competition, date or score-integrity validation.

---

Issue 37 :

**[Medium] [DATA INTEGRITY RISK] Regulation-score validation mishandles zero overtime scores**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbRegScore` at lines 2508–2592, especially `hasOtPoints` at lines 2526–2528 and the `gap === 0` rejections at lines 2560 and 2588; `bbIsOtEvent` at lines 2593–2595; `ssFinalFtPoints` at lines 10539–10546; `ssBuildTeamHistory` at lines 10729–10770; live caller `ssProcessTeamEvents` at lines 10721–10727; canonical store ingestion `bbStoreIngest` at lines 2613–2637.

- **Why it's an issue:** `bbIsOtEvent` returns one event-level `true` when the event status is `afterExtraTime` or either team's overtime score is positive (2593–2595). `ssBuildTeamHistory` passes that same flag to the regulation-score extraction for both teams (10767–10768). In `bbRegScore`, a team whose final score equals its own regulation score has `gap === 0`; the helper nevertheless returns `NaN` whenever the shared `otGame` flag is true (2560). The fallback that derives regulation score from period totals repeats the same rejection at line 2588. This incorrectly assumes both sides must score in overtime for each side's regulation score to be valid.

   The same section also treats a supplied numeric `overtime:0` as if no per-team OT value were present: `hasOtPoints` is true only for values greater than zero (2526–2528), so the consistency check at line 2558 is skipped. In a controlled object with `current:95`, `normaltime:90` and `overtime:0`, the helper returns 90 rather than rejecting the five-point mismatch. This second path is conditional on the upstream provider using numeric zero to mean a real zero-point overtime score; the missing `bb-fetch.js` prevents confirmation of the live adapter's treatment of that exact field.

   `ssBuildTeamHistory` calls `ssFinalFtPoints` for both sides and rejects the event unless both results are positive integers (10767–10769). Thus, a valid game where one side scores zero in OT is removed from both teams' histories. The same `bbRegScore` helper is called for both sides by `bbStoreIngest`, which also rejects the event if either side's regulation score is invalid (2634–2637).

- **Proof:** Executed the exact extracted production functions in `/mnt/data/calc_audit/run_e048_overtime_scoreless_side_history_proof.js`; raw output `/mnt/data/calc_audit/E048-output.json`; evidence summary `/mnt/data/calc_audit/E048-evidence-summary.md`. A controlled five-event dataset used four regulation periods summing to 90 for both teams, with `afterExtraTime` status and a final score of 90–95 (one team scored zero in OT; its opponent scored five). `bbIsOtEvent` correctly detected an OT game, but `bbRegScore` returned `NaN` for the zero-OT team and 90 for the opponent. `ssBuildTeamHistory` then accepted zero of the five events for either team's history. The same rejection was reproduced with `normaltime` absent, exercising the period-sum fallback. Controls: five OT games where both teams scored in OT were accepted by both histories (5/5 each), and five non-OT games were also accepted (5/5 each). A second controlled input with `current:95`, `normaltime:90`, and numeric `overtime:0` returned a regulation value of 90; a five-event history with that contradictory home-score tuple was accepted for both teams. That second behavior is a conditional source-schema integrity hazard, not a claim that the absent upstream adapter emits such data. The exact `bbStoreIngest` production function was also executed: the scoreless-OT event returned `added:0`, left the store empty and incremented `__bbRegUnprovableSkipped`; the both-sides-scored-OT control was ingested. The tests used exact production functions with deterministic stubs for league duration, store persistence, event normalization, competition metadata and cutoff handling; provider transport and full browser execution were not exercised.

- **Damage to the engine:** Any OT fixture in which one side scores zero in overtime can disappear from both teams' regulation history, even though both regulation scores are available and valid. That reduces recent samples, can change Last-5 selection by pulling in older games, and can suppress or distort FT, H1 and H2 projection inputs derived from the accepted history. It also prevents the same event from entering the canonical store through this ingestion path. The conditional numeric-zero mismatch path can additionally allow inconsistent provider scores into those histories if the upstream zero field is authoritative.

- **Permanent fix:** Remove the blanket `gap === 0 && otGame` rejection in both `bbRegScore` branches after preserving per-team score checks. When a numeric per-team overtime value is supplied, compare it with `final - regulation` even when that value is zero; do not use `> 0` as the test for whether the field is present. When the gap is zero, accept a team with zero OT points even if the event as a whole went to overtime. When the gap is positive, require the supplied per-team overtime value or verified extra-period scores to reconcile to that gap; do not let the event-level flag alone bypass a mismatch. Continue to reject negative gaps and extra-period sums that do not reconcile. Add regressions for a scoreless OT side with `normaltime`, the same case using period-sum fallback, both teams scoring in OT, multiple OT periods, explicit zero OT with a positive final/regulation gap, and inconsistent positive OT points.

- **Improvement after the fix:** Valid OT games will remain in both teams' regulation histories even when one side scores no points in overtime. Contradictory numeric-zero OT records will also be rejected when the source defines zero as an actual team OT score. The five-game history will no longer silently skip valid fixtures, while genuinely inconsistent score feeds will continue to be rejected.

---

Issue 38 :

**[Medium] [DATA INTEGRITY RISK] Incomplete duplicate advanced-stat rows are falsely classified as metric conflicts**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `getPeriodAdvancedSeries` `sameMetric` comparison (33114–33118), duplicate merge and conflict assignment (33130–33143), and conflict-row rejection (33155–33156); `validateAdvancedObservationAlignment` (36104–36109); `getAdvancedStatsEligibility` (36121–36134); `bbPaceAuditBuildQuarterProjectionBundle` (33392–33414); live caller passing the bundle to `bbQxModel` (39880–39890); and P1 partial-bundle consumption in `bbQxModel` (4680–4716).

- **Why it's an issue:** `sameMetric` converts each metric field with `Number(x && x[k])`. If one duplicate row has a finite value and the other row simply omits that field, one side becomes `NaN` and the comparison returns `false` (33114–33118). `metricConflict` then becomes true even though the duplicate is incomplete rather than contradictory (33135–33137). The conflict flag is retained on the merged event at lines 33142–33143, and `getPeriodAdvancedSeries` rejects that event at line 33156. The later preference for a row with metrics does not clear the already-set conflict flag. As a result, one redundant partial row can remove a valid full row from the five-observation advanced history.

   This is connected to the live quarter path: `bbPaceAuditBuildQuarterProjectionBundle` calls `getAdvancedStatsEligibility` for Q1–Q4 (33397–33407). The live orchestration supplies this bundle to `bbQxModel` (39880–39890), which uses eligible partial P1 quarter rows to adjust quarter shares and simulation splits (4680–4716). If a partial duplicate knocks Q1 from five validated observations down to four, Q1 becomes unavailable even while Q2–Q4 remain eligible; the bundle is then marked partial and the quarter model falls back for the missing Q1 component.

- **Proof:** Executed exact production `getPeriodAdvancedSeries`, `validateAdvancedObservationAlignment`, `getAdvancedStatsEligibility` and `bbPaceAuditBuildQuarterProjectionBundle` functions using `/mnt/data/calc_audit/run_e050_advanced_history_partial_duplicate_proof.js`; raw output `/mnt/data/calc_audit/E050-output.json`; evidence summary `/mnt/data/calc_audit/E050-evidence-summary.md`. With five complete pre-cutoff Q1 observations for both teams, Q1 eligibility passed. Adding a second row for Team A's first event, with the same event identity but only `{ortg:111}` in its Q1 metrics object, reduced Team A's Q1 sample to four and made Q1 eligibility false; Team B remained at five. Q2 remained eligible because that duplicate carried no Q2 metrics. A genuinely contradictory complete Q1 duplicate was also rejected, which is the expected control. The exact quarter bundle builder then returned `eligible:false`, `partialMarketUseAllowed:true`, with Q1 unavailable and Q2–Q4 available. The P2 projection arithmetic was stubbed to return an eligible projection after the exact eligibility checks; the duplicate merge, observation validator, eligibility function and quarter bundle builder were production functions. This establishes the code-path defect with controlled records, not that the current upstream provider actually emits this exact duplicate shape. Provider-side occurrence remains unverified because `bb-fetch.js` is unavailable.

- **Damage to the engine:** A redundant incomplete duplicate can discard one real Q1 advanced-stat observation, break the five-game threshold and make a period-native P1 quarter input unavailable. The live quarter model may then use a fallback quarter split or partial P1 bundle, shifting the Q1/Q2/Q3/Q4 allocation and related quarter-market probabilities. The same merge rule applies to every supported advanced period market, so other period-native series can be affected when their duplicate rows have missing fields.

- **Permanent fix:** Treat a metric as conflicting only when both rows contain independently valid finite values for that same metric and those values differ beyond the configured tolerance. A missing metric on one row is incomplete evidence, not a contradiction. Merge rows field-by-field after exact event, team, opponent, competition and season identity checks: retain a finite verified value when only one row supplies it; retain identical values; reject the event only when both rows provide conflicting valid values or a true identity conflict exists. Ensure the richer, validated period metrics object is not overwritten by a partial object. Add regressions for complete+partial duplicate, complementary partial rows, identical complete duplicates, genuinely conflicting complete duplicates, and missing/null/invalid metric values across FT, H1, H2 and Q1–Q4.

- **Improvement after the fix:** A partial duplicate will no longer erase a valid event from a five-game advanced-stat sample. Genuine metric conflicts will still be quarantined, while incomplete duplicates can be safely merged without weakening event identity or validation.

---

Issue 39 :

**[Medium] [DATA INTEGRITY RISK] Quarter-history storage key omits provider and competition identity, allowing provider-local event-ID collisions**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbQxIngestRows` provider namespace construction (5643–5644), QX game-key construction (5645) and unconditional record assignment (5647); `bbQxStoreSave` (5397–5450); `bbQxIndexBuild` (5690–5730); `bbQxModel` index acquisition/history selection (4591–4598); and live caller `bbRunEngineImpl` (39880–39890). The embedded `bbQxIngestEspnGame` wrapper calls the ingestion function without a provider-specific `keyPrefix` override (5683–5688).

- **Why it's an issue:** The ingestion code correctly constructs a provider/competition namespace for team identity at line 5643, then creates the event key at line 5645 using only `opts.keyPrefix || lk` and `g.id`. Provider and competition are omitted from that event key. At line 5647, `st.games[key]` is assigned unconditionally. If two providers ingest different events that share the same provider-local ID under the same league/default prefix, the later valid event silently replaces the earlier one. The `added` count also remains zero for the replacement, masking the lost event as a non-addition. The index builder then sees only the surviving record; the live quarter model cannot retrieve the overwritten event or its original competition/team lineage.

- **Proof:** Executed exact production `bbQxStoreLoad`, `bbQxStoreSave`, `bbQxQ4`, `bbQxRegOnlyRecord`, `bbQxPeriods`, `bbQxIngestRows` and `bbQxIndexBuild` functions using `/mnt/data/calc_audit/run_e054_qx_provider_key_collision.js`; raw output `/mnt/data/calc_audit/E054-output.json`; evidence summary `/mnt/data/calc_audit/E054-evidence-summary.md`. Two valid synthetic completed four-quarter rows with the same event ID were ingested for `leagueKey="nba"`: first source `espn`, competition `comp-ESPN-1`, teams `A-ESPN/B-ESPN`, score 100–90; second source `sofascore`, competition `comp-SOFA-9`, teams `A-SOFA/B-SOFA`, score 110–100. Both passed period/final reconciliation. The first call returned `added=1`; the second returned `added=0` while replacing the stored record. The store and exact index builder each contained only the second source/competition/team namespace. The test's league-format resolver, league normalization, event-competition extractor, base-score store and cache invalidator were environment stubs. **Integration limitation:** the external `bb-fetch.js` adapter is absent, so this test does not establish that the live adapter currently feeds overlapping provider-local IDs or whether every adapter overrides `keyPrefix`. The embedded ESPN wrapper does use the default prefix. The finding is conditional on more than one source using that default prefix.

- **Damage to the engine:** A provider-local ID collision can erase a completed fixture from quarter history, replace it with an unrelated competition's scores and team identities, and change the Last-5 sample or competition-scoped quarter projections. Because the replacement is not counted as a new row, the ingestion diagnostics can also understate the mutation.

- **Permanent fix:** Build the stored game key from a canonical tuple containing provider/source, verified competition ID and provider-local event ID (with a clearly defined fallback when competition identity is unavailable). Keep provider-specific team namespaces consistent with that key. If the intent is to merge multiple provider copies of the same real fixture, use an explicit canonical-fixture reconciliation step that first verifies teams, start time, competition and score/period consistency; do not merge solely because provider-local IDs match. Report a replacement as an update, not as zero newly added rows. Add regression cases for equal IDs across distinct providers and competitions, same real fixture across sources, different IDs for the same fixture, and explicit provider-specific `keyPrefix` values.

- **Improvement after the fix:** Distinct fixtures will no longer overwrite one another merely because two providers reused the same local event ID. Genuine cross-provider copies can still be reconciled safely, with full provenance retained and ingestion diagnostics accurately reporting changes.

---

Issue 40 :

**[Medium] [DATA INTEGRITY RISK] H1 H2H history accepts half scores that contradict the supplied Q1 and Q2 scores**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `getMassacreH2HSeries` reads quarter, full-game and H1 values at lines 37443–37449; derives/reconciles H2 from full-game and H1 values at lines 37452–37459; selects H1 series values at lines 37460–37473; and accepts H1 rows at lines 37474–37485. The live H1 projection consumes H2H data through `compute1HProjection` at lines 37107–37124 and 37173–37182; as-of dispatch is through `getH2HSeries` at lines 35832–35840.

- **Why it's an issue:** For a four-period event where the complete Q1–Q4 scores and official final scores are supplied, the H1 H2H selector does not verify that each team's stored H1 score equals Q1+Q2. It checks that the supplied H1 value is finite and nonnegative, then includes it in the competition-verified H1 series even when it contradicts the quarter scores. The row acceptance path also permits fractional H1 points, which cannot be a valid completed basketball score. The quarter scores can reconcile to the official full-game score and still fail to reconcile to the supplied H1 value; the event is nevertheless treated as a valid H1 H2H observation.

- **Proof:** Executed exact production identity and selection helpers, including `bbH2HCleanId`, `bbH2HCurrentFixtureEventIds`, `bbH2HExactTeamPair`, `bbH2HTargetPair`, `bbH2HEventCompetitionId`, `bbH2HCanonicalGameFingerprint`, `bbH2HTemporalDecayProfile` and `getMassacreH2HSeries`. Runner: `/mnt/data/calc_audit/run_e059_h2h_half_score_reconciliation.js`; raw output: `/mnt/data/calc_audit/E059-output.json`; evidence summary: `/mnt/data/calc_audit/E059-evidence-summary.md`. Three completed, exact-team-pair, competition-scoped, pre-cutoff four-quarter H2H rows were supplied. Team A's quarters were `[25,25,30,20]` (Q1+Q2=50; FT=100), Team B's were `[20,25,25,25]` (Q1+Q2=45; FT=95), but Team A's supplied H1 score was 40. The exact production selector accepted the rows and returned Team A H1 history `[40,40,40]` with `competitionVerified:true`. A reconciled H1=50 control returned `[50,50,50]`. A fractional H1=50.5 control was also accepted. The test used controlled date/cutoff, league-format and current-fixture metadata stubs; the H2H selector and acceptance logic were production functions. This is an isolated function-level test, not a full browser/provider run.

- **Damage to the engine:** When the H1 H2H feature is enabled, internally inconsistent historical half scores can shift the H1 H2H mean and blend, even though the same rows contain quarter scores and final scores that prove the supplied H1 values are wrong. Fractional observations can also enter a basketball score history. This can distort H1 projections, totals and team-total probabilities.

- **Permanent fix:** For four-period competitions, when Q1, Q2 and H1 values are all present, require integer nonnegative H1 values and exact equality `H1 = Q1 + Q2` for each team before accepting the H2H row. Also require quarter totals to reconcile with the official regulation/final score under the competition's verified overtime rules. For formats without four quarters, use the verified format-specific period structure rather than applying the four-quarter identity. Quarantine inconsistent rows and report the reason; do not mark them competition-verified. Add tests for mismatched H1, fractional H1, missing quarters, valid four-quarter scores, two-period competitions and overtime-inclusive finals.

- **Improvement after the fix:** The H1 H2H blend will use only internally consistent, integer basketball scores whose half and full-game identities agree with the supplied period data.

---

Issue 41 :

**[Medium] [DATA INTEGRITY RISK] Quarter H2H history accepts period scores that contradict the official final and accepts malformed score values**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bb710GateRowsFromGames` quarter-array validation (1852–1861); `bb710ScoreQuarters` strict validation helper (1880–1886; this helper is not the validation used by the live H2H path); `bb710H2H` quarter-total and Q1 team-total consumers (1904–1943); `selectAutoH2HWindow` H2H selection and competition verification (32073–32170); `bbApplyAutoH2HToBoxes` quarter input and gate-row construction (32186–32268, especially 32261–32264); live quarter-model H2H blending in `bbQxModel` (4757–4777).

- **Why it's an issue:** `selectAutoH2HWindow` verifies team pair, competition scope, event status and cutoff, but does not validate the four quarter scores against the official final score before marking the selected history competition-verified. `bb710GateRowsFromGames` checks only that both quarter arrays have length four and each item is finite and nonnegative (1858–1861); it does not require integer scores or reconcile the sums to full time. The live `bb710H2H` path repeats the same weak checks for quarter-total and Q1 team-total observations (1934–1943). `Number(null)` and `Number("")` become zero, so absent-looking quarter values can enter the history as genuine zero scores. Fractional values also pass. The immediately following H2 branch does perform a quarter-to-final reconciliation at 1946–1950, showing that the equivalent guard is absent specifically from the quarter-H2H market branches. Finally, `bbQxModel` consumes the returned H2H values and can apply a nonzero blend shift to the live Q1–Q4/HQ/LQ simulation arrays (4757–4777).

- **Proof:** Executed exact production `selectAutoH2HWindow`, `bb710GateRowsFromGames`, `bbH2HGateRowCompetitionVerified` and `bb710H2H` functions using `/mnt/data/calc_audit/run_e060_fractional_quarter_scores.js`; raw output `/mnt/data/calc_audit/E060-output.json`; summary `/mnt/data/calc_audit/E060-evidence-summary.md`. Three completed same-team, same-competition, pre-cutoff H2H rows were supplied. Team A's quarters `[10,10,10,10]` totalled 40 while its official final was 42; Team B's quarters totalled 36 and matched its official final. The exact selector still returned all three rows and marked competition selection verified; the gate-row builder kept their quarter arrays; `bb710H2H` returned all three Q1, Q1 Team A and highest-quarter observations. A fully reconciled integer-score control also passed. A second case with fractional Team A scores `[10.5,10.5,10.5,10.5]` was accepted. A third case with Q1=`null` and quarter sum 32 against official final 42 was retained; `Number(null)` generated Q1=0 in the Q1 Team A H2H output. The H2 market branch was inspected as a positive control and rejects a four-quarter sum that does not reconcile with full time. This was an isolated exact-function test with controlled fixture/competition/cutoff stubs, not a full provider/browser integration test. The separate QX ingestion helper has an integer-score gate, so the test does not claim fractional values pass that distinct ingestion path; provider-side incidence of these malformed shapes is unverified because `bb-fetch.js` is missing.

- **Damage to the engine:** When quarter H2H blending is enabled, quarter distributions can be shifted by observations whose period scores do not reconcile to the official final. Null placeholders can fabricate zero-point quarters, and fractional basketball scores can enter quarter H2H statistics. The resulting error flows into simulated quarter totals, Q1 team totals, highest/lowest quarter distributions, probabilities and confidence.

- **Permanent fix:** Add one shared four-period H2H score validator before selected games are marked verified or used in quarter H2H boxes. Require exactly four present, nonnegative safe-integer scores per team; reject `null`, blank strings, booleans and fractions before numeric conversion; reconcile each team's four-quarter sum to its verified regulation/full-time score under the competition's known overtime rules. For overtime games, distinguish regulation scores from OT rows and require OT increments to reconcile to the official final. Use the same validated row set for `bb710GateRowsFromGames`, `bb710H2H` and `bbApplyAutoH2HToBoxes`; do not rely on `bb710ScoreQuarters` unless it is wired into this actual live path. Reject or quarantine inconsistent rows with a reason and add tests for null, blank, zero, fractions, under/over-summed periods, overtime and valid two-period competitions.

- **Improvement after the fix:** Q1–Q4, HQ and LQ H2H blends will use only complete, integer, internally consistent quarter histories. Contradictory and malformed rows will no longer shift live simulation distributions or produce false zero-point quarters.

---

Issue 42 :

**[Medium] [CONFIRMED BUG] Manual H2 settlement accepts malformed non-empty scores for win/loss overrides**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbValidateManualSettlementScore` market score-format lists (29860–29870), generic numeric/Over-Under validation (29892–29903), `settleTrackedPick` validation call (29939–29960), and `applyManualSettlementToTrackedPick` non-empty-score check and result persistence (30058–30100).

- **Why it's an issue:** The manual validator's single-score market list includes `q1`–`q4`, `hq`, `lq` and `q1_team_a/b`, but omits `h2` (29865). Its paired-score list likewise omits `h2` (29867). The H2 score therefore reaches the generic `actualForMarket` path. When a malformed value produces `NaN`, the generic Over/Under check rejects it only when the user selects `push`; for `win` or `loss`, it falls through and returns `{ok:true}` (29892–29903). The normal `settleTrackedPick` handler calls this validator before applying the manual result (29954–29960). `applyManualSettlementToTrackedPick` then checks only that a win/loss has a non-empty `actualScore`, not that it parses to a valid H2 score (30090–30099), and records the requested result. This is separate from the automated settlement path and does not inherit Issue 34's official-line-score reconciliation gate.

- **Proof:** Executed exact production `parseFinalScore`, `actualForMarket` and `bbValidateManualSettlementScore` using `/mnt/data/calc_audit/run_e061_manual_h2_validation.js`; raw output `/mnt/data/calc_audit/E061-output.json`; evidence summary `/mnt/data/calc_audit/E061-evidence-summary.md`. For an H2 Over 40.5 pick, manual status `win` with score text `not-a-score` returned `{ok:true}` while `actualForMarket` returned `NaN`; the non-empty fractional value `40.5` also returned `{ok:true}` with `NaN`. A valid score 42 was accepted. The same malformed input was rejected for H1 (which requires a pair score) and Q2 (which requires a single whole-number score). H2 push with malformed text was correctly rejected. An empty string passes the standalone validator but is rejected downstream by the non-empty-score guard, so the confirmed defect is malformed non-empty values. These were exact function-level tests; the full prompt/DOM and persistence lifecycle was not executed.

- **Damage to the engine:** A user can manually mark an H2 pick as a win or loss while entering an invalid or fractional score string. The tracker will accept and persist a result without a parseable H2 actual, contaminating manual settlement records and downstream variance/calibration/learning data.

- **Permanent fix:** Add `h2` to the numeric single-score market validator and enforce that every win/loss/push Over/Under market has a finite, nonnegative safe-integer actual score before comparing it with the stored line. Reject `NaN`/unparseable values for all statuses, not just push. Re-run the same shared validator inside `applyManualSettlementToTrackedPick` immediately before recording a manual W/L/P, so no caller can bypass the UI validation. Add tests for integer, zero, null, blank, malformed, decimal, and score/line-outcome disagreement for H2, H1, FT, each supported quarter, team totals, handicap and winner.

- **Improvement after the fix:** Manual H2 results will only be recorded when the entered score is a valid whole-number total and its implied outcome agrees with the selected line and side. Invalid data will no longer enter tracker or learning history.

---

Issue 43 :

**[High] [CONFIRMED BUG] Numeric Unix-second H2H timestamps are treated as milliseconds and removed from the 2024+ history window**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `extractH2HFromPastedEvents` assigns `m.startTimestamp` directly to `newEntries.ts` (12363–12397; especially 12376), then passes rows to `takeSelectedH2H` (12410); `h2hGameTimeMs` (31886–31892); `selectAutoH2HWindow` sorting/date filtering and 2024+ pool comparison (32073–32127; especially 32085–32100 and 32118–32127); `bbApplyAutoH2HToBoxes` early return when fewer than two rows are selected (32186–32205); shared normalizer `bbParseEventTimeMs` (35482–35498). No `TN-BLK-nnn`, `TN-JS-nnnn`, `TN-CSS-nnnn` or `TN-HTML-nnnn` marker was present in the supplied source.

- **Why it's an issue:** `h2hGameTimeMs` returns `g.ts` unchanged only when it is greater than `1e11`; a normal Unix timestamp in seconds (approximately `1.7e9`) falls through and is returned as a millisecond timestamp without conversion. `selectAutoH2HWindow` later compares that result with `Date.UTC(2024, 0, 1)` in `poolFrom`. A valid 2026 event represented in seconds is therefore interpreted as a date near January 1970 and removed from the 2024+ sample. The earlier cutoff check uses `bbEventStrictlyBeforeCutoff`, which calls `bbParseEventTimeMs` and does normalize seconds, so the same event can pass one date check and fail the next. The built-in pasted-event path directly copies `m.startTimestamp` into `ts` and routes those rows through the selector. This is a H2H history selection defect, not a league-format rejection. It can affect any league feed or pasted history that supplies numeric Unix seconds; the user subsequently supplied `bb-fetch.js`; `fetchEuroleagueSeasonGames` decorates Incrowd rows without normalizing the original event timestamp fields (4866–4895), but the live provider’s exact `date`/`ts` representation remains unverified because the endpoint could not be reached.

- **Proof:** **Executed.** Runner: `/mnt/data/calc_audit/run_e062_h2h_unix_seconds.js`; raw output: `/mnt/data/calc_audit/E062-output.json`; evidence summary: `/mnt/data/calc_audit/E062-evidence-summary.md`. The exact production `h2hGameTimeMs` and `selectAutoH2HWindow` functions were run with two completed, same-pair, same-competition EuroLeague-shaped events. Numeric Unix seconds (`1795201200`) returned helper time `1795201200` and selector `n=0`, with no picked events. The same events as ISO timestamps (`2026-11-20T19:00:00Z`) returned `n=2`; as numeric milliseconds (`1795201200000`) also returned `n=2`. The test controlled pair, competition scope, cutoff and feed metadata; it was an isolated production-function test, not a full browser or external-provider test. The direct in-file pasted-event mapping at line 12376 confirms this timestamp shape reaches the production selector. Whether Incrowd specifically emits numeric seconds remains unverified without `bb-fetch.js`.

- **Damage to the engine:** The H2H selection window can become empty even when valid completed meetings exist. `bbApplyAutoH2HToBoxes` then returns `{ok:false}` and leaves the automatic H2H fields blank. The H2H projection blend and H2H evidence calculations lose historical support, lowering H2H availability and potentially changing projections, confidence and pick eligibility. Leagues using second-based provider timestamps are disproportionately affected; this is a plausible mechanism for the reported intermittent league/Euro H2H loading failure, but not proof that the missing Incrowd adapter uses that exact shape.

- **Permanent fix:** Replace `h2hGameTimeMs` with the shared unit-normalizing parser so every timestamp follows one conversion contract:

     ```js
     function h2hGameTimeMs(g) {
       if (!g) return 0;
       const raw = g.date || g.eventDate || g.ts || 0;
       const ms = bbParseEventTimeMs(raw);
       return Number.isFinite(ms) ? ms : 0;
     }
     ```

     Test the exact production selector with the same events represented as numeric seconds, numeric milliseconds, numeric-string seconds, ISO strings, `Date` objects, invalid strings and missing values. Equivalent valid timestamps must select the same meeting IDs and order; invalid/missing timestamps must be excluded. Include EuroLeague `E` and EuroCup `U` feed-scope metadata in the integration test, and capture one real Incrowd response to verify its timestamp shape; `bb-fetch.js` is now available, but the endpoint itself remains unreachable from this runtime.

- **Improvement after the fix:** Valid 2024+ H2H meetings expressed in Unix seconds will remain in the candidate window instead of being treated as 1970 dates. The automatic H2H boxes and downstream H2H calculations will receive the same eligible history regardless of whether a provider represents event time in seconds, milliseconds or ISO format.

---

Issue 44 :

**[Medium] [CONFIRMED BUG] As-of H2H projection path ignores validated H2H cache rows when `context.h2hGames` is empty**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `extractH2HFromPastedEvents` stores the selected rows in `window.__h2hEntryCache` and `window.__h2hGateRows` (12410–12414); `getH2HSeries` switches to the as-of path whenever `resolvePredictionAsOf` returns a value (35832–35840); `getMassacreH2HSeries` reads only `context.h2hGames` (37370–37378) and returns empty for an as-of run before invoking the fallback when that array is empty (37402–37411); `bbValidatedH2HFallback` reads the validated window caches for FT/H1 (37351–37368); live projection callers are `computeFTProjection` (36785–36804) and `compute1HProjection` (37107–37122). No `TN-BLK-nnn`, `TN-JS-nnnn`, `TN-CSS-nnnn` or `TN-HTML-nnnn` marker was present in the supplied source.

- **Why it's an issue:** In an as-of prediction, `getH2HSeries` deliberately stops reading the populated parsed H2H fields and routes through `getMassacreH2HSeries`. That function builds its input list only from `context.h2hGames`. When the list is empty, its `if (!games.length)` branch returns empty immediately if `_h2hAsOf` is true. This happens before calling `bbValidatedH2HFallback`, even though that helper is specifically able to read competition-verified rows from `window.__h2hGateRows` or `window.__h2hEntryCache`. The built-in pasted-event path fills those window caches and H2H input boxes but does not assign the selected rows to `AppState.context.data.h2hGames`. Consequently, H2H can visibly load into the fields and still be absent from the as-of FT/H1 projection/evidence path. `resolvePredictionAsOf` can activate this branch from the current fixture start time, so it is relevant to normal fixture-scoped prediction runs, not just a historical replay.

- **Proof:** **Executed.** Runner: `/mnt/data/calc_audit/run_e063_h2h_asof_cache_bypass.js`; raw output: `/mnt/data/calc_audit/E063-output.json`; evidence summary: `/mnt/data/calc_audit/E063-evidence-summary.md`. Two prior completed and competition-verified rows were placed in the exact window caches. With a valid `predictionDate`, matching team/fixture identity and `context.h2hGames=[]`, the exact production `getH2HSeries` returned empty arrays for both teams. A positive control placing the same observations into `context.h2hGames` returned Team A `[85,90]` and Team B `[80,88]`. This was an isolated production-function test with controlled date/competition helpers, not a full browser/provider integration run.

- **Damage to the engine:** When H2H history is available only through the validated cache path, FT and H1 H2H samples disappear from as-of prediction calculations despite the rows already being loaded and verified. Their H2H blend weight becomes zero and H2H evidence is unavailable, so the model can produce different projections and eligibility decisions depending solely on which internal container received the same history. This creates a silent discrepancy between visible H2H fields and the data actually consumed by the model.

- **Permanent fix:** In `getMassacreH2HSeries`, when the scoped `context.h2hGames` list is empty, route FT/H1 requests through the existing `bbValidatedH2HFallback` before returning for as-of mode. Make that fallback accept the current context and apply the same resolved prediction cutoff, current-fixture event exclusion, league/competition scope and verified-team-pair requirements before returning cached rows. Do not read typed display boxes as a substitute. Add tests for cache-only as-of FT/H1, empty caches, stale/future rows, the current fixture ID, wrong-competition rows and a positive control with populated `context.h2hGames`.

- **Improvement after the fix:** Validated H2H rows already present in the in-file caches will reach the FT/H1 prediction path during fixture-scoped as-of runs. The visible H2H inputs and the actual projection/evidence history will remain consistent without weakening the competition or date safeguards.

---

Issue 45 :

**[High] [CONFIRMED BUG] Incrowd EuroLeague/EuroCup partial-season failures are dropped before the H2H completeness gate**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `bb-fetch.js` — `loadEuroleagueGamesForStats` attaches the `__report` with `failed` season codes (4929–4977); `fetchEuroleagueCore` reads `_seasonReport` / `_failedSeasons` (5642–5645), builds and applies H2H (5755–5768), then replaces `AppState.context.data` without restoring an incomplete-history marker (5773–5835). `buildEuroleagueH2H` returns a new selected array without carrying `allGames.__report` metadata (5302–5369, especially 5368). Main-engine consumer: `Yes 2.txt` — `bbApplyAutoH2HToBoxes` clears `h2hIncomplete` whenever the array has no `bbIncomplete` property (32191–32198); `bb710ApplyGate` checks that property before allowing a pick (2175, 2194), and `bbH2HFinalEvaluate` also vetoes incomplete history (2360). No `TN-BLK-nnn`, `TN-JS-nnnn`, `TN-CSS-nnnn` or `TN-HTML-nnnn` marker exists at the cited `bb-fetch.js` locations.

- **Why it's an issue:** `loadEuroleagueGamesForStats` correctly retains a per-season failure report even when other seasons return games. `fetchEuroleagueCore` also reads the failures and displays a warning that H2H may be incomplete. However, `buildEuroleagueH2H` maps the raw games into a new array and returns only `bbH2HAttachSelectedIds(...)`; it does not copy the source array's `__report.failed` into `bbIncomplete`, `bbFailedSeasons` or `bbFailedRequests`. The exact main-engine apply helper therefore sees an unmarked array and deletes `AppState.context.data.h2hIncomplete`. The final Euro context reconstruction creates another fresh object and does not add the already-known `_failedSeasons`. As a result, the UI can warn about missing season feeds while the live H2H qualification gate treats the surviving two-to-five meetings as a complete provider sample. This affects EuroLeague and EuroCup, full-game/half/quarter H2H histories and every live pick path that relies on the incomplete-provider veto. It does not prove that every blank Euro H2H panel is caused by this defect; it proves that partial histories are silently represented as complete.

- **Proof:** **Executed.** Runner: `/mnt/data/test_euro_h2h_incomplete.js`; raw output: `/mnt/data/calc_audit/E064-output.json`; evidence summary: `/mnt/data/calc_audit/E064-evidence-summary.md`. The exact production `buildEuroleagueH2H` received two valid same-pair Incrowd-style completed games while `allGames.__report.failed` contained `E2025: HTTP 503`. It returned two games with `bbIncomplete` absent. The exact `bbApplyAutoH2HToBoxes` then returned `ok:true`, selected both games and deleted the existing incomplete marker. A positive control with `bbIncomplete:true` preserved the marker. Separately, the exact production `selectAutoH2HWindow` accepted three clean Incrowd E/E2026 rows with verified feed-scope fields (runner `/mnt/data/test_euro_h2h_selector.js`), so this test did not rely on malformed competition metadata. The external Incrowd request itself was not executed.

- **Damage to the engine:** A partial EuroLeague/EuroCup dataset can be treated as a complete H2H sample. The engine may qualify picks from fewer or different meetings than the complete provider history would contain, rather than blocking or clearly degrading the prediction. H2H weights, calculated H2H means, support counts and final qualification can therefore vary when an upstream season request fails, without the risk being carried into the prediction context.

- **Permanent fix:** Preserve the already-computed season-failure report in the final Euro context. Immediately after `_failedSeasons` is created in `fetchEuroleagueCore`, define:

     ```js
     const _euroH2HIncomplete = _failedSeasons.length
       ? {
           failedSeasons: _failedSeasons.slice(),
           failedRequests: _failedSeasons.map(code => code + ": " + String(_seasonReport.failed[code])),
           teamCoverage: {},
           at: new Date().toISOString()
         }
       : null;
     ```

     Then include `h2hIncomplete: _euroH2HIncomplete` in the final `AppState.context.data` object at lines 5773–5835. Do not modify the main-engine `[AUDIT-LOCKED #89]` implementation. Test EuroLeague and EuroCup separately with: all season calls successful; one previous season failing but at least two H2H games surviving; primary season failing; all seasons failing; and successful retry after an initial failure. The incomplete marker must remain truthy through the final context assignment whenever any required season request remains failed, and the H2H pick gate must veto that partial history.

- **Improvement after the fix:** A partial Incrowd history will remain explicitly marked incomplete all the way into the prediction context. The engine will no longer treat a subset of EuroLeague/EuroCup meetings as a clean complete sample after displaying a provider-failure warning.

---

Issue 46 :

**[High] [CONFIRMED BUG] ESPN and Sportradar H2H incomplete markers are erased by final context reconstruction**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `bb-fetch.js` — `bbFetchH2HWithRetry` marks failed ESPN H2H results with `bbIncomplete` (2773–2792, especially 2777–2781); `fetchESPNCore` passes the result to `bbApplyAutoH2HToBoxes` (9184–9192), then rebuilds `AppState.context.data` without `h2hIncomplete` (9240–9316). Sportradar `srBuildH2H` marks partial H2H results (8007–8015); `fetchSportradarCore` applies that result (7145–7153), then rebuilds context without the incomplete property (7183–7188). Main-engine helper and gate: `Yes 2.txt` — `bbApplyAutoH2HToBoxes` writes `h2hIncomplete` (32191–32198); `bb710ApplyGate` checks it (2175, 2194), and `bbH2HFinalEvaluate` checks it (2360). No TN marker exists at the cited provider locations.

- **Why it's an issue:** Both provider implementations correctly detect and attach incomplete-history metadata before applying H2H to the input boxes. The shared main-engine helper copies that status into `AppState.context.data.h2hIncomplete`. But both provider functions subsequently replace the entire context object with a new object containing team statistics, fixture information and `h2hGames`, without copying `h2hIncomplete`. That object replacement silently removes the flag before the live pick gates consume it. ESPN serves the affected leagues routed through its provider, including the NCAA paths that use `fetchESPNCore`; Sportradar affects the leagues routed through `fetchSportradarCore`. This is a failure-propagation bug even if the H2H boxes themselves contain some successfully loaded meetings.

- **Proof:** **Executed.** Runner: `/mnt/data/test_h2h_incomplete_context_rebuild.js`; raw output: `/mnt/data/calc_audit/E065-output.json`; evidence summary: `/mnt/data/calc_audit/E065-evidence-summary.md`. The exact production `bbApplyAutoH2HToBoxes` set `AppState.context.data.h2hIncomplete` for a flagged H2H array. The exact ESPN context-assignment block (9240–9316) then rebuilt the object and the flag was absent. The exact Sportradar context-assignment block (7183–7188) reproduced the same loss. The source also shows the upstream ESPN retry and Sportradar builder explicitly create `bbIncomplete` markers. This was a controlled production-code integration-fragment test; no remote provider request or full browser run was made.

- **Damage to the engine:** The H2H qualification gate can accept partial ESPN or Sportradar history as if the provider returned a complete sample. NCAA, domestic and other ESPN/Sportradar-routed leagues may therefore produce picks based on incomplete H2H data without retaining the provider warning state. This also makes the H2H confidence/eligibility outcome depend on whether the provider state is rebuilt after the shared helper runs.

- **Permanent fix:** Capture the current incomplete-history value immediately before each provider context replacement and explicitly carry it into the replacement object. In `fetchESPNCore`, immediately before line 9240, add `const _h2hIncomplete = AppState.context.data?.h2hIncomplete || null;`, then add `h2hIncomplete: _h2hIncomplete` to the object at lines 9240–9316. Apply the same capture immediately before the `fetchSportradarCore` assignment at line 7183 and include that property in the object at lines 7183–7188. Do not change the locked main-engine helper. Test one failed ESPN schedule request, one failed ESPN summary request, one Sportradar `head-to-head` request failure, one Sportradar season-coverage failure, and clean successful controls. In every partial case the flag must still exist after the final provider context assignment and both live H2H gates must block; in clean cases the field must be null/absent and must not block.

- **Improvement after the fix:** ESPN and Sportradar failures will remain visible to the live prediction gate after provider state assembly. Picks will no longer consume partial H2H histories as complete merely because the provider function replaced the context object.

---

Issue 47 :

**[Medium] [LIKELY BUG] EuroLeague fixture discovery rejects `local`/`road` team records despite later code supporting them**

**Disposition:** **VERIFY FIRST — LIKELY BUG, NOT YET CONFIRMED**

**Fixing-model instruction:** Reproduce this suspected provider-format/status issue against the current source and a captured or controlled provider payload. Only implement the stated fix if the behaviour is confirmed; otherwise document the actual accepted provider schema and amend the proposed fix.

**Original technical audit and proposed correction:**

- **Location:** `bb-fetch.js` — `loadFixturesEuroleague` filters upcoming events and requires `g.home && g.away` (5500–5535, especially 5528–5534), but the same event builder immediately below supports `g.home || g.local` and `g.away || g.road` (5541–5549). The H2H builder and team-stat builder also support `home/local` and `away/road` (5302–5323 and 4983–4990). No TN marker exists at the cited lines.

- **Why it's an issue:** The fixture loader's eligibility predicate rejects an otherwise valid, dated and upcoming event unless it has exactly the `home` and `away` keys. The following code has explicit `local`/`road` fallback logic, and the H2H/stat paths also use those aliases. If an Incrowd season response uses `local` and `road` without `home` and `away`, the event is removed before the option-building fallback can run, and the fixture dropdown reports “No upcoming matches”. That prevents the normal fixture-selection path from supplying the chosen fixture's team codes, feed season and competition metadata to `fetchEuroleagueCore`. This can make H2H loading fail or lose reliable target-fixture identity for affected EuroLeague/EuroCup fixtures. Whether the live Incrowd response actually uses this alternate shape is not established from the available files.

- **Proof:** **UNPROVEN for the live Incrowd feed.** Executed synthetic test of the exact production `loadFixturesEuroleague` function: runner `/mnt/data/test_euro_fixture_local_road.js`, raw output `/mnt/data/calc_audit/E066-output.json`, evidence summary `/mnt/data/calc_audit/E066-evidence-summary.md`. A future scheduled fixture with only `local`/`road` returned zero options and “No upcoming matches”; an otherwise identical `home`/`away` fixture produced one option. **Exact confirmation input required:** one real Incrowd season-game JSON event from the `E2026` or `U2026` feed, showing whether it contains `local`/`road` without `home`/`away`. The live API could not be retrieved in this environment, so this remains a likely compatibility defect rather than a confirmed provider failure.

- **Damage to the engine:** If that provider shape occurs, the user cannot select those fixtures from the normal fixture dropdown. Without the fixture's selected IDs and feed metadata, automatic H2H setup can fail at team-code resolution or later strict competition scoping, even when historical match data exists.

- **Permanent fix:** Change only the fixture eligibility predicate at line 5533 to accept the same aliases used by the builder:

     ```js
     return !!((g.home || g.local) && (g.away || g.road));
     ```

     Test `home/away`, `local/road`, mixed `home/road`, mixed `local/away`, missing either side, scheduled/live/final states, and both E (EuroLeague) and U (EuroCup) feed scopes. Confirm the real provider payload before treating this as a confirmed live-feed failure.

- **Improvement after the fix:** Any supported Incrowd fixture shape will pass the same eligibility check as the later event builder and H2H adapter. Valid upcoming fixtures will not disappear solely because the feed labels its sides `local` and `road`.

---

Issue 48 :

**[High] [MISSING IMPLEMENTATION] Forty-eight named selectable competitions have no automatic H2H/history provider route**

**Disposition:** **IMPLEMENTATION REQUIRED — VERIFY CURRENT ROUTE INVENTORY FIRST**

**Fixing-model instruction:** Confirm the named competition is still selectable and lacks a working automatic H2H/history provider route. Then implement the missing route with provider/competition identity, date cutoffs, completeness signalling and tests. Do not mark the competition covered merely because it appears in a league list.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `bbResolveHistoryProvider` (18237–18250), which returns `provider:"none"` with `reason:"no_authorized_history_provider"` for every unregistered league; live `handleFetch` stops at 8875–8882 with “Auto-fetch is not available for this league” before any provider call. Provider dispatch only covers ESPN, Incrowd, KBL and Sportradar at 8902–8911.

- **Why it's an issue:** These league names are real selectable options in the actual `leagueSelect` HTML, and every one has a format-registry entry, but the H2H/history resolver has no authorized provider route for them. The user can select these leagues, yet the normal Fetch Stats/H2H route deliberately exits before retrieving any history. This is not an intermittent API failure; it is a missing route in the current implementation. The 49 resolver misses include the generic `unknown` / “Other / Mixed League” option, which is not a specific competition. The 48 named selectable competitions with no automatic route are:

     - `albania_national_championship` — Albania - National Championship
     - `albania_superliga` — Albania - Superliga
     - `angola_league` — Angola - Basketball League
     - `armenia_a_league` — Armenia - Basketball League A
     - `azerbaijan_abl` — Azerbaijan - Azerbaijan Basketball League (ABL)
     - `bahrain_premier` — Bahrain - Premier League
     - `cuba_lsb` — Cuba - LSB
     - `ecuador_basquetpro` — Ecuador - LBP
     - `egypt_premier` — Egypt - Premier League
     - `el_salvador_lnb_tercera` — El Salvador - LNB Tercera
     - `georgia_georgia_league_u22` — Georgia - Georgia League U22
     - `guatemala_national` — Guatemala - Liga Nacional
     - `hongkong_a1` — Hong Kong - HKA1
     - `iceland_1st` — Iceland - First Division
     - `india_inbl` — India - INBL
     - `fiba_asia_preq` — International - Asia Cup, Pre-Qualification
     - `bal` — International - Basketball Africa League
     - `club_friendly` — International - Club Friendly Games
     - `international_fiba_afrobasket_qualification` — International - FIBA AfroBasket, Qualification
     - `intl_friendly` — International - International Friendly Games
     - `international_olympic_games_qf` — International - Olympic Games, QF
     - `international_u20_international_friendly_games` — International - U20 International Friendly Games
     - `international_united_youth_league` — International - United Youth League
     - `ireland_super_league` — Ireland - Super League
     - `italy_supercoppa_lnp_serie_b` — Italy - Supercoppa LNP Serie B
     - `kosovo_superleague` — Kosovo - Basketball Superleague
     - `kuwait_div1` — Kuwait - Division I
     - `luxembourg_total` — Luxembourg - Total League
     - `mali_coupe_de_mali` — Mali - Coupe de Mali
     - `malta_div1` — Malta - Division 1
     - `malta_shield_trophy` — Malta - Shield Trophy
     - `mexico_cibacopa` — Mexico - CIBACOPA
     - `moldova_div1` — Moldova - National Division
     - `mongolia_league` — Mongolia - The League
     - `morocco_n1` — Morocco - Nationale 1
     - `nicaragua_lsb` — Nicaragua - LSB
     - `nigeria_premier` — Nigeria - NBBF Premier League
     - `panama_lpb` — Panama - LPB
     - `peru_lnb` — Peru - LNB
     - `romania_liga_i` — Romania - Liga I
     - `russia_russian_cup` — Russia - Russian Cup
     - `rwanda` — Rwanda - Basketball League
     - `saudi_league` — Saudi Arabia - Basketball League
     - `senegal_n1` — Senegal - Nationale 1
     - `singapore_nbl` — Singapore - NBL Division 1
     - `slovenia_1a` — Slovenia - 1. A SKL
     - `uae_national_league` — United Arab Emirates - National Basketball League
     - `uzbekistan_super` — Uzbekistan - Super League

- **Proof:** **Executed.** Runner: `/mnt/data/test_h2h_exact_leagueSelect_route_matrix.js`; raw results: `/mnt/data/calc_audit/E070-exact-leagueSelect-route-matrix.json`. The runner extracted the actual 305 dropdown option keys, actual `BB_LEAGUE_FORMAT_REGISTRY`, actual `SR_LEAGUES`, actual ESPN routing constants/rules and the exact production `bbResolveHistoryProvider` function. It executed the resolver for every dropdown key. Result: 305 options; 49 `none` (48 named leagues plus generic `unknown`); 244 Sportradar; nine ESPN; two Incrowd; one KBL. There were zero missing format-registry entries. Every one of the 48 named keys above returned `no_authorized_history_provider`.

- **Damage to the engine:** H2H cannot auto-load for any of these named competitions through the current normal fetch flow, regardless of whether the competition has completed games or whether those games exist at a third-party source. Users may misinterpret an empty H2H panel as “no prior meetings” when the actual reason is that the selected league has no provider route.

- **Permanent fix:** Add a verified provider mapping for each of the 48 named keys to the central history-provider registry and route each mapping to its provider-specific season resolver, fixture/history loader, event normalizer and H2H builder. Each mapping must include the provider’s canonical competition identifier and season-discovery rule; do not guess IDs or reuse a nearby league’s route. Retain `unknown` as deliberately manual-only and make the UI state that explicitly. Before enabling a league, run an integration acceptance test that fetches a real completed fixture, two sides’ matching history, validates the competition identity, and returns a non-empty correctly scoped H2H sample.

- **Improvement after the fix:** Each named selectable competition will either have a validated automatic H2H route or be removed/clearly marked unsupported; selecting a league will no longer silently expose a format configuration while offering no automatic H2H retrieval path.

---

Issue 49 :

**[High] [MISSING IMPLEMENTATION] FIBA Asia Champions Cup and FIBA Oceania Championship H2H routes are deliberately stopped before any Sportradar request**

**Disposition:** **IMPLEMENTATION REQUIRED — VERIFY CURRENT ROUTE INVENTORY FIRST**

**Fixing-model instruction:** Confirm the named competition is still selectable and lacks a working automatic H2H/history provider route. Then implement the missing route with provider/competition identity, date cutoffs, completeness signalling and tests. Do not mark the competition covered merely because it appears in a league list.

**Original technical audit and proposed correction:**

- **Location:** `bb-fetch.js` — `srLoadGamesForStats` (7822–7828), especially the league-key guard at 7824–7827. The selected keys are also present in the main engine’s `bbResolveHistoryProvider` Sportradar route through the `SR_LEAGUES` registry test (main engine 18247–18248).

- **Why it's an issue:** Both selected leagues are routed to Sportradar, but the H2H fetch function immediately throws when either key is selected. The hard-stop states that UT 949 / season 6461 is assigned to two distinct competitions and says no games were loaded. This prevents both leagues from reaching the normal Sportradar history requests, normalization, team-pair selection or H2H builder. They are therefore not merely at risk of incomplete data: the code explicitly blocks the fetch for both keys.

- **Proof:** **Hand-computed from the exact production path.** Both keys are tested in the explicit `if` condition at `bb-fetch.js` 7824; the branch sets `window.__bbSrCompetitionMappingError` and throws at 7825–7826 before `srGet` is reached. The all-dropdown resolver test (E068) confirms both keys are selectable and route to Sportradar. The SR mapping helper test (E067) confirms both currently share UT `949` and SID `6461`, and that the fallback identity resolver returns an empty UT for both.

- **Damage to the engine:** Selecting either competition stops history retrieval at the start of the provider function. H2H, team history and any live calculations depending on those fetched records receive no new data. The user can therefore see these competitions as selectable and provider-routed while their automatic fetch is guaranteed to fail at this guard.

- **Permanent fix:** Replace the ambiguous UT/SID configuration for these two competition keys with provider-verified canonical competition and season identifiers, then make the guard validate that each key resolves to exactly one canonical identity rather than unconditionally rejecting both keys. If Sportradar confirms they are the same canonical competition, model them as a single canonical competition with explicit display aliases; do not invent a second identifier. Test each dropdown choice independently and assert that the request uses the verified identifier and returns only events belonging to that selected competition.

- **Improvement after the fix:** Both FIBA competitions will be able to reach their correct Sportradar history request, and the engine will retain strict competition scoping without treating an unresolved mapping as a usable feed.

---

Issue 50 :

**[High] [LIKELY BUG] EuroLeague and EuroCup H2H played-game detection rejects `local`/`road` scores when the provider status is not in the exact accepted list**

**Disposition:** **VERIFY FIRST — LIKELY BUG, NOT YET CONFIRMED**

**Fixing-model instruction:** Reproduce this suspected provider-format/status issue against the current source and a captured or controlled provider payload. Only implement the stated fix if the behaviour is confirmed; otherwise document the actual accepted provider schema and amend the proposed fix.

**Original technical audit and proposed correction:**

- **Location:** `bb-fetch.js` — `euroleagueGameIsPlayed` (4176–4197), especially the fallback that reads only `g.home.score` and `g.away.score` at 4195–4197. The Incrowd adapter returns the upstream game object with only provider/season metadata added and does not normalize side names in `fetchEuroleagueSeasonGames` (4866–4895). Downstream H2H filters every candidate through `euroleagueGameIsPlayed` in `buildEuroleagueH2H` (5302–5318).

- **Why it's an issue:** The explicit status shortcut accepts only the exact values `result`, `played`, `closed` or `final` (4178–4179). For any other status that is not in the explicit live/scheduled reject list, the fallback checks only `home.score`/`away.score`. It does not check `local.score`/`road.score`. Therefore a completed Incrowd row with valid `local`/`road` scores but a status such as `finished`, a provider-specific status value, or an empty status is rejected as not played before it reaches the H2H builder—even though `buildEuroleagueH2H` itself explicitly supports `home || local` and `away || road` when extracting team codes and scores. This can remove historical meetings for both EuroLeague and EuroCup.

- **Proof:** **UNPROVEN for the exact live Incrowd game-list payload; executed for the exact production helper.** Runner: `/mnt/data/test_euro_h2h_played_alias.js`; raw output: `/mnt/data/calc_audit/E069-euro-alias-output.json`. The production `euroleagueGameIsPlayed` returned `true` for `home/away` scores with an empty status, `false` for the same scores under `local/road` with an empty status, `true` for `local/road` when status was exactly `result`, and `false` for `local/road` when status was `finished`. Independent live-probed API notes identify `local` and `road` as the official EuroLeague API side fields “everywhere” and describe the Incrowd feed as a mirror of the EuroLeague v2 game-stat feed; these are corroborating documentation, not a raw response captured from the exact URL used by this adapter. Sources: [EuroLeague API field conventions](https://github.com/DanielTomaro13/sportsdata-mcp/blob/main/documentation/EuroLeague.md) (document says live-probed 2026-08-10 and identifies `local`/`road` at lines 169–190); [Incrowd feed/API notes](https://github.com/McNews11/euroleague-open-data/blob/main/docs/api-notes.md) (live-probe notes at lines 170–174 and feed mirror details at 204–224). **Exact confirmation input required:** one completed raw game object from the adapter’s actual `feeds.incrowdsports.com/provider/euroleague-feeds/v2/competitions/E/seasons/E2026/games?limit=500` and matching U-season endpoint, containing `local`, `road`, scores and the exact `status` value. The endpoint could not be fetched in this runtime because DNS resolution failed.

- **Damage to the engine:** If the live feed uses these fields with a status outside the four accepted values, the H2H builder discards the historical match. Enough rejected rows can leave the H2H result empty or below the minimum sample threshold even though the competition has meetings available. It can also make the team-stat history builder omit the same games because it calls the same played predicate.

- **Permanent fix:** Normalize the side records in the played predicate before its score fallback. Replace the two fallback reads at 4195–4196 with:

     ```js
     const homeSide = g?.home || g?.local;
     const awaySide = g?.away || g?.road;
     const hs = Number(homeSide?.score);
     const as = Number(awaySide?.score);
     ```

     Keep the finite/positive test at 4197. Then test completed `home/away` and `local/road` rows, every documented provider status, scheduled/live/void rows, both E and U competition codes, and integration through `buildEuroleagueH2H` to verify that valid same-pair rows survive while future/live/void rows remain excluded.

- **Improvement after the fix:** Completed EuroLeague and EuroCup records will not be dropped solely because the upstream API uses its `local`/`road` side names or a completed-status value outside the short hard-coded whitelist.

---

Issue 51 :

**[Medium] [DATA INTEGRITY RISK] Eight Sportradar-routed competitions cannot derive a competition ID from season-only records when the raw event omits its UTID**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `bb-fetch.js` — `srRegisteredUtidForSeason` (7452–7466), which returns an empty string when the league has multiple configured UTs or when its UT/SID ownership is not unique; `srNormalizeMatch` then uses that helper when the raw event has no explicit UTID (7519–7528). The main engine’s `bbH2HEventCompetitionId` returns an empty competition ID if no event UTID or alternative tournament identity exists (31998–32008), and `bbH2HVerifyEventCompetition` rejects empty IDs (32019–32022).

- **Why it's an issue:** The exact production resolver was executed for all configured Sportradar league keys. Ten configured keys cannot resolve their UTID from their season ID alone. Two of those keys are the separate FIBA hard-stop in Issue 49. The other eight are `belgium_top`, `taipei_tpbl`, `kazakhstan_champ`, `kazakhstan_national_league`, `pba`, `portugal_taca`, `portugal_taca_de_portugal` and `thailand_tbl`. For these eight, if the provider’s raw event omits `utid`, `_utid`, `uniqueTournamentId` and equivalent explicit fields, `srNormalizeMatch` cannot assign the competition identifier. The resulting event then has no verifiable selected competition ID and fails the main engine’s strict competition-scope check. This is conditional on the provider response not including an explicit UTID; a record with an explicit valid UTID bypasses the fallback and is not affected by this specific path.

- **Proof:** **UNPROVEN for the live raw Sportradar payload shape; executed for the exact production resolver and normalizer dependency.** Runner: `/mnt/data/test_sr_mapping_coverage.js`; raw output: `/mnt/data/calc_audit/E067-sr-mapping-output.json`. The exact `SR_LEAGUES` object and exact `srRegisteredUtidForSeason` function were evaluated across all 255 configured provider registry keys. The resolver returned a UT for every configured SID in 245 keys and failed at least one SID in ten keys. The eight named keys above are among the selectable dropdown competitions and return an empty UT for every listed SID. Exact confirmation required: one raw season-fixture event for each affected league showing whether an explicit UTID field is present; then pass that event through exact `srNormalizeMatch`, `srBuildH2H` and the main competition-scope verifier.

- **Damage to the engine:** Under the stated raw-data condition, H2H rows may be discarded as unverified for the selected competition, reducing the history sample or leaving it empty even though the event contains the correct teams and scores. The same missing identity can prevent reliable fixture scoping and pollute diagnostics with unverified events.

- **Permanent fix:** Add an explicit per-season UTID crosswalk to each of the eight affected `SR_LEAGUES` specifications and have `srRegisteredUtidForSeason` resolve the exact selected `seasonId` to exactly one verified UTID before returning it. For example, store `utBySid: { "<seasonId>": "<verifiedUtid>" }` in each affected league specification and require one unique exact match; never select the first UT from a multi-UT list. Leave the existing season-discovery/locked functions unchanged. Test every configured SID for all eight competitions with raw records both with and without an explicit UTID, asserting that the normalizer and H2H scope verifier produce the same correct canonical competition identity.

- **Improvement after the fix:** Season-only Sportradar records will retain their correct competition identity in these eight leagues, while ambiguous or unknown season mappings will remain excluded rather than being mislabelled.

---

Issue 52 :

**[High] [CONFIRMED BUG] 1H team totals have no Scores24 market mapping**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `BB_MARKET_KEYS` at lines 36013–36016; `S24_ENGINE_MAP` at line 54625; `s24For` at lines 54632–54655, especially 54644–54648; `engineTeamMarket` at lines 54657–54660; `whyForPick` at lines 54676–54688.

- **Why it's an issue:** The live engine has separate `h1_team_a` and `h1_team_b` markets, but the Scores24 map has no `h1_team_total` entry. The selector only routes `team` and `q1_team` through the team-market branch. A correctly received Scores24 1H team-total prediction is therefore discarded before it can match either engine row. The map, team-market selector and label logic must all recognize the H1 team-total market.

- **Proof:** **Executed.** The actual `bb-cross-check-module` was extracted from `Yes 2.txt` and run in a Node harness. With Team A set to Denver (away) and Team B Philadelphia (home), the stored prediction `{market:"h1_team_total",team:"away",side:"over",line:55.5}` produced an empty note for both `h1_team_a` and `h1_team_b`. The production map and selector contain no H1-team mapping.

- **Damage to the engine:** Scores24 can publish and the page can store a valid 1H team-total tip, but neither 1H team row can display it. The user cannot compare the engine's H1 team-total picks against the corresponding external prediction.

- **Permanent fix:** Add `h1_team_total: "h1_team"` to `S24_ENGINE_MAP`; change the team branch to `if (ek === "team" || ek === "h1_team" || ek === "q1_team")`; replace `engineTeamMarket` with:

     ```js
     function engineTeamMarket(ek, team, teamAIsHome) {
       var isA = teamAIsHome ? team === "home" : team === "away";
       var sfx = isA ? "_a" : "_b";
       return (ek === "team" ? "team" : ek === "h1_team" ? "h1_team" : "q1_team") + sfx;
     }
     ```

     Add `h1_team_a` and `h1_team_b` to the team-market label handling in `whyForPick` and apply the `1H ` prefix. Test both team sides with Team A at home and away; each tip must appear only under the correct H1 team row.

- **Improvement after the fix:** Team A 1H and Team B 1H notes will resolve independently and identify the correct team, side and line.

---

Issue 53 :

**[Medium] [CONFIRMED BUG] Cross-check market matching silently discards supported market aliases**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `S24_ENGINE_MAP` at line 54625; `s24For` at lines 54632–54648, especially 54639–54642; `agreementStats` at lines 54727–54748, especially 54743–54744. Other page-side alias handling exists at lines 36014–36016 and in `bbALLegacyMarketKey` at lines 47980–47990, but the cross-check module does not use it.

- **Why it's an issue:** The cross-check module lowercases/trims the supplied market name and performs an exact lookup in `S24_ENGINE_MAP`. Names such as `1h_total`, `first_half_total`, `first_half`, `moneyline` and `spread` do not match the canonical keys and are silently skipped. This creates a contract mismatch with the rest of the page, which already recognizes several of these aliases. Whether a particular alias is currently returned by the Worker is not established, but the page-side failure for those inputs is confirmed.

- **Proof:** **Executed.** With a stored prediction `{market:"1h_total",side:"over",line:110.5}`, the production `whyForPick` returned an empty string for the H1 market. `S24_ENGINE_MAP["1h_total"]` is undefined, while the page's separate legacy normalizer explicitly maps `1h_total` and `first_half_total`.

- **Damage to the engine:** Any valid Scores24 prediction using a supported alias rather than the exact cross-check spelling disappears from its market note and is excluded from market-level grading.

- **Permanent fix:** Add one canonicalizer inside `bb-cross-check-module` and use it consistently in both `s24For` and `agreementStats` before looking up `S24_ENGINE_MAP`:

     ```js
     var S24_MARKET_ALIASES = {
       total: "ft_total", full_game_total: "ft_total", game_total: "ft_total", ft: "ft_total",
       "1h_total": "h1_total", first_half_total: "h1_total", first_half: "h1_total", h1: "h1_total", "1h": "h1_total",
       "2h_total": "h2_total", second_half_total: "h2_total", second_half: "h2_total", h2: "h2_total", "2h": "h2_total",
       "1q_total": "q1_total", "2q_total": "q2_total", "3q_total": "q3_total", "4q_total": "q4_total",
       first_half_team_total: "h1_team_total", "1h_team_total": "h1_team_total",
       spread: "handicap", point_spread: "handicap", hcp: "handicap",
       moneyline: "winner", money_line: "winner", ml: "winner", match_result: "winner"
     };
     function s24NormMarket(m) {
       var k = lc(m).replace(/[\\s-]+/g, "_");
       return S24_MARKET_ALIASES[k] || k;
     }
     ```

     Replace direct `lc(p.market)` lookups in the matching and grading paths with `s24NormMarket(p.market)`. Test canonical and alias spellings for FT/H1/H2/quarter totals, team totals, handicap and winner.

- **Improvement after the fix:** Equivalent market names will resolve consistently instead of being silently omitted from notes and grading.

---

Issue 54 :

**[Medium] [CONFIRMED BUG] Winner and handicap notes omit the selected team**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `sanePreds` at lines 54490–54499; `whyForPick` at lines 54661–54688, especially 54679–54687.

- **Why it's an issue:** `sanePreds` allows winner predictions with an empty `side` when `team` is populated, and handicap predictions with a populated `team` even when `side` is empty. The note builder then ignores `best.team`: winner notes use only `best.side`, and handicap notes use only `fmtLine(best.side,best.line)`. A prediction can therefore pass validation while the generated note omits which team was selected.

- **Proof:** **Executed.** The production module returned an empty selected-team label for a winner prediction with `{team:"home",side:""}` and for a handicap prediction with `{team:"home",side:"",line:-4.5}`. Both records passed the existing team validation.

- **Damage to the engine:** A winner note does not identify the selected team, and a handicap line without its team is ambiguous. This can mislead the user about which side the external prediction supports.

- **Permanent fix:** Resolve `best.team` to the fixture's home/away team name before constructing either label. Use one helper and replace the winner/handicap label branches with:

     ```js
     function s24TeamName(team, fi) {
       var t = lc(team);
       if (t === "home") return fi.home;
       if (t === "away") return fi.away;
       return String(team || "");
     }

     if (engineKey === "winner") {
       lbl = s24TeamName(best.team, fi) || String(best.side || "");
     } else if (engineKey === "handicap") {
       var handicapLine = num(best.line);
       lbl = (s24TeamName(best.team, fi) || String(best.side || "")) +
         (handicapLine != null ? " " + (handicapLine > 0 ? "+" : "") + handicapLine : "");
     } else {
       // Keep the existing totals/team-total label handling.
     }
     ```

     Test home and away winner selections and both positive and negative handicap lines with `side` empty and `team` populated. The note must name the correct team and preserve the handicap sign.

- **Improvement after the fix:** Winner notes will identify the chosen team, while handicap notes will identify both the chosen team and its signed line.

---

Issue 55 :

**[Medium] [CONFIRMED BUG] Team-total notes label the wrong team when Team A is away**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `fixtureInfo` at lines 54452–54466, especially `teamAIsHome` at line 54465; `engineTeamMarket` at lines 54657–54660; `whyForPick` at lines 54682–54685. The same label branch handles Q1 team totals and must also handle H1 team totals after Issue 52 is fixed.

- **Why it's an issue:** Market matching uses `teamAIsHome` to map the selected team to `team_a` or `team_b`. However, the label code then assumes every `_a` market belongs to `fi.home` and every `_b` market belongs to `fi.away`. That is false when Team A is the away team. The displayed note can therefore name the opposing team even though the underlying Scores24 line belongs to the other team.

- **Proof:** **Executed.** Test fixture: Philadelphia 76ers at home, Denver Nuggets away, Team A = Denver (`teamAIsHome:false`). An away-team total correctly matched `team_a`, but the production `whyForPick` label used Philadelphia 76ers for the Denver line.

- **Damage to the engine:** A valid team-total or Q1 team-total tip may be presented under the wrong team's name. This reverses the meaning of the external comparison and can lead the user to interpret the wrong team's total.

- **Permanent fix:** Derive the displayed team from both the engine market key and `fi.teamAIsHome`. Add this helper and use it in the team-market label branch:

     ```js
     function engineMarketTeamName(engineKey, fi) {
       var isA = /_a$/.test(engineKey);
       var isB = /_b$/.test(engineKey);
       if (!isA && !isB) return "";
       var isHome = isA ? !!fi.teamAIsHome : !fi.teamAIsHome;
       return isHome ? fi.home : fi.away;
     }
     ```

     Apply the correct market prefix (`1H ` for H1 team totals and `Q1 ` for Q1 team totals). Test Team A home/away crossed with Team A/Team B picks for full-game, H1 and Q1 team-total rows.

- **Improvement after the fix:** Team-total notes will identify the actual team associated with each engine market, regardless of Team A's home/away orientation.

---

Issue 56 :

**[Medium] [CONTRACT VIOLATION] Scores24 odds are displayed in pick notes and the Cross-check table**

**Disposition:** **USER-LOCKED UI REQUIREMENT — REMOVE ODDS DISPLAY, THEN LOCK**

**Fixing-model instruction:** Remove Scores24 odds from every visible Scores24 UI surface. Keep an odds field internally only if required for data compatibility. After tests prove no odds appear in notes, tables, tooltips or other visible UI, add `>> [AUDIT-LOCKED]` beside the UI rendering boundary and do not reintroduce odds without user approval.

**Exact locked note to add after the fix passes:**

```text
>> [AUDIT-LOCKED] USER-APPROVED UI REQUIREMENT: Scores24 odds must never be displayed in pick notes, the Cross-check table, tooltips, or any other visible UI. Stored odds may remain internal only where data compatibility requires them. Do not reintroduce visible odds or re-audit this design requirement unless the user explicitly authorises a change.
```

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `whyForPick` at line 54687 appends `best.odds` to each matching Scores24 note; `renderTab` at lines 54781–54786 creates an `Odds` table column and renders `p.odds`.

- **Why it's an issue:** The requested Scores24 comparison is intended to show the external selection and its market line, not its betting price. The current page exposes the Scores24 odds in two visible places: the per-pick explanation and the Cross-check fixture table. Formatting those odds to fewer decimal places would still display information the user does not want. The correct behavior is to omit the odds from the UI entirely.

- **Proof:** **Executed/source-confirmed.** The production note builder concatenates `best.odds` into the visible note, and the production table renderer explicitly creates an `Odds` column populated from `p.odds`. This also explains the previously reproduced long-decimal output.

- **Damage to the engine:** Scores24 prices are exposed in the interface despite not being part of the requested comparison. The user sees unnecessary price data alongside the selected market and line.

- **Permanent fix:** Remove odds from every Scores24 UI rendering path. In `whyForPick`, replace the note construction with `parts.push("Scores24 picked " + lbl);`. In `renderTab`, change the table headers from `['Scores24 pick', 'Line', 'Odds', 'Type']` to `['Scores24 pick', 'Line', 'Type']`, and remove the `<td>` that renders `p.odds`. Keep any stored odds field internal if required by existing data compatibility; do not render it in a note, table, tooltip or other Scores24 UI element. Test using a record that contains an odds value and assert that the generated pick note and Cross-check HTML contain no odds value and no `Odds` column, while market, line, team, type and settled W-L-P grading continue to work.

- **Improvement after the fix:** No Scores24 odds will be shown anywhere in the Cross-check interface or under individual picks; the user will see only the prediction, market line and relevant type/team information.

---

Issue 57 :

**[Low] [CONFIRMED BUG] Pick-level Scores24 notes silently hide fetch failures and unmatched markets**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `noteMiss` at lines 54547–54551; `refreshNotes` at lines 54509–54520, especially 54516–54519; `whyForPick` at lines 54661–54695, especially the early returns at 54667 and the missing Scores24-miss/unmatched-market branches; `buildPickExplanationDetails` at lines 35966–35997, especially 35988–35995. The Cross-check tab separately displays stored fetch-failure reasons at line 54787.

- **Why it's an issue:** When no stored match exists, `whyForPick` returns an empty string. When a Scores24 fetch fails, `noteMiss` stores the failure reason in `m.miss.scores24`, but `whyForPick` never reads it. When a successful payload contains predictions but none maps to the current engine market, no explanatory text is added. `refreshNotes` then hides the empty note with `display:none`. Consequently, an unavailable fetch, an empty source response and an unrecognized market can all appear identical to the user. The note is intentionally inside the expandable pick explanation; this defect persists after that section is expanded.

- **Proof:** **Executed.** With a stored fixture containing `miss.scores24.reason:"worker_timeout"` and no successful Scores24 prediction payload, the production `whyForPick` returned an empty string. `refreshNotes` sets the note element to `display:none` for that result. The same empty-string behavior occurs when a stored prediction uses an unsupported market alias.

- **Damage to the engine:** The user cannot distinguish “not fetched”, “Worker request failed”, “no tip published for this market” and “tip received but not recognized”. This makes it impossible to tell a genuine absence of a Scores24 tip from a failure in the page-side integration.

- **Permanent fix:** Make `whyForPick` return an explicit status for each cross-check state: return `Scores24: not fetched yet for this fixture` when there is no stored match; return `Scores24 unavailable: <reason>` when `m.miss.scores24` exists and no successful payload is stored; when a successful payload has no predictions, return `Scores24: no valid tips received for this fixture`; when predictions exist but none map to the current engine market, return `Scores24: no matching tip for this market`. Preserve the selected-pick note when a match exists, and do not hide these explicit statuses. Test pending, timeout, unavailable, empty-predictions, unmatched-market and matching-market states independently.

- **Improvement after the fix:** Every expanded pick explanation will distinguish a pending fetch, a failed fetch, an empty response, an unmatched market and a matching Scores24 tip.

---

Issue 58 :

**[Medium] [CONFIRMED BUG] Scores24 line display rounds valid quarter-point lines to the nearest half-point**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `fmtLine` at lines 54626–54631, especially line 54630; called by `whyForPick` at line 54682 and by the Cross-check fixture table at lines 54782–54785.

- **Why it's an issue:** `fmtLine` applies `Math.round(ln * 2) / 2`, forcing every displayed line to a multiple of 0.5. Valid quarter-point values such as `214.25` and `27.75` are changed to `214.5` and `28`. The visible market line no longer matches the prediction received from Scores24.

- **Proof:** **Executed.** A stored Scores24 prediction with line `214.25` was displayed by the production `whyForPick` as `Over 214.5`. The same rounding expression changes `27.75` to `28`.

- **Damage to the engine:** The user sees a different market line from the one published. Quarter-point totals/handicaps can be materially misrepresented, making the comparison with the engine's line inaccurate.

- **Permanent fix:** Preserve the source line to at most two decimal places without forcing it to a half-point. Replace the rounding expression in `fmtLine` with `Number(ln.toFixed(2))`, for example:

     ```js
     return sd + (ln != null ? " " + Number(ln.toFixed(2)) : "");
     ```

     Test `214.25`, `27.75`, `214.5`, `220` and `-4.25`; the displayed value must preserve the supplied line (up to two decimals). The Cross-check table must use the same corrected `fmtLine` helper.

- **Improvement after the fix:** Full-point, half-point and quarter-point lines will be displayed faithfully, so the Cross-check table and pick notes show the actual received line.

---

Issue 59 :

**[High] [CONFIRMED BUG] QX auto-filled quarter history loses event lineage, so the model rejects it while the trap gate accepts mixed competitions as clean**

**Disposition:** **FIX REQUIRED — VERIFY CURRENT SOURCE BEFORE EDITING**

**Fixing-model instruction:** Reconfirm the named function/path and the stated defect in the current source. If confirmed, implement the permanent fix described in the audit record below and run the stated regression tests. Preserve the stated proof level; do not claim an unexecuted test passed.

**Original technical audit and proposed correction:**

- **Location:** `Yes 2.txt` — `updateTeamUIFromStats` at lines 11213–11237 (especially competition ambiguity recording at 11226–11233) and its `bbQxFillQuarterInputs` call at 11290–11294; `bbQxFillQuarterInputs` at lines 47241–47261; `bbQxBoxGames` at lines 47185–47206; `bbQxModel` fallback at lines 4595–4608 and verified-lineage gate at 4635–4657; `bbQxTrapSample` at lines 5876–5891; `bbTrapSample` QX dispatch at line 24462; `applyBBMarketGate` at lines 24621–24648 and 24727–24747; live QX model caller at lines 39897–39913. These locations are not marked `[AUDIT-LOCKED]`.

- **Why it's an issue:** The fetched-history path stores up to five `overallGameRows5` observations per team. It can detect multiple competition IDs and set `p3HistoryIdentityStatus` to `AMBIGUOUS_COMPETITION`, but it does not remove or reject those rows before QX auto-fill. `bbQxFillQuarterInputs` then copies only numeric Q1–Q4 scored/allowed values into text inputs. `bbQxBoxGames` reconstructs numeric-only objects `{tot,G,t:0,own,allowed}`, losing the event record, provider namespace, fixture ID, timestamp, team keys and competition identity. This creates two contradictory consumers of the same fallback data. First, `bbQxModel` selects the arrays as the fetched-box fallback when the ID-based sample is missing/insufficient, then rejects every row because its downstream lineage check requires `game.rec`, matching namespace/team identity, exact competition, a positive pre-cutoff timestamp and a unique fixture ID. Second, when IDs are missing, `bbQxTrapSample` accepts the same arrays, sets `__bbMixedCompetition=false` unconditionally, and never applies its locally resolved `_fallbackComp`. `applyBBMarketGate` then consumes these unverified values for T1/T2/T3 direction-specific BLOCK decisions. The model therefore refuses the data while the live eligibility/trap gate treats them as valid, competition-pure history.

- **Proof:** **Executed.** E072 ran the exact production `bbQxFillQuarterInputs`, `bbQxParseBox`, `bbQxBoxGames` and `bbQxModel` functions with five event-history rows per team. Auto-fill and parsing succeeded, but the actual model returned `ok:false`, `quarterSource:"unavailable_unverified_event_lineage"` and `quarterLineage:{teamA:false,teamB:false,source:"fetched_box_arrays_without_event_ids"}`. E073 ran the exact production `bbQxFillQuarterInputs`, `bbQxBoxGames`, `bbQxTrapSample`, `bbTrapSample`, `bbSampleStats` and `applyBBMarketGate` functions with mixed `nba-main`/`eurocup` rows and unresolved team IDs. The trap sample returned ten Q1 values, marked `__bbMixedCompetition:false`; a controlled `OVER 50` pick was changed to `NO PLAY` by T1/T2/T3 BLOCK signals. Raw outputs: `calc_audit/E072-output.json` and `calc_audit/E073-output.json`; runners: `calc_audit/run_e072_qx_autofilled_history_fallback.js` and `calc_audit/run_e073_qx_trap_unverified_sample.js`; evidence summaries: `calc_audit/E072-evidence-summary.md` and `calc_audit/E073-evidence-summary.md`.

- **Damage to the engine:** In the quarter projection path, fetched quarter markets can be disabled when the model uses the lossy box fallback. In the trap path, mixed-competition or otherwise unverified observations can falsely trigger historical direction blocks and turn a live Q1–Q4/HQ/LQ selection into `NO PLAY`. The same fixture can therefore have its quarter projection rejected for lacking lineage while its market gate uses those same unverified scores to block a pick. This can both suppress eligible quarter markets and produce misleading trap explanations.

- **Permanent fix:** Replace the numeric-only QX fallback with one shared event-lineage-preserving resolver used by both `bbQxModel` and `bbQxTrapSample`. Resolve each auto-filled observation back to its canonical QX event record using the stable event ID/provider identity and selected team; convert only validated records through `bbQxGame(rec)`. Require exact selected competition and season, matching team/opponent identity, unique fixture ID, and an event timestamp strictly before the prediction cutoff. Derive `__bbMixedCompetition` from the validated records; never set it to `false` merely because the numeric input arrays contain no tags. If the resolver cannot prove the required lineage, return an unavailable sample so the quarter trap path adds only its existing informational “no historical trap sample” signal and does not apply T1/T2/T3 blocks from unverified values. Keep the existing `_qxRowsHaveVerifiedLineage` gate strict. Test the same five-row valid sample, mixed-competition rows, wrong-team rows, duplicate events, missing IDs, missing timestamps and post-cutoff rows through both the model and trap-gate paths.

- **Improvement after the fix:** QX projection and trap/market-integrity calculations will use the same competition-verified, event-identified quarter history. Valid fetched observations will be usable by both consumers; mixed, duplicated or unverifiable rows will neither masquerade as clean data nor cause false directional blocks.

---
