# TheBetCeo Basketball Engine — Current Fetch Audit Issue List

**Audit date:** 2026-12-03  
**Source audited:** `S.zip` → `S.txt` (67,487 lines)  
**Audit mode:** Read-only source audit  
**Code changes made:** None  
**Live-provider verification:** Incomplete. The source archive did not include live ESPN, Incrowd, KBL, Sportradar or SportyBet payload captures, nor the separately deployed Worker module/logs.

## Status and numbering rules

- This is the consolidated fetch-section list, not a claim that every provider has been tested live.
- Issues 1–10 and 15 are retained from the current consolidated list.
- Issues 11 and 12 are unproven items, not confirmed defects.
- Earlier duplicate entries 13 and 14 are not counted as additional issues: the Stage 10 competition/season/feed-scope metadata-loss finding is already represented by Issues 7–8, and the NCAA 2H H2H clearing finding is already represented by Issue 9.
- The earlier possible Team A/Team B venue-orientation issue was withdrawn: the normal fixture path assigns home to A and away to B, and the readout writer filters by `isHome`.
- Do not modify any `[AUDIT-LOCKED]` section while implementing fixes.

---

## Issue 1 — Incorrect market-readiness check

**Severity:** High  
**Status:** CONFIRMED BUG

### Location
- `bbLinesLoaded()`
- `bbLinesComplete()`
- `bbEnsureMarketLines()`

### Why this is an issue
`bbLinesLoaded()` accepts a response when only one market is present, while `bbLinesComplete()` requires the five core totals. The ensure/retry path uses the weaker readiness condition. As a result, a partial response can be treated as a completed market fetch and the missing markets are not requested again.

### Proof
**Executed test reported:** A Q1-only market response was accepted by the weaker readiness check, so the expected retry did not occur. This is a source-path test, not a live SportyBet payload verification.

### Damage to the engine
Some market inputs remain blank even though the fetch path considers the market lookup complete. Downstream calculations can run with an incomplete set of available market lines.

### Permanent fix
Use one authoritative readiness predicate for both completion and retry decisions. It must check the exact set of markets required by the current fixture/market configuration, not merely whether any one market was loaded. Keep optional markets distinct from required markets and report partial completion explicitly.

### Required tests
- Q1-only response must remain incomplete.
- FT-only response must remain incomplete when the configured core set is required.
- Complete core response must stop retries.
- Optional unavailable markets must not cause an endless retry loop.
- Changing fixture must reset the readiness state.

### Improvement after the fix
A partial response can no longer suppress the retry needed to populate missing required markets.

---

## Issue 2 — Stale market values survive failed or partial lookups

**Severity:** High  
**Status:** CONFIRMED BUG

### Location
- `bbSportyFill()`
- `bbFetchSportyLines()`
- `bbSportyApply()`
- `clearAutoFill()`
- Team-change listeners / market reset lifecycle

### Why this is an issue
The fill path writes fields present in the parsed response but does not consistently clear previously auto-filled FT and team-total values when the latest response omits them or fails. The earlier harness showed that missing 2H and quarter fields could be cleared while FT/team-total values remained. The failure path also hides the auto-fill indication without reliably removing old values.

### Proof
**Executed harness test reported:** An empty parsed market result was applied while fields already contained values. `ftMarket` and `teamAMarket` remained populated; selected 2H/quarter fields were cleared. This reproduces stale auto-filled values after a partial refresh.

### Damage to the engine
The engine can consume a previous fixture's FT or team-total line as if it were the current fixture's bookmaker line. That can alter calculated edges, market eligibility and the final Over/Under decision.

### Permanent fix
Track provenance for every auto-filled market field: field ID, value, source and fixture/event ID. On failed refresh, clear only fields that still equal the last auto-filled value; preserve user-edited values. On successful partial refresh, clear previously auto-managed fields omitted from the new response before writing the new values.

### Required tests
- Empty response after a successful fill.
- Partial response omitting FT.
- Partial response omitting team totals.
- Fixture A → fixture B transition.
- User manually edits an auto-filled value before refresh; the refresh must not erase the manual edit.

### Improvement after the fix
Old bookmaker lines cannot masquerade as current fixture lines, while manual user entries remain protected.

---

