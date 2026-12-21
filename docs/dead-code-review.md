# Basketball — review of the 103 DEAD CODE items (GODFATHER X audit)

Dead code is code that is still in the engine but never runs, or runs and its result is never used. **Owner decision (20 Dec 2026): the 98 DELETE items and #53 were deleted; #134 was wired (Auto Parlay now ranks with the settled track record); #92, #93 and #117 were kept for the advanced-stats work and deleted there on 21 Dec 2026: the advanced stats now run through the existing box-score pipeline (which already enforces the prediction cutoff) and the evidence engine's "advanced" experiment, so these helpers and the four pace-clamp settings, advancedBlendWeight and advBetaOffense/advBetaDefense (never read) had no use left.**

How to read each entry: **what it is / why it's dead** in plain words, then my **recommendation**:
- **DELETE**: it serves a feature you removed or replaced, or it never worked. Deleting changes no pick, grade or booking (the audit checked each one), and a few deletions make the engine faster.
- **FIX & WIRE**: it holds a useful idea that was disconnected. Wiring it back could improve results.
- **KEEP → reuse in advanced-stats work**: building blocks for pace and offensive/defensive ratings. They stay until the advanced-stats work, which either uses or deletes them.

## Summary

- **DELETE** (98): #9, #12, #13, #16, #17, #20, #21, #24, #26, #28, #29, #30, #31, #32, #33, #34, #37, #38, #39, #40, #41, #42, #43, #44, #45, #47, #48, #49, #52, #54, #55, #56, #57, #58, #59, #60, #63, #64, #65, #66, #67, #69, #70, #73, #75, #76, #77, #80, #81, #82, #83, #84, #85, #96, #97, #98, #99, #100, #101, #102, #105, #107, #108, #109, #112, #114, #115, #118, #119, #120, #122, #123, #124, #125, #126, #127, #132, #133, #135, #136, #137, #139, #140, #141, #142, #143, #145, #146, #148, #150, #152, #153, #158, #159, #162, #172, #174, #175
- **FIX & WIRE or DELETE** (1): #53
- **KEEP → reuse in advanced-stats work** (3): #92, #93, #117
- **FIX & WIRE** (1): #134

Items that make the engine faster once deleted (they do work on every run, fetch or render): #21, #33, #53, #66, #107, #124, #143, #150 and #172.

## Every item

### #9 — Full re-settle contains a handicap cover branch that can never run, which suggests handicap picks are graded from the score there when they are not

*Where:* index.html, settleTrackedPickManualFull, lines 44480-44497

In the 'edit a settled pick' path there is a second handicap-grading rule that can never run (only Winner picks enter that block). Handicap picks are graded elsewhere. Keeping it only misleads anyone reading the settlement code.

**Recommendation: DELETE**

### #12 — Build tag BB_FETCH_BUILD is defined but never read anywhere

*Where:* index.html, global BB_FETCH_BUILD, line 175

A build-name text (BB_FETCH_BUILD) that nothing reads. It is a label from 4 Dec that has gone stale.

**Recommendation: DELETE**

### #13 — The start-up reload guard (lock #100) guards an automatic reload that no longer exists; its two flags only decide whether one console warning prints

