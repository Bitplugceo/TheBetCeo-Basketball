# CORRECTION MASTER — Sole Correction Specification

**Status:** Authoritative. Where this file conflicts with `Issues.md`, **this file governs** (notably Issue 3).
**Basis:** `Issues.md` (59 issues) + `AUDIT-VERIFICATION.md` v2 (source-level verification of every issue against current `main`) + the user's approved design decisions and product-safe directives.
**Engine files:** `index.html` (57,021 lines), `bb-fetch.js` (9,412 lines) at commit `f2b45fa`.

---

## 0. Rules binding every fixing model

1. **This file is the sole correction specification.** Do not independently reinterpret decisions, reopen locked designs, or substitute your own judgement for a decision recorded here.
2. **Re-find every function by name in the current repository before editing.** The `Yes 2.txt` line numbers in `Issues.md` are stale. The anchors in §4 were verified against `main` at `f2b45fa`; re-confirm each anchor immediately before its edit.
3. **Preserve proof levels.** Never claim an unexecuted test passed; never invent function names, markers, results or data. The verification in `AUDIT-VERIFICATION.md` is source-level; no runtime proof exists for any issue yet.
4. **Never modify existing `[AUDIT-LOCKED]` markers** from prior fix rounds. Known markers that must survive untouched: `[AUDIT-LOCKED #3]` (margin-shift block, ~index.html:5011), `#22` (`bb710GateRowsFromGames`), `#24` (manual validator), `#34` (Edge Lab `loadEvent`), `#70`, `#72`, `#79` (H2 branch reconciliation in the H1 H2H area), `#112`. Search the source for all current markers before starting and treat every one as immovable.
5. **Baseline protections:** the 6 pre-existing jsdom suite failures must stay byte-identical; zero automatic page reloads; parley behaviour untouched beyond the performance commit (`a18838b`).
6. **One concern per commit.** Commit straight to `main`. Never open a PR.
7. For Issues **47 and 50**, capture and verify a real provider payload before changing routes or parsing. For Issues **48, 49 and 51**, provider-verified identifiers are required — never invent UTIDs, SIDs or mappings.

## 1. Evidence levels

| Label | Meaning |
|---|---|
| Source-confirmed | Implementation and claimed logic located in current source |
| Runtime-confirmed | An executed test reproduced the defect |
| Partially confirmed | Condition exists; claimed live impact is narrower |
| Payload-dependent | Code issue real; real provider data still required |
| Locked design | Intentional behaviour; preserve |
| Correct-then-lock | Approved design contradicts source; correct source, then lock |

No issue is Runtime-confirmed yet. Tests required in §4 are what convert findings to runtime-proof.

## 2. User-approved design decisions (authoritative)