## Issue 3 — Delayed SportyBet response can be applied to the wrong teams

**Severity:** High  
**Status:** CONFIRMED BUG

### Location
- SportyBet asynchronous lookup/application path, including `bbFetchSportyLines()` and `bbSportyApply()`
- Immediate team-input listeners
- Debounced `onTeamInput()` handling

### Why this is an issue
A market request is started for one team pair, but the response is not reliably bound to that original pair when it is applied. The immediate listeners debounce the broader team-input handler and do not invalidate the pending market response synchronously. If the user changes teams while the request is pending, the old response can be applied to the new fixture.

### Proof
**Executed delayed-lookup test reported:** A pending SportyBet response was allowed to complete after the team pair changed, and the response was not rejected by an original-pair identity check.

### Damage to the engine
The displayed market lines can belong to a different fixture from the selected teams. This can corrupt market edges and predictions even when the provider response itself is valid.

### Permanent fix
Create a request identity before starting the lookup, containing the selected fixture/event ID and normalized Team A/Team B identities. Increment a market-request generation synchronously on every team/fixture change. Before applying any response, require both the generation and fixture identity to match the current selection. Otherwise discard the response.

### Required tests
- Change Team A while request is pending.
- Change Team B while request is pending.
- Change fixture to another event with same team names.
- Start two requests in succession and complete them in reverse order.
- Clear the fixture while request is pending.

### Improvement after the fix
A valid but late bookmaker response can no longer populate a different fixture.

---

## Issue 4 — Historical requests can write results after team inputs are cleared

**Severity:** High  
**Status:** CONFIRMED BUG

### Location
- ESPN historical fetch path
- KBL historical fetch path
- Sportradar historical fetch path
- `fetchEuroleagueCore()` (EuroLeague/EuroCup)
- `onTeamInput()` and immediate input listeners

### Why this is an issue
The provider fetch paths use a truthy team-name guard that rejects a response when a non-empty current name differs from the requested name. If the user clears a team input while the request is pending, the empty value can bypass that mismatch guard. The immediate team-input listeners do not invalidate the active history-request generation synchronously.

### Proof
**Executed guard test reported:** The guard allowed a response to proceed after the relevant team input was cleared. The completion audit also confirmed that the same issue applies to `fetchEuroleagueCore()` at lines 41711–41744; the other provider paths include ESPN, KBL and Sportradar.

### Damage to the engine
Old historical rows can be written after the user clears or changes a fixture. This can repopulate inputs with data that no longer belongs to the selected teams.

### Permanent fix
Use a request-generation token and immutable fixture identity for every historical provider request. Increment/invalidate the generation immediately on every team or fixture input change, including clearing a field. Before any provider response writes state or inputs, require an exact identity and generation match. Do not rely on truthy-name comparisons.

### Required tests
- Clear Team A while each provider request is pending.
- Clear Team B while each provider request is pending.
- Change a team to another team while pending.
- Change fixture and complete the old request last.
- Confirm that stale responses cannot write to state, caches or HTML inputs.

### Improvement after the fix
Historical data from an old or cleared fixture cannot repopulate the current input set.

---

## Issue 5 — SportyBet market lookup is not awaited by the main fetch

**Severity:** Medium  
**Status:** CONFIRMED BUG

### Location
- `bbFetchWithSporty()`
- `_lineJob()`
- `__bbLinesPending`

### Why this is an issue
`bbFetchWithSporty()` starts `_lineJob()` without awaiting its completion. The main fetch can therefore resolve before the market-line lookup has finished. The audit also found no consumer elsewhere in the source that waits on `__bbLinesPending`.

### Proof
**Hand-computed from control flow:** The main function starts the asynchronous market job but does not await it before completing its own flow. The reported source scan found no consumer of `__bbLinesPending`.

### Damage to the engine
The interface or downstream flow can treat fetching as complete while market lines are still pending. This can cause incomplete inputs at the moment the user expects the fetch operation to have finished.

### Permanent fix
Make the market-fetch lifecycle explicit. Either await `_lineJob()` as part of the fetch operation or expose a tracked promise/state that the UI and any dependent step must await. Avoid blocking unrelated historical inputs if the intended design is parallel fetching; instead expose separate completion states for history and markets.