*Where:* index.html, bbDurableInstall hydrate, session reload guard (lock #100), lines 846-871

Flags that once stopped the page from reloading itself twice after a restore. The automatic reload was removed (your Safari self-reload fix), so the flags now only decide whether one console message prints. Keep the message, drop the flags.

**Recommendation: DELETE**

### #16 — Unused variable p in the full-backup restore

*Where:* index.html, restoreFromInput, first step of the full-backup restore chain, lines 1472-1500

One unused line (var p = Promise.resolve()) inside the full-backup restore.

**Recommendation: DELETE**

### #17 — Always-true condition want >= 0 in the check that waits for restored learner runs

*Where:* index.html, drainMainLedger, check and its count callback, lines 1264-1265, 1288

A check 'want >= 0' that is always true because the line above already returned when want is 0. Pure tidy-up.

**Recommendation: DELETE**

### #20 — bbFirstHalfFromScore (lock #56) has had no engine caller since the clean-up commit 3bc82f7; only its own self-test calls it

*Where:* index.html, bbFirstHalfFromScore (lock #56), lines 1866-1879; index.html, bbRunSelfTests, first-half structure test, line 78451

bbFirstHalfFromScore worked out a team's first-half points from a score. Its only engine user was the SofaScore paste path you had deleted; only its own self-test calls it now. First halves are read from Sportradar/ESPN by other functions.

**Recommendation: DELETE**

### #21 — After decision D13 (lock #250) bbSignalModelParams still reads, parses and versions the learned signal fits on every call, and blends them with weight

*Where:* index.html, bbSignalLearnedAt and bbSignalModelParams (locks #60 and #250), lines 2089-2112, 2113-2137, 2159-2160, 2164

Every time a market is priced, the engine still reads and parses the old learned signal fits from storage and blends them with weight 0. Your D13 decision fixed live spreads to the league defaults, so this work changes nothing. Deleting it makes pricing a little faster; the numbers stay identical.

**Recommendation: DELETE**

### #24 — BB_OT_ALLOWANCE and bbOtCloseness have no engine reader: bbOtAllowance returns 0 for the regulation-only design, and only a math-test assertion and on

*Where:* index.html, BB_OT_ALLOWANCE, bbOtCloseness and bbOtAllowance, the math test in __BB_RUN_MATH_TESTS__ and the regulation-only test in bbRunSelfTests, lines 2634-2657, 48892, 77925-77927

An overtime-points table where every value is 0, plus a stub. The engine is regulation-only by your design, and bbOtAllowance (which stays) already returns 0. Only two tests look at the table.

**Recommendation: DELETE**

### #26 — The settlement hook window.bbAfterPickSettled has never been called: no code in the repository calls it, so godOnSettlement never runs on a settlement

*Where:* index.html, bbGodAutonomyInstall: godOnSettlement, the onSettlement member of window.bbGodAutonomy and the bbAfterPickSettled wrapper, lines 2783-2798, 2811, 2824-2832

A 'settlement observed' hook for the GOD autonomy that nothing ever calls. The GOD background tick already runs every 120 seconds, so the learning it was meant to trigger already happens. Wiring it would add nothing.

**Recommendation: DELETE**

### #28 — bb710H2HUnavailable builds an H2H SUPPORT_ONLY verdict but nothing in the repository calls it, and no version of index.html in the history ever did

*Where:* index.html, bb710H2HUnavailable, lines 2977-2990

bb710H2HUnavailable builds an H2H 'support only' verdict that no code has ever called in any version. The live H2H paths build their own 'unavailable' verdict.

**Recommendation: DELETE**

### #29 — BB_710_DEFAULTS copies the BB_710 settings at load, but nothing reads the copy since the self-test that restored BB_710 from it was removed

*Where:* index.html, BB_710_DEFAULTS, line 2991

BB_710_DEFAULTS copies the H2H settings at load so an old self-test could restore them. That test is gone.

**Recommendation: DELETE**

### #30 — bb710H2HIdentityFailureDetail has had no caller since 2026-11-27, so the NCAA team-identity failure reason that bb710H2HTeamIds writes to window.__bbN

*Where:* index.html, bb710H2HTeamIds and bb710H2HIdentityFailureDetail, lines 3141, 3143, 3184, 3210-3213

Writes the reason an NCAA team ID failed to match into a global, and a formatter for that message. Nobody reads either. When IDs don't match, H2H is simply treated as unavailable and the prediction runs normally.

**Recommendation: DELETE**

### #31 — bb710EvaluateRecentForm, bb710BuildRecentFormComponents and bb710ResolveComponentLines have had no production caller since Reverse Intelligence was re

*Where:* index.html, bb710BuildRecentFormComponents (lock #17), bb710ResolveComponentLines and bb710EvaluateRecentForm, lines 3446-3695; math-test block lines 49607-49647; math-test assertion line 49710

About 250 lines of the old Recent Form / Reverse Intelligence evaluator (did the last 5 games beat each line?). You had Reverse Intelligence removed, and its result was diagnostic-only and never vetoed a pick.

**Recommendation: DELETE**

### #32 — bb710ScoreQuarters has had no caller since the SofaScore H2H paste section was deleted on 2026-12-16

*Where:* index.html, bb710ScoreQuarters, lines 3825-3837

bb710ScoreQuarters read four quarter scores from a SofaScore paste. The paste section was deleted on your order. Live H2H quarters come from a different, checked function.

**Recommendation: DELETE**

### #33 — For every winner and handicap pick, bb710EvaluateMargin builds both teams' Last-10 margin series and a full H2H margin verdict that bb710ApplyGate nev

*Where:* index.html, bb710MarginSeries lines 4050-4109, bb710EvaluateMargin lines 4186-4206, bbQxCurSeasonType lines 8019-8029; reader bb710ApplyGate lines 4513-4515

For every Winner/Handicap pick the engine builds both teams' Last-10 margin lists and a full H2H margin verdict, then throws them away; the gate only uses the side and the line. Deleting the waste makes Winner/Handicap predictions faster, and picks stay the same.

**Recommendation: DELETE**

### #34 — The recent-form branch of bb710MarginQualification (h2h false) has been unreachable since 2026-11-27: every caller passes true

*Where:* index.html, bb710MarginQualification, lines 4340-4365; callers lines 4199, 4540 and 4566

The 'recent form' branch of the margin check (h2h=false). Every caller passes h2h=true, so it has been unreachable since 27 Nov.

**Recommendation: DELETE**

### #37 — bbStoreIngest, bbStoreSave and three helpers have had no caller since the SofaScore paths were deleted on 2026-12-16, so the team store's 12,000-game 

*Where:* index.html, bbStoreSave lines 5211-5260, bbIsFriendlyEvent, bbFriendlyLeagueSelected, bbP3StoreRecordSignature and bbStoreIngest lines 5355-5488

The SofaScore team-store loader (bbStoreIngest/bbStoreSave + 3 helpers, 184 lines). SofaScore is gone; the store is now filled by Sportradar/ESPN. Fix #14 (applied) gives the live store its 6,000/12,000-game cap, which was the useful part of this code.

**Recommendation: DELETE**

### #38 — bbAdjustTeamStats and the three season-average helpers only it uses have had no caller since the SofaScore team-events path was deleted on 2026-12-16

*Where:* index.html, bbTeamSeasonAvg, bbLeagueSeasonAvg and bbPrevSeasonKey lines 5831-5890, BB_TEAM_CONTEXT_CONFIG and BB_LIST_MAP lines 5891-5904, bbAdjustTeamStats lines 5905-6029

bbAdjustTeamStats: an opponent-strength adjustment of a team's FT/1H scoring lists, plus an early-season blend. It was only reached through the deleted SofaScore team path. The live engine already adjusts for opponent strength in bbOpponentAdjustedPeriodValue (kept), so wiring this in would apply the adjustment twice.

**Recommendation: DELETE**

### #39 — bbH2HExpected, which only throws, and bbWithinThisOrLastSeason have had no caller since October 2026

*Where:* index.html, bbH2HExpected lines 6035-6037, bbWithinThisOrLastSeason lines 6043-6058

bbH2HExpected (it only throws an error telling you to use bbH2HBlend) and a 'this or last season' date filter. No caller since October.

**Recommendation: DELETE**

### #40 — bbSportyCompact has never had a caller in any version of index.html since it was added on 2026-10-12

*Where:* index.html, bbSportyCompact lines 6227-6229

bbSportyCompact joins team-name words for SportyBet matching. It has never been called in any version; the real matcher builds the same strings inline.

**Recommendation: DELETE**

### #41 — The inputs-JSON paste handler, its two helpers and the status writer only it calls have had no caller since the paste box was removed on 2026-10-10

*Where:* index.html, bbLooksLikeInputsJson and bbApplyInputsJson lines 6059-6104, bbMarketStatus lines 7808-7818, bbHandleInputsPaste lines 7911-7927

The 'paste inputs JSON' box handler and three helpers (74 lines). The paste box was removed on 10 Oct.

**Recommendation: DELETE**

### #42 — After the mid-range rule returns for every untyped line, 95 lines of bbSportyPickLine (price balance, Cloudbet main line, first listed line, anchor an

*Where:* index.html, bbSportyPickLine lines 6584-6732; owner note line 6583; the unreachable code is lines 6613 and 6624-6718 and contains the markers [AUDIT-LOCKED #221] (line 6649) and [AUDIT-LOCKED #211] (line 6689)

About 95 lines inside the SportyBet line picker (price balance, Cloudbet main line, first listed line) that can never run, because your mid-range-line rule (lock #222) returns first. Your rule stays exactly as it is.

**Recommendation: DELETE**

### #43 — BB_SPORTY_LEGACY_FALLBACK is set to true but no code has read it since 2026-12-05, so it switches nothing

*Where:* index.html, BB_SPORTY_LEGACY_FALLBACK line 7221 and the comment that opens line 7222

BB_SPORTY_LEGACY_FALLBACK = true looks like a switch but nothing has read it since 5 Dec, so it switches nothing.

**Recommendation: DELETE**

### #44 — bbIsAutoLeague has had no caller since 2026-12-06

*Where:* index.html, bbIsAutoLeague lines 7798-7804

bbIsAutoLeague: a wrapper with no caller since 6 Dec.

**Recommendation: DELETE**

### #45 — The half-game path of bbQxTeamGames (allowHalves, bbQxHalfGame and bbQxRec2) has had no caller that enables it since 2026-12-04

*Where:* index.html, bbQxRec2 lines 7972-7989, bbQxHalfGame lines 7990-8004, bbQxTeamGames line 8062 (the allowHalves parameter) and line 8070

A 'use half scores when quarter scores are missing' fallback for quarter markets. No caller enables it, and the audit notes it would give wrong quarter shares if switched on.

**Recommendation: DELETE**

### #47 — bbUnifiedSimNum has never had a caller in any version of index.html since it was added on 2026-11-21

*Where:* index.html, bbUnifiedSimNum lines 8793-8796

bbUnifiedSimNum: a 4-line number helper that has never been called.

**Recommendation: DELETE**

### #48 — bbBuildUnifiedFullMarketSimulation reads h1SplitA and h1SplitB and never uses them

*Where:* index.html, bbBuildUnifiedFullMarketSimulation lines 9212-9213

The simulation reads two first-half split parameters (h1SplitA/B) and never uses them. The simulation already uses the right first-half spreads from another line.

**Recommendation: DELETE**

### #49 — The independent-halves branch of the unified simulation cannot run: lock I24 fixed independentHalfMarkets to false and left the branch in place

*Where:* index.html, bbBuildUnifiedFullMarketSimulation lines 9245-9259, in the area of [AUDIT-LOCKED I24] (declaration line 9003)

An 'independent halves' simulation branch. Lock I24 fixed the switch permanently to false, so the branch can never run.

**Recommendation: DELETE**

### #52 — The engine stylesheet holds four empty media blocks and three selector names that no element ever carries

*Where:* index.html, <style id="bb-engine-css"> lines 11215-13212: empty media blocks at lines 11276-11277, 12238-12239, 12405-12406 and 12435-12436; selector .theme-toggle at line 11373; selectors .tracker-report-table and .trac

Four empty CSS @media blocks and three CSS class names no element uses.

**Recommendation: DELETE**

### #53 — The "Quality and pace" section can never be shown, yet every fetch runs the pace audit and writes its report into it

*Where:* index.html, section v24CardSection lines 13691-13705; window.bbPaceAuditRender lines 37460-37478; resetCardExtrasOnMatchChange lines 54418-54421; renderQualityPaceCard lines 54423-54432; calls at lines 63913, 64162, 6891

The 'Quality and pace' card is permanently hidden (display:none !important), yet every fetch still runs the pace audit and writes a report into it. That is wasted work on every fetch. My pick: DELETE it, because pace now lives in the advanced-stats plan below. If you want to SEE the pace audit, the alternative is to un-hide it on the debug page.

**Recommendation: FIX & WIRE or DELETE**

### #54 — Four hidden intel inputs (aFormIntel, bFormIntel, aHitIntel, bHitIntel) are written and read by nothing

*Where:* index.html, hidden block lines 14002-14005

Four hidden inputs (aFormIntel, bFormIntel, aHitIntel, bHitIntel) from a feature removed on 5 Oct. Nothing reads or writes them.

**Recommendation: DELETE**

### #55 — The PIN overlay keeps a local hash check and a local lockout that can never run, because the PIN hash is empty since the PIN moved to the Worker

*Where:* index.html, PIN overlay script lines 14207-14414: constants lines 14264-14265, _sha256Hex lines 14340-14345, local lockout read lines 14349-14360, local hash check lines 14384-14408; in the area of [AUDIT-LOCKED #209] (l

The lock screen still has a local PIN-hash check and a local wrong-try counter. The hash has been empty since the PIN moved to the Worker, so the check can never pass; and the stale local counter can hold back a real Worker try. This is the old 'PIN in the page' code. Deleting it matches what you asked for in issue 1: the PIN lives only in the secrets.

**Recommendation: DELETE**

### #56 — ssFinalFtPoints and bbSofaScoreRegulationQuarters lost their only caller, ssBuildTeamHistory, on 2026-12-16 and are never called

*Where:* index.html, ssFinalFtPoints lines 14636-14643; bbSofaScoreRegulationQuarters lines 14665-14680

Two SofaScore score readers whose only caller (ssBuildTeamHistory) was deleted with the SofaScore section on 16 Dec.

**Recommendation: DELETE**

### #57 — ssRenderPaceStatus has had no caller since it was added on 2026-12-08, and since 2026-12-16 the element and message it reads no longer exist

*Where:* index.html, ssRenderPaceStatus lines 15048-15056

ssRenderPaceStatus: a SofaScore status writer that was never called, not even when it was added. The element it writes to no longer exists.

**Recommendation: DELETE**

### #58 — ssApplyCompetitionLock, detectTournamentIdIntersection and getSofaUniqueTournamentIdForLeague are never called, so the fixture tournament id they fed 

*Where:* index.html, ssApplyCompetitionLock lines 15278-15315; detectTournamentIdIntersection lines 15316-15354; getSofaUniqueTournamentIdForLeague lines 15355-15363; reader getFixtureTournamentId lines 15062-15069

Three SofaScore competition-detection helpers (86 lines), never called.

**Recommendation: DELETE**

### #59 — updateTeamUIFromStats, its wrapper and detectPrimaryTournamentForEvents lost their callers when the SofaScore manual section was removed on 2026-12-16

*Where:* index.html, detectPrimaryTournamentForEvents lines 15364-15400; updateTeamUIFromStats lines 15408-15532; its wrapper lines 107214-107225

updateTeamUIFromStats + wrapper + tournament detector (175 lines): they copied a pasted SofaScore history into the input boxes. The SofaScore manual section was removed on 16 Dec.

**Recommendation: DELETE**

### #60 — Six Sofascore paste helpers, the paste timer object and an unreachable token fallback remain after the SofaScore manual section was removed

*Where:* index.html, FULL_KEY_TOKEN_OVERRIDES lines 17086-17093 and its read at line 17301; ssEventCompetitionId lines 17122-17124; ssPasteMatchesSelectedLeague lines 17351-17391; ssFilterEventsToSelectedLeague lines 17392-17405;

Six more SofaScore paste helpers, a paste-timer object and a token table that is built at every start and never read (126 lines).

**Recommendation: DELETE**

### #63 — getStoredTunerProposal and getTunerLastApplied are never called

*Where:* index.html, getStoredTunerProposal lines 18625-18631; getTunerLastApplied lines 18695-18709

Two tuner 'getter' functions with no caller since 10 Oct. The learner now handles tuning automatically.

**Recommendation: DELETE**

### #64 — Four Configs-panel Apply handlers, and the engine-constant apply path behind one of them, have had no button since the panel became read-only on 2026-

*Where:* index.html, window.applyTunerProposalFromUI lines 19128-19147; window.applyGridProposalFromUI lines 19148-19172; getStoredConstantProposal lines 19173-19187; applyEngineConstantProposal lines 19188-19214; window.applyCon

Four 'Apply' handlers of the old Configs panel (tuner, grid, engine constant, confidence model) plus the constant-apply path: 160 lines. The Configs panel became read-only on 10 Oct and your learners now apply changes automatically, with a change log. No button can call these.

**Recommendation: DELETE**

### #65 — storePhase2Proposal has never been called in any version, so no recency-weight proposal can ever be stored for the Apply path to find

*Where:* index.html, storePhase2Proposal lines 19242-19260; its export line 19313; reader path getStoredPhase2Proposal lines 19218-19241 and applyPhase2SimulatorProposalFromUI lines 19261-19311

storePhase2Proposal has never been called in any of the 453 versions, so the recency-weight 'Apply' path can never find a proposal.

**Recommendation: DELETE**

### #66 — calibrateEngineConstants re-scores five injury-boost values on every retrain, but its proposals and learned constants are never read

*Where:* index.html, TUNABLE_CONSTANTS_GRID lines 20225-20227; updateConstantCandidateScore lines 20289-20316; selectBestConstantValue lines 20317-20337 (lock #14 at line 20317); resetConstantCandidateScores lines 20338-20344; ca

After every retrain, calibrateEngineConstants re-runs the FT projection for every settled pick five times (one per injury-boost value) and saves a proposal that nothing ever reads. That is real CPU wasted on each retrain. Wiring it would mean letting a learner change the injury boost from a small sample, which is an overfit risk. Delete.

**Recommendation: DELETE**

### #67 — getConfigEvaluationState has had no caller since the Configs panel lost its buttons on 2026-10-10

*Where:* index.html, getConfigEvaluationState lines 20523-20612

getConfigEvaluationState: a status reporter for the old Configs buttons, with no caller since 10 Oct.

**Recommendation: DELETE**

### #69 — getLeagueUnderBlockRatio and its per-league table have had no caller since commit 5a1a969

*Where:* index.html, getLeagueUnderBlockRatio lines 22801-22822

A per-league 'under-block ratio' table (0.75–0.90) with no caller since an audit-record field was removed.

**Recommendation: DELETE**

### #70 — getLeagueRecencyDefaults is never called and still returns a five-game weight array after the move to a ten-game window

*Where:* index.html, getLeagueRecencyDefaults lines 29327-29331 (named in OMEGA’s ALLOW list, line 92159)

getLeagueRecencyDefaults returns five weights of 1. It is never called, and it is wrong for the Last-10 window anyway.

**Recommendation: DELETE**

### #73 — bbWithTimeout has had no caller since the tracker start-up stopped wrapping its local load in it

*Where:* index.html, bbWithTimeout lines 31950-31978

bbWithTimeout: a promise timeout helper that is no longer used.

**Recommendation: DELETE**

### #75 — The tracker’s saved-picks export and import code (about 300 lines) has had no caller since the owner removed its two buttons

*Where:* index.html, BB-TRACKER-EXPORT-V1 block lines 35137-35195 and BB-TRACKER-IMPORT-V1 block lines 35196-35435 (bbTrackerExportBuildSnapshot, bbTrackerExportFilename, bbTrackerExportAll, bbTrackerImportPickKey, bbTrackerImpor

About 300 lines of tracker export/import. You removed both buttons (Step 4 directive). Your full backup / restore in Data safety covers the same need.

**Recommendation: DELETE**

### #76 — derivePeriodAdvanced is a stub that always returns null and has had no caller since its self-tests were removed

*Where:* index.html, derivePeriodAdvanced lines 37480-37482 (named in OMEGA’s ALLOW list, line 92159)

derivePeriodAdvanced is a stub that returns null. The real advanced-stats work is planned fresh (see the advanced-stats part of my reply), so this stub has no value.

**Recommendation: DELETE**

### #77 — bbFetchNoteText is an empty function with no caller since the market-line fetch stopped writing its progress note

*Where:* index.html, bbFetchNoteText line 37540

bbFetchNoteText: an empty function from the removed line-fetch note.

**Recommendation: DELETE**

### #80 — bbWinnerMarginSample has never had a caller since it was added

*Where:* index.html, bbWinnerMarginSample lines 38402-38420 (named in OMEGA’s ALLOW list, line 92159)

bbWinnerMarginSample: never called since it was written. The Winner model takes its margins from other code.

**Recommendation: DELETE**

### #81 — describeLast5Field and LAST5_MIN_GAMES have never been used

*Where:* index.html, LAST5_MIN_GAMES line 39048; describeLast5Field lines 39050-39054; neighbouring LAST5_MAX_GAMES line 39049 and validateLast5SeriesInputs lines 39058-39079

LAST5_MIN_GAMES and describeLast5Field: never used, not even when they were added.

**Recommendation: DELETE**

### #82 — bbP3HorizonWeightsFromLambda is a stub that always returns null and has had no caller since the disjoint-horizon shadow was disabled

*Where:* index.html, bbP3HorizonWeightsFromLambda lines 39291-39293; bbP3ComputeDisjointHorizonShadow lines 39294-39301

bbP3HorizonWeightsFromLambda: a stub returning null, from a disabled multi-horizon shadow.

**Recommendation: DELETE**

### #83 — bbP3DescribeTrend and its two helpers have had no caller since the multi-horizon trend output was removed

*Where:* index.html, bbP3SampleVariance lines 39555-39559; bbP3Tcritical95 lines 39560-39569; bbP3DescribeTrend lines 39570-39609

A 'trend' describer (IMPROVING/DECLINING with a 95% interval) whose output was removed from the screen. 55 lines.

**Recommendation: DELETE**

### #84 — The Step 5 settlement registry (catalogue, rule and report) has had no consumer since its test runner was removed

*Where:* index.html, BB-SETTLEMENT-REGISTRY-V1 block lines 40657-40769: season overrides line 40667, market catalogue lines 40668-40686, bbSettlementCanonicalMarketKey lines 40687-40691, bbSettlementRuleForMarket lines 40692-4075

A 17-market 'settlement registry' (catalogue, rule and report, 113 lines) whose only consumer, a test runner, was removed. Settlement works through other code that is tested.

**Recommendation: DELETE**

### #85 — getPickStateWeight and choosePreferredBucketPick have had no caller since the tracker merge was rewritten around resolveTrackedPick

*Where:* index.html, getPickStateWeight lines 42502-42505; choosePreferredBucketPick lines 42691-42693

Two tracker merge helpers replaced by resolveTrackedPick.

**Recommendation: DELETE**

### #92 — bbAdvancedAsOfCutoff, bbMaskAdvancedByDate and bbAdvSeries have had no caller since commit 4a745ac

*Where:* index.html, bbAdvancedAsOfCutoff lines 50178-50189; bbMaskAdvancedByDate lines 50190-50202; bbAdvSeries lines 50203-50211; OMEGA ALLOW name list line 92159; dnaSnapshot lines 93017-93030

bbAdvancedAsOfCutoff, bbMaskAdvancedByDate and bbAdvSeries read offensive rating, defensive rating and pace series up to the prediction cutoff, so a past-date prediction never sees future games. They lost their caller when the old pace module was switched off (4a745ac). These are exactly the 'no future data' building blocks the advanced-stats wiring needs. My advice: do NOT delete them now. I will either reuse them in the advanced-stats work or delete them there, so nothing is left dead afterwards.

**Recommendation: KEEP → reuse in advanced-stats work**

### #93 — getEffectivePaceClamp is a disabled stub with no caller since 4a745ac, and four tunable parameters still describe it as a live clamp

*Where:* index.html, getEffectivePaceClamp lines 51984-51991; TUNABLE_PARAM_REGISTRY entries paceClampMinNbaNcaa lines 17839-17848, paceClampMaxNbaNcaa lines 17849-17858, paceClampMinOther lines 17859-17868, paceClampMaxOther lin

getEffectivePaceClamp is a stub saying 'pace module disabled', and four pace-clamp settings in the registry look active but are read by nothing. If pace comes back through advanced stats, these clamps (sane pace limits per league) are what it needs. Rewire or delete together with #92.

**Recommendation: KEEP → reuse in advanced-stats work**

### #96 — computeMarginProjection, getConfidenceWinProbability, annotateIntelligenceDiagnostics and g_lastConfidenceFallbackReason are never used

*Where:* index.html, computeMarginProjection lines 53925-53935; g_lastConfidenceFallbackReason line 54017; getConfidenceWinProbability lines 54018-54022; annotateIntelligenceDiagnostics lines 54459-54461; OMEGA ALLOW name list li

Three functions and a variable that are never used (one even documents a margin sign the engine no longer uses).

**Recommendation: DELETE**

### #97 — bbSpRateGated has had no caller since commit 0cecf2b, and bbSportyJson still tests an error flag bbRateGated that nothing sets

*Where:* index.html, bbSpRateGated lines 54769-54772; bbSportyJson retry loop catch at line 55028; rate-limit hold at lines 54894-54909

bbSpRateGated plus one check for an error flag that nothing ever sets. The real SportyBet rate-limit handling (back off, send fewer requests) is separate and stays.

**Recommendation: DELETE**

### #98 — bbPickCompleteLast5 has never had a caller since it was added in commit 8e52a1e

*Where:* index.html, bbPickCompleteLast5 lines 57158-57192

bbPickCompleteLast5: 35 lines, never called since it was added.

**Recommendation: DELETE**

### #99 — bbSlateSporty has had no caller since the fixture loader stopped calling it, and only resets the slate state

*Where:* index.html, bbSlateSporty lines 57712-57719; slate state lines 57589-57596; bbWorkerStatus lines 57747-57759

bbSlateSporty: it once warmed SportyBet lines for the whole slate; the warm-up body was removed, and now nothing calls it. The Worker snapshot does this job.

**Recommendation: DELETE**

### #100 — The NCAA direct-provider loaders (schedule bundle, division match, box score, half scores) and their request queue have had no caller since commit 3bc

*Where:* index.html, NCAA constants and bbNCAARequest (lock #98) lines 59219-59247; bbNCAASeasonYears lines 59248-59253; bbNCAAContestList lines 59266-59287; bbNCAACompleted lines 59292-59304; bbNCAAOvertimeStatus lines 59526-595

602 lines of direct NCAA-provider loaders (schedules, box scores, half scores, request queue), no caller since 16 Dec. NCAA data now comes through ESPN/Sportradar, and the old provider's host is not used by the Worker. Five cache clears at start-up run on these empty caches for nothing.

**Recommendation: DELETE**

### #101 — bbRegFromQuarters has had no caller since commit 85bd081

*Where:* index.html, bbRegFromQuarters lines 60431-60434; OMEGA ALLOW name list line 92159; dnaSnapshot lines 93017-93030

bbRegFromQuarters: a 4-line wrapper with no caller since 85bd081.

**Recommendation: DELETE**

### #102 — buildEuroleagueTeamStats and buildKblTeamStats each declare strictFiltered and never read it

*Where:* index.html, buildEuroleagueTeamStats line 61468; buildKblTeamStats line 63073

Two unused 'strictFiltered' copies in the EuroLeague and KBL stat builders.

**Recommendation: DELETE**

### #105 — fetchSportradarCore guards eight writes with window.__bbSrFallbackKeepSide, which no code has set since commit 85bd081

*Where:* index.html, fetchSportradarCore lines 64020-64026 and 64221-64222

A flag (__bbSrFallbackKeepSide) that nothing has set since the one-side Sportradar fallback was removed, so eight checks are always true.

**Recommendation: DELETE**

### #107 — srLoadGamesForStats computes leagueOnly and never reads it, and runs a games loop whose only statement is an empty if block

*Where:* index.html, srLoadGamesForStats lines 66207-66529 (leagueOnly at line 66407, empty loop at lines 66509-66515)

An unused 'leagueOnly' list and a loop whose body is empty, inside srLoadGamesForStats. Both cost time on every stats load.

**Recommendation: DELETE**

### #108 — bbVisibleWipe skips an input with the id bbDisableStrictQualification, but that control has been a button outside the wrapper since 43f1cb8, so the ru

*Where:* index.html, bbVisibleWipe lines 67286-67326 (skip rule at line 67290); the control at line 79313

bbVisibleWipe skips an input id that is now a button outside the form, so the rule can never match.

**Recommendation: DELETE**

### #109 — bbAutoElVisible has had no caller since 653a96a replaced its one use

*Where:* index.html, bbAutoElVisible lines 67579-67588

bbAutoElVisible: replaced by bbAutoFieldShown.

**Recommendation: DELETE**

### #112 — bbSrFallbackSnapshot and bbSrFallbackRestore have had no caller since 85bd081 removed the one-side Sportradar fallback

*Where:* index.html, bbSrFallbackSnapshot lines 68145-68171; bbSrFallbackRestore lines 68172-68236 (lock #143 at line 68219)

bbSrFallbackSnapshot / Restore: they saved and restored one side's inputs around the old one-side Sportradar fallback, which was removed.

**Recommendation: DELETE**

### #114 — fetchESPN_CORE writes AppState.context.data.providerRouting, which no code in any tracked file reads

*Where:* index.html, fetchESPN_CORE lines 68237-68335 (write at lines 68263-68268)

fetchESPN_CORE writes a 'providerRouting' field that no code reads; the next line replaces the object anyway.

**Recommendation: DELETE**

### #115 — filterNumericSeriesWithParallelDates has had no caller since commit 85bd081

*Where:* index.html, filterNumericSeriesWithParallelDates lines 69184-69219; OMEGA ALLOW name list line 92159; dnaSnapshot lines 93017-93030

filterNumericSeriesWithParallelDates: no caller since 85bd081 (36 lines). If the advanced-stats work needs cutoff-masking, #92 already covers it.

**Recommendation: DELETE**

### #117 — getPaceSeriesValue and isPlausibleBasketballPace have had no caller since commit 85bd081, and normalizeBasketballPace is called only by getPaceSeriesV

*Where:* index.html, normalizeBasketballPace lines 69733-69743, getPaceSeriesValue lines 69744-69757, isPlausibleBasketballPace lines 69758-69762; OMEGA ALLOW name list line 92159; dnaSnapshot lines 93017-93030

Pace helpers: one converts pace to possessions per 48 minutes (from per-40/36/minute), one checks a pace is plausible (40–120). Not called since the pace module was switched off. FIBA leagues play 40 minutes and the NBA 48, so the advanced-stats wiring needs exactly this conversion. Keep with #92/#93, then reuse or delete there.

**Recommendation: KEEP → reuse in advanced-stats work**

### #118 — bbTeamMemorySetEnabled and bbTeamMemorySetAlias are replaced on window by stubs that return false, and bbTmLearnAliases has no caller, so all three bo

*Where:* index.html, bbTeamMemorySetEnabled lines 69871-69875, bbTmLearnAliases lines 69901-69926, bbTeamMemorySetAlias lines 69927-69938; window stubs lines 70551-70556

Team-memory 'set enabled' and 'set alias' functions that are replaced on window by stubs returning false, and an alias learner nobody calls.

**Recommendation: DELETE**

### #119 — The team-memory adjustment chain (bbTeamMemoryCompute with its statistics, scale and form-guard helpers, the BB_TM_CFG settings and the override stora

*Where:* index.html, BB_TM_OVERRIDE_KEY line 69836, BB_TM_CFG lines 69838-69852, bbTmPairKey lines 70046-70048, bbTmShrunk lines 70049-70051, bbTmClamp lines 70052-70054, bbTmBuildStats lines 70055-70171, bbTmLeagueScale lines 70

The old team-memory adjustment chain (257 lines): per-team scored/allowed bias learned from settled tracked picks. It was switched off on 4a745ac. Your autonomous learner already fits per-team residual bias (bbALFitBias) under its no-overfit checks, so wiring this back in would apply a second, unchecked team bias. Delete.

**Recommendation: DELETE**

### #120 — bbTeamMemoryReportData, bbTeamMemoryToggle, bbApplyTeamMemoryAvoid, bbTeamMemoryNearDuplicates and bbTmLevenshtein have had no caller since 4a745ac

*Where:* index.html, bbTmLevenshtein lines 70492-70505, bbTeamMemoryNearDuplicates lines 70506-70529, bbApplyTeamMemoryAvoid lines 70530-70532, bbTeamMemoryReportData lines 70533-70543, bbTeamMemoryToggle lines 70544-70546; OMEGA

Team-memory report, toggle, avoid and near-duplicate-name functions (55 lines), all disabled stubs or uncalled.

**Recommendation: DELETE**

### #122 — getEmpiricalH1VolatilityScale, its cache and BB_H1_VOL_SCALE_PRIOR_N have had no caller since e49c193, although lock #252 says the learned scale stays

*Where:* index.html, BB_H1_VOL_SCALE_PRIOR_N line 71363, _bbH1VolScaleCache line 71364, getEmpiricalH1VolatilityScale lines 71365-71457; lock #252 in getMarketVolLimit at line 71469; OMEGA ALLOW name list line 92159; dnaSnapshot 

A learned first-half volatility scale (the ratio of 1H to FT error spreads). Never called since e49c193. Your D13 decision fixed live spreads to league defaults, so wiring this would undo that decision. Delete; the lock #252 comment that names it will be corrected.

**Recommendation: DELETE**

### #123 — bbHomeVenueSplitText has had no caller since 56fb51f removed the venue readout text lines

*Where:* index.html, bbHomeVenueSplitText lines 73003-73049; OMEGA ALLOW name list line 92159; dnaSnapshot lines 93017-93030

bbHomeVenueSplitText printed 'HOME 112.3/105.1 (8g)' under the venue labels; that readout was removed (56fb51f).

**Recommendation: DELETE**

### #124 — buildResultRows sorts the actionable picks into a strength-rank map and declares _showBlockedC, and neither is read

*Where:* index.html, buildResultRows lines 73091-73297 (_strengthRank at lines 73100-73104, _showBlockedC at line 73176)

buildResultRows sorts picks into a strength-rank map, and declares a 'show blocked' constant, on every render of the result table; neither is read.

**Recommendation: DELETE**

### #125 — bbRunRenderNaNTable computes isWnba and never reads it

*Where:* index.html, bbRunRenderNaNTable lines 73705-73781 (isWnba at line 73727)

An unused isWnba variable.

**Recommendation: DELETE**

### #126 — bbRunPreviewRows (an empty stub) and bbSlideToResults have had no caller since d4f4ede

*Where:* index.html, bbRunPreviewRows lines 73864-73866, bbSlideToResults lines 73867-73875

bbRunPreviewRows (empty) and bbSlideToResults (an old scroll helper; the run now scrolls with other code).

**Recommendation: DELETE**

### #127 — bbRunEngineImpl defines disabledMarketResult and getMarginPickForLeague and never calls either

*Where:* index.html, bbRunEngineImpl lines 74011-76733 (disabledMarketResult at lines 74215-74229, getMarginPickForLeague at lines 74277-74285)

Two helpers defined inside bbRunEngineImpl and never called.

**Recommendation: DELETE**

### #132 — The DOMContentLoaded handler declares _refreshDebounceTimer, _lastBackgroundSync and _isPWA and never reads them; the local _lastBackgroundSync also s

*Where:* index.html, DOMContentLoaded handler from line 77104 (unused locals at lines 77282-77284, resume function and listeners at lines 77288-77301); global _lastBackgroundSync line 33604, read by throttledRefreshBackground lin

Three unused variables in the page start-up code. One of them hides the real background-sync throttle variable inside that handler, a trap for future edits. Deleting them removes the trap.

**Recommendation: DELETE**

### #133 — candFromPick stores a nop field on every Auto Parlay candidate that is always null and that nothing reads

*Where:* index.html, Auto Parlay module from line 79376, candFromPick lines 79882-79932 (nop at lines 79901-79907); bestOfGame lines 79972-80002

Every Auto Parlay candidate stores a 'nop' field that is always null; it was the old 'why no price' text.

**Recommendation: DELETE**

### #134 — getTrack and readTrackedPicks in the Auto Parlay module have had no caller since 5850fc8, so selectParlayEx always calibrates with no track record and

*Where:* index.html, Auto Parlay module from line 79376: readTrackedPicks lines 80159-80178, getTrack lines 80179-80193; buildTrackRecord lines 80122-80158; calibrate lines 80199-80219; selectParlayEx from line 80229 (track optio

Auto Parlay has a ready-made 'track record' calibration. It reads your settled tracked picks and nudges each candidate's Win% by how that market, market+league and market+league+direction have actually been doing. Each nudge is already shrunk by sample size and capped (CAL.MAX_ADJ), and a small-sample penalty shrinks as picks pile up. The render call never passes the track record, so today the nudge is always 0 and every candidate gets the full small-sample penalty. This is the one dead item that can make AP ranking better. Recommendation: WIRE it (pass getTrack() into the AP render, current model version first, as the code was built to do). If you'd rather keep AP ranking exactly as it is now, DELETE it instead.

**Recommendation: FIX & WIRE**

### #135 — The Auto Parlay negative-EV switch (skipNegEv) is stored, migrated and passed to selectParlayEx but never read, and the dropEv and dropCap counters ar

*Where:* index.html, Auto Parlay module from line 79376: freshCfg lines 79539-79556 (switch at lines 79548-79549), load lines 79557-79625 (migration at lines 79584-79588), selectParlayEx from line 80229 (counters at lines 80236-8

The 'skip negative-EV legs' switch is still saved, migrated and passed into the parlay builder, but never read. You removed EV.

**Recommendation: DELETE**

### #136 — apWhyNoBook can never return "noprice", so the Auto Parlay slip note never shows its "with no SportyBet price" count

*Where:* index.html, Auto Parlay module from line 79376, candidateRejectReason lines 79842-79880 (book test line 79873); selectParlayEx call at lines 80339-80348; apCompleteBook lines 80596-80599; apWhyNoBook lines 80600-80605 (u

An unreachable 'with no SportyBet price' reason in the AP slip note. Your rule is that lines without a price are still booked, so this reason cannot happen.

**Recommendation: DELETE**

### #137 — allSyncBtn and the allMode setting outlived the removed ALL button: the function has no caller and allMode is read only inside it

*Where:* index.html, Auto Parlay module from line 79376, freshCfg lines 79539-79560 (allMode at line 79543); load normalisation line 79576; allSyncBtn lines 80817-80823

allSyncBtn and the allMode setting outlived the removed ALL button.

**Recommendation: DELETE**

### #139 — predictOne keeps two unused locals (tStart, kickoffAtStart) and writes g.sig = null, leftovers that no code reads since the market-line fetch was remo

*Where:* index.html, Auto Parlay module from line 79376, predictOne lines 81106-81282 (tStart line 81107, kickoffAtStart line 81115, g.sig line 81267); startMs lines 79452-79464

Two unused timing variables and an always-null g.sig in predictOne, left over from the removed line fetch.

**Recommendation: DELETE**

### #140 — AP_ODDS_TOL, the Auto Parlay price-change tolerance, has had no reader since the price-change check that used it was removed

*Where:* index.html, Auto Parlay module from line 79376, constant block lines 81318-81320 (AP_ODDS_TOL at line 81320)

AP_ODDS_TOL = 0, a price-change tolerance with no reader since the price-change check was removed.

**Recommendation: DELETE**

### #141 — The Auto Parlay status line keeps a "Checking saved predictions" branch that can never show, because nothing has set ctx.checking or ctx.check since t

*Where:* index.html, Auto Parlay module from line 79376, ctx lines 79381-79391; runLoop lines 81439-81566 (catch at lines 81502-81504); render status lines 81663-81678 (branch at lines 81665-81666); clearAll reset line 83206

A 'Checking saved predictions' status branch that can never show, because nothing sets its two fields.

**Recommendation: DELETE**

### #142 — dirPick, an Auto Parlay helper that extracts OVER, UNDER or the side text from a pick, has had no caller in any full version since it was added in 4fc

*Where:* index.html, Auto Parlay module from line 79376, dirPick lines 81702-81707 (between lineOf lines 81695-81701 and bbApHardModeActive lines 81708-81714)

dirPick: never called since it was added.

**Recommendation: DELETE**

### #143 — renderAllGames candidates() computes an EV and a rank mode for each candidate that are never used: the EV is overwritten for every kept candidate, the

*Where:* index.html, Auto Parlay module from line 79376, renderAllGames lines 81726-81993, candidates lines 81735-81827 (addCandidate lines 81737-81787 with the dead stores at lines 81779-81782; candidateEv lines 81802-81807 with

renderAllGames computes an EV and a rank mode for each candidate and then overwrites or ignores them. That is wasted work on every AP table draw.

**Recommendation: DELETE**

### #145 — The Auto Parlay stylesheet keeps rules for elements the module no longer draws (the hidden parlay table, row status cells, the odds input, edge badges

*Where:* index.html, <style id="bbAutoParlayCss"> lines 79027-79288 (dead rules at lines 79131, 79172, 79174-79180, 79188-79190, 79245-79251, 79263-79264 and 79266; dead #apParlayTbl selectors at lines 79142, 79146, 79151, 79168-

CSS for AP elements that are no longer drawn (the hidden parlay table, row status cells, the odds input, edge badges), plus one uncalled function.

**Recommendation: DELETE**

### #146 — The SportyBet booking checks compute three locals that nothing reads: providerHomeForEngineHome and providerAwayForEngineAway in bbSportyValidateLiveS

*Where:* index.html, Auto Parlay module from line 79376, bbSportyValidateLiveSelection lines 82145-82259 (unused locals at lines 82171-82172); preflightLegs lines 82273-82292 (unused local at line 82278)

Three unused values computed for every leg you book.

**Recommendation: DELETE**

### #148 — codeCardHtml, the booking-code card builder, has had no caller since db0c4d2 moved booking codes into the Booked codes list

*Where:* index.html, Auto Parlay module from line 79376, codeCardHtml lines 82562-82567 (between legLine lines 82559-82561 and bindCopyBox lines 82568-82582)

codeCardHtml: the old booking-code card, replaced by the Booked codes list.

**Recommendation: DELETE**

### #150 — Auto Parlay keeps a per-day league availability map, two lookup helpers for it and a probe token that nothing reads: leagueHasGames never had a caller

*Where:* index.html, Auto Parlay module from line 79376: state defaults lines 79596-79605 (available at lines 79600 and 79604); discover lines 81042-81082 (write at lines 81078-81080); _probeToken, availableMap, leagueHasGames an

A per-day league availability map that AP writes into saved state on every discovery and never reads, plus two lookups and a counter.

**Recommendation: DELETE**

### #152 — The quarter-box helpers keep an empty note setter (bbQxSetNote) with two calls, a coverage report that writes a global nothing reads and removes an el

*Where:* index.html, quarter-box script from line 83532: bbQxSetNote line 83549; bbQxClearQuarterInputs lines 83550-83564 (call at line 83563); bbQxReportCoverage lines 83719-83725; bbQxFillQuarterInputs lines 83726-83756 (call a

Quarter-box helpers that do nothing: an empty note setter, a coverage report nobody reads, and an unused read.

**Recommendation: DELETE**

### #153 — The autonomous learner declares bbALLastRenderAt and bbALRunCounter and never reads or writes them again

*Where:* index.html, installBBAutonomousLearner lines 83780-92153, state declarations lines 83802-83824 (unused at lines 83808-83809)

Two learner variables declared and never used.

**Recommendation: DELETE**

### #158 — bbALApplyProjectionCorrections calls window.bbP10ApplyProjectionCorrections only when picks is not an array, but its one caller always passes an array

*Where:* index.html, bbALApplyProjectionCorrections lines 88646-88688, dead block lines 88679-88687; caller window.applyBBMarketGate wrapper lines 90909-90913; applyBBMarketGate call line 76234 with finalPicksForDisplay built by 

A P10 calibration call that can never run (it needs 'picks' to not be a list, and it always is). P10 already runs earlier, before the simulation.

**Recommendation: DELETE**

### #159 — bbALFitBias normalises the two team names of every training row into a and b and never reads them

*Where:* index.html, bbALFitBias lines 88382-88465, team aggregation callback lines 88412-88434, unused declaration line 88414

Two unused team-name variables in the learner's bias fit.

**Recommendation: DELETE**

### #162 — bbCloudReq starts a 90-second timer that only clears the 20-second abort timer, which by then has always fired or been cleared, so the timer and its c

*Where:* index.html, bbCloudReq lines 90207-90281 (lock #129 at line 90207, lock #50 at line 90206), 20-second abort timer lines 90210-90215, 90-second timer lines 90216-90221, its cleanup in _done lines 90227-90229

A 90-second timer in the cloud-backup request that can never do anything (the 20-second abort has always already fired or been cleared).

**Recommendation: DELETE**

### #172 — Leftovers of the retired Overseer powers cycle still run or stand in the code: bboRows computes band and wp for every row with two threshold lookups, 

*Where:* index.html, bboRows lines 91041-91063 (band and wp lines 91056-91057); bboEstimate mode filter line 91074 and its caller line 91203; bboSnapshotEstimator mode filter line 91131 and its caller line 91488; overseer band co

Leftovers of the retired Overseer 'powers' cycle (lock #164): two threshold lookups per row and mode filters nobody uses.

**Recommendation: DELETE**

### #174 — The learner script assigns window.renderConfigsPanel at line 91669 and assigns it again at line 92102 in the same synchronous install, so the first ve

*Where:* index.html, installBBAutonomousLearner lines 83780-92153; first assignment lines 91669-91680; second assignment lines 92102-92113

window.renderConfigsPanel is assigned twice during the same install; the first version is overwritten before anything can call it.

**Recommendation: DELETE**

### #175 — The OMEGA engine fingerprint list ALLOW names bbSignalPredictionTrainingRow and getResolvedSeriesCount, which no longer exist, so dnaSnapshot skips th

*Where:* index.html, installBBOmega from line 92154; list ALLOW line 92159; dnaSnapshot lines 93017-93039 (window lookup lines 93019-93024)

OMEGA's fingerprint list names two functions that no longer exist; they are silently skipped. Remove the two names.

**Recommendation: DELETE**
