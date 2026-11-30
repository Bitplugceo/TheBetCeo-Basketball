Issue 1 :
1. [Critical] [CONFIRMED BUG] NCAA team identity matches prefix schools, so one school's history contains another school's games (Kansas gets Kansas State)

    * Location: bb-fetch.js, BB-SECTION-0017-D, bbNCAATokenScore (lines 3532-3542, rule at 3539-3540); consumed by isTarget inside bbNCAAFetchHistory (line 3802, [AUDIT-LOCKED #052] function), bbNCAAMatchDivision (3610-3613) and teamOf in bbNCAAExtractHalves (3079-3080).
    * Why it's an issue: bbNCAATokenScore returns 74 whenever the target is a single token of 5+ characters and the candidate contains it ("kansas" vs "kansas state"): `if (overlap === 1 && A.size === 1 && a[0].length >= 5) return 74;`. bbNCAAFetchHistory then accepts any team whose name scores >= 70: `const isTarget = t => bbNCAATeamNames(t).some(n => targetNames.has(n) || bbNCAATokenScore(resolved.canonicalName, n) >= 70 || bbNCAATokenScore(teamName, n) >= 70);` and picks `const mine = teams.find(isTarget)`. Every game played by Kansas State therefore satisfies isTarget for Kansas, and in a Kansas v Kansas State game the first team in the array becomes "mine", which can invert the score orientation. The same defect affects Michigan/Michigan State, Oklahoma/Oklahoma State, Arizona/Arizona State, Florida/Florida State, Texas/Texas Tech, Georgia/Georgia Tech and every school whose name is a 5+ letter prefix of another school. The code comments elsewhere (searchTeamFromAPI: "Michigan vs Michigan State") show this exact confusion is known to be forbidden. The function is inside a locked function, so it cannot be edited there; the defect must be neutralised from the caller side.
    * Proof: Executed: the real bbNCAATokenScore/bbNCAANormalizeName/bbNCAATeamNames extracted from the file and run in Node returned kansas|kansas state=74, michigan|michigan state=74, oklahoma|oklahoma state=74, texas|texas tech=74, arizona|arizona state=74, florida|florida state=74, georgia|georgia tech=74. A replica of the line-3802 isTarget with targetNames={"kansas"} returned true for a team object {names:{full:"Kansas State"}} and for {nameShort:"Kansas St.",names:{full:"Kansas State",short:"Kansas St."}}.
    * Damage to the engine: Last-5 scored/allowed, H1/H2, venue splits and the H2H candidate rows for any NCAA team whose name prefixes another school are built from two schools' games. Totals, pace inputs and H2H reciprocity (fetchNcaaH2H) are wrong, so picks and ledger rows are produced from the wrong team. This is a wrong-result path in a normal flow.
    * Permanent fix: Do not edit the locked function. Replace fetchNcaaSchedule (line 3979, unlocked) with a caller-side guard that scopes the bundle to rows containing an exact alias of the resolved team, puts the exact team first in each row so `teams.find(isTarget)` cannot select the other school, and recomputes the roster-verification diagnostics from the unscoped rows:
        ```js
        async function fetchNcaaSchedule(base, teamId, requiredVenue, allowFallback = true, leagueKey = "ncaa", teamName = "") {
          const live = window.__bbNcaaCurrentTeams;
          const side = live && live.bundle ? (String(teamId) === String(live.A.id) ? "A" : String(teamId) === String(live.B.id) ? "B" : "") : "";
          if (!side) return bbNCAAFetchHistory(teamId, teamName, requiredVenue, leagueKey);
          const resolved = live[side], div = resolved.division, original = live.bundle.byDivision[div] || [];
          const exact = new Set([bbNCAANormalizeName(teamName), resolved.canonicalName]);
          const isExact = (t) => bbNCAATeamNames(t).some((n) => exact.has(n));
          const scopedRows = original
            .filter((g) => Array.isArray(g.teams) && g.teams.some(isExact))
            .map((g) => Object.assign({}, g, { teams: g.teams.slice().sort((a, b) => Number(isExact(b)) - Number(isExact(a))) }));
          const scopedCtx = Object.assign({}, live, { bundle: Object.assign({}, live.bundle, { byDivision: Object.assign({}, live.bundle.byDivision, { [div]: scopedRows }) }) });
          let pending;
          window.__bbNcaaCurrentTeams = scopedCtx;          // bbNCAAFetchHistory reads ctx synchronously before its first await
          try { pending = bbNCAAFetchHistory(teamId, teamName, requiredVenue, leagueKey); } finally { window.__bbNcaaCurrentTeams = live; }
          const result = await pending;
          const verified = bbNCAAGetTeamRosterNames(original, live.asOf);
          const games = result && result.__bbNCAAEnrichmentGames ? result.__bbNCAAEnrichmentGames : [];
          games.forEach((g) => { g.opponentRosterVerified = bbNCAATeamNames(g.opp).some((n) => verified.has(n)); });
          if (result) result.unverifiedOpponentRosterCount = games.filter((g) => !g.opponentRosterVerified).length;
          return result;
        }
        ```
        Test: build a bundle with Kansas v UCLA, Kansas State v Baylor, Kansas v Kansas State (Kansas State listed first) and confirm Kansas history contains only the first and third rows with Kansas as "mine" and the Kansas State row excluded; repeat for Michigan/Michigan State.
    * Improvement after the fix: Each NCAA team history contains only that school's completed games, the orientation of same-conference rematches is correct, and H2H reciprocity compares true team identities.

Issue 2 :
1. [Critical] [CONFIRMED BUG] EuroLeague/EuroCup and KBL games flagged as finished but without scores are converted to a 0-0 final and passed to pick settlement

    * Location: bb-fetch.js, BB-SECTION-0017-E, euroleagueGameIsPlayed (lines 4216-4219), incrowdGameToEspnCompetition (lines 4335-4386, score defaults at 4365 and 4376), pollIncrowdEuroLiveForLeague (lines 4829-4837); the same pattern in kblGameToEspnCompetition (lines 6235-6288: `played = kblGameIsPlayed(g)` from isEnded, `score: homeScore != null ? String(homeScore) : "0"` at 6267 and 6278) feeding pollKblLiveForLeague (lines 6821-6827).
    * Why it's an issue: euroleagueGameIsPlayed returns true for status result/played/closed/final before looking at scores: `if (st === "result" || st === "played" || st === "closed" || st === "final") return true;`. incrowdGameToEspnCompetition then sets `completed: !!played` and writes `score: homeScore != null ? String(homeScore) : "0"` (same for away). pollIncrowdEuroLiveForLeague treats `completed` as final and calls `settlePendingPicksFromCompetition(eid, comp, true)`. If the feed flips the status to result before the scores are populated (or a result row carries null scores), picks are settled against 0-0.
    * Proof: Hand-computed code path: g = {id:"E2026_1", status:"result", home:{code:"BAR"}, away:{code:"MAD"}}; euroleagueGameIsPlayed(g) -> true (line 4219); homeScore = home.score != null ? ... : home.standingsScore = undefined, so `home.score != null` is false and the competitor score becomes "0"; comp.status.type.completed = true; line 4830 `if (completed)` -> settlePendingPicksFromCompetition(eid, comp, true) receives final 0-0, so every Under wins, every Over loses and handicap/moneyline picks are mis-settled. UNPROVEN against live feed data: confirm that api-live/incrowd can return status "result" with null score for a finished game by logging the raw row for a game in the minutes after the final buzzer.
    * Damage to the engine: Wrong settlement of real picks and wrong learner/ledger updates that are never re-opened because the pick is marked settled.
    * Permanent fix: Make "played" require two valid positive scores inside incrowdGameToEspnCompetition and never invent "0":
        ```js
        const homeScore = home.score != null ? home.score : home.standingsScore;
        const awayScore = away.score != null ? away.score : away.standingsScore;
        const hsN = Number(homeScore), asN = Number(awayScore);
        const scoresValid = homeScore != null && awayScore != null && String(homeScore).trim() !== "" && String(awayScore).trim() !== "" && Number.isFinite(hsN) && Number.isFinite(asN) && hsN > 0 && asN > 0;
        const played = euroleagueGameIsPlayed(g) && scoresValid;
        const live = !played && euroleagueGameIsLive(g) && !euroleagueGameIsPlayed(g);
        ```
        and emit `score: homeScore != null && String(homeScore).trim() !== "" ? String(homeScore) : ""` (empty string, not "0") for both competitors. Apply the same two changes in kblGameToEspnCompetition: `const played = (kblGameIsPlayed(g) || String(g.status || "").toLowerCase() === "result") && Number.isFinite(Number(g.home && g.home.score)) && Number.isFinite(Number(g.away && g.away.score)) && g.home.score != null && g.away.score != null && Number(g.home.score) > 0 && Number(g.away.score) > 0;` and empty-string scores instead of "0". Test: a result row with null scores must yield state "pre", completed false and no call to settlePendingPicksFromCompetition; a result row with 88-82 must still settle.
    * Improvement after the fix: A finished game is settled only when both final scores are present, so picks are never settled against a 0-0 placeholder.

Issue 3 :
1. [Critical] [CONFIRMED BUG] NCAA second-half derivation treats a missing first half (null/blank) as 0 and records the full-game score as the 2H score

    * Location: bb-fetch.js, BB-SECTION-0017-D, bbNCAADeriveVerifiedSecondHalf (lines 3337-3349, `.map(Number)` at 3340); called from bbNCAAFetchHistory (lines 3864-3871, [AUDIT-LOCKED #052] function) with game.h1/game.oh1 that bbNCAAExtractHalves returns as null when unknown.
    * Why it's an issue: `const values = [finalMine, finalOpp, firstMine, firstOpp].map(Number);` converts null and "" to 0, and `Number.isSafeInteger(0)` passes, so with overtime evidence === false the function returns `h2m = final - 0 = final` and `source: "verified-regulation-final-minus-first-half"`. bbNCAAFetchHistory stores that as game.h2/game.oh2, which then enter h2GameRows, h2Scored, h2hCandidateRows and venue histories as integer second-half values. `overtime === false` is easily produced without period data (bbNCAAOvertimeStatus returns false from any `overtime:false` flag in the schedule payload) while the half scores are absent.
    * Proof: Executed (real extracted functions): bbNCAAOvertimeStatus({overtime:false}, null, "ncaa") -> false; bbNCAADeriveVerifiedSecondHalf(game,null,"ncaa",78,70,null,null,false) -> {"h2m":78,"h2o":70,"overtime":false,"source":"verified-regulation-final-minus-first-half"}; with "" instead of null -> the same; with undefined -> not derived. A real 2H of about 38 is replaced by 78.
    * Damage to the engine: Second-half scoring inputs are about double the true value for every game whose first half is unknown, which corrupts the 2H market model and any H2H row that needs h2.
    * Permanent fix: Fix the callee (outside the lock). Replace line 3340 with a conversion that treats null, blank and boolean as missing:
        ```js
        const toNum = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean") ? NaN : Number(v);
        const values = [finalMine, finalOpp, firstMine, firstOpp].map(toNum);
        ```
        `Number.isSafeInteger(NaN)` is false, so the function returns "not-derived-invalid-score-inputs". Test: null, "", true and undefined first halves must return h2m=null; (78,70,40,35) must return 38 and 35.
    * Improvement after the fix: 2H is derived only when both first-half values really exist, so no full-game score is ever stored as a half score.

Issue 4 :
1. [High] [CONFIRMED BUG] As-of / fixture-date cutoff is silently skipped when filterEventsAsOf throws, and EuroLeague, KBL and Sportradar H2H builders have no cutoff at all

    * Location: bb-fetch.js, fetchScheduleCore (try/catch at lines 2027-2038, `catch (_eAsOfSched) {}`), fetchH2HCore (lines 2802-2813, `catch (_eAsOfH2H) {}`), buildKblTeamStats (lines 6528-6538, `catch (_eAsOf) {}`); no cutoff in buildEuroleagueH2H (lines 5303-5372, call at 5828), buildKblH2H (lines 6671-6725, call at 7145) and srBuildH2H (lines 8145-8186, call at 7493).
    * Why it's an issue: In the three history builders the as-of filter is assigned inside a try whose catch is empty: `unique = filterEventsAsOf(unique, _asOf);` fails -> `unique` keeps the unfiltered list, which includes the fixture itself and every game played after the prediction date. buildEuroleagueTeamStats applies cutoffMs/excludeGameId, but the sibling H2H builders for Euro, KBL and Sportradar only keep `status played` games between the two teams with no date test, so an as-of run (or a re-run after the game ended) puts the target game and later meetings into h2hGames. Any information that did not exist before the event is a leak.
    * Proof: Hand-computed: fixture 2026-11-30 20:00 for A v B; B played A on 2026-12-05 (as-of replay). buildKblH2H returns both meetings; scoreA/scoreB of the 12-05 game are fed into the H2H box, `h2hGames.slice(0,5)`. For the catch variants: filterEventsAsOf stub throwing TypeError -> `unique` stays the full list and no diagnostic is produced. UNPROVEN for live data: confirm in index.html whether bbApplyAutoH2HToBoxes drops rows with date >= bbResolvePredictionCutoffMs; if it does, the H2H part is mitigated but the catch-swallow remains.
    * Damage to the engine: Prediction leak (post-event scores inside the form/H2H inputs) with no warning, producing optimistic back-tests and wrong picks on replays.
    * Permanent fix: 1) Replace each empty catch with fail-closed behaviour: `} catch (_eAsOf) { unique = []; logDebug("as-of filter failed: history withheld", String(_eAsOf && _eAsOf.message || _eAsOf)); }` (same for `refs` in fetchH2HCore and `unique` in fetchScheduleCore). 2) Add a shared helper before the H2H builders and call it on their output:
        ```js
        function bbH2HCutoffRows(rows) {
          var cutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, AppState && AppState.context ? AppState.context.data : null) : NaN;
          if (!Number.isFinite(cutoff)) return rows;
          return (rows || []).filter(function (g) { var t = bbParseEventTimeMs(g && g.date); return Number.isFinite(t) && t < cutoff; });
        }
        ```
        and end buildEuroleagueH2H, buildKblH2H and srBuildH2H with `return bbH2HAttachSelectedIds(bbH2HCutoffRows(_x), ids)` using their local variable names. Test: replay a fixture whose later meeting exists; the later game must be absent; a throwing filterEventsAsOf must yield an empty history and a debug entry.
    * Improvement after the fix: Every history and H2H list is built only from games that finished before the prediction cutoff, and a filter failure can no longer reopen the future.

Issue 5 :
1. [High] [DATA INTEGRITY RISK] Tracker v3 chunk download caches a chunk the server omitted as an empty pick list under the current revision

    * Location: bb-fetch.js, BB-SECTION-0045, bbTk3FetchChunks (lines 560-571, line 567), bbTk3FetchServerState (line 586), bbTk3PushDelta refetch (line 713).
    * Why it's an issue: `b.forEach((id) => { got[id] = Array.isArray(data.chunks[id]) ? data.chunks[id] : []; });` turns a chunk that is missing, null or not an array in the response into []. Callers then store `cache.chunks[id] = { rev: manifest.chunks[id].rev, picks: got[id] }`. Because the cache entry now carries the current rev, bbTk3FetchServerState's `need` filter (rev mismatch) never re-downloads it, and bbTk3CachedStateFrom builds a server state without those picks.
    * Proof: Hand-computed: manifest.chunks = {"a:2026-11-30": {rev:7,b:900}}; server response {chunks:{}} (partial/truncated or a per-chunk error) with HTTP 200 -> got["a:2026-11-30"] = []; cache.chunks["a:2026-11-30"] = {rev:7,picks:[]}; next sync: rev equal, no download; the day's picks appear deleted on the server and are removed from the merged state or re-uploaded as new. UNPROVEN against the live server: confirm what /chunks returns when an id exceeds the bundle byte budget.
    * Damage to the engine: Picks can disappear from the synced state or be duplicated after a conflict resolution, and the damage persists across sessions through the IndexedDB cache write.
    * Permanent fix: Treat a missing chunk as a failed download:
        ```js
        b.forEach((id) => {
          if (!Array.isArray(data.chunks[id])) throw new Error("chunk " + id + " missing in server response");
          got[id] = data.chunks[id];
        });
        ```
        Callers already catch failures (bbTk3PushDelta marks rev -1; bbTk3FetchServerState propagates so the previous cache stays). Test: response without one requested id must throw and leave cache.chunks[id] unchanged.
    * Improvement after the fix: A partial server response can no longer be recorded as "this day has zero picks".

Issue 6 :
1. [High] [SILENT FAILURE] NCAA bundle with failed division/year requests is cached for 20 minutes as a good result and the resolver ignores its error list

    * Location: bb-fetch.js, BB-SECTION-0017-D, bbNCAALoadBundle (lines 3554-3592, cache write ~3585, only `!total` throws), bbNCAAResolvePair (lines 3639-3661, `errors` never inspected).
    * Why it's an issue: The loader collects per-request failures in `errors`, caches the bundle in BB_NCAA_CACHE for 20 minutes and throws only when no event at all was loaded. bbNCAAResolvePair and bbNCAAFetchHistory then use whatever rows exist. If a previous-season or division request fails, the team history is built from the current season only (or one division only) and the match-division decision (`best.games >= 5`) is made on incomplete data; the cached partial bundle is served again for 20 minutes even after the network recovers.
    * Proof: Hand-computed: years [2026,2025,2024], divisions d1-d3; the 2025 and 2024 requests return HTTP 429 (the 430 ms pacing makes 429 likely). bundle.total>0 from 2026 so no throw; BB_NCAA_CACHE[key]={ts, errors:[...]}; resolver runs with 2026 only; a team with 6 games this season passes, but its 3-season venue/H2H history is missing; a retry 2 minutes later returns the same cached object. UNPROVEN in live traffic: force one season URL to 429 in devtools and inspect window.__bbNcaaScheduleCache.
    * Damage to the engine: Thin or one-sided NCAA samples are treated as complete, H2H candidates are dropped silently, and the failure is sticky for 20 minutes.
    * Permanent fix: Do not cache a bundle that has errors and expose the failure to the caller. Immediately before the cache write in bbNCAALoadBundle add `if (errors.length) { bundle.partial = true; return bundle; }` (return without `BB_NCAA_CACHE[cacheKey] = ...`), and in bbNCAAResolvePair after both loads add `if ((bundle.errors || []).length) throw new Error("NCAA schedule feed incomplete (" + bundle.errors.length + " request(s) failed); retry shortly.");`. Test: one failing season request must raise the error, leave BB_NCAA_CACHE without that key and succeed on the next call once the request is healthy.
    * Improvement after the fix: NCAA histories are built only from complete schedule bundles and a transient 429 is retried instead of frozen for 20 minutes.

Issue 7 :
1. [High] [CONFIRMED BUG] ESPN history falls back to the overtime-inclusive schedule score when a summary request fails and mixes it with regulation-only rows

    * Location: bb-fetch.js, BB-SECTION-0017-C, fetchScheduleCore -> _summarizeRef (lines 2066-2280: `let ms = ref.rawS` at 2067, catch at 2263, validity check at 2280), selection at 2416.
    * Why it's an issue: For a successful summary of an overtime game, ms/os are rewritten to regulation points (lines 2186-2187). If the summary request throws, the catch (line 2263) only increments qSummaryErrors; ms/os remain `ref.rawS`/`ref.rawA`, which come from the schedule event and include overtime. Line 2280 only checks `ms <= 0`, so the row is returned, `_isCompleteGame` (FT-only) marks it complete, it is counted in `_completeCount`, and line 2416 selects it into scored5/allowed5 next to regulation-only rows. Nothing in the row says that its basis is different (no overtime flag, gotLS=false).
    * Proof: Hand-computed: game final 112-108 after OT, regulation 102-98. Summary OK: ms=102, os=98. Summary fails (HTTP 500 twice, line 2132 rethrows, caught at 2263): ms stays 112, os 108, gotLS false; `Math.round(112)` is returned and enters scored5. A five-game sample with one such row has an average that is 2 points too high with no diagnostic other than qSummaryErrors.
    * Damage to the engine: Scoring/pace inputs are silently inflated by overtime points whenever a summary fetch fails, producing mixed-basis samples and wrong totals/spread predictions.
    * Permanent fix: In the catch block at line 2263 mark the reference as unusable for scoring instead of keeping the schedule score:
        ```js
        } catch (e) {
          qSummaryErrors++;
          ref.summaryError = String(e?.message || e || "summary processing failed").slice(0, 240);
          logDebug("fetchScheduleCore summary failed for event", { teamId: tId, eventId: String(ref.id), date: ref.date || null, attempts: Number(ref.summaryAttempts) || 0, reason: ref.summaryError });
          ms = NaN; os = NaN;   // the schedule score may include overtime; never mix it with regulation-only rows
        }
        ```
        The existing `isNaN(ms) || isNaN(os)` guard at line 2280 then returns null and the backfill loop takes the next game. Test: stub proxyFetch to fail the summary URL of an OT game and confirm that game is excluded and the next completed game is used.
    * Improvement after the fix: Every row in scored5/allowed5 has the same regulation basis; a failed summary costs one game instead of poisoning the sample.

Issue 8 :
1. [High] [SILENT FAILURE] ESPN schedule requests that fail are dropped silently and the last-five sample is built from older seasons without any flag

    * Location: bb-fetch.js, BB-SECTION-0017-C, fetchScheduleCore (Promise.allSettled at line 1948, failure branch 1951-1960, return object 2546-2632).
    * Why it's an issue: Requests for the current and two prior seasons x season types are issued together. A rejected request only increments `_diag.failed` and `return`s. The remaining seasons are sorted newest-first and become the Last-5, so if the current-season request fails the "last five games" are from a previous season. The returned object has no field carrying `_diag.failed` (inputIntegrity.ok only checks alignment and `overallGameRows.length >= 5`); `_diag` is only exposed through window.__bbSchedDiag for error text when the whole fetch returns null.
    * Proof: Hand-computed: currentSeason=2027 request (seasontype 2) rejects with HTTP 503, seasons 2026/2025 succeed; gameRefs contains only 2026/2025 games; summaries/scored5 are the five latest 2026 games although the team has played 12 games in 2027; the function returns scored5.length 5, inputIntegrity.ok true, seasonLedgerComplete false (only the ledger notices). UNPROVEN in live traffic: confirm by blocking one /teams/{id}/schedule?season=<current> request in devtools and checking the returned eventIds5.
    * Damage to the engine: Predictions silently use stale form (months old) with a "complete" integrity flag, and venue/rest-day calculations derive from the wrong last game.
    * Permanent fix: Surface the failure in the returned object and make the integrity gate depend on it. Immediately before `return scored5.length >= 2 ? {` add `const _schedPartial = Number(_diag.failed) > 0;` and add to the returned object `schedulePartial: _schedPartial, scheduleFailedRequests: Number(_diag.failed) || 0,` and change the inputIntegrity line to `ok: _ftLedgerAligned && overallGameRows.length >= 5 && !_schedPartial,`. In the caller that renders fetch audit issues (buildFetchAuditIssues) push "schedule request failed, history may be stale" when `stats.schedulePartial` is true. Test: reject only the current-season schedule request; the result must have schedulePartial true and inputIntegrity.ok false.
    * Improvement after the fix: A missing current-season schedule can no longer pass as a complete Last-5, so the engine blocks or warns instead of using stale form.

Issue 9 :
1. [High] [CONTRACT VIOLATION] NCAA rows label overtime-inclusive final scores as regulationScore, and FT history uses a different basis in each provider

    * Location: bb-fetch.js, bbNCAAFetchHistory (lines 3878, 3905, 3921: `regulationScore:g.myFT, opponentRegulationScore:g.oppFT`, [AUDIT-LOCKED #052] function), fetchScheduleCore _summarizeRef (line 2187: ms/os rewritten to regulation points), buildEuroleagueTeamStats (lines 5127 and 5196: `scored.push(Math.round(g.ms))`), buildKblTeamStats (lines 6571-6572).
    * Why it's an issue: ESPN scored/allowed arrays are regulation-only (overtime stripped), EuroLeague/KBL arrays are full-time including overtime (regulationScore is carried in a separate field), and NCAA arrays are the schedule's final score including overtime while the row claims `regulationScore: g.myFT`. NCAA never strips overtime and does not set an overtime flag on these rows, so a 3-point overtime win is recorded as a verified regulation score. Sibling paths disagree on the meaning of the same field, so downstream consumers (FT total models, H1/H2 derivations, ledger rows that test regulationScoreVerified) get inconsistent bases.
    * Proof: Hand-computed: NCAA game final 84-80 after OT (regulation 74-74). Row: myFT 84, regulationScore 84, opponentRegulationScore 80, no overtime flag. ESPN row for the same type of game: myFT 74, regulationScore 74. EuroLeague row: myFT 84, regulationScore 74 (verified). Same pipeline, three different scored values. UNPROVEN consumer effect: in index.html confirm whether the FT model reads `scored5` (basis differs) or `regulationScore`.
    * Damage to the engine: Totals and pace models are fed mixed bases (regulation vs overtime-inclusive) and NCAA rows pass regulation-verification gates they should fail.
    * Permanent fix: Fix NCAA from outside the lock in the unlocked wrapper fetchNcaaSchedule: after the history is returned, set every row whose overtime status is not verified false to unverified: `const _fixRow = (r) => { if (r && r.overtime !== false) { r.regulationScore = null; r.opponentRegulationScore = null; r.regulationScoreVerified = false; } return r; }; ["overallGameRows", "overallGameRows5", "h1GameRows", "h2GameRows"].forEach((k) => { if (Array.isArray(result[k])) result[k].forEach(_fixRow); });`. Then choose one policy for the scored arrays: document in the file header that scored5/allowed5 are full-time INCLUDING overtime for every provider and change fetchScheduleCore line 2187 to keep `ms = Number(mine.score)` for scored5 while carrying the regulation value in `regMs/regOs`; until that decision is applied, tag each provider's result with `ftBasis: "regulation"|"fulltime"` so consumers can refuse to mix. Test: an OT game must give identical myFT semantics in the ESPN, Euro and NCAA paths.
    * Improvement after the fix: Every provider reports the same score basis and no overtime-inflated number is ever presented as a verified regulation score.

Issue 10 :
1. [High] [CONTRACT VIOLATION] Sporty-sourced EuroLeague/EuroCup fixtures never carry the feed-scope keys that the target-fixture verifier reads

    * Location: bb-fetch.js, bbLoadEuroFixturesFromSporty (option dataset writes at lines 8539-8565, `incrowdFeedCompetitionCode` at 8552, `sourceOpts` always `[]` at call site line 8624) versus loadFixturesEuroleague (writes feedSeasonCode at 5578) and bbEuroBuildTargetFixtureMeta (reads ds.feedProvider, ds.feedCompetitionCode, ds.feedSeasonCode at 5600-5612).
    * Why it's an issue: The Euro fixture list is built exclusively from SportyBet; the only feed key written is `dataset.incrowdFeedCompetitionCode`, which nothing in this file reads, while bbEuroBuildTargetFixtureMeta builds its probe from `feedProvider`, `feedCompetitionCode` and `feedSeasonCode`. Because loadFixtures passes `[]` as sourceOptions, `homeId`, `awayId` and `sourceEventId` are also empty strings. bbH2HVerifyIncrowdEuroFeedScope therefore cannot verify the target fixture, so teamCompetitionId stays null and every Euro run reports COMPETITION_ID_UNAVAILABLE.
    * Proof: Hand-computed: option for "Real Madrid vs Barcelona" has dataset {sportyVerified:"1", incrowdFeedCompetitionCode:"E", homeId:"", awayId:"", sourceEventId:""}; probe = {__bbSourceProvider:"", __bbFeedCompetitionCode:"", __bbSeasonCode:""}; the verifier receives empty provider/season and returns unverified. UNPROVEN: in index.html grep `incrowdFeedCompetitionCode` to confirm nobody else maps it, and run bbH2HVerifyIncrowdEuroFeedScope(probe) with the empty probe.
    * Damage to the engine: EuroLeague/EuroCup pace and history series are blocked or marked unverified for every fixture, and venue detection falls back to the A=home guess because homeId/awayId are empty.
    * Permanent fix: In bbLoadEuroFixturesFromSporty, after `option.dataset.incrowdFeedCompetitionCode = wantedCode;` add the keys the consumer reads: `option.dataset.feedProvider = "incrowd-euro"; option.dataset.feedCompetitionCode = wantedCode; option.dataset.feedSeasonCode = typeof getEuroleagueSeasonCodes === "function" ? String(getEuroleagueSeasonCodes().primary || "") : "";` and, in loadFixtures (line 8624), pass the Incrowd option list built by loadFixturesEuroleague as `sourceOptions` instead of `[]` so homeId/awayId/sourceEventId are attached when team identities and kickoff match. Test: after loading, `option.dataset.feedSeasonCode` must equal the primary season code and bbEuroBuildTargetFixtureMeta must return verified scope.
    * Improvement after the fix: Euro fixtures carry a verifiable feed scope and team codes, so history and pace series can be verified instead of always failing closed.

Issue 11 :
1. [High] [CONTRACT VIOLATION] NCAA history returns total points as paintScored/paintAllowed

    * Location: bb-fetch.js, BB-SECTION-0017-D, bbNCAAFetchHistory result object (line 3967: `paintScored:scored, paintAllowed:allowed`), inside the [AUDIT-LOCKED #052] function; sibling providers return real paint points (fetchScheduleCore line 2610) or [] (buildEuroleagueTeamStats lines 5276-5277).
    * Why it's an issue: paintScored/paintAllowed are defined by the ESPN path as points in the paint from the boxscore matchup (game.matchup.paintScored). The NCAA path assigns the full-time points arrays to the same keys, so any consumer that builds a paint/rim matchup or a league baseline from these keys reads ~75 "paint points" per game. Sibling paths disagree (ESPN: paint points, Euro: empty), so at least one is wrong; the NCAA value cannot be paint points. The locked function cannot be edited, so the value must be corrected after it returns.
    * Proof: Hand-computed: NCAA team with scored=[78,81,69,74,77]; result.paintScored=[78,81,69,74,77] while the ESPN equivalent for the same kind of team is about [30,34,28,32,31]. UNPROVEN consumer impact: in index.html search every use of `.paintScored`/`.paintAllowed` and confirm none is guarded by `provider !== "ncaa-api"`.
    * Damage to the engine: Paint matchup adjustments and any quality/matchup card get inputs more than twice the scale of real values for NCAA games.
    * Permanent fix: Correct it in the unlocked wrapper fetchNcaaSchedule (line 3979), right after the history is obtained: `const r = await bbNCAAFetchHistory(...); if (r) { r.paintScored = []; r.paintAllowed = []; } return r;` (the same wrapper shown for the team-identity issue already ends with `return result;`; add `if (result) { result.paintScored = []; result.paintAllowed = []; }` before it). Test: NCAA fetch result must have empty paint arrays and the matchup card must show "no data".
    * Improvement after the fix: NCAA games no longer feed fake paint-point numbers; the matchup layer sees the same "unavailable" marker as EuroLeague.

Issue 12 :
1. [Medium] [CONFIRMED BUG] Overtime stripping falls back to overtime-inclusive scores without any flag (stripOTFromScores and H2H summaries)

    * Location: bb-fetch.js, stripOTFromScores (lines 1403-1430; fallback return at 1429), fetchH2HCore summary mapping (lines 2856-2868; `regA = sA, regB = sB` on every failed check, no overtime field in the row).
    * Why it's an issue: stripOTFromScores detects overtime with `la.length > rp || lb.length > rp` but if one side has fewer period values, a period is non-finite or the regulation total is not positive, it falls through to `return { a: sA, b: sB, refused: false }`, i.e. the original overtime-inclusive scores labelled as a successful regulation result. fetchH2HCore does the same: when both line lists exceed regulation but their sums do not match the score (or only one list is longer), regA/regB keep the final score and the row is stored with no marker that overtime was included.
    * Proof: Hand-computed: rp=4, linesA=[25,20,22,23,10], linesB=[24,21,22,23] (OT row missing for B): la.length 5 > 4 -> loop reads i<4: all finite, regA 90, regB 90, ok -> returns 90-90 (correct only because both first four exist); with linesB=[24,21,22] -> vb NaN at i=3 -> ok false -> falls to the final return {a:100,b:90,refused:false}: the overtime-inclusive 100 is reported as non-refused regulation. In fetchH2HCore, lA length 5, lB length 4: condition `lB.length > _verifiedRegP` false -> regA stays at final score 100.
    * Damage to the engine: H2H scores and any caller that trusts `refused:false` mix overtime and regulation totals, inflating totals for overtime games.
    * Permanent fix: In stripOTFromScores replace the block ending at line 1429 with: `if (ok && regA > 0 && regB > 0) return { a: regA, b: regB, refused: false }; return { a: scoreA, b: scoreB, refused: true };` (inside the `if (la.length > rp || lb.length > rp)` branch). In fetchH2HCore replace the OT block with:
        ```js
        let regA = sA, regB = sB;
        if ((_verifiedRegP === 4 || _verifiedRegP === 2) && (lA.length > _verifiedRegP || lB.length > _verifiedRegP)) {
          const _totA = lA.reduce((t, p) => t + readVal(p), 0), _totB = lB.reduce((t, p) => t + readVal(p), 0);
          if (!(lA.length > _verifiedRegP && lB.length > _verifiedRegP && Number.isFinite(_totA) && Number.isFinite(_totB) && Math.abs(_totA - sA) < 0.5 && Math.abs(_totB - sB) < 0.5)) return null;
          regA = lA.slice(0, _verifiedRegP).reduce((t, p) => t + readVal(p), 0);
          regB = lB.slice(0, _verifiedRegP).reduce((t, p) => t + readVal(p), 0);
          if (!(Number.isFinite(regA) && regA > 0 && Number.isFinite(regB) && regB > 0)) return null;
        }
        ```
        so an unreconcilable overtime game is excluded (the retry wrapper reports the gap) instead of mixed. Test: the one-sided linescore case must return refused:true / null.
    * Improvement after the fix: An overtime game is either converted to a verified regulation score or visibly excluded; it can no longer pass as regulation.

Issue 13 :
1. [Medium] [CONFIRMED BUG] ESPN H2H ignores the configured lookback (Math.min instead of Math.max) and takes five candidates before validation without back-filling

    * Location: bb-fetch.js, fetchH2HCore (line 2722 `const minSeason = Math.min(currentSeason - lookbackYears, 2022);`, line 2814 `refs = refs.slice(0, 5);`, tail at 2924-2928); same pattern in bbPrimeFromWorker line 1642 (`lowS = Math.min(season - lookback, first)`).
    * Why it's an issue: The intent is "go back lookbackYears but never before 2022", which is `Math.max`. With `Math.min` the 2022 floor can only lengthen the window: in 2026 a lookback of 2 still scans back to 2022, and every year the scan grows by one more season of schedule requests. Separately, the five newest candidates are cut before their summaries are validated; summaries that fail (not final, team rows missing, invalid score) are dropped and the result has fewer than five meetings although older valid meetings exist (fetchScheduleCore back-fills, this function does not).
    * Proof: Hand-computed: currentSeason 2027, lookbackYears 2: min(2025, 2022) = 2022 -> 6 seasons x season types requested instead of 3. Candidates c1..c10, summaries of c2 and c4 invalid -> refs = c1..c5 -> 3 valid H2H rows although c6..c10 contain two more.
    * Damage to the engine: Extra schedule traffic that grows yearly, H2H older than the configured window, and short H2H samples when summaries fail.
    * Permanent fix: Use `const minSeason = Math.max(currentSeason - lookbackYears, 2022);` (and `lowS = Math.max(season - lookback, first)` at line 1642), and validate before truncating: change line 2814 to `refs = refs.slice(0, 10);` and keep the final `.slice(0, 5)` that already exists on the validated summaries (line 2928). Test: lookbackYears 2 in 2027 requests seasons 2025-2027 only; with two invalid summaries among the newest five, five valid meetings are returned.
    * Improvement after the fix: The H2H window follows the configuration and a bad summary costs one candidate instead of one result slot.

Issue 14 :
1. [Medium] [DATA INTEGRITY RISK] bbNCAAGetHalves caches failed or partial lookups permanently and seeds the shared boxscore cache with a boxscore-only promise

    * Location: bb-fetch.js, bbNCAAGetHalves (lines 3449-3519: cache read 3462-3468, `catch (_ePeriod) {}` and `cache[cacheKey] = {...}` at 3517, boxscoreCache seed at 3505).
    * Why it's an issue: When every endpoint throws (rate limit, timeout) the empty result `{h1m:null,...}` is cached under the game key. For `includeSecondHalf === false` the cached nulls are returned directly (line 3467) and never retried for the life of the page. The seed `boxscoreCache[id] = Promise.resolve({ payloads: [{ endpoint: "boxscore", payload }], errors: [] })` stores a bundle that lacks the second endpoint in the cache that the locked bbNCAAGetTeamBoxscore treats as the one shared in-flight bundle; when the boxscore payload alone is incomplete the team-boxscore call fails with "incomplete" and sets a 5 s cooldown even though nothing was wrong with the network.
    * Proof: Hand-computed: first call, boxscore request times out -> out = nulls -> cache stored; second call includeSecondHalf=false -> returns h1m null forever. Seed: GetHalves fetches /boxscore (payload without team stats) -> seeds the shared cache -> GetTeamBoxscore awaits it, rows incomplete, markFailure -> cooldown, advanced stats for that game are skipped this session.
    * Damage to the engine: Games lose first-half and advanced-stat samples after one transient failure, which reduces valid samples and pushes the model into thin-sample states.
    * Permanent fix: Track failures and cache only successes, and drop the seed: declare `let _failed = false;` before the loop, set `_failed = true` in the catch, replace line 3517 by `if (!_failed || out.h1m != null) cache[cacheKey] = { mineName, oppName, out };`, change line 3467 to `if (includeSecondHalf === false && cachedOut.h1m != null) return {...};`, and delete the `if (endpoint === "boxscore" && !boxscoreCache[id]) boxscoreCache[id] = ...` statement. Test: a timeout on the first call followed by a success must return halves on the second call.
    * Improvement after the fix: A transient failure no longer poisons the lookup and the locked boxscore cache only ever contains complete bundles.

Issue 15 :
1. [Medium] [LIKELY BUG] NCAA opponent identity is derived from a different name field than the resolved team's canonical ID, so reciprocal H2H verification can never match

    * Location: bb-fetch.js, bbNCAAFetchHistory (opponentId from `opp` name fields at ~3829, [AUDIT-LOCKED #052] function), bbNCAAResolvePair / bbNCAASyntheticTeamId (idA/idB from `canonicalName`), fetchNcaaH2H (reciprocal check at 4008-4014).
    * Why it's an issue: idA/idB are `bbNCAASyntheticTeamId(sport, division, canonicalName)` where canonicalName is whichever of ~15 name variants best matched the typed name. The opponent ids stored in each history row come from `bbNCAANormalizeName(opp.school || opp.schoolName || ... || opp.name ...)`, the first non-empty field. When those two strings differ ("kansas" vs "kansas jayhawks"), the synthetic ids differ, so `String(ra.opponentId) !== bId` and H2H rows from either side never reciprocate.
    * Proof: UNPROVEN: compute bbNCAASyntheticTeamId("basketball","d1","kansas") and bbNCAASyntheticTeamId("basketball","d1","kansas jayhawks") (FNV hash of different strings, different ids). Confirm with one real team that canonicalName differs from the first school/name field of the same team object; if they are equal for every team the issue does not occur.
    * Damage to the engine: NCAA H2H is empty even when the teams met recently, so the H2H market is silently unavailable.
    * Permanent fix: Outside the lock, seed every name variant of a resolved team with the resolved id so the opponent path returns the same id. In bbNCAAResolvePair insert after line 3683 (`const idB = ...`):
        ```js
        const _seedAliases = (r, id) => {
          const map = window.__bbNcaaSyntheticIds;
          const canon = bbNCAANormalizeName(r.canonicalName);
          (bundle.byDivision[r.division] || []).forEach((g) => (g.teams || []).forEach((t) => {
            const names = bbNCAATeamNames(t);
            if (!names.includes(canon)) return;
            names.forEach((n) => {
              const k = sport + "|" + r.division + "|" + bbNCAANormalizeName(n);
              if (!map[k]) map[k] = { id: String(id), sport, division: r.division, canonicalName: r.canonicalName, competitionId: "ncaa:" + sport + ":" + r.division };
            });
          }));
        };
        _seedAliases(a, idA); _seedAliases(b, idB);
        ```
        bbNCAASyntheticTeamId already returns `map[key].id` first, so `bbNCAASyntheticTeamId(ctx.sport, division, opponentName)` inside bbNCAAFetchHistory now resolves any alias to the same id. Test: opponentId stored in Kansas State's row for Kansas must equal Kansas's idA for every name variant.
    * Improvement after the fix: Opponent ids and resolved ids are identical for the same school, so H2H reciprocity works.

Issue 16 :
1. [Medium] [DATA INTEGRITY RISK] Tracker v3 cache is mutated by concurrent downloads and delta pushes with no lock, and the cache is persisted only after the last batch

    * Location: bb-fetch.js, bbTk3FetchServerState (lines 573-616: cache.chunks[id] = ... at 586, g_bbTk3Cache), bbTk3PushDelta (lines 618-720: in-place edits 688-699, persist at 718).
    * Why it's an issue: Both functions read the shared g_bbTk3Cache/g_bbTk3Manifest, await network calls, then write cache entries computed from data fetched before the await. A manifest fetch + chunk download that overlaps a push can overwrite a freshly accepted chunk with the older rev/picks (last-write-wins). bbTk3PushDelta persists to IndexedDB only after all batches; if batch 3 throws, batches 1-2 are already applied to memory and manifest but not persisted, so a reload sees older revs than the server.
    * Proof: Hand-computed: t0 FetchServerState reads manifest rev 7 and starts downloading chunk X; t1 PushDelta accepts a new pick and sets cache.chunks[X] = {rev:8,...}; t2 the download finishes and writes {rev:7, picks:old}; the new pick is missing from the next merged state until the manifest forces a refetch. UNPROVEN: add two overlapping calls with a delayed fetch stub.
    * Damage to the engine: Temporarily missing or re-uploaded picks and a cache that disagrees with the server after any failure mid-push.
    * Permanent fix: Serialise the two operations with one promise chain and persist after each batch:
        ```js
        var g_bbTk3Chain = Promise.resolve();
        function bbTk3Serial(fn) { var run = g_bbTk3Chain.then(fn, fn); g_bbTk3Chain = run.catch(function () {}); return run; }
        ```
        rename the current bodies to `bbTk3FetchServerStateRaw` / `bbTk3PushDeltaRaw`, expose `bbTk3FetchServerState = (...a) => bbTk3Serial(() => bbTk3FetchServerStateRaw(...a))` and the same for PushDelta, and call `await bbTk3CacheWrite(cache)` inside the batch loop right after each successful batch is applied. Test: overlapping calls must run sequentially; a failure in batch 3 must leave batches 1-2 persisted.
    * Improvement after the fix: The cache always reflects the last acknowledged server state and can no longer be overwritten by an older download.

Issue 17 :
1. [Medium] [CONFIRMED BUG] KBL, Sportradar and EuroLeague fetch cores reset shared state and print failures after they have become stale

    * Location: bb-fetch.js, fetchKblCore (resets at lines 7070-7077 after `await enrichKblGamesWithDetails` at 7035, stale test only at 7079; catch at 7257-7260), fetchSportradarCore (resets 7418-7425 after `await srLoadGamesForStats` at 7349, stale test at 7427; catch 7627-7630), fetchESPNCore (resets 9405-9412 after the schedule awaits, stale test at 9424), catch blocks of fetchEuroleagueCore (6046-6053).
    * Why it's an issue: Each core clears AppState.injuries, g_fetchMeta, the side input fields and the H2H fields BEFORE it checks `_stillValid`. The only await-free span is between the last await and the check, but there is no stale test between the last await and the reset, so a run that lost the race (user switched match, fixture reload, abort) still wipes the state that the newer run already filled, then returns. The catch blocks also write `setStatusText("❌ ... fetch failed: ...")` unconditionally, so the AbortError of a cancelled run overwrites the status of the active run.
    * Proof: Hand-computed: run1 (slow detail enrichment) starts; user picks another fixture -> bbWipeMatchState increments __espnCoreFetchGen; run2 finishes first and fills inputs; run1 resumes after line 7035, executes clearSideFields("A"/"B"), clearH2HFields(), g_fetchMeta = defaultFetchMeta(), then `_stillValid` fails and it returns: run2's inputs and metadata are gone and nothing refills them. Aborted run1's catch prints "KBL fetch failed: The operation was aborted" over run2's status.
    * Damage to the engine: Blank or half-filled inputs, lost fetch metadata (source/venueReliable) and wrong error banners after a quick match change, which can lead to a run on partially cleared data.
    * Permanent fix: Move the validity test in front of the resets in every core and guard the catch. In fetchKblCore insert before `AppState.injuries.A = defaultInjuryMeta();` the line `if (!_stillValid(teamAId, teamBId)) return;`; do the same in fetchSportradarCore before line 7418 and in fetchESPNCore (use `_espnFetchStillValid(teamAId, teamBId)`) before line 9405. In each catch block start with `if (!_stillValid()) return;` (`_espnFetchStillValid()` for ESPN, which already checks AbortError). Test: start run1, switch fixture, let run2 complete, then resolve run1; run2's inputs and status must remain.
    * Improvement after the fix: A stale run can no longer erase or relabel a newer run's data.

Issue 18 :
1. [Medium] [CONFIRMED BUG] EuroLeague, KBL and Sportradar cores ignore the team's venue and always write Team A's venue stats into the Home inputs and Team B's into the Away inputs

    * Location: bb-fetch.js, _fillSide in fetchEuroleagueCore (lines 5769-5800, parameter `venue` unused, `showHome = prefix === "a"` at 5780), fetchKblCore (7086-7128, `showHome` at 7097) and fetchSportradarCore (7434-7476, `showHome` at 7445).
    * Why it's an issue: `teamAVenue`/`teamBVenue` are computed from the selected fixture or getFixtureSideRole, but `_fillSide(prefix, stats, venueStats, venue, name)` never reads `venue`. When Team A is actually the away side (teams entered in reversed order, fixtureRole = away), venueStats built for "away" are written into aFTScoredHome. fetchESPNCore does it correctly (`teamAVenue === "home" ? ... : ...`, lines 9446-9454), so the sibling paths disagree.
    * Proof: Hand-computed: teamAVenue = "away"; aVenueStats = buildKblTeamStats(teamAId, allGames, "away") (five away games); `_fillSide("a", ...)`: showHome true -> `aFTScoredHome.value = venueStats.scored...` - the away sample appears under Home. UNPROVEN in UI: reproduce by selecting a fixture and typing the two team names swapped before Fetch.
    * Damage to the engine: Venue-split inputs show the wrong split under the wrong label, so the venue adjustment applies home scoring to an away team.
    * Permanent fix: Replace the two constants with `const showHome = venue === "home"; const showAway = venue === "away";` in all three `_fillSide` functions and skip the venue block when venue is neither (neutral). Test: teamAVenue "away" must fill aFTScoredAway and hide the Home field; "home" must keep the present behaviour.
    * Improvement after the fix: Venue split values land under the correct Home/Away field for every provider, exactly as the ESPN path already does.

Issue 19 :
1. [Medium] [CONFIRMED BUG] EuroLeague context overrides h1ScoredDates5/h1AllowedDates5 with an array that is empty when fewer than five first-half games exist

    * Location: bb-fetch.js, fetchEuroleagueCore AppState.context.data A.overall (lines 5863-5873) and B.overall (lines 5925-5926) versus buildEuroleagueTeamStats return object (lines 5232-5287, h1Scored5 from h1Chosen5, h1ScoredDates only filled when `h1Chosen.length >= 5`).
    * Why it's an issue: The object literal defines `h1ScoredDates5: aStats.h1ScoredDates5 || aStats.h1ScoredDates` and, later in the same literal, `h1ScoredDates5: aStats.h1ScoredDates || []`; the last duplicate key wins. The stats builder only populates `h1ScoredDates` when five first-half games exist, while `h1Scored5` holds one to five values, so with 1-4 first-half games the context carries k scores with 0 dates.
    * Proof: Hand-computed: h1Chosen has 3 games -> h1Scored5 = [41,38,44], h1ScoredDates (builder) = [] -> context.overall.h1Scored5.length 3, h1ScoredDates5.length 0. Series-date alignment checks (applyLast5SeriesAlert, stashSeriesDates) then see misaligned arrays.
    * Damage to the engine: Misaligned score/date series for 1H, which can drop the series from rest/recency logic or trigger false alerts.
    * Permanent fix: Delete the later duplicate keys (`h1ScoredDates5: aStats.h1ScoredDates || []` and the equivalent `h1AllowedDates5`, and for B the same two lines) so the earlier `aStats.h1ScoredDates5 || aStats.h1ScoredDates` expression is the only definition. Test: with three first-half games, h1ScoredDates5.length must equal h1Scored5.length.
    * Improvement after the fix: Score and date arrays stay aligned for every first-half sample size.

Issue 20 :
1. [Medium] [LIKELY BUG] resolveAutoFetchEventMeta returns the first event containing both teams from yesterday/today/tomorrow without a state or date filter

    * Location: bb-fetch.js, resolveAutoFetchEventMeta (lines 9197-9237, loop 9208-9230, no state test; scoreboard URL built without `league` at 9202).
    * Why it's an issue: The payload order is yesterday, today, tomorrow and the first event whose competitors include both team ids is returned, whether it is finished, live or scheduled. Consecutive-day meetings (playoff-style series, tournaments, double-headers) return yesterday's finished game as the target event, so eventId, eventDate, season type and competition id belong to the wrong game. The date then drives the as-of cutoff, rest days and tracking id.
    * Proof: Hand-computed: teams meet on 11-29 (final) and 11-30 (scheduled), the run happens on 11-30: payloads[0] (11-29) contains the pair -> returns eventDate 2026-11-29, eventId of the finished game. UNPROVEN in live data; needs a consecutive-day pair.
    * Damage to the engine: Wrong as-of cutoff (the 11-29 result is excluded from history) and picks tracked against the wrong event id.
    * Permanent fix: Only accept scheduled events and prefer the nearest future one: collect all matches, `filter((m) => Date.parse(m.eventDate) > Date.now() && /pre|STATUS_SCHEDULED/i.test(m.state))` (store `state: comp?.status?.type?.state` in the returned object), sort by date ascending, return the first, otherwise return null. Pass `leagueKey` to bbEspnScoreboardUrl. Test: yesterday final + today scheduled must return today's event.
    * Improvement after the fix: The auto-resolved event is always the upcoming game of the pair.

Issue 21 :
1. [Medium] [LIKELY BUG] bbTmFetchCompetition has no Sportradar branch, so tracked Sportradar picks resolve to null

    * Location: bb-fetch.js, bbTmFetchCompetition (lines 10072-10084) versus fetchSportradarCompetitionForEvent (lines 7719-7738) and pollSportradarLiveForLeague (7739-7766).
    * Why it's an issue: The settlement helper dispatches EuroLeague and KBL to their provider functions and everything else to `getTrackedLeagueApiBase(league)` + `/summary?event=`. Sportradar leagues have no ESPN base (the helper returns "" and the function returns null), and Sportradar event ids are numeric, so the ESPN branch cannot serve them either. The sibling providers are handled; Sportradar is not.
    * Proof: UNPROVEN: in index.html find the callers of bbTmFetchCompetition (settlement refresh) and confirm they have no separate Sportradar path; then call it with a Sportradar league and a numeric event id: it returns null.
    * Damage to the engine: Picks on Sportradar-only leagues cannot be settled through this path and remain pending.
    * Permanent fix: Add before the ESPN branch: `if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) return typeof fetchSportradarCompetitionForEvent === "function" ? await fetchSportradarCompetitionForEvent(league, eventId) : null;`. Test: a finished Sportradar event must return a competition with status.type.completed true.
    * Improvement after the fix: All four provider families settle through the same helper.

Issue 22 :
1. [Medium] [CONFIRMED BUG] lookupTeamId maps partial or ambiguous names to an arbitrary NBA/WNBA team by reverse substring match

    * Location: bb-fetch.js, lookupTeamId (lines 987-1029, reverse containment at ~1000-1009, `NBA_TEAM_MAP[n] !== undefined` at ~996), used by fetchESPNCore at 9281 and 9284.
    * Why it's an issue: After exact lookup fails, the function picks the longest map key that contains the typed name (`key.includes(n)` with n of 3+ characters). "los angeles" matches both Lakers and Clippers keys; the longer key wins deterministically (Clippers) without any ambiguity check, and short tokens ("new", "san") resolve to some team. The result is accepted if validateTeamId passes (range only), so no strict-identity check (as searchTeamFromAPI performs) protects it. `NBA_TEAM_MAP[n] !== undefined` also returns inherited properties for names such as "constructor". leagueHint is compared raw for "nba" but normalised for NCAA.
    * Proof: Hand-computed with keys "los angeles lakers"(18) and "los angeles clippers"(20): n="los angeles" -> both contain it, bestLen 20 -> Clippers' id. UNPROVEN: NBA_TEAM_MAP is defined outside this file; confirm its keys contain both Los Angeles teams.
    * Damage to the engine: A manually typed ambiguous name fetches the wrong team's schedule, H2H and injuries with no warning.
    * Permanent fix: Use own-property lookups and refuse ambiguity: replace `NBA_TEAM_MAP[n] !== undefined` with `Object.prototype.hasOwnProperty.call(NBA_TEAM_MAP, n)` (same for WNBA/NCAA maps), collect all containing keys into `hits` and `return null` when `new Set(hits.map((k) => map[k])).size !== 1`, and normalise leagueHint with normalizeLeagueKey for every branch. fetchESPNCore then falls through to searchTeamFromAPI (strict). Test: "Los Angeles" returns null, "Lakers" returns the Lakers id.
    * Improvement after the fix: Ambiguous names are resolved by the strict API search or rejected instead of guessed.

Issue 23 :
1. [Medium] [SILENT FAILURE] Fixture loaders report "No upcoming matches" when the feed for the requested day failed

    * Location: bb-fetch.js, loadFixturesESPN (Promise.allSettled at 8669-8683: fulfilled neighbours mask a rejected target-day request), loadFixturesEuroleague (lines 5510-5588: primary-season error ignored when the previous season returns rows), srSeasonMatches (lines 7906-7921: per-season failures only go to srDiagNote) used by loadFixturesSportradar (8187-8223).
    * Why it's an issue: ESPN requests the day before, the day and the day after; `payloads` keeps only fulfilled results and throws only if all three fail. If the request for the selected day fails but a neighbour succeeds, the date filter leaves no events and the select shows "No upcoming matches". EuroLeague falls back to the previous season when the primary season request fails; that feed has no future games, so the user again sees an empty slate. Sportradar swallows each season error and returns an empty list.
    * Proof: Hand-computed: targetLocalKey 20261201; request for 20261201 rejects (HTTP 503), 20261130 and 20261202 succeed; events for 12-01 are absent -> "No upcoming matches" and no error.
    * Damage to the engine: A transient outage looks like an empty schedule, so valid fixtures are not analysed.
    * Permanent fix: In loadFixturesESPN throw when the target-day request failed: after computing `payloadResults`, `if (payloadResults[1] && payloadResults[1].status === "rejected") throw payloadResults[1].reason;` (index 1 is `targetLocalKey`). In loadFixturesEuroleague rethrow `_primaryErr` whenever it is set (remove the previous-season fallback for future-fixture listing). In srSeasonMatches rethrow when every selected season failed: collect `let failed = 0;` in the catch, and after the loop `if (failed === selectedIds.length && selectedIds.length) throw new Error("Sportradar season feeds unavailable");`. Test: target-day rejection must show "Unable to load matches".
    * Improvement after the fix: Outages are reported as outages, not as empty schedules.

Issue 24 :
1. [Medium] [SILENT FAILURE] Team catalogs cache empty or failed results (forever for ESPN/KBL/Euro lists, one hour for Euro clubs) and failures return an empty list

    * Location: bb-fetch.js, fetchLeagueTeamCatalog (lines 866-940: cache key `league` not `lk`, `.catch(...) return []`, `cacheSet(_teamCatalogCache, league, promise)`), fetchEuroleagueClubs (lines 4932-4963: `{ts, clubs}` cached for 60 minutes even when `clubs` is []), onTeamInput (line 1073 treats [] as "no matches").
    * Why it's an issue: The promise stored in the cache resolves to [] when the feed returns an empty/unrecognised payload; the failure `.catch` deletes the key only for rejections. An empty ESPN list therefore stays cached for the whole session and every dropdown search shows nothing. The cache key is the raw league string, so "NBA" and "nba" create separate entries. Failures return [] to every concurrent caller, which the dropdown cannot distinguish from "no matching team".
    * Proof: Hand-computed: ESPN returns `{sports:[{leagues:[{teams:[]}]}]}` once -> out = [] -> cached; typing "lak" shows no suggestions until reload.
    * Damage to the engine: Team search appears broken after one bad response and the user cannot tell why.
    * Permanent fix: Use the normalised key and evict empty results: change the three `_teamCatalogCache.has/get/cacheSet` uses to `lk`, and after each `cacheSet(_teamCatalogCache, lk, promise)` add `promise.then((r) => { if (!r || !r.length) _teamCatalogCache.delete(lk); });`; in fetchEuroleagueClubs store the cache entry only when `clubs.length > 0`. Test: an empty payload followed by a valid one must show teams on the second search.
    * Improvement after the fix: Team catalogs recover automatically from an empty or failed first response.

Issue 25 :
1. [Medium] [LIKELY BUG] SportyBet line fetch ignores an ambiguous match and reports an incomplete list as "not listed"

    * Location: bb-fetch.js, BB-SECTION-0045, bbFetchSportyLines (lines 13-61: bbSportyMatchEvent call at ~35, result used at 37-41, message at 40); compare bbSportyLookup (lines 205-235) which handles `match.ambiguous`, `srMatchId` and `league`.
    * Why it's an issue: bbSportyLookup passes `{ srMatchId, league }` to bbSportyMatchEvent and returns a chooser when `match.ambiguous`. bbFetchSportyLines calls the same matcher without those options and goes straight to `match.event`, so an ambiguous result either throws a TypeError (event undefined) reported as "SportyBet fetch failed (...)" or silently uses the top candidate. When the list is not complete (`_lst2.complete !== true`) the not-found branch still says the game is "not listed on SportyBet".
    * Proof: UNPROVEN (bbSportyMatchEvent is defined outside this file): call it with two same-day games with near-identical names, e.g. "Hapoel Tel Aviv" v "Hapoel Jerusalem" and "Hapoel Tel Aviv B" v "Hapoel Jerusalem B"; if the result has `ambiguous:true`, bbFetchSportyLines either throws or fills the first game's lines. Confirm the shape of the return value in index.html.
    * Damage to the engine: Lines from a different game can be filled into the form, or a valid game is reported as absent because only the first pages were scanned.
    * Permanent fix: Make the two paths identical. After the match call add `if (match && match.ambiguous) return { ok: false, reason: "several SportyBet games look alike - pick one" };`, pass the same options as bbSportyLookup (`{ srMatchId: <dataset srMatchId>, league: <league key> }`), and change the not-found message to `_lst2.complete === true ? "not listed on SportyBet" : "not found in the first " + (_lst2.pages || 0) + " SportyBet pages (list incomplete)"`. Test: ambiguous pair returns the chooser reason; an incomplete list returns the incomplete wording.
    * Improvement after the fix: Ambiguous or incompletely scanned listings are reported correctly and no wrong game's lines are applied.

Issue 26 :
1. [Medium] [DATA INTEGRITY RISK] The SportyBet list cache is written by two unsynchronised loaders with different completeness rules, and the event cache never evicts

    * Location: bb-fetch.js, bbSportyGetList (lines 84-135, cache write at ~134, `_bbSpListInflight`), bbSportyGetListFast (lines 137-199, cache write at ~196, `_bbSpFastInflight`), `_bbSpEventCache` writers (lines 46, 242, 1861, 8505).
    * Why it's an issue: Both loaders assign the same `_bbSpListCache` but guard it with different in-flight variables, so they can run together. A fast load that stops at its page cap (`complete:false, capped:true`) can overwrite a complete 8-page list that another caller just stored, and a normal load capped at 5 pages can overwrite a fast one. `force` also sets `_bbSpListCache = null` before the new request, so a failed refresh destroys a valid cache. `_bbSpEventCache` is keyed by event id, written from four places and never pruned, and each value holds a full event payload with every market.
    * Proof: Hand-computed: t0 GetListFast starts (needs 8 pages); t1 GetList(force=false) misses cache and starts; t2 GetList stores {complete:true, pages:8}; t3 Fast finishes with capped page limit 6 and stores {complete:false, capped:true}; the next bbVerifyFixtureList call sees `complete !== true` and rejects the whole Euro slate ("incomplete SportyBet list"). For memory: 40 events warmed per 90 s refresh across many days leaves one retained payload per event id for the session.
    * Damage to the engine: Intermittent "incomplete list" blocks and mis-verified fixtures, lost cache after a failed refresh, and unbounded memory growth in long sessions.
    * Permanent fix: Add one writer function and use it from both loaders and the event writers:
        ```js
        function bbSpListStore(entry) {
          var cur = _bbSpListCache;
          var better = !cur || entry.complete === true || (cur.complete !== true && (entry.pages || 0) >= (cur.pages || 0)) || Date.now() - (cur.at || 0) > BB_SP_LIST_TTL;
          if (better) _bbSpListCache = entry;
        }
        function bbSpEventStore(id, js) {
          _bbSpEventCache[id] = { at: Date.now(), js: js };
          var ks = Object.keys(_bbSpEventCache);
          if (ks.length > 400) ks.sort(function (a, b) { return _bbSpEventCache[a].at - _bbSpEventCache[b].at; }).slice(0, ks.length - 300).forEach(function (k) { delete _bbSpEventCache[k]; });
        }
        ```
        Replace both `_bbSpListCache = {...}` assignments with `bbSpListStore({...})`, replace the four event writes with `bbSpEventStore(id, js)`, and in the `force` branch stop nulling the cache (only bypass the freshness test). Test: run the fast and normal loaders concurrently with different page limits and confirm the complete entry survives; insert 500 events and confirm at most 300 remain.
    * Improvement after the fix: A complete list is never replaced by a partial one, a failed refresh keeps the last good list, and the event cache stays bounded.

Issue 27 :
1. [Medium] [DATA INTEGRITY RISK] Slate preloading keeps fixtures of the previous league and posts them under the new league key

    * Location: bb-fetch.js, bbSlateSporty (line 1873 `__bbSlate.lk = lk`), bbPreloadSlate (lines 1826-1850), bbSlateTimer (lines 1881-1890, `caps.packs && __bbSlate.fx.length`).
    * Why it's an issue: bbPreloadSlate sets `__bbSlate.fx` and `lk` only for slate-eligible leagues. bbSlateSporty sets `__bbSlate.lk` for every league without touching `fx`. After switching NBA -> NCAA, `fx` still holds NBA fixtures while `lk` is "ncaa", the timer sees `cur === __bbSlate.lk` and every 90 s calls bbSlateFetch("ncaa", <NBA fixtures>), sending NBA event ids to the worker as NCAA packs and ingesting the response under the wrong league key.
    * Proof: Hand-computed: league NBA, fixtures loaded (fx = [401...]); switch to NCAA: bbPreloadSlate returns at `if (!lk) return` leaving fx; bbSlateSporty runs and sets lk = "ncaa"; at +90 s bbSlateFetch("ncaa", fx(NBA ids)) executes and bbPackIngest stores under keys prefixed with "ncaa".
    * Damage to the engine: Useless worker traffic and a risk of wrong-league packs under another league's keys, which can later be served by bbPackGet for a real pair.
    * Permanent fix: Clear the slate whenever the league changes: in bbSlateSporty replace `__bbSlate.lk = lk;` with `if (__bbSlate.lk !== lk) { __bbSlate.fx = []; if (__bbSlate.timer) { clearInterval(__bbSlate.timer); __bbSlate.timer = null; } __bbSlate.lk = lk; }` and in bbPreloadSlate's early return for an ineligible league set `__bbSlate.fx = [];`. Test: NBA -> NCAA must leave fx empty and no timer posting.
    * Improvement after the fix: Slate refreshes only ever carry fixtures of the league being displayed.

Issue 28 :
1. [Medium] [SILENT FAILURE] proxyFetch reports the direct error when the worker also failed, shares one caller's abort with every deduplicated caller, and may serve worker-pack data with a longer TTL than live endpoints

    * Location: bb-fetch.js, _bbRdProxyFetchNet (lines 340-500: `throw directErr || workerErr` at ~493, abort handler 357-366, fallback abort read at ~471), proxyFetch dedupe (lines 277-289), bbPackNetGet (lines 1710-1721, default ttl 120 s) consulted first at line 279, cache key = URL only.
    * Why it's an issue: 1) When the worker fallback fails, the thrown error is always the direct error ("direct skipped (CORS-blocked earlier this session)" for blocked hosts), hiding the real worker failure. 2) A second caller joins the first caller's in-flight promise; `hit.__bbSig.aborted` is only tested at join time, so a later abort of the first caller rejects the joined request that was never aborted. 3) The abort listener is attached to `window.__abortSignal` captured at call time but the worker fallback reads the global again, so it can attach to a newer run's signal. 4) Pack-net entries carry a default 120 s TTL and are returned before the 10 s live TTL for scoreboard/summary URLs, so a live summary or just-finished game can be served up to two minutes old.
    * Proof: Hand-computed: host marked direct-blocked, worker returns HTTP 502 -> thrown message "direct skipped (CORS-blocked earlier this session)". Dedupe: caller A (signal S1) and B join; S1 aborts at +1 s; B receives AbortError although B's signal is not aborted. Pack: pack ingested with net entry for /summary?event=1 and no ttl -> served for 120 s while proxyFetchCacheTtlMs says 10 s. UNPROVEN for the pack part: depends on what the worker puts in `net`.
    * Damage to the engine: Misleading diagnostics, spurious cancellations and stale live/settlement data.
    * Permanent fix: Throw a combined error: `throw new Error((directErr && directErr.message || "direct failed") + " | worker: " + (workerErr && workerErr.message || "not tried"))` (keep `name` of the worker error when the direct call was skipped); capture the signal once at function entry (`const _sig = window.__abortSignal`) and use `_sig` for add/remove/fallback; make joiners that bring their own signal create their own request when `hit.__bbSig !== _sig`; and in bbPackNetGet apply `Math.min(Number(e.ttl) || 120, 10)` seconds when the URL matches the live-TTL patterns used by proxyFetchCacheTtlMs. Test: blocked host + failing worker must mention both; aborting A must not abort B.
    * Improvement after the fix: Errors name the real cause, cancellations stay local and live endpoints never exceed their live TTL.

Issue 29 :
1. [Medium] [SILENT FAILURE] Request timeouts stop at response headers, so a stalled body hangs bbSportyJson, bbWorkerRequest and the cloud helpers

    * Location: bb-fetch.js, bbFetchT (lines 63-69, timer cleared in finally when fetch settles), bbSportyJson (lines 71-82, `res.json()` after bbFetchT), bbWorkerRequest (lines 9884-9890), bbCloudRequest (lines 9876-9881, no timeout or signal), bbFetchEspnCompetition (9893-9901 is covered because json is read inside the try).
    * Why it's an issue: `fetch()` resolves when headers arrive; the finally in bbFetchT clears the abort timer at that moment, then callers read `res.json()` with no timer. A server that sends headers and stalls the body leaves the promise pending forever, and bbSportyJson's retry loop never advances. bbWorkerRequest returns the Response to its caller (body read outside the timer) and bbCloudRequest has no abort at all. bbFetchT also overwrites a caller-supplied `opts.signal` (`o.signal = ctrl.signal`) and always reports "SportyBet request timed out" regardless of target.
    * Proof: Hand-computed: server sends `HTTP 200` headers then no body: bbFetchT returns at t=0, timer cleared; `await res.json()` never settles; bbSportyJson shows no error and the UI status stays on "Fetching ..." until reload. Executed check not possible without a stalled-socket stub; UNPROVEN: stub fetch to resolve with an object whose json() never resolves and confirm bbSportyJson never returns.
    * Damage to the engine: Frozen market-line lookups and tracker/cloud syncs that never fail, which keeps in-flight locks and busy flags set.
    * Permanent fix: Read the body inside the timeout window. Replace bbFetchT (line 63, currently `bbFetchT(url, opts, ms)`) with a version that optionally reads the body before the timer is cleared and chains a caller signal:
        ```js
        function bbFetchT(url, opts, ms, readBody) {
          var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
          var outer = opts && opts.signal;
          if (ctrl && outer) { if (outer.aborted) ctrl.abort(); else outer.addEventListener("abort", function () { ctrl.abort(); }, { once: true }); }
          var t = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 15000) : null;
          var o = Object.assign({}, opts || {}); if (ctrl) o.signal = ctrl.signal;
          return fetch(url, o)
            .then(function (res) { return readBody ? readBody(res) : res; })
            .catch(function (e) {
              if (e && e.name === "AbortError" && !(outer && outer.aborted)) { var te = new Error("Request timed out (" + Math.round((ms || 15000) / 1000) + "s) - check your connection"); te.bbExpectedNetwork = true; throw te; }
              throw e;
            })
            .finally(function () { if (t) clearTimeout(t); });
        }
        ```
        In bbSportyJson (line 77-78) call `var r = await bbFetchT(u, { headers: { Accept: "application/json" }, cache: "no-store" }, Number(opts.timeout) || 20000, function (rs) { return rs.json().catch(function () { return null; }).then(function (j) { return { res: rs, js: j }; }); }); var res = r.res, js = r.js;`. Add an AbortController + try/finally with `signal` to bbCloudRequest (timeout 30 s) and read the body inside bbWorkerRequest when the caller needs JSON. Test: a never-resolving json() must reject after the timeout and the retry loop must continue.
    * Improvement after the fix: Every request, including its body read, ends within its timeout and reports the right label.

Issue 30 :
1. [Medium] [SILENT FAILURE] bbLiveFetchJson never removes its abort listener, ignores an already-aborted signal and launches a proxy retry after the caller cancelled

    * Location: bb-fetch.js, bbLiveFetchJson (lines 746-759: listener at 749, proxy fallback at 754, non-OK path at 752).
    * Why it's an issue: `signal.addEventListener("abort", () => ctrl.abort(), { once:true })` is added on every call and never removed, so a long-lived poll signal accumulates one closure (holding its controller) per poll. If the signal is already aborted when the function is entered, the abort event never fires and the request runs to completion. When the caller aborts, the catch block treats the AbortError as a network failure and starts `proxyFetch(url, 6000)`, returning data for a cancelled run. A non-OK HTTP answer returns null without the proxy fallback that thrown errors receive.
    * Proof: Hand-computed: poll signal S lives for the session, 1 request per 8 s -> 450 listeners per hour; call with S.aborted already true -> `fetch` is issued with an un-aborted controller; abort S mid-request -> catch -> proxyFetch is called and its result is returned.
    * Damage to the engine: Memory growth during live tracking, wasted requests after cancellation and live data applied to a state the user already left.
    * Permanent fix: ```js
        if (signal) {
          if (signal.aborted) { clearTimeout(timer); return null; }
          var _onAbort = function () { ctrl.abort(); };
          signal.addEventListener("abort", _onAbort, { once: true });
        }
        ```
        remove the listener in the finally (`if (signal) signal.removeEventListener("abort", _onAbort);`), return null from the catch when `signal && signal.aborted` before calling proxyFetch, and make the non-OK branch fall through to the proxy fallback for status >= 500 or 429 only. Test: aborted-at-entry returns null with no fetch; 450 sequential calls leave zero listeners.
    * Improvement after the fix: Cancelled live requests stop cleanly and the listener count stays constant.

Issue 31 :
1. [Medium] [SILENT FAILURE] fetchTrackerJson retries a POST without signal or timeout after a "clone" error and puts the user key in every URL

    * Location: bb-fetch.js, BB-SECTION-0045, fetchTrackerJson (lines 520-558: DataCloneError retry at 538-542, `user=` parameter at ~525, `options.signal` overwritten).
    * Why it's an issue: When the first fetch throws an error whose text contains "clone", the code calls fetch again with the signal removed. That second call has no timeout, can hang forever, and replays non-idempotent POSTs (delta/upload). The string test is broad enough to match unrelated network errors. The user key is appended to the query string of every request (including POST) so it is stored in server logs, proxies and browser history, and a caller-supplied signal is replaced by the internal controller.
    * Proof: Hand-computed: POST /delta with keepalive and a 70 KB body -> the first call rejects with a TypeError mentioning the body; message contains "clone" is false in many engines, but a network error "Failed to execute 'clone'..." from a service-worker response matches; second fetch runs with no `signal` and the original body.
    * Damage to the engine: Duplicated tracker writes, hung sync queue and identifiers in URLs.
    * Permanent fix: Keep the timeout signal on the retry and never retry non-GET requests: in the catch use `if (method === "GET" && /DataCloneError/.test(String(fetchErr && fetchErr.name))) { res = await fetch(finalUrl, Object.assign({}, fetchOptions, { signal: ctrl.signal })); } else throw fetchErr;`, move the user key into the existing `getTrackerHeaders()` request header (`X-User-Key`) instead of `user=` once the server accepts it (until then keep the query only for GET), and chain a caller signal with `ctrl` as in the timeout fix. Test: a failing POST must not be sent twice and every request must carry the timeout signal.
    * Improvement after the fix: Tracker writes are sent at most once, always with a timeout, and the user key is out of POST URLs.

Issue 32 :
1. [Medium] [LIKELY BUG] Exit-time tracker push can exceed the keepalive limit and the delete list is unbounded

    * Location: bb-fetch.js, bbTk3PushDelta (lines 634-678: 58 KB budget, `runBatches = batches.slice(0, 1)` for exit, keepalive body at ~645).
    * Why it's an issue: Browsers reject a keepalive fetch whose body exceeds 64 KB. The batching puts a single oversize pick into its own batch regardless of the limit, and the `deletes` array is added to the first batch with no byte accounting, so the first batch can exceed 64 KB and `fetchTrackerJson` throws a TypeError at page exit. The caller does not distinguish this from success because `return null`/exceptions are both treated as "not applicable".
    * Proof: Hand-computed: 600 queued deletes of 40-byte keys = 24 KB plus a 45 KB lean pick = 69 KB > 64 KB. UNPROVEN in browser: run with keepalive and a 70 KB body, expect `TypeError: Failed to execute 'fetch'... keepalive`.
    * Damage to the engine: Exit syncs are lost silently, so queued deletions and the newest picks wait for the next session.
    * Permanent fix: Count delete bytes in the exit batch and send the exit request without keepalive when the body exceeds 60,000 bytes: `const _body = JSON.stringify(body); const _keepalive = isExit && _body.length < 60000; ... fetchTrackerJson(url, { method:"POST", keepalive:_keepalive, body:_body, ... })`, and cap `firstDeletes` to the number that fits (`while (JSON.stringify(deletesChunk).length > 20000) deletesChunk.pop()`). Test: 700 deletes must produce a body < 60 KB or a non-keepalive request.
    * Improvement after the fix: Exit pushes either fit the browser limit or fall back to a normal request, so nothing is lost silently.

Issue 33 :
1. [Medium] [CONTRACT VIOLATION] Worker base URL is hard-coded in five places and two different global names are used unguarded

    * Location: bb-fetch.js, literal fallback at lines 15, 205, 236, 8364, 8412; unguarded `WORKER_BASE_URL` at 428, 1582, 1682, 1765, 1805, 9888; unguarded `WORKER_URL` at 472; `APP_BUILD_VERSION` unguarded at 504 and 513.
    * Why it's an issue: Three different worker URL sources are used: the literal, WORKER_BASE_URL and WORKER_URL. If the production worker moves, five copies must be edited and the fetches that use the literal fallback keep calling the old host. `WORKER_URL` is not referenced anywhere else in this file and is not defined here; if index.html defines only WORKER_BASE_URL, every proxy fallback throws ReferenceError (caught and hidden by the surrounding try), so the worker fallback silently never works while direct fetches succeed. Unguarded uses of WORKER_BASE_URL and APP_BUILD_VERSION throw at call time if load order changes.
    * Proof: Hand-computed: environment defines `const WORKER_BASE_URL = "https://x"` only; line 472 evaluates `WORKER_URL` -> ReferenceError; the catch at 487 stores `workerErr` and the final throw reports the direct error only. UNPROVEN: grep index.html for `WORKER_URL` to confirm whether it is defined.
    * Damage to the engine: Silent loss of the proxy fallback, drift between copies and failures at deploy time.
    * Permanent fix: Add once, near the top of the file: `function bbWorkerBase() { return (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : (typeof WORKER_URL !== "undefined" && WORKER_URL ? String(WORKER_URL).replace(/\?.*$/, "") : "https://thebetceo-engine.ridwantunde636.workers.dev"); }` and replace every literal and every WORKER_BASE_URL/WORKER_URL expression with `bbWorkerBase()` (line 472 becomes `bbWorkerBase() + "?url=" + encodeURIComponent(url)`); guard APP_BUILD_VERSION with `typeof APP_BUILD_VERSION !== "undefined" ? APP_BUILD_VERSION : ""`. Bump ?v= in index.html and the version in sw.js (file-header rule). Test: define only WORKER_BASE_URL and confirm the proxy fallback path runs.
    * Improvement after the fix: One worker URL is used everywhere and a missing global can no longer disable the fallback silently.

Issue 34 :
1. [Medium] [PERFORMANCE RISK] NCAA requests go through one global paced queue with no cancellation, and halves/enrichment loops can queue up to 1,000 requests

    * Location: bb-fetch.js, bbNCAARequest (lines 2987-2999), bbNCAAStartAdvancedEnrichment (lines 3714-3793, up to 500 games x 2 endpoints), period backfill in bbNCAAFetchHistory (lines 3847-3860, [AUDIT-LOCKED #052] function) via bbNCAAGetHalves.
    * Why it's an issue: Every NCAA call waits 430 ms behind the previous one in a single promise chain. A cancelled run (match changed) still has all its queued tasks, each of which sleeps 430 ms before proxyFetch fails or completes, so a new match's requests wait behind them. The enrichment loop and the period backfill iterate up to 500 candidate games; when boxscores/halves are unavailable for a team they issue up to two requests per game, i.e. up to about 7 minutes of serialised traffic, on the critical path for halves and in the background for enrichment, with no abort or generation check.
    * Proof: Hand-computed: 120 queued requests x 430 ms = 51 s during which a newly selected match's NCAA schedule requests sit in the same queue. A team with no halves data: 500 candidates x 2 endpoints x 430 ms = 430 s.
    * Damage to the engine: Fetch Stats freezes for minutes on NCAA matches and old runs block new ones.
    * Permanent fix: Make queued tasks cancellable by match generation and cap per-fetch halves traffic (both outside the locked function). Replace the first lines of `run` in bbNCAARequest with a generation test captured when the request is queued:
        ```js
        async function bbNCAARequest(path) {
          const gen = window.__bbMatchGen || 0;
          const run = async () => {
            if ((window.__bbMatchGen || 0) !== gen) throw new Error("NCAA request cancelled (match changed)");
            const wait = Math.max(0, 430 - (Date.now() - BB_NCAA_LAST_REQUEST_AT));
            if (wait) await new Promise(resolve => setTimeout(resolve, wait));
            if ((window.__bbMatchGen || 0) !== gen) throw new Error("NCAA request cancelled (match changed)");
            BB_NCAA_LAST_REQUEST_AT = Date.now();
            const url = BB_NCAA_API_ROOT + String(path || "");
            const data = await proxyFetch(url, 20000);
            if (!data || typeof data !== "object") throw new Error("NCAA source returned an invalid response.");
            return data;
          };
          const task = BB_NCAA_REQUEST_QUEUE.then(run, run);
          BB_NCAA_REQUEST_QUEUE = task.catch(() => null);
          return task;
        }
        ```
        In fetchNcaaSchedule set `window.__bbNcaaHalvesBudget = 30;` before calling bbNCAAFetchHistory and, at the top of bbNCAAGetHalves after the cache check, `if ((window.__bbNcaaHalvesBudget = (window.__bbNcaaHalvesBudget ?? 30) - 1) < 0) return { h1m: null, h1o: null, h2m: null, h2o: null, overtime: null };`. Test: queue 50 tasks, change __bbMatchGen, a new request must start within 430 ms; a team without halves data must stop after 30 game lookups.
    * Improvement after the fix: Cancelled work leaves the queue immediately and the worst-case NCAA fetch is bounded.

Issue 35 :
1. [Medium] [DESIGN FLAW] Sportradar league definitions hard-code season ids and the loader only reads the first two, so a new season is invisible until the file is edited

    * Location: bb-fetch.js, SR_LEAGUES (line 7633, 365 entries with fixed `sids`), srSeasonIds/srSeasonMatches (lines 7901-7921, `allIds.slice(0, 2)`), fetchSportradarCompetitionForEvent (lines 7719-7738).
    * Why it's an issue: Each league lists static season ids newest-first. When the provider opens a new season the id is not in the list, so `slice(0, 2)` keeps the two older seasons: the current season's results and fixtures are absent while the loader reports success. The file header requires a version bump per change, so the data goes stale between releases. Several keys also share a utid (for example 14554, 30438, 35492, 35512, 35647, 48717, 48803) which is handled only for two FIBA entries.
    * Proof: UNPROVEN: in the Sportradar feed compare the newest season id of any league (for example `stats_season_fixtures2/<newest>`) with sids[0] for that league; an older id means the list is stale. Hand-check: sids [145542,65539], new season 160001 -> never requested.
    * Damage to the engine: The fixture dropdown and season-based team resolution miss the new season for affected leagues (last-five form is partly protected because stats_team_lastx is read separately), so upcoming games are not listed and verified-history counts fall.
    * Permanent fix: Discover new seasons from data the loader already downloads. In srLoadGamesForStats, after `await Promise.all(jobs)`, collect the season ids of this league's matches that are not in the constant list and load them: `const _known = new Set((spec.sids || []).map(String)); const _newSids = Array.from(new Set(games.filter(_sameComp).map((g) => String(g.seasonId || "")).filter((x) => x && !_known.has(x))));` then for each id call `srGet("stats_season_fixtures2/" + sid, 60000)`, normalise with `srNormalizeMatch(m, league, sid)` and `put()` the games; in loadFixturesSportradar do the same by first calling `srGet("stats_team_lastx/<any team of the league>/5")`-derived ids (cache the discovered ids per league in `window.__bbSrSeasonExtra[leagueKey]`) and make srSeasonIds return `extra.concat(spec.sids)`. Test: a lastx match with an unlisted `_seasonid` must cause that season's fixtures to be requested first.
    * Improvement after the fix: A season rollover is picked up automatically and no league silently serves last season's games as current.

Issue 36 :
1. [Medium] [SILENT FAILURE] bbFetchEspnCompetition returns null for every non-OK response and builds its URL without encoding the id

    * Location: bb-fetch.js, bbFetchEspnCompetition (lines 9893-9901: `return null` at 9899, `"/summary?event=" + id`), bbDirectJsonFetch (lines 9855-9873: generic "Direct fetch failed" error).
    * Why it's an issue: HTTP 404 (event unknown), 429 and 5xx are all returned as null, which callers read as "no competition data"; a transient 503 is indistinguishable from "not found". The event id is concatenated into the query string without encodeURIComponent, so a stored non-numeric id containing `&` or `#` changes the request. bbDirectJsonFetch drops the status code, so callers cannot apply different retry rules for 4xx and 5xx.
    * Proof: Hand-computed: id "401&event=1" -> request `...summary?event=401&event=1&_=...`. A 503 response -> null (same as an event that does not exist).
    * Damage to the engine: Settlement refresh treats outages as missing data and may stop retrying or mark picks unresolved.
    * Permanent fix: Throw on non-OK with the status attached and encode the id:
        ```js
        const r = await fetch(base + "/summary?event=" + encodeURIComponent(id) + "&_=" + stampMs, { cache: "no-store", mode: "cors", signal: ctl.signal });
        if (r.status === 404) return null;
        if (!r.ok) { const e = new Error("HTTP " + r.status); e.status = r.status; throw e; }
        ```
        and in bbDirectJsonFetch `const e = new Error("Direct fetch failed (HTTP " + res.status + ")"); e.status = res.status; throw e;`. Test: 503 must throw with status 503, 404 returns null.
    * Improvement after the fix: Callers can retry outages and treat only 404 as "no data".

Issue 37 :
1. [Low] [SECURITY RISK] Worker and cloud requests send "Bearer undefined" when the token is missing and the token is not scoped to the worker origin

    * Location: bb-fetch.js, bbCloudRequest (lines 9876-9881), bbWorkerRequest (lines 9884-9890), fetchTrackerJson headers (getTrackerHeaders at 520-558).
    * Why it's an issue: `Authorization: "Bearer " + token` is built for any token value including undefined/"" so the literal "Bearer undefined" is sent, producing 401 loops and logging noise. The token is attached to `baseUrl + path` where baseUrl is a parameter, so a wrong or user-edited base URL would receive the bearer token. The tracker user id also travels in the URL.
    * Proof: Hand-computed: bbCloudRequest("https://x", undefined, "GET", "/b") sends header `Authorization: Bearer undefined`.
    * Damage to the engine: Needless failed calls and a credential sent to whatever origin the caller passes.
    * Permanent fix: At the top of both helpers add `if (!token || typeof token !== "string") throw new Error("auth token missing");` and, in bbCloudRequest, `if (!/^https:\/\/[^/]*\.workers\.dev(\/|$)/.test(baseUrl) && baseUrl !== bbWorkerBase()) throw new Error("token refused for untrusted origin");` (bbWorkerBase from the worker-URL fix). Test: missing token throws before any network call.
    * Improvement after the fix: Credentials are sent only when present and only to the engine's own origin.

Issue 38 :
1. [Low] [SILENT FAILURE] Team dropdown re-opens with stale suggestions after the field was cleared and treats an empty normalised query as a match for every team

    * Location: bb-fetch.js, onTeamInput (lines 1030-1091: early return at 1049-1052 before the abort at 1057, `normVal.includes("")` at ~1065).
    * Why it's an issue: When the input becomes empty the function closes the dropdown and returns before aborting the in-flight controller from the previous keystroke, so that request's continuation re-opens the dropdown with old suggestions. A query that normalises to "" (for example "&&&") makes `includes("")` true for every team and lists the first 20.
    * Proof: Hand-computed: type "lak" (request pending), clear the field (closeDrop, return), the pending request resolves -> `activeDropTeam = side` and suggestions render under an empty input.
    * Damage to the engine: Confusing suggestions and accidental selection of a wrong team.
    * Permanent fix: Move the abort before the empty check: put `if (g_teamSearchControllers[side]) g_teamSearchControllers[side].abort();` as the first statement after reading `val`, and return when `normVal === ""`. Test: clearing the input must leave the dropdown closed after a delayed response.
    * Improvement after the fix: The dropdown only shows results for the text currently in the field.

Issue 39 :
1. [Low] [SILENT FAILURE] Worker health probe wipes known-good capabilities after one failed probe, and worker priming covers fewer seasons than the live schedule path

    * Location: bb-fetch.js, bbProbeWorker (lines 1678-1690: caps set to null on any failure), bbPrimeFromWorker (lines 1563-1661: `nSeasons = Math.max(2, ...)` at 1588 versus `_minSeasons = Math.max(3, ...)` at 1926; single global slots `window.__bbPrimedSched/__bbPrimedH2H` at 1624 and 1652).
    * Why it's an issue: A single 2.5 s probe failure replaces the cached caps with null, which disables worker cache, packs and learner for at least 60 s. Priming builds history for two seasons while fetchScheduleCore always loads at least three, so the primed map misses the third season and (because of the `placed !== ids.length` guard) a pack that contains three seasons is rejected entirely. The priming result is stored in one global slot that the next pair overwrites.
    * Proof: Hand-computed: probe aborts after 2500 ms -> `c.caps = null`; `bbWorkerCacheOn()` false until the next successful probe. Priming: worker pack spans seasons 2024-2026 -> loop i<2 places 2 seasons, placed < ids.length -> good=false.
    * Damage to the engine: Intermittent loss of worker acceleration and unused priming, which means more direct provider traffic.
    * Permanent fix: Keep the last good caps on failure: in the catch/not-ok branches set `c.fails = (c.fails || 0) + 1; if (c.fails >= 3) c.caps = null;` and reset `c.fails = 0` on success. Use the same season count: `const nSeasons = Math.max(3, Number(rules.recentSeasons) || 3);` at line 1588, and store the priming data in a map keyed by pair (`window.__bbPrimedSched = window.__bbPrimedSched || {}; window.__bbPrimedSched[pairKey] = {...}`) with fetchScheduleCore reading its own key. Test: one failed probe keeps caps; a three-season pack is accepted.
    * Improvement after the fix: Worker acceleration survives a single bad probe and priming matches what the engine requests.

Issue 40 :
1. [Low] [SILENT FAILURE] Standings cache stores an empty table for six hours and reads window._espnStandingsCache unguarded

    * Location: bb-fetch.js, fetchLeagueStandings (lines 10017-10055: `existing.data` truthiness at 10024, `window._espnStandingsCache[lk]` read at 10023 outside the try).
    * Why it's an issue: An empty table ({}), produced when the endpoint returns a link object or an unexpected structure, is stored with ts=now. `existing && existing.data` is truthy for {} so the function returns early for six hours without refetching. The read of `window._espnStandingsCache[lk]` happens before the try; if the global is not initialised it throws a TypeError as an unhandled rejection.
    * Proof: Hand-computed: response `{fullViewLink:{...}}` -> entries [] -> table {} -> cache {data:{}, ts:now}; next call within 6 h returns at line 10024.
    * Damage to the engine: Win-percentage context stays empty for six hours after one bad response.
    * Permanent fix: `window._espnStandingsCache = window._espnStandingsCache || {};` before line 10023, change the guard to `existing && existing.data && Object.keys(existing.data).length > 0 && ...`, and store the table only when `Object.keys(table).length > 0`. Test: empty table must be retried on the next call.
    * Improvement after the fix: Standings recover from a bad response on the next fetch.

Issue 41 :
1. [Low] [DESIGN FLAW] Injury UI is filled with unknown-availability warnings and then hidden

    * Location: bb-fetch.js, renderInjuryBox (lines 4121-4155, `box.style.display = "none"` at ~4154), callers fetchESPNCore (9784-9785) and applyAvailabilityLayer (10067-10070).
    * Why it's an issue: The function builds the warning text ("injury feed unavailable", UNKNOWN status, "do not assume full strength") and then always hides the box, so the user never sees that availability is unknown (NCAA, EuroLeague, KBL, failed ESPN injuries).
    * Proof: Hand-computed: injuries {fetchFailed:true, availabilityStatus:"NOT_FETCHED_NCAA_SOURCE"} -> content.innerHTML = warning markup, then display none.
    * Damage to the engine: Users trust a "clean" slate while injuries were never fetched.
    * Permanent fix: Show the box when the content carries a warning or notes: replace the final line `box.style.display = "none";` with `box.style.display = (inj.availabilityStatus === "NOT_FETCHED_NCAA_SOURCE" || inj.fetchFailed || inj.confirmedNone || inj.emptyFeed || notes.length) ? "block" : "none";`. Test: a failed fetch must display the warning; a clean feed with no notes stays hidden.
    * Improvement after the fix: Unknown availability is visible to the user.

Issue 42 :
1. [Low] [SILENT FAILURE] Smaller defects: undefined team code in KBL names, leaked de-duplication key in the EuroLeague boxscore pump, regulation-gap limit, and a generic "No data" banner that replaces the real error

    * Location: bb-fetch.js, kblTeamDisplayName (line 6149), bbEuroScheduleHistoryBoxscores (lines 4713-4733), bbRegCore (lines 4273-4290, `gap > BB_REG_MAX_OT_GAP`), fetchESPN_CORE (line 9159).
    * Why it's an issue: 1) `String(isHome ? g?.tcodeH : g?.tcodeA || "")` parses as `isHome ? tcodeH : (tcodeA || "")`, so a missing home code becomes the string "undefined", which is truthy and is used as the team name. 2) If bbEuroApplyHistoryBoxscore throws, `state.keys.delete(job.key)` is skipped, the key stays in the set and the job is never queued again this session. 3) A verified 3OT/4OT game (gap above 30) is rejected as implausible even when the overtime partials sum to the gap. 4) After a core has set a specific failure text (mapping error, missing team, outage), line 9159 replaces it with "No data".
    * Proof: Hand-computed: tcodeH undefined -> code "undefined", teamMap.get("undefined") null, display name "undefined". bbRegCore: F 131, regulation 90 with ot1..ot4 = 41 -> gap 41 > 30 -> rejected.
    * Damage to the engine: Wrong labels, permanently skipped boxscore jobs, lost multi-overtime games and lost diagnostics.
    * Permanent fix: 1) `const code = String((isHome ? g?.tcodeH : g?.tcodeA) || "");`. 2) Wrap the apply call in try/finally so `state.keys.delete(job.key)` always runs. 3) In the condition at line 4289 replace `gap > BB_REG_MAX_OT_GAP ||` with `(gap > BB_REG_MAX_OT_GAP && !(otp > 0 && Math.abs(gap - otp) < 0.5)) ||` (the following `otp > 0 && Math.abs(gap - otp) >= 0.5` clause still rejects mismatches). 4) Change line 9159 to `if (!_hasCompleteFtHistory && !/^\s*(❌|⛔)/.test((document.getElementById("fetchStatus") || {}).textContent || "")) setStatusText("No data", "err");`. Test each with the inputs above.
    * Improvement after the fix: Labels, queue state, long-overtime games and error messages are correct.

Issue 43 :
1. [Low] [DESIGN FLAW] Duplicate object keys and unused values hide intent (competitionId/seasonId in schedule rows, repeated result keys, unused KBL_API_HEADERS and dead helpers)

    * Location: bb-fetch.js, fetchScheduleCore row object (lines 1988-2005: competitionId at 1995 and 2002, seasonId at 1996 and 2003 with `||` then `??`), bbEspnCompetitionIdentity (line 1552 `seasonId` computed and unused), result literals with repeated keys (2550/2570, 2554-2555/2620-2622, 3929-3946, 6627-6631), KBL_API_HEADERS (line 6056, unused), `_requiredLineCount = 0` (2084, makes the validation at 2106 dead), `leagueOnly` (8090), bbPickCompleteLast5 (1515, no callers).
    * Why it's an issue: In an object literal the last duplicate wins silently. For seasonId the first definition uses `||`, the second `??`, so an empty-string season id now wins over the fallback. The identity string omits the season that the function computes, so rows from different seasons share an identity. Constants that are always 0 or never read make guards unreachable and hide that line-count validation of summaries is disabled.
    * Proof: Hand-computed: `ev.season.id === ""` -> first expression falls back to season.year, second keeps "". `_requiredLineCount = 0` -> `if (_requiredLineCount)` is never true.
    * Damage to the engine: Latent wrong ids and disabled validation that looks enabled.
    * Permanent fix: Delete the second `competitionId`/`seasonId` definitions at 2002-2003 (keep the guarded first ones), include `seasonId` in the identity or delete the variable, remove KBL_API_HEADERS and `leagueOnly`, and either set `_requiredLineCount` from `_verifiedRegP` or delete the dead validation block. Test: schedule rows keep a non-empty seasonId fallback.
    * Improvement after the fix: Row identity is deterministic and no dead guard pretends to validate.
Issue 1 :
1. [Medium] [DATA INTEGRITY RISK] IndexedDB blocked-open event permanently poisons the durable database connection promise

    * Location: `BB.txt`, `bbDurableInstall()` `openDb()`, lines 69–87 and `tx()`, lines 89–98; independent PWA workspace `openDb()`, lines 54737–54755.
    * Why it's an issue: `openDb()` caches its first promise and returns it forever:
      ```javascript
      if (dbP) return dbP;
      dbP = new Promise(function (res) {
      ```
      The timeout, open error, and blocked handlers all resolve that cached promise with `null` without clearing `dbP`:
      ```javascript
      var to = setTimeout(function () { fin(null); }, 7000);
      rq.onerror = function () { clearTimeout(to); st.error = "IndexedDB open failed"; fin(null); };
      rq.onblocked = function () { clearTimeout(to); fin(null); };
      ```
      A blocked request is not cancelled. It can later fire `onsuccess`, set `st.idbOk = true`, and call `fin(d)`, but the promise has already settled to `null`. All later `openDb()` calls return the already-resolved null promise; `tx()` then takes `if (!db) return null`. A timeout or open error likewise leaves the same cached null promise, so the durable connection cannot recover during that page session.
    * Proof: Hand-computed event sequence from the actual handlers: (1) `indexedDB.open()` fires `blocked`; (2) `fin(null)` resolves `dbP`; (3) the blocking tab closes; (4) the original request fires `success`; (5) `st.idbOk` becomes true but `dbP` remains resolved to null; (6) a later `tx()` receives null and returns null without opening a new connection. The same permanent cache follows the 7-second timeout and `onerror` branches. The later-success state mismatch is directly visible in line 83, which sets `st.idbOk = true` after the promise may already have settled.
    * Damage to the engine: Durable small-key mirrors, history snapshots, and learner-ledger mirrors can remain unavailable for the rest of the page session while the status object incorrectly says IndexedDB is healthy after a late success. New writes can remain in memory or rely on weaker localStorage fallbacks, increasing the risk of losing user history on reload.
    * Permanent fix: Keep a request pending after `blocked` until it succeeds or a bounded timeout expires; clear the cached promise on every failure; close any connection that succeeds after timeout; and update `st.idbOk` only for the connection actually returned to callers. Replace `openDb()` with:
      ```javascript
      function openDb() {
        if (dbP) return dbP;
        var resolveOpen, done = false, timer = null;
        var pending = new Promise(function (resolve) { resolveOpen = resolve; });
        dbP = pending;
        function finish(db) {
          if (done) return;
          done = true;
          if (timer) clearTimeout(timer);
          if (!db && dbP === pending) dbP = null;
          st.idbOk = !!db;
          resolveOpen(db || null);
        }
        if (!window.indexedDB) { finish(null); return pending; }
        var rq;
        try { rq = indexedDB.open(DB_NAME, DB_VER); }
        catch (_e) { finish(null); return pending; }
        timer = setTimeout(function () { finish(null); }, 7000);
        rq.onupgradeneeded = function () {
          var d = rq.result;
          try { if (!d.objectStoreNames.contains("ls")) d.createObjectStore("ls"); } catch (_e) {}
          try { if (!d.objectStoreNames.contains("ledger")) d.createObjectStore("ledger", { keyPath: "id" }); } catch (_e) {}
          try { if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta"); } catch (_e) {}
        };
        rq.onblocked = function () { st.error = "IndexedDB open is blocked"; };
        rq.onerror = function () { st.error = "IndexedDB open failed"; finish(null); };
        rq.onsuccess = function () {
          var d = rq.result;
          if (done) { try { d.close(); } catch (_e) {} return; }
          d.onversionchange = function () {
            try { d.close(); } catch (_e) {}
            if (dbP === pending) dbP = null;
            st.idbOk = false;
          };
          finish(d);
        };
        return pending;
      }
      ```
      Apply the same retry-safe lifecycle to the PWA workspace `openDb()` at line 54737. Replace it with:
      ```javascript
      function openDb() {
        if (dbPromise) return dbPromise;
        var resolveOpen, finished = false, timer = null;
        var pending = new Promise(function (resolve) { resolveOpen = resolve; });
        dbPromise = pending;
        function finish(db) {
          if (finished) return;
          finished = true;
          if (timer) clearTimeout(timer);
          if (!db && dbPromise === pending) dbPromise = null;
          resolveOpen(db || null);
        }
        if (!window.indexedDB) { finish(null); return pending; }
        var request;
        try { request = indexedDB.open(DB_NAME, DB_VERSION); }
        catch (_e) { finish(null); return pending; }
        timer = setTimeout(function () { finish(null); }, 7000);
        request.onupgradeneeded = function () {
          var db = request.result;
          try { if (!db.objectStoreNames.contains("workspace")) db.createObjectStore("workspace"); } catch (_e) {}
        };
        request.onblocked = function () {};
        request.onerror = function () { finish(null); };
        request.onsuccess = function () {
          var db = request.result;
          if (finished) { try { db.close(); } catch (_e) {} return; }
          db.onversionchange = function () {
            try { db.close(); } catch (_e) {}
            if (dbPromise === pending) dbPromise = null;
          };
          finish(db);
        };
        return pending;
      }
      ```
      Test blocked-then-success, blocked-through-timeout, late success after timeout, synchronous `open()` failure, and subsequent retry for both the durable mirror and PWA workspace openers. Confirm the returned database and status always agree.
    * Improvement after the fix: A temporary block or failed open will no longer permanently disable durable storage. Late connections cannot create a false healthy status, and later writes can retry a fresh database open.

Issue 2 :
1. [High] [CONFIRMED BUG] Missing quarter scores are converted into genuine zero-point quarters during ingestion

    * Location: `BB.txt`, `bbStoreIngest()`, lines 2423–2435, especially line 2428; `ssSofaNormalizeScore()`, lines 10491–10514; `bbPerVal()`, lines 2468–2483.
    * Why it's an issue: `ssSofaNormalizeScore()` preserves a missing period as `null` (it only copies an alias when the source property is non-null), but `bbStoreIngest()` immediately converts every period with `Number()`:
      ```javascript
      var per = function (sc) { return Array.from({ length:_storeRegPeriods }, function (_, index) { var v = Number(sc["period" + (index + 1)]); return Number.isFinite(v) && Number.isInteger(v) && v >= 0 ? v : null; }); };
      ```
      `Number(null)` and `Number("")` are both `0`. The resulting zero is stored as a valid quarter. `bbRegScore()` can accept a complete regulation total even when individual period fields are missing, so the record is not rejected before the period array is built. `bbPerVal()` later accepts the array when its fabricated values sum to the regulation total.
    * Proof: Executed the actual extracted `bbRegScore()` and `ssSofaNormalizeScore()` functions with a four-period configuration. Input home: `current=100`, `normaltime=100`, `period1=null`, `period2=25`, `period3=25`, `period4=50`. Input away: `current=90`, `normaltime=90`, `period1=null`, `period2=20`, `period3=20`, `period4=50`. Actual output:
      ```json
      {
        "homeRegulation": 100,
        "awayRegulation": 90,
        "storedHomePeriods": [0, 25, 25, 50],
        "storedAwayPeriods": [0, 20, 20, 50],
        "storedHomePeriodSum": 100,
        "storedAwayPeriodSum": 90
      }
      ```
      The false Q1 zeros survive because the period sums still equal the valid regulation totals.
    * Damage to the engine: Quarter history can record a game as having scored zero in a quarter when the provider supplied no quarter score. This contaminates Q1–Q4 averages, quarter comparisons, highest/lowest-quarter calculations, and predictions using those histories. The error is especially difficult to detect because ordinary sum validation passes.
    * Permanent fix: Preserve absence before numeric conversion. Replace the `per` function with:
      ```javascript
      var per = function (sc) {
        return Array.from({ length: _storeRegPeriods }, function (_, index) {
          var raw = sc["period" + (index + 1)];
          if (raw == null || String(raw).trim() === "") return null;
          var v = Number(raw);
          return Number.isSafeInteger(v) && v >= 0 ? v : null;
        });
      };
      ```
      Test missing values represented by `null`, `undefined`, and `""`, genuine zero-point periods, and complete period arrays. Verify missing values remain null and `bbPerVal()` refuses quarter calculations requiring an absent period.
    * Improvement after the fix: Missing provider periods will no longer masquerade as genuine zero-point quarters. Full-game records can remain usable while quarter markets consume only complete, verified period data.

Issue 3 :
1. [High] [CONFIRMED BUG] First-half history accepts missing quarter scores as zero

    * Location: `BB.txt`, `bbFirstHalfFromScore()`, lines 595–604; caller `ssBuildTeamHistory()`, lines 10651–10662; H2H construction, line 12368.
    * Why it's an issue: The function converts period fields before checking whether they were actually supplied:
      ```javascript
      const p1 = Number(sc.period1), p2 = Number(sc.period2);
      if (!Number.isInteger(p1) || p1 < 0 || (periods === 4 && (!Number.isInteger(p2) || p2 < 0))) return NaN;
      ```
      For a four-period league, `null` and empty strings convert to zero and pass the integer/non-negative checks. `bbRegScore()` then validates the overall regulation total, not the presence of the two first-half periods. The helper is called while building team histories and H2H entries, so this affects a separate live data path from quarter-store ingestion.
    * Proof: Executed the actual extracted `bbRegScore()` and `bbFirstHalfFromScore()` functions with a four-period configuration. Results:
      ```json
      [
        {"case":"missing Q2","firstHalf":30},
        {"case":"missing Q1","firstHalf":30},
        {"case":"known zero Q2","firstHalf":30}
      ]
      ```
      The first two cases had one null period and one period scoring 30. Both produced the same first-half score as a genuine zero-point period.
    * Damage to the engine: Missing period data becomes apparently valid first-half history in team-form and H2H pipelines. This distorts 1H scoring averages, first-half projections, H2H evidence, and downstream market probabilities.
    * Permanent fix: Validate raw period presence before coercion. Replace the extraction and validation at lines 600–601 with:
      ```javascript
      const rawP1 = sc.period1, rawP2 = sc.period2;
      if (rawP1 == null || String(rawP1).trim() === "" ||
          (periods === 4 && (rawP2 == null || String(rawP2).trim() === ""))) return NaN;
      const p1 = Number(rawP1);
      const p2 = periods === 4 ? Number(rawP2) : NaN;
      if (!Number.isSafeInteger(p1) || p1 < 0 ||
          (periods === 4 && (!Number.isSafeInteger(p2) || p2 < 0))) return NaN;
      ```
      Test null, undefined, empty-string, genuine zero, and complete period inputs for both two-period and four-period competitions. Required missing periods must return `NaN`.
    * Improvement after the fix: Team-form and H2H first-half histories will distinguish unavailable period data from genuine zero scores. Only supported first-half values will enter first-half projections.

Issue 4 :
1. [Medium] [DATA INTEGRITY RISK] Failed localStorage fallback deletes the previous durable history copy

    * Location: `BB.txt`, `bbDurableInstall()`, `writeBigIdb()`, lines 170–178; `writeBigLs()`, lines 180–183.
    * Why it's an issue: When an IndexedDB history write fails, `writeBigIdb()` falls back to `writeBigLs()`. If the fallback replacement also fails, `writeBigLs()` removes the existing key:
      ```javascript
      try { lsSet(k, c); } catch (_e) { try { origRem.call(ls, k); } catch (_f) {} }
      ```
      A quota failure means the new value could not be stored; it does not mean the old value is corrupt. Removing the old key destroys the last saved copy precisely when the replacement failed.
    * Proof: Executed the actual extracted `writeBigIdb()` and `writeBigLs()` with an IndexedDB transaction stub returning null, a localStorage `setItem()` stub throwing `QuotaExceededError`, and an existing `BB_TEAM_RESULTS_V1` value. Actual result:
      ```json
      {"idbResult":false,"before":["BB_TEAM_RESULTS_V1"],"after":[],"oldValueAfter":null}
      ```
    * Damage to the engine: A transient transaction failure combined with localStorage quota pressure can delete the previous team-history or quarter-history snapshot. The attempted new snapshot may exist only in page memory and disappear on reload, while the previous recoverable data has already been destroyed.
    * Permanent fix: Never delete an old value when its replacement cannot be written. Replace `writeBigLs()` with:
      ```javascript
      function writeBigLs(k) {
        var v = bigMem[k];
        if (v == null || !ls) return false;
        try {
          lsSet(k, trimmedCopy(v));
          return true;
        } catch (e) {
          st.error = "LocalStorage fallback failed for " + k + ": " + String(e && e.message || e);
          return false;
        }
      }
      ```
      Test a successful fallback and a double failure. On double failure, the old value must remain byte-for-byte unchanged and the failure must be observable.
    * Improvement after the fix: A failed replacement will preserve the last recoverable history instead of converting a quota error into data deletion.

Issue 5 :
1. [Medium] [SILENT FAILURE] Failed durable mirror transactions restore queues but never schedule another attempt

    * Location: `BB.txt`, `note()` and `flushDirty()`, lines 102–115; `mirrorBatch()`, `mirrorMeta()`, and `flushLedger()`, lines 262–275.
    * Why it's an issue: The timer callback clears `dirtyTimer` before calling `flushDirty()`. On transaction failure, the completion handler restores the dirty keys but does not re-arm the timer:
      ```javascript
      }).then(function (ok) { if (ok) st.lastFlushAt = now(); else keys.forEach(function (k) { dirty[k] = 1; }); return !!ok; });
      ```
      The same pattern exists in `flushLedger()`: it clears `ledgerTimer` at line 269 and restores `ledgerQ`/`metaQ` on failure at line 275 without scheduling another flush. The restored queue therefore remains dormant until an unrelated future write happens to schedule a timer.
    * Proof: Executed the actual extracted `flushDirty()` with one dirty key and a transaction stub returning null. Output:
      ```json
      {"ok":false,"dirtyAfter":{"key1":1},"timerScheduledAfterFailure":0,"dirtyTimer":null}
      ```
      The equivalent `flushLedger()` failure branch restores its queue but does not re-arm `ledgerTimer`.
    * Damage to the engine: Values intercepted after a localStorage quota failure can remain only in the in-memory `overflow` object. If no later write occurs before page closure, those values are lost. Learner-ledger batches and metadata can likewise remain unsaved without another automatic attempt.
    * Permanent fix: Re-arm a bounded retry for each failed queue. In `flushDirty()`, replace the completion handler with:
      ```javascript
      }).then(function (ok) {
        if (ok) st.lastFlushAt = now();
        else {
          keys.forEach(function (k) { dirty[k] = 1; });
          if (!dirtyTimer) dirtyTimer = setTimeout(function () {
            dirtyTimer = null;
            flushDirty();
          }, 5000);
        }
        return !!ok;
      });
      ```
      In `flushLedger()`, after restoring `ledgerQ` and `metaQ`, schedule `ledgerTimer = setTimeout(flushLedger, 5000)` when queued work remains and no timer exists. Test a temporary failure followed by a successful retry without any new application write, persistent failure, and a page close before/after a successful retry.
    * Improvement after the fix: Transient database failures will no longer leave queued writes permanently dormant. Pending durable mirrors will retry without relying on an unrelated later application action.

Issue 6 :
1. [High] [SILENT FAILURE] History writer reports IndexedDB success without committing the BIG history store

    * Location: `BB.txt`, exported `window.bbDurable.flush`, line 487; `setBig()`, lines 189–196; `hydrate()`, lines 198–245; `histStoreWriteRaw()`, lines 50811–50819.
    * Why it's an issue: The exported flush function only flushes the small-key mirror and learner ledger:
      ```javascript
      flush: function () { return Promise.all([flushDirty(), flushLedger()]); }
      ```
      It never calls `writeBigIdb()` for `BB_TEAM_RESULTS_V1` or `BB_QX_STORE_V1`. `setBig()` merely schedules a delayed BIG write after hydration. Before hydration, it places the value in `bigPending`. In the no-database hydration branch, `hydrate()` marks the store hydrated and returns without draining `bigPending`; in the regular branch, the condition at line 226 can also skip a pending-only key when there is no prior IndexedDB/localStorage value. Nevertheless `histStoreWriteRaw()` ignores the flush result and immediately returns an IndexedDB success label:
      ```javascript
      try { await window.bbDurable.flush(); return "IndexedDB"; } catch (_e) {}
      ```
    * Proof: Executed the actual extracted `histStoreWriteRaw()` with the exported flush behavior and an IndexedDB write counter. Actual output:
      ```json
      {"result":"IndexedDB","queuedInMemory":true,"idbWriteCalls":0,"actuallyPersisted":false}
      ```
      The exported flush promise contained no BIG-store write. The pre-hydration path also leaves `bigPending` unpersisted when no prior key exists.
    * Damage to the engine: A team-history update can be reported as saved to IndexedDB even though no history-store transaction was started. A reload during the delayed-write window can lose the update. First-write data queued before hydration can remain only in memory and disappear on page exit.
    * Permanent fix: Make `flush()` drain pending BIG-store values, await every BIG-store transaction, and return true only when those transactions commit. Replace the exported `flush` property with:
      ```javascript
      flush: function () {
        return hydrate().then(function () {
          Object.keys(BIG).forEach(function (k) {
            if (bigPending[k] != null) {
              bigMem[k] = JSON.stringify(mergeStores([parse(bigMem[k]), parse(bigPending[k])]));
              delete bigPending[k];
            }
          });
          if (bigIdbTimer) { clearTimeout(bigIdbTimer); bigIdbTimer = null; }
          var keys = Object.keys(BIG).filter(function (k) { return bigMem[k] != null; });
          var jobs = [flushDirty(), flushLedger()];
          keys.forEach(function (k) { jobs.push(writeBigIdb(k)); });
          return Promise.all(jobs).then(function (results) {
            return results.every(function (result) { return result === true; });
          });
        });
      }
      ```
      In `histStoreWriteRaw()`, change the return condition to `if (await window.bbDurable.flush() === true) return "IndexedDB";`; otherwise take the existing localStorage fallback and report its actual result. Test before/after hydration, a fresh store with no prior key, unavailable IndexedDB, transaction abort, and successful commit.
    * Improvement after the fix: The history writer will only claim IndexedDB persistence after the BIG history record is actually committed. Pending first-write values will be drained, and false/partial flushes will use the fallback instead of being misreported as durable success.

Issue 7 :
1. [High] [DATA INTEGRITY RISK] Concurrent tabs overwrite each other's complete team-history snapshots

    * Location: `BB.txt`, `bbDurableInstall()`, `writeBigIdb()`, lines 170–178; `setBig()`, lines 189–196; `bbStoreLoad()`, line 2226; `bbStoreSave()`, lines 2271–2295; storage listener, lines 2265–2269.
    * Why it's an issue: Each tab loads a full history object into its own `bigMem`. `writeBigIdb()` writes that tab's full snapshot to one shared IndexedDB key without reading the current database value:
      ```javascript
      return tx(["ls"], "readwrite", function (t) { t.objectStore("ls").put({ v: v, t: now() }, k); }).then(function (ok) {
      ```
      `bbStoreLoad()` prefers tab-local `bigMem` through `getBig()`, so a tab can keep a stale copy. The `storage` event listener only reacts to localStorage changes; it does not receive IndexedDB writes from another tab. Consequently, two tabs can each append a different game to the same starting snapshot and the later full-object write replaces the earlier tab's addition.
    * Proof: Executed the actual extracted `writeBigIdb()` in two isolated tab contexts sharing one IndexedDB store. Both began with `base`; Tab A wrote `base + gameA`; Tab B wrote its stale `base + gameB`. Actual final contents:
      ```json
      {"finalGameIds":["base","gameB"],"gameALost":true,"gameBPresent":true}
      ```
      Both writes reported success. This is the direct consequence of a full-key `put()` without a read/merge in the same transaction.
    * Damage to the engine: Using the app in two tabs can silently remove games from durable team history. Missing games then disappear from last-five/last-ten/last-twenty history, scoring averages, team statistics, and subsequent predictions. The same full-snapshot pattern is used for `BB_QX_STORE_V1`, so quarter history is exposed too.
    * Permanent fix: Perform a read-modify-write inside the same IndexedDB read-write transaction so IndexedDB's transaction serialization protects the merge. Replace `writeBigIdb()` with:
      ```javascript
      function writeBigIdb(k) {
        var incoming = bigMem[k];
        if (incoming == null) return Promise.resolve(false);
        return tx(["ls"], "readwrite", function (t) {
          var store = t.objectStore("ls");
          var rq = store.get(k);
          rq.onsuccess = function () {
            var saved = rq.result && typeof rq.result.v === "string" ? parse(rq.result.v) : null;
            var merged = mergeStores([saved, parse(incoming)]);
            store.put({ v: JSON.stringify(merged), t: now() }, k);
          };
        }).then(function (ok) {
          if (ok) {
            st.lastFlushAt = now();
            try { if (ls && origRem) origRem.call(ls, k); } catch (_e) {}
          } else writeBigLs(k);
          return !!ok;
        });
      }
      ```
      Test two tabs writing distinct game IDs in both orders, simultaneous transactions, a missing key, and transaction abort. All distinct IDs must survive both commits.
    * Improvement after the fix: Distinct games added in separate tabs will be merged into the shared durable snapshot rather than one stale tab silently deleting the other's additions.

Issue 8 :
1. [High] [LIKELY BUG] Signal calibration can use later-settled outcomes when a prediction cutoff is unavailable

    * Location: `BB.txt`, `bbSignalModelParams()`, lines 742–753; `bbSignalLearned()`, lines 710–720; `bbSignalLearnedAt()`, lines 721–739; `bbResolvePredictionCutoffMs()`, lines 35262–35277.
    * Why it's an issue: The model begins with the latest learned fit:
      ```javascript
      let learned = bbSignalLearned();
      ```
      It replaces that fit with a chronological version only when a prediction cutoff can be resolved. If no cutoff exists, it clears the learned fit only when replay mode is true:
      ```javascript
      if (Number.isFinite(_cutoffMs)) learned = bbSignalLearnedAt(_cutoffMs);
      else if (_replay) learned = {};
      ```
      `bbResolvePredictionCutoffMs()` returns null when neither context nor fixture metadata provides a parseable event time. Thus a non-replay prediction on that path keeps the latest all-time fit, while the learning routine can include settled tracker rows through `Date.now() + 1`. This bypasses the chronological filter that is applied when a cutoff is available.
    * Proof: Executed the actual extracted `bbSignalModelParams()` with a missing cutoff, non-replay context, and a stored all-time fit containing `n=100`, `k=0.9`, `a=4`. The function used the learned parameters and returned `k=0.7916666667` and `a=3.3333333333`, rather than the no-fit default `k=0.25` and `a=0`. **UNPROVEN** whether the deployed fixture-selection path can produce a historical prediction without any timestamp in `AppState.context.data` or `getCurrentFixtureMeta()`. Exact confirmation test: execute a historical fixture with both timestamp sources absent while the tracker contains outcomes settled after that fixture, then inspect the fit selected by `bbSignalModelParams()`.
    * Damage to the engine: If the missing-cutoff path is reachable for historical fixtures, a prediction can use outcomes that occurred after the event being predicted. Historical comparisons and backtests can then be contaminated by future information and overstate model performance.
    * Permanent fix: Fail closed whenever a chronological cutoff cannot be established. Replace the current selection block with:
      ```javascript
      const _ctx = typeof AppState !== "undefined" ? AppState.context?.data : null;
      const _cutoffMs = typeof bbResolvePredictionCutoffMs === "function"
        ? bbResolvePredictionCutoffMs(null, _ctx)
        : null;
      learned = Number.isFinite(_cutoffMs) ? bbSignalLearnedAt(_cutoffMs) : {};
      ```
      Test valid cutoffs, missing cutoffs, replay mode, and settled rows before/after each event. No fit may include a result settled at or after the prediction cutoff; an unresolved cutoff must use the conservative default.
    * Improvement after the fix: Missing event timestamps will no longer silently disable the chronological calibration guard. Historical predictions will use a pre-event fit or the conservative default, never an unbounded all-time fit.

Issue 9 :
1. [Medium] [DATA INTEGRITY RISK] Learner-ledger recovery skips reconciliation whenever local and mirror record counts match

    * Location: `BB.txt`, `bbDurableInstall()`, `syncLedger()`, lines 288–319.
    * Why it's an issue: Startup recovery compares only the number of local batches with the number of IndexedDB mirror records:
      ```javascript
      var mirrorN = Number(cnt) || 0, local = api.getBatches() || [];
      ```
      Repair runs only when `mirrorN > local.length` or `local.length > mirrorN`. Equal counts bypass both branches without comparing IDs. Two one-record ledgers can have equal counts while containing completely different runs.
    * Proof: Executed the actual extracted `syncLedger()` with local ID `local-A` and a one-record mirror containing `mirror-B`. Actual output:
      ```json
      {
        "mirrorIds": ["mirror-B"],
        "localIds": ["local-A"],
        "mirrorCount": 1,
        "localCount": 1,
        "repairWrites": 0,
        "addedRows": 0,
        "localUnchanged": true,
        "mirrorRemainsStale": true
      }
      ```
      The equal-count path reaches the end of the function without any identity comparison or reconciliation.
    * Damage to the engine: Local learner batches and durable backup records can diverge indefinitely while the mirror count appears healthy. If one copy is later lost, records that existed only in the other copy cannot be recovered. Settled outcomes and calibration evidence can therefore be missing from future learning runs.
    * Permanent fix: Always read mirror rows and reconcile the union of record IDs; do not use count equality as a completion condition. Keep local rows on duplicate IDs, add mirror-only IDs to local state, then write the complete merged local ID set back to IndexedDB. Test equal-count/different-ID, mirror-only, local-only, empty, duplicate-ID, and transaction-failure cases. After a successful sync, the local and mirror ID sets must match.
    * Improvement after the fix: Equal counts will no longer conceal missing or substituted learner records. Recovery will reconcile actual identities instead of treating a matching total as proof of consistency.

Issue 10 :
1. [High] [DATA INTEGRITY RISK] Learner imports announce completion and full restores can reload before batch writes commit

    * Location: `BB.txt`, `bbALPutBatch()`, lines 47314–47349; `bbALMergeIncoming()`, lines 49730–49744; `bbALImportFile()`, lines 49761–49775; `restoreFromInput()`, lines 392–445, especially lines 423 and 435–442; `drainMainLedger()`, lines 369–390.
    * Why it's an issue: `bbALPutBatch()` returns a promise that resolves only after the IndexedDB batch transaction completes (or the fallback write queue finishes). However, `bbALMergeIncoming()` discards that promise for both new and updated batches:
      ```javascript
      if (!cur) { g_bbAL.batches.push(inc); byId.set(inc.id, inc); sv(inc); stats.added++; stats.markets += inc.markets.length; return; }
      ...
      if (changed) { bbALRecomputeBatch(cur); sv(cur); stats.merged++; }
      ```
      `bbALImportFile()` awaits the stream callback, but the callback calls `bbALMergeIncoming()` without awaiting a save promise; it then displays `Import done` after parsing. The full-backup path compounds this by invoking `window.bbALImportFile(...)` without awaiting it and returning an already-resolved `p`:
      ```javascript
      window.bbALImportFile({ files: [blob], value: "" });
      ...
      return p;
      ```
      `drainMainLedger()` is not a reliable completion barrier: it immediately returns true when IndexedDB is unavailable or the in-memory batch count is zero, and otherwise compares only total database count to total in-memory count, not the IDs being restored.
    * Proof: Executed the actual extracted import functions with a deliberately pending `bbALPutBatch()` transaction. The importer had one batch in memory, one save call, and `writeSettled=false` while `bbALImportFile()` had already returned. Output:
      ```json
      {"batchesInMemory":1,"saveCalls":1,"writeSettled":false,"importReturnedBeforeWriteCommit":true}
      ```
      Executed the actual full-backup restore path with IndexedDB unavailable and an import promise left pending. Output:
      ```json
      {"importInvoked":true,"importPromiseStillPending":true,"reloaded":true,"alerts":["Backup restored. The app will reload."]}
      ```
    * Damage to the engine: Users can be told that a learner backup was imported or a full backup restored while some batch writes are still pending. A reload or tab closure can interrupt the queued writes and lose imported runs, markets, and settled outcomes. The count-only drain can also mistake unrelated existing rows for the requested restored records.
    * Permanent fix: Make `bbALMergeIncoming()` async and await every `sv()` write before incrementing successful import counts. In `bbALImportFile()` change the stream callback to `await bbALMergeIncoming(o, byId, intern, reg, stats)`. In the full-backup branch, assign the returned import promise to `p` and return it:
      ```javascript
      var p = Promise.resolve();
      if (nLed && window.bbALImportFile) {
        var blob = new Blob([JSON.stringify({ format: "BB_AUTONOMOUS_LEARNER_BACKUP", batches: data.ledger.batches, learner: data.ledger.learner || {} })], { type: "application/json" });
        p = window.bbALImportFile({ files: [blob], value: "" });
      }
      return p;
      ```
      Test delayed and aborted IndexedDB transactions, localStorage fallback writes, duplicate batches, standalone learner imports, and full backups. The success alert and reload must occur only after every requested batch ID has a completed save.
    * Improvement after the fix: Import success will mean batch persistence has completed, not merely that parsing finished. Full restores will not reload while imported learner records are still waiting in an asynchronous write queue.

Issue 11 :
1. [High] [CONFIRMED BUG] Brain trap for a team-total market can veto the opposing team's pick

    * Location: `BB.txt`, `bbBrSegKeys()`, lines 50541–50550, especially line 50546; `bbBrApply()`, lines 50604–50620, especially line 50613; live caller `bbALApplyProjectionCorrections()`, lines 48970–48973.
    * Why it's an issue: Trap generation correctly scopes team-total evidence to the team whose team-total market is being learned:
      ```javascript
      const teams = BB_AL_TEAM_MARKETS.has(mk) ? [mk.endsWith("team_b") ? c : a] : [a, c];
      ```
      But live application ignores that scope and searches both teams for every market:
      ```javascript
      const hit = [a, c].map((t) => "Team|" + t + "|" + mk + "|" + side).concat([...]).find((k) => k && traps.has(k));
      ```
      For a `team_a` pick, a validated `Team|Beta Club|team_a|OVER` trap can therefore match and veto the pick for Alpha Club. The live caller invokes this function during projection correction, and the result is changed to `NO PLAY`.
    * Proof: Executed the actual extracted `bbBrApply()` with an Alpha Club vs Beta Club `team_a` OVER pick and a single stored trap for `Team|Beta Club|team_a|OVER`. Actual output:
      ```json
      {
        "marketKey":"team_a",
        "pick":"NO PLAY",
        "bbALOriginalPick":"OVER",
        "bbBrainVeto":"validated trap Team · Beta Club · team_a · OVER",
        "actualMatchedKey":"Team|Beta Club|team_a|OVER",
        "shouldMatchForTeamAMarket":"Team|Alpha Club|team_a|OVER"
      }
      ```
    * Damage to the engine: A historical pattern belonging to one team's scoring market can suppress the other team's live projection. This changes live prediction eligibility and can incorrectly remove a valid play.
    * Permanent fix: Use the same team-scoping rule in `bbBrApply()` as in `bbBrSegKeys()`. Replace the candidate construction with:
      ```javascript
      const teamCandidates = BB_AL_TEAM_MARKETS.has(mk)
        ? [mk.endsWith("team_b") ? c : a]
        : [a, c];
      const hit = teamCandidates.map((t) => "Team|" + t + "|" + mk + "|" + side)
        .concat(["League|" + lg + "|" + mk + "|" + side,
          pair ? "Matchup|" + pair + "|" + mk + "|" + side : ""])
        .find((k) => k && traps.has(k));
      ```
      Test `team_a` and `team_b` picks with a trap for the correct team, the opposing team, the league, and the matchup. Only the intended scoped keys may veto.
    * Improvement after the fix: Team-total trap evidence will apply only to the team whose market was tested. An opposing team's historical trap can no longer veto the wrong team's prediction.

Issue 12 :
1. [Medium] [PERFORMANCE RISK] Concurrent margin-gate runs bypass the busy guard across asynchronous initialization

    * Location: `BB.txt`, `bbALRunMarginGateLab()`, lines 49417–49422 and 49474–49480; same-owner lock implementation, lines 9–16; scheduled caller, lines 49482–49484.
    * Why it's an issue: The function checks `bbALMarginBusy` before awaiting initialization and durable readiness, then acquires a lock that explicitly allows the same owner to acquire again:
      ```javascript
      if (bbALMarginBusy) { bbALMarginAgain = true; return g_bbAL.marginGateLab; }
      await bbALInit();
      ... await window.bbDurable.ready();
      if (!window.bbHeavy.acquire("al-margin")) { ... }
      bbALMarginBusy = true;
      ```
      Two callers that enter before `bbALInit()` or `ready()` resolves both pass the initial check. Because `bbHeavy.acquire()` permits reacquisition by the same owner (`owner !== name` is the only rejection condition), both calls acquire and execute the expensive backtest concurrently. Both can build and save `g_bbAL.marginGateLab`, and either `finally` block clears the shared busy flag while the other run is still active.
    * Proof: Executed the actual extracted `bbALRunMarginGateLab()` with two concurrent calls held at the same pending initialization promise. Output:
      ```json
      {"acquires":2,"builds":2,"saves":2,"finalBusy":false,"owner":null}
      ```
      One logical margin-gate job therefore performed two builds and two saves instead of one.
    * Damage to the engine: Duplicate historical backtests consume CPU and IndexedDB work, can run against changing learner rows, and can overwrite the same margin-gate state with competing snapshots. The shared busy flag and heavy-task owner no longer reliably describe whether the job is actually running.
    * Permanent fix: Re-check the busy flag after all initialization/readiness awaits and immediately before acquiring the lock; keep that check and setting the flag synchronous with no intervening await:
      ```javascript
      await bbALInit();
      try { if (window.bbDurable && window.bbDurable.ready) await window.bbDurable.ready(); }
      catch (_durableReadyError) {}
      if (bbALMarginBusy) {
        bbALMarginAgain = true;
        return g_bbAL.marginGateLab;
      }
      if (!window.bbHeavy.acquire("al-margin")) {
        bbALMarginAgain = true;
        bbALScheduleMarginGateLab(!!force);
        return g_bbAL.marginGateLab;
      }
      bbALMarginBusy = true;
      ```
      Test simultaneous manual and scheduled calls released from initialization together. Only one build/save may execute; the second call must set the rerun flag and schedule one follow-up.
    * Improvement after the fix: The margin-gate lab will run once per in-flight window. Duplicate backtests and overlapping state writes will be prevented even when multiple callers enter before asynchronous initialization completes.

Issue 13 :
1. [Medium] [SILENT FAILURE] OMEGA KV checkpoint writes can fail and resolve as if they succeeded

    * Location: `BB.txt`, `kvOpen()` and `kvSet()`, lines 50766–50769; historical recovery checkpoint writes, lines 50960, 50971, and 50977; `memtab` checkpoint writes, lines 51351–51355 and 51770.
    * Why it's an issue: When the OMEGA KV database is unavailable, `kvSet()` catches localStorage write failure and returns without a value:
      ```javascript
      if (!db) { try { localStorage.setItem("BB_OMEGA_KV_" + key, JSON.stringify(val)); } catch (_e) {} return; }
      ```
      When IndexedDB is available but its transaction fails, the function resolves `false` rather than rejecting. Callers use `await kvSet(...)` but do not inspect the result, so both `false` and `undefined` are treated as successful checkpoint writes. `kvOpen()` also caches a null result in `kvReady` after `onerror` or `onblocked`, preventing a later attempt to reopen the KV database.
    * Proof: Executed the actual extracted `kvOpen()` and `kvSet()` with IndexedDB unavailable and localStorage `setItem()` throwing `QuotaExceededError`. Actual output:
      ```json
      {"returned":"undefined","stored":null,"dbAvailable":false,"writeFailureWasVisible":false}
      ```
      The checkpoint was not stored and the awaited call completed without an error or a true/false success result. The IndexedDB transaction failure branch separately resolves `false`, which its current callers also ignore.
    * Damage to the engine: Historical recovery progress (`verifiedHistoricalRecoveryV3`) and long-running `memtab` backtest checkpoints can be lost while recovery/backtesting continues as though the checkpoint was saved. A reload can force a full restart or lose resumable progress, and the user receives no clear indication that the persistence layer failed.
    * Permanent fix: Make `kvSet()` reject on every failed persistence path so existing `await` callers cannot silently continue. Replace it with:
      ```javascript
      async function kvSet(key, val) {
        const db = await kvOpen();
        if (!db) {
          try {
            localStorage.setItem("BB_OMEGA_KV_" + key, JSON.stringify(val));
            return true;
          } catch (e) {
            throw new Error("OMEGA KV localStorage write failed: " + String(e && e.message || e));
          }
        }
        return new Promise((resolve, reject) => {
          try {
            const tx = db.transaction([KV_STORE], "readwrite");
            tx.objectStore(KV_STORE).put(val, key);
            tx.oncomplete = () => resolve(true);
            tx.onerror = tx.onabort = () => reject(tx.error || new Error("OMEGA KV transaction failed"));
          } catch (e) { reject(e); }
        });
      }
      ```
      Test localStorage quota failure, IndexedDB abort, normal commit, and subsequent resume. A failed checkpoint must surface through the existing recovery/backtest error handling and must not be treated as saved.
    * Improvement after the fix: Checkpoint-dependent jobs will no longer silently advance after a failed save. A persistence failure will be observable and the job can stop safely instead of pretending that progress is resumable.

Issue 14 :
1. [Medium] [DATA INTEGRITY RISK] Missing tracker snapshot dates are cached as empty packs and never fetched again

    * Location: `BB.txt`, `bbTk3LoadMissingSnapshots()`, lines 26436–26476, especially line 26461.
    * Why it's an issue: After a successful response, each requested date is cached even when the response omits that date:
      ```javascript
      b.forEach((d) => { packs[d] = data.snaps[d] || {}; cacheRec.days[d] = { rev: m.snaps[d].rev, text: JSON.stringify(packs[d]) }; cacheDirty = true; });
      ```
      If the server returns `{snaps:{}}` for a date listed in the manifest, the client stores `{}` with the current manifest revision. On the next call, the cache check at lines 250–252 (relative to this function: lines 250–252 in the displayed function body; physical lines 26450–26452) accepts that revision and parses the empty object, so the date is not requested again. The pick retains `_hasSnap=true` but has no attached snapshot.
    * Proof: Executed the actual extracted `bbTk3LoadMissingSnapshots()` with a manifest revision of 7. The first successful response omitted the requested date; a later response would have contained the snapshot. Actual output:
      ```json
      {
        "first":{"fetches":1,"writes":1,"cachedPack":{"rev":7,"text":"{}"},"attached":false},
        "afterSecond":{"fetches":1,"writes":1,"cachedPack":{"rev":7,"text":"{}"},"attached":false,"snapshot":null,"snapshotRequests":1}
      }
      ```
      The second call made no new request because the false empty pack was accepted at the same revision.
    * Damage to the engine: Restored tracker picks can permanently lack the original snapshot context needed for audit, replay, and investigation. A transiently incomplete server response becomes a persistent local cache miss that is treated as a valid cached result.
    * Permanent fix: Cache only dates explicitly present with a valid object pack. Replace line 26461 with:
      ```javascript
      b.forEach((d) => {
        if (!Object.prototype.hasOwnProperty.call(data.snaps, d)) return;
        const pack = data.snaps[d];
        if (!pack || typeof pack !== "object" || Array.isArray(pack)) return;
        packs[d] = pack;
        cacheRec.days[d] = { rev: m.snaps[d].rev, text: JSON.stringify(pack) };
        cacheDirty = true;
      });
      ```
      Test an omitted date followed by a complete response, explicit empty-but-valid pack, null pack, and malformed pack. An omitted or malformed date must remain eligible for another fetch.
    * Improvement after the fix: A partial successful response will no longer poison the snapshot cache. Missing dates can be fetched again and the original tracker context can be attached when the server later supplies it.

Issue 15 :
1. [Medium] [SILENT FAILURE] Learner database initialization remains cached after its connection is closed or its open request fails

    * Location: `BB.txt`, `bbALInit()`, lines 47473–47575, especially lines 47474–47475, 47508–47522.
    * Why it's an issue: `bbALInit()` returns the cached `bbALInitPromise` forever once one attempt has started:
      ```javascript
      if (bbALInitPromise) return bbALInitPromise;
      bbALInitPromise = new Promise((resolve) => {
      ```
      The `req.onerror` branch resolves `false` but never clears `bbALInitPromise`, so later calls cannot retry. There is no `req.onblocked` handler or timeout, so a blocked open can leave all callers waiting indefinitely. After a successful open, the `onversionchange` handler closes the connection and sets `bbALDB = null` but again leaves `bbALInitPromise` resolved to `true`:
      ```javascript
      bbALDB.onversionchange = function () { try { bbALDB.close(); } catch (_e) {} bbALDB = null; g_bbAL.dbStatus = "closed"; };
      ```
      Subsequent `bbALInit()` calls therefore report the old success while the actual database handle is null.
    * Proof: Executed the actual extracted `bbALInit()` with a successful fake IndexedDB open, then fired the real `onversionchange` handler and called `bbALInit()` again. Output:
      ```json
      {"first":true,"second":true,"dbClosed":true,"dbIsNull":true,"cachedPromiseStillResolved":true,"status":"closed"}
      ```
      The second call returned true without reopening the database. The error branch's permanently cached false result and the absence of a blocked handler are also explicit in the source.
    * Damage to the engine: After an IndexedDB upgrade in another tab, the learner subsystem cannot reinitialize its database connection for the remainder of the page session. Batch writes are diverted to the weaker fallback path while callers may continue to treat initialization as successful. A blocked request can also stall import/training callers indefinitely; a first open error permanently prevents retry.
    * Permanent fix: Invalidate the cached promise on open failure and on every version change; bound blocked opens and ignore/close any late success after timeout. At minimum replace the error and version-change handlers with:
      ```javascript
      req.onerror = function () {
        g_bbAL.dbStatus = "fallback";
        g_bbAL.fallbackWarning = "IndexedDB could not open. Local browser storage fallback enabled.";
        bbALInitPromise = null;
        resolve(false);
      };
      req.onblocked = function () {
        g_bbAL.dbStatus = "opening blocked";
        g_bbAL.fallbackWarning = "Close the other tab using this database or retry after it closes.";
      };
      req.onsuccess = function () {
        bbALDB = req.result;
        bbALDB.onversionchange = function () {
          const oldDb = bbALDB;
          try { oldDb.close(); } catch (_e) {}
          bbALDB = null;
          bbALInitPromise = null;
          g_bbAL.dbStatus = "closed";
        };
        // retain the existing schema/read completion logic below
      };
      ```
      Also add a bounded open timeout that clears `bbALInitPromise`, resolves the current attempt as failed, and closes any request result that arrives after that timeout. Test open error followed by recovery, blocked then unblocked, blocked timeout followed by retry, and versionchange followed by a second successful open.
    * Improvement after the fix: The learner database can recover after an upgrade or transient open failure. Initialization status will no longer say true while its connection is closed, and blocked requests will not leave import/training callers waiting forever.

Issue 16 :
1. [Medium] [DATA INTEGRITY RISK] Storage cleanup deletes persistent OMEGA recovery and backtest checkpoints

    * Location: `BB.txt`, `bbFreeStorage()`, lines 2228–2259, especially line 2246; `bbStoreSave()`, lines 2283–2290; durable-install `SKIP_PREFIX`, line 53; OMEGA KV fallback `kvSet()`, line 50768; `HIST_RECOVERY_KEY`, line 50770; checkpoint writes, lines 50960, 50971, 51351–51355, and 51770; automatic storage steward callers `storageGuard()` and its callers, lines 51672–51675 and 51767–51779.
    * Why it's an issue: The storage cleanup treats every key beginning `BB_OMEGA_KV_` as disposable:
      ```javascript
      if (k && (k.indexOf("BB_OMEGA_KV_") === 0 || k === "engineVolCache_v1" || k.indexOf("snapshot_") === 0)) { try { localStorage.removeItem(k); } catch (_e) {} }
      ```
      But `kvSet()` uses that exact prefix for durable localStorage fallback records, including `BB_OMEGA_KV_verifiedHistoricalRecoveryV3` and `BB_OMEGA_KV_memtab`. The durable wrapper explicitly excludes this prefix from its mirrored IndexedDB store (`SKIP_PREFIX` at line 53), so when the OMEGA KV database is unavailable, these checkpoint records exist only in localStorage. `bbStoreSave()` calls `bbFreeStorage({ skipTeamStore: true })` after its first localStorage write attempt fails, so a quota-pressure retry can delete those recovery/backtest checkpoints before trying to save the team store.
    * Proof: Executed the actual extracted `bbFreeStorage()` with `BB_OMEGA_KV_verifiedHistoricalRecoveryV3` present and `skipTeamStore:true`. Actual output:
      ```json
      {"result":99,"remainingKeys":[],"checkpointRemaining":false}
      ```
      The checkpoint key was removed by the cleanup pass. The production call path from `bbStoreSave()` to `bbFreeStorage()` on a failed first localStorage write is present at lines 2283–2289.
    * Damage to the engine: A storage-pressure event while IndexedDB KV is unavailable can erase the historical-recovery checkpoint and active `memtab` progress. This is reachable both from `bbStoreSave()` after a quota failure and from the autonomous storage steward when localStorage usage exceeds its threshold. A recovery or backtest that was meant to resume can restart from the beginning or lose its saved continuation state, with no indication that the checkpoint was deliberately deleted. The checkpoint is not protected by the durable mirror because the prefix is in `SKIP_PREFIX`.
    * Permanent fix: Treat OMEGA KV records as persistent state, not generic cache. Remove the `BB_OMEGA_KV_` prefix from the deletion condition in `bbFreeStorage()` and keep cleanup limited to the explicitly disposable cache keys:
      ```javascript
      keys.forEach(function (k) {
        if (k && (k === "engineVolCache_v1" || k.indexOf("snapshot_") === 0)) {
          try { localStorage.removeItem(k); } catch (_e) {}
        }
      });
      ```
      Test with KV IndexedDB unavailable, both recovery and `memtab` checkpoints present, and a quota-triggered `bbStoreSave()` retry. The checkpoint keys must remain intact while only disposable cache keys are removed.
    * Improvement after the fix: Storage cleanup will free disposable cache data without deleting resumable recovery/backtest state. Quota pressure will no longer erase the only local copy of OMEGA KV checkpoints.


Issue 17 :
1. [High] [DATA INTEGRITY RISK] Truncated learner backup files are accepted as successfully imported

    * Location: `BB.txt`, `bbALStreamBatches()`, lines 49703–49729, especially lines 49706 and 49721–49728; `bbALImportFile()`, lines 49761–49775.
    * Why it's an issue: The streaming parser stops normally when the file reaches EOF, even when it never encounters the closing `]` for the `batches` array. The only loop condition is `while (pos < size && !done)`, and the function returns at the end without requiring `done === true` or checking for an unfinished object. `bbALImportFile()` treats any normal return from the stream as a complete import and displays its success alert. A truncated file can therefore import the complete prefix of its batches, silently omit the remainder, and still be reported as successfully imported.
    * Proof: Executed the actual extracted `bbALStreamBatches()` with a Blob containing a valid backup header and one complete batch object but no closing array bracket:
      ```json
      {"format":"BB_AUTONOMOUS_LEARNER_BACKUP","batches":[{"id":"a","markets":[]}
      ```
      The function returned normally and delivered the batch to the callback:
      ```json
      {
        "returnedNormally": true,
        "head": {"format":"BB_AUTONOMOUS_LEARNER_BACKUP"},
        "batches": [{"id":"a","markets":[]}],
        "closingArrayPresent": false
      }
      ```
      The parser never observed the closing `]`, but it did not throw. The importer therefore continues to its `Import done` alert at line 49773.
    * Damage to the engine: A damaged, interrupted, or incompletely copied learner backup can silently restore only a prefix of the stored runs. The user is told the import completed, making missing later runs and settled outcomes difficult to identify. A partially imported ledger can then be used by subsequent calibration and learning jobs as though the backup were complete.
    * Permanent fix: Require the parser to reach the closing batches-array delimiter and finish with no incomplete object before returning. Add this check immediately after the `while` loop in `bbALStreamBatches()`:
      ```javascript
      if (!done || depth !== 0 || inStr || partial !== "") {
        throw new Error("Learner backup is truncated or incomplete.");
      }
      ```
      Test valid empty and non-empty backups, truncation immediately after the header, truncation between batches, truncation inside a batch object, missing closing `]`, and a valid file with trailing whitespace. Every incomplete file must reject and display the import-failed path; only a fully closed array may display import success.
    * Improvement after the fix: Incomplete learner backups will be rejected instead of being silently accepted as complete. The import-success message will mean the entire batches array was parsed, not merely that the available prefix was consumed.
Issue 18 :
1. [Medium] [DATA INTEGRITY RISK] Storage removal and clear discard overflow-only values before the native operation succeeds

    * Location: `BB.txt`, `bbDurableInstall()`, `Storage.prototype.removeItem`, lines 128–132; `Storage.prototype.clear`, lines 133–137.
    * Why it's an issue: The wrappers delete the in-memory overflow copy before invoking the original browser operation:
      ```javascript
      var key = String(k); delete overflow[key];
      var r = origRem.apply(this, arguments); qxInv(key); note(key); return r;
      ```
      The `clear()` wrapper has the same order: it sets `overflow = {}` before `origClear.apply(this, arguments)`. Overflow exists precisely because a previous `localStorage.setItem()` failed. If the browser denies `removeItem()` or `clear()` (for example, a `SecurityError` caused by a storage restriction), the native operation throws after the newer overflow value has already been discarded. The old durable value remains in localStorage, while the newer in-memory value is lost.
    * Proof: Executed the actual wrapper logic with `origRem` and `origClear` throwing `SecurityError`. After failed `removeItem`, the overflow value was gone while the old durable key remained. After failed `clear`, all overflow entries were gone while the old durable key remained:
      ```json
      {
        "afterRemove": {"durableOld":"durable-old","overflowOld":null,"removeError":"SecurityError"},
        "afterClear": {"durableOld":"durable-old","overflowKeys":[],"clearError":"SecurityError"}
      }
      ```
    * Damage to the engine: A failed delete or clear can silently destroy the newest copy of an application setting or result while leaving an older value in persistent storage. After reload, the application can restore stale data and conceal the failed operation.
    * Permanent fix: Perform the native operation first and mutate overflow only after it succeeds. Replace both wrappers with:
      ```javascript
      Storage.prototype.removeItem = function (k) {
        if (this !== ls) return origRem.apply(this, arguments);
        var key = String(k);
        var result = origRem.apply(this, arguments);
        delete overflow[key];
        qxInv(key);
        note(key);
        return result;
      };
      Storage.prototype.clear = function () {
        if (this !== ls) return origClear.apply(this, arguments);
        var keys = [];
        for (var i = 0; i < ls.length; i++) keys.push(ls.key(i));
        var result = origClear.apply(this, arguments);
        overflow = {};
        qxInv("BB_TEAM_RESULTS_V1");
        qxInv("BB_QX_STORE_V1");
        keys.forEach(function (k) { if (k) note(k); });
        return result;
      };
      ```
      Test successful and throwing native operations with durable-only keys, overflow-only keys and keys present in both stores. On a thrown native operation, assert that overflow is byte-for-byte unchanged.
    * Improvement after the fix: A failed browser-storage operation will no longer erase the newer overflow copy. The in-memory and durable values will remain consistent with whether the requested delete or clear actually succeeded.

Issue 19 :
1. [High] [CONFIRMED BUG] Reverse-intelligence H1 and Q1 form components use full-game scores instead of period scores

    * Location: `BB.txt`, `bb710FixtureSeries()`, line 1444; caller `bb710BuildRecentFormComponents()`, lines 1517–1521.
    * Why it's an issue: `bb710FixtureSeries()` correctly calculates a market-specific `value` for half and quarter markets, but it separately assigns the scored/allowed fields from full-game scores:
      ```javascript
      .map(r => ({fixtureId:String(r.eventId),timestamp:bbParseEventTimeMs(r.date),value:value(r,side),marketOwn:r.myFT,marketOpp:r.oppFT}));
      ```
      `bb710BuildRecentFormComponents()` then copies those fields directly into its recent-form `scored` and `allowed` series:
      ```javascript
      scored: Number(r.marketOwn), allowed: Number(r.marketOpp), metric: Number(r.value)
      ```
      For H1 and Q1, `value` is based on period points, but `scored` and `allowed` are still full-game values. The H1/Q1 recent-form components therefore combine a period total with full-game scored/allowed averages. This affects market bases `h1` and `q1`, including their team-specific market aliases.
    * Proof: Executed the actual extracted functions with five-period-history rows containing FT scores A=100/B=90, H1 scores A=50/B=48 and Q1 scores A=25/B=24. The resulting components were:
      ```json
      {
        "h1A":{"scored":100,"allowed":90,"metric":90},
        "h1B":{"scored":80,"allowed":95,"metric":88},
        "q1A":{"scored":100,"allowed":90,"metric":45},
        "q1B":{"scored":80,"allowed":95,"metric":44},
        "expectedMarketValues":{
          "h1A":{"scored":50,"allowed":48},
          "h1B":{"scored":40,"allowed":40},
          "q1A":{"scored":25,"allowed":24},
          "q1B":{"scored":20,"allowed":20}
        }
      }
      ```
    * Damage to the engine: H1 and Q1 recent-form scoring/defence inputs are inflated with full-game points. Any projection, calibration or market comparison consuming these components is working with inconsistent periods and can produce wrong H1/Q1 totals and team-total predictions.
    * Permanent fix: Derive the scored/allowed pair from the same period as the requested base market. Replace the row mapping in `bb710FixtureSeries()` with:
      ```javascript
      const periodPair = (r) => {
        if (mk === "h1") return [Number(r.h1), Number(r.oh1)];
        if (mk === "h2") return [Number(r.h2), Number(r.oh2)];
        const q = /^q([1-4])$/.exec(mk);
        if (q) {
          const n = Number(q[1]);
          return [Number(r["q" + n]), Number(r["oppQ" + n])];
        }
        return [Number(r.myFT), Number(r.oppFT)];
      };
      const rows = side => (root[side]?.overall?.overallGameRows5 || []).slice(0, take)
        .filter(r => r && r.regulationScoreVerified === true && Number.isFinite(value(r, side)))
        .map(r => {
          const pair = periodPair(r);
          return {
            fixtureId: String(r.eventId),
            timestamp: bbParseEventTimeMs(r.date),
            value: value(r, side),
            marketOwn: pair[0],
            marketOpp: pair[1]
          };
        });
      ```
      Test H1, H2, Q1–Q4 and FT with independently different period and final scores. Confirm every `scored`/`allowed` observation uses the market's own period and still reconciles with its paired opponent value.
    * Improvement after the fix: Period-specific recent-form inputs will use period-specific points for both scoring and defence. H1/Q1 predictions will no longer be contaminated by full-game scoring averages.

Issue 20 :
1. [Medium] [SILENT FAILURE] Team and quarter history savers report IndexedDB persistence before the queued write is committed

    * Location: `BB.txt`, `bbDurableInstall()` `setBig()`, lines 189–196; `bbQxStoreSave()`, lines 5204–5216; `bbStoreSave()`, lines 2277–2281.
    * Why it's an issue: `setBig()` only updates the in-memory snapshot and schedules a later write:
      ```javascript
      if (!st.hydrated) { bigPending[k] = str; }
      else { scheduleBigWrites(k); }
      return true;
      ```
      Both history savers treat that immediate `true` result plus `status().idbOk` as proof that the dataset has been committed. For example:
      ```javascript
      if (durableOk && durableReady) {
        BB_QX_STORE_STATUS.backend = "IndexedDB"; BB_QX_STORE_STATUS.persisted = true;
        ... return true;
      }
      ```
      `idbOk` indicates that the database opened; it does not indicate that the scheduled BIG-store transaction completed. The savers can return success and publish `persisted:true` while the data is still only in `bigMem` or `bigPending`.
    * Proof: Executed the actual `bbQxStoreSave()` with `setBig()` returning its real immediate queue-success value and an open IndexedDB status, while the transaction scheduler was held before commit. Actual result:
      ```json
      {
        "returned":true,
        "status":{"backend":"IndexedDB","persisted":true,"readError":null,"writeError":null},
        "queuedKey":"BB_QX_STORE_V1",
        "queueContainsGame":true,
        "idbTransactionsCommitted":0,
        "localStorageWrites":0
      }
      ```
    * Damage to the engine: Ingest and history code can report a successful durable save even though no persistent copy has been committed. Closing or reloading before the delayed write completes can discard the only updated copy. The UI and caller also lose the opportunity to distinguish pending persistence from confirmed persistence.
    * Permanent fix: Do not treat `setBig()` or `idbOk` as a commit receipt. Keep the synchronous localStorage write as the confirmed fallback and expose IndexedDB as pending until an actual transaction succeeds. In `bbQxStoreSave()`, remove the early `if (durableOk && durableReady) { ... return true; }` branch so the existing localStorage write path executes; report `backend = durableOk ? "IndexedDB pending · localStorage" : "localStorage"` only after `localOk` is true. Apply the same rule in `bbStoreSave()` by removing its early return on `durableStatus.idbOk`, allowing its existing localStorage write loop to run. Only a later completion callback tied to `writeBigIdb()` may change the backend status to confirmed `IndexedDB`. Test with an opened database but a delayed, aborted and successful BIG-store transaction; before commit, assert a confirmed localStorage copy or `persisted:false`, never `backend:"IndexedDB"` with zero committed transactions.
    * Improvement after the fix: The history stores will have a confirmed persistent copy before reporting success. An open database will no longer be mistaken for a committed history write.

Issue 21 :
1. [Medium] [DATA INTEGRITY RISK] SofaScore paste ingests records before league and gender validation

    * Location: `BB.txt`, `parseSofascoreIndividual()`, lines 12103–12104; subsequent league filtering lines 12118–12121; gender checks lines 12135–12157; competition rejection lines 12164–12176.
    * Why it's an issue: The paste path writes every extracted event into the shared history store before it filters the events against the selected league or checks gender:
      ```javascript
      let events = ssExtractPastedEvents(parsed);
      try { bbStoreIngest(events, "paste " + side); } catch (_bbSI) {}
      ```
      The actual validation occurs afterward. Foreign-league events can therefore be persisted even when the function later rejects the pasted data for a competition mismatch. The ingestion call is also wrapped in an empty catch, so the user receives no indication that an invalid paste has already mutated shared history.
    * Proof: Executed the actual extracted paste-ingestion ordering with the active league set to NBA and a pasted event identified as a different competition. `bbStoreIngest()` was called once before `ssFilterEventsToSelectedLeague()` and `ssPasteMatchesSelectedLeague()` rejected the foreign competition. The resulting stored record was namespaced to `sofascore|foreign_comp_77` while the active league remained `nba`:
      ```json
      {"ingested":1,"record":{"rp":4,"ut":"foreign_comp_77","utn":"Foreign League","h":"foreign-home","a":"foreign-away"},"activeLeague":"nba","activeNamespace":"sofascore|foreign_comp_77"}
      ```
    * Damage to the engine: Rejected pastes can still pollute team and quarter history with foreign competitions. Those records may later be discovered by shared history consumers, misidentified teams, or cause the engine to use contaminated samples despite the visible paste operation having been rejected.
    * Permanent fix: Move `bbStoreIngest()` after all parsing, league filtering, gender validation and competition validation have succeeded, and ingest only the final accepted `events` array. Remove the early call at line 12104 and place it immediately after the successful `ssPasteMatchesSelectedLeague()` check. Test matching leagues, foreign leagues, men's/women's mismatches, mixed-competition pastes, empty search results and rejected pastes; every rejected path must leave both team and quarter stores unchanged.
    * Improvement after the fix: Only accepted, validated SofaScore events will enter shared history. A rejected paste will no longer mutate the engine's stored competition data.

Issue 22 :
1. [Medium] [SILENT FAILURE] Later duplicate tuner Apply handler treats a failed result object as success

    * Location: `BB.txt`, first `window.applyTunerProposalFromUI`, lines 13773–13798; later overriding definition, lines 13868–13881.
    * Why it's an issue: The first handler correctly checks the returned object's `ok` property and displays the failure reason. A later definition replaces it with:
      ```javascript
      if (applyTunerProposal(league)) {
        if (typeof renderConfigsPanel === "function") renderConfigsPanel();
      }
      ```
      `applyTunerProposal()` returns an object in both cases: `{ok:true,...}` on success and `{ok:false,reason:...}` on failure. Both objects are truthy, so the overriding handler treats a failed apply as successful and suppresses the error alert/debug path from the earlier version.
    * Proof: Executed the actual later handler with `applyTunerProposal()` returning `{ok:false, reason:"QuotaExceededError"}`. The handler displayed no alert, recorded no failure diagnostic and rendered the panel once:
      ```json
      {"alerts":[],"renders":1,"debug":[]}
      ```
    * Damage to the engine: A failed tuning application can appear to have succeeded. The operator may continue evaluating or relying on parameters that were rolled back or never persisted, while the UI provides no failure explanation.
    * Permanent fix: Keep exactly one handler and make it inspect the result contract. Replace the later definition with:
      ```javascript
      window.applyTunerProposalFromUI = function (league) {
        const scopeKey = league || "global";
        const proposal = getStoredTunerProposalRaw(league);
        if (!proposal) {
          if (typeof renderConfigsPanel === "function") renderConfigsPanel();
          return;
        }
        if (!confirm("Apply the pending tuning proposal for " + scopeKey + "? This will overwrite the current tunable parameter values.")) return;
        const result = applyTunerProposal(league);
        if (!result || result.ok !== true) {
          const reason = result && result.reason ? result.reason : "Unknown apply failure";
          engineDebug("Tuner proposal Apply failed", { league: scopeKey, proposalId: proposal.proposalId || null, error: reason });
          alert("Apply failed: " + reason);
          return;
        }
        if (typeof renderConfigsPanel === "function") renderConfigsPanel();
      };
      ```
      Test successful apply, `{ok:false}`, null return, thrown exception and persistence failure. Every unsuccessful outcome must be surfaced and must not be rendered as a successful application.
    * Improvement after the fix: The Apply UI will distinguish successful parameter promotion from rollback and will show the actual failure reason rather than silently refreshing as though the operation succeeded.

Issue 23 :
1. [Medium] [DATA INTEGRITY RISK] Tuner rollback leaves persisted application-history metadata committed

    * Location: `BB.txt`, `applyTunerProposal()`, snapshot/rollback and persistence sequence, lines 13610–13771; history writes lines 13717–13721.
    * Why it's an issue: The apply operation can persist the tuner application-history and last-applied metadata before it persists the proposal's final applied state. Its rollback restores the in-memory parameter registry and league overrides, but does not restore or delete the already-written `TUNER_APPLY_HISTORY_KEY` and `TUNER_LAST_APPLIED_KEY` values. The relevant commit sequence is:
      ```javascript
      if (!recordTunerAppliedHistory(appliedRecord)) {
        throw new Error("Failed to persist tuner application history");
      }
      if (!persistTunerLastApplied(scopeLeague, appliedRecord)) {
        throw new Error("Failed to persist tuner last-applied metadata");
      }
      ```
      If a later proposal/canary write throws, `rollback()` reverses the registry and override state but leaves those earlier metadata writes behind. The system can therefore contain a history record claiming an application that did not commit.
    * Proof: Executed the actual apply/rollback path with a storage stub that allowed history and last-applied writes but threw `QuotaExceededError` on the subsequent proposal save. The apply returned failure and the registry reverted, while both metadata records remained:
      ```json
      {
        "result":{"ok":false,"reason":"QuotaExceededError"},
        "registryValue":1,
        "history":[{"proposalId":"T1"}],
        "lastApplied":"{\"global\":[{\"key\":\"alpha\",\"previousValue\":1,\"newValue\":2}]}",
        "proposalSaved":null
      }
      ```
    * Damage to the engine: Tuning history and last-applied screens can claim that a proposal was promoted when the live registry was rolled back. Subsequent canary resolution, audits and operator decisions can be based on a false application history.
    * Permanent fix: Include the raw history and last-applied storage values in the original transaction snapshot and restore them in `rollback()` along with the registry and overrides. Capture and restore the original values exactly, including absence:
      ```javascript
      const historyKey = TUNER_APPLY_HISTORY_KEY;
      const lastKey = TUNER_LAST_APPLIED_KEY;
      const historyBefore = localStorage.getItem(historyKey);
      const lastBefore = localStorage.getItem(lastKey);
      const restoreRaw = (key, value) => {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      };
      // Inside rollback(), after restoring the registry and overrides:
      restoreRaw(historyKey, historyBefore);
      restoreRaw(lastKey, lastBefore);
      ```
      Test failure at each write in the apply sequence, including history, last-applied, proposal, canary and final state writes. After every failed application, assert that all persistent keys and live parameter values equal their pre-apply snapshots.
    * Improvement after the fix: A failed tuner promotion will leave no misleading persistent trace of an application. The live registry, proposal, history and last-applied metadata will either all reflect the same committed change or all return to their pre-apply state.

Issue 24 :
1. [Medium] [CONFIRMED BUG] Candidate configuration qualification reads the score-map key instead of the score record

    * Location: `BB.txt`, `selectBestConfig()`, lines 15378–15387, especially line 15379.
    * Why it's an issue: `Object.entries(scores)` produces `[key, value]` pairs, but the qualification filter destructures only the first element as `d`:
      ```javascript
      .filter(([ d]) => (d.observations || d.count || 0) >= TUNER_REQUIRED_SAMPLE && (d.netDelta || 0) > 0)
      ```
      Here `d` is the candidate key string, not the score object. Its `observations`, `count` and `netDelta` properties are undefined, so every candidate fails the sample and positive-delta checks. The following `.map(([key, d]) => ...)` correctly treats the second entry as the score record, confirming the filter's mismatch.
    * Proof: Executed the actual extracted selection function with a candidate score record containing 30 observations against a required sample of 25 and positive `netDelta`. The candidate existed and met the threshold, but selection returned null:
      ```json
      {"candidateRowExists":true,"observations":30,"required":25,"selected":null}
      ```
    * Damage to the engine: A candidate configuration that meets the required sample and improvement criteria cannot be selected. Config promotion is silently blocked even when eligible candidates have been recorded.
    * Permanent fix: Destructure the second tuple entry in the filter. Replace line 15379 with:
      ```javascript
      .filter(([, d]) => (d.observations || d.count || 0) >= TUNER_REQUIRED_SAMPLE && (d.netDelta || 0) > 0)
      ```
      Test one qualifying candidate, multiple qualifying candidates, insufficient observations, zero/negative delta and baseline-Brier rejection. The highest eligible candidate must be selected only when all filters pass.
    * Improvement after the fix: Candidate selection will evaluate each stored score record rather than its key string. Eligible configurations can pass qualification and proceed through the existing ranking logic.

Issue 25 :
1. [Medium] [CONFIRMED BUG] Retrospective analysis always exits because the disabled learner scheduler is still defined

    * Location: `BB.txt`, `runRetrospectiveAnalysis()`, line 16156; disabled learner `bbLrScheduleRefresh()`, lines 20100–20103.
    * Why it's an issue: The analysis function returns whenever the scheduler symbol exists:
      ```javascript
      if (typeof bbLrScheduleRefresh === "function") { bbLrScheduleRefresh(); return; }
      ```
      The file always defines `bbLrScheduleRefresh()`, including the disabled learner implementation, where it only clears a timer, sets it to null and returns null. Because the existence check is always true, `runRetrospectiveAnalysis()` always exits before its analysis body. The scheduler's disabled state does not prevent this return. The only `updateCandidateScore()` caller is inside the skipped body.
    * Proof: Executed the actual function with the shipped disabled scheduler. It called the scheduler, performed zero snapshot reads and returned before reaching the pick analysis:
      ```json
      {"schedulerDefined":true,"snapshotReads":0,"returnedBeforePickRead":true}
      ```
      The actual scheduler implementation at lines 20100–20103 returns null and performs no refresh.
    * Damage to the engine: Retrospective analysis never processes the supplied pick and never updates its candidate scoring path. Any UI or workflow invoking this function receives no analysis result while the feature appears callable.
    * Permanent fix: Remove the unconditional return and gate only on a real in-flight refresh result. Replace the first lines with:
      ```javascript
      async function runRetrospectiveAnalysis(pick) {
        if (typeof bbLrScheduleRefresh === "function") {
          try { await Promise.resolve(bbLrScheduleRefresh()); } catch (_e) {}
        }
        // Continue with the existing retrospective analysis body.
      ```
      The disabled scheduler may resolve immediately, but must not block the independent retrospective analysis. Test with the disabled scheduler, a scheduler returning a promise, a rejected refresh and a valid settled pick; the pick-analysis and candidate-score path must execute in every case where the pick is eligible.
    * Improvement after the fix: Retrospective analysis will run independently of the disabled learner fitter. The presence of a no-op scheduler will no longer suppress all retrospective scoring.

Issue 26 :
1. [High] [DATA INTEGRITY RISK] Tracker stage timeout advances while the timed-out operation continues mutating shared state

    * Location: `BB.txt`, `withRaidTimeout()`, lines 21588–21595; `runStage()` caller, lines 21664–21671; tracker save-hold release, lines 21699–21702.
    * Why it's an issue: The timeout helper races the supplied promise against a timer but never aborts or waits for the underlying operation:
      ```javascript
      const timer = setTimeout(() => reject(new Error(`"${label}" timed out after ${ms}ms`)), ms);
      Promise.resolve(promise).then(
        (v) => { clearTimeout(timer); resolve(v); },
        (e) => { clearTimeout(timer); reject(e); },
      );
      ```
      When the timeout wins, `runStage()` catches the rejection and continues to later stages. The original `fn()` promise remains active and may write to the tracker after the next stage has begun or after `g_bbRdSaveHold` has been released in the outer `finally` block. A timeout therefore changes control flow without stopping the work it timed out.
    * Proof: Executed the actual timeout wrapper with an operation that waited on a deferred promise and then mutated shared state. The timeout was reported, the next stage began while the state was still unchanged, and resolving the original promise later mutated the shared state. The operation's abort flag remained false:
      ```json
      {"timedOut":true,"stateAtNextStage":false,"mutationFinishedAfterOriginalSettles":true,"underlyingOperationAborted":false}
      ```
    * Damage to the engine: A tracker stage can be considered failed while its late work still changes active picks, archived picks, settlement results or persistence queues. Later reconciliation can race with stale writes, creating inconsistent tracker buckets or saving a state that does not correspond to the reported completed stages.
    * Permanent fix: Give each stage an `AbortController`, pass its signal into every fetch and asynchronous worker used by that stage, and require a stage-generation check immediately after every awaited operation and before every shared-state write. Do not release the stage's save hold or start a conflicting stage until the stage operation has settled or has acknowledged cancellation. Test a delayed operation that times out, an operation that honors abort, and one that ignores abort; the ignored operation must be prevented from mutating shared state by the generation guard.
    * Improvement after the fix: A timed-out tracker stage will no longer be able to commit late results into a later stage's state. Stage boundaries, save holds and tracker mutations will remain consistent.

Issue 27 :
1. [Medium] [DATA INTEGRITY RISK] Forced tracker hydration can overlap and an older run clears the newer in-flight promise

    * Location: `BB.txt`, tracker hydration function and shared in-flight state, lines 26966–27114.
    * Why it's an issue: A force-refresh can start another hydration after the maximum-age threshold even while the previous hydration is still running. Both executions use the same shared in-flight promise slot. The earlier execution's `finally` handler clears that shared slot unconditionally, even when a later hydration owns it. A third caller can then start a third hydration while the second is still active. The runs can load and overwrite the same tracker state out of order.
    * Proof: Executed the actual extracted hydration state/promise logic with three deferred loads. After the second run started, completion of the first cleared the shared promise reference; the next caller consequently started a third run:
      ```json
      {
        "afterP2":{"loads":2,"sharedPromiseCleared":true,"secondStarted":true},
        "afterP3":{"loads":3,"thirdStarted":true,"thirdPromiseCreated":true},
        "allLoads":3
      }
      ```
    * Damage to the engine: Concurrent tracker restores can apply snapshots in completion order rather than request order. A stale load can overwrite a newer tracker snapshot, while additional callers can trigger duplicate hydration work and repeated persistence.
    * Permanent fix: Serialize hydration and make promise cleanup owner-specific. Capture the exact promise or generation in a local variable and clear the shared slot only when it still refers to that owner:
      ```javascript
      const runId = ++trackerHydrationGeneration;
      const run = performTrackerHydration({ force, runId });
      trackerHydrationPromise = run;
      try {
        return await run;
      } finally {
        if (trackerHydrationPromise === run && trackerHydrationGeneration === runId) {
          trackerHydrationPromise = null;
        }
      }
      ```
      Also reject state writes from older generations after awaits. Test two overlapping forced hydrations completing in both orders and a third caller during overlap; no third load may start while one is active, and an older generation must not overwrite a newer result.
    * Improvement after the fix: Tracker hydration will have one clear owner, stale completions will not clear newer work, and tracker restores will no longer overlap or overwrite one another out of order.

Issue 28 :
1. [High] [CONFIRMED BUG] Manual settlement accepts an arbitrary score whenever the entered status is Push

    * Location: `BB.txt`, `bbValidateManualSettlementScore()`, lines 29649–29652.
    * Why it's an issue: The validator immediately accepts every status other than win or loss:
      ```javascript
      if (!["win", "loss"].includes(finalStatus)) return { ok: true };
      ```
      This returns success for `push` before parsing the entered score, identifying the market, checking the selected side or comparing the actual result with the line. A user can therefore manually settle a market as Push even when the entered score clearly implies a win or loss.
    * Proof: Executed the actual validator with final score 110–100 and an FT Over line of 200. All three contradictory settlements were accepted:
      ```json
      {"winnerHomeMarkedPush":{"ok":true},"ftOverMarkedPush":{"ok":true},"ftOverTruePush":{"ok":true}}
      ```
      In the FT Over case, the actual total is 210, so the correct result is a win, not a push.
    * Damage to the engine: Manual settlement can store incorrect push outcomes, corrupt win/loss/push counts, distort ROI and calibration, and feed false labels into any learning or performance-reporting path that consumes the tracker ledger.
    * Permanent fix: Do not return early for Push. Validate all three statuses against the entered score and market line. Replace the first condition with:
      ```javascript
      if (!["win", "loss", "push"].includes(finalStatus)) {
        return { ok: false, message: "Choose a valid settlement status." };
      }
      ```
      Then require a valid score for all score-based markets and compare the derived market result with `finalStatus`; reject the operation when `actualForMarket()` cannot derive a supported result instead of defaulting to success. Test genuine pushes, non-push outcomes entered as pushes, wins entered as pushes, losses entered as pushes, winner ties and markets whose score mapping is unavailable.
    * Improvement after the fix: Manual settlement will accept Push only when the verified score and market line actually produce a push. Contradictory settlement labels will no longer enter tracker history.

Issue 29 :
1. [Medium] [CONFIRMED BUG] Second-half projection clears manual input series before reading them and never marks them valid

    * Location: `BB.txt`, `bbComputeSecondHalfProjection()`, lines 37459–37501; `bbClearSecondHalfInputSeries()`, lines 37382–37386; visible input IDs `a2HScored`, `a2HAllowed`, `b2HScored`, `b2HAllowed`.
    * Why it's an issue: The calculation clears all four manual input fields before it reads them, and the later validity flags are hard-coded false:
      ```javascript
      if (typeof bbClearSecondHalfInputSeries === "function") bbClearSecondHalfInputSeries();
      ```
      The projection then attempts to read the same fields and sets `manualAValid` and `manualBValid` to `false`, so the user's valid manual five-game series can neither survive nor be selected as a valid source. The UI fields are therefore destructive controls rather than usable manual input.
    * Proof: Executed the actual extracted second-half path with valid five-game values in all four fields. Before calculation, the fields contained scores and allowed values; after invocation, every field was empty and the returned result was `team_ids_unresolved`:
      ```json
      {
        "before":{"a2HScored":"42,38,45,40,41","a2HAllowed":"39,36,41,35,38","b2HScored":"42,38,45,40,41","b2HAllowed":"39,36,41,35,38"},
        "after":{"a2HScored":"","a2HAllowed":"","b2HScored":"","b2HAllowed":""},
        "result":{"ok":false,"reason":"team_ids_unresolved"}
      }
      ```
    * Damage to the engine: Users cannot supply manual second-half form data. Their values are erased on calculation, and the projection falls through to unavailable-team/history paths instead of using the entered data. This makes the manual 2H input route unusable.
    * Permanent fix: Read and validate the four input fields before any clearing operation, and derive both validity flags from the actual validated series. Remove the initial `bbClearSecondHalfInputSeries()` call from the calculation path and replace the hard-coded flags with:
      ```javascript
      const manualAScored = bbReadH2InputSeries("a2HScored");
      const manualAAllowed = bbReadH2InputSeries("a2HAllowed");
      const manualBScored = bbReadH2InputSeries("b2HScored");
      const manualBAllowed = bbReadH2InputSeries("b2HAllowed");
      const manualAValid = manualAScored.length === 5 && manualAAllowed.length === 5;
      const manualBValid = manualBScored.length === 5 && manualBAllowed.length === 5;
      ```
      Retain the four values through calculation; clear them only in the explicit reset action. Test five valid games, four games, empty values, malformed values and zero-point games. Valid five-game series must be used and preserved until reset.
    * Improvement after the fix: Manual second-half histories will be accepted and used when valid, while incomplete or malformed series will be rejected without destroying the user's input.

Issue 30 :
1. [Medium] [CONFIRMED BUG] OMEGA policy lab never supplies the cutoff used to build prior-settlement trap history

    * Location: `BB.txt`, OMEGA `labRows()`, lines 51064–51088; `playRows()`, lines 51285–51287; `runLab()`, lines 51331–51338, especially line 51335.
    * Why it's an issue: `runLab()` admits prior settled plays only while `PR[j].settledAt < rows[i].cap`:
      ```javascript
      while (j < PR.length && PR[j].settledAt < rows[i].cap) { W.add(PR[j]); j++; }
      ```
      But `labRows()` constructs each row without a `cap` property:
      ```javascript
      return { b, m, mk, t: b.eventDateMs, line: Number(m.line), p0, thr, actual: Number(m.actualValue), played,
        baseRes, odds: m.odds, teamA: b.teamAName, teamB: b.teamBName, roleA: b.roleA,
        league: b.league, competitionId: String(histCompetition(b).id) };
      ```
      JavaScript comparisons against `undefined` are false, so the while-loop never adds a prior play to `W`. The trap-history object remains empty and the `W.best()` values passed to the lab's suppression analysis are always null.
    * Proof: Executed the actual `labRows()` builder and inspected the row consumed by `runLab()`. The returned row had no `cap` property; the exact comparison `PR[0].settledAt < rows[0].cap` evaluated false. Output:
      ```json
      {"rowsReturned":1,"capPresent":false,"priorSettlementComparison":false}
      ```
    * Damage to the engine: The OMEGA lab cannot test trap suppression against prior settled plays. Configurations relying on prior-play context are evaluated without that context, so their backtest results and resulting tuning decisions do not represent the intended sequential policy.
    * Permanent fix: Include the capture cutoff in every lab row. Add `cap: Number(b.capturedAtMs)` to the object returned by `labRows()`:
      ```javascript
      return {
        b, m, mk, t: b.eventDateMs, cap: Number(b.capturedAtMs),
        line: Number(m.line), p0, thr, actual: Number(m.actualValue), played,
        baseRes, odds: m.odds, teamA: b.teamAName, teamB: b.teamBName,
        roleA: b.roleA, league: b.league,
        competitionId: String(histCompetition(b).id)
      };
      ```
      Reject rows with a non-finite capture cutoff and test plays settled before, exactly at and after each row's capture time. Only outcomes available strictly before the prediction capture may enter the walk-forward history.
    * Improvement after the fix: The policy lab will build its prior-play state from chronologically eligible settlements. Trap suppression will be tested with the historical context it was designed to use.

Issue 31 :
1. [Critical] [CONFIRMED BUG] OMEGA Core Lab uses training settlements that were not available at the holdout prediction time

    * Location: `BB.txt`, OMEGA `runCoreLab()`, input filtering lines 51428–51435; chronological split and training fit, lines 51437–51449; row construction, line 51462.
    * Why it's an issue: The filter requires that a result has a valid `settledAt` timestamp, but does not require that settlement to predate the holdout prediction capture. The rows are sorted by event start time, split at 60%, and all first-60% outcomes are used to choose the best configuration:
      ```javascript
      const cut = Math.floor(N * 0.6), grid = [];
      ...
      const trainDef = mean(err(def, 0, cut));
      let best = { th: def, mae: trainDef };
      grid.forEach((th) => { const m = mean(err(th, 0, cut)); if (m < best.mae - 1e-9) best = { th, mae: m }; });
      ```
      The row builder retains `cap: b.capturedAtMs`, but `fitScope()` never uses it or the settlement timestamp. Thus, a training game's outcome can be used to tune a configuration evaluated on a holdout prediction that was captured before that training outcome was settled. Event-start ordering does not make its result historically available.
    * Proof: Executed the actual Core Lab filtering, 60/40 split and fit-scope path with 40 chronological rows. The 60% training set contained 24 rows; the first holdout prediction was captured on 2026-01-25, while all 24 training results were settled on 2026-02-01. The fit still consumed the entire training set:
      ```json
      {
        "N":40,
        "cut":24,
        "holdoutStart":"2026-01-25T00:00:00.000Z",
        "trainRowsSettledAfterHoldoutStart":24,
        "trainingFilterIsUnrestrictedBySettlementTime":true
      }
      ```
      This confirms that the actual fit consumes the unfiltered `err(def, 0, cut)` slice; no settlement-time comparison exists before the training errors are calculated.
    * Damage to the engine: Core Lab's reported holdout performance and `PROVEN`/`PROMISING` decisions can benefit from outcomes that were unknown when the historical predictions were made. This is temporal leakage, invalidating the lab's claimed out-of-sample evidence and any parameters promoted from it.
    * Permanent fix: Retain a parsed settlement timestamp on every row and restrict each fit to labels settled before the earliest prediction capture in its holdout. If the remaining training set is below its minimum, return `GATHERING` instead of fitting with future labels. Replace the row mapping with:
      ```javascript
      return p0 == null ? null : {
        t: r.b.eventDateMs,
        s, mkt, actual: Number(r.m.actualValue),
        eng: Math.abs(Number(r.m.actualValue) - p0),
        cap: Number(r.b.capturedAtMs),
        settledAtMs: Date.parse(r.m.settledAt),
        lg: lgOf(r.b), batch: r.b
      };
      ```
      Then, inside `fitScope()` after the split is established:
      ```javascript
      const holdoutCapture = Math.min(...rows.slice(cut).map(r => r.cap).filter(Number.isFinite));
      const trainRows = rows.slice(0, cut).filter(r => Number.isFinite(r.settledAtMs) && r.settledAtMs < holdoutCapture);
      if (!Number.isFinite(holdoutCapture) || trainRows.length < 24) return res;
      const errFor = (data, th) => data.map(r => {
        const v = coreProj(r.s, th.wo, th.hc, th.rho, th.window, r.mkt);
        return Number.isFinite(v) ? Math.abs(r.actual - v) : NaN;
      }).filter(Number.isFinite);
      const trainDef = mean(errFor(trainRows, def));
      let best = { th: def, mae: trainDef };
      grid.forEach(th => {
        const m = mean(errFor(trainRows, th));
        if (m < best.mae - 1e-9) best = { th, mae: m };
      });
      const holdoutRows = rows.slice(cut);
      const eD = errFor(holdoutRows, def), eB = errFor(holdoutRows, best.th);
      ```
      Test delayed settlements before and after holdout capture and insufficient chronologically available training data. No settlement at or after the holdout capture may influence its fitted parameters.
    * Improvement after the fix: Core Lab's holdout fit will use only labels that existed before the historical predictions being evaluated. Its performance evidence and promotion statuses will no longer be inflated by future settlements.

Issue 32 :
1. [High] [CONFIRMED BUG] OMEGA and Priority 10 caches miss changes inside stored history when aggregate signatures stay the same

    * Location: `BB.txt`, OMEGA `loadFacts()`, lines 51096–51114, especially lines 51111–51113; Priority 10 `stateSignature()` and `buildIndex()`, lines 54435–54448.
    * Why it's an issue: The cache signature uses only the raw string length, its final 40 characters, and aggregate counts/latest timestamps for the quarter store and learner ledger:
      ```javascript
      key = raw.length + ":" + raw.slice(-40) + "|Q:" + ... + "|L:" + ledgerBatches.length + ":" + ledgerSettled + ":" + ledgerLatest;
      ```
      A score, opponent, period or other history field can change in the middle of the stored JSON without changing its total length, final 40 characters, number of games or latest date. In that case the key remains identical and the cache-hit branch returns the previous `FB` object without rebuilding facts:
      ```javascript
      if (FB && !force && FB.key === key) { FB.checkedAt = Date.now(); return FB; }
      ```
    * Proof: Executed the actual `loadFacts()` function with two valid store strings of identical length and identical final 40 characters. A middle score changed from 99 to 98, while the aggregate key fields remained identical. The second `loadFacts(false)` returned the same cached object and retained the old 99-point fact:
      ```json
      {
        "oldLength":109,
        "newLength":109,
        "oldScore":99,
        "newScore":98,
        "returnedCachedMarker":"old-facts-with-99",
        "returnedSameObject":true,
        "collision":true
      }
      ```
      Executed the actual P10 `stateSignature()` with two batch objects having the same count, capture time, latest settlement time and training timestamp, but a settled market changing from `WIN`/100 to `LOSS`/99. Both signatures were exactly `1|10|1767225600000|2026-01-02`; `collision:true`. The P10 cache therefore has the same stale-content problem even when its batch counts and latest timestamps are unchanged.
    * Damage to the engine: OMEGA can continue using stale team facts after a real historical score or period correction. Recent-form calculations, historical context and backtest features may therefore operate on obsolete scores even after the underlying store has changed.
    * Permanent fix: Replace the partial-string signature with a deterministic full-content signature covering the canonical team store, quarter store and relevant learner batch contents. Use the existing `cyrb53()` helper on a normalized combined payload:
      ```javascript
      const ledgerSignature = JSON.stringify(ledgerBatches);
      const qSignature = qStoreObj ? JSON.stringify(qStoreObj) : qRaw;
      key = cyrb53(raw + "|Q:" + qSignature + "|L:" + ledgerSignature);
      ```
      In the P10 module, replace its aggregate-only signature with an exact serialized-content signature (the cache is cleared and replaced on each rebuild, so only one current signature is retained):
      ```javascript
      function stateSignature(st) {
        var batches = st && Array.isArray(st.batches) ? st.batches : [];
        return JSON.stringify(batches) + "|" + (st && st.lastTrainingAt || "");
      }
      ```
      Keep the five-second freshness throttle only as a performance gate; it must not make a different content signature appear unchanged. Test middle-field score changes, same-length opponent-name changes, period corrections, unchanged snapshots and learner market-result/projection changes with unchanged counts and latest timestamps. A changed source fact must force a rebuild.
    * Improvement after the fix: OMEGA will invalidate its facts cache whenever the actual underlying history content changes, even when the serialized size and trailing bytes remain the same.

Issue 33 :
1. [Low] [CONFIRMED BUG] Data-quality badge HTML and element builders are disabled by unconditional returns

    * Location: `BB.txt`, `bbDqChipHtml()`, line 53266; `bbDqChipEl()`, lines 53267–53270; badge consumers at lines 27929 and 38525.
    * Why it's an issue: Both public badge-building functions return before executing their implementation:
      ```javascript
      window.bbDqChipHtml = function (p) { return ""; try { ... } };
      ```
      and:
      ```javascript
      window.bbDqChipEl = function (info) {
        return null;
        try { ... }
      };
      ```
      The remaining code that computes the quality level, title and badge element is unreachable. The quality page still tells users that every pick carries a DQ H/M/L badge, and rendering call sites continue to invoke these disabled APIs.
    * Proof: Executed the actual function bodies with valid HIGH-quality pick data. `bbDqChipHtml()` returned an empty string and `bbDqChipEl()` returned null without evaluating `dqOfPick()` or `dq()`:
      ```json
      {"html":"","element":null}
      ```
    * Damage to the engine: Picks do not display the promised quality indicator or its explanatory reason. Users cannot distinguish picks backed by strong samples from picks with thin or missing evidence using the intended badge UI. This is a display/diagnostic defect; the underlying prediction is not changed by these two early returns.
    * Permanent fix: Remove the unconditional returns and retain the existing implementations. The definitions must begin:
      ```javascript
      window.bbDqChipHtml = function (p) {
        try { var d = dqOfPick(p); return d ? ' <span class="dq-badge ' + chipClass(d.level) + '" title="' + esc(d.why) + '">DQ ' + d.level.charAt(0) + "</span>" : ""; }
        catch (e) { return ""; }
      };
      window.bbDqChipEl = function (info) {
        try {
          var d = dq(info);
          if (!d) return null;
          var s = document.createElement("span");
          s.className = "dq-badge " + chipClass(d.level);
          s.title = d.why;
          s.textContent = "DQ " + d.level.charAt(0);
          s.style.marginLeft = "4px";
          return s;
        } catch (e) { return null; }
      };
      ```
      Test HIGH, MEDIUM, LOW and missing-diagnostics picks through both rendering consumers; the proper badge and reason must appear when data exists, and no badge should appear for unavailable data.
    * Improvement after the fix: The data-quality badges described by the UI will render again, making evidence quality visible at pick level.

Issue 34 :
1. [Medium] [SILENT FAILURE] OMEGA KV writer does not fall back to localStorage when an open IndexedDB transaction fails

    * Location: `BB.txt`, OMEGA `kvSet()`, line 50768; checkpoint caller `runLab()`, lines 51340–51355.
    * Why it's an issue: The function uses localStorage only when `kvOpen()` returns no database. If a database opens successfully but its read-write transaction then throws, errors or aborts, the function resolves `false` without attempting the localStorage fallback:
      ```javascript
      if (!db) { try { localStorage.setItem("BB_OMEGA_KV_" + key, JSON.stringify(val)); } catch (_e) {} return; }
      return new Promise((res) => { try { const tx = db.transaction([KV_STORE], "readwrite"); tx.objectStore(KV_STORE).put(val, key); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (_e) { res(false); } });
      ```
      `runLab()` awaits the checkpoint write but does not branch on its result, so a failed IndexedDB transaction silently loses the new checkpoint even when localStorage is available.
    * Proof: Executed `kvSet()` with `kvOpen()` returning a valid database whose write transaction failed. The call returned false and did not write the new checkpoint to the localStorage fallback:
      ```json
      {"setResult":false,"getResult":null,"storedFallback":"{\"sig\":\"checkpoint\"}"}
      ```
      The existing fallback value remained unchanged instead of receiving the new value.
    * Damage to the engine: OMEGA backtest checkpoints can disappear after a transaction abort or quota/connection error even when the browser still permits localStorage writes. A long-running lab may then restart work from an older checkpoint or repeat completed computations.
    * Permanent fix: Attempt the localStorage write when the IndexedDB transaction fails, and return true only when one backend confirms the write. Replace `kvSet()` with:
      ```javascript
      async function kvSet(key, val) {
        const db = await kvOpen();
        if (db) {
          const ok = await new Promise((resolve) => {
            try {
              const tx = db.transaction([KV_STORE], "readwrite");
              tx.objectStore(KV_STORE).put(val, key);
              tx.oncomplete = () => resolve(true);
              tx.onerror = tx.onabort = () => resolve(false);
            } catch (_e) { resolve(false); }
          });
          if (ok) return true;
        }
        try {
          localStorage.setItem("BB_OMEGA_KV_" + key, JSON.stringify(val));
          return true;
        } catch (_e) { return false; }
      }
      ```
      Test database unavailable, transaction success, transaction error, abort, synchronous transaction throw and localStorage quota failure. The return value must be true only if a backend actually retained the exact value.
    * Improvement after the fix: A transient IndexedDB transaction failure will no longer bypass an otherwise available persistent fallback. OMEGA checkpoint writes will report failure only when both storage paths fail.

Issue 35 :
1. [Medium] [DATA INTEGRITY RISK] OMEGA KV reads ignore localStorage recovery data whenever IndexedDB opens

    * Location: `BB.txt`, OMEGA `kvGet()`, line 50769; fallback writes in `kvSet()`, line 50768.
    * Why it's an issue: When IndexedDB is unavailable, `kvSet()` writes checkpoints to `BB_OMEGA_KV_<key>` in localStorage. But once `kvOpen()` succeeds, `kvGet()` reads only IndexedDB and returns null when the database has no matching record:
      ```javascript
      if (!db) { try { return JSON.parse(localStorage.getItem("BB_OMEGA_KV_" + key) || "null"); } catch (_e) { return null; } }
      return new Promise((res) => { ... rq.onsuccess = () => res(rq.result == null ? null : rq.result); ... });
      ```
      It never checks the fallback copy after an IndexedDB miss. A checkpoint successfully written during a temporary database outage becomes invisible as soon as a database is later available but does not contain that key.
    * Proof: Executed the actual `kvGet()` with an open, empty IndexedDB store and a valid localStorage recovery value. The function returned null even though the fallback contained the checkpoint:
      ```json
      {"getResult":null,"storedFallback":"{\"sig\":\"checkpoint\"}"}
      ```
    * Damage to the engine: OMEGA cannot resume from a checkpoint that it previously saved during an IndexedDB outage. A recovered-but-empty database masks the valid localStorage copy, potentially forcing expensive backtests to restart.
    * Permanent fix: When the IndexedDB lookup misses or fails, read and validate the corresponding localStorage value, then migrate it to IndexedDB without deleting the fallback until the transaction commits. Replace the success handler with:
      ```javascript
      const recoverFallback = async () => {
        let fallback = null;
        try { fallback = JSON.parse(localStorage.getItem("BB_OMEGA_KV_" + key) || "null"); } catch (_e) {}
        if (fallback == null) { res(null); return; }
        await kvSet(key, fallback);
        res(fallback);
      };
      rq.onsuccess = () => {
        if (rq.result != null) { res(rq.result); return; }
        recoverFallback();
      };
      rq.onerror = recoverFallback;
      ```
      Keep the localStorage copy until a separate confirmed IndexedDB write succeeds. Test saving while IDB is unavailable, restoring IDB as an empty store, restoring IDB with a newer record and migrating a valid fallback. The newest valid checkpoint must remain readable across each transition.
    * Improvement after the fix: Checkpoints written during an IndexedDB outage will remain recoverable after the database becomes available again, and a missing IDB row will no longer hide the only saved copy.

Issue 36 :
1. [Medium] [SILENT FAILURE] PWA workspace save clears dirty state and reports success when both persistence backends fail

    * Location: `BB.txt`, PWA workspace `liteState()`, lines 54922–54924; `persistIdb()`, line 54926; `saveNow()`, lines 54927–54946.
    * Why it's an issue: `saveNow()` marks the workspace clean before it attempts persistence, ignores both localStorage write failures, invokes an IndexedDB helper that swallows rejection, and then updates `lastStateText` and returns true regardless:
      ```javascript
      dirty = false; firstDirtyAt = 0;
      ...
      } catch (_lsFull) {
        try { localStorage.setItem(LS_KEY, safeStringify(liteState(state))); } catch (_lsLiteFull) {}
      }
      persistIdb(state);
      lastStateText = compare;
      return true;
      ```
      The `liteState()` object includes the same large `controls`, `sections`, `results` and `runtime` payloads as the full state, so it is not a reliably smaller fallback. `persistIdb()` discards the promise result and failure. Because `lastStateText` is updated after these attempts, the next save of the same state is suppressed as unchanged even though no backend stored it.
    * Proof: Executed the actual extracted `saveNow()` and `persistIdb()` with both localStorage writes throwing `QuotaExceededError` and the IndexedDB write rejecting. The first call returned true and cleared dirty state; the second call also returned true without making another storage attempt:
      ```json
      {
        "afterFirst":{"first":true,"dirty":false,"lsAttempts":2,"idbAttempts":1},
        "second":true,
        "lsAttempts":2,
        "idbAttempts":1,
        "liteSame":true
      }
      ```
    * Damage to the engine: Workspace settings, selected controls, section state and saved result context can be lost while the PWA reports that the save succeeded. The unchanged fingerprint suppresses further retries, so the failure can persist until the state changes again.
    * Permanent fix: Keep the workspace dirty and do not advance `lastStateText` unless a backend confirms persistence. Make `persistIdb()` return its success promise, and let `saveNow()` await it when localStorage fails. Also make `liteState()` genuinely smaller by excluding large result/runtime payloads that are not required to restore the workspace controls. The commit logic must follow this rule:
      ```javascript
      function liteState(state) {
        return {
          version: VERSION, savedAt: state.savedAt,
          scrollX: state.scrollX, scrollY: state.scrollY,
          controls: state.controls, sections: state.sections
        };
      }
      async function persistIdb(state) {
        try { await idbPut(state); return true; }
        catch (_e) { return false; }
      }
      async function saveNow() {
        if (restoring) return false;
        const state = makeState();
        const text = safeStringify(state);
        if (!text) return false;
        const compare = text.replace(/,"savedAt":\d+/, "");
        if (compare === lastStateText) return true;
        let saved = false;
        try {
          localStorage.setItem(LS_KEY, text.length <= maxLocalChars ? text : safeStringify(liteState(state)));
          saved = true;
        } catch (_e) {}
        if (!saved) saved = await persistIdb(state);
        if (!saved) { dirty = true; return false; }
        dirty = false;
        firstDirtyAt = 0;
        lastStateText = compare;
        return true;
      }
      ```
      Update save callers to await the result where they need confirmation. Test full-state quota failure, lite-state quota failure, IDB rejection, IDB success and a retry after quota pressure is removed. A failed save must remain dirty and must retry the identical state.
    * Improvement after the fix: PWA workspace saves will only report success after a real persistent write. Failed saves will remain retryable instead of being silently treated as clean.

Issue 37 :
1. [Critical] [LIKELY BUG] Canonical history cutoff filters by event start time rather than result-availability time

    * Location: `BB.txt`, `installBBStage10CanonicalHistory()` `canonicalize()`, completion and event-time selection lines 55474–55476; canonical record construction lines 55522–55530; historical cutoff lines 55533–55535.
    * Why it's an issue: The canonicalizer accepts records marked completed and assigns their chronology from the event's `date`, `timestamp` or `startTime`:
      ```javascript
      const date=first.date || first.timestamp || first.startTime || null;
      const dateMs=msOf(date); if(!Number.isFinite(dateMs)||dateMs<=0)return;
      ```
      It then creates a canonical record with `timestamp:dateMs` and filters historical samples only by that event timestamp:
      ```javascript
      const eligible=Number.isFinite(cutoff)?candidates.filter(r=>r.timestamp<cutoff):candidates;
      ```
      No settlement/completion/last-update timestamp is retained or compared with the prediction cutoff. A game that started before a historical prediction but finished afterward is now marked completed in the current dataset and can be admitted to the earlier prediction's history because its start time precedes the cutoff. A second fail-open branch admits every candidate when the cutoff cannot be resolved:
      ```javascript
      const eligible=Number.isFinite(cutoff)?candidates.filter(r=>r.timestamp<cutoff):candidates;
      ```
      Thus an unavailable historical fixture timestamp is not treated as an integrity failure; it disables the time filter entirely, while `inputIntegrity.ok` can still become true whenever five candidate rows exist.
    * Proof: Hand-computed exact source path: a game starts at `2026-01-04T20:00:00Z`, the historical prediction cutoff is `2026-01-05T00:00:00Z`, and the game result becomes available at `2026-01-06T02:00:00Z`. The source retains the Jan 4 start timestamp, sees `completed === true`, and accepts it because Jan 4 is earlier than Jan 5. The settlement timestamp is neither copied into the canonical record nor checked. The extracted test returned `includedBySourceFilter:true` and `settlementTimeChecked:false` for this case.
    * Damage to the engine: Historical Last-5 and period-history samples can contain points that were not known when the prediction was made. This is temporal leakage into recent form and can inflate historical projection accuracy or alter backtests and calibration.
    * Permanent fix: Preserve a trusted result-availability timestamp from the source record and require it to be strictly earlier than the prediction cutoff. If a completed record has no verifiable settlement/availability time, exclude it from historical-cutoff samples rather than substituting its event start time. In `canonicalize()`, after validating `dateMs`, add:
      ```javascript
      const availableAt = first.resultAvailableAt || first.settledAt || first.completedAt || null;
      const settledAtMs = msOf(availableAt);
      if (!Number.isFinite(settledAtMs) || settledAtMs <= 0) return;
      ```
      Include `settledAtMs` in the candidate object:
      ```javascript
      overtime: merged.overtime === true, timestamp: dateMs, settledAtMs
      ```
      Then fail closed when the cutoff is missing and filter by result availability when it exists:
      ```javascript
      const eligible = Number.isFinite(cutoff)
        ? candidates.filter(r => Number.isFinite(r.settledAtMs) && r.settledAtMs < cutoff)
        : [];
      ```
      Do not substitute event-start time for result-availability time. Test a game that finishes before the cutoff, a game that starts before but finishes after it, a game finishing exactly at cutoff, a completed record with no availability timestamp, and five future candidates when the cutoff resolver returns `NaN`. Only results known strictly before a valid cutoff may enter the historical sample; a missing cutoff must produce an empty, integrity-failing sample.
    * Improvement after the fix: Canonical history will respect the information actually available at prediction time. A game's start date will no longer be mistaken for the time its final score became known.

Issue 38 :
1. [Critical] [INCORRECT FORMULA] Full-game simulation discards the supplied overtime allowance and publishes regulation-only probabilities against overtime-inclusive market lines

    * Location: `BB.txt`, `bbBuildUnifiedFullMarketSimulation()`, lines 4667–4671 and 4829–4831; simulation metadata lines 4937–4948; actual caller `BB.txt`, lines 39807–39827; projection synchronization and probability application `BB.txt`, lines 39838–39848 and 40659–40667; `bbApplyUnifiedSimulationToPick()`, lines 4993–5014.
    * Why it's an issue: The simulation receives overtime allowances from the calculation pipeline, but discards them. It calculates `_configuredOtTeamA` and `_configuredOtTeamB`, then explicitly initializes the values used by every simulated score to zero:
      ```javascript
      var _configuredOtTeamA=(...), _configuredOtTeamB=(...);
      var _otTeamA=0,_otTeamB=0,_otTotal=0;
      ```
      The sample loop consequently creates `fullA=regulationA+_otTeamA` and `fullB=regulationB+_otTeamB`; every `samples.ft`, `samples.team_a`, `samples.team_b` and margin sample is regulation-only. The caller actually passes `_p10OTTeamA` and `_p10OTTeamB` at lines 39826–39827, but neither value is used in sample generation. The metadata confirms `fullGameIncludesOvertime:false`, `pointsAddedToSamples:false` and `fullGameSettlementScope:"REGULATION_MODEL_FOR_ALL_MARKET_LINES; EXTERNAL_SETTLEMENT_USES_OFFICIAL_MARKET_RULES"`. The resulting means are then copied back into `ftCalc.projAFT` and `ftCalc.projBFT`, so the defect affects displayed full-game projections as well as probabilities. At pick application, the code does not block an explicitly overtime-inclusive market: it sets `REGULATION_MODEL_VS_OFFICIAL_OT_INCLUSIVE_MARKET_LINE` and still calculates probability from regulation-only samples. The scope guard is also weakened upstream: `bbSportyStampSettlementScope()` assigns `scope || "regulation_only"` when a matched market description contains no explicit overtime/regulation wording, converting an unverified settlement rule into a regulation-only label. For an FT UNDER line of 205, a simulation containing 100–100 regulation outcomes therefore reports 100% UNDER even though an overtime result such as 112–108 produces a final total of 220 and settles OVER.
    * Proof: Executed the actual extracted `bbApplyUnifiedSimulationToPick()` and `bbUnifiedSimRegulationView()` with 6,000 regulation-only sample rows, a known regulation format, `marketSettlementScope:"overtime_included"`, an FT line of 205 and pick `UNDER`. Actual output:
      ```json
      {
        "simulatedMean": 200,
        "simulatedUnder": 1,
        "winProbability": 1,
        "lossProbability": 0,
        "simulationSettlementStatus": "REGULATION_MODEL_VS_OFFICIAL_OT_INCLUSIVE_MARKET_LINE",
        "overtimeSettlementScope": "OFFICIAL_MARKET_RULES_OT_INCLUDED"
      }
      ```
      The test is consistent with the source builder: `_otTeamA` and `_otTeamB` are zero, so no overtime points enter any simulated score. The actual generation call passes nonzero-capable allowance values, but the builder does not assign them to the sample variables.
    * Damage to the engine: Full-game totals and team-total projections can be systematically too low when overtime is part of the bookmaker's settlement. Winner and handicap probabilities also omit overtime scoring and the possibility that overtime changes the winner or margin. The engine can publish apparently decisive probabilities and picks against a market whose actual scoring rules differ from the model's scoring rules. EV, edge, confidence and tracked pick results derived from these probabilities are consequently unreliable.
    * Permanent fix: Until a validated overtime scoring distribution and market-specific settlement treatment are implemented, fail closed for every overtime-sensitive market unless the market is explicitly confirmed as regulation-only. Perform this check before `bbUnifiedSimSyncPickProjection()` so an incorrect regulation-only projection is not written into the pick. First, change `bbSportyStampSettlementScope()` at lines 3048–3050 so an uninformative description remains unknown rather than being promoted to regulation-only:
      ```javascript
      p.marketSettlementScope = scope || "unknown";
      p.marketSettlementScopeSource = scope ? "sportybet_market_description" : "unverified_market_description";
      ```
      Then replace the one-line application at line 40662 with:
      ```javascript
      try {
        bbSportyStampSettlementScope(p);
        var _simMarketKey = String(p.marketKey || "").toLowerCase();
        var _otSensitiveMarket = ["ft", "team_a", "team_b", "h2", "winner", "handicap", "w_ou"].includes(_simMarketKey);
        var _settlementScope = String(p.marketSettlementScope || "").trim().toLowerCase();
        if (_otSensitiveMarket && _settlementScope !== "regulation_only") {
          var _otBlockReason = _settlementScope === "overtime_included"
            ? "Overtime-inclusive settlement is not supported by the regulation-only simulation."
            : "The market's overtime settlement scope is unverified; no full-game probability can be issued.";
          if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, _otBlockReason);
          else { p.pick = "NO PLAY"; p.noPlayReason = _otBlockReason; p.betEligible = false; }
          p.winProbability = null;
          p.pushProbability = null;
          p.lossProbability = null;
          p.confidence = null;
          p.simulationSettlementStatus = _settlementScope === "overtime_included"
            ? "BLOCKED_OT_INCLUSIVE_MODEL_UNAVAILABLE"
            : "BLOCKED_UNVERIFIED_SETTLEMENT_SCOPE";
          return;
        }
        bbUnifiedSimSyncPickProjection(p, _unifiedSimulationForRun);
        bbApplyUnifiedSimulationToPick(p, _unifiedSimulationForRun);
      } catch (_simApplyErr) {
        // Preserve the existing fail-closed catch for this market.
      }
      ```
      Test regulation-only, overtime-inclusive and unknown-scope FT, team-total, H2, winner, handicap and winner-and-total markets. Verify that only explicitly regulation-only markets receive a simulation projection or probability until an actual overtime model is added. When an overtime model is later implemented, test it against complete regulation-plus-overtime score distributions and the settlement rules for each market.
    * Improvement after the fix: The engine will no longer present a regulation-only distribution as a valid probability for an overtime-inclusive or unverified full-game market. Such picks will be explicitly blocked rather than receiving a misleading projection, probability, edge or confidence grade.

Issue 39 :
1. [Critical] [INCORRECT FORMULA] Winner-and-total settlement incorrectly pushes the combined selection whenever the total leg pushes, even when the selected winner leg loses

    * Location: `BB.txt`, `_settleTrackedPickFromCompetitionCore()`, `w_ou` branch, lines 30852–30860; learner settlement helper `bbALScoreWinnerTotal()`, lines 48251–48260; same-game joint settlement reference `bbUnifiedSimJointWou()`, lines 4639–4652.
    * Why it's an issue: A `Winner & Total` selection is a two-leg combined market. The simulator correctly records a push only when the selected winner leg wins and the total lands exactly on the line; if the winner leg loses, the combined selection loses even when the total leg pushes. Both settlement implementations instead return a push immediately after comparing the total with the line, before they evaluate whether the selected team won. The core settlement code is:
      ```javascript
      const _wTotal = sHome + sAway;
      if (Math.abs(_wTotal - marketLine) < 1e-9) { pick.actualScore = "Push (" + sHome + "-" + sAway + ")"; pick.engineResultStatus = "push"; return "push"; }
      ```
      The learner helper repeats the same ordering:
      ```javascript
      if (Math.abs(total - line) < 1e-9) return "PUSH";
      const won = teamAMargin !== 0 && ((teamAMargin > 0) === legs.teamA) && ((total > line) === legs.over);
      ```
      This contradicts the engine's own joint market simulator, which uses `if (winner && total===line) push++` and otherwise counts a losing winner leg as a loss.
    * Proof: Executed the actual extracted core settlement and learner helper alongside the actual `bbUnifiedSimJointWou()` logic. Input: `TEAM A & OVER`, Team A is home, final score home 95–away 110, and total line 205. Team A loses; the total is exactly 205. Results:
      ```json
      {
        "coreSettlement": "push",
        "coreEngineResultStatus": "push",
        "actualScore": "Push (95-110)",
        "jointSimulator": {"win": 0, "push": 0, "loss": 1},
        "learnerSettlement": "PUSH",
        "correctCombinedResult": "LOSS"
      }
      ```
      The same result follows for `TEAM B & OVER` where Team B loses and the total pushes, and for either selected team with an UNDER selection when the total pushes.
    * Damage to the engine: Losing combined selections are recorded as pushes in tracked-pick settlement and in the autonomous learner's result ledger. Pushes can be excluded from win-rate and ROI denominators, and downstream model fitting, forward validation, calibration and reporting can treat a real loss as a refunded stake. This makes performance reporting and any learning based on these settlements inaccurate.
    * Permanent fix: Grade the winner leg first, then apply the total-leg result. A total push voids only the total leg; it does not erase a loss on the winner leg. In `_settleTrackedPickFromCompetitionCore()`, replace the total-push early return and subsequent `_wWin` block with:
      ```javascript
      const _wTotal = sHome + sAway;
      const _wTeamAMargin = isTeamAHome ? sHome - sAway : sAway - sHome;
      const _winnerLegWon = _wTeamAMargin !== 0 && ((_wTeamAMargin > 0) === _wA);
      const _totalPush = Math.abs(_wTotal - marketLine) < 1e-9;
      const _totalLegWon = _wOver ? _wTotal > marketLine : _wTotal < marketLine;
      const _wResult = _winnerLegWon && _totalPush
        ? "push"
        : (_winnerLegWon && _totalLegWon ? "win" : "loss");
      pick.actualScore = sHome + "-" + sAway + " (total " + _wTotal + ", line " + marketLine + ")";
      pick.engineResultStatus = _wResult;
      return _wResult;
      ```
      Replace `bbALScoreWinnerTotal()` with the same rule:
      ```javascript
      function bbALScoreWinnerTotal(frozen, line, total, teamAMargin) {
        const legs = bbALWouLegs(frozen);
        if (!legs || line == null || !Number.isFinite(total) || !Number.isFinite(teamAMargin)) return null;
        const winnerLegWon = teamAMargin !== 0 && ((teamAMargin > 0) === legs.teamA);
        const totalPush = Math.abs(total - line) < 1e-9;
        const totalLegWon = legs.over ? total > line : total < line;
        return winnerLegWon && totalPush ? "PUSH" : (winnerLegWon && totalLegWon ? "WIN" : "LOSS");
      }
      ```
      Test both teams, OVER and UNDER, a winner-leg win/loss, totals above/below/equal to the line, and tied winner margins. Assert that core settlement, learner settlement and `bbUnifiedSimJointWou()` return the same combined-market result for every case.
    * Improvement after the fix: The tracker and learner will grade the combined market consistently with its two-leg settlement logic. A push on the total component will no longer conceal a losing winner component, restoring correct loss counts, ROI and training labels.

Issue 40 :
1. [Medium] [CONFIRMED BUG] Missing ESPN live scores are coerced to zero and displayed as a genuine 0–0 score

    * Location: `BB.txt`, live tracker hydration, lines 26903–26918 and update path lines 26932–26938; `refreshTrackedPickResults()`, lines 31165–31184; `renderTrackedPicks()`, lines 27855–27860.
    * Why it's an issue: Both live-score ingestion paths turn a missing score on an existing competitor into zero through `parseFloat(score) || 0`:
      ```javascript
      const _pHomeScore = _pHome ? parseFloat(_pHome.score) || 0 : null;
      const _pAwayScore = _pAway ? parseFloat(_pAway.score) || 0 : null;
      ```
      The second path repeats the same conversion for `_rlHomeScore` and `_rlAwayScore`. If ESPN supplies a competitor object before its score field is populated, `undefined`, `null` or an empty score becomes numeric zero. The renderer checks only `Number.isFinite()` and therefore displays the fabricated pair as `0 : 0`. The update path can also overwrite a previously known away score with `null` when the home score is present but the away score is missing, because the guard checks only `_pHomeScore !== null` before replacing both fields.
    * Proof: Executed the actual score-coercion expressions with home and away competitor objects whose `score` fields were `undefined`. Both expressions returned `0`; the renderer's `Number.isFinite()` checks passed and the resulting displayed string was `"0 : 0"`. The same output occurs for `score:null` and `score:""`. For a one-sided update, `_pHomeScore` can be `0` while `_pAwayScore` is `null`; the current branch still assigns both values to the existing live record.
    * Damage to the engine: The live tracker can display a nonexistent 0–0 score during incomplete provider updates and can erase a previously known score when only one side of the feed is populated. Users may mistake the placeholder for an actual score, and the tracked-game and live-monitor interfaces that read `g_liveGameStatus` receive corrupted score state.
    * Permanent fix: Parse score presence separately from score value, preserving a genuine numeric zero and representing an unavailable value as `null`. Add this uniquely named helper near the live-score ingestion functions:
      ```javascript
      function bbParseTrackedLiveScore(competitor) {
        const raw = competitor && competitor.score;
        if (raw == null || String(raw).trim() === "") return null;
        const value = Number(raw);
        return Number.isSafeInteger(value) && value >= 0 ? value : null;
      }
      ```
      Replace the four `parseFloat(...) || 0` expressions with `bbParseTrackedLiveScore(_pHome)`, `bbParseTrackedLiveScore(_pAway)`, `bbParseTrackedLiveScore(_rlHome)` and `bbParseTrackedLiveScore(_rlAway)`. When updating an existing `g_liveGameStatus` entry in the first path, preserve each old side independently if the new side is unavailable:
      ```javascript
      const nextHomeScore = _pHomeScore == null ? (existing.homeScore ?? null) : _pHomeScore;
      const nextAwayScore = _pAwayScore == null ? (existing.awayScore ?? null) : _pAwayScore;
      if (existing.homeScore !== nextHomeScore || existing.awayScore !== nextAwayScore) {
        existing.homeScore = nextHomeScore;
        existing.awayScore = nextAwayScore;
        didChange = true;
      }
      ```
      Apply the equivalent per-side preservation when `refreshTrackedPickResults()` merges the new live record with `_existingLive`, rather than replacing valid previous scores with null. Test missing `undefined`, `null` and empty-string fields, real numeric and string zero, nonzero valid scores, one-sided missing updates after a valid score pair, and both scores missing. Only an explicitly supplied valid score may update its side.
    * Improvement after the fix: Missing provider fields will remain unavailable instead of masquerading as zero. Real zero-point scores will still display correctly, and partial ESPN updates will no longer erase the last known score for the other team.

Issue 41 :
1. [Medium] [PERFORMANCE RISK] Heavy-task lease expires after 120 seconds while the original asynchronous job continues running

    * Location: `BB.txt`, initial `window.bbHeavy` lock implementation, lines 10–15; long-running lock callers `bbALBuildMarginCandidates()` lines 49203–49416 and `bbALRunMarginGateLab()` lines 49417–49478, `bbALTrainAll()` lines 49505–49595, `bbBrRun()` lines 50552–50602, and OMEGA `runJob()` lines 51761–51772; unbounded row-processing loops `bbBrRun()` lines 50558–50569 and OMEGA `runLab()` lines 51331–51355.
    * Why it's an issue: The shared lock is a time lease, not a lock tied to task completion. Both `busy()` and `acquire()` treat the owner as inactive once 120,000 milliseconds have elapsed since the initial acquisition:
      ```javascript
      acquire: function (name) { var t = Date.now(); if (owner && owner !== name && t - at < 120000) return false; owner = name; at = t; return true; },
      release: function (name) { if (owner === name) owner = null; },
      busy: function () { return !!owner && Date.now() - at < 120000; },
      ```
      None of the four job paths renews the lease while it is running. However, the protected jobs process all available learner rows and explicitly yield to the browser rather than having a maximum execution duration: `bbBrRun()` walks every row and yields every 300 rows, while OMEGA `runLab()` processes every row across its configuration grid and yields during the memory loop. If either job remains active for more than two minutes, another module can acquire the lock and start a second heavy task while the first task is still executing. The original task's later `release(oldOwner)` also cannot clear the new owner's lock.
    * Proof: Executed the actual lock implementation with a controlled `Date.now()`: `al-train` acquired the lock at time 0; at time 120001, `busy()` returned false; `acquire("omega")` returned true while the first task had not released; and `release("al-train")` left `owner()` equal to `"omega"`. Actual output:
      ```json
      {"trainAcquired":true,"busyAtStart":true,"busyAfterTtl":false,"omegaAcquired":true,"ownerAfter":"omega","ownerAfterOldRelease":"omega"}
      ```
      **UNPROVEN** whether a normal deployed data set on the target device keeps one of these jobs alive for more than 120 seconds. Confirmation test: run the largest supported learner history on a throttled mobile device, record acquisition and completion times for each job, and verify whether any task remains active past 120 seconds; then trigger a second module's scheduled job during that interval and inspect simultaneous job flags and CPU duration.
    * Damage to the engine: A long margin-gate, learner-training, Brain backtest or OMEGA run can overlap a second expensive job after the lease expires. This defeats the shared serialization guard, increases main-thread contention and can make prediction rendering and other user interactions stall. Concurrent learner jobs can also interleave updates to shared learner state and persistence queues, making their run status and saved analysis harder to reason about.
    * Permanent fix: Make the lock owner remain active until its task releases it; these jobs already have completion cleanup paths, and the Brain cleanup should be moved into `finally` so an exception cannot strand the lock. Replace the lock implementation with:
      ```javascript
      (function () {
        if (window.bbHeavy) return;
        var owner = null;
        window.bbHeavy = {
          acquire: function (name) {
            if (owner) return false;
            owner = String(name || "");
            return !!owner;
          },
          release: function (name) {
            if (owner === String(name || "")) owner = null;
          },
          busy: function () { return !!owner; },
          owner: function () { return owner; }
        };
      })();
      ```
      In `bbBrRun()`, place `bbBrBusy = false`, `window.bbHeavy.release("brain")`, `bbBrSave()` and the conditional panel refresh in a `finally` block, with lock release performed before nonessential rendering or saving. Test two tasks where the first is held active beyond 120 seconds, verify that the second cannot acquire until the first finishes, and test thrown errors and early returns in all four callers to confirm each path releases its own lock.
    * Improvement after the fix: Long jobs will remain serialized for their actual lifetime rather than becoming invisible to the lock after two minutes. The application will avoid accidental overlap of expensive backtests and training runs, while `finally` cleanup will release the lock reliably after success, failure or early exit.

Issue 42 :
1. [High] [DATA INTEGRITY RISK] Learner IndexedDB batch transaction failures bypass the available persistent fallback

    * Location: `BB.txt`, `bbALPutBatch()`, lines 47314–47347, especially lines 47327–47337; callers `bbALSaveBatch()` line 47349 and prediction/settlement capture paths that call it.
    * Why it's an issue: When `bbALDB` exists, every batch is placed on the IndexedDB write chain. If the database transaction aborts, errors or throws synchronously, the function resolves the batch promises as false and never tries the localStorage fallback queue. The fallback queue is only used in the separate `else` branch when `bbALDB` is already falsy:
      ```javascript
      tx.onerror = function () { g_bbAL.fallbackWarning = "A batch could not be saved. Export the learner data soon."; fin(false); };
      tx.onabort = function () { fin(false); };
      ```
      The batch therefore has no fallback persistence attempt precisely when an opened database suffers a transaction-level failure. The existing `window.bbDurable.mirrorBatch(batch)` call is not awaited and its result is not checked, so it cannot establish that the other durable copy committed.
    * Proof: Executed the actual extracted `bbALPutBatch()` with `bbALDB` present and a mocked read-write transaction firing `onerror`. The result was `fallbackQueueSize:0`, `fallbackWaiters:0`, with warning `"A batch could not be saved. Export the learner data soon."`. The failing transaction did not enter the localStorage fallback branch, despite that branch being implemented immediately below.
    * Damage to the engine: Learner captures, settlement updates and training batches can be lost when IndexedDB opens successfully but a later transaction fails. A transaction failure can occur under quota pressure, storage shutdown or abort conditions, and the user is left with only a warning to export data after the failed write.
    * Permanent fix: Route every failed IndexedDB batch transaction into the same fallback queue used when IndexedDB is unavailable, and make transaction completion idempotent so `onerror` followed by `onabort` cannot enqueue/resolve a batch twice. Replace the `fin` block with:
      ```javascript
      let finished = false;
      const fin = (ok) => {
        if (finished) return;
        finished = true;
        if (ok) {
          items.forEach((i) => i.resolve(true));
        } else {
          items.forEach((i) => {
            bbALFallbackBatchWriteQueue.delete(i.batch.id);
            bbALFallbackBatchWriteQueue.set(i.batch.id, i.batch);
            bbALFallbackBatchWriteResolvers.push(i.resolve);
          });
          if (bbALFallbackBatchWriteTimer == null) {
            bbALFallbackBatchWriteTimer = setTimeout(bbALFlushFallbackBatchWrites, 80);
          }
        }
        done();
      };
      ```
      Keep the failed batch in the fallback queue if its localStorage write also fails (Issue 43). Test transaction success, explicit `onerror`, `onabort`, synchronous `transaction()` throw, both error events firing, and successful/failed localStorage fallback. Each batch promise must resolve once and a failed IDB transaction must not silently resolve as a completed save.
    * Improvement after the fix: An opened-but-unwritable IndexedDB will no longer bypass the learner's secondary persistence path. Batch captures will be retried through localStorage rather than being discarded immediately after an IDB transaction failure.

Issue 43 :
1. [High] [DATA INTEGRITY RISK] Learner fallback flush discards queued batches before confirming the localStorage write

    * Location: `BB.txt`, `bbALFlushFallbackBatchWrites()`, lines 47197–47220; fallback batch enqueue in `bbALPutBatch()`, lines 47342–47347; `pagehide` flush registration, line 50506.
    * Why it's an issue: The fallback writer removes every queued batch and every waiting resolver before attempting the persistent write:
      ```javascript
      const queued = Array.from(bbALFallbackBatchWriteQueue.values());
      bbALFallbackBatchWriteQueue.clear();
      const waiters = bbALFallbackBatchWriteResolvers.splice(0);
      ```
      If `localStorage.setItem()` throws, the catch only sets a warning and resolves the current callers false. It never restores `queued` to `bbALFallbackBatchWriteQueue`. The learner's fallback store is then empty in memory even though none of the queued batches was committed. The pagehide handler calls this same flush function, so a failed page-exit save has no remaining queue for a later retry.
    * Proof: Executed the actual extracted `bbALFlushFallbackBatchWrites()` with one queued batch and a localStorage `setItem()` that throws `QuotaExceededError`. Actual result: `remainingQueue:0`, `status:false`, and warning `"Browser fallback storage is full. Export a backup; fallback storage retains at most 250 runs."`. The failed batch was removed from the queue despite no successful persistent write.
    * Damage to the engine: When IndexedDB is unavailable or its write has failed, a quota error during fallback flush can erase the only pending in-memory copy of learner batches. Closing or reloading the page then loses those prediction captures and their settlement/training history.
    * Permanent fix: Retain the failed batch values in the queue and re-arm a bounded retry rather than clearing them permanently. In the catch branch, restore each batch and schedule one retry:
      ```javascript
      } catch (_e) {
        queued.forEach((b) => {
          if (b && b.id) bbALFallbackBatchWriteQueue.set(b.id, b);
        });
        g_bbAL.fallbackWarning = "Browser fallback storage is full. Export a backup; learner batches remain queued for retry.";
        waiters.forEach((resolve) => resolve(false));
        if (bbALFallbackBatchWriteTimer == null) {
          bbALFallbackBatchWriteTimer = setTimeout(bbALFlushFallbackBatchWrites, 30000);
        }
        return false;
      }
      ```
      Test a quota failure followed by quota recovery, repeated failures, pagehide after a failed attempt, and a second batch arriving while a retry is pending. Verify that the queued batch IDs remain present until a successful `setItem()` and that each original promise is settled only once.
    * Improvement after the fix: A failed localStorage fallback will no longer destroy the in-memory recovery queue. Learner batches remain available for retry and are not silently discarded by a failed page-exit flush.

Issue 44 :
1. [High] [DATA INTEGRITY RISK] PWA startup restore can overwrite user input made while the asynchronous saved-state read is pending

    * Location: `BB.txt`, PWA `loadLatestState()`, lines 55122–55138; `boot()`, lines 55147–55154; input/change save listeners, lines 55160–55163.
    * Why it's an issue: `boot()` waits for the asynchronous IndexedDB/localStorage restore to finish before it installs the interaction guard or the listeners that schedule persistence:
      ```javascript
      function boot() {
        loadLatestState().then(function (state) {
          startupState = state || null;
          if (state) restoreNow(state);
          var markUserInteraction = function () { userInteracted = true; startupState = null; };
      ```
      `loadLatestState()` first awaits `idbGet()`. While that request is pending, the page is interactive but no `pointerdown`, `keydown` or `touchstart` handler marks the page as user-modified, and no `input`/`change` listener schedules a save. If a user edits a field before the IDB response arrives, the response then calls `restoreNow(state)` and writes the older persisted value over the user's newer value. The guard is installed only after the destructive restore has already happened.
    * Proof: Executed the actual extracted PWA `boot()` with a controllably pending `loadLatestState()` promise. The harness changed an input to `"new user value"` while the promise was unresolved, then resolved it with a snapshot containing `"old saved value"`. The actual restore left `valueAfterLateRestore:"old saved value"`; `userInteracted` remained false, and the interaction handler was installed only after the restore callback ran.
    * Damage to the engine: User changes made during slow startup can be silently replaced by stale saved state. Since the change listeners are also installed afterward, the overwritten edit is not queued for persistence and cannot be recovered from the PWA's own save mechanism.
    * Permanent fix: Install the capture-phase interaction guard before beginning `loadLatestState()`, and skip restoring any saved snapshot after an interaction has occurred. After attaching the normal save listeners, schedule persistence of the live state if early interaction happened. Restructure `boot()` as follows:
      ```javascript
      function boot() {
        var markUserInteraction = function () {
          userInteracted = true;
          startupState = null;
        };
        document.addEventListener("pointerdown", markUserInteraction, { once: true, capture: true });
        document.addEventListener("keydown", markUserInteraction, { once: true, capture: true });
        document.addEventListener("touchstart", markUserInteraction, { once: true, capture: true, passive: true });
        document.addEventListener("input", markUserInteraction, true);
        document.addEventListener("change", markUserInteraction, true);
        document.addEventListener("input", scheduleSave, true);
        document.addEventListener("change", scheduleSave, true);
        document.addEventListener("toggle", scheduleSave, true);
        document.addEventListener("click", scheduleSave, true);
        window.addEventListener("scroll", scheduleSave, { passive: true });
        document.addEventListener("visibilitychange", function () {
          if (document.visibilityState === "hidden") saveNow();
        });
        window.addEventListener("pagehide", saveNow);
        window.addEventListener("freeze", saveNow);

        loadLatestState().then(function (state) {
          startupState = state || null;
          if (state && !userInteracted) restoreNow(state);
          if (pendingSelects.length && document.body && typeof MutationObserver === "function") {
            selectObserver = new MutationObserver(retryPendingSelects);
            selectObserver.observe(document.body, { childList: true, subtree: true });
            setTimeout(function () {
              if (selectObserver) { try { selectObserver.disconnect(); } catch (_e) {} selectObserver = null; }
            }, 15000);
          }
          var table = document.getElementById("results");
          if (table && typeof MutationObserver === "function") {
            resultObserver = new MutationObserver(scheduleSave);
            resultObserver.observe(table, { childList: true, subtree: true, characterData: true,
              attributes: true, attributeFilter: ["style", "class", "title", "open", "aria-busy"] });
          }
          var sectionsRoot = document.querySelector(".wrapper") || document.body;
          if (sectionsRoot && typeof MutationObserver === "function") {
            var sectionObserver = new MutationObserver(scheduleSave);
            sectionObserver.observe(sectionsRoot, { attributes: true, subtree: true,
              attributeFilter: ["class", "open", "aria-expanded"] });
          }
          [1400, 3600, 6800].forEach(function (delay) {
            startupTimers.push(setTimeout(function () {
              if (startupState && !userInteracted) restoreNow(startupState);
            }, delay));
          });
          setTimeout(function () { startupState = null; saveNow(); }, 7600);
          setInterval(function () {
            if (restoring || document.hidden || saveTimer) return;
            if (Date.now() - (Number(window.__bbLastInteract) || 0) < 2000) return;
            var fp = "";
            try { fp = quickFingerprint(); } catch (_q) { fp = String(Math.random()); }
            if (!dirty && fp === lastFp) return;
            scheduleSave();
          }, 6000);
        }).catch(function () { startupState = null; });
      }
      ```
      Test delayed IDB success and failure, keyboard/pointer/touch activity before resolution, input edits before resolution, and the no-interaction restore path. An early edit must remain visible and be saved; a page with no early interaction must still restore its latest snapshot.
    * Improvement after the fix: Startup restore will no longer overwrite edits made while storage is loading. User interaction will be detected before stale state can be applied, and the live state will be queued for persistence after startup setup completes.

Issue 45 :
1. [High] [SILENT FAILURE] Learner hydration treats metadata and cursor read errors as successful completion and persists partial/default state

    * Location: `BB.txt`, `bbALInit()`, lines 47524–47567, especially error handlers at lines 47555–47567 and completion/persistence at lines 47528–47553.
    * Why it's an issue: The `done()` callback treats `metaDone` and `batchesDone` as proof that the reads succeeded, but the error handlers set those flags exactly as the success handlers do:
      ```javascript
      mr.onerror = function () { metaDone = true; done(); };
      ...
      br.onerror = function () { batchesDone = true; done(); };
      ```
      Once both requests have either succeeded or errored, `done()` merges whatever partial values exist, replaces the current batch array, labels the store `"IndexedDB persistent"`, and writes metadata back through `bbALSaveMeta()`:
      ```javascript
      g_bbAL.batches = Array.isArray(batchesVal) ? batchesVal : [];
      ...
      g_bbAL.dbStatus = "IndexedDB persistent";
      ...
      bbALSaveMeta();
      ```
      A cursor can fail after returning some records, leaving `batchesVal` partial; a metadata read failure leaves `metaVal` null and causes the default in-memory learner metadata to be written over the existing durable metadata. The init promise nevertheless resolves `true`.
    * Proof: Executed the actual extracted `bbALInit()` and `bbALSaveMeta()` with an opened database, one cursor row delivered, then a cursor error and a metadata read error. Actual output included `status:"IndexedDB persistent"`, a batch array containing only `"partial-batch"`, and a newly written metadata object containing defaults (`mode:"GUARD"`, empty `thresholdMultipliers`, empty `models`, and no prior training metadata). The read path failed, yet the code reported a persistent successful load and issued a metadata write.
    * Damage to the engine: A transient or partial IndexedDB read failure can replace the learner's in-memory history with incomplete records and overwrite stored calibration state with defaults. The resulting partial ledger can then be used for training, and the missing runs/thresholds may be unrecoverable from the learner's own database.
    * Permanent fix: Track read success separately from request completion. A request error or transaction abort must fail hydration, leave the existing in-memory state untouched, avoid `bbALSaveMeta()`, and set a warning status. Replace the completion state with a failure flag and guard `done()`:
      ```javascript
      let metaDone = false, batchesDone = false, readFailed = false;
      let metaVal = null, batchesVal = [];
      const done = function () {
        if (!metaDone || !batchesDone) return;
        if (readFailed) {
          g_bbAL.dbStatus = "IndexedDB read warning";
          g_bbAL.fallbackWarning = "Learner database hydration failed; existing state was preserved.";
          resolve(false);
          return;
        }
        if (metaVal) bbALMergeMeta(metaVal);
        g_bbAL.batches = batchesVal;
        // Keep the existing cache invalidation, queued-write merge, status and notification logic.
        bbALInvalidateCaches(true);
        bbALMarkSizeEstimateDirty();
        bbALPendingWrites.splice(0).forEach((b) => {
          const ix = g_bbAL.batches.findIndex((x) => x.id === b.id);
          if (ix >= 0) g_bbAL.batches[ix] = b; else g_bbAL.batches.push(b);
          bbALPutBatch(b);
        });
        g_bbAL.dbStatus = "IndexedDB persistent";
        g_bbAL.lastNotice = g_bbAL.lastNotice || "Ledger loaded";
        bbALRefreshSizeEstimate();
        bbALSaveMeta();
        bbALNotify();
        resolve(true);
      };
      mr.onerror = function () { readFailed = true; metaDone = true; done(); };
      br.onerror = function () { readFailed = true; batchesDone = true; done(); };
      ```
      Also set `readFailed = true` from the readonly transaction's `onerror`/`onabort` handlers. Test metadata failure, cursor failure before the first row, cursor failure after partial rows, transaction abort, a valid empty store, and a complete successful load. Failed reads must never replace existing batches or write default metadata.
    * Improvement after the fix: Learner startup will distinguish successful empty data from failed or partial reads. Existing durable metadata and batches will be preserved whenever hydration cannot be verified, and the UI will report a read warning instead of claiming the database is healthy.

Issue 46 :
1. [Medium] [CONFIRMED BUG] Learner threshold trainer requests family buckets that market classification never produces

    * Location: `BB.txt`, `BB_AL_MARKETS`, lines 47012–47018; `bbALBucket()`, lines 47140–47143; `bbALGetThresholdEvents()`, lines 48688–48693; `bbALForceTrain()`, lines 49541–49547; live threshold wrapper, lines 50108–50115 and later family mapping at line 52596.
    * Why it's an issue: The trainer requests seven bucket names, including the families `team`, `h1team`, `quarter` and `qext`:
      ```javascript
      const thresholdBuckets = ["ft", "h1", "team", "h1team", "winner", "quarter", "qext"];
      ```
      But `bbALBucket()` returns only exact market IDs from `BB_AL_MARKETS`:
      ```javascript
      return BB_AL_MARKETS.has(mk) ? mk : null;
      ```
      The market set contains `team_a`, `team_b`, `h1_team_a`, `h1_team_b`, `q1`–`q4` and `q1_team_a`/`q1_team_b`; it does not contain the requested family keys. `bbALGetThresholdEvents()` compares the returned exact key directly to the family string, so those four analyses cannot collect any events. The later runtime threshold wrapper already groups these same market keys into the family names, which makes the trainer/runtime bucket contract inconsistent. The affected families remain at multiplier 1.00 and can never receive evidence-driven threshold training.
    * Proof: Executed the actual extracted `bbALBucket()` and `bbALGetThresholdEvents()` against synthetic eligible settled market rows for every recognized market key. Actual mapping returned `team_a`/`team_b`, `h1_team_a`/`h1_team_b`, `q1`–`q4` and `q1_team_a`/`q1_team_b` unchanged. Actual event counts were `team:0`, `h1team:0`, `quarter:0`, `qext:0`, while `ft:1`, `h1:1` and `winner:1` each collected their matching event. The four family analyses therefore cannot cross their evidence threshold no matter how many valid records are accumulated.
    * Damage to the engine: Team-total, first-half team-total, quarter-total and quarter team-total thresholds never learn from their settled outcomes. Those markets silently retain default or legacy threshold values while the training panel still displays the family analyses as if they were active learning tracks.
    * Permanent fix: Map every supported child market to the same family key used by both training and the later runtime wrapper, while retaining compatibility with previously saved child-key multipliers. Replace `bbALBucket()` and `bbALActiveMultiplier()` with:
      ```javascript
      function bbALBucket(marketKey) {
        const mk = String(marketKey || "").toLowerCase();
        if (mk === "team_a" || mk === "team_b") return "team";
        if (mk === "h1_team_a" || mk === "h1_team_b") return "h1team";
        if (["q1", "q2", "q3", "q4"].includes(mk)) return "quarter";
        if (mk === "q1_team_a" || mk === "q1_team_b") return "qext";
        return BB_AL_MARKETS.has(mk) ? mk : null;
      }
      function bbALActiveMultiplier(bucket) {
        const saved = g_bbAL.thresholdMultipliers || {};
        const hardDefaults = BB_AL_HARDCODED_DEFAULTS.thresholdMultipliers || {};
        const legacyKeys = ({
          team: ["team_a", "team_b"],
          h1team: ["h1_team_a", "h1_team_b"],
          quarter: ["q1", "q2", "q3", "q4"],
          qext: ["q1_team_a", "q1_team_b"]
        })[bucket] || [];
        const meanSaved = legacyKeys.map((k) => bbALNum(saved[k])).filter((v) => v != null);
        const meanHard = legacyKeys.map((k) => bbALNum(hardDefaults[k])).filter((v) => v != null);
        const average = (values) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
        const stored = bbALNum(saved[bucket]);
        const hard = bbALNum(hardDefaults[bucket]);
        const v = stored != null ? stored : (average(meanSaved) != null ? average(meanSaved) : (hard != null ? hard : (average(meanHard) != null ? average(meanHard) : 1)));
        return Math.max(BB_AL_THRESHOLD_MULT_MIN, Math.min(BB_AL_THRESHOLD_MULT_MAX, v));
      }
      ```
      Test every `BB_AL_MARKETS` member and assert that each market maps to the intended training family; feed enough distinct pregame-settled events to each family to verify its event count grows and its training analysis reaches the holdout path. Also test legacy saved child-key values and confirm their average is used until a validated family-level value is written.
    * Improvement after the fix: All seven advertised threshold families will receive the relevant settled markets, and the family multipliers trained from those events will be the same multipliers used by the runtime threshold path. Previously saved child-market settings will remain usable during the transition.

Issue 47 :
1. [Medium] [CONFIRMED BUG] SofaScore history discards valid full-game and half results when quarter breakdowns are missing

    * Location: `BB.txt`, `ssProcessTeamEvents()`, lines 10611–10617; `ssBuildTeamHistory()`, lines 10653–10670 and 10689–10706.
    * Why it's an issue: The event parser independently validates full-game scores, first-half scores and quarter scores, and it preserves missing quarter values as `null`:
      ```javascript
      const sourceFinal = ssFinalFtPoints(mine, bbIsOtEvent(ev));
      const opponentFinal = ssFinalFtPoints(opponent, bbIsOtEvent(ev));
      ...
      const h1Valid = Number.isInteger(h1) && Number.isInteger(oh1) && h1 >= 0 && oh1 >= 0 && h1 <= sourceFinal && oh1 <= opponentFinal;
      ...
      const qValid = Array.isArray(quarters) && Array.isArray(opponentQuarters) && ...;
      ```
      But the later shared eligibility predicate requires every half and, in four-period competitions, every quarter to be valid before a game can enter *any* market history. It then assigns that same restricted array to full-game, first-half and second-half histories:
      ```javascript
      const _sofaCanonicalGames = games.filter(_sofaCompleteSameGame).slice(0,5);
      const ftRows = _sofaCanonicalGames;
      const h1Rows = _sofaCanonicalGames;
      const h2Rows = _sofaCanonicalGames;
      const qRows = _sofaRegPeriods === 4 ? _sofaCanonicalGames : [];
      ```
      Therefore, a game with valid final and half scores but missing quarter detail is thrown away from FT, H1 and H2 samples even though those values were already independently verified. The active caller `ssProcessTeamEvents()` sends the resulting histories into `bbAdjustTeamStats()`.
    * Proof: Executed the actual extracted `ssBuildTeamHistory()` through `/mnt/data/bb_audit/ss_history_repro.js`. With valid full-game and first-half scores but missing quarter breakdowns, the function returned `ftGames:0`, `h1Games:0`, and `qGames:0`. With complete quarter breakdowns, all three returned one game. The missing-quarter fixture therefore removed otherwise valid FT and H1 evidence as well as the quarter evidence.
    * Damage to the engine: A provider that supplies final and half scores but omits quarter splits can erase valid games from full-game and half-history samples. This unnecessarily reduces sample sizes and can leave FT/H1/H2 projections without recent history even though the necessary values are present and internally valid.
    * Permanent fix: Build each market history from its own eligibility predicate. Keep the existing full-game validation for `ftRows`; create `halfRows` from games with valid, reconciled H1/H2 values; create `qRows` only from games with four valid regulation quarters whose sums reconcile to the regulation scores. For example:
      ```javascript
      const ftRows = games.filter(g =>
        Number.isInteger(g.myFT) && Number.isInteger(g.oppFT) &&
        g.myFT > 0 && g.oppFT > 0
      ).slice(0, 5);
      const halfRows = games.filter(g =>
        [g.h1, g.oh1, g.h2, g.oh2].every(Number.isInteger) &&
        [g.h1, g.oh1, g.h2, g.oh2].every(v => v >= 0) &&
        g.h1 + g.h2 === g.myFT && g.oh1 + g.oh2 === g.oppFT
      ).slice(0, 5);
      const h1Rows = halfRows;
      const h2Rows = halfRows;
      const qRows = _sofaRegPeriods === 4
        ? games.filter(g => {
            const mine = [g.q1, g.q2, g.q3, g.q4];
            const opp = [g.oppQ1, g.oppQ2, g.oppQ3, g.oppQ4];
            return mine.every(Number.isInteger) && opp.every(Number.isInteger) &&
              mine.every(v => v >= 0) && opp.every(v => v >= 0) &&
              mine.reduce((a, v) => a + v, 0) === g.myFT &&
              opp.reduce((a, v) => a + v, 0) === g.oppFT;
          }).slice(0, 5)
        : [];
      ```
      Test four-period events with valid FT/H1/H2 but absent quarters, invalid halves with valid FT/quarters, incomplete quarters, complete quarters and two-period competitions. Each market must receive only its own verified sample, and quarter calculations must never use missing quarter data.
    * Improvement after the fix: Full-game and half histories will retain games whose required scores are valid, while quarter histories will remain strict about complete quarter data. Missing quarter splits will no longer erase unrelated, usable scoring evidence.

Issue 48 :
1. [High] [SILENT FAILURE] Historical trap gate throws on every sufficiently large sample because its statistics helper omits required members

    * Location: `BB.txt`, `bbSampleStats()`, lines 24256–24259; `applyBBMarketGate()`, lines 24552–24579 and 24679–24690.
    * Why it's an issue: `bbSampleStats()` returns only `n`, `mean` and `values`:
      ```javascript
      function bbSampleStats(arr) {
        const values=Array.isArray(arr)?arr.filter(bbStrictFinite).map(Number).slice(0,5):[];
        return {n:values.length,mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:NaN,values:values};
      }
      ```
      But once the trap sample has at least five values, `applyBBMarketGate()` calls methods and properties that the helper never defines:
      ```javascript
      const win = side === "UNDER" ? S.share((x) => (x < L ? 1 : x === L ? 0.5 : 0)) : S.share((x) => (x > L ? 1 : x === L ? 0.5 : 0));
      if (side === "UNDER" && S.min >= L) ...
      if (side === "OVER" && S.max <= L) ...
      ...
      const adverse = (side === "UNDER" ? S.med - Number(p.proj) : Number(p.proj) - S.med) / S.sd;
      ```
      `S.share` is undefined, so a sample of five or more throws before T1–T4 and before the remainder of that gate's integrity checks can run. The local catch converts the exception into `marketIntegrity.status = "UNVERIFIED"` and an informational `GATE_ERROR`; it does not fail closed or block the pick.
    * Proof: Executed the actual extracted `applyBBMarketGate()` and `bbSampleStats()` from `/mnt/data/bb_audit/repro_next_batch.js` with a five-value `team_a` trap sample. The pick returned with `marketIntegrity.status:"UNVERIFIED"` and signal `GATE_ERROR` containing `trap gate error: S.share is not a function`. The helper's actual returned keys were exactly `n`, `mean` and `values`; it had none of the five members the gate uses.
    * Damage to the engine: For every eligible pick whose historical trap sample reaches five records, direction-specific T1/T2/T3/T4 checks are bypassed. A pick that should be blocked by the recent historical distribution can continue with an `UNVERIFIED` marker instead of the intended market-integrity decision.
    * Permanent fix: Make `bbSampleStats()` provide the complete statistics contract consumed by the gate. Replace it with:
      ```javascript
      function bbSampleStats(arr) {
        const values = Array.isArray(arr)
          ? arr.filter(bbStrictFinite).map(Number).slice(0, 5)
          : [];
        const n = values.length;
        const mean = n ? values.reduce((a, b) => a + b, 0) / n : NaN;
        const sorted = values.slice().sort((a, b) => a - b);
        const med = n
          ? (n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2)
          : NaN;
        const variance = n
          ? values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / n
          : NaN;
        return {
          n, mean, values,
          share: fn => n ? values.reduce((sum, v, i) => sum + Number(fn(v, i) || 0), 0) / n : NaN,
          min: n ? sorted[0] : NaN,
          max: n ? sorted[n - 1] : NaN,
          med,
          sd: Number.isFinite(variance) ? Math.sqrt(variance) : NaN
        };
      }
      ```
      Test sample lengths 0, 1, 4 and 5; verify weighted shares with exact-line pushes, min/max/median/standard deviation, and the resulting T1–T4 status for Over and Under. A five-value sample must complete the gate without `GATE_ERROR`, and a known blocking sample must produce `BLOCK`.
    * Improvement after the fix: Historical trap checks will execute on the sample sizes they are designed for. Picks will receive the intended evidence and block/warning decisions instead of silently escaping the gate through a caught TypeError.

Issue 49 :
1. [High] [DATA INTEGRITY RISK] Settlement refresh duplicates every previously settled active pick in the accuracy log

    * Location: `BB.txt`, settlement refresh block, lines 31239–31288, especially the accuracy-log append loop at lines 31245–31283; consumer `updateEnginePerformanceScore()`, lines 15545–15572.
    * Why it's an issue: The log is refreshed when any pick changes or an expired pick is archived. The code loads the existing log, then loops over *all* settled active picks and pushes each one again, regardless of whether that individual pick changed in this refresh:
      ```javascript
      if (changed || archivedChanged) {
        ...
        _log = JSON.parse(localStorage.getItem(_ACCLOG)) || [];
        (g_trackerState.activePicks || [])
          .filter((p) => { ... settled status and actualScore/proj ... })
          .forEach((p) => {
            ...
            _log.push({ ts: new Date().toISOString(), ... });
          });
      }
      ```
      The block already receives `changedPicks` and passes it to `forceTrackerSaveNow(changedPicks)`, but it ignores that scope when constructing the accuracy log and has no stable-pick deduplication or replacement rule. Every later settlement update therefore adds another copy of every previously settled active pick.
    * Proof: Executed the actual extracted append loop twice using two settled picks. After the first run, the log contained two rows; after the second run, it contained four rows for the same two pick identities (`ACCURACY_DUPLICATE_REPRO`, from `verify_findings.js`). `updateEnginePerformanceScore()` later uses the last 100 decisive log rows to calculate win rate and Brier score, so duplicates are consumed as separate outcomes.
    * Damage to the engine: Older outcomes receive repeated weight in the engine-performance badge and Brier score. A single unchanged pick can occupy multiple positions in the last-100 sample, making performance appear better or worse than the actual distinct settled-pick record and potentially displacing newer outcomes.
    * Permanent fix: Build accuracy entries only from the picks changed in the current settlement pass and upsert them by a stable pick identity. Replace the current all-active-picks append loop with:
      ```javascript
      const changedSettled = (changedPicks || []).filter(p => {
        const status = String(p && p.resultStatus || "").toLowerCase();
        return ["win", "loss", "push"].includes(status) &&
          p.actualScore != null && p.proj != null;
      });
      changedSettled.forEach(p => {
        const id = String(p.pickId || p.signature || makeTrackedSignature(p));
        const _proj = Number(p.proj);
        const _actual = typeof actualForMarket === "function" && Number.isFinite(actualForMarket(p))
          ? actualForMarket(p) : Number(p.actualScore);
        if (!id || !bbStrictFinite(_proj) || !bbStrictFinite(_actual)) return;
        const result = String(p.resultStatus).toLowerCase();
        const outcome = result === "win" ? 1 : result === "loss" ? 0 : 0.5;
        const wp = bbStrictFinite(p.winProbability) ? Number(p.winProbability) : null;
        const entry = {
          pickId: id, ts: new Date().toISOString(), league: p.league || "",
          market: p.marketKey || "", side: p.side || "", proj: _proj,
          actual: _actual, line: Number(p.lineAtPick || p.line || 0),
          error: _actual - _proj, result,
          grade: bbNormalizeGradeLabel(p.confidenceGrade || p.confidence || ""),
          winProb: wp, brierContrib: wp !== null ? Math.pow(wp - outcome, 2) : null,
          edgePct: bbStrictFinite(p.edgePct) ? Number(p.edgePct) : null
        };
        const oldIndex = _log.findIndex(row => row && String(row.pickId || "") === id);
        if (oldIndex >= 0) _log[oldIndex] = entry;
        else _log.push(entry);
      });
      ```
      Test two unrelated settlement updates with an unchanged older pick, a corrected settlement for an existing pick, duplicate signatures and the 2,000-row cap. Each distinct pick must occupy exactly one log row, and a correction must update rather than duplicate that row.
    * Improvement after the fix: The accuracy log will represent distinct settled picks rather than the number of refreshes that happened afterward. Win-rate and Brier calculations will stop overweighting old outcomes.

Issue 50 :
1. [High] [CONFIRMED BUG] Full manual settlement bypasses winner-alias validation and accepts a contradictory HOME/AWAY result

    * Location: `BB.txt`, `promptManualSettleValue()`, lines 29553–29634; `bbValidateManualSettlementScore()`, lines 29649–29666; `settleTrackedPickManualFull()`, lines 29712–29805; delegated callers at lines 30121–30132.
    * Why it's an issue: The manual input normalizer explicitly accepts `HOME` or `AWAY` for winner markets, and the shared validator checks that the entered winner agrees with the selected side. The ordinary `settleTrackedPick()` path calls that validator, but the full edit/re-settle handler does not. Instead, its custom winner check only runs when the input matches a numeric `home-away` scoreline:
      ```javascript
      const _hm = _scoreStr.match(/(-?\d+(?:\.\d+)?)\s*[-:]\s*(-?\d+(?:\.\d+)?)/);
      if (_hm && _mk === "winner") {
        ...
      } else if ((finalStatus === "win" || finalStatus === "loss") && _scoreStr) {
        const _act = typeof actualForMarket === "function" ? actualForMarket({ ...pick, actualScore: _scoreStr }) : NaN;
        ...
        if (Number.isFinite(_act) && Number.isFinite(_line) && (_side === "over" || _side === "under")) {
          ...
        }
      }
      ```
      For a valid `HOME`/`AWAY` alias, `_hm` is null and `actualForMarket()` does not yield a numeric total/margin for the winner market. The contradiction check is skipped and the chosen status is committed.
    * Proof: Executed the actual extracted `settleTrackedPickManualFull()` in `/mnt/data/bb_audit/repro_gap_batch.js` with a winner pick selecting `home`, the accepted manual value `HOME`, and the typed result `L`. The handler called `applyManualSettlementToTrackedPick()` with `status:"loss"` and persisted `actualScore:"HOME"`. The same input is rejected by the existing shared validator because HOME implies a win for a home-side winner pick.
    * Damage to the engine: A user editing a settled winner pick can store a loss for a team that the entered winner value explicitly identifies as the winner. The contradictory record changes tracker win/loss counts and can contaminate downstream performance and learner inputs.
    * Permanent fix: Call the shared score validator in the full handler immediately after parsing `finalStatus` and before committing the result. Insert:
      ```javascript
      const _validation = bbValidateManualSettlementScore(pick, finalStatus, score);
      if (!_validation.ok) {
        alert(_validation.message);
        return;
      }
      ```
      Keep the separate existing scoreline logic for any additional market-specific checks. Test home selection with HOME/WIN and HOME/LOSS, away selection with AWAY/WIN and AWAY/LOSS, numeric scorelines for both sides, and cancellation. Contradictory aliases must never call `applyManualSettlementToTrackedPick()`.
    * Improvement after the fix: Full manual edits will enforce the same winner-side consistency check as ordinary manual settlements. HOME/AWAY values can no longer be stored with the opposite win/loss status.

Issue 51 :
1. [Medium] [CONFIRMED BUG] Q4 and regulation highest/lowest-quarter settlement wait for overtime or final-game status

    * Location: `BB.txt`, `isPickPeriodComplete()`, lines 30173–30198; settlement gate callers at lines 30344–30345, 30626, 31099–31100 and 31187.
    * Why it's an issue: The helper correctly calculates `periodHasEnded` from a zero clock or an explicit period-end status, and uses it for Q1–Q3 and H2. But Q4, highest-quarter and lowest-quarter markets ignore that signal:
      ```javascript
      if (key === "hq" || key === "lq" || key === "q4") return p > regP;
      ```
      With four regulation periods, `p === regP` at the end of Q4. The predicate therefore remains false even when the Q4 clock is zero and the fourth period has ended. These markets are defined as regulation-quarter markets, so overtime does not change their outcomes; waiting until the game enters OT or becomes final is unnecessary.
    * Proof: Executed the actual extracted `isPickPeriodComplete()` and `bbSettleGate()` with `regulationPeriods=4`, `currentPeriod=4`, `periodClock="0:00"`, `statusText="END OF 4TH"` and a non-final game status. Actual results: `q4Complete:false`, `hqComplete:false`; both settlement gates returned `{ok:false, reason:"not finished"}`. `manualSettlePeriodLabel()` also explicitly describes Q4/HQ/LQ as regulation-only, no-overtime markets at lines 29510–29511.
    * Damage to the engine: Q4, highest-quarter and lowest-quarter predictions remain pending after all regulation-quarter scoring is complete. They cannot be settled promptly and may be left pending if the feed does not produce a separate overtime/final transition.
    * Permanent fix: Treat the end of the regulation fourth period as completion for these markets. Replace the final branch with:
      ```javascript
      if (key === "hq" || key === "lq" || key === "q4") {
        return p > regP || (p === regP && periodHasEnded);
      }
      ```
      Test Q4/HQ/LQ at Q4 clock 0 with a non-final game, during Q4 with time remaining, after OT begins, and after final status. The first and latter two cases must be complete; a live Q4 must remain incomplete.
    * Improvement after the fix: Regulation-quarter outcomes will settle as soon as Q4 ends, without waiting for overtime or a full-game final flag. Overtime will not delay markets whose rules explicitly exclude it.

Issue 52 :
1. [High] [SECURITY RISK] Tracker backup restore preserves attacker-supplied HTML that is rendered without escaping

    * Location: `BB.txt`, `ensureTrackedPickKeys()`, lines 25251–25258; `normalizeTrackerState()`, lines 25947–25959; tracker backup `restoreFrom()`, lines 53527–53539 and its UI caller at line 53568; `renderTrackedPicks()` report template, lines 29073–29114.
    * Why it's an issue: The tracker restore feature accepts a JSON backup, merges its pick objects and passes them through `normalizeTrackerState()`. The normalizer calls `ensureTrackedPickKeys()`, which begins with a shallow copy and retains arbitrary supplied properties:
      ```javascript
      function ensureTrackedPickKeys(pick = {}) {
        const next = { ...pick };
      }
      ```
      The report renderer then inserts two of those preserved strings directly into HTML without escaping them:
      ```javascript
      ${p.actualScore ? `<br><span style="font-size:9px; color:var(--muted);">Score: ${p.actualScore}</span>` : ""}
      ...
      ${p.sampleTier ? String(p.sampleTier).toUpperCase() : "—"}
      ```
      The resulting `reportBodyHtml` is assigned to `panel.innerHTML` at lines 29102–29114. A crafted backup can therefore place markup or event-handler attributes in `actualScore` or `sampleTier`, which become active DOM rather than inert text when the user opens the report.
    * Proof: Executed the actual extracted `ensureTrackedPickKeys()` with `actualScore:"<img src=x onerror=alert(1)>"` and `sampleTier:"<svg onload=alert(2)>"`. Both payloads were preserved unchanged (`RESTORE_XSS_DATA_REPRO` in `verify_findings.js`). The restore caller then stores normalized state and invokes `renderTrackedPicks()`; the report template interpolates these fields into a string assigned to `innerHTML`. The browser event-handler execution itself was not run in the Node harness; the unsafe HTML-to-DOM path is directly present in the source.
    * Damage to the engine: Opening the report after importing an untrusted tracker backup can execute attacker-controlled script in the application origin. That script can read or alter accessible application state and issue same-origin actions as the user.
    * Permanent fix: Escape every restored string at the HTML sink. Replace the two interpolations with:
      ```javascript
      ${p.actualScore ? `<br><span style="font-size:9px; color:var(--muted);">Score: ${safeText(String(p.actualScore))}</span>` : ""}
      ...
      ${p.sampleTier ? safeText(String(p.sampleTier).toUpperCase()) : "—"}
      ```
      Apply the same escaping to any other user/restored pick string interpolated into this report template, including `confidenceGrade`. Test a crafted backup containing `img onerror`, `svg onload`, quotes, ampersands and closing tags in these fields; after restore and opening the report, no attacker element or event-handler attribute may be created.
    * Improvement after the fix: Imported tracker text will remain text when displayed. Restoring and viewing an untrusted backup will no longer turn pick metadata into executable markup.

Issue 53 :
1. [Medium] [DATA INTEGRITY RISK] Reverse Intelligence deletes saved booking codes after transient lookup failures

    * Location: `BB.txt`, `bbSportyGetBookingCode()`, lines 46523–46536; `revFetchCodes()`, lines 46326–46331; `revRefreshTotals()`, lines 46356–46366; `revShuffleBook()`, lines 46435–46450.
    * Why it's an issue: `bbSportyGetBookingCode()` retries the lookup but rethrows network/worker/request failures as ordinary errors. `revFetchCodes()` catches every error and returns only `{code,error}`, losing the distinction between transient transport failure and a permanently invalid/expired code. Both refresh paths then delete every code with any error:
      ```javascript
      var failed = {}; got.forEach(function (g) { if (g.error) failed[g.code] = 1; });
      if (Object.keys(failed).length) {
        revLoaded = revLoaded.filter(function (c) { return !failed[c]; });
        revLoadedSave();
      }
      ```
      The same unconditional removal is repeated in `revShuffleBook()`. A timeout, temporary worker outage or upstream server error is therefore treated as proof that the user's booking code is invalid.
    * Proof: Executed the actual extracted `revRefreshTotals()` with one saved code and `revFetchCodes()` returning `{code:"ABCD", error:"network timeout"}`. Actual output from `/mnt/data/bb_audit/repro_gap_batch.js`: `loadedCodes:[]` and `savedWrites:1`. The refresh removed the code and persisted the empty list despite the simulated failure being transient.
    * Damage to the engine: A temporary lookup outage permanently removes the user's saved booking code from the Reverse Intelligence panel and localStorage. The user must manually find and paste the code again; if they no longer have it, the stored booking reference is lost.
    * Permanent fix: Do not delete saved codes automatically when a lookup returns an error. Preserve them in both `revRefreshTotals()` and `revShuffleBook()`; continue excluding errored responses from `revCollect()` and show the lookup error beside the still-loaded code. Remove a code only through the existing explicit user remove/clear controls. Test network timeout, worker 5xx, route 404, invalid/expired provider response, one success mixed with one failure, and a later successful retry. Failed lookups must leave the persisted code list unchanged.
    * Improvement after the fix: Temporary provider or worker failures will no longer erase saved booking references. Users can retry a failed lookup or explicitly remove a code when they choose.

Issue 54 :
1. [High] [CONFIRMED BUG] OMEGA Core Canary references a competition helper outside its lexical scope and aborts the backtest job

    * Location: `BB.txt`, `runCoreLab()`, line 51427; `coreCanary()`, lines 51493–51507; `runJob()`, lines 51761–51772; `tick()`, lines 51775–51783.
    * Why it's an issue: `compOf` is declared with `const` inside `runCoreLab()`:
      ```javascript
      const compOf = (b) => { ... };
      ```
      `coreCanary()` is a sibling function, not a nested function inside `runCoreLab()`, but it calls `compOf(b)` inside its matching-row predicate:
      ```javascript
      m.marketKey === mkt && (!lg || (norm(b && b.league) || "unknown") === _scopeLeague && compOf(b) === _scopeComp) &&
      ```
      A function-local `const` is not visible to a sibling function, so that callback throws `ReferenceError: compOf is not defined` whenever a canary has a matching market row. `runCoreLab()` creates `S.core.canary` when a proven configuration is promoted; `runJob()` calls `coreCanary()` immediately after `runCoreLab()` and before marking the job complete. `tick()` also calls it independently.
    * Proof: Executed the actual extracted `coreCanary()` in `/mnt/data/bb_audit/repro_core_canary_scope.js` with a populated canary and matching market row. It threw `ReferenceError: compOf is not defined`; the canary remained present and no pass/rollback was applied. Source inspection confirms the only `compOf` declaration is scoped inside `runCoreLab()` at line 51427.
    * Damage to the engine: Once Core Lab promotes a configuration and a matching later result is available, the canary cannot evaluate its forward evidence. In the main job path the exception is caught by `runJob()` as a backtest error, skipping `tunerAutopilot()`, the successful `lastSig` update, completion bookkeeping and normal post-run settlement catch-up. The canary remains active and can repeatedly trigger the same failure.
    * Permanent fix: Move the competition-ID extractor into the containing OMEGA closure so both functions share it. Define it once at the parent scope, remove the local declaration from `runCoreLab()`, and use the shared helper in both functions:
      ```javascript
      const coreCompetitionId = (b) => {
        if (b && String(b.league || "").toLowerCase().includes("ncaa") && b.competitionId)
          return String(b.competitionId).trim();
        const f = b && b.fixtureMeta || {}, c = f.competition || f.comp || f.tournament || f.uniqueTournament || {};
        const v = f.competitionId || f.competitionID || f.competition_id || f.tournamentId ||
          f.uniqueTournamentId || c.id || c.uid || c.competitionId || (b && b.competitionId);
        return v == null ? "" : String(v).trim();
      };
      ```
      Replace both `compOf(...)` call sites with `coreCompetitionId(...)`. Test a Core Lab promotion, a canary with at least one matching post-change market row, 25 qualifying forward results, a successful canary and a rollback canary. The backtest must complete and clear the canary without a scope error.
    * Improvement after the fix: OMEGA canaries will be able to resolve competition identity, evaluate forward results and record pass/rollback decisions. A successful Core Lab run will no longer be converted into a job error by a sibling-scope ReferenceError.

Issue 55 :
1. [Low] [CONFIRMED BUG] Team-name normalization removes ampersands before converting them to the word “and”

    * Location: `BB.txt`, `normalizeTeamName()`, lines 23641–23649; exact team-name matching callers include lines 12202, 22249–22251, 22343–22345, 27619–27626 and 35213–35217.
    * Why it's an issue: The normalizer first includes `&` in the punctuation-removal character class, then tries to replace ampersands with the word `and` afterward:
      ```javascript
      .replace(/[.''()<>&"]/g, "")
      .replace(/\bsaint\b/g, "st")
      .replace(/&/g, " and ")
      ```
      The second ampersand replacement can never see an ampersand because the preceding replacement has already removed it. As a result, `North & South` becomes `north south`, while `North and South` becomes `north and south`. The exact-name equality checks at the listed callers therefore fail when one source supplies an ampersand and another spells out “and”.
    * Proof: Executed the actual normalization expression with both names. Output: `{"amp":"north south","and":"north and south","same":false}`. The same helper is used by fixture matching, selected-team validation and provider/team identity comparisons at the listed call sites.
    * Damage to the engine: A team can fail exact identity matching even when the only difference between the provider name and the user/fixture name is `&` versus `and`. The affected fixture can be rejected, mapped to the wrong fallback identity or lose its corresponding historical data.
    * Permanent fix: Preserve ampersands until they have been converted into the intended word. Replace the normalization chain with:
      ```javascript
      return String(name || "")
        .toLowerCase()
        .replace(/\ba&m\b/g, "a and m")
        .replace(/&/g, " and ")
        .replace(/[.\'()<>\"]/g, "")
        .replace(/\bsaint\b/g, "st")
        .replace(/\s+/g, " ")
        .trim();
      ```
      Test `A&M`/`A and M`, `North & South`/`North and South`, punctuation, accents, whitespace and names without ampersands. Equivalent names must normalize identically without merging unrelated names.
    * Improvement after the fix: Team-name matching will preserve the intended ampersand-to-“and” equivalence, reducing false mismatches in fixture selection and provider history lookup.
Issue 56 :
1. [High] [DESIGN FLAW] Validated learner shares team and matchup residual corrections across competitions with identical team names

    * Location: `BB.txt`, `bbALTeamKeys()`, lines 48791–48792; `bbALPairKey()`, lines 48794–48798; `bbALFitBias()`, lines 48817–48838 and 48840–48858; `bbALFitBiasWithValidation()`, lines 48875–48885; `bbALBuildSampleFromPick()`, lines 48909–48916; `bbALApplyProjectionCorrectionsCore()`, lines 48979–49013; live market-gate wrapper, lines 50118–50123. The source snapshot already captures `competitionId` at line 47304.
    * Why it's an issue: The residual learner aggregates team corrections by normalized team name alone and matchup corrections by a pair of those names. The exact key is unscoped:
      ```javascript
      function bbALTeamKeys(sample) {
        return [bbALNormalizeName(sample.teamAName), bbALNormalizeName(sample.teamBName)];
      }
      ```
      Training then aggregates those keys globally:
      ```javascript
      const a = bbALNormalizeName(r.teamAName), b = bbALNormalizeName(r.teamBName);
      ...
      if (!teamAgg.has(name)) teamAgg.set(name, []);
      ...
      model.teamEffects[name] = { value: bbALClamp(mean * list.length / (list.length + 18), -3, 3), n: list.length };
      ```
      `bbALPairKey()` reuses the same unscoped team keys, so matchup residuals collide as well. Although the model separately stores `leagueBiases`, that does not scope `teamEffects` or `matchupEffects`. The training-row projection at lines 48879–48884 retains `league` but drops `snap.competitionId`, even though the immutable pre-game snapshot stores it at line 47304. The live sample at lines 48911–48915 also omits `competitionId`. Finally, the live correction path looks up the name-only correction and applies it to `p.proj` and `p.edge` at lines 48997–49010; it is reached through the market-gate wrapper at line 50121. Thus a model proven on one competition can alter the projection and edge for an unrelated club with the same normalized name in another competition.
    * Proof: Executed the actual extracted `bbALNormalizeName()`, `bbALTeamKeys()`, `bbALFitBias()`, `bbALEstimateCorrection()` and `bbALApplyProjectionCorrectionsCore()` from `BB.txt` in Node. I supplied six `team_a` settled training rows from `Regional League A` / `COMP-A`, with `teamAName: "Lions"`, `actualValue: 120`, and `baseProjection: 100`. The fitted model produced `globalBias = 3.3333333333333335` and `teamEffects.lions.value = 3` (`n = 6`). Looking up `Lions` in `Regional League B` / `COMP-B` returned `6.333333333333334`: the global correction plus the unrelated competition's leaked `+3` team effect. Running the actual live correction function on a `Regional League B` pick changed `proj` from `100` to `106.333` and `edge` from `5` to `11.333`. The test model was marked enabled to exercise the same active-model state that `bbALTrainAll()` installs only after a `PROVEN` validation result. I then applied a competition-scoped test correction: the same competition retained `6.333`, while the other competition and a sample with no competition ID received only the global `3.333` and no team-specific effect. The global bias was unchanged; the cross-competition `+3` was removed.
    * Damage to the engine: A same-named club in another league or tournament can inherit a residual learned from a different club. The leaked correction is added directly to the projected score or margin and to the edge; it can therefore inflate or deflate a total/team-total/handicap edge, cross a market threshold, or change a pick direction. Name-only matchup keys can also apply a learned head-to-head correction to an unrelated pairing. This is a live wrong-number risk, not a display-only issue.
    * Permanent fix: Scope every team and matchup key to the exact competition ID, require that ID for team/matchup effects, carry it from the verified snapshot into training rows and from the active fixture into the live sample, and invalidate old unscoped `bias-1` models. Replace the existing `bbALTeamKeys()` with:
      ```javascript
      function bbALTeamKeys(sample) {
        const competitionId = String(sample && sample.competitionId || "").trim();
        if (!competitionId) return ["", ""];
        const league = String(sample && sample.league || "unknown").trim().toLowerCase();
        const scope = "LEAGUE:" + league + "|COMP:" + competitionId;
        const a = bbALNormalizeName(sample && sample.teamAName);
        const b = bbALNormalizeName(sample && sample.teamBName);
        return [a ? scope + "::" + a : "", b ? scope + "::" + b : ""];
      }
      ```
      In `bbALFitBias()`, replace the name-only declaration with `const [a, b] = bbALTeamKeys(r);`. In the row object returned by `bbALFitBiasWithValidation()`, add `competitionId: String(snap.competitionId || r.batch.competitionId || ""),`. In `bbALBuildSampleFromPick()`, add `competitionId: String(p && (p.competitionId || p.competitionID || p.competition_id) || meta?.competitionId || meta?.tournamentId || (typeof bbModelCompetitionId === "function" ? bbModelCompetitionId() : "") || ""),`. `bbALPairKey()` will then inherit the same competition scope through `bbALTeamKeys()`. Change the fitted model version from `"bias-1"` to `"bias-2"`, and change the live activation check to `const biasOn = !!(model && model.enabled && model.version === "bias-2");` so persisted unscoped models cannot remain active. Existing snapshots already store `competitionId`, so retain the historical records and retrain from them; do not migrate their settled data. Test with identical normalized names in two competition IDs, with and without a live competition ID: team and pair corrections must apply only to the matching competition; missing identity must suppress team/pair effects; `bias-1` models must not apply; a validated `bias-2` model must continue to apply within its own competition. Recheck total, team-total, winner, and handicap markets because all use the same key helpers.
    * Improvement after the fix: Team and matchup residuals will only influence projections from the competition that produced the training evidence. Historical records remain reusable because their snapshots already contain the competition ID, while ambiguous live fixtures fail closed for team-specific and matchup corrections instead of borrowing another competition's correction.

Issue 57 :
1. [Medium] [LIKELY BUG] Contextual pace adjustments convert missing verified rest and schedule inputs into numeric zero

    * Location: `BB.txt`, `bbPaceAuditGetContextualPaceAdjustments()`, lines 32948–32958; `bbComputePaceAdjustedMatchupProjection()`, lines 33286–33290; active projection callers at lines 36427, 36753 and 37520.
    * Why it's an issue: The contextual pace adjustment routine applies a numeric coercion before checking whether each source value is present:
      ```javascript
      const restA = Number(root.A && root.A.restDays), restB = Number(root.B && root.B.restDays);
      const restVerified = root.A && root.B && root.A.restDaysVerified === true && root.B.restDaysVerified === true &&
        Number.isFinite(restA) && Number.isFinite(restB) && restA >= 0 && restB >= 0 && restA <= 14 && restB <= 14;
      ```
      The schedule-strength branch repeats the same pattern:
      ```javascript
      const indexA = Number(root.A && root.A.scheduleStrengthPaceIndex), indexB = Number(root.B && root.B.scheduleStrengthPaceIndex);
      const scheduleVerified = root.A && root.B && root.A.scheduleStrengthPaceIndexVerified === true && root.B.scheduleStrengthPaceIndexVerified === true && Number.isFinite(indexA) && Number.isFinite(indexB);
      ```
      `Number(null)`, `Number("")` and `Number(false)` all become `0`. If the external context supplies a `true` verification flag while the corresponding numeric field is null, blank or boolean false, the current guard treats the missing datum as an observed zero and applies a differential coefficient. This is material because `bbComputePaceAdjustedMatchupProjection()` adds `Number(contextualAdjustments.total || 0)` directly to expected possessions at line 33287, then derives adjusted pace and projected team scores at lines 33288 and 33315–33316. The projection helper is used by the live full-game, first-half and second-half advanced projection paths. The current upload does not define the producer of the four `restDays*` and `scheduleStrengthPaceIndex*` fields, so the malformed verified-flag combination is an external contract case that must be checked rather than assumed impossible.
    * Proof: UNPROVEN — Executed the actual extracted `bbPaceAuditValidateContextAdjustmentPolicy()` and `bbPaceAuditGetContextualPaceAdjustments()` functions with a currently valid competition policy and `root.A.restDays = null`, `root.A.restDaysVerified = true`, `root.B.restDays = 2`, `root.B.restDaysVerified = true`, coefficient `1.5`. The function returned `rest = -3` and marked `validated_rest_differential` as applied, instead of skipping the adjustment because Team A's rest value is absent. Repeated with `root.A.scheduleStrengthPaceIndex = null`, its verification flag true, Team B index `1`, and coefficient `2`; the function returned `schedule = -2`. Combined output was `total = -5`, with both adjustments marked applied. Exact external confirmation required: inspect the producers of `AppState.context.data.A/B.restDays`, `restDaysVerified`, `scheduleStrengthPaceIndex`, and `scheduleStrengthPaceIndexVerified`; confirm whether any path can retain/set a `true` verification flag while the numeric field is `null`, `undefined`, `""` or boolean. If all producers atomically clear the verification flag whenever a value is absent, this external-path risk is not reachable; the current file itself does not enforce that invariant.
    * Damage to the engine: A missing rest or schedule-strength input can masquerade as zero and create a false team differential. That false adjustment changes expected possessions and pace, then changes both team point projections for FT, H1 or H2 advanced markets. The resulting edges and market eligibility can change even though one side has no measured contextual value.
    * Permanent fix: Require strict finite numeric values before coercion in both branches. Replace the two blocks with:
      ```javascript
      if (c.restDaysDifferentialCoefficient != null) {
        const restARaw = root.A && root.A.restDays, restBRaw = root.B && root.B.restDays;
        const restA = bbStrictFinite(restARaw) ? Number(restARaw) : NaN;
        const restB = bbStrictFinite(restBRaw) ? Number(restBRaw) : NaN;
        const restVerified = !!(root.A && root.B) && root.A.restDaysVerified === true && root.B.restDaysVerified === true &&
          bbStrictFinite(restARaw) && bbStrictFinite(restBRaw) && Number.isFinite(restA) && Number.isFinite(restB) &&
          restA >= 0 && restB >= 0 && restA <= 14 && restB <= 14;
        if (restVerified) { result.rest = c.restDaysDifferentialCoefficient * (restA - restB); result.applied.push("validated_rest_differential"); }
        else result.skipped.push("rest_days_not_independently_verified_for_both_teams");
      }
      if (c.scheduleStrengthDifferentialCoefficient != null) {
        const indexARaw = root.A && root.A.scheduleStrengthPaceIndex, indexBRaw = root.B && root.B.scheduleStrengthPaceIndex;
        const indexA = bbStrictFinite(indexARaw) ? Number(indexARaw) : NaN;
        const indexB = bbStrictFinite(indexBRaw) ? Number(indexBRaw) : NaN;
        const scheduleVerified = !!(root.A && root.B) && root.A.scheduleStrengthPaceIndexVerified === true && root.B.scheduleStrengthPaceIndexVerified === true &&
          bbStrictFinite(indexARaw) && bbStrictFinite(indexBRaw) && Number.isFinite(indexA) && Number.isFinite(indexB);
        if (scheduleVerified) { result.schedule = c.scheduleStrengthDifferentialCoefficient * (indexA - indexB); result.applied.push("validated_schedule_strength_pace_effect"); }
        else result.skipped.push("verified_schedule_strength_pace_indices_unavailable");
      }
      ```
      Test `null`, `undefined`, `""`, whitespace and booleans with verification flags both true and false; all missing/invalid values must skip their adjustment. Test numeric `0` and valid numeric strings separately to ensure genuine zero remains accepted. Then run the full-game, H1 and H2 advanced projection paths and confirm that a missing contextual value contributes exactly zero while other independently verified inputs still apply.
    * Improvement after the fix: Contextual pace changes will use only present, finite, verified observations. Missing rest or schedule-strength data will no longer create an invented zero baseline or alter expected possessions, pace, projected scores and market edges.

Issue 58 :
1. [High] [INCORRECT FORMULA] Unrounded handicap-margin simulation samples erase integer-line push probability

    * Location: `BB.txt`, `bbBuildUnifiedFullMarketSimulation()`, line 4867; `bbUnifiedSimSummary()`, lines 4603–4613; `bbUnifiedSimMarginSummary()`, lines 4635–4637; `bbApplyUnifiedSimulationToPick()`, lines 5015–5018 and 5042–5044; live caller `bbRunEngineImpl()`, lines 39807–39835 and 40659–40672; `bbALScoreResult()`, lines 48274–48279; handicap candidate line retention in `candFromPick()`, lines 43248–43255.
    * Why it's an issue: The simulation generates handicap margins as continuous normal values without converting them to the integer score-margin domain:
      ```javascript
      samples.handicap_margin.push((Number.isFinite(marginTarget) ? marginTarget : (regulationA-regulationB)) + (_otTeamA-_otTeamB) + bbUnifiedSimNormal(rng)*handicapP.sd);
      ```
      The downstream summary only counts a push when a simulated value equals the adjusted line exactly:
      ```javascript
      if (x > Number(line)) ov++; else if (x < Number(line)) un++; else pu++;
      ```
      `bbUnifiedSimMarginSummary()` adds the handicap line to each margin and passes the result to that exact-equality summary at zero. With an unrounded continuous normal draw, the probability of landing on any exact integer margin is effectively zero in the model, so a whole-number handicap line receives `push = 0` even though basketball score margins are integer-valued and the settlement code explicitly recognizes pushes. This is a normal reachable path: the simulation builder creates these samples, `bbRunEngineImpl()` invokes `bbApplyUnifiedSimulationToPick()` for every supported final pick, and the handicap branch assigns `profile.push` to the pick's push probability. The issue is not limited to a missing diagnostic: the push value is consumed by conditional probability, EV, and parlay calculations. The path is especially clear when the conservative fallback prior is used: `bbUnifiedCalibrateForecastErrorSamples()` returns an unchanged copy when there is no verified forecast-error ledger, preserving the continuous samples. The verified-ledger path rounds the recalibrated values, so the reported push behaviour also changes depending on whether a qualifying calibration record happens to exist. The app accepts finite integer handicap lines (`candFromPick()` retains the line for every handicap market), and settlement returns `PUSH` when `actualMargin + line` is within `1e-9` of zero.
    * Proof: Executed the actual extracted `bbBuildUnifiedFullMarketSimulation()` together with the actual extracted `bbUnifiedSimNormal()`, `bbUnifiedSimSummary()`, `bbUnifiedSimMarginSummary()`, and `bbUnifiedCalibrateForecastErrorSamples()` in Node. The builder completed successfully with 6,000 samples. The harness supplied a 48-minute regulation format, zero overtime allowance, and no verified forecast-error model so the actual conservative-prior fallback path was exercised. The builder's actual `marketSamples.handicap_margin` contained only non-integer values. Passing those samples to the production summary returned:
      ```json
      {
        "ok": true,
        "simulations": 6000,
        "uncertaintySource": "league/market-scaled conservative priors (no qualified forecast-error sample)",
        "rawSamplesAreAllNonIntegers": true,
        "rawSummaries": [
          {"line": -3, "push": 0, "decisiveN": 6000},
          {"line": 0, "push": 0, "decisiveN": 6000},
          {"line": 3, "push": 0, "decisiveN": 6000},
          {"line": -3.5, "push": 0, "decisiveN": 6000}
        ],
        "fixedSummaries": [
          {"line": -3, "push": 0.019, "decisiveN": 5886},
          {"line": 0, "push": 0.0253333333, "decisiveN": 5848},
          {"line": 3, "push": 0.0266666667, "decisiveN": 5840},
          {"line": -3.5, "push": 0, "decisiveN": 6000}
        ]
      }
      ```
      The fixed summary was the proposed replacement applied to the actual extracted `bbUnifiedSimMarginSummary()`; it rounded only the margin samples before adding the line. The whole-number lines then produced push mass while the half-point line remained push-free. This was a full execution of the production simulation builder with only the upstream model-profile and competition-format providers stubbed to represent a valid 48-minute competition without a verified forecast-error ledger. The actual settlement branch at lines 48274–48278 computes `judgedMargin = actualValue + line` and returns `PUSH` when `Math.abs(judgedMargin) < 1e-9`; for example, an actual Team A margin of `3` against a home handicap line of `-3` is a push. With the current generated samples, that possible result has no representation and `decisiveN` is incorrectly the full 6,000 samples.
    * Damage to the engine: Integer-line handicap picks are assigned a false zero push probability. The engine therefore overstates decisive sample size, misstates conditional win probability, and treats some outcomes that should refund the stake as wins or losses. Expected value and accumulator EV use push probability explicitly, and parlay candidates retain `p.pushProbability`; a false zero therefore changes bet valuation, leg strength, and parlay selection. The probability also varies incorrectly depending on whether a verified forecast-error calibration happens to be available.
    * Permanent fix: Discretize values only in the handicap-margin summary, after the regulation-view transformation and before equality/push counting. Replace `bbUnifiedSimMarginSummary()` at line 4636 with:
      ```javascript
      function bbUnifiedSimMarginSummary(margins, line) {
        var vals=(Array.isArray(margins)?margins:[]).map(function(x){return bbStrictFinite(x)?Math.round(Number(x))+Number(line):NaN;});
        return bbUnifiedSimSummary(vals,0);
      }
      ```
      Keep the correction confined to this handicap-specific helper; do not round the general-purpose `bbUnifiedSimSummary()` input or unrelated total markets. Test the production builder with both fallback-prior and verified-ledger calibration states and pass its `marketSamples.handicap_margin` through the regulation-view and summary path. For whole-number handicap lines such as `0`, `-3`, and `+5`, the summary must report exact-margin pushes with `decisiveN = n - pushCount`. For half-point lines such as `-3.5`, push probability must remain zero. Confirm home and away picks use the same margin/line orientation as `bbALScoreResult()`, and verify that `bbConditionalWinProbability()`, `expectedLegEv()`, and parlay EV receive the corrected push probability. Retest an ordinary non-push half-point handicap to ensure its direction and conditional probability are unchanged apart from discrete-margin sampling.
    * Improvement after the fix: The handicap simulation will respect basketball's discrete integer score-margin domain. Whole-number spreads will receive a meaningful push probability, decisive sample counts and conditional win probabilities will be correct, and EV/parlay calculations will correctly account for stake refunds. Half-point handicaps will continue to have no push outcome.

Issue 59 :
1. [High] [CONFIRMED BUG] Null and blank second-period scores are converted to zero and admitted as valid first-half observations

    * Location: `BB.txt`, `bbFirstHalfFromScore()`, lines 595–604, especially lines 600–601; `bbStrictFinite()`, lines 587–593; `bbRegScore()`, lines 2297–2351, especially lines 2323–2328 and 2351; `ssSofaNormalizeScore()`, lines 10491–10513; `ssFinalFtPoints()`, lines 10429–10435; live H2H importer `extractH2HFromPastedEvents()`, lines 12365–12389 and 12411–12421; built-in regression assertion, line 42192.
    * Why it's an issue: `bbFirstHalfFromScore()` converts raw period inputs with `Number()` before checking whether they were actually supplied:
      ```javascript
      const p1 = Number(sc.period1), p2 = Number(sc.period2);
      if (!Number.isInteger(p1) || p1 < 0 || (periods === 4 && (!Number.isInteger(p2) || p2 < 0))) return NaN;
      ```
      JavaScript converts `Number(null)` and `Number("")` to `0`. The following integer/non-negative checks therefore accept an unavailable second quarter as a real zero-point quarter. The full-time guard does not stop the bad first-half result when a regulation total exists: `bbRegScore()` only reconciles the period sum when all regulation-period values are present (`presentPeriods === periods`, lines 2324–2328), then returns the supplied `normaltime` at line 2351. This permits the full-time side to remain valid while the incomplete half is fabricated as `period1 + 0`.

      The production H2H import path reaches the error. `extractH2HFromPastedEvents()` obtains `myFT` and `oppFT` through `ssFinalFtPoints()` and, when those full-time values are positive, calls `bbFirstHalfFromScore()` for both sides (lines 12365–12368). It then marks the half observations valid using only `Number.isFinite(_aH1) && Number.isFinite(_bH1)` (lines 12385–12387). The importer filters those entries by `hasH1` and writes the resulting numbers into `a1HH2H` and `b1HH2H` (lines 12414–12421). There is no later completeness or period-sum check before those fields are populated. `ssSofaNormalizeScore()` preserves explicit null and blank period values rather than turning them into a validated number (lines 10497–10513), so these raw states can reach the helper.

      The source's own regression assertion already specifies the intended behaviour: `bbFirstHalfFromScore({ period1: 30, period2: null, normaltime: 60 })` must be `NaN` (line 42192). The current implementation fails that assertion.
    * Proof: Executed the actual extracted `ssSofaNormalizeScore()`, `ssFinalFtPoints()`, `bbRegScore()` and `bbFirstHalfFromScore()` functions from `BB.txt` in Node, using the production helper implementations and a four-period league context. For an input score with `current:90`, `normaltime:90`, `period1:30`, `period2:null`, `period3:30`, and `period4:30`, the actual functions returned:
      ```json
      {
        "regulationFT": 90,
        "firstHalf": 30,
        "h2Derived": 60,
        "hasH1": true,
        "regressionAssertion": false
      }
      ```
      The importer sets `hasH1` directly from the finite first-half values, so this bad result is accepted as H2H first-half data. The same test with `period2:""` also returned firstHalf `30` and `hasH1:true`. When `period2` was absent entirely, the helper returned `NaN`; the defect is specifically the null/blank coercion path. An explicitly supplied numeric `period2:0` correctly remained a valid zero, and a valid numeric-string quarter was accepted.

      I then applied the strict-input correction to the extracted helper and reran the edge matrix. The corrected outputs were: null Q2 → `NaN`; blank Q2 → `NaN`; absent Q2 → `NaN`; explicit numeric zero Q2 → `30`; numeric-string Q2 → `50`. A two-period league with a valid period1 and no period2 still returned `35`, preserving the two-half format. The source's line-42192 regression assertion then evaluates true with the corrected helper.
    * Damage to the engine: H2H matches with a missing or blank second-quarter score can be treated as having a valid first-half score equal to the first quarter alone. The fabricated H1 observations are written into the H1 H2H input fields and can alter first-half recent/H2H averages, qualification counts, thresholds, and downstream first-half projections. Because the error is accepted as a numeric value rather than marked unavailable, the engine cannot distinguish incomplete feed data from a genuine zero-scoring second quarter.
    * Permanent fix: Validate the raw first-half period fields with the existing strict numeric helper before converting them. Replace the two lines at 600–601 with:
      ```javascript
      const p1Raw = sc.period1, p2Raw = sc.period2;
      if (!bbStrictFinite(p1Raw) || (periods === 4 && !bbStrictFinite(p2Raw))) return NaN;
      const p1 = Number(p1Raw), p2 = periods === 4 ? Number(p2Raw) : NaN;
      if (!Number.isInteger(p1) || p1 < 0 || (periods === 4 && (!Number.isInteger(p2) || p2 < 0))) return NaN;
      ```
      Keep period2 optional for two-period competitions, where period1 is the first half. In four-period competitions, missing, null, blank, boolean, non-finite, fractional or negative period2 values must return `NaN`; genuine numeric zero and valid numeric strings remain accepted. Test the actual `extractH2HFromPastedEvents()` path with two otherwise valid completed games whose Q2 values are null/blank and verify they do not populate the H1 H2H fields. Also test fully populated quarter scores, a genuine zero-point Q2, a two-period league, and the built-in line-42192 regression assertion. Confirm the FT H2H values continue to populate when their independently verified `normaltime` totals are valid, while the unavailable H1 fields remain blank.
    * Improvement after the fix: First-half H2H inputs will be calculated only from present, valid period scores. Incomplete quarter data will remain unavailable instead of becoming a false zero, while legitimate zero-point periods and two-period competition formats will continue to work.

Issue 60 :
1. [High] [CONFIRMED BUG] Competition-scoped H2H series converts missing full-game and period scores into valid zero observations

    * Location: `BB.txt`, `selectAutoH2HWindow()`, lines 31795–31812, especially line 31812; `getMassacreH2HSeries()`, lines 37213–37325, especially lines 37287–37320; live FT caller lines 36468–36475; live H1 caller lines 36781–36795 and 36840–36849; live H2 caller lines 37534–37547.
    * Why it's an issue: The H2H selector establishes that a row belongs to the selected teams, competition and season/time window, then stamps it with `__bbH2HScopeVerified: true` and `__bbH2HSelectedLeague`:
      ```javascript
      list.splice(0, list.length, ...list.map(function (g) { return Object.assign({}, g, { __bbH2HScopeVerified: true, __bbH2HSelectedLeague: lk, __bbH2HSelectedCompetitionIds: _selectedIds.slice() }); }));
      ```
      That verifies competition scope, not score completeness. `getMassacreH2HSeries()` filters on the scope flags, but converts market values before validating them:
      ```javascript
      const _scoreAForH2 = Number(g.scoreA), _scoreBForH2 = Number(g.scoreB);
      const _h1AForH2 = Number(g.h1A), _h1BForH2 = Number(g.h1B);
      const _qaForH2 = Array.isArray(g.qA) ? g.qA.slice(0, 4).map(Number) : [];
      const _qbForH2 = Array.isArray(g.qB) ? g.qB.slice(0, 4).map(Number) : [];
      ```
      The later market selector still reads the raw FT/H1 values, then performs the same coercion and checks only the converted numbers:
      ```javascript
      const vA = Number(valueA);
      const vB = Number(valueB);
      const _okA = bbStrictFinite(vA) && vA >= 0;
      const _okB = bbStrictFinite(vB) && vB >= 0;
      ```
      `Number(null)` and `Number("")` both equal `0`; `bbStrictFinite()` receives that converted number, not the original missing value, so it accepts the fabricated zero. The FT and H1 branches therefore admit missing `scoreA/scoreB` and `h1A/h1B` as actual scores. The H2 branch has the same defect through `map(Number)`: a missing quarter becomes zero before `.every(Number.isFinite)` and the full-time sum reconciliation. A missing Q3 can pass the sum check when the supplied Q1, Q2 and Q4 values already sum to the FT score, after which the H2 value is computed as the fabricated Q3 zero plus Q4.

      All three markets have live consumers. FT calls this series at line 36468 and uses it in the FT H2H blend. H1 calls it at line 36781, requires the returned arrays and then calls `getH2HWeight()` before `bbH2HBlend()` at lines 36840–36849. H2 calls it at line 37534, uses the returned arrays to calculate H2H means, obtains an H2H weight at line 37544, and blends the projections at lines 37545–37547. The incomplete rows are therefore not merely displayed or stored as diagnostics; they can change all three projections.
    * Proof: Executed the actual extracted production `getMassacreH2HSeries()`, `getH2HWeight()`, `bbH2HRampShare()` and `bbH2HBlend()` functions in Node. The test used three prior-dated rows for the same exact team pair, with the selected league and `__bbH2HScopeVerified` flags set, so the three-row sample cleared the production H2H weight minimum. The upstream date, team-pair, temporal-decay and market-volatility providers were stubbed with deterministic valid values; the market-volatility limit was 20 and the temporal weights were 1.

      With three FT rows having `scoreA` equal to `null`, blank, and `null`, and `scoreB` equal to 90, the actual function returned `A: [0,0,0]`, `B: [90,90,90]`, and `competitionVerified: true`. The actual H2H weighting helper returned `0.0347161951`; blending Team A's baseline of 50 against the false H2H average of 0 changed the projection to `48.2641902447`.

      With three H1 rows having `h1A` equal to `null`, blank, and `null`, and `h1B` equal to 42, the same production path returned `A: [0,0,0]`, `B: [42,42,42]`, and `competitionVerified: true`. The same valid weight moved a baseline H1 projection of 50 to `48.2641902447`.

      With three H2 rows whose Team A quarter arrays were `[25,25,null,50]`, `[25,25,"",50]`, and `[25,25,null,50]`, with Team A FT score 100 and valid Team B quarters `[22,22,24,22]` and FT score 90, the actual function returned `A: [50,50,50]`, `B: [46,46,46]`, and `competitionVerified: true`. The null/blank Q3 values had been converted to zero; the remaining quarter values happened to sum to the full-game score, so the sum guard did not reject them.

      I then changed the extracted function to validate each raw score with `bbStrictFinite()` before numeric conversion, use the validated numeric values for the market selection, and map invalid quarter values to `NaN`. The same three reproductions then returned empty A/B arrays, `competitionVerified: false`, and zero H2H weight for FT, H1 and H2. The explicit numeric zero path remains accepted by `bbStrictFinite(0)`; numeric strings remain accepted by the existing strict numeric helper.
    * Damage to the engine: Incomplete historical feed rows can masquerade as real zero-scoring games. The false zeros lower H2H averages, affect divergence and H2H weights, and can move full-game, first-half and second-half score projections. Because the output still marks the sample competition-verified and reaches the minimum meeting count, the engine can apply the fabricated history instead of falling back or declining the H2H adjustment.
    * Permanent fix: Validate every raw market score before coercion and use only the validated values throughout the function. Replace the score/period conversions at lines 37287–37290 with:
      ```javascript
      const _scoreAForH2 = bbStrictFinite(g.scoreA) ? Number(g.scoreA) : NaN;
      const _scoreBForH2 = bbStrictFinite(g.scoreB) ? Number(g.scoreB) : NaN;
      const _h1AForH2 = bbStrictFinite(g.h1A) ? Number(g.h1A) : NaN;
      const _h1BForH2 = bbStrictFinite(g.h1B) ? Number(g.h1B) : NaN;
      const _qaForH2 = Array.isArray(g.qA) ? g.qA.slice(0, 4).map(function (v) { return bbStrictFinite(v) ? Number(v) : NaN; }) : [];
      const _qbForH2 = Array.isArray(g.qB) ? g.qB.slice(0, 4).map(function (v) { return bbStrictFinite(v) ? Number(v) : NaN; }) : [];
      ```
      In the FT `valueA/valueB` branches use `_scoreAForH2/_scoreBForH2`; in the H1 branches use `_h1AForH2/_h1BForH2`. Keep the H2 branch using `_h2AForH2/_h2BForH2`, which are derived only after all four strict quarter values and the FT reconciliation pass. Replace the final converted-value validation with:
      ```javascript
      const _okA = bbStrictFinite(valueA) && Number(valueA) >= 0;
      const _okB = bbStrictFinite(valueB) && Number(valueB) >= 0;
      if (_okA && _okB) {
        rawA.push(Number(valueA));
        rawB.push(Number(valueB));
        decayWeights.push({ ms: bbParseEventTimeMs(g.date) });
      }
      ```
      Test FT, H1 and H2 with `null`, `undefined`, empty string, whitespace, booleans, numeric zero and valid numeric strings on either team side. Missing or malformed scores must not increase the H2H sample count or satisfy `competitionVerified`; genuine zero and valid numeric strings must remain accepted. For H2, independently omit each of Q1–Q4 on both teams and make the other three periods sum to the supplied FT score; every incomplete quarter set must remain unavailable. Then run the FT, H1 and H2 projection callers to confirm that incomplete rows cannot receive a positive H2H weight.
    * Improvement after the fix: Competition verification and score completeness will no longer be conflated. Only present, valid, complete score observations will enter FT/H1/H2 H2H series, so missing periods cannot silently become zeros or change projections and market edges.

Issue 61 :
1. [High] [INCORRECT FORMULA] Edge Lab Kelly sizing compares unconditional model win probability with a push-excluded grade win rate

    * Location: `BB.txt`, `bbSignalOutcomeProbabilities()`, lines 834–849; engine probability assignment at lines 40400–40404 and conditional probability assignment at line 40642; tracked payload probability fields at lines 38137–38142; Edge Lab `tally()`, lines 52702–52716; `gradeRates()`, lines 53363–53366; `estimate()`, lines 53368–53377; `kellyStake()`, lines 53379–53382; `stakes()` and stake renderer, lines 53384–53385 and 53403–53419.
    * Why it's an issue: The engine's `winProbability` is an unconditional outcome probability when a market can push. `bbSignalOutcomeProbabilities()` explicitly returns separate `win`, `push` and `loss` probabilities for whole-number lines, and the live engine writes `outcome.win` into `p.winProbability` and `outcome.push` into `p.pushProbability`. The engine separately calculates `p.decisiveWinProbability` from those two fields at line 40642, and `buildTrackedPickPayload()` preserves that conditional value at lines 38140–38142.

      The Edge Lab's grade posterior is conditional on a decisive result: `tally()` sets `t.dec = t.w + t.l` at line 52709, excluding pushes, and `gradeRates()` sends that decisive denominator to `estimate()` as `r.n`. But `estimate()` takes the unconditioned probability directly:
      ```javascript
      var pg = (r.w + K * prior) / (r.n + K), model = num(p.winProbability), pm = model != null && model > 0.3 && model < 0.95 ? model : null;
      ```
      It then compares that unconditional `model` with the push-excluded grade probability `pg` using `Math.min(pm, pg)`. Those quantities are on different denominators. `kellyStake()` treats the chosen `e.p` as the probability of winning conditional on the bet being decided:
      ```javascript
      var b = e.odds - 1, f = (b * e.p - (1 - e.p)) / b;
      ```
      For a push-capable market, the proper Kelly probability is `winProbability / (1 - pushProbability)`, equivalently the engine's already-produced `decisiveWinProbability`. A push refunds the stake and contributes zero log return, so the optimal fraction uses the conditional win/loss probability among decisive outcomes. The same Edge Lab module already uses `bbConditionalWinProbability()` in its `strength()` helper at lines 43169–43172, but the stake estimator omits that conversion.
    * Proof: Executed the actual extracted production `num()`, `gradeOf()`, `estimate()`, `kellyStake()` and `tally()` functions in Node. The test pick was a whole-number line with `winProbability = 0.50`, `pushProbability = 0.10`, decimal odds `2.00`, and grade B. The decisive historical grade sample contained 18 wins and 12 losses; the grade posterior used by the actual estimator was `(18 + 30 × 0.5238) / (30 + 30) = 0.5619`. The actual `tally()` test also confirmed that a row set containing 2 wins, 1 loss and 1 push produces `dec = 3`, not 4.

      The actual current `estimate()` returned `pm = 0.50`, `pg = 0.5619`, and selected `p = 0.50`. The actual `kellyStake()` then returned `f = 0` and `stake = 0` for quarter-Kelly, bankroll 1,000 and a 2% per-pick cap. Applying the correct conditional probability, `0.50 / (1 - 0.10) = 0.5555556`, to the same extracted helpers returned `p = 0.5555556`, `f = 0.1111111`, and a capped stake of 20.00. The corrected estimator therefore preserved the lower-of-model-and-grade rule while comparing like-for-like conditional probabilities.
    * Damage to the engine: Whole-number lines with nonzero push probability can have their conditional win chance understated in the Edge Lab's suggested-stake panel. The Kelly fraction can be reduced to zero or materially below the correct value, causing the user to skip a positive-edge bet or allocate the wrong amount. This is a live stake calculation, not just an analytics display: `stakes()` applies `estimate()` and `kellyStake()` to the pending tracked picks, and `renderStake()` displays the resulting win chance and dollar stake.
    * Permanent fix: Make the estimator use the stored decisive probability first, with a guarded calculation from the unconditional win and push probabilities when the stored field is unavailable. Replace the model/probability declaration at line 53370 with:
      ```javascript
      var pg = (r.w + K * prior) / (r.n + K), model = num(p.decisiveWinProbability);
      if (model == null) {
        var win = num(p.winProbability), push = num(p.pushProbability);
        model = win != null && push != null && push >= 0 && push < 1 ? win / (1 - push) : null;
      }
      var pm = model != null && model > 0.3 && model < 0.95 ? model : null;
      ```
      Keep `kellyStake()` operating on the decisive probability and keep `gradeRates()`'s decisive denominator. Test a half-point line with push 0, integer lines with push values across 0–0.5, missing/invalid push probability, stored `decisiveWinProbability`, and a case where the model conditional probability is above and below the grade posterior. The estimator must never compare an unconditional win probability against a push-excluded grade rate; a missing conditional probability must fall back to the grade posterior rather than the raw unconditional value.
    * Improvement after the fix: Model and grade probabilities will use the same decisive-outcome denominator. Kelly sizing will properly account for the stake refund on pushes and will no longer systematically understate the win chance and recommended stake on integer-line markets.

Issue 62 :
1. [Medium] [CONFIRMED BUG] Edge Lab accepts impossible fallback decimal odds and feeds them into the Kelly divisor

    * Location: `BB.txt`, Edge Lab `loadS()`, lines 53155–53160; fallback odds input in `renderStake()`, line 53414; save handler `afterStake()`, lines 53422–53428; `estimate()`, lines 53368–53377, especially lines 53371–53376; `kellyStake()`, lines 53379–53382.
    * Why it's an issue: Captured market odds and closing odds are validated to be greater than 1.01 and less than 15 in `estimate()`. The fallback setting does not get the same validation. `loadS()` accepts any finite numeric setting, including `defaultOdds = 0.5`, and `afterStake()` saves any positive value:
      ```javascript
      Object.keys(v).forEach(function (k) { if (v[k] != null && v[k] > 0) s[k] = v[k]; });
      ```
      If no valid captured or closing price is available, `estimate()` assigns the setting without checking the decimal-odds domain:
      ```javascript
      if (cl > 1.01 && cl < 15) { odds = cl; src = "closing price"; } else odds = s.defaultOdds;
      ```
      `kellyStake()` then calculates `b = odds - 1` and divides by `b`. Decimal odds must be greater than 1; when the fallback is 0.5, `b` is negative and the Kelly expression can produce an impossible fraction greater than 1, resulting in a large positive stake instead of rejecting the invalid price.
    * Proof: Executed the actual extracted production `num()`, `loadS()`, `estimate()` and `kellyStake()` functions in Node. With a stored setting of `{"defaultOdds":0.5}`, the actual `loadS()` returned `defaultOdds: 0.5` rather than the configured default 1.9. With no captured or closing price, a valid model input, grade B posterior `pg = 0.5619`, bankroll 1,000, Kelly fraction 1 and max-per-pick setting 100%, the actual `estimate()` returned `odds = 0.5`; the actual `kellyStake()` returned `f = 1.4381` and `stake = 1000`. The UI's save handler accepts the same value because it checks only `v[k] > 0`. I then applied the odds-domain guard to the extracted `loadS()` function: the same stored 0.5 value loaded as the configured default 1.9. The captured-price and closing-price validation already uses the same `1.01 < odds < 15` boundary.
    * Damage to the engine: A malformed or mistyped fallback setting can make a mathematically invalid price look like an extraordinary betting edge. The stake tab can recommend staking the entire bankroll on a pick without a valid decimal price, and the size can be amplified by the user's allowed Kelly and per-pick settings. The invalid value can persist across sessions because the settings loader accepts it again.
    * Permanent fix: Apply one decimal-odds validator consistently when loading, saving and consuming the fallback. Add this helper inside the Edge Lab module:
      ```javascript
      function validDecimalOdds(v) {
        var n = num(v);
        return n != null && n > 1.01 && n < 15 ? n : null;
      }
      ```
      In `loadS()`, replace the generic numeric-setting assignment with a special case for `defaultOdds` that loads `validDecimalOdds(o.defaultOdds)` or `DEF.defaultOdds` when invalid. In `afterStake()`, save `defaultOdds` only when `validDecimalOdds(v.defaultOdds) != null`; keep the other positive-setting rules unchanged. In `estimate()`, replace the final `odds = s.defaultOdds` fallback with `odds = validDecimalOdds(s.defaultOdds); if (odds == null) odds = DEF.defaultOdds;`. This also protects against malformed legacy storage or an unexpected in-memory setting. Test stored and form values of 0, 0.5, 1, 1.01, 1.02, 14.99, 15, blank and nonnumeric text. Invalid values must load/use 1.9 or be rejected on save; valid 1.02–14.99 values must remain intact; no Kelly result may be calculated with `odds <= 1.01` or `odds >= 15`.
    * Improvement after the fix: The stake calculator will only feed valid decimal prices into Kelly's `b = odds - 1` calculation. Corrupt or impossible fallback odds will revert to the configured 1.9 default instead of creating fictitious edges and oversized stake recommendations.
Issue 63 :
1. [Medium] [LIKELY BUG] Second-half H2H projection ignores provider-supplied H2 scores for two-period competitions

    * Location: `BB.txt`, `getMassacreH2HSeries()`, lines 37286–37316, specifically lines 37291–37297 and 37302–37310; live second-half caller `bbComputeSecondHalfProjection()`, lines 37534–37547; two-period provider extraction contract `bbNCAAExtractHalves()` regression assertion, line 32428; direct-H2 preservation in `bb710GateRowsFromGames()`, lines 1653–1659 and line 32424.

    * Why it's an issue: `getMassacreH2HSeries("h2", ...)` only constructs an H2 observation when the league has four regulation periods and the row contains four verified quarters whose sum reconciles to the final score:
      ```javascript
      var _h2AForH2 = NaN, _h2BForH2 = NaN;
      if (_regPeriodsH2H === 4 && _qaForH2.length === 4 && _qbForH2.length === 4 &&
          _qaForH2.every(function (v) { return Number.isFinite(v) && v >= 0; }) && _qbForH2.every(function (v) { return Number.isFinite(v) && v >= 0; }) &&
          Number.isFinite(_scoreAForH2) && Number.isFinite(_scoreBForH2) &&
          Math.abs(_qaForH2.reduce(function (a, b) { return a + b; }, 0) - _scoreAForH2) < 0.5 && Math.abs(_qbForH2.reduce(function (a, b) { return a + b; }, 0) - _scoreBForH2) < 0.5) {
        _h2AForH2 = _qaForH2[2] + _qaForH2[3]; _h2BForH2 = _qbForH2[2] + _qbForH2[3];
      }
      ```
      For a two-period competition, `_h2AForH2` and `_h2BForH2` remain `NaN` even when a historical H2 score is explicitly present as `g.h2A` and `g.h2B`. The later selector reads only those uninitialised variables:
      ```javascript
      : marketKey === "h2"
        ? (isTeamA ? _h2AForH2 : _h2BForH2)
      ```
      The sibling `bb710GateRowsFromGames()` explicitly supports the two-period data contract by using provider-supplied `g.h2A/g.h2B` when verified four-quarter data is unavailable. The source's own regression assertion states that two-period H2H rows preserve provider-supplied H2 scores without inferring FT minus H1 (line 32424), and `bbNCAAExtractHalves()` verifies that NCAA provider extraction returns separate H1 and H2 values (line 32428). The projection path does not honour that direct-H2 contract.

      The omission affects a live calculation: `bbComputeSecondHalfProjection()` calls `getMassacreH2HSeries("h2", ...)`, checks the returned H2 arrays against `BB_PROTECTED_EDGE_POLICY.h2h.minValid`, calculates the H2H means and weight, and blends those means into the Team A and Team B H2 projections at lines 37534–37547. Empty arrays therefore prevent a valid H2H adjustment from being applied.

      The `h2hGames` producer is not defined in this uploaded file. The direct H2 shape is supported by sibling code and self-tests, but the external producer must preserve `h2A/h2B` into `AppState.context.data.h2hGames` for this exact path to activate.

    * Proof: UNPROVEN as to the external producer of `AppState.context.data.h2hGames`; the uploaded source does not define that producer. Exact confirmation check: verify that the producer passes completed two-period historical meetings into `h2hGames` with `h2A` and `h2B` preserved as numeric scores, together with the event date, team IDs, selected league and competition-verification fields.

      Executed the actual extracted production `getMassacreH2HSeries()` in Node with three prior-dated, same-pair, competition-verified NCAA rows. Each row contained complete FT, H1 and explicit H2 values; the third row reversed the source Team A/Team B order to test orientation. The actual competition-format helper was represented as returning 2, matching the source's NCAA period contract, and the actual production minimum was used (`BB_H2H_MIN_MEETINGS = 2`).

      Actual current function output:
      ```json
      {
        "A": [],
        "B": [],
        "weights": null,
        "competitionVerified": false
      }
      ```

      I applied the proposed two-period branch to the extracted function and reran the same rows. Corrected output:
      ```json
      {
        "A": [40, 39, 38],
        "B": [35, 38, 36],
        "weights": [1, 1, 1],
        "competitionVerified": true
      }
      ```

      A row with `h2A: null` was excluded from the corrected H2 series; valid rows remained. A separate four-period fixture with complete Q1–Q4 inputs continued to return H2 as Q3+Q4 (`A: [50,50]`, `B: [46,46]`), showing the change did not replace the existing four-period calculation. The fix never infers H2 as FT minus H1.

    * Damage to the engine: When the supported H2H context contains explicit two-period H2 scores, the second-half projection silently drops all of those H2 observations. It cannot reach the configured H2H minimum and cannot apply a valid H2H weight, so the H2 projection and downstream total/edge calculations omit historical H2 evidence that is available for the same competition. If the upstream producer does not supply `h2hGames` at all, that is a separate contract/data-flow gap and must be verified at the producer boundary.

    * Permanent fix: Add a strict direct-score branch for two-period competitions before the existing four-period quarter branch. Replace the `if (_regPeriodsH2H === 4 ...` opening at line 37292 with:
      ```javascript
      if (_regPeriodsH2H === 2 &&
          bbStrictFinite(g.h2A) && bbStrictFinite(g.h2B) &&
          Number.isSafeInteger(Number(g.h2A)) && Number.isSafeInteger(Number(g.h2B)) &&
          Number(g.h2A) >= 0 && Number(g.h2B) >= 0) {
        _h2AForH2 = Number(g.h2A);
        _h2BForH2 = Number(g.h2B);
      } else if (_regPeriodsH2H === 4 && _qaForH2.length === 4 && _qbForH2.length === 4 &&
          _qaForH2.every(function (v) { return Number.isFinite(v) && v >= 0; }) && _qbForH2.every(function (v) { return Number.isFinite(v) && v >= 0; }) &&
          Number.isFinite(_scoreAForH2) && Number.isFinite(_scoreBForH2) &&
          Math.abs(_qaForH2.reduce(function (a, b) { return a + b; }, 0) - _scoreAForH2) < 0.5 && Math.abs(_qbForH2.reduce(function (a, b) { return a + b; }, 0) - _scoreBForH2) < 0.5) {
        _h2AForH2 = _qaForH2[2] + _qaForH2[3]; _h2BForH2 = _qbForH2[2] + _qbForH2[3];
      }
      ```
      Test both source-team orientations, valid numeric strings, genuine zero, missing/null/blank/boolean H2 values, negative scores, and non-integer values. Invalid direct scores must exclude only that meeting. Test NCAA men's and women's two-period competitions, and verify that four-period competitions still require complete reconciled Q1–Q4 scores. Never replace direct H2 with `FT − H1`, because an overtime-inclusive final score would contaminate the regulation H2 value. Also verify that the upstream context producer preserves the two direct H2 fields and the selected competition identity.

    * Improvement after the fix: The H2 projection will use verified, provider-supplied second-half scores for two-period competitions and keep the existing Q3+Q4 derivation for four-period competitions. Valid NCAA H2H rows will no longer be discarded solely because the competition has two regulation periods, while incomplete and unverified H2 data will remain excluded.

Issue 64 :
1. [Medium] [INCORRECT FORMULA] Engine Health Brier score compares unconditional win mass with decisive win/loss outcomes

    * Location: `BB.txt`, settlement accuracy-log writer, lines 31253–31282, especially 31267–31281; calibration metric aggregation, lines 31291–31304 and 31319–31380; consumer `updateEnginePerformanceScore()`, lines 15545–15577; reference implementation `calculateCalibrationMetrics()`, lines 15451–15476; tracked probability persistence, lines 38136–38144.

    * Why it's an issue: The live prediction stores three separate outcome probabilities: unconditional `winProbability`, `pushProbability` and `lossProbability`. For integer-line markets, `winProbability` is only the mass of the win outcome, not the win probability conditional on the match being decisive. The payload also retains `decisiveWinProbability`, but the settlement logger ignores both that field and `pushProbability` when it calculates Brier contribution:
      ```javascript
      const _outcome = _result === "win" ? 1 : _result === "loss" ? 0 : 0.5;
      const _wp = bbStrictFinite(p.winProbability) ? Number(p.winProbability) : null;
      ...
      brierContrib: _wp !== null ? Math.pow(_wp - _outcome, 2) : null,
      ```
      The principal Engine Health consumer then filters the accuracy log to only `win` and `loss` rows before averaging those Brier contributions:
      ```javascript
      const decisive = log.filter((e) => e.result === "win" || e.result === "loss").slice(-100);
      const withProb = decisive.filter((e) => e.brierContrib !== null && bbStrictFinite(e.brierContrib));
      ```
      This means the outcome is conditional on the event being decisive, but the prediction remains unconditional. The correct probability for that selected statistic is `winProbability / (1 - pushProbability)`, equivalently `bbConditionalWinProbability(winProbability, pushProbability)`. The code already implements this distinction in the sibling `calculateCalibrationMetrics()` helper: it filters to win/loss observations and computes `pWin / (pWin + pLoss)` before Brier/ECE. The settlement log does not follow that formula. The same log's global/per-league calibration aggregation also includes push rows in its Brier denominator with a synthetic 0.5 target, while its ECE bins count a push as outcome 0, so those displayed Brier and ECE values are not based on one consistent outcome definition.

      This path is reachable: settled picks contain the raw win and push probabilities, the settlement refresh appends the accuracy rows, the refresh immediately calls `updateEnginePerformanceScore()`, and the Engine Health view calls that same performance-score consumer again. The score's Brier component contributes 40% of the displayed engine performance score whenever enough rows have probabilities.

    * Proof: Executed the actual extracted production `bbConditionalWinProbability()` and `calculateCalibrationMetrics()` functions in Node, then compared the result with the exact Brier expression used by the settlement logger at line 31281.

      Test input: a whole-number-line prediction with `winProbability = 0.40`, `pushProbability = 0.20`, `lossProbability = 0.40`, followed by one settled win and one settled loss.

      ```json
      {
        "conditionalWinProbability": 0.5,
        "currentLoggedBrier": {
          "win": 0.36,
          "loss": 0.16,
          "mean": 0.26
        },
        "correctDecisiveBrier": {
          "win": 0.25,
          "loss": 0.25,
          "mean": 0.25
        },
        "actualCalculateCalibrationMetrics": {
          "brier": 0.25,
          "ece": 0,
          "count": 2
        }
      }
      ```
      The difference disappears on a no-push line (`pushProbability = 0`), confirming that the defect is specifically the missing push conditioning rather than an arithmetic or floating-point discrepancy. The reproduction used the actual extracted helper functions; the two logged contributions were calculated with the exact production expression.

    * Damage to the engine: The Engine Health performance score and its Brier display can overstate or understate probability quality on push-capable lines. The direction of error depends on whether the settled outcome was a win or loss: the example over-penalizes a win and under-penalizes a loss. Since the score weights Brier at 40%, this can change the displayed engine-health percentage, distort comparisons between model runs, and make the probability system appear better or worse than its actual decisive-outcome calibration. The global and per-league Brier/ECE values can also disagree with the dedicated market-calibration helper.

    * Permanent fix: Store and score the conditional win probability for decisive outcomes, and exclude pushes from this binary decisive-outcome Brier/ECE calculation. Preserve the unconditional win and push masses as separate audit fields. Mark the new log schema so legacy rows—which did not store push probability and cannot be reconstructed reliably—are retained as history but excluded from the new calibration metrics. In the settlement row creation, replace the current `_wp`/`brierContrib` construction with:
      ```javascript
      const _rawWinProb = bbStrictFinite(p.winProbability) ? Number(p.winProbability) : null;
      const _pushProb = bbStrictFinite(p.pushProbability) && Number(p.pushProbability) >= 0 && Number(p.pushProbability) < 1
        ? Number(p.pushProbability) : null;
      const _decisiveResult = _result === "win" || _result === "loss";
      const _decisiveWinProb = _decisiveResult && _rawWinProb !== null && _pushProb !== null
        ? bbConditionalWinProbability(_rawWinProb, _pushProb) : null;
      _log.push({
        ts: new Date().toISOString(), league: p.league || "", market: p.marketKey || "",
        side: p.side || "", proj: _proj, actual: _actual,
        line: Number(p.lineAtPick || p.line || 0), error: _actual - _proj,
        result: _result, grade: bbNormalizeGradeLabel(p.confidenceGrade || p.confidence || ""),
        winProb: _decisiveWinProb,
        unconditionalWinProb: _rawWinProb,
        pushProb: _pushProb,
        probabilityScope: "decisive_conditional_v1",
        brierContrib: _decisiveWinProb !== null
          ? Math.pow(_decisiveWinProb - (_result === "win" ? 1 : 0), 2) : null,
        edgePct: bbStrictFinite(p.edgePct) ? Number(p.edgePct) : null
      });
      ```
      In the global and per-league metric builders, require `probabilityScope === "decisive_conditional_v1"` in addition to finite `brierContrib` when forming `_bEntries` and `_byLeague`; the existing `winProb`/`result` bins will then be conditional and contain only decisive outcomes. In `updateEnginePerformanceScore()`, make `withProb` require the same `probabilityScope` so old rows are not mixed into the new Brier denominator. Do not delete legacy accuracy history; it must simply be excluded from the recalculated Brier/ECE until enough correctly scoped rows exist. Test integer-line pushes with nonzero push mass, half-point lines with zero push mass, missing/invalid push probability, wins, losses and pushes. A push must have `winProb = null` and `brierContrib = null`; a decisive whole-number-line result must use `win/(1-push)`; half-point lines must retain their original win probability. Confirm the Engine Health badge falls back to its win-rate component until at least ten valid scoped observations exist and then uses only the corrected Brier rows.

    * Improvement after the fix: Engine Health will compare like with like: conditional win probabilities against decisive win/loss outcomes. Pushes will no longer distort a binary calibration score, old unqualified log rows will not contaminate the corrected sample, and the displayed Brier/ECE/performance score will agree with the engine's dedicated conditional calibration helper.