### Required tests
- Delayed market response while history completes quickly.
- Market request failure.
- Market request timeout.
- Confirm UI completion state reflects the outstanding market request.
- Confirm no unhandled promise rejection.

### Improvement after the fix
The fetch status accurately represents whether market retrieval has completed, without unnecessarily serializing independent data requests.

---

## Issue 6 — Configured alternate SportyBet market IDs are unreachable in the active resolver

**Severity:** Medium  
**Status:** CODE-PATH ISSUE CONFIRMED; LIVE PAYLOAD APPLICABILITY UNPROVEN

### Location
- Active SportyBet market-ID resolver
- Configured alternate market-ID mappings
- `BB_SPORTY_LEGACY_FALLBACK`

### Why this is an issue
The active resolver cannot reach the configured alternate market IDs while `BB_SPORTY_LEGACY_FALLBACK=false`. The code-path analysis indicates those alternate mappings are unreachable through the active resolution branch. However, the audit did not have live SportyBet event payloads proving which affected markets actually require those alternate IDs.

### Proof
**Executed resolver-path test reported:** The alternate IDs were unreachable under the active configuration. Whether live event payloads use those IDs remains unverified.

### Damage to the engine
Markets represented by an alternate provider ID may not be recognized or mapped, leaving otherwise available lines blank.

### Permanent fix
Reconcile every configured ID against captured, real SportyBet event payloads. Route all verified aliases through one explicit normalized market map. Do not enable broad legacy fallback behavior that could misclassify unrelated markets.

### Required tests
- Capture event payloads for each supported league/market family.
- Assert each provider market ID maps to exactly one internal field.
- Assert unknown IDs remain ignored and logged.
- Verify all 15 mapped fields and quarter descriptions.
- Test with the legacy fallback disabled.

### Improvement after the fix
Verified alternate market identifiers are recognized deterministically without introducing ambiguous market mappings.

---

## Issue 7 — Stage 10 drops verified competition/feed identity needed by EuroLeague and EuroCup second-half inputs

**Severity:** High  
**Status:** CONFIRMED BUG

### Location
- `bbPaceAuditCompetitionIdentity()` — lines 23226–23254
- EuroLeague source rows carrying feed-scope metadata — lines 41205–41249 and 41273–41321
- `installBBStage10CanonicalHistory()` — lines 67199–67455
- Canonical `candidates.push()` object — lines 67330–67337
- `bb10CanonicalizeSide()` — lines 67415–67455
- `bbPrefillSecondHalfInputs()` — lines 48048–48071

### Why this is an issue
Stage 10 merges provider rows but the final canonical candidate does not preserve the verified feed-scope identity. EuroLeague/EuroCup rows can have an empty raw `competitionId` while carrying a validated synthetic identity such as `feed:incrowd-euro:E`, supported by `feedScopeProvider`, `feedCompetitionCode`, `feedSeasonCode`, `feedScopeKey` and `feedScopeVerified`.

The selected fixture can hold that verified identity, but the canonical rows lose it. The second-half prefill then compares incompatible identities and rejects valid rows after clearing the current 2H series.

### Proof
**Executed source-function test:** The actual Stage 10 canonicalizer and second-half prefill functions were run in an isolated Node VM using five verified historical rows. In the Euro test, the source rows had `feedScopeKey=incrowd-euro:E` and `feedScopeVerified=true`, but the canonical rows had `competitionId=null` and no feed-scope fields. The 2H prefill returned `ok=false`, selected zero rows and cleared the 2H scored/allowed inputs.

### Damage to the engine
Valid EuroLeague/EuroCup second-half history is discarded after canonicalization. The engine can therefore fail to populate 2H inputs even when the provider history contains valid rows.

### Permanent fix
Preserve the verified synthetic competition identity and all feed-scope provenance in the Stage 10 canonical candidate. Use the existing competition-identity helper to derive a canonical competition ID when the raw field is empty. Copy `feedScopeProvider`, `feedCompetitionCode`, `feedSeasonCode`, `feedScopeKey` and `feedScopeVerified` into the candidate. Do not weaken same-competition validation.

### Required tests
- Five valid EuroLeague rows with verified Incrowd scope.
- Five valid EuroCup rows with verified Incrowd scope.
- Wrong competition must still be rejected.
- Unverified feed-scope metadata must not be trusted.
- Confirm the 2H inputs populate from the correct same-competition rows.