| Issue | Disposition | Decision |
|---:|---|---|
| 1 | **LOCK ONLY** | Preserve regulation-only predictions even though the bookmaker line includes OT. Add the locked note. No prediction-model change. |
| 3 | **CORRECT THEN LOCK** | Enforce the approved last-five, **equal-weight, no-recency-decay, no highest/lowest trimming** rule. Where the source deviates, correct it first, then add the locked note. *(This supersedes Issues.md's Issue 3 wording.)* |
| 4 | **CHANGE + LOCK** | Q4/HQ/LQ wait for official game finality, including OT. Never add OT points to the quarter scores. |
| 9 | **CHANGE + LOCK** | H2 waits for official game finality, including OT. H2 actual stays regulation-only (validated H2 periods). |
| 56 | **REMOVE + LOCK** | Remove Scores24 odds from all visible notes/tables/tooltips; retain internal data only. |
| 23 | **PRODUCT-SAFE APPROACH** | Do NOT make quarter bundles require independently validated policies (that would disable all quarter markets — no validated policies exist today: `bbPaceAuditSelfDerivedPeriodReconciliation` 33451 returns `eligible:true, validated:false` as the only eligibility path). Preserve self-derived availability; label it; derive conservatism from measured data, not invented margins. |
| 29 | **MEASURE FIRST** | Distinguish `BLOCK` / `UNVERIFIED` / `NOT_RUN` before any rejection logic. Never blanket-reject `UNVERIFIED` without a measured occurrence rate. |

## 3. Correction stages (execute in this order)

| Stage | Work |
|---:|---|
| 1 | Correct Issue 3's recent-form implementation to the approved equal-weight rule; annotate Issues 1 and 3 with their locked notes |
| 2 | Fix Issues 4 and 9 across **all** capture/settle/learn pathways (including the learner's early-actual capture); remove visible Scores24 odds (Issue 56) |
| 3 | Resolve Issues 23 and 29 using the product-safe approaches in §2 (measure before blocking) |
| 4 | Correct Issues 8, 21, 24 and 25 as **one coordinated simulation package** (see §4 notes) |
| 5 | Fix the remaining Source-confirmed issues, prioritising High severity |
| 6 | Verify Issues 47 and 50 against real provider payloads before changing routes or parsing |
| 7 | Address provider-route and identifier work in Issues 48, 49 and 51 |
| 8 | Full regression checks; verify every new locked note is present and every pre-existing marker untouched; verify the 6 baseline failures are byte-identical |

---

## 4. Per-issue correction specifications

Anchors are current-source coordinates verified at `f2b45fa` (index.html unless prefixed `F:` = bb-fetch.js). Re-confirm each by name before editing.

### Issue 1 — Regulation-only predictions vs OT-inclusive lines
**Evidence:** Locked design. **Anchor:** simulation boundary (`bbApplyUnifiedSimulationToPick` region ~5204 in Yes 2.txt coordinates; re-find by name).
**Action:** annotate only. Insert the locked note below at the nearest central simulation/model boundary so the rule is visible before probabilities are generated. No code change.
**Locked note:**
```text
>> [AUDIT-LOCKED] USER-APPROVED DESIGN: The basketball prediction model is regulation-only. Use regulation scores and regulation-only simulation samples for predictions and probabilities, even when the supplied full-game market line includes overtime. Never add OT points or OT simulation samples to this model calculation. This difference is intentional. Do not re-audit, reinterpret, or change it unless the user explicitly authorises a change.
```

### Issue 2 — Retrospective candidate Brier / push handling
**Evidence:** Source-confirmed (Brier 15198-15201; candidate push path 15094-15103).
**Fix:** represent win/loss/push throughout the candidate-scoring path. For ROI delta, use an explicit three-outcome candidate/baseline payoff table: a candidate push = zero return, compared against the actual baseline return (the current delta table at 15090-15103 gives push-vs-baseline-loss delta 0 — correct it to the one-unit improvement). For Brier, use a push-aware probability score (multiclass or decisive-conditional `P(win)/(1-P(push))`); never recode a push as a loss. Tests: exact integer-line, half-line and split-line pushes; win/loss/push cross-product deltas.

### Issue 3 — Recent-form weighting — CORRECT THEN LOCK
**Evidence:** Source-confirmed deviation capability; default already equal weight.
**Verified state:** `recencyDecay` tunable default `1.0` with learner authority to lower it to `0.75` (12736-12744); `bbResolveRecencyWeights` (18204-18213) honours a custom 5-value weight vector from locked configs (described at 12734) and derives exponential decay weights otherwise; `bbRecencyWeightedMean` (25013) applies them. No highest/lowest trimming found.
**Fix:** make equal weights unconditional: (a) clamp/fix `recencyDecay` to `1.0` and remove the learner's authority to lower it (delete or neutralize the `[0.75, 1.0)` authority in the tunable bounds and any learner write path), (b) reject custom 5-value weight vectors so `bbResolveRecencyWeights` always returns `[1,1,1,1,1]`, (c) confirm no trimming path exists. Keep the last-five valid-game sample unchanged. Update the description strings at 12734/12744 and the label at 25297/36844 accordingly.
**Locked note (replaces Issues.md's note):**
```text
>> [AUDIT-LOCKED] USER-APPROVED DESIGN: The recent-form projection sample is the last five valid games with equal per-game weights. Recency decay is disabled: recencyDecay is fixed at 1.0, and neither the learner nor any locked config may lower it or supply unequal per-game weight vectors. Highest/lowest trimming is not used. Do not re-audit or change this weighting rule without explicit user approval.
```
**Tests:** default resolution returns `[1,1,1,1,1]`; a stored lowered `recencyDecay` is ignored; a supplied custom vector is ignored; projection equals the arithmetic mean of the newest five valid games.

### Issue 4 — Q4/HQ/LQ settlement timing — CHANGE + LOCK
**Evidence:** Partially confirmed (predicate 30537 completes q4/hq/lq at `p > regP`; premature settlement mostly blocked by `bbSettleGate` + `isPeriodAutoSettleMarket`; live gap = learner `bbALEarlyActual` 48785).
**Fix:** implement at the **final-settlement gates** (`bbSettleGate` ~30801, `_settleTrackedPickFromCompetitionCore`, and the learner's early-actual capture), **not** in the shared `isPickPeriodComplete` (30510) which also feeds the legitimate H1 partial-settlement path (30745). Q4/HQ/LQ become final-settleable only when the event is explicitly final and an official final score is available; OT start is not final. Preserve each market's existing verified quarter-score scope — never add OT points to Q4.
**Tests:** (1) Q4 ends, event in-progress → pending; (2) OT begins → pending; (3) multiple OT → pending; (4) official final → settle once from correct quarter data; (5) missing/inconsistent final status or score → pending; (6) Q4/HQ/LQ never use the full-game final score as the quarter actual; (7) learner early-actual capture no longer records these markets pre-final.
**Locked note (verbatim from Issues.md):**
```text
>> [AUDIT-LOCKED] USER-APPROVED SETTLEMENT DESIGN: Q4, highest-quarter and lowest-quarter markets must wait for the official final game result, including when overtime occurs. Do not settle at Q4 end or OT start. Once final, use each market's existing verified quarter-score scope; do not add overtime points to Q4 unless the user explicitly changes that market definition. Do not re-audit or change this timing rule without user approval.
```

### Issue 5 — Signal learner drops competition/season identity
**Evidence:** Source-confirmed.
**Fix:** add competition ID and season ID to the stored row identity, grouping key, minimum-sample gate and lookup key. Broader fallback only via an explicit validated hierarchy with separate sample thresholds and recorded scope metadata; never silently fall back from an unverified competition to a global bucket. Tests: same league/season across competitions; distinct seasons; fallback threshold behaviour.

### Issue 6 — Forecast-error profile omits season
**Evidence:** Source-confirmed (call contract 941-956, no season argument).
**Fix:** add season identity end-to-end: batch snapshot, persisted rows, profile function arguments, cache key, selection filters. Missing/ambiguous season → ineligible for season-specific calibration. Tests: two seasons, same league+competition, never share cached profile rows.

### Issue 7 — Future games leak into historical venue adjustments
**Evidence:** Source-confirmed (venue selector lacks the cutoff the overall sample applies).
**Fix:** apply the same strict availability cutoff to every venue candidate before last-five selection, for home/away FT, H1, H2 and quarter-specific venue arrays. Prefer provider result-availability timestamps; otherwise the existing conservative estimate. Missing/invalid cutoff → no venue-form adjustment. Assert every venue row ID is a subset of the permitted as-of universe. Tests: the E045 scenario shape (pre-cutoff overall sample, post-cutoff venue rows must be excluded; `formAdj` unchanged vs control).

### Issue 8 — Per-market bias/SD break additive identities
**Evidence:** Partially confirmed (per-market retrieval real; downstream spans untraced end-to-end).
**Fix:** implement inside the Stage 4 coordinated simulation package. Team-level forecast-error corrections apply to team scores; FT derives from corrected team scores; periods/quarters derive through constrained allocation so identities hold; market-level residual variance is estimated but never applied as an independent additive bias that violates identities. Add automated identity assertions for every simulation row and final projection. **Constraint:** the `[AUDIT-LOCKED #3]` margin-shift block (~5011) is immovable; design around it.

### Issue 9 — H2 settlement timing — CHANGE + LOCK
**Evidence:** Partially confirmed (predicate 30535-30537 completes H2 at `p > regP`; gates mostly hold; learner early-actual capture is the live gap).
**Fix:** same architecture as Issue 4 — hold at the final-settlement gates and the learner capture, not the shared predicate. H2 actual remains the regulation second-half score (validated H2 periods, e.g. Q3+Q4 in four-period competitions). Never add OT points; never silently fall back to the full-game or OT-inclusive score.
**Tests:** (1) regulation ends, live → pending; (2) OT → pending; (3) multiple OT → pending; (4) final → settle from regulation H2 only; (5) two-period and four-period formats; (6) missing/inconsistent period scores → pending; (7) OT points never enter the H2 actual.
**Locked note (verbatim from Issues.md):**
```text
>> [AUDIT-LOCKED] USER-APPROVED SETTLEMENT DESIGN: H2 markets must wait for the official final game result, including when overtime occurs. H2 actual scoring remains the regulation second-half score only; never add overtime points to H2. Do not settle at regulation end or OT start. Do not re-audit or change this timing/scoring boundary without user approval.
```

### Issue 10 — Empty threshold coerced to zero
**Evidence:** Source-confirmed (22949).
**Fix:** validate the raw value before conversion: reject `null`, `undefined`, empty and whitespace-only strings; accept only an explicitly supplied finite number inside the approved range. Require the validated marker and current policy fingerprint at every consumer. Tests: empty/whitespace/null → rejected; 0 explicitly supplied → accepted; in-range/out-of-range values.

### Issue 11 — Schedule-strength uses current standings
**Evidence:** Source-confirmed (`window._espnStandingsCache` read at 18220-18229).
**Fix:** store dated standings snapshots; select the latest snapshot strictly before the prediction cutoff; pass the same cutoff through every schedule-strength calculation. No valid snapshot → disable the weighting and record the reason; never fall back to current standings in replay. Tests: replay with post-cutoff standings excluded; missing snapshot → neutral weights + reason.

### Issue 12 — P10 apply uses current clock
**Evidence:** Source-confirmed (55754).
**Fix:** pass the fixture's immutable prediction timestamp into the P10 apply function; use it for every lookup, training cutoff and cache key. Replay with a missing timestamp → reject, never substitute `Date.now()`. Tests: post-cutoff correction never applied.

### Issue 13 — P10 key omits season; unqualified fallbacks
**Evidence:** Source-confirmed (55719-55723, 55747-55752).
**Fix:** include normalized competition ID and season ID in the P10 exact key, stored rows, filters and cache identity. Explicit minimum evidence threshold per fallback level; label the applied scope; never auto-apply a league/global correction where competition scope is unverified. Tests: exact/league/global scoping.

### Issue 14 — Candidate push vs baseline loss delta
**Evidence:** Source-confirmed (15090-15103).
**Fix:** covered by Issue 2's three-outcome payoff table (same code area). Push = zero return, not a loss; candidate push vs baseline loss must yield the one-unit improvement. Tests: win/loss/push cross-product deltas.

### Issue 15 — Venue/neutral metadata dropped
**Evidence:** Source-confirmed (27895-27931; snapshot delete 38133; HCA helper 36768 has no neutral branch).
**Fix:** carry venue ID, venue designation and explicit neutral-site flag from fixture retrieval through normalized fixture metadata and all projection contexts. Verified neutral site → zero home-court advantage. Absent metadata → fail closed or a documented unknown-venue policy (choose fail-closed: no HCA). Tests: home/away/neutral/unknown.

### Issue 16 — Canary pooled break-even from mean implied probability
**Evidence:** Source-confirmed.
**Fix:** compute pooled break-even from actual settled stake/odds records using the same return definition as the measured canary result; aggregate per-bet expected units when stakes are equal. Tests: mixed price sets with different frequencies and stakes.

### Issue 17 — Exposure turns zero-Kelly skips into one-unit risk
**Evidence:** Source-confirmed (54199-54208: `x.final > 0 ? x.final : st.s.unit`).
**Fix:** use the actual final stake; exclude zero-stake/NO PLAY entries from financial exposure (optionally report them separately as un-staked recommendations). Never substitute the configured unit. Tests: zero-stake entries excluded; exposure agrees with the stake table.

### Issue 18 — Auto-pause floors BE at 50%
**Evidence:** Source-confirmed (53456-53459: `Math.max(0.5, be)`).
**Fix:** compute break-even from each settled pick's actual odds and stake; no 50% floor unless the scope is explicitly even-money. Keep a sensible numeric guard against division blowups without reintroducing a floor. Tests: price-aware benchmark vs observed result; high-odds and low-odds scopes.

### Issue 19 — Calibration outcome-space mismatch
**Evidence:** Source-confirmed (53581).
**Fix:** one consistent outcome space: three-outcome (win/push/loss) vs three-outcome observations, or decisive-conditional `P(win)/(1-P(push))` vs decisive-only win rate. Keep denominator and sample count explicit. Tests: push-heavy samples; calibration monotonicity preserved.

### Issue 20 — Push rows contaminate decisive-price BE (Edge Lab pause path)
**Evidence:** Source-confirmed, path-scoped (53457/53459-53463/53465). **Constraint:** the margin-learner path (~49815) is internally consistent — do not touch it.
**Fix:** in the Edge Lab pause path only, separate decisive outcomes from pushes: win-rate tests use decisive wins / decisive decisions with a matching decisive break-even; ROI tests include pushes as zero-return outcomes against actual stakes. Same metric for pause and recovery. Tests: push-accumulating scopes; pause/recovery symmetry.

### Issue 21 — Winner/handicap margins inconsistent with simulated scores
**Evidence:** Source-confirmed. **Stage 4 package; sequencing condition.**
**Fix:** use the canonical paired score margin `fullA - fullB` for winner, handicap and same-game winner/total calculations. Any validated calibration layer must preserve the relationship to the simulated score pair or explicitly model a documented shared residual. Remove the independent margin draws and correct the `marginIsScoreConsistent` metadata to be truthful. **After unifying, run calibration and regression checks before treating winner/handicap probabilities as trustworthy — historical grades were implicitly tuned under the old draws.** Tests: score sign, handicap line, and same-game joint outcomes on identical simulation rows.

### Issue 22 — Stale `blowoutGap` in final thresholds
**Evidence:** Source-confirmed (39883 from 36978; reused 40700-40772; team_a/team_b path recomputes inline ~40235 — leave that path alone).
**Fix:** recalculate the gap from final team projections immediately before final threshold/confidence evaluation; prefer deriving it at each final gate over storing a stale mutable field. Tests: corrections that increase, decrease and reverse the projected margin.

### Issue 23 — Unvalidated quarter bundles — PRODUCT-SAFE APPROACH (amended)
**Evidence:** Source-confirmed (33451: `eligible:true, validated:false` is the only eligibility path).
**Do NOT implement Issues.md's fix as written** — requiring independently validated policies would disable all quarter markets (no validated policies exist).
**Fix instead:** (a) preserve self-derived quarter availability; (b) stamp affected picks/projections with an explicit self-derived marker (visible in provenance/diagnostics, not presented as independently validated); (c) derive a conservative uncertainty treatment from measured self-derived-vs-actual error data in the engine's own settled ledger — do not invent an arbitrary margin; (d) tighten and enforce the 15% disagreement band and fail closed on band breach or contradictory inputs; (e) reject genuinely invalid/contradictory inputs as Issues.md requires. Tests: band breach → ineligible; contradiction → ineligible; valid self-derived → eligible + labelled; measured-margin derivation is deterministic from the ledger.

### Issue 24 — H1+H2 ≠ FT in two-period simulations — AMENDED ALLOCATION
**Evidence:** Source-confirmed.
**Fix (Stage 4 package):** generate regulation FT/team scores first, then allocate to H1/H2 **per row with a stochastic split**: draw the split fraction from a calibrated distribution — mean from the half-specific models, SD from the engine's empirical H1-share volatility (`getEmpiricalH1VolatilityScale`, 37360, re-scoped per Issue 31) — then enforce `H1 + H2 = FT` exactly per team per row. **Do not use a deterministic proportional split** (it collapses H1 variance and overconfident half probabilities). The two-period branch must not bypass the reconciliation invariant used elsewhere. Tests: per-row identity on every draw (not sample means); H1 total SD within a calibrated tolerance of the empirical target.

### Issue 25 — H2 omits its HCA share
**Evidence:** Source-confirmed.
**Fix (Stage 4 package):** apply the remaining H2 home-court allocation at scale 0.5 before injury scaling, or derive H2 = FT − H1 after both carry their allocations — one explicit rule, consistently. Preserve neutral-site handling (with Issue 15's neutral flag). Assert H1+H2 equals FT per team after all additive adjustments. Tests: FT +2 / H1 +1 / H2 +1 shape; neutral fixture → zero everywhere.

### Issue 26 — Q1 team correction halved
**Evidence:** Source-confirmed (40179, 40182, 5098, 40183).
**Fix:** keep the team-specific Q1 correction separate from the total-quarter correction while enforcing the H1 sum constraint: Team A Q1/Q2 redistribution `q1TotalDelta/2 + q1TeamADelta` and its opposite for Q2; Team B likewise with `q1TeamBDelta`. Do not center the team-specific delta a second time. Apply the same split to the output projection and simulation share path. Tests: isolated positive/negative A and B corrections; total-only; combined.

### Issue 27 — Complete P1 bundle disables quarter markets
**Evidence:** Source-confirmed.
**Fix:** separate "Q1 projection exceeds an available H1 anchor" from "no independent half anchor exists" (do not assign the former when `h1BaseA/B` are non-finite). With a complete validated P1 bundle and no independent H1/H2 projections, derive per-team half anchors from P1 rows (`H1_A = Q1_A + Q2_A`, etc.) and feed them into the no-independent-half branch, conserving FT and respecting P1 shares. Keep the existing reconciliation check when H1/H2 projections exist. Incomplete/invalid P1 → fail closed. Tests: the five bundle/anchor combinations; per-row quarter sums reconcile.

### Issue 28 — Schedule-strength rows not event-aligned
**Evidence:** Source-confirmed.
**Fix:** apply schedule-strength weights only when every selected score carries an explicit event key and opponent metadata comes from that exact selected event row. FT matches selected `overallGameRows5`; H1 uses the corresponding `h1GameRows5`. Manual history without event identity → neutral unit weights + `SCHEDULE_STRENGTH_SKIPPED_UNALIGNED_HISTORY`. Tests: unrelated/reversed rows; H1 vs FT event-ID mismatch; aligned rows; unequal lengths; weight zero; invariance to unrelated row changes.

### Issue 29 — Integrity-gate exception leaves pick actionable — MEASURE FIRST (amended)
**Evidence:** Source-confirmed.
**Fix:** first distinguish three states on `marketIntegrity.status`: `BLOCK` (check ran, pick must not proceed), `UNVERIFIED` (could not establish validity), `NOT_RUN` (check never executed). **Measure the occurrence rate of each among currently actionable picks before implementing any rejection.** Then: make the `applyBBMarketGate` catch fail closed (`forcePickNoPlayWithNote` — exists at 24075 — with an integrity-failure reason, `status="BLOCK"`, `lockRestricted=true`, eligibility/EV/confidence cleared, regrading cannot restore). Central invariant before `selectLock`: reject actionable picks with mandatory status `BLOCK`; reject `UNVERIFIED` **only** where the check was expected to run for that market and did not/failed — `NOT_RUN` for markets where the check is not applicable must not block. Record the measurement and the threshold decision in the commit message. Tests: each of the three states; catch-path fail-closed; invariant; regrading cannot restore.

### Issue 30 — Auto-pause stale scope cache
**Evidence:** Source-confirmed.
**Fix:** make the scope-cache signature depend on actual settled ledger state (stable fingerprint per eligible batch/event: market key, decision/gate class, side, result, `settledAt`, odds, scope fields). On signature change from settlement, synchronously recompute the scope map before the live gate evaluates, or mark `REFRESH_PENDING` and block the affected pick from unpaused treatment. Expose an Edge Lab cache invalidation and call it from `bbALSettleFromCompetition`. Tests: in-place settlement within an existing batch invalidates; paused/recovered scopes behave on current data.

### Issue 31 — H1 volatility pools competitions/seasons
**Evidence:** Source-confirmed (37360).
**Fix:** pass the fixture's exact `competitionId`/`seasonId` from `_ctxRoot.fixtureMeta` through `compute1HProjection` into `getMarketVolLimit` and `getEmpiricalH1VolatilityScale`; filter residual rows by normalized league + exact competition + exact season; build pair keys from composite identity (competition, season, event ID) — never provider-local event ID alone; key the cache by that scope; include competition/season in pick-signature tokens. Unavailable identity or insufficient exact-scope sample → retain the documented prior. Tests: same IDs across competitions/seasons; distinct IDs; cache invalidation on scope change; downstream invariance to unrelated rows.

### Issue 32 — Replay accepts future-validated data/policies
**Evidence:** Source-confirmed.
**Fix:** resolve one authoritative prediction-as-of timestamp per fixture and pass it into `bbPaceAuditAcceptStoredPolicy`, `bbPaceAuditValidateConsistencyPolicy`, `bbPaceAuditValidateContextAdjustmentPolicy`, `bbPaceAuditResolveCompetitionEfficiencyBaseline` and `bbPaceAuditValidatePeriodReconciliationPolicy`. Require `validatedAt <= predictionAsOf < expiresAt`; include the cutoff in policy cache keys. Replay with unavailable cutoff → reject externally validated policies, never substitute `Date.now()`. Tests: future-validated policy rejected in replay; live unchanged.

### Issue 33 — Period settlement vs final scoreboard
**Evidence:** Source-confirmed (30801/30832/30834-30838/30821-30829; `bbQxIsKey` 4451).
**Fix:** one shared final-period reconciliation validator before final settlement of H1, H1 team totals, Q1 team totals and H2: equal home/away line-score lengths, non-negative safe integers; no-OT final → regulation period scores sum exactly to the official final per side; OT rows present → regulation tied and all additional period scores reconcile exactly. Apply to two- and four-period competitions. Legitimate non-final H1 partial settlement keeps its existing path (do not use the exception for final settlement). Missing periods or unestablishable regulation/OT split → leave pending. Tests: reconciling and contradicting feeds; OT structures; both formats.

### Issue 34 — As-of H2H ignores validated cache
**Evidence:** Source-confirmed (37523-37525; `bbValidatedH2HFallback` 37478 exists).
**Fix:** in `getMassacreH2HSeries`, when the scoped `context.h2hGames` list is empty, route FT/H1 through `bbValidatedH2HFallback` before returning in as-of mode; the fallback must apply the resolved prediction cutoff, current-fixture exclusion, league/competition scope and verified-team-pair requirements. Do not read typed display boxes as a substitute. Tests: cache-only as-of FT/H1; empty caches; stale/future rows; current-fixture exclusion; wrong-competition rows; positive control.

### Issue 35 — H2 history mixed-competition acceptance
**Evidence:** Source-confirmed (11022, 10814, 37718, 11316).
**Fix:** build H2 history from a competition-scoped canonical row selector: resolve the target competition ID from the active fixture and provider mapping; require exact competition + season + team ID + completed + unique event ID + regulation verification + prediction cutoff on every row, in both `bbRecentSecondHalfSeries` and the automatic prefill. Unidentifiable target competition or `AMBIGUOUS_COMPETITION` history → H2 arrays unavailable; no five-game validity inferred from mixed rows. Tests: missing tournament ID with mixed cups/leagues; exact match; same competition across seasons; duplicate event IDs; fewer than five exact-scope games.

### Issue 36 — Persisted H2 rows rejected by NCAA fallback
**Evidence:** Source-confirmed (37637-37651 vs 37685; empty-array masking).
**Fix:** make persistence and selection contracts identical: either persist the full validated fallback schema (`teamId`, `competitionId`, `seasonId`, `provider`, `completed`, verification status, H2 components, H1/FT reconciliation fields) or explicitly recognize and validate the persisted row shape from its stored fields. Select the first **non-empty valid** array among `h2GameRows5`, `h2GameRows`, `h2RecentGameRows5` — an empty array must not mask later sources. Distinguish absent/null/blank H2 from explicit numeric zero; derive missing H2 only from validated regulation and H1 values, then verify the identity; preserve genuine zeros. Tests: exact persistence recovery; empty preferred + populated fallback; invalid preferred + valid lower-priority; all empty; zero-H2 preservation.

### Issue 37 — Zero OT score validation
**Evidence:** Source-confirmed.
**Fix:** remove the blanket `gap === 0 && otGame` rejection in both `bbRegScore` branches, preserving per-team checks. Numeric per-team OT value is compared with `final - regulation` even when zero (`> 0` is not a presence test). Gap zero → accept a zero-OT team; gap positive → require the per-team OT value or verified extra-period scores to reconcile. Reject negative gaps and non-reconciling sums. Tests: scoreless OT side with `normaltime`; period-sum fallback; both teams scoring; multiple OT; explicit zero OT with positive gap; inconsistent positive OT.

### Issue 38 — Partial duplicate stats rows → false conflict
**Evidence:** Source-confirmed (33230-33233, 33252, 33273).
**Fix:** conflict only when both rows contain independently valid finite values for the same metric differing beyond tolerance. Merge field-by-field after exact event/team/opponent/competition/season identity checks; a missing metric is incomplete evidence, not a contradiction; the richer validated period-metrics object must not be overwritten by a partial one. Tests: complete+partial, complementary, identical, genuinely conflicting, missing/null/invalid metrics across FT/H1/H2/Q1–Q4.

### Issue 39 — Quarter-history key omits provider/competition
**Evidence:** Source-confirmed (~5727 vs 5725).
**Fix:** build the stored game key from a canonical tuple: provider/source, verified competition ID, provider-local event ID (defined fallback when competition identity unavailable); provider-specific team namespaces consistent with the key. Cross-provider copies of one real fixture merge only through explicit canonical-fixture reconciliation (teams, start time, competition, score/period consistency). Report a replacement as an update, not zero added. Tests: equal IDs across providers/competitions; same fixture across sources; different IDs; explicit `keyPrefix`.

### Issue 40 — H1 H2H history accepts contradicting half scores
**Evidence:** Source-confirmed (37594-37605). **Constraint:** the H2 branch's `[AUDIT-LOCKED #79]` reconciliation is immovable.
**Fix:** four-period competitions: when Q1, Q2 and H1 are all present, require integer non-negative H1 and exact `H1 = Q1 + Q2` per team, plus quarter-to-regulation/final reconciliation under verified OT rules. Non-four-quarter formats use their verified period structure. Quarantine inconsistent rows with a reason; never mark competition-verified. Tests: mismatched H1; fractional H1; missing quarters; valid four-quarter; two-period; OT-inclusive finals.

### Issue 41 — Quarter H2H accepts malformed/contradicting scores
**Evidence:** Source-confirmed (1896-1899, 1968-1979, 1980-1992).
**Fix:** one shared four-period H2H score validator before selected games are marked verified or used in quarter H2H boxes: exactly four present, non-negative safe-integer scores per team; reject `null`/blank/booleans/fractions before conversion; reconcile four-quarter sums to verified regulation/full-time under known OT rules; OT rows reconcile to the official final. Use the same validated row set for `bb710GateRowsFromGames`, `bb710H2H` and `bbApplyAutoH2HToBoxes`. Tests: null/blank/zero/fractions; under/over-summed; overtime; valid two-period.

### Issue 42 — Manual H2 settlement accepts malformed scores
**Evidence:** Source-confirmed (29944/29950/29953, 30142/~30176).
**Fix:** add `h2` to the numeric single-score market validator; every win/loss/push over/under market requires a finite, non-negative safe-integer actual before line comparison; reject unparseable values for all statuses, not just push. Re-run the same shared validator inside `applyManualSettlementToTrackedPick` immediately before recording manual W/L/P. Tests: integer/zero/null/blank/malformed/decimal; score-line outcome disagreement for H2, H1, FT, quarters, team totals, handicap, winner.

### Issue 43 — Unix-second H2H timestamps dropped from the 2024+ window
**Evidence:** Source-confirmed (31970-31977; poolFrom comparison in `selectAutoH2HWindow`).
**Fix:** normalize units in `h2hGameTimeMs`: a numeric value `< 1e11` is seconds → `× 1000` before returning; otherwise keep the existing behaviour (strings via `Date.parse`; the shared parser `bbParseEventTimeMs`, 35598, may be used — either implementation is acceptable, pick one and use it consistently). Tests: seconds-based and ms-based timestamps; string dates; the 2024+ pool inclusion for seconds-based events.

### Issue 44 — As-of H2H cache rows unused (same code as 34)
**Evidence:** Source-confirmed (37523-37525).
**Fix:** covered by Issue 34 — one fix addresses both; verify both scenarios in its tests.

### Issue 45 — Incrowd partial-season failures dropped
**Evidence:** Source-confirmed (F:5302-5370).
**Fix:** preserve the computed season-failure report in the final Euro context (carry `_failedSeasons`/`__report.failed`/`bbIncomplete` into the returned H2H attachment and final context). Re-find by name; the Yes 2.txt snippet's line numbers are stale. Tests: one failed season request → completeness gate blocks; clean season → no block.

### Issue 46 — ESPN/Sportradar H2H incomplete markers erased
**Evidence:** Source-confirmed (F:~9315; index 32277; F:2817; F:~5766).
**Fix:** capture the current incomplete-history value immediately before each provider context replacement (`fetchESPNCore`, `fetchSportradarCore`, Euro final rebuild) and explicitly carry it into the replacement object (`h2hIncomplete: _h2hIncomplete`). Do not change the locked main-engine helper. Tests: failed ESPN schedule; failed ESPN summary; Sportradar head-to-head failure; season-coverage failure; clean controls — flag survives partial assembly and both live H2H gates block; clean → null/absent, no block.

### Issue 47 — Incrowd fixture discovery rejects `local`/`road` — PAYLOAD FIRST
**Evidence:** Payload-dependent (F:5533 vs F:5541 inconsistency verified in code).
**Action:** capture one real Incrowd E2026/U2026 game JSON first. If it contains `local`/`road` records, change the eligibility predicate to `!!((g.home || g.local) && (g.away || g.road))`. If the live payload never uses those aliases, record that and close as no-live-impact. Do not change parsing blind.

### Issue 48 — 48 competitions with no auto H2H provider route
**Evidence:** Source-confirmed (18329; options at 9033/9053/9216/9261/9268-9269/9311; F:8878 hard exit).
**Fix (Stage 7, implementation work):** add a verified provider mapping per named key to the central history-provider registry, routing to provider-specific season resolver, fixture/history loader, event normalizer and H2H builder — canonical competition identifier and season-discovery rule included; never guess IDs or reuse a nearby league's route. Retain `unknown` as deliberately manual-only and state it in the UI. Before enabling a league, run an integration acceptance test against real data: one completed fixture, both sides' matching history, validated competition identity, non-empty correctly scoped H2H. May alternatively remove/clearly mark unsupported leagues — user decision per league.

### Issue 49 — FIBA Asia CC / Oceania stopped before any request
**Evidence:** Source-confirmed (F:7825; F:7275).
**Fix (Stage 7):** replace the ambiguous UT/SID configuration with provider-verified canonical competition and season identifiers; validate that each key resolves to exactly one canonical identity. If Sportradar confirms both keys are one canonical competition, model as a single competition with explicit display aliases; never invent a second identifier. Tests: each dropdown choice independently; request uses the verified identifier; only that competition's events returned.

### Issue 50 — EuroLeague played-game detection aliases — PAYLOAD FIRST
**Evidence:** Payload-dependent (F:4176-4197 verified in code).
**Action:** capture a real EuroLeague game payload first. If `local`/`road` score records occur, normalize side records before the score fallback (`g?.home || g?.local`, `g?.away || g?.road`). Otherwise record and close as no-live-impact.

### Issue 51 — Eight Sportradar competitions cannot derive competition ID
**Evidence:** Source-confirmed (`srRegisteredUtidForSeason` ownership rules; all eight keys fail).
**Fix (Stage 7):** add an explicit per-season UTID crosswalk (`utBySid: { "<seasonId>": "<verifiedUtid>" }`) to each affected `SR_LEAGUES` specification, populated **only from verified Sportradar data** — never from a multi-UT list guess. `srRegisteredUtidForSeason` resolves the exact `seasonId` to exactly one verified UTID; ambiguous/unknown mappings stay excluded. Leave existing season-discovery/locked functions unchanged. Tests: every configured SID for all eight competitions, with and without explicit UTID in raw records.

### Issue 52 — 1H team totals missing from Scores24 mapping
**Evidence:** Source-confirmed (54770).
**Fix:** add `h1_team_total: "h1_team"` to `S24_ENGINE_MAP`; team branch accepts `ek === "team" || ek === "h1_team" || ek === "q1_team"`; derive the displayed team from the engine market key and `fi.teamAIsHome` (shared with Issue 55's helper). Tests: h1 team-total cross-check match, correct team label both orientations.

### Issue 53 — Cross-check discards supported aliases
**Evidence:** Source-confirmed (54785-54787).
**Fix:** one canonicalizer inside `bb-cross-check-module` used consistently by `s24For` and `agreementStats` before the `S24_ENGINE_MAP` lookup; alias table covers the engine's supported market keys (total/ft → ft_total family, quarter, half, team, handicap, winner aliases). Only canonicalize aliases the engine actually supports; unknown markets keep explicit "no matching tip" status (Issue 57). Tests: each alias resolves; unsupported alias → explicit status.

### Issue 54 — Winner/handicap notes omit the selected team
**Evidence:** Source-confirmed (54830).
**Fix:** resolve `best.team` to the fixture's home/away team name before constructing either label; one shared helper used by the winner and handicap label branches. Tests: home/away/unknown team cases; both markets.

### Issue 55 — Team-total notes label the wrong team when Team A is away
**Evidence:** Source-confirmed (54835 ignores `fi.teamAIsHome`).
**Fix:** derive the displayed team from the engine market key (`/_a$/`) **and** `fi.teamAIsHome`; shared helper with Issue 52. Tests: team A home and away; both orientations.

### Issue 56 — Scores24 odds displayed — REMOVE + LOCK
**Evidence:** Source-confirmed (54832; cross-check table ~54927-54930).
**Fix:** remove odds from every Scores24 UI rendering path. `whyForPick`: `"Scores24 picked " + lbl` (no `@odds`). `renderTab`: headers `['Scores24 pick', 'Line', 'Type']`, remove the odds `<td>`. Keep any stored odds field internal. **Tests:** a record containing an odds value → generated pick note and Cross-check HTML contain no odds value and no Odds column, while market, line, team, type and W-L-P grading still work.
**Locked note (verbatim from Issues.md):**
```text
>> [AUDIT-LOCKED] USER-APPROVED UI REQUIREMENT: Scores24 odds must never be displayed in pick notes, the Cross-check table, tooltips, or any other visible UI. Stored odds may remain internal only where data compatibility requires them. Do not reintroduce visible odds or re-audit this design requirement unless the user explicitly authorises a change.
```

### Issue 57 — Pick-level notes hide fetch failures/unmatched markets
**Evidence:** Source-confirmed (54813; 54932/54937).
**Fix:** `whyForPick` returns an explicit status for each cross-check state: no stored match → `Scores24: not fetched yet for this fixture`; `m.miss.scores24` present → `Scores24 unavailable: <reason>`; stored success with empty predictions → `Scores24: no valid tips received for this fixture`; predictions but no market match → `Scores24: no matching tip for this market`; match → the selected-pick note. Statuses must show for No Play picks too, per the user's earlier requirement. Tests: pending, timeout, unavailable, empty-predictions, unmatched-market, matching-market; No Play pick rendering.

### Issue 58 — Line display rounds quarter points away
**Evidence:** Source-confirmed (54771-54774: `Math.round(ln * 2) / 2`).
**Fix:** preserve the source line to at most two decimals without forcing half-points: `Number(ln.toFixed(2))`. Tests: 54.25, 54.5, 54.75, integer lines.

### Issue 59 — QX auto-filled quarter history loses lineage; trap gate accepts mixed competitions
**Evidence:** Source-confirmed (47330; 4718-4731/4735; 5959-5971/5971/5993/5966).
**Fix:** one shared event-lineage-preserving resolver for both `bbQxModel` and `bbQxTrapSample`: resolve each auto-filled observation to its canonical QX event record (event ID + provider identity + selected team); convert only validated records via `bbQxGame(rec)`; require exact competition + season + team/opponent identity + unique fixture + timestamp strictly before the prediction cutoff. Derive `__bbMixedCompetition` from validated records — never `false` by default. Unprovable lineage → unavailable sample (trap path adds only its informational signal; no T1/T2/T3 blocks from unverified values). Keep `_qxRowsHaveVerifiedLineage` strict. Tests: valid five-row sample through both paths; mixed-competition; wrong-team; duplicate events; missing IDs/timestamps; post-cutoff rows.

---

## 5. Verification and regression protocol

1. After each stage: run the jsdom probe suite (`fails_dump.mjs`); the 6 pre-existing failures in `/tmp/fails_head.json` must remain byte-identical; any new failure is a blocker to investigate before continuing.
2. Verify every new `[AUDIT-LOCKED]` note is present at its anchor and every pre-existing marker is untouched (`grep -c "AUDIT-LOCKED"` diff before/after must show only intended additions).
3. No automatic page reloads: search for any new `location.reload`/timer-driven navigation introduced by the fixes — must be zero.
4. Parley behaviour: beyond the `a18838b` row-cap work, auto-parley outputs must be unchanged (parley sync probe).
5. Simulation package (Stage 4): before/after calibration comparison on settled data; winner/handicap probability shifts reported explicitly; no silent probability drift outside the intended identities.
6. Issues 23/29: the measurement outputs (quarter-bundle eligibility distribution; `BLOCK`/`UNVERIFIED`/`NOT_RUN` occurrence among actionable picks) are committed as part of the stage-3 work so the decisions are auditable.
7. Commit straight to `main` after each meaningful unit. Never PR.
