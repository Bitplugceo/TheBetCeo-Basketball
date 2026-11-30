# VERIFIED FINDINGS — replaces the raw rival-model report

This file now contains the independent verification of every finding from the raw
report that was here before (43 findings on bb-fetch.js + 64 on the engine = 107 total).

What changed vs the raw report:
- Every line number corrected (the raw report was systematically offset ~+190-340).
- Every mechanism re-checked against the current source; proposed fixes reviewed and refined where wrong.
- Final tally: 81 REAL | 16 PARTIAL | 5 WRONG (refuted) | 4 DUPLICATE | 1 NOT-AN-ISSUE.
- T-entries = findings on bb-fetch.js. U-entries = findings on the engine (index.html).
- Issues marked "DUPLICATE of my Issue N" refer to the verified audit report (audit-report.md on the vibe/audit-report-9c433c branch, PR #3).
- The raw report text is preserved in git history on main.

## Index of verified findings (T1-T43 bb-fetch.js, U1-U64 engine)

## T1: NCAA prefix-school identity (their Critical)
VERDICT: REAL (Critical). NEW - not covered by my 46.
- Mechanism confirmed Executed: extracted bbNCAANormalizeName (2829) + bbNCAATeamNames (2835) + bbNCAATokenScore (3340) verbatim; bbNCAATokenScore("kansas","kansas state")=74, michigan|state=74, oklahoma|state=74, texas|tech=74, miami|miami(oh)=74. isTarget (3598) accepts >=70, so Kansas State rows pass isTarget for Kansas; UCLA control row correctly rejected.
- Their errors: line numbers 3532-3542/3802 are wrong (actual 3340-3350/3598); "scores >= 7" wrong (actual >= 70); AUDIT-LOCKED #052 does not exist (no locks in file).
- Fix review: their fetchNcaaSchedule scoping wrapper MATCHES the real signature (base, teamId, allowFallback, leagueKey, teamName) and bbNCAAFetchHistory does read window.__bbNcaaCurrentTeams synchronously (3592), so it would work - but it is fragile (global set/restore around an async call) and unnecessary since no locks exist. CORRECTED FIX: exact-first isTarget - only fall back to bbNCAATokenScore>=70 when no candidate team matches an exact normalized alias: at 3598-3600 change to: const exactTeams = rows.filter(t => bbNCAATeamNames(t).some(n => targetNames.has(n))); const useExact = exactTeams.length > 0; const isTarget = t => useExact ? bbNCAATeamNames(t).some(n => targetNames.has(n)) : bbNCAATeamNames(t).some(n => targetNames.has(n) || bbNCAATokenScore(resolved.canonicalName, n) >= 70 || bbNCAATokenScore(teamName, n) >= 70); (rows0 already in scope). Same guard for the division-hit gate at 3421 (best.score >= 70) only when no 100-score candidate exists in that division. Test: bundle with Kansas v UCLA, Kansas State v Baylor, Kansas v Kansas State -> Kansas history keeps only rows 1 and 3; a provider that lists only "Miami Hurricanes" still resolves via fallback.

## T2: finished-without-scores -> 0-0 final settled (their Critical)
VERDICT: REAL (Critical). NEW.
- euroleagueGameIsPlayed (3879-3883) returns true for status result/played/closed/final without checking scores; incrowdGameToEspnCompetition (4012) sets completed from played and score literals at 4040/4049: `score: homeScore != null ? String(homeScore) : "0"`. KBL variant identical: kblGameToEspnCompetition 5693 `played = kblGameIsPlayed(g) || status==="result"`, score fallbacks "0" at 5721/5730.
- Their line numbers wrong (4216/4335/4365 -> actual 3879/4012/4040; 6235 -> actual 5691-5730); BB-SECTION-0017-E marker does not exist.
- Fix review: their fix is correct in mechanism (require two valid positive scores for played, emit "" instead of "0"). Two corrections: (1) hsN>0&&asN>0 would also void a legitimately scoreless... impossible in basketball finals - fine; but standingsScore fallback should stay allowed as a VALID score source only when finite; (2) same change needed in kblGameToEspnCompetition which their text mentions but their KBL snippet is truncated. Accept their fix with the KBL completion.

## T3: NCAA 2H derivation null->0 (their Critical)
VERDICT: REAL (Critical). NEW. Overlaps my Issue 43 family (second-half derivation) but different root cause - NOT a duplicate.
- Executed: extracted bbNCAAOvertimeStatus (3075) + bbNCAADeriveVerifiedSecondHalf (3147) verbatim; bbNCAADeriveVerifiedSecondHalf({overtime:false},null,"ncaa",78,70,null,null,false) -> {"h2m":78,"h2o":70,...verified-regulation-final-minus-first-half}; same for "" inputs; (78,70,40,35) -> 38/35 correct. `.map(Number)` at 3150 converts null/"" to 0.
- Their line numbers wrong (3337-3349 -> actual 3147-3161); their claim otherwise exact, including the source label string.
- Fix review: their toNum replacement (null/undefined/""/boolean -> NaN) is correct; Number.isSafeInteger(NaN)=false -> returns not-derived-invalid-score-inputs. Accept verbatim, at 3150.

## T4: as-of cutoff fail-open + missing cutoffs in Euro/KBL/SR H2H builders (their High)
VERDICT: REAL (High; borderline Critical in replay mode as a TIME LEAK). NEW.
- Confirmed: `const cut = filterEventsAsOf(uniqueAll, _schedAsOf); unique = cut;` (1965-1966) inside try -> `catch (_eAsOfSched) {}` (1968): if filterEventsAsOf (index.html:35280) throws, unique keeps the UNFILTERED list (assignment never completes) - fail-open. Same pattern `catch (_eAsOfH2H) {}` at 2692 and `catch (_eAsOf) {}` at 5978. grep for asOf across bb-fetch.js shows exactly these three sites, so the EuroLeague/KBL/Sportradar H2H builders genuinely apply NO cutoff.
- Their line numbers wrong (2027/2802/6528 -> actual 1968/2692/5978).
- Fix review: their fail-closed catch (unique = []) is right in spirit; correct replacement: `} catch (_eAsOfSched) { unique = []; }` etc. - withholding history on internal error is the safe side. For the three H2H builders with no cutoff, apply the same as-of filter the schedule/H2H cores use (guard on resolvePredictionAsOf being defined). Live mode (no asOf) unaffected.

## U5: Failed durable mirror transactions never re-arm their retry timer (their Issue 5, engine block)
VERDICT: REAL (their Medium; I rate Low/Medium - bounded because any later note() re-arms). NEW.
- Current code index.html: note() 103-107 arms dirtyTimer (1500 ms) whose callback NULLS dirtyTimer then calls flushDirty(); flushDirty() 109-115 on tx failure restores dirty[k]=1 but never re-arms. flushLedger() 269-275: ledgerTimer=null at entry; failure branch restores ledgerQ/metaQ without re-arming ledgerTimer. If the page closes before any later write, the restored queue dies with the tab. Overflow-only values (Storage.setItem catch -> overflow[] at 121-123) are exposed.
- Their lines 102-115/262-275 match current index.html within +-1 (their BB.txt engine numbering is near-exact in this region).
- Fix review: their re-arm-on-failure patch is correct and minimal. Accept with one addition: cap retries/back off to avoid a tight loop under persistent quota failure.

## T6: NCAA bundle with failed year/division requests cached 20 min; errors[] never inspected (their High)
VERDICT: REAL (High). NEW.
- bb-fetch.js bbNCAALoadBundle 3362-3399: per-request failures pushed to errors[] (3388-3390); only `!total && options.allowEmpty !== true` throws (3394); cache write 3398 happens regardless of errors; consumers (bbNCAAMatchDivision 3400+, bbNCAAFetchHistory) never read bundle.errors. A 429 on 2 of 3 season requests yields a "good" bundle for 20 min built from one season.
- Their lines 3554-3592 -> actual 3362-3399 (their bb-fetch offsets ~ +190).
- Fix review: mark bundle.partial, skip the cache write when errors.length, surface to resolver - correct. Accept; also make bbNCAAFetchHistory treat bundle.partial as a completeness failure in inputIntegrity.

## T7: ESPN history falls back to OT-inclusive schedule score when summary fails (their High)
VERDICT: WRONG - describes an older revision; already fixed in the current file.
- _summarizeRef (bb-fetch.js:1994) starts `let ms = NaN; let os = NaN;` - no rawS fallback. Failures set ref.summaryError and `return null` (2074-2076, 2182). ref.rawS is written at 1432/1923 as schedule-row metadata and never read anywhere (grep rawS: 2 write sites, 0 read sites). Rows whose summary failed are excluded (2264) and qSummaryErrors!==0 refuses the whole output at 2403 ("summary_errors_present").
- Their proposed fix is a no-op against this file. REJECT.

## T8: ESPN schedule request failures dropped silently; last-5 rebuilt from older seasons unflagged (their High)
VERDICT: WRONG - describes an older revision; already fixed in the current file.
- allSettled failure branch (bb-fetch.js:1880-1893): _diag.failed++, _diag.firstError, engineDebug. 2405: `if (Number(_diag.failed) > 0) { out.reason = "schedule_fetch_failed"; return out; }` refuses the whole history. inputIntegrity (2482-2490) + summaryDiagnostics (2494) returned. Not silent; no older-season substitution occurs after a failure.
- Their proposed schedulePartial flag duplicates out.reason + summaryDiagnostics. REJECT.

## T9: NCAA rows label OT-inclusive finals as regulationScore with regulationScoreVerified:true; FT basis differs per provider (their High)
VERDICT: REAL (High). PARTIALLY DUPLICATE of my M9 (cross-provider OT basis for H2H series); the NCAA-specific mislabel is NEW.
- bbNCAAFetchHistory rows (bb-fetch.js:3665-3667, 3710-3711): `regulationScore:g.myFT, opponentRegulationScore:g.oppFT, regulationScoreVerified:true` with g.myFT from schedule finals (OT-inclusive) and no per-row OT verification. _ncaaAlignedGame (3636-3639) only requires h1+h2===myFT, and bbNCAADeriveVerifiedSecondHalf absorbs OT into h2 when overtime evidence is false, so OT games pass as regulation-verified. ESPN is regulation-only via stripOTFromScores (1355-1378); Euro/KBL FT arrays are OT-inclusive.
- Fix review: their re-verify-from-the-unlocked-wrapper approach (fetchNcaaSchedule) respects the lock - correct. Concrete: set regulationScoreVerified=true only when bbNCAAOvertimeStatus(game.raw,null,leagueKey)===false AND h1+h2===myFT with no OT absorption; otherwise regulationScoreVerified:false and exclude from regulation-only series.

## T5 (bb-fetch block): Tracker v3 chunk download caches a server-omitted chunk as an empty pick list (their High)
VERDICT: REAL (High). NEW.
- bb-fetch.js bbTk3FetchChunks 536-546: line 543 `b.forEach((id) => { got[id] = Array.isArray(data.chunks[id]) ? data.chunks[id] : []; });` converts an omitted/null/non-array chunk into []. bbTk3FetchServerState 568 then writes `cache.chunks[id] = { rev: manifest.chunks[id].rev, picks: got[id] }` - rev MATCHES manifest, so the `need` filter (556: `!cache.chunks[id] || cache.chunks[id].rev !== manifest.chunks[id].rev`) never refetches it. A transient partial chunk response permanently removes those picks from the merged tracker state until the server bumps the rev.
- Their lines 560-571 -> actual 536-546.
- Fix review: their fix (throw when a requested id is missing from data.chunks) is correct - callers already handle failure (PushDelta marks rev -1; FetchServerState propagates and keeps the previous cache). Accept verbatim, applied at 543.

## U1: IndexedDB blocked-open/error permanently poisons the durable db promise (their Medium)
VERDICT: REAL (Medium). NEW.
- index.html openDb() 69-87: `if (dbP) return dbP;` (70); onerror (85) and onblocked (86) call fin(null) WITHOUT clearing dbP; the 7 s timeout (78) likewise. onsuccess only clears dbP inside onversionchange (83). After any blocked/error/timeout open, every later openDb()/tx() gets the cached null promise for the whole session even though a fresh open would likely succeed. Same pattern in the PWA workspace openDb (index.html ~54737 region, independent copy).
- Their lines 69-87 are exact. Fix review: their fix (set dbP = null in onerror/onblocked/timeout before fin(null)) is correct and minimal. Accept; add the same reset to the PWA workspace copy for parity.

## U15: Learner db init stays cached after close/open failure (their Medium)
VERDICT: REAL (Medium). NEW.
- index.html bbALInit 47474-47575: `if (bbALInitPromise) return bbALInitPromise;` (47475); req.onerror (47507-47518) resolves false WITHOUT clearing bbALInitPromise; no onblocked handler, no open timeout; onversionchange (47522) closes the db, sets bbALDB = null, dbStatus = "closed" but leaves bbALInitPromise resolved true - later bbALInit() calls report success while bbALDB is null, so writes fall to fallback while callers believe IDB is active. After an upgrade in another tab, the learner never reopens for the session.
- Their lines 47473-47575 are exact (-1). Fix review: their patch (clear bbALInitPromise in onerror and onversionchange; add onblocked + bounded timeout that clears the promise and closes late results) is correct. Accept.

## T10: Sporty-sourced Euro fixtures never carry the feed-scope keys the verifier reads (their High)
VERDICT: REAL (High). NEW.
- bb-fetch.js bbLoadEuroFixturesFromSporty writes only `option.dataset.incrowdFeedCompetitionCode = wantedCode;` (7780) - that key is read by NOTHING (0 grep hits anywhere). bbEuroBuildTargetFixtureMeta (5229-5255) builds its probe from `ds.feedProvider / ds.feedCompetitionCode / ds.feedSeasonCode` (5243) which are never written for Sporty options -> bbH2HVerifyIncrowdEuroFeedScope always receives empty strings -> feedScopeVerified false for every Sporty-sourced Euro fixture. Also homeId/awayId are hard-set "" (7774) and the call site passes sourceOptions [] (7850), so source matching (7779-7790) can never fill them.
- Their lines 8539-8565/8624 -> actual 7780/7850; 5578/5600-5612 -> actual 5243.
- Fix review: their fix (also write feedProvider="incrowd-euro", feedCompetitionCode, feedSeasonCode on the dataset, and populate homeId/awayId from the matched source) is correct. Accept, with the note that feedSeasonCode should come from getEuroleagueSeasonCodes(league).primary.

## T12: stripOTFromScores / fetchH2HCore fall back to OT-inclusive scores unflagged (their Medium)
VERDICT: WRONG - describes an older revision; the current file refuses instead of falling back.
- stripOTFromScores (bb-fetch.js:1355-1378): EVERY unverifiable path returns `refuse(reason)` = { a: NaN, b: NaN, refused: true } - short linescores (1360), non-finite values (1362), final < regulation (1366), OT mismatch (1371-1373), unexplained gap (1374-1376). There is NO `return { a: sA, b: sB, refused: false }` fallback. fetchH2HCore similarly refuses on inconsistency (2738-2741 region: returns null when period data does not reconcile).
- Their quoted fallback code does not exist in this file. REJECT (their proof's "falls to the final return {a:100,b:90,refused:false}" is from an older copy).

## T13: ESPN H2H lookback Math.min instead of Math.max (their Medium)
VERDICT: REAL (Medium) for the Math.min part; the "five candidates" part is OUTDATED.
- bb-fetch.js:2605 `const minSeason = Math.min(currentSeason - lookbackYears, 2022);` - with Math.min the 2022 floor can only WIDEN the window: lookback 2 in 2027 scans 6 seasons, and a lookback >= currentSeason-2022 also violates the 2022 hard floor. Same inverted pattern at 1582 `lowS = Math.min(season - lookback, first)` (bbPrimeFromWorker). Correct: Math.max(currentSeason - lookbackYears, 2022) / Math.max(season - lookback, first).
- Their "refs.slice(0, 5)" claim is wrong for this revision: 2693 is `refs = refs.slice(0, 20)` with as-of filtering (2689-2691) and validated summaries truncated later - the backfill/validation concern does not apply as stated.
- Fix review: accept the Math.max correction at 2605 and 1582; REJECT the slice(0,10) part (already 20 + validated).

## T14: bbNCAAGetHalves caches failed lookups permanently (their Medium)
VERDICT: PARTIAL - the "never fetched again" mechanism does not exist in the current revision; one minor real residue (Low).
- bbNCAAGetHalves (bb-fetch.js:3257-3331): the final `cache[cacheKey] = { mineName, oppName, out }` (3330) does cache failures, BUT the read path (3270-3284) only returns the cached value when `cachedOut.h1m != null && cachedOut.h2m != null` (includeSecondHalf true) - a cached null/partial result falls through and the fetch loop RUNS AGAIN. Their proof path ("second call includeSecondHalf=false -> returns h1m null forever") is also wrong: the includeSecondHalf===false early return happens only for cached entries, and the current guard still requires the H1 side... (cached-out early return for H1-only callers returns whatever h1 holds; with h1 null the caller gets nulls but a fresh fetch already occurred).
- Real residue (Low): the boxscoreCache seed at 3311 (`boxscoreCache[id] = Promise.resolve({ payloads: [{ endpoint: "boxscore", payload }], errors: [] })`) can seed the shared cache with a boxscore-only or even null-payload bundle; bbNCAAGetTeamBoxscore then skips the team-stats endpoint once (3198-3203) and markFailure deletes the entry with a 5 s cooldown - self-healing, Low.
- Fix review: their "cache only successes" hardening is still reasonable hygiene; accept a minimal version: `if (out.h1m != null && out.h2m != null) cache[cacheKey] = {...}` at 3330, and only seed boxscoreCache when payload is an object.

## T15: NCAA opponent identity from raw name fields vs canonical synthetic ID (their Medium, LIKELY BUG)
VERDICT: REAL-LIKELY (Medium). NEW.
- bbNCAAFetchHistory (bb-fetch.js:3627-3628): `opponentName = bbNCAANormalizeName(opp.school || opp.schoolName || ... )`, `opponentId = bbNCAASyntheticTeamId(ctx.sport, division, opponentName)` - from the RAW schedule name field. Team A/B ids are synthetic ids of the RESOLVED canonicalName. fetchNcaaH2H (3734-3789) requires exact equality `String(ra.opponentId) === bId` and `String(rb.opponentId) === aId` (3762, 3764) - when an opponent's schedule name variant differs from the canonical name used at resolve time, the row pair silently fails the reciprocal check and the H2H candidate is dropped.
- Their UNPROVEN marker is fair; the mechanism is verified in code (different strings -> different FNV ids).
- Fix review: their alias-seeding fix (seed window.__bbNcaaSyntheticIds with every name variant of a resolved team before history fetch) is sound and lock-respecting. Accept with the simplification: seed inside bbNCAAResolvePair right after idA/idB are computed, as they wrote.

## T16: Tracker v3 cache mutated by concurrent fetch/push with no lock; persisted only after last batch (their Medium)
VERDICT: REAL (Medium). NEW.
- bbTk3FetchServerState (549-582): mutates the cache object across awaits (delete removed 560, chunk writes 568) then `g_bbTk3Cache = cache` (572). bbTk3PushDelta (593-698): takes `cache = g_bbTk3Cache` (595) and mutates it in place per batch (bbTk3ApplyAccepted 689, delete filters 692-693, rev updates 696-698), persisting only `await bbTk3CacheWrite(cache)` at 698. If FetchServerState re-read the cache from bbTk3CacheRead (different object) while a push is in flight, line 572 clobbers the push's accepted picks with the older object; a mid-push failure/crash also loses all accepted-but-unpersisted batch mutations (server has them; refetch heals later).
- Their proof scenario is accurate. Fix review: their single-promise-chain serializer (bbTk3Serial wrapping both entry points) + per-batch persistence is correct and minimal for a single-tab app. Accept.

## T17: KBL/SR/Euro/ESPN cores reset shared DOM state before the stale test (their Medium)
VERDICT: REAL (Medium). NEW.
- Current lines: fetchEuroleagueCore resets 5370-5374 then tests 5376; fetchKblCore resets 6500-6503 (after `await enrichKblGamesWithDetails` 6456) then tests 6505; fetchSportradarCore resets 6727-6731 then tests 6733; fetchESPNCore resets 8528-8532 with the stale test after. A run that lost the race (user switched fixture, __espnCoreFetchGen bumped) still wipes injuries/side fields/H2H fields that the winning run may have already filled.
- Their fix (move the stale test immediately after the last await, BEFORE the resets) is correct. Accept; apply to all four cores.

## T18: venue stats written to the wrong Home/Away inputs (their Medium)
VERDICT: WRONG for the current revision - the venue-fill machinery does not exist in this file.
- grep across bb-fetch.js and index.html: zero occurrences of _fillSide venue params, showHome/showAway, teamAVenue/teamBVenue, FTScoredHome/FTScoredAway, venueStats. The current _fillSide (5382, 6511, 6739) has signature (prefix, stats, name) and writes only FT/1H series - no venue block at all.
- Their quoted code (`showHome = prefix === "a"`, venueStats writes) is from an older copy. REJECT. (The actual gap - venue inputs are never auto-filled for these leagues - is a missing-feature observation, not their bug.)

## T19: Euro context override duplicates h1ScoredDates5 with an array that is empty when <5 H1 games (their Medium)
VERDICT: REAL (Medium). NEW (sibling of my M-family duplicate-key findings; not a duplicate of any specific one).
- bb-fetch.js fetchEuroleagueCore AppState.context.data.A.overall literal: 5421 `h1ScoredDates5: aStats.h1ScoredDates5 || aStats.h1ScoredDates || [],` then 5424 `h1ScoredDates5: aStats.h1ScoredDates || [],` - LAST DUPLICATE KEY WINS, so the always-filled h1ScoredDates5 from buildEuroleagueTeamStats (4871: h1Chosen5.map) is discarded in favour of the conditionally-filled h1ScoredDates (4843, pushed only for rows that survived the H1 filter). Same for h1AllowedDates5 (5422 vs 5425). The literal also duplicates ftScored5/ftAllowed5/ftScoredDates5/ftAllowedDates5 (5415-5418, last wins). B side has the same pattern.
- Their fix (delete the later duplicate keys) is exactly right. Accept.

## T20: resolveAutoFetchEventMeta returns the first matching event across yesterday/today/tomorrow with no state filter (their Medium, LIKELY BUG)
VERDICT: REAL-LIKELY (Medium). NEW.
- bb-fetch.js 8380-8424: queryDates = [-1, 0, +1] (8383), first event containing both team ids is returned (8392-8393) with NO status/state check and no preference among days. Consecutive-day meetings (series, tournaments) resolve yesterday's FINAL as the target -> wrong eventId/eventDate feeds fixtureMeta and as-of cutoffs (filterEventsAsOf consumes eventDate), excluding the actual upcoming game from history and tracking picks against the wrong event.
- Their proposed fix (only scheduled events, nearest future) is too aggressive: it breaks same-day live resolution, which this helper must also serve. Corrected fix: collect ALL matching events, store `state: comp?.status?.type?.state`; rank: state "pre" first, then "in", then "post"; within the same rank prefer the smallest |eventDate - now|; return the best, null only if no event matches. Preserves live/today resolution while never picking yesterday's final over today's scheduled game.

## T21: bbTmFetchCompetition has no Sportradar branch (their Medium, LIKELY BUG)
VERDICT: REAL (I upgrade to CONFIRMED BUG - the path is deterministic). NEW.
- bb-fetch.js 810-823: only Incrowd-Euro and KBL branches; everything else falls to getTrackedLeagueApiBase (757-763) which returns "" for euro/eurocup/korea_kbl and an ESPN slug base otherwise - Sportradar leagues have no slug -> "" -> return null. fetchSportradarCompetitionForEvent (6972) is never dispatched. Sole consumer: index.html:36255 `const fetcher = o.fetchCompetition || bbTmFetchCompetition;` - tracked Sportradar picks cannot resolve a competition through this helper and stay pending unless a caller passes its own fetcher.
- Fix review: their branch insertion is correct. Accept verbatim (place before the ESPN fallback, after the KBL branch).

## T11: NCAA history returns total points as paintScored/paintAllowed (their High)
VERDICT: REAL (High). NEW.
- bb-fetch.js:3720 `paintScored:scored, paintAllowed:allowed` inside bbNCAAFetchHistory - scored/allowed are the FULL-TIME points arrays (3663: scored = selected.map(g => g.myFT)). The ESPN path defines these keys as real paint points from the boxscore matchup (2380: `if (Number.isFinite(game.matchup.paintScored)) paintScoredArr.push(...)` -> 2503). Any consumer reading paintScored/paintAllowed receives ~75-80 "paint points" per game for NCAA instead of ~30-34.
- Their line 3967 -> actual 3720.
- Fix review: their fix is correct and lock-respecting (clear the keys in the unlocked fetchNcaaSchedule wrapper right after the history resolves: r.paintScored = []; r.paintAllowed = [] - matching the EuroLeague/KBL siblings which emit []). Accept verbatim.

## T22: lookupTeamId reverse substring match maps ambiguous names arbitrarily (their Medium)
VERDICT: PARTIAL - mechanism REAL, their headline proof WRONG, severity Low/Medium.
- bb-fetch.js lookupTeamId 944-983: reverse containment 963-971 (`key.includes(n)` for n.length>=3, longest key wins, NO ambiguity refusal) and prototype-chain lookups `NBA_TEAM_MAP[n] !== undefined` (946). Their proof ("los angeles" -> Clippers because "los angeles clippers" is longer) is FACTUALLY WRONG for the current map: index.html NBA_TEAM_MAP (18983+) has "los angeles lakers": 13 and "la clippers": 12 but NO "los angeles clippers" key, so "los angeles" resolves to Lakers unambiguously. Real collisions exist (typed "new" -> both "new york knicks" and "new orleans pelicans" keys contain it; longest = pelicans), and typed "constructor" returns Object.prototype.constructor (function) as a team id via the unguarded map access.
- Fix review: their fix direction is right (hasOwnProperty guards + collect hits and return null on ambiguity). Accept with the corrected example.

## T23: Fixture loaders show "No upcoming matches" when only the target-day feed failed (their Medium)
VERDICT: REAL (Medium). NEW.
- loadFixturesESPN (bb-fetch.js:7882+): allSettled over [day-1, day, day+1]; only fulfilled collected; `if (!payloads.length) throw` fires only when ALL three fail. A 503 on the target day with healthy neighbours yields zero events after the date filter (7943) -> empty select, no error. srSeasonMatches (7156-7170): per-season catch -> srDiagNote only, partial seasons silently missing.
- Fix review: their fix (throw when the target-day request rejected - index 1 of queryDates; rethrow primary-season error in the Euro loader) is correct. Accept.

## T24: Team catalogs cache empty/failed results (their Medium)
VERDICT: REAL (Medium). NEW.
- fetchLeagueTeamCatalog (bb-fetch.js:824+): cacheSet(_teamCatalogCache, league, promise) caches the promise; the .catch deletes on REJECTION, but a promise that RESOLVES to [] (empty/unknown payload) stays cached for the session; cache key uses `league` not the normalised `lk`. fetchEuroleagueClubs (4589-4613): `_euroleagueSeasonCache.set(cacheKey, { ts: Date.now(), clubs });` unconditional - empty clubs cached 60 min (4612).
- Fix review: their fix (normalise the key, evict empty resolves, skip caching empty club lists) is correct. Accept.

## T25: bbFetchSportyLines ignores ambiguous matches and capped lists (their Medium)
VERDICT: REAL (Medium). NEW.
- bb-fetch.js bbFetchSportyLines 1-52: `match = bbSportyMatchEvent(_lst2.events, home, away, startMs)` (28) - NO opts object (bbSportyLookup passes { srMatchId, league }); bbSportyMatchEvent (index.html:2917) can return { ambiguous: true, top: [...] } with NO .event -> line 30 `if (!match)` passes -> line 31 `match.event.homeTeamName` THROWS -> caught -> "SportyBet fetch failed (Cannot read properties of undefined)". Also `bbSportyGetList(base, 5)` caps at 5 pages while bbSportyLookup uses BB_SP_LOOKUP_PAGES and reports incomplete lists - here a capped list just yields "Skipped, not listed".
- Fix review: their fix (ambiguous -> explicit reason; pass the same options; check list completeness) is correct. Accept.

## T26: Two unsynchronised SportyBet list writers + unbounded event cache (their Medium)
VERDICT: REAL (Medium). NEW.
- bb-fetch.js: bbSportyGetList (76-117) and bbSportyGetListFast (124-199) both assign `_bbSpListCache = {...}` (117, 182) guarded by DIFFERENT in-flight vars (_bbSpListInflight vs _bbSpFastInflight) with different completeness semantics (complete vs capped:true) - a capped fast result can overwrite a complete 8-page list. `if (force) _bbSpListCache = null;` (78) destroys the last good list before the refresh; if the refresh fails, nothing is restored. _bbSpEventCache written at 39/214/222 with NO eviction (unbounded for a long session).
- Fix review: their bbSpListStore/bbSpEventStore single-writer helpers (keep the better entry; bound the event cache ~400 entries LRU) are correct. Accept.

## T27: Slate preloading posts previous-league fixtures under the new league key (their Medium)
VERDICT: REAL (Medium). NEW.
- bb-fetch.js: bbPreloadSlate (1754-1766) returns EARLY at `if (!lk) return;` leaving __bbSlate.fx from the previous league; bbSlateSporty (1800-1809) sets `__bbSlate.lk = lk` for EVERY league (no eligibility check) without touching fx. bbSlateTimer (1811-1825) fires every 90 s: cur === lk now matches, `caps.packs && __bbSlate.fx.length` uses the OLD league's fixture ids -> bbSlateFetch(newLk, oldFx) -> bbPackIngest stores under newLk-prefixed keys.
- Fix review: their fix (clear fx + stop timer whenever lk changes) is correct. Accept.

## T28: proxyFetch error masking / deduped abort / pack TTL (their Medium)
VERDICT: PARTIAL - sub-claim 1 REAL, sub-claim 2 WRONG for this revision, sub-claim 3 intentional design.
- (1) CONFIRMED: _bbRdProxyFetchNet ends `throw directErr || workerErr;` (~466) - when direct was CORS-blocked earlier (directErr = "direct skipped...") and the worker also failed, the real worker error is discarded. Their combined-message fix is right.
- (2) WRONG: proxyFetch stores `p.__bbSig = window.__abortSignal || null` (270) - the GLOBAL signal, not the first caller's private signal; all callers share it by design, so "one caller's abort propagates" mischaracterises it.
- (3) bbPackNetGet (1644-1653) serves pack network data within its TTL but explicitly skips /teams/schedule URLs and skips whenever an as-of (replay) cutoff is active - deliberate fallback layer; 120 s TTL on summary endpoints is a staleness trade-off, Low at most.
- Net verdict: accept ONLY the error-combining fix.

## T29: Request timeouts stop at response headers; stalled body hangs callers (their Medium)
VERDICT: REAL (Medium). NEW.
- bb-fetch.js bbFetchT (62-68): the abort timer is cleared in .finally when fetch resolves (headers); bbSportyJson (70) then does `await res.json()` with NO timer - a server that sends headers and stalls the body leaves bbSportyJson/bbWorkerRequest hanging forever, keeping in-flight locks set.
- Fix review: their rewritten bbFetchT with readBody-inside-the-timeout + outer-signal chaining is correct. Accept.

## T30: bbLiveFetchJson leaks abort listeners, ignores pre-aborted signal, proxies after cancel (their Medium)
VERDICT: REAL (Low/Medium). NEW.
- bb-fetch.js bbLiveFetchJson (718-733): `signal.addEventListener("abort", () => ctrl.abort(), { once: true })` - removed only when FIRED; a session-long poll signal accumulates one closure per poll that never fires. No pre-abort check; the catch falls back to proxyFetch even when the caller aborted (wasted request after cancel).
- Fix review: their fix (pre-abort return, named handler removed in finally, skip proxy when signal.aborted) is correct. Accept.

## T31: fetchTrackerJson clone-error retry has no signal/timeout; user key in every URL (their Medium)
VERDICT: REAL (Medium). NEW (URL-key part partially overlaps my M5 tracker-namespace finding).
- bb-fetch.js 498-532: the DataCloneError retry (515-520) re-fetches WITHOUT signal - the armed timer aborts the FIRST controller only, so the retry can hang indefinitely (finally clears the timer only after it settles). Line 503 appends `user=<key>` to EVERY tracker URL (query string ends up in proxy/CDN/server logs).
- Fix review: give the retry its own AbortController + timer (or reuse the same controller/signal), and prefer sending the user key in a header. Accept both.

## T32: Exit-time tracker push exceeds keepalive; delete list unbounded (their Medium)
VERDICT: PARTIAL - mostly WRONG for this revision.
- The delete queue IS bounded: index.html:26481 `localStorage.setItem(key, JSON.stringify(q.slice(-500)))`. The keepalive risk is real but marginal: exit batches cap picks at 58*1024 bytes (646) but body.deletes + lineMemory + headers are added ON TOP, so a worst-case exit POST can cross the browser's 64 KB keepalive budget and be silently dropped. Residual Low.
- Their fix (split/trim exit batches) - accept as a Low hardening: compute body size AFTER adding deletes and drop lineMemory first, then picks, until under 60 KB.

## T33: Worker base URL hard-coded in many places, two global names (their Medium)
VERDICT: REAL (their Medium; I rate Low - DESIGN FLAW, drift risk). NEW (my M6 covers the secret, not the URL).
- The literal "https://thebetceo-engine.ridwantunde636.workers.dev" is repeated 9+ times: bb-fetch.js 3, 191, 222, 7599, 7645; index.html 10390 (WORKER_URL), 43639, 44053, 44622. Two names for one thing (WORKER_URL -> WORKER_BASE_URL derived at 12440). Any base change must edit every copy.
- Fix review: their fix (single constant/helper, e.g. route every fallback through WORKER_BASE_URL or one bbWorkerBase()) is correct. Accept as Low.

## T34: NCAA global paced queue, no cancellation, up to ~1000 queued requests (their Medium)
VERDICT: REAL (Medium - PERFORMANCE RISK). NEW.
- bb-fetch.js bbNCAARequest (2809-2820): one global BB_NCAA_REQUEST_QUEUE, 430 ms pacing, tasks chained with `.catch(() => null)`; no cancellation when the triggering run goes stale. bbNCAAFetchHistory queues periodCandidates = games.slice(0, 500) (3649) x up to 2 endpoints each -> worst case ~1000 serialised requests (~7 min) that keep running after the user switched fixtures. Mitigation exists (loop breaks at 5 valid markets) but the worst case is reachable when halves never validate.
- Fix review: add a cancellation check inside the loop (skip queueing when window.__abortSignal.aborted or the run's gen is stale) and cap periodCandidates lower for enrichment. Accept with that concrete form.

## T35: Sportradar season ids hard-coded; loader reads only the first two (their Medium)
VERDICT: REAL (Medium - DESIGN FLAW). NEW.
- bb-fetch.js SR_LEAGUES (6890): every league's sids are literal season ids; srSeasonIds returns them verbatim (7151-7155); srSeasonMatches loads only `allIds.slice(0, 2)` (7163). A new season appears only after editing the file and prepending its id.
- Fix review: their fix (query the provider's season list, fall back to the hard-coded sids) is correct. Accept.

## T36: bbFetchEspnCompetition returns null for non-OK, URL unencoded (their Medium)
VERDICT: WRONG - the symbol does not exist in the current code (0 grep hits in bb-fetch.js and index.html). The equivalent live path (bbTmFetchCompetition, 810-823) DOES encodeURIComponent the id and checks response data. REJECT.

## T37: "Bearer undefined" sent when token missing; token not origin-scoped (their Low)
VERDICT: PARTIAL - headline claim WRONG for this revision; residual hygiene Low.
- index.html CLD.tok coalesces to "" (49691: `localStorage.getItem("BB_CLOUD_TOKEN") || ""`), so the header is "Bearer " (empty), never "Bearer undefined". Every request path that reaches 49785/49892 is guarded by `!CLD.tok` checks (49817, 49827, 49868, bbRLEligible 49880). The same token being sent to two origins (cloud URL + worker) is the user's own configuration, by design.
- Their fix is a no-op against this file. REJECT the headline; optional Low hardening: skip the Authorization header entirely when CLD.tok is empty.

## T38: Team dropdown stale suggestions after clear; empty query matches all (their Low)
VERDICT: PARTIAL - stale-dropdown half REAL, empty-query half WRONG.
- onTeamInput (bb-fetch.js:987-1046): `if (!val) { closeDrop(dropId); return; }` (1009-1011) - the empty-query half cannot occur. But after `await fetchLeagueTeamCatalog` the code checks ONLY currentSignal.aborted (1024) and never re-reads the input - clearing the field while the catalog request is in flight still fills drop.innerHTML and sets display:block (1036-1043): stale suggestions over an empty input.
- Fix review: accept the re-read half (after the await, bail when `input.value.trim() !== val`), reject the empty-query part.

## T39: Worker health probe wipes known-good caps after one failure; priming seasons narrower (their Low)
VERDICT: PARTIAL - caps-wipe half REAL, priming half not confirmed.
- bb-fetch.js bbProbeWorker (1611-1624): ANY failed probe (2.5 s timeout, 5xx, blip) sets `__bbCaps.caps = null` - the previous good capabilities are discarded; features depending on caps (packs/slate) go dark for up to 60 s (300 s when caps were known). Confirmed.
- The "priming covers fewer seasons" half: not verifiable as stated (depends on BB.txt's bbPrimeFromWorker revision); the current bbPrimeFromWorker (1578-1600) primes the same season set the live path requests. REJECT that half.
- Fix review: keep the last good caps with a max-age and only null them after repeated failures. Accept that form.

## T40: Standings cache stores an empty table for 6 h; window._espnStandingsCache read unguarded (their Low)
VERDICT: PARTIAL (Low).
- fetchLeagueStandings (bb-fetch.js:768-806): an empty table ({} - no entries parsed) is cached `window._espnStandingsCache[lk] = { data: table, ts }` for 6 h (795) with no emptiness check. The unguarded read at 773 (`window._espnStandingsCache[lk]` outside try) is initialised in index.html:29479 before any user-triggered call, so it is only a load-order hazard (Low).
- Fix review: accept - guard the read (`window._espnStandingsCache = window._espnStandingsCache || {}` at function top) and skip caching when `!Object.keys(table).length`.

## T41: Injury UI filled with unknown-availability warnings then hidden (their Low)
VERDICT: NOT AN ISSUE under the audit policy - padding/dead work with no result change.
- The cores assign defaultInjuryMeta({ emptyFeed: true, fetchFailed: true, highUncertainty: true }) (e.g. bb-fetch.js:5457-5459) after hiding the boxes; no consumer reads those flags for a visible result change once boxes are hidden. Dead-work observation only; noted in walk progress, not reported (matches the issues policy: padding is not an issue).

## T42: Smaller defects bundle (their Low)
VERDICT: PARTIAL - two of four confirmed.
- (1) CONFIRMED: bb-fetch.js:5611 `String(isHome ? g?.tcodeH : g?.tcodeA || "")` parses as `isHome ? tcodeH : (tcodeA || "")` - missing tcodeH yields the literal string "undefined" as the team code. Fix: `String((isHome ? g?.tcodeH : g?.tcodeA) || "")`.
- (2) CONFIRMED: EuroLeague boxscore pump (4381-4388): `state.keys.delete(job.key)` (4387) is skipped when bbEuroFetchGameBoxscore/bbEuroApplyHistoryBoxscore THROWS - the leaked key blocks re-enqueue (`state.keys.has(key)` guard 4378) for the session. Fix: wrap the apply/delete in try/finally.
- (3) REFUTED: bbRegCore (3935-3979) has NO BB_REG_MAX_OT_GAP limit (symbol absent; grep 0 hits) - it reads ot1..ot4 and reconciles arbitrary OT totals. Their quoted rejection does not exist.
- (4) VAGUE/"No data banner": generic copy in a failure banner is cosmetic; no defect demonstrated. Not reported.

## T43: Duplicate object keys and dead helpers (their Low)
VERDICT: REAL (Low - DESIGN FLAW). NEW (distinct from my M43/M44 dead-code findings).
- bb-fetch.js fetchScheduleCore gameRefs literal: duplicate `competitionId` (1925 _exactCompetitionId vs 1933 bbEspnCompetitionIdentity - last wins, first dead) and duplicate `seasonId` (1926 `||`-chain vs 1934 `??`-chain - last wins). KBL_API_HEADERS (5564-5569) defined and never used (grep count 1 = the definition only). _requiredLineCount at 2012 is a number used correctly here - their "_requiredLineCount = 0" claim not reproduced (2012 assigns _verifiedRegP; the dead-guard variant is not in this file).
- Fix review: delete the first competitionId/seasonId pair (or the second - keep ONE decided form: keep the ?? versions at 1933-1934 and delete 1925-1926), delete KBL_API_HEADERS. Accept.

--- merged U2-U48 verdicts (recovered from workspace root) ---

## U2: bbStoreIngest converts missing quarter scores into genuine zero-point quarters (their High)
Verdict: **REAL** (severity High, CONFIRMED BUG — narrower than stated: only explicit `null` / `""` period values fabricate zeros; an absent key correctly stores null).
- Code verified at index.html:2428 (`per` lambda) and 2298–2332 (`bbRegScore`): `Number(null) === 0` and `Number("") === 0`, while `bbRegScore`'s presence filter (`v == null || String(v).trim() === ""` at 2318–2319) treats null/"" as legitimately absent and only enforces the period-sum when `presentPeriods === periods`. So a record with period1=null, Q2–Q4 present, normaltime = Q2+Q3+Q4 passes ingestion and stores `[0,25,25,50]`.
- Proof: Executed. `per({period1:null,period2:25,period3:25,period4:50})` → `[0,25,25,50]`; `per({period1:"",...})` → `[0,25,25,50]`; absent key → `[null,25,25,50]` (safe). bbRegScore branch emulation: `presentPeriods=3, everyOk=true` → record not rejected.
- Their proposed fix (guard `raw == null || String(raw).trim() === ""` before `Number(raw)`) is correct and matches the engine's own presence convention used in bbRegScore/bbPerVal. Their severity (High) and location (2423–2435) check out; their citation of ssSofaNormalizeScore preserving null is accurate (index.html:10490–10514, `if (out[key] != null) return;` keeps null).
- One correction to their fix: use the same test the engine already uses (`v == null || String(v).trim() === ""`) and note absent keys were never affected — the defect is null/"" only.
- Not a duplicate of my M-set: my M-report covered quarter-store validation gaps but not this specific null-coercion; keep as new issue.

## U3: bbFirstHalfFromScore accepts missing quarter scores as zero (their High)
Verdict: **REAL** (CONFIRMED BUG; same narrower trigger as U2: explicit null/"" only).
- Code verified at index.html:595–609: `const p1 = Number(sc.period1), p2 = Number(sc.period2);` then `if (!Number.isInteger(p1) || p1 < 0 || (periods === 4 && (!Number.isInteger(p2) || p2 < 0))) return NaN;` — `Number(null)=0`, `Number("")=0` pass. `bbRegScore(sc, periods, otGame)` is called with the league period count, so its sum check only fires when all periods are present (2319–2323). Result: fabricated 1H = p1+0.
- Proof: Executed. `Number(null)=0` passes `Number.isInteger(p1) && p1 >= 0` → firstHalf = 30 for input {period1:null, period2:30}.
- Callers verified: ssBuildTeamHistory and H2H construction consume this (their citation of 10651/12368 matches my earlier traced paths).
- Their fix (validate raw presence before coercion, return NaN) is correct and consistent with U2's fix. Their location 595–604 is exact.
- Relationship to U2: same root cause (coerce-then-validate on period fields) in a different function and different data path (team form/H2H, not the quarter store). Report together but as two locations of one root-cause family; per dedupe policy I keep them as one merged entry in the final reconciliation with both locations.

## U4: Failed localStorage fallback deletes the previous durable history copy (their Medium)
Verdict: **REAL** (CONFIRMED BUG / DATA INTEGRITY RISK).
- Code verified at index.html:179–183:
  ```javascript
  function writeBigLs(k) {
    var v = bigMem[k]; if (v == null || !ls) return;
    var c = trimmedCopy(v);
    try { lsSet(k, c); } catch (_e) { try { origRem.call(ls, k); } catch (_f) {} }
  }
  ```
  On `lsSet` failure (quota), the catch deletes the existing key with `origRem.call(ls, k)`. Quota failure means the NEW value could not be stored; deleting the OLD stored copy destroys the last durable snapshot. `getBig()` (185–188) reads `bigMem` first, then `ls` — so after reload with an IDB failure the data is gone.
- Reachability verified: `writeBigIdb` (171–178) calls `writeBigLs(k)` on `!ok` (transaction failure); the `bigLsTimer` path (167–169) calls it for every BIG key when `!st.idbOk`. Both paths are live.
- Their executed proof matches the code exactly; their fix (never delete on failed replacement; set `st.error`) is correct and does not break any caller — no caller relies on the removal (the removal buys nothing: it doesn't free quota for the failed write since it happens after `lsSet` already threw, and bigMem retains the value in-page only).
- Note: `trimmedCopy` means the LS fallback may already be a truncated copy — the deletion bug is on top of that pre-existing limitation, unchanged.
## U6: exported flush() never flushes the BIG history stores; histStoreWriteRaw reports "IndexedDB" regardless (their High)
Verdict: **REAL** (CONFIRMED BUG / SILENT FAILURE; one sub-claim overstated).
- Verified at index.html:487: `flush: function () { return Promise.all([flushDirty(), flushLedger()]); }` — no `writeBigIdb()` call for `BB_TEAM_RESULTS_V1` / `BB_QX_STORE_V1`. Verified at index.html:50813–50819: `histStoreWriteRaw()` does `setBig(...)` (which only schedules a 1200 ms delayed write via `scheduleBigWrites`, 162–169) then `await window.bbDurable.flush()` and returns `"IndexedDB"` unconditionally. So the "saved to IndexedDB" label is returned before any BIG-store transaction has run.
- Mitigations found (their report missed them): visibilitychange/pagehide handlers (index.html:482–483) flush all BIG keys when hydrated, and `hydrate()` drains `bigPending` through `mergeStores` at startup (224–231). So normal navigation persists the data; the loss window is a crash/kill within ~1.2 s+ of the write, or an abnormal exit before pagehide. Also `setBig` stores the value in `bigMem` synchronously (190), so `getBig()` never loses it in-session.
- Sub-claim correction: their statement that hydrate's line-226 condition "can skip a pending-only key when there is no prior value" is wrong in the harmful direction — if `bigPending[k]` contains games, `mergeStores` yields n>0 and the key IS written; the skip only happens when the merged store is empty (nothing to persist). No bug there.
- Their fix (flush() drains BIG stores, awaits the writes, returns an ANDed boolean; histStoreWriteRaw checks the result) is correct and safe — `writeBigIdb` already returns a boolean promise. Keep, with the corrected damage statement (reload-crash window, not routine loss).

## U7: concurrent tabs overwrite each other's full history snapshots (their High)
Verdict: **REAL** (DATA INTEGRITY RISK; severity Medium-High depending on multi-tab usage).
- Verified at index.html:171–178: `writeBigIdb` does a single full-key `put({ v: v, t: now() }, k)` — no read, no merge. Two tabs holding different snapshots of `BB_TEAM_RESULTS_V1`/`BB_QX_STORE_V1` last-write-wins; the loser's games silently vanish from durable history. The `storage` event listener only sees localStorage writes, not IndexedDB writes from another tab (their 2265–2269 citation matches the engine's cross-tab glue).
- Contrast: `hydrate()` DOES merge (`mergeStores([parse(big[k]), parse(lsGet(k)), parse(bigPending[k])])`, line 225) — proving merge-on-write was the intended pattern but `writeBigIdb` omits it.
- Their fix (get + mergeStores + put inside one readwrite transaction) is correct; IndexedDB transaction semantics keep the get→put atomic against the other tab's transaction. Caveat: `mergeStores` unions games by ID; for genuinely conflicting fields the newer `t` should win — mergeStores' existing behavior is acceptable since games are append-mostly. Not a duplicate of my M-set.

## U8: bbSignalModelParams fails open to the all-time fit when no prediction cutoff resolves (their High)
Verdict: **PARTIAL** (real gap, over-rated severity; their own reachability proof is UNPROVEN — correctly so).
- Verified at index.html:737–745: `if (Number.isFinite(_cutoffMs)) learned = bbSignalLearnedAt(_cutoffMs); else if (_replay) learned = {};` — with no cutoff and no replay, the latest all-time fit (`bbSignalLearned()`) is kept. `bbResolvePredictionCutoffMs` (35262–35277) returns null only when neither `resolvePredictionAsOf`/context nor fixture meta yields a parseable time.
- Why severity is lower than their High: for a genuinely future event, the latest fit is exactly what `bbSignalLearnedAt(eventTime)` would select (no settled outcome can postdate a future event), so no leak on the live path. Replay mode is handled. The leak needs a historical prediction whose event time is absent from context AND all 9 fixture-meta fields — a data-integrity edge, not a normal path. Their proof itself concedes UNPROVEN reachability.
- Their fix (fail closed: `learned = Number.isFinite(_cutoffMs) ? bbSignalLearnedAt(_cutoffMs) : {}`) is safe and I endorse it as hardening — it cannot regress the live path (identical selection when a cutoff exists). Severity: Medium at most.

## U9: syncLedger skips reconciliation when local and mirror record counts are equal (their Medium)
Verdict: **REAL** (Low-Medium; narrow trigger).
- Verified at index.html:288–319: the only two branches are `if (mirrorN > local.length)` (restore from mirror) and `if (local.length > mirrorN)` (push to mirror). Equal counts fall through with zero ID comparison. Divergence with equal counts is reachable in principle (a restore that swapped batch content without changing count; a partial delete+add pair), after which the mirror stays stale and a later local loss recovers the wrong rows.
- Their executed proof is consistent with the code; their fix (always read mirror rows, reconcile by ID union, write back the merged set) is correct. Cost note: the fix makes startup do a full cursor read instead of a `count()` — acceptable, it is already done whenever mirrorN > local.length. Severity: Low (edge-condition data integrity), not Medium, because reaching an equal-count/different-ID state requires an unusual sequence.

## U10: imports/restores announce completion before batch writes commit (their High)
Verdict: **REAL** (SILENT FAILURE; severity Medium — mitigations exist).
- Verified at index.html:49733–49744: `bbALMergeIncoming` is synchronous and calls `sv(inc)` (= `bbALPutBatch` for cloud stats, else `bbALSaveBatch`) without returning/awaiting its promise; `sv(inc)`'s result is discarded in both the new-batch and merged branches. Verified at 49761–49775: `bbALImportFile`'s stream callback calls it without awaiting a save, then `alert(bbALAfterMerge(...))` fires after parsing ends. Verified at 435–441 (full-backup restore): `window.bbALImportFile({ files: [blob], value: "" });` is invoked without await and `var p = Promise.resolve(); ... return p;` returns an already-resolved promise.
- Mitigations their report under-credits: the multi-file restore path polls until every wanted batch ID is present in memory (414–420) and then runs `drainMainLedger(120000)` + `flushLedger()` before reload (427); the single-file full-backup path also gates the reload on `drainMainLedger`. But ID-presence-in-memory ≠ write committed, and `drainMainLedger` compares counts, not IDs — so the final reload can still beat the last IndexedDB commit. Their core claim stands.
- Their fix (make `bbALMergeIncoming` async, await every `sv()`, assign the import promise to `p` and return it) is correct. Caller check: `bbALMergeIncoming`'s other call sites are inside `bbALImportFile`'s awaited callback only (grep-verified), so the signature change is contained.

## U11: bbBrApply lets an opposing team's trap veto a team-total pick (their High)
Verdict: **REAL** (CONFIRMED BUG, changes picks).
- Verified at index.html:50546 (generation, scoped): `const teams = BB_AL_TEAM_MARKETS.has(mk) ? [mk.endsWith("team_b") ? c : a] : [a, c];` vs index.html:50613 (application, unscoped): `const hit = [a, c].map((t) => "Team|" + t + "|" + mk + "|" + side)...find((k) => k && traps.has(k));`
- Mechanism confirmed: trap keys are built per-market with ONLY the market's own team (a `team_a` trap is stored as `Team|<side-A team>|team_a|SIDE`). In `bbBrApply`, a `team_a` pick for Alpha vs Beta tests both `Team|alpha|team_a|OVER` and `Team|beta|team_a|OVER`. A historical game where Beta was the side-A team and its team_a OVER was a validated trap produces `Team|beta|team_a|OVER` — which then vetoes Alpha's unrelated team_a OVER pick via `forcePickNoPlayWithNote` (50617). Generation scoping proves application scoping is the defect (C1: sibling paths disagree — one is wrong).
- Their fix (reuse the identical `BB_AL_TEAM_MARKETS.has(mk) ? [mk.endsWith("team_b") ? c : a] : [a, c]` candidate list) is exactly right and lock-free. Severity High confirmed: it flips live picks to NO PLAY.
## U12: concurrent margin-gate runs bypass the busy guard across async init (their Medium)
Verdict: **REAL** (PERFORMANCE RISK / race).
- Verified at index.html:49417–49423: busy check → `await bbALInit()` → `await bbDurable.ready()` → `bbHeavy.acquire("al-margin")` → `bbALMarginBusy = true`. The check-then-act gap spans two awaits.
- Verified at index.html:9 (`bbHeavy`): `acquire: function (name) { var t = Date.now(); if (owner && owner !== name && t - at < 120000) return false; owner = name; ... }` — a second acquire by the SAME name always succeeds, so the lock provides zero mutual exclusion for re-entrant same-name callers. Two callers released from init together both acquire, both run the full lab, both save `g_bbAL.marginGateLab`, and either `finally` clears the shared `bbALMarginBusy` while the other still runs.
- Bonus defect their report missed: in the acquire-failure branch (49421), `bbALMarginBusy = false;` clears a flag that was never set true — harmless here but wrong if this branch is ever reached with the flag set.
- Their fix (re-check `bbALMarginBusy` synchronously with the acquire after all awaits) is correct. Reachability: timer path (`bbALScheduleMarginGateLab` at 49483) + manual/UI invocation overlapping during init — plausible. Severity Medium confirmed.

## U13: OMEGA KV checkpoint writes can fail and resolve as success (their Medium)
Verdict: **REAL** (SILENT FAILURE).
- Verified at index.html:50769: `kvSet` — no-db path swallows localStorage failure (`catch (_e) {} return;` → resolves undefined); IDB path resolves `false` on tx error; both treated as success by callers, all of which `await kvSet(...)` and inspect nothing (50961, 50972, 50978, 51352, 51353, 51356, 51771 — grep-verified every call site ignores the result).
- Verified at 50768: `kvOpen` caches `kvReady` permanently — an error/blocked open caches `null` forever, and `onblocked` resolving null also converts "temporarily blocked" into "permanently fallback", with no retry.
- Damage confirmed: `verifiedHistoricalRecoveryV3` and `memtab` backtest checkpoints can be silently lost; long recovery restarts from zero after reload.
- Their fix (reject on failure) works but changes error flow: callers currently have no catch around checkpoint writes, so rejections would propagate — 50978's catch handles the recovery path, and the memtab backtest loop has its own error handling, so this is acceptable; the safer variant is returning a boolean and logging + counting failures in S. Either is a real fix; endorse theirs with the caller-audit caveat.

## U14: missing tracker snapshot dates cached as empty packs and never re-fetched (their Medium)
Verdict: **REAL** (DATA INTEGRITY RISK; cache poisoning).
- Verified at index.html:26461: `b.forEach((d) => { packs[d] = data.snaps[d] || {}; cacheRec.days[d] = { rev: m.snaps[d].rev, text: JSON.stringify(packs[d]) }; cacheDirty = true; });` — a date omitted from `data.snaps` is cached as `{}` stamped with the CURRENT manifest revision.
- Verified at 26450–26453: the cache-check accepts any entry whose `rev === m.snaps[d].rev` with string text — so the poisoned `{}` pack is served on every subsequent run and the date is never requested again until the server bumps the revision.
- Trigger confirmed reachable: `if (!res.ok || !data || !data.snaps) break;` only guards a fully missing `snaps` object; a partial `{snaps:{otherDay:...}}` response poisons every other requested date.
- Their fix (cache only dates explicitly present via hasOwnProperty, skip non-object packs) is correct and minimal. Impact is audit/replay context (snapshots attach to restored picks), not picks themselves — severity Medium is right at the top end, Low-Medium realistic.
- Not a duplicate of T5 (that was `bbTk3FetchChunks` chunk caching in bb-fetch.js; this is `bbTk3LoadMissingSnapshots` in index.html — different store, different endpoint).
## U16: bbFreeStorage deletes OMEGA KV fallback checkpoints (their Medium)
Verdict: **REAL** (DATA INTEGRITY RISK).
- Verified at index.html:2246: `keys.forEach(function (k) { if (k && (k.indexOf("BB_OMEGA_KV_") === 0 || k === "engineVolCache_v1" || k.indexOf("snapshot_") === 0)) { try { localStorage.removeItem(k); } ... } });` vs index.html:53 `var SKIP_PREFIX = ["BB_OMEGA_KV_", "snapshot_", "BB_DUR_"];` — the durable wrapper deliberately excludes the prefix from mirroring, and `kvSet` (50769) uses exactly that prefix for its localStorage fallback, including `BB_OMEGA_KV_verifiedHistoricalRecoveryV3` and `BB_OMEGA_KV_memtab`. So when the KV DB is unavailable, cleanup is the ONLY copy being destroyed.
- Reachability verified: `bbStoreSave` calls `bbFreeStorage({ skipTeamStore: true })` on quota-failure retries (2287), and the automatic storage steward invokes it under pressure (their 51672–51675 citation). Both live paths.
- Their fix (remove `BB_OMEGA_KV_` from the deletion condition) is correct and costless — the prefix keys are checkpoints, not reclaimable cache. Severity Medium confirmed (quota pressure is exactly when you least want progress checkpoints destroyed).

## U17: truncated learner backup accepted as complete import (their High)
Verdict: **REAL** (CONFIRMED BUG).
- Verified at index.html:49704–49729: the only loop exit is `while (pos < size && !done)`; `done` is set exclusively by a depth-0 `]` (49720). At EOF the function simply returns — no check of `done`, `depth`, `inStr`, or leftover `partial`. A file truncated mid-array imports its complete prefix and reports success ("Import done …" alert at 49773 fires unconditionally after the stream resolves).
- Additional gap confirmed: a file whose header never contains `"batches":[` exits the loop silently once `pos >= size` (the 80 MB throw only guards runaway pre-buffers) — a wrong/garbage file yields "Import done: 0 new runs" instead of an error.
- Their fix (`if (!done || depth !== 0 || inStr || partial !== "") throw new Error("Learner backup is truncated or incomplete.")` after the loop) is correct and minimal; it also fixes the silent-empty-header case when combined with a `phase !== 1`/`!done` check. Severity High confirmed: silent partial restore feeds calibration with an incomplete ledger.

## U18: Storage.removeItem/clear wrappers discard overflow before the native op (their Medium)
Verdict: **REAL** (Low severity in practice; defect real).
- Verified at index.html:128–137: `removeItem` does `delete overflow[key];` BEFORE `origRem.apply(...)`; `clear` does `overflow = {}` BEFORE `origClear.apply(...)`. If the native call throws (SecurityError/private-mode restrictions), the newer overflow copy is already destroyed while the older durable value survives — the wrapper that exists to give overflow priority then leaves stale durable data readable via `getItem` (125–127).
- Their fix (native op first, mutate overflow only on success) is correct. Severity: Low — native `removeItem`/`clear` throwing is rare, but the fix is trivially safe. Their executed proof matches the wrapper logic.

## U19: H1/Q1 recent-form components mix full-game scored/allowed with period metric (their High)
Verdict: **REAL** (CONFIRMED BUG, wrong projections for period team totals).
- Verified at index.html:1444: `.map(r => ({...,value:value(r,side),marketOwn:r.myFT,marketOpp:r.oppFT}))` — `marketOwn/marketOpp` are ALWAYS full-game values, for every market key including h1/q1.
- Verified at index.html:1517–1521 (`bb710BuildRecentFormComponents`): `scored: Number(r.marketOwn), allowed: Number(r.marketOpp), metric: Number(r.value)` — copies FT values into scored/allowed for period markets.
- Downstream damage CONFIRMED at two live consumers: (a) `bb710EvaluateRecentForm` (1578–1596): for `h1_team_a`/`q1_team_a` it runs `summarize("TEAM_A_OFFENCE", data.A.scored, line)` — comparing FULL-GAME scores against a period team-total line; (b) `apRICollectCandidate` (45884–45892): `recentProjection = (aSc + bAl)/2` where aSc/bAl are means of those full-game scored/allowed series — a Q1 team-total "recent projection" becomes ~((100+90)/2) ≈ 95 instead of ~24.5, i.e. systematically OVER-skewed by the full/period ratio. Both paths gate/veto real picks.
- Their fix (periodPair selecting r.h1/oh1, r.qN/oppQN for period markets) is correct in direction; the fields exist (the same `value()` reads them at 1438–1441). One correction: their `q` regex `/^q([1-4])$/` must also handle the `qN_team_[ab]` aliases — those normalize through `mk` before this function in their flow; verify alias normalization covers `q1_team_a` before the periodPair check (the existing `tq` regex at 1438 shows `q1_team_[ab]` is the canonical alias form). Severity High confirmed.
- Relationship to my M-set: my report covered H2H/form period mismatches in other series builders, not this one — no duplicate.

## U20: history savers report IndexedDB persistence before the queued write commits (their Medium)
Verdict: **REAL** (SILENT FAILURE; same root family as U6 — queued-write treated as committed).
- Verified at index.html:5205–5216 (`bbQxStoreSave`): `durableOk = window.bbDurable.setBig(...)` (returns true = QUEUED), `durableReady = ds.idbOk` (DB opened), then early return with `backend = "IndexedDB"; persisted = true;` — zero transactions awaited. Verified at index.html:2278–2284 (`bbStoreSave`): `if (window.bbDurable && window.bbDurable.setBig(BB_STORE_KEY, ...)) { ... if (durableStatus && durableStatus.idbOk) return true; }` — identical pattern.
- Note the honest status string exists in the fallback path ("IndexedDB pending · localStorage", 5218) proving the authors knew queued ≠ committed; the early-return branch bypasses it.
- Their fix (drop the early returns so a confirmed localStorage copy always exists; only a real `writeBigIdb` completion may set backend "IndexedDB") is safe — the localStorage path is already fully implemented below both early returns. Merging note: fix together with U6 (one root cause: `setBig`+`idbOk` used as a commit receipt); keep as one merged entry with four locations (flush export, histStoreWriteRaw, bbQxStoreSave, bbStoreSave).
## U21: SofaScore paste ingests records before league/gender validation (their Medium)
Verdict: **PARTIAL** (ordering issue real; damage contingent on reader filtering).
- Verified at index.html:12103–12104: `let events = ssExtractPastedEvents(parsed); try { bbStoreIngest(events, "paste " + side); } catch (_bbSI) {}` — ingestion precedes `ssFilterEventsToSelectedLeague` (12118) and the gender/competition checks (12135+). A rejected paste does mutate the shared history store, and the empty catch hides it. Their locations are exact.
- Correction to their damage claim: ingested records carry their own competition id (`ut`, 2432) and the quarter-store consumers filter by the active namespace (`__bbQxActiveNamespace`, 2460), while team-history consumers filter by league/season on read. So foreign records are mostly inert rather than actively contaminating — the residual risk is unfiltered consumers and store bloat, plus the "rejected paste silently wrote data" integrity violation itself.
- Their fix (move `bbStoreIngest` after all validation, ingest only the accepted array) is correct, cheap, and safe — the later re-assignment `events = applied.events` (12110) shows the pre-validation array can even be the WRONG array (search-paste path), strengthening the case. Severity: Medium at most, Low-Medium realistic.

## U22: later duplicate applyTunerProposalFromUI treats failure objects as success (their Medium)
Verdict: **REAL** (CONFIRMED BUG — G1 duplicate definition, later override loses the error contract).
- Verified at index.html:13773–13798 (first, correct): `const result = applyTunerProposal(league); if (!result.ok) { engineDebug(...); alert("Apply failed: " + result.reason); return; }`.
- Verified at index.html:13868–13881 (override): `if (applyTunerProposal(league)) { if (typeof renderConfigsPanel === "function") renderConfigsPanel(); }` — `applyTunerProposal` returns `{ok:true,...}` OR `{ok:false,reason}` (13725–13727, 13645–13650); both truthy → failure renders as success, error path dead. The override also drops the `getStoredTunerProposalRaw` guard.
- Their fix (restore the result-inspecting handler) is exactly the earlier version — correct. Severity Medium confirmed: failed parameter promotion silently looks applied.

## U23: tuner rollback leaves persisted history/last-applied metadata (their Medium)
Verdict: **REAL** (Low-Medium; misleading audit trail).
- Verified at index.html:13683–13698: `rollback()` restores only `TUNABLE_PARAM_REGISTRY` + `g_tunableParamLeagueOverrides` (then re-saves them). Verified at 13718–13721: `recordTunerAppliedHistory(appliedRecord)` and `persistTunerLastApplied(...)` write localStorage BEFORE the proposal write at 13730+, which can throw (quota) → catch path runs rollback → history/last-applied keys keep claiming an application that was rolled back.
- Their fix (snapshot the two raw localStorage values before the try, restore them inside rollback including absence) is correct and complete. Severity Low-Medium: wrong audit metadata, no direct pick damage, but canary/audit screens act on false history.

## U24: selectBestConfig filter reads the entries KEY instead of the score record (their Medium)
Verdict: **REAL** (CONFIRMED BUG — classic destructuring defect).
- Verified at index.html:15378–15379: `const qualified = Object.entries(scores).filter(([ d]) => (d.observations || d.count || 0) >= TUNER_REQUIRED_SAMPLE && (d.netDelta || 0) > 0)` — `d` is the key STRING; `.observations`/`.netDelta` are undefined → filter is always false → no candidate can ever qualify. The very next `.map(([key, d]) => ...)` (15380) destructures correctly, proving the mismatch.
- Their proof (candidate with 30 observations vs required 25, selection returns null) matches the code deterministically — hand-verifiable: `("keyString").observations` is undefined, `undefined || 0 >= 25` false.
- Their fix (`.filter(([, d]) => ...)`) is exactly right, one character-class change, no side effects. Severity Medium confirmed: tuner config promotion is silently dead — every eligible candidate is dropped.
- Dedupe note: this is a distinct tuner bug from U22/U23; keep separate.

## U25: runRetrospectiveAnalysis always exits via the always-defined disabled scheduler (their Medium)
Verdict: **REAL** (CONFIRMED BUG — feature permanently dead).
- Verified at index.html:16155–16156: `async function runRetrospectiveAnalysis(pick) { if (typeof bbLrScheduleRefresh === "function") { bbLrScheduleRefresh(); return; }` and at 20100–20103: `function bbLrScheduleRefresh() { ... clearTimeout ...; g_bbLrTimer = null; return null; }` — the disabled-learner stub is ALWAYS defined, so the typeof guard is always true and the function returns before reading `pick.snapshot`.
- Reachability verified: live callers at index.html:29918 and 30902 (`await runRetrospectiveAnalysis(...)`) — settlement-time paths. The entire retrospective body (including its `updateCandidateScore` caller) never executes.
- Their fix (await the scheduler result, then continue) is correct; the stub returns null so `await Promise.resolve(null)` proceeds immediately. Severity Medium confirmed: a whole scoring path is silently skipped while appearing wired in.

## U26: withRaidTimeout lets the timed-out operation keep mutating shared state (their Medium)
Verdict: **REAL** (DESIGN FLAW / race).
- Verified at index.html:21588–21595: the wrapper races a timer against the promise and never aborts the underlying work — on timeout, `fn()` keeps running.
- Verified at index.html:21663–21671: `runStage` catches the rejection, logs, and proceeds; the `finally` at 21698–21701 releases `g_bbRdSaveHold` while timed-out stages (e.g. `refreshTrackedPickResults`, which settles picks and writes tracker state) may still be in flight. A late settlement can then land after the save hold is gone and after later stages (archive sweep) have run — inconsistent buckets/queues.
- Their fix (AbortController + post-await generation checks before every shared-state write; hold release only after settle-or-acknowledged-cancel) is the correct architecture. Severity Medium confirmed.
## U27: forced tracker hydration overlap; older run clears newer shared promise (their Medium)
Verdict: **REAL** (race; Low-Medium).
- Verified at index.html:26966–26972: force path races the in-flight promise with a 25 s cap, then UNCONDITIONALLY overwrites `g_trackerHydratePromise` with a new run while the old one may still execute.
- Verified at index.html:27101–27104: the run's `finally { archiveExpiredTrackedPicks(); renderTrackedPicks(); g_trackerHydratePromise = null; }` clears the shared slot unconditionally — so an OLD finishing run nulls the slot owned by a NEWER in-flight run, letting a third caller start a third overlapping hydration. Two overlapping runs also both write `g_trackerState` (merge + save at 27073–27090) in completion order, so a stale load can overwrite a newer snapshot.
- Their fix (generation/owner-specific slot clear + stale-generation write guard) is correct. Reachability: force refresh button + auto-hydration overlap — plausible. Severity Low-Medium (their Medium slightly high; overlapping windows are bounded by the 25 s race).

## U28: manual settlement accepts an arbitrary score whenever status is Push (their High)
Verdict: **REAL** (guard bypass; Medium-High).
- Verified at index.html:29648–29652: `if (!["win","loss"].includes(finalStatus)) return { ok: true };` — every non-win/loss status (including "push") is accepted before the score is parsed, the market identified, or the derived result compared to the line. A user can store Push on a 110–100 FT game with an Over 200 line (actual WIN).
- Their fix (validate all three statuses against score+line; reject when `actualForMarket()` cannot derive a result instead of defaulting to ok) is correct. Damage confirmed: corrupt W/L/P counts, ROI and calibration labels in the tracker ledger. Severity: I rate Medium-High rather than their High — it requires the user to actively enter a contradictory status, but the validator exists precisely to catch that.

## U29: second-half projection clears manual inputs before reading them; validity flags hard-coded false (their Medium)
Verdict: **REAL** (CONFIRMED BUG — manual 2H input route dead and destructive).
- Verified at index.html:37465–37469: `bbClearSecondHalfInputSeries();` runs BEFORE `bbReadH2InputSeries("a2HScored")` etc., so the reads always get "" — and 37470 hard-codes `var manualAValid = false, manualBValid = false;`, so the manual branch at 37499–37500 can never execute. User-entered series are erased on every calculation.
- Their proof matches exactly (fields emptied, result `team_ids_unresolved` when ids missing). Their fix (read+validate first, derive flags from the series, clear only on explicit reset) is correct. Severity Medium confirmed.

## U30: OMEGA lab rows lack `cap`; walk-forward prior-play set is always empty (their Medium)
Verdict: **REAL** (CONFIRMED BUG — lab evaluates without its trap context).
- Verified at index.html:51080–51083: `labRows()` row object has NO `cap` property (b, m, mk, t, line, p0, thr, actual, played, baseRes, odds, teamA, teamB, roleA, league, competitionId — enumerated; no cap).
- Verified at index.html:51335: `while (j < PR.length && PR[j].settledAt < rows[i].cap) { W.add(PR[j]); j++; }` — `rows[i].cap` is undefined → every comparison false → `W` never receives a play → `W.best(...)`/`W.streak(...)` are always null/empty for all rows. The lab's trap-suppression analysis runs without prior-play context, so its tuning conclusions don't represent the sequential policy.
- Their fix (`cap: Number(b.capturedAtMs)` in the row; the filter already guarantees `fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs`) is correct and minimal. Severity Medium confirmed.

## U31: OMEGA Core Lab trains on settlements not available at holdout capture time (their Critical)
Verdict: **REAL** (INCORRECT FORMULA / TIME LEAK — Critical per C5; the leak inflates lab evidence that promotes live parameters).
- Verified at index.html:51427–51435: the raw filter requires `m.settledAt` parseable but never compares it to any capture time; rows are sorted by EVENT START `t` (51463) and `fitScope` (51437–51449) trains on `err(def, 0, cut)` / `err(th, 0, cut)` — the first 60% by event-start order, with zero settlement-time restriction. A training row settled after a holdout prediction's `cap` (which IS retained on each row, 51463) still influences the configuration chosen for that holdout.
- Consequence confirmed in code: `PROVEN` requires `ci.low > 0 && ci.mean >= 0.15` on diffs computed from those leaks; `res.best` is promoted into `S.core.applied` → live core projections use leak-tuned weights.
- Their fix (parse `settledAtMs` onto each row; restrict the training slice to `settledAtMs < min(holdout caps)`; return GATHERING when insufficient) is correct and matches the engine's own leak rules elsewhere (cf. bbSignalLearnedAt). Severity Critical confirmed under the audit's TIME LEAK RULE.
- Nuance their report missed: the same leak applies to the per-competition sub-scopes built right after (byComp loop at 51465+) — the fix must be inside `fitScope` (which they do propose), so all scopes are covered.

## U32: OMEGA/P10 aggregate cache signatures miss in-place content changes (their High)
Verdict: **REAL** (Medium-High; staleness on same-shape edits).
- Verified at index.html:51111: `key = raw.length + ":" + raw.slice(-40) + "|Q:" + ... + "|L:" + ledgerBatches.length + ":" + ledgerSettled + ":" + ledgerLatest;` and 51114: `if (FB && !force && FB.key === key) { FB.checkedAt = Date.now(); return FB; }` — a same-length mid-file score edit (99→98) with unchanged tail/counts/latest timestamps produces an identical key → stale FB served indefinitely (the 5 s TTL re-check compares the same key). Same for `stateSignature` (54435–54441): batches.length/latestCapture/latestSettle/lastTrainingAt only.
- Trigger realism: provider score corrections re-ingest with same digit counts — plausible, though not everyday. Damage: stale facts/p10 index until reload.
- Their fix (cyrb53 over full canonical content) is correct; ONE caveat they missed: the content hash now runs on every post-TTL loadFacts call and stringifies the whole ledger (potentially MBs) — keep the 5 s throttle (they do) and consider caching the hash per store revision to avoid a main-thread stringify every 5 s. Severity: Medium (their High overstates frequency, the mechanism is real).
## U37: Stage10 canonical history filters by event-start time; fail-open when cutoff unresolved (their Critical)
Verdict: **REAL** (time leak; severity High, downgraded from their Critical — leak window is intraday).
- Verified at index.html:55475: `const date=first.date || first.timestamp || first.startTime || null; const dateMs=msOf(date); if(!Number.isFinite(dateMs)||dateMs<=0)return;` — chronology is event start ONLY; no settlement/availability time exists anywhere in the candidate record (55522–55530: `overtime:merged.overtime===true, timestamp:dateMs` — confirmed no settledAt field).
- Verified at index.html:55533–55535: `const eligible=Number.isFinite(cutoff)?candidates.filter(r=>r.timestamp<cutoff):candidates;` — fail-open when cutoff unresolvable (all completed records admitted) and start-time-only when resolvable.
- Leak mechanics corrected: a game STARTING before the cutoff but FINISHING after it leaks. In basketball that window is ~2–2.5 h (same-day games) — for a historical prediction with an intraday cutoff, any game that tipped earlier that day and was still live at the cutoff is admitted with its final score. Day-granular historical predictions are mostly safe. Real, but narrower than "any earlier-starting game".
- Their fix has a flaw they missed: requiring `first.resultAvailableAt || first.settledAt || first.completedAt` and `return`-ing otherwise will discard nearly ALL records, because the stage-10 source records (provider rows) generally do not carry those fields — verified: nothing in the canonicalize input reading at 55440–55475 references such fields. Proportionate fix: add `settledAtMs: dateMs + leagueGameAvailabilityMs` (event start + regulation duration + buffer, e.g. +3h) and filter `r.settledAtMs < cutoff`; fail closed (empty sample, integrity failure) when the cutoff is unresolvable. Same leak protection, no mass exclusion.
- Dedupe: related in spirit to U8 but a different mechanism and location; keep separate.

## U38: full-game sim discards the supplied overtime allowance; publishes regulation-only probabilities (their Critical)
Verdict: **PARTIAL** — mechanics accurate, verdict WRONG. This is a disclosed, test-asserted design contract, not an accidental discard.
- What checks out: index.html:4670 `var _otTeamA=0,_otTeamB=0,_otTotal=0;` with `_configuredOt*` computed at 4668–4669 and consumed ONLY as a diagnostic (meta `configuredAllowanceDiagnostic`, 4948); samples are regulation-only (`fullA=regulationA+_otTeamA`, 4831); caller passes `overtimeTeamAAllowance:_p10OTTeamA` (39827); sim means overwrite `ftCalc.projAFT` (39844).
- What their report missed (decisive): index.html:1025–1027 `function bbOtAllowance(league, marketKey, margin) { return 0; }` and the self-test at index.html:42079: "regulation-only contract: analytical OT allowance is zero for every market and margin" asserting `bbOtAllowance("nba","ft",1) === 0` etc. The "supplied" allowances are contractually ZERO — `_p10OTTeamA/_p10OTTeamB` (39725–39726) are also 0. Nothing is discarded; there is nothing to discard. The regulation-only scope is disclosed in the sim metadata (`fullGameSettlementScope:"REGULATION_MODEL_FOR_ALL_MARKET_LINES; EXTERNAL_SETTLEMENT_USES_OFFICIAL_MARKET_RULES"`, `pointsAddedToSamples:false`) and enforced by tests.
- Their example is also wrong: with an OT allowance of 0 and regulation means 100+100, the sim does NOT claim "100% UNDER 205 then OT lands 220" — it reports the regulation distribution honestly; the metadata explicitly hands official OT-inclusive settlement to the operator.
- Their fix (fail-closed block of every ft/team/winner/handicap/w_ou market unless explicitly regulation-only) would silence the engine's ENTIRE core output — it contradicts the deliberate, test-asserted design contract and must NOT be applied.
- Residual, legitimately reportable residue (design note, Low-Medium): `bbSportyStampSettlementScope` (3048–3049) defaults an uninformative market description to `scope || "regulation_only"` with source label `sportybet_general_rule_default_regulation_only`. The label is honest about being a default, but if SportyBet settles basketball FT totals OT-inclusive, the regulation-only model carries a small systematic UNDER-side bias (~1.5–3 pts on totals). The proportionate improvement — implementing real per-league OT allowances inside `bbOtAllowance`, whose plumbing already exists end-to-end — is a modeling enhancement, not a bug fix.

## U39: w_ou settlement pushes the combined selection on a total push even when the winner leg loses (their Critical)
Verdict: **REAL** (CONFIRMED BUG — settlement wrongness in live paths; sibling code proves it).
- Verified at index.html:30852–30853 (tracker core settlement): `const _wTotal = sHome + sAway; if (Math.abs(_wTotal - marketLine) < 1e-9) { pick.actualScore = "Push (...)"; pick.engineResultStatus = "push"; return "push"; }` — the total-push early return fires BEFORE the winner leg is ever evaluated. Team A loses by 15 with total exactly on the line → recorded "push".
- Verified at index.html:48255 (`bbALScoreWinnerTotal`): `if (Math.abs(total - line) < 1e-9) return "PUSH";` before the winner check — identical defect in the learner ledger.
- Verified at index.html:4651–4653 (`bbUnifiedSimJointWou`): `if (winner && total===line) push++; else if (winner && ...) win++; else loss++;` — the engine's OWN simulator grades winner-loses + total-push as LOSS. Two settlement sites contradict the simulator (C1 sibling disagreement).
- Correct combined-market rule (push leg removed, bet resolves on the remaining leg): winner-leg win + total push → PUSH; winner-leg loss + total push → LOSS. Their fix implements exactly this at both sites, with `bbUnifiedSimJointWou` already correct. Severity: Critical confirmed — real losses recorded as refunds corrupt ROI, calibration labels, and learner training data in normal settlement.
## U40: missing ESPN live scores coerced to zero; partial updates erase the other side (their Medium)
Verdict: **REAL** (CONFIRMED BUG).
- Verified at index.html:26905–26906: `const _pHomeScore = _pHome ? parseFloat(_pHome.score) || 0 : null;` (and away twin) — a present competitor with `undefined`/`null`/`""` score becomes 0; the full-replace branch (26910–26926) writes it into `g_liveGameStatus`; the renderer's finite check passes → a fabricated "0 : 0" displays.
- Verified at index.html:26933–26940: the clock-frozen update branch replaces BOTH sides whenever `_pHomeScore !== null`, so an away-competitor-missing update assigns `existing.awayScore = null`, erasing a known away score. Same `parseFloat(...) || 0` pattern at 31170–31171 in `refreshTrackedPickResults`.
- Their fix (presence-aware `bbParseTrackedLiveScore` helper + per-side preservation on partial updates) is correct and preserves genuine 0s. Severity Medium confirmed: settlement helpers read `g_liveGameStatus` scores, so fabricated 0s can also feed premature settlement checks.

## U41: heavy-task lease expires after 120 s while the job continues (their Medium)
Verdict: **PARTIAL** (observation real; the 120 s expiry is intentional, and their remedy is more dangerous than the disease).
- Verified at index.html:9–13: `acquire`/`busy` treat the owner as gone after 120 000 ms; no caller renews. Their mechanics are correct.
- What their report missed: the 120 s expiry is a deliberate anti-deadlock guard — this engine has MANY swallowed catches and legacy call paths; without expiry, one early return or throw that skips `release()` would permanently wedge every heavy job (training, labs, backtests) for the whole session. The expiry trades a rare overlap for guaranteed recovery — a defensible design choice, exactly like the `g_bbTk3SnapLoading` finally-clear and the durable `hydrate` patterns.
- Their own proof concedes UNPROVEN that any deployed job exceeds 120 s. Note also their proposed lock (no expiry at all) removes the recovery property; combined with `bbBrRun`'s current non-finally cleanup, it would strand the lock on the first exception — worse than the status quo.
- Proportionate improvement (not a bug fix): renew the lease at each yield point (`bbALYieldToBrowser`, the row loops) via `window.bbHeavy.heartbeat(name)`; keep the expiry as the fallback. Verdict: not a defect as shipped.

## U42: learner IDB transaction failures bypass the fallback queue (their High)
Verdict: **PARTIAL** (gap real, damage overstated — a second durable mirror exists).
- Verified at index.html:47326–47337: `tx.onerror`/`tx.onabort` → `fin(false)` with only a warning; the localStorage fallback queue is reachable ONLY when `bbALDB` is falsy. The missing-fallback claim is real.
- Mitigation their report under-credits: index.html:47316 `try { if (window.bbDurable) window.bbDurable.mirrorBatch(batch); } catch (_dm) {}` runs for EVERY batch BEFORE the IDB path — the batch is mirrored into the separate `BB_DURABLE_V1` ledger store, and `syncLedger` (288–319) restores mirror-only batches into local state at startup when `mirrorN > local.length`. A transient bbALDB transaction failure therefore usually leaves a recoverable copy. Residual risk: mirror write failing too (different database, lower probability) or count-equal divergence (U9).
- Their fix (route failed tx batches into the fallback queue with an idempotent `fin`) is correct and worth applying. Severity: Low-Medium, not High.

## U43: learner fallback flush discards queued batches before confirming the write (their Medium)
Verdict: **REAL** (Low-Medium with the same mirror mitigation as U42).
- Verified at index.html:47201–47220: `bbALFallbackBatchWriteQueue.clear()` and `bbALFallbackBatchWriteResolvers.splice(0)` happen BEFORE `localStorage.setItem`; the catch only warns + resolves false and never restores the queue — a failed flush empties the in-memory recovery queue, and the pagehide path (50506) uses this same function.
- Mitigation: `bbALPutBatch` mirrors every batch via `bbDurable.mirrorBatch` (47316) before queueing, so startup recovery can usually restore them (same caveat as U42).
- Their fix (restore failed batches into the queue + bounded retry, resolve-once guarantee) is correct. Severity Low-Medium.

## U44: PWA startup restore can overwrite input made during the async restore window (their High)
Verdict: **PARTIAL** (mechanism real; reachability narrow).
- Verified at index.html:55147–55152: `boot()` runs `loadLatestState().then(...)` and installs the `markUserInteraction` listeners (pointerdown/keydown/touchstart) only INSIDE the callback, after `restoreNow(state)`; verified at 55111–55135 (`restoreNow`) that it applies all controls/sections/results with NO `userInteracted` guard. So input typed between page load and the async restore completing is overwritten.
- Reality check: `idbGet` is a single IndexedDB read (typically single-digit ms); the vulnerable window is tiny, though real on slow devices with a large saved state. Also restore overwriting is only harmful if the user touched the SAME controls within that window.
- Their fix (install the interaction guard before starting the async load; skip restore when `userInteracted`) is correct and cheap. Severity: Low-Medium, not High.
## U45: learner hydration treats metadata/cursor read errors as success; persists partial or default state (their High)
Verdict: **REAL** (SILENT FAILURE / DATA INTEGRITY RISK).
- Verified at index.html:47524–47567: `mr.onerror = function () { metaDone = true; done(); };` and `br.onerror = function () { batchesDone = true; done(); };` — error flags indistinguishable from success; `done()` then assigns `g_bbAL.batches = batchesVal` (possibly partial), sets `dbStatus = "IndexedDB persistent"`, and calls `bbALSaveMeta()` — which writes the CURRENT (default) metadata over stored metadata when the meta read failed. The init promise resolves true.
- Damage confirmed in code: a cursor failing mid-iteration yields a partial ledger used for training; a metadata read failure overwrites calibration metadata with defaults. Mitigation: per-batch durable mirroring (`mirrorBatch`) allows partial recovery via syncLedger, but the default-metadata overwrite has no mirror.
- Their fix (separate `readFailed` flag; on read failure preserve existing state, skip bbALSaveMeta, resolve false with warning) is correct and complete. Severity High confirmed.

## U46: threshold trainer requests family buckets that bbALBucket never produces (their Medium)
Verdict: **REAL** (CONFIRMED BUG — four training families permanently starved).
- Verified at index.html:47141–47144: `bbALBucket` returns `BB_AL_MARKETS.has(mk) ? mk : null` — exact child keys only (47013–47018: ft,h1,h2,team_a,team_b,h1_team_a,h1_team_b,q1–q4,q1_team_a,q1_team_b,hq,lq,winner,handicap).
- Verified at index.html:49543: `thresholdBuckets = ["ft","h1","team","h1team","winner","quarter","qext"]` — the four family names can never equal a `bbALBucket` result, so `bbALGetThresholdEvents` (48688–48693: `bbALBucket(m.marketKey) === bucket`) collects 0 events for team/h1team/quarter/qext forever.
- Verified at index.html:52597 (runtime wrapper): the threshold APPLICATION path groups child keys into exactly those family names (`/^h1_team_/.test(mk)?"h1team"`, `/^team_/? "team"`, `/^q[1-4]$/"quarter"`, `/^q1_team_/"qext"`) — proving the families are the intended contract and the trainer's bucket mapping is the defect (sibling disagreement, C1).
- Their fix (map child keys to families in bbALBucket, average legacy child-key multipliers in bbALActiveMultiplier) is correct and consistent with the runtime mapping. Severity Medium confirmed: team-total, 1H-team-total, quarter and qext thresholds never learn.

## U47: SofaScore history discards valid FT/H1/H2 games when quarter splits are missing (their Medium)
Verdict: **REAL** (over-strict shared filter; conservative-direction sample loss).
- Verified at index.html:10683–10701: `_sofaCompleteSameGame` requires valid halves AND, for 4-period leagues, four quarters reconciling to the regulation totals; 10702–10706: `const _sofaCanonicalGames = games.filter(_sofaCompleteSameGame).slice(0,5); const ftRows = _sofaCanonicalGames; const h1Rows = _sofaCanonicalGames; const h2Rows = _sofaCanonicalGames;` — one maximal filter gates every market history.
- A game with verified FT and H1/H2 but absent quarters (h1Valid true, qValid false → q fields null, 10667–10670) is excluded from FT/H1/H2 histories too, despite those values being independently validated at 10648–10655.
- Their fix (per-market eligibility predicates: ftRows by FT validity, halfRows by half validity, qRows strict) is correct. Direction note: this bug reduces sample sizes (conservative), it never fabricates values — severity Medium confirmed, not higher.
- Dedupe: distinct from U2/U3 (coercion fabricating zeros) — this is the opposite failure (over-restriction). Keep separate.

## U48: bbSampleStats lacks the members applyBBMarketGate consumes; trap gate throws for n>=5 samples (their High)
Verdict: **DUPLICATE of my Issue (M4)** — same root cause, same location, same consequence.
- Verified: identical to my M4 (report-final.md: `bbSampleStats` line 24257 returns only `{n,mean,values}`; sole consumer `applyBBMarketGate` at 24554–24579 calls `S.share(...)` (24560, 24569–24570), reads `S.min`/`S.max` (24561–24562) and `S.med`/`S.sd` (24579); per-pick catch at 24680 swallows the TypeError into `status:"UNVERIFIED"` + GATE_ERROR). My M4 was Executed-proved with the same failure mode ("S.share is not a function"), same fix (provide share/min/max/med/sd on bbSampleStats).
- Their "every sufficiently large sample" framing matches M4's "as soon as a pick has a usable trap sample (n>=5)". Counted once in reconciliation; their fix adds nothing beyond M4's.

## U49: Settlement refresh duplicates every settled active pick in the accuracy log (their High)
VERDICT: DUPLICATE of my Issue 8 (M8, identical mechanism, identical sink).
- Confirmed at index.html:31241-31260: inside `if (changed || archivedChanged)` the code loads the existing log and appends EVERY settled active pick, not only the changed ones; `changedPicks` is passed to forceTrackerSaveNow but ignored for the log. Consumers (BB_CALIBRATION_METRICS, last-100 win-rate/Brier, retrain cadence) double-count old outcomes - exactly M8.
- Fix review: their fix (build from changedPicks + upsert by stable pickId) matches the substance of my M8 fix. Accept as the same issue; my M8 entry stays canonical.

## U50: Full manual settlement bypasses winner-alias validation; contradictory HOME/AWAY result accepted (their High)
VERDICT: REAL (High, CONFIRMED BUG). NEW to my report; merges with their U28 (same function, same fix) into one finding.
- Confirmed by code read: the ordinary path calls the shared validator - index.html:29705-29707 `const score = await promptManualSettleValue(...); const _validation = bbValidateManualSettlementScore(pick, status, score);`. The full re-settle handler settleTrackedPickManualFull (29712-29805) NEVER calls it (grep: the only call sites are 29707 in the ordinary path).
- The bespoke check at 29763 `const _hm = _scoreStr.match(/(-?\d+(?:\.\d+)?)\s*[-:]\s*(-?\d+(?:\.\d+)?)/); if (_hm && _mk === "winner") {...}` runs only for numeric scorelines. For a HOME/AWAY alias `_hm` is null, and the else-branch calls actualForMarket, which returns NaN for winner markets by design (actualForMarket 15629: `if (mk === "winner") return NaN;`), and only checks over/under sides - so a typed `L` with score `HOME` on a home-side winner pick is committed unvalidated, while the shared validator (29663-29669) rejects exactly that: `const implied = enteredSide === selectedSide ? "win" : "loss"; if (implied !== finalStatus) return { ok: false, ... }`.
- Fix review: their fix is correct and minimal - insert the same shared-validator call (mirroring 29707) after finalStatus is parsed and before applyManualSettlementToTrackedPick. Their line numbers are shifted (~+30..+60). Accept.

## U51: Q4/HQ/LQ settlement waits for OT or final status (their Medium)
VERDICT: REAL (Medium, CONFIRMED BUG). NEW.
- Confirmed at index.html:30186-30196: `periodHasEnded` is computed (30186) and used for Q1-Q3 (30189) and H2 (30193-30196) via `(p === n && periodHasEnded)`, but 30191 is `if (key === "hq" || key === "lq" || key === "q4") return p > regP;` - it ignores periodHasEnded, so with regulationPeriods=4 and the Q4 clock at 0:00 (p === regP === 4) the predicate stays false until OT begins or the status turns final. These markets are regulation-only by contract (manualSettlePeriodLabel describes them as no-overtime).
- Fix review: their fix `return p > regP || (p === regP && periodHasEnded);` is correct and consistent with the Q1-Q3/H2 siblings. Accept verbatim.

## U52: Tracker restore preserves attacker strings rendered unescaped in the report (their High)
VERDICT: DUPLICATE of my Issue 14 (M14) - same sink, two of the same three fields; rival adds one field and one vector.
- Already reported by me: M14 covers `${p.actualScore}` (29084) and `${p.confidenceGrade}` (29087) unescaped into innerHTML with the adjacent safeText siblings proving the row's escape-then-interpolate contract.
- New material in their version: (1) field `sampleTier` at 29090 `${p.sampleTier ? String(p.sampleTier).toUpperCase() : "—"}` is also unescaped; (2) the restoreFrom (53527-53540) -> mergeTrackerStates -> normalizeTrackerState -> ensureTrackedPickKeys (25252-25253 `const next = { ...pick };`) chain preserves arbitrary attacker-supplied properties from an imported JSON backup verbatim, then calls renderTrackedPicks - a third injection vector beyond my manual-settle and cloud-sync vectors. Both additions are correct and worth merging INTO M14 (escape sampleTier too; name the backup-import vector).
- Their proof (payload preserved through ensureTrackedPickKeys) is consistent with the source. Their proposed fix is identical in mechanism to mine; accept with the sampleTier addition.

## U53: Reverse Intelligence deletes saved booking codes after transient lookup failures (their Medium)
VERDICT: REAL (Medium, DATA INTEGRITY RISK). NEW.
- Confirmed by code read: revFetchCodes (index.html:46326-46331) collapses every bbSportyGetBookingCode failure to {code,error}; bbSportyGetBookingCode (46523-46536) throws on TRANSPORT failures too ("Could not read the SportyBet booking code: ..." for timeouts/5xx after its tries:3 retry) - only its message text distinguishes a definitive 404/invalid code. Both refresh paths then delete on ANY error: revRefreshTotals 46356-46358 (`var failed = {}; got.forEach(function (g) { if (g.error) failed[g.code] = 1; }); if (Object.keys(failed).length) { revLoaded = revLoaded.filter(function (c) { return !failed[c]; }); revLoadedSave(); }`) and revShuffleBook 46435-46437 repeats it verbatim. A transient worker outage persists the emptied list (revLoadedSave).
- Fix review: their fix (never auto-delete on error; keep codes, exclude errored responses from revCollect - which already happens at 46344 `if (g.error) { notes.push(...); return; }`; remove only via explicit user controls) is correct. Refinement: the error MESSAGE is available, so the only auto-removal that could be kept is for definitive invalid/expired responses (message matches 404/invalid/expired); transport failures must never remove the code. Accept with that refinement.

## U54: OMEGA coreCanary references compOf outside its lexical scope; aborts the backtest job (their High)
VERDICT: REAL (High, CONFIRMED BUG). NEW.
- Confirmed by code read: `const compOf` is declared inside runCoreLab (index.html:51428); coreCanary (51493-51507) is a sibling function in the same OMEGA closure and evaluates `compOf(b) === _scopeComp` (51497) whenever a canary is active (51495 `const c = S.core.canary; if (!c) return;`), a scope league is set, and a row passes the earlier predicate terms. No try/catch inside coreCanary; the ReferenceError propagates.
- Damage path confirmed: runJob calls `watchdog(rows); coreCanary(); tunerAutopilot();` inside its try (51769), so the throw jumps to the catch at 51771 - `S.job = { running: false, error: ... }` - skipping `S.lab.lastSig = sig`, the completion bookkeeping, `setTimeout(catchUpSettle, 1500)` and tunerAutopilot. In tick() (51783) the canary call is also inside try/catch -> noteError only. The canary object stays non-null (the `S.core.canary = null` reset at 51507 is never reached), so every subsequent tick/job re-throws while a matching row exists: the backtest job can never complete once it promotes a config with a scoped canary. Exactly as claimed.
- Fix review: their fix (hoist the competition extractor to the shared OMEGA closure scope, use it in both runCoreLab and coreCanary) is correct and does not change either function's behaviour. Accept.

## U33: Data-quality badge builders disabled by unconditional returns (their Low)
VERDICT: REAL mechanism (Low), with a classification caveat.
- Confirmed at index.html:53266 `window.bbDqChipHtml = function (p) { return ""; try { ... } catch (e) { return ""; } };` and 53268-53270 `window.bbDqChipEl = function (info) { return null; try { ... } catch (e) { return null; } };` - the kill-switch returns precede the try, so the entire implementations are unreachable; consumers (27929, 38525) render no badge.
- Caveat: the shape (`return ""; try {`) is a deliberate kill-switch, not an accident. Under my audit policy pure dead code is not reported, BUT dead code that blocks intended behaviour IS reported, and here the feature contract (quality page documents DQ H/M/L badges; call sites still invoke the APIs) is silently unmet. That makes it reportable at Low.
- Fix review: their fix (remove the two kill-switch returns, keep the implementations) is correct IF the badges are meant to be live. If the disable is deliberate, the required fix instead is to stop calling the dead APIs and remove the UI copy promising badges. Either way the current state (promised UI, invoked API, hard-wired empty result) is the defect. Accept with that note.

## U34: OMEGA kvSet does not fall back to localStorage when an open-IndexedDB transaction fails (their Medium)
VERDICT: REAL (Medium, SILENT FAILURE). MERGES with their U13 (same function, complementary failure half) into one kvSet finding.
- Confirmed at index.html:50768: `if (!db) { try { localStorage.setItem("BB_OMEGA_KV_" + key, ...); } catch (_e) {} return; } return new Promise((res) => { ... tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (_e) { res(false); } })` - when the DB OPENS but the transaction fails, the localStorage fallback is never attempted and the write resolves false.
- Caller side confirmed: runLab awaits the checkpoint write without branching on the result, and my U13 entry already covers the caller-ignores-false half. One root area -> one issue: "OMEGA KV checkpoint writes have no cross-backend fallback and callers ignore the failure".
- Fix review: their replacement kvSet is correct (try IDB first, fall back to localStorage on any IDB failure, return true only when a backend retained the value). Accept; apply together with making the runLab checkpoint caller honour the boolean.

## U35: OMEGA kvGet ignores the localStorage recovery copy once IndexedDB opens (their Medium)
VERDICT: REAL (Medium, DATA INTEGRITY RISK). Pairs with U34 as the read-side half of the same KV design gap.
- Confirmed at index.html:50769: `if (!db) { try { return JSON.parse(localStorage.getItem("BB_OMEGA_KV_" + key) || "null"); } catch (_e) { return null; } } return new Promise((res) => { ... rq.onsuccess = () => res(rq.result == null ? null : rq.result); rq.onerror = () => res(null); ... })` - with an open database, an IDB miss or error returns null and the `BB_OMEGA_KV_<key>` fallback copy (written during an outage per the kvSet !db branch) is never consulted. A checkpoint saved during an outage becomes permanently invisible.
- Fix review: their fix is correct in mechanism (on IDB miss/error, read the fallback and migrate it to IDB). Two cautions their text already covers: only migrate on MISS (never overwrite a newer IDB record - their code does check `rq.result != null` first), and keep the fallback copy until the migration write commits. Accept.

## U36: PWA workspace saveNow clears dirty state and reports success when both backends fail (their Medium)
VERDICT: REAL (Medium, SILENT FAILURE). NEW.
- Confirmed at index.html:54927-54946: `dirty = false; firstDirtyAt = 0;` executes BEFORE any persistence attempt; the localStorage write is wrapped in try/catch with a lite-state retry that is itself swallowed (`catch (_lsFull) { try { localStorage.setItem(LS_KEY, safeStringify(liteState(state))); } catch (_lsLiteFull) {} }`); `persistIdb(state)` is fire-and-forget (`function persistIdb(state) { idbPut(state).catch(function () {}); }` 54926); then `lastStateText = compare; return true;` runs unconditionally. Net effect: with both backends failing, the save reports true, the dirty flag is cleared, and the unchanged-fingerprint guard (`if (compare === lastStateText) return true;`) suppresses all retries of the identical state - data loss presented as success. Also confirmed: liteState (54922-54924) includes `results` and `runtime`, so it is NOT a size-reduced fallback.
- Fix review: their fix is correct in mechanism (persist first, clear dirty/lastStateText only after a backend confirms; make persistIdb report success). Accept; their rewritten saveNow drops the full-then-lite LS ordering, so apply the commit-rule logic onto the EXISTING write structure rather than adopting their whole function verbatim.

## U55: normalizeTeamName strips `&` before the `& -> " and "` replacement can run (their Low)
VERDICT: REAL (Low, CONFIRMED BUG). NEW.
- Confirmed at index.html:23641-23651: the chain is `.replace(/\ba&m\b/g, "a and m")` then `.replace(/[.''()<>&"]/g, "")` then `.replace(/\bsaint\b/g, "st")` then `.replace(/&/g, " and ")`. The character class removes every `&`, so the later `.replace(/&/g, " and ")` is dead code. "North & South" -> "north south" but "North and South" -> "north and south": exact-match callers (fixture selection, team identity) fail on the &/and spelling difference. Note the special case `\ba&m\b` is ordered first and survives, proving the intent was &-to-and equivalence and the ordering is the defect.
- Fix review: their reordered chain (a&m first, then & -> " and ", then strip punctuation) is correct and minimal. Accept.

## U56: Validated learner shares team/matchup residual corrections across competitions with identical team names (their High)
VERDICT: REAL (High, DESIGN FLAW / LIKELY BUG). NEW.
- Confirmed by code read: bbALTeamKeys (index.html:48791-48793) is name-only `return [bbALNormalizeName(sample.teamAName), bbALNormalizeName(sample.teamBName)];`; training aggregates by bare name (teamAgg, 48827-48828) and stores `model.teamEffects[name]` (48839) with no league/competition scope; bbALPairKey (48794-48800) reuses the same unscoped keys. The training-row mapper bbALFitBiasWithValidation (48875-48885) copies `league` from the snapshot but DROPS `competitionId` - and the snapshot demonstrably captures it at 47304 (`competitionId: batch.competitionId || null, competitionName: ...`). grep for competitionId in the 48700-49050 learner block: zero hits. The live correction path (48997-49010) applies the name-only delta to `p.proj` and `p.edge`, so a cross-competition residual directly changes projections and edges. `leagueBiases` exists but does not scope teamEffects.
- Their executed proof (Lions/COMP-A +3 team effect leaking into COMP-B, proj 100 -> 106.333, edge 5 -> 11.333) is consistent with the source.
- Fix review: their fix (scope every team/matchup key by competition, carry competitionId into training rows and live samples, invalidate legacy unscoped models) is correct in direction and the only complete remedy. Caveat for testing: scoping reduces per-key sample counts, so the min-sample shrinkage must be re-tuned or the fallback (global bias only) will trigger more often - their fix text should include a test that a LOW-sample competition still receives the global correction. Accept.

## U59: bbFirstHalfFromScore null/blank second-quarter -> fabricated valid H1 via the pasted-H2H importer (their High)
VERDICT: DUPLICATE of their U3 (already verdicted REAL at bb-fetch/index.html:595-609) - same function, same Number(null)=0 trigger, same fix.
- New corroborating detail worth merging into U3: the specific reach path extractH2HFromPastedEvents (12365-12421) gates validity only on Number.isFinite of the converted halves; ssSofaNormalizeScore (10497-10513) preserves null/blank period values; and bbRegScore's sum check only fires when all periods are present, so the FT side stays valid while H1 is fabricated. The source's own regression assertion (42192) already specifies the intended behaviour.
- Fix: same as U3 (validate raw presence before coercion). One entry, both call paths listed.

## U60: Competition-scoped H2H series converts missing FT/H1 scores and quarters into valid zero observations (their High)
VERDICT: REAL (High, CONFIRMED BUG). NEW.
- Confirmed at index.html:37287-37320: `const _scoreAForH2 = Number(g.scoreA), _scoreBForH2 = Number(g.scoreB); const _h1AForH2 = Number(g.h1A), _h1BForH2 = Number(g.h1B); const _qaForH2 = Array.isArray(g.qA) ? g.qA.slice(0, 4).map(Number) : [];` coerce FIRST; the later gate validates the converted value (`const _okA = bbStrictFinite(vA) && vA >= 0;`) so Number(null)=0 passes as a real zero-scoring game. FT and H1 branches read the RAW fields (valueA = g.scoreA / g.h1A), so the fabricated zeros flow straight into rawA/rawB. H2 is protected only by the four-quarter sum reconciliation, which a missing Q3 can pass when the remaining quarters happen to sum to the FT score. `__bbH2HScopeVerified` (selectAutoH2HWindow 31812) verifies competition scope, not score completeness - the two flags are conflated. Live consumers at 36468 (FT), 36781/36840-36849 (H1), 37534-37547 (H2) blend these arrays into projections with a positive H2H weight.
- Their executed proof (A:[0,0,0] vs B:[90,90,90], competitionVerified:true, projection 50 -> 48.264) matches the code path.
- Fix review: their fix (validate each raw value with bbStrictFinite BEFORE conversion; build the qA/qB maps through strict-finite-to-NaN; validate the raw value, not the converted one) is correct. bbStrictFinite (588-593) accepts numeric strings and rejects booleans/null, so genuine zeros and "90"-style strings stay valid. Accept. Related: their U63 fix touches the same function - apply both together and retest the shared paths.

## U61: Edge Lab Kelly sizing compares unconditional win probability with a push-excluded grade rate (their High)
VERDICT: REAL (High, INCORRECT FORMULA). NEW.
- Confirmed by code read + Executed: estimate (index.html:53369-53370) uses `model = num(p.winProbability)` - the unconditional outcome mass - while gradeRates->tally builds `t.dec = t.w + t.l` (52709), a push-EXCLUDED denominator, and kellyStake (53379-53382) computes `f = (b * e.p - (1 - e.p)) / b` treating e.p as decisive-conditional. The engine already stores the correct quantity: `p.decisiveWinProbability = bbConditionalWinProbability(p.winProbability, p.pushProbability)` (40643, persisted 38141-38143). The module even uses bbConditionalWinProbability in its own strength() helper (43172) but not here.
- Executed (production functions extracted): pick winProbability=0.50, pushProbability=0.10, odds 2.00, grade B with 18W/12L decisive history -> estimate returned p=0.50 (comparing 0.50 unconditional against pg=0.5619 decisive), kellyStake returned f=0, stake 0. Correct conditional p=0.5556 -> f=0.1111, stake 111.11 (before caps). The unconditional value understates the win chance by exactly the push mass, so the Kelly fraction is systematically understated on integer lines and can zero out a positive-edge bet.
- Fix review: their fix is correct - prefer the stored decisiveWinProbability, else compute win/(1-push) with a domain guard, keep the min(model, grade) rule and the decisive kellyStake. Accept.

## U62: Edge Lab accepts impossible fallback decimal odds into the Kelly divisor (their Medium)
VERDICT: REAL (Medium, CONFIRMED BUG). NEW.
- Confirmed by code read + Executed: loadS (53157-53160) accepts any finite stored number (`num(o[k]) != null ? Number(o[k]) : DEF[k]`), afterStake (53422-53428) saves any `v[k] > 0` (defaultOdds 0.5 persists), and estimate (53375-53376) assigns the fallback without the domain check it applies to captured/closing prices: `if (cl > 1.01 && cl < 15) { odds = cl; src = "closing price"; } else odds = s.defaultOdds;`. kellyStake then divides by `b = odds - 1`.
- Executed: with defaultOdds 0.5, estimate returned odds=0.5, kellyStake returned f=1.5 (an impossible >100% fraction - negative divisor flips the sign) and stake=1000, the entire bankroll, capped only by maxPct. With the sane default 1.9 the same pick prices normally.
- Fix review: their fix is correct - validate the fallback against the same 1.01-15 domain at load time (and in afterStake), falling back to DEF.defaultOdds when invalid. Accept.

## U63: Second-half H2H projection ignores provider-supplied H2 scores for two-period competitions (their Medium)
VERDICT: REAL (Medium, CONFIRMED BUG - contract violation by sibling disagreement). NEW.
- Confirmed at index.html:37291-37297: `_h2AForH2`/`_h2BForH2` are initialised NaN and only computed inside `if (_regPeriodsH2H === 4 && ...)` - for a two-period competition (getLeagueRegulationPeriods("USA_COLLEGE_BASKETBALL_CROWN") === 2 is asserted at 32423) the h2 branch (37302-37310) always yields NaN and the row is dropped, even when the row carries direct `g.h2A`/`g.h2B`. The sibling bb710GateRowsFromGames (1655-1659) DOES consume direct H2 (`var directH2A = n(A ? g.h2A : g.h2B)` as the fallback when quarters are invalid), and the self-test at 32422 asserts "two-period H2H rows preserve provider-supplied H2 scores without inferring FT minus H1" - the projection path violates that stated contract. Live consumer bbComputeSecondHalfProjection (37534-37547) then can never reach its H2H minimum for two-period competitions and silently omits the H2H adjustment.
- Their executed proof (three valid direct-H2 NCAA rows -> A:[], competitionVerified:false; with the fix -> A:[40,39,38]) is consistent.
- Fix review: their fix is correct - add a strict direct-score branch (`bbStrictFinite(g.h2A/g.h2B)`, safe-integer, non-negative) BEFORE the four-period quarter branch, never infer FT-H1 (OT-contamination). bbStrictFinite rejects booleans and accepts numeric strings, matching the sibling gate. Reachability caveat they correctly self-declare: the h2hGames producer must preserve h2A/h2B; sibling code and the self-tests establish the contract. Accept.

## U64: Engine Health Brier score compares unconditional win mass with decisive outcomes (their Medium)
VERDICT: REAL (Medium, INCORRECT FORMULA). NEW - distinct from their U49/my M8 (which cover the DUPLICATION in this same block, not the formula).
- Confirmed at index.html:31267-31281: `const _outcome = _result === "win" ? 1 : _result === "loss" ? 0 : 0.5; const _wp = bbStrictFinite(p.winProbability) ? Number(p.winProbability) : null; ... brierContrib: _wp !== null ? Math.pow(_wp - _outcome, 2) : null` - the outcome recorded for win/loss rows is decisive-conditional, but `_wp` is the raw unconditional winProbability that includes push mass; the stored `decisiveWinProbability` (computed at 40643 and persisted in payloads at 38141-38143) is ignored. The sibling reference implementation calculateCalibrationMetrics (15453-15476) conditions first (`conditionalWin = pWin/(pWin+pLoss)`), proving the intended formula. Push rows also enter the global/per-league aggregation with a synthetic 0.5 target (visible `_outcome ... : 0.5` at 31268).
- Executed (their numbers reproduced): winProbability=0.40, pushProbability=0.20 -> logged brier mean over a win+loss = (0.36+0.16)/2 = 0.26; correct decisive-conditional (0.40/0.80 = 0.50) gives 0.25. Direction of error flips with the result, and Brier is 40% of the displayed engine-performance score.
- Fix review: their fix is correct in mechanism (score the decisive-conditional probability, mark rows with a probabilityScope so legacy unscoped rows are excluded from the corrected metrics, keep pushes as audit rows). Simpler proportionate alternative for the writer: `_decisive = bbStrictFinite(p.decisiveWinProbability) ? Number(p.decisiveWinProbability) : (finite win && 0 <= push < 1 ? win/(1-push) : null)` and null brierContrib for push rows - same outcome, no schema marker needed if legacy rows are also back-filled by the 38141-38143 reconstruction on load. Accept theirs as the safer full form.

## U57: Contextual pace adjustments convert missing verified rest/schedule inputs into zero (their Medium)
VERDICT: PARTIAL - mechanism REAL and Executed, but LATENT: unreachable with every producer present in this codebase.
- Mechanism confirmed at index.html:32950-32958: `const restA = Number(root.A && root.A.restDays)` coerces BEFORE validation, and `Number(null)/Number("")/Number(false)` are all 0, so a true verification flag paired with a missing value yields a fabricated rest differential that flows into expectedPossessions at 33288 (`baseExpectedPossessions + Number(contextualAdjustments.total || 0)`).
- Reachability REFUTED for the current code: grep shows `restDaysVerified` appears ONLY at 32951 and `scheduleStrengthPaceIndexVerified` ONLY at 32958 (the guards themselves); bb-fetch.js produces `restDays` (5460, 5495, 6581, 6809, 8688, 8719) but NEVER sets restDaysVerified or scheduleStrengthPaceIndex*. With no producer of the flags, restVerified/scheduleVerified are always false and the adjustments are skipped - the null->0 conversion cannot fire today. The defect only activates if a future producer (or imported context data) sets a verification flag without a valid value - exactly the external-contract case their own Proof paragraph flags as UNPROVEN.
- Severity correction: their Medium should be Low/latent (dead guard family). Their fix (strict-finite validation of the raw values BEFORE coercion, keeping genuine 0 valid) is correct and costs nothing - accept it as defense-in-depth, but it changes no current behaviour.

## U58: Unrounded handicap-margin simulation samples erase integer-line push probability (their High)
VERDICT: REAL (High, INCORRECT FORMULA). NEW.
- Confirmed by code read: samples are continuous - index.html:4867 `samples.handicap_margin.push((Number.isFinite(marginTarget) ? marginTarget : (regulationA-regulationB)) + (_otTeamA-_otTeamB) + bbUnifiedSimNormal(rng)*handicapP.sd);` - and bbUnifiedSimMarginSummary (4635-4637) rounds NOTHING: `var vals=(Array.isArray(margins)?margins:[]).map(function(x){return Number(x)+Number(line);}); return bbUnifiedSimSummary(vals,0);` while bbUnifiedSimSummary (4605-4613) counts a push ONLY on exact equality (`else pu++`). A continuous normal draw lands on an exact integer with probability ~0, so whole-number handicap lines get push=0 even though basketball margins are integer-valued and settlement grades PUSH at `Math.abs(judgedMargin) < 1e-9` (bbALScoreResult 48274-48279). Inconsistency confirmed: bbUnifiedCalibrateForecastErrorSamples (4622-4624) DOES `x=Math.round(x)` - but only when a verified forecast-error ledger exists, so push mass appears/disappears depending on whether a calibration record happens to qualify.
- Executed (production functions extracted verbatim): 6,000 margin samples (mean 3, sd 10.5, continuous normal) through the actual bbUnifiedSimMarginSummary at line -3 -> push = 0, decisiveN = 6000. Same samples with the proposed pre-rounding -> push = 0.0373, decisiveN = 5776. Half-point line -3.5 -> push stays 0 in both. Their harness numbers (0.019-0.027 push after fix) are the same finding at different seeds/sds.
- Damage: integer-line handicap picks get a false zero push probability, overstating decisiveN and conditional win probability; push probability feeds EV, parlay leg valuation and stake sizing, so bets that should refund are graded win/loss in the model.
- Fix review: their fix is correct and correctly scoped - round ONLY inside bbUnifiedSimMarginSummary (`bbStrictFinite(x) ? Math.round(Number(x)) + Number(line) : NaN`), never in the shared bbUnifiedSimSummary or the total markets (team/ft totals are integer-rounded elsewhere in the builder; the raw handicap_margin samples stay continuous for other consumers). Keep half-point lines push-free. Accept.