### Improvement after the fix
Valid EuroLeague/EuroCup second-half history survives canonicalization and reaches the automatic 2H inputs without weakening competition isolation.

---

## Issue 8 — Stage 10 drops season identity needed by the recent second-half fallback

**Severity:** Medium  
**Status:** CONFIRMED BUG  
**Note:** This is a separate downstream symptom of the Stage 10 metadata-loss defect in Issue 7. It should be fixed and tested with the same canonicalization change, not treated as an unrelated second canonicalizer defect.

### Location
- `installBBStage10CanonicalHistory()` — lines 67199–67455
- Canonical candidate construction — lines 67330–67337
- `bbRecentSecondHalfSeries()` — lines 48030–48046

### Why this is an issue
The canonical candidate omits `seasonId`. `bbRecentSecondHalfSeries()` requires the canonical row's season to match the selected fixture season. Consequently, valid same-season historical rows can be rejected after Stage 10 even when their original provider rows carried the correct season.

The completion audit refined the earlier diagnosis: `bbPrefillSecondHalfInputs()` tolerates a missing row `seasonId`; the strict rejection occurs in `bbRecentSecondHalfSeries()`.

### Proof
**Executed source-function test:** Five NBA source rows carried `seasonId=2026` and `competitionId=comp:1`. After Stage 10 canonicalization, all five canonical `seasonId` values were null, and `bbRecentSecondHalfSeries()` returned zero rows.

### Damage to the engine
The recent 2H fallback can return no usable rows even when same-season historical data exists. This can leave second-half inputs incomplete.

### Permanent fix
Preserve `seasonId` in every canonical candidate, deriving it from the provider row or the active season only when that fallback is valid and explicit. Do not silently assign a season when the source identity is ambiguous. Test that same-season rows pass and other-season rows remain rejected.

### Required tests
- NBA/ESPN same-season rows.
- NCAA same-season rows.
- KBL same-season rows.
- Sportradar same-season rows.
- EuroLeague/EuroCup feed-season rows.
- Explicitly verify that a different-season row is rejected.

### Improvement after the fix
The recent second-half fallback can use valid same-season history while continuing to exclude rows from other seasons.

---

## Issue 9 — NCAA second-half H2H inputs are cleared despite valid second-half H2H data

**Severity:** High  
**Status:** CONFIRMED BUG

### Location
- `fetchH2HCore()` — lines 38829–39066; 2H extraction around lines 39020–39027
- `bbApplyAutoH2HToBoxes()` — lines 32561–32653; NCAA branch around lines 32606–32634
- `BB_H2H_FINAL_TOTAL_MARKETS` — line 2443
- NCAA period/input restrictions — lines 52000–52018
- `a2HH2H` and `b2HH2H` inputs — lines 10068–10072

### Why this is an issue
`fetchH2HCore()` supports two-period competitions and derives second-half values from the second regulation period. Those values are returned as `h2A` and `h2B`. However, `bbApplyAutoH2HToBoxes()` skips the 2H population loop for NCAA men and clears `a2HH2H` and `b2HH2H`.

The current UI displays the 2H H2H section for two-period competitions, enables the inputs and includes `h2` in `BB_H2H_FINAL_TOTAL_MARKETS`. Therefore the clearing behavior conflicts with the active input path.

### Proof
**Executed source-function test:** Three NCAA-style H2H records with `h2A=45` and `h2B=40` were supplied. The function returned empty 2H arrays and left both 2H H2H inputs blank.

### Damage to the engine
NCAA 2H analysis loses valid fetched H2H evidence, even when the provider records contain the required second-period scores.

### Permanent fix
Remove the NCAA-specific 2H clearing exclusion. Use the competition's regulation-period count to choose the source: for two-period competitions, use the fetched `h2A`/`h2B`; for four-period competitions, derive 2H from Q3+Q4. Keep the existing minimum-sample rule and clear the fields only when there are insufficient valid samples. Do not modify `[AUDIT-LOCKED #89]`.

### Required tests
- NCAA with at least two valid two-period H2H games.
- Four-period league deriving 2H from Q3+Q4.
- Insufficient valid sample count.
- Team A/Team B orientation reversal.
- Missing or invalid period values.

### Improvement after the fix
NCAA 2H H2H fields populate when valid meetings exist, while four-period competitions continue to derive 2H from Q3+Q4.

---

## Issue 10 — FT handicap is outside the market map and omitted from the reset lifecycle

**Severity:** High  
**Status:** CONFIRMED BUG

### Location
- `hcpMarket`
- `BB_SPORTY_FIELDS` / 15-market map
- SportyBet fill/clear/reset lifecycle
- `[AUDIT-LOCKED #103]` — do not modify

### Why this is an issue
`hcpMarket` is a separate field outside the 15-market SportyBet map and is omitted from the clearing/reset lifecycle. It can therefore retain an old FT handicap value when the fixture or market data changes.

### Proof
**Executed source audit reported:** The input inventory confirmed all 15 mapped SportyBet IDs exist exactly once, while `hcpMarket` is a separate field outside that map and is omitted from the relevant reset lifecycle.

### Damage to the engine
A handicap line from a previous fixture can remain visible or be consumed for a new fixture, producing an incorrect handicap projection or market comparison.

### Permanent fix
Add `hcpMarket` to the appropriate auto-fill provenance and reset lifecycle without forcing it into the 15-market SportyBet mapping if it is populated by a separate source. Clear only engine-managed values and preserve user-entered values. Do not modify `[AUDIT-LOCKED #103]`.

### Required tests
- Fixture A → fixture B.
- Failed handicap refresh.
- Partial market response.
- Manual user edit.
- Confirm no stale handicap value survives a reset.

### Improvement after the fix
FT handicap values are tied to the current fixture and cannot silently carry over from a previous selection.

---

## Issue 11 — Possible venue-orientation issue

**Severity:** Not assigned  
**Status:** WITHDRAWN AS A CONFIRMED BUG

### Finding
An earlier concern suggested Team A/Team B venue orientation might be reversed. The source-level completion check found that the normal fixture flow assigns home to A and away to B, and the venue readout writer filters rows using the corresponding `isHome` role.

### Current disposition
Do not count this as a confirmed source defect. Live venue completeness across all providers remains unverified because raw provider payloads were not included.

---

## Issue 12 — FormIntel / HitIntel inputs have no active fetch writer

**Severity:** Not assigned  
**Status:** NOT VERIFIED AS A REQUIREMENT

### Location
- `aFormIntel`
- `bFormIntel`
- `aHitIntel`
- `bHitIntel`

### Finding
These four HTML inputs exist, but the audited source contains no JavaScript fetch writer or consumer for them.

### Why this is not a confirmed bug
The source does not establish that these fields are intended to be active fetched engine inputs. They may be dormant placeholders.

### Required confirmation
The product requirement must establish whether these four fields are meant to be populated and consumed. Until then, do not classify their lack of a fetch writer as a defect.

---

## Issue 15 — Sportradar season-to-tournament mapping fails for 19 configured season pairs unless the event payload supplies an explicit UTID

**Severity:** Medium  
**Status:** UNPROVEN FOR LIVE IMPACT; CONDITIONAL CODE-PATH FAILURE CONFIRMED

### Location
- `SR_LEAGUES` registry — line 43449
- `srRegisteredUtidForSeason()` — lines 43636–43698
- `srNormalizeMatch()` — lines 43770–43835
- `srDiscoverSeasonIds()` — lines 43837–43861
- `srSeasonIds()` — lines 43862–43872
- `srSeasonMatches()` — lines 43873 onward

### Why this is an issue
The registry contains 255 league keys and 365 configured season IDs. The resolver returns an empty UTID for 19 configured season/league pairs across 10 league keys. Multi-UT leagues lack a `utBySid` crosswalk for affected entries. Some single-UT entries fail unique-owner checks because season IDs or UTIDs are registered under multiple aliases.

Separately, `srDiscoverSeasonIds()` queries only `spec.ut[0]`, so it does not discover seasons for the remaining tournament IDs where a league has multiple UTIDs.

`srNormalizeMatch()` prefers an explicit UTID from the event. If absent, it calls `srRegisteredUtidForSeason()`. When both paths provide no UTID, `srRegPeriodsForUtid()` cannot determine the regulation-period count and the normalized quarter arrays are null.

### Proof
**Executed source/config test; live payload applicability unproven.**

The actual registry and resolver were tested across all configured pairs:

```text
League keys: 255
Configured season pairs: 365
Resolver success: 346
Resolver empty: 19
Affected league keys: 10
```

A normalization harness for `international_fiba_asia_champions_cup`, season `6461`, showed:

```text
Payload without explicit _utid:
  resolver = ""
  normalized utid = null
  home.quarters = null

Same payload with explicit _utid = 949:
  normalized utid = "949"
  home.quarters = {q1:22,q2:22,q3:22,q4:22}
```

Affected registry keys:

```text
international_fiba_asia_champions_cup
international_fiba_oceania_championship
kazakhstan_national_league
kazakhstan_champ
portugal_taca_de_portugal
portugal_taca
thailand_tbl
belgium_top
taipei_tpbl
pba
```

Some failures are duplicate/alias ownership cases. They must not be treated as 19 independent live outages without payload verification.

### Damage to the engine
If an affected event payload omits its UTID, the fetcher cannot establish the competition's regulation-period format. Historical period data can be lost or the season fetch can fail to produce the expected verified rows. Multi-tournament leagues may also omit seasons because discovery checks only the first tournament ID.

### Permanent fix
Reconcile the registry against real provider season/event payloads. Add provider-verified `utBySid` entries where mappings are established, normalize duplicate league/season aliases so each `(league, season, UTID)` has one owner, and make `srDiscoverSeasonIds()` query every unique UT in `spec.ut`. Keep the resolver fail-closed where mapping remains ambiguous; do not guess UTIDs.

### Required tests
- Run all 365 configured pairs through the resolver.
- Require one verified UTID or an explicit unsupported status for every pair.
- Replay real `stats_season_fixtures2` payloads for all 19 unresolved pairs, both with and without explicit UTID.
- Verify normalized regulation-period arrays.
- Verify the history builder receives the correct games.
- Verify secondary tournament IDs are queried and deduplicated.

### Improvement after the fix
Every supported Sportradar league-season pair has deterministic, provider-verified competition identity, and secondary tournament IDs are not silently ignored. Ambiguous mappings remain explicitly unsupported.

---

## Fetch-input inventory and verified-correct paths

The source-level inventory reported:

- 124 HTML input elements with IDs; all 124 IDs are unique.
- 28 primary historical Team A/Team B inputs: FT, 1H, 2H and Q1–Q4 scored/allowed.
- 28 venue readout inputs: Team A home and Team B away for FT, 1H, 2H and Q1–Q4 scored/allowed.
- 14 H2H inputs: FT, 1H, 2H and Q1–Q4 for both displayed sides.
- All 15 IDs in `BB_SPORTY_FIELDS` exist exactly once.
- `hcpMarket` is a separate field outside those 15 mapped fields and is addressed by Issue 10.
- FT/1H/2H historical team inputs have a Stage 10 canonical writer.
- Q1–Q4 historical inputs have `bbQxFillQuarterInputs()` for four-period leagues; two-period leagues intentionally clear quarter inputs.
- Venue readouts have provider-specific home/away row builders and `bbRefreshHomeVenueReadouts()`.
- H2H FT/1H/quarter writers exist; NCAA 2H is the confirmed exception in Issue 9.
- SportyBet has a parser/filler path for all 15 mapped fields. Actual provider market identifiers and quarter-description matches still require real SportyBet event payloads.
- FT handicap has a separate computation path; its reset omission is Issue 10.

## Verification notes and limitations

- All 40 inline JavaScript blocks were reported as passing syntax checks.
- No `TN-BLK`, `TN-JS`, `TN-CSS` or `TN-HTML` markers were found in the audited source; locations therefore use source names/functions and line numbers.
- The archive contained only `S.txt`; it did not contain live ESPN, Incrowd, KBL, Sportradar or SportyBet payload captures, nor the separately deployed Worker module/logs.
- Provider-specific live coverage, event identifiers, venue metadata completeness, actual SportyBet market IDs and the conditional Sportradar mappings are not end-to-end verified from this archive.
- No source code was changed. No `[AUDIT-LOCKED]` block was modified or proposed for modification.
