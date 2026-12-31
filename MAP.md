# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

591 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `new-worker.js`, `shared/bb-evidence-engine.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 687 | #time-limit-v1, #engine-one-rule-v1, #bb-shadow-slate-guard-v1, #bb-rate-429-v1, #bb-retired-individual-period-market-inputs, #bb-no-tap-zoom-v1, #bb-ios-no-focus-zoom-v1, #look-css and 49 more | 3, 9, 10, 34, 35, 186, 213, 288, 331, 346 | open |
| 2 | `parts/01-start/01-rate-429.js` | 38 | bbRate429Guard, isWorker, nf, st, rem, url, sentAt, __bbRate429 and 3 more | 3, 10, 245, 248, 261, 460, 461 | open |
| 3 | `parts/01-start/02-addresses-and-first-safety.js` | 190 | bbWorkerBase, bbLockFetchGate, lockToken, limited, plainRequest, bbLockHold, ended, hasTok and 37 more | 1, 10, 276, 311, 318, 333, 344, 350, 367, 376 | open |
| 4 | `parts/01-start/03-ios-no-focus-zoom.js` | 9 |  | 265 | open |
| 5 | `parts/01-start/04-free-storage.js` | 97 | bbFreeStorage, done, readJ, writeJ, tailArr, trimTeamStore, bbQxIndexInvalidate, o and 12 more | 134, 137, 177, 306, 320, 322, 331, 413, 414, 417 | open |
| 6 | `parts/01-start/05-boot-errors.js` | 95 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, t, esc, file, msg and 16 more | 48, 121, 186, 216, 265, 294, 299, 308, 331, 340 | open |
| 7 | `parts/01-start/06-write-async-storage.js` | 348 | bbTrackerPickAgeRefMs, bbTrackerPickOnPage, _bbNoteIdbFailure, bbIdbDiagnostics, _bbResetDb, _bbIdbOpenOnce, initBBDatabase, _bbIdbTxOnce and 56 more | 3, 49, 58, 234, 235, 242, 243, 250, 259, 484 | open |
| 8 | `parts/01-start/07-app-state.js` | 193 | engineDebug, g_engineAlertNeedsReview, g_engineAlertLastLine, AppState, _quietProbe, _isRejection, stamp, detail and 4 more | 7, 9, 51, 209, 238, 239, 289, 402, 403, 404 | open |
| 9 | `parts/01-start/08-page-is-ready.js` | 357 | applySystemTheme, applySavedTheme, resumeLiveTrackerNow, prefersDark, mq, headerErrorBtn, trackerToggleBtn, trackerMilitaryRaidBtn and 50 more | 196, 208, 233, 245, 251, 404, 406, 434, 471, 472 | open |

## 02. PIN lock

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 10 | `parts/02-pin-lock/01-pin-lock.js` | 219 | recordEarlyStorageError, lockFetch, lockShow, lockEnded, lockOpened, lockHeld, lockLater, lockBootCheck and 50 more | 1, 2, 3, 7, 88, 134, 203, 230, 236, 248 | open |
| 11 | `parts/02-pin-lock/02-lock-message-stays.js` | 9 | orig, ov, __bbLockShow |  | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 12 | `parts/03-leagues-and-teams/01-bb-league-group.js` | 93 | bbSignalProbability, bbClearOldLearnerLists, bbOtAllowance, outcome, pWin, decisive, p, cond and 5 more | 124, 126, 127, 129, 155, 171, 187, 197, 198, 226 | open |
| 13 | `parts/03-leagues-and-teams/02-loose-team-name-match.js` | 67 | bbLooseTeamNameMatch, STOP, QUAL, tok, A, q, other, core and 2 more | 124, 137, 138, 257, 464 | open |
| 14 | `parts/03-leagues-and-teams/03-retired-no-history-leagues.js` | 9 | bbIsRetiredNoHistoryLeague, BB_RETIRED_NO_HISTORY_LEAGUES | 36, 41, 115, 142, 282, 376 | open |
| 15 | `parts/03-leagues-and-teams/04-edge-points-of-leagues-1-australia-nbl1-wildcard.js` | 302 | LEAGUE_EDGE_POINT_THRESHOLDS | 16, 17, 18, 19, 20, 21, 22, 23, 24, 25 | open |
| 16 | `parts/03-leagues-and-teams/05-edge-points-of-leagues-2-belgium-beker-van-belgie.js` | 301 |  | 15, 299 | open |
| 17 | `parts/03-leagues-and-teams/06-edge-points-of-leagues-3-brazil-paulista-divisao-especial-a-1.js` | 301 |  | 15, 299 | open |
| 18 | `parts/03-leagues-and-teams/07-edge-points-of-leagues-4-czech-republic-cesky-pohar.js` | 301 |  | 15, 299 | open |
| 19 | `parts/03-leagues-and-teams/08-edge-points-of-leagues-5-fiba-intercontinental-cup.js` | 301 |  | 15, 299 | open |
| 20 | `parts/03-leagues-and-teams/09-edge-points-of-leagues-6-germany-bbl-pokal-26-27.js` | 301 |  | 15, 299 | open |
| 21 | `parts/03-leagues-and-teams/10-edge-points-of-leagues-7-international-asia-cup-qualification.js` | 301 |  | 15, 299 | open |
| 22 | `parts/03-leagues-and-teams/11-edge-points-of-leagues-8-international-european-north-basketball-league.js` | 301 |  | 15, 299 | open |
| 23 | `parts/03-leagues-and-teams/12-edge-points-of-leagues-9-international-u18-next-generation-tournament.js` | 301 |  | 15, 299 | open |
| 24 | `parts/03-leagues-and-teams/13-edge-points-of-leagues-10-international-u20-central-american-and-caribbean.js` | 301 |  | 15, 299 | open |
| 25 | `parts/03-leagues-and-teams/14-edge-points-of-leagues-11-japan-b-league-one.js` | 301 |  | 15, 299 | open |
| 26 | `parts/03-leagues-and-teams/15-edge-points-of-leagues-12-netherlands-basketball-netherlands-super-cup.js` | 301 |  | 15, 299 | open |
| 27 | `parts/03-leagues-and-teams/16-edge-points-of-leagues-13-netherlands-bnxt-dutch-league.js` | 301 |  | 15, 299 | open |
| 28 | `parts/03-leagues-and-teams/17-edge-points-of-leagues-14-republic-of-korea-kbl-cup.js` | 301 |  | 15, 299 | open |
| 29 | `parts/03-leagues-and-teams/18-edge-points-of-leagues-15-spain-copa-del-rey-2026.js` | 101 |  | 15, 299 | open |
| 30 | `parts/03-leagues-and-teams/19-edge-points-of-leagues-16-switzerland-swiss-cup.js` | 101 |  | 15, 299 | open |
| 31 | `parts/03-leagues-and-teams/20-edge-points-of-leagues-17-usa-college-basketball-crown.js` | 321 |  | 15, 299 | open |
| 32 | `parts/03-leagues-and-teams/21-edge-points-of-leagues-18-usa-ncaa-division-i-national-championship.js` | 322 |  | 15, 299 | open |
| 33 | `parts/03-leagues-and-teams/22-league-bases.js` | 320 | bbWinnerThresholdFloor, bbHandicapThresholdFloor, bbMarginFloorFor, bbMarginMarketThreshold, _bbRawLeagueEdgePointThreshold, getLeagueEdgePointThreshold, getLeagueEdgePointThreshold_BASE, mk and 20 more | 15, 35, 36, 96, 134, 151, 194, 280, 281, 289 | open |
| 34 | `parts/03-leagues-and-teams/23-league-regulation-minutes.js` | 290 | getLeagueRegulationMinutes, bbResolveRecencyWeights, LEAGUE_REGULATION_MINUTES, lk, minutes, shaped, decay, d and 1 more | 1, 35, 36, 47, 51, 63, 71, 79, 119, 281 | open |
| 35 | `parts/03-leagues-and-teams/24-update-league-vol-cache.js` | 286 | isIncrowdEuroAutoFetchLeague, isKblAutoFetchLeague, isAutoFetchLeague, isUsEspnLeague, bbHistoricalCutoffActive, bbSharedLeagueBase, getLeagueVolLimit, safeLocalStorageJSON and 77 more | 36, 42, 115, 138, 142, 153, 198, 255, 277, 374 | open |
| 36 | `parts/03-leagues-and-teams/25-league-fetch-rules.js` | 294 | getLeagueScoreBase, removeLegacyVolatilityLimitOverrides, normalizeLeagueKey, lk, learned, LEAGUE_CONFIG_MAP, BB_DEDUPED_LEAGUE_ALIASES, changed and 7 more | 14, 33, 34, 35, 41, 42, 151, 198, 199, 281 | open |
| 37 | `parts/03-leagues-and-teams/26-league-formats-1-brazil-paulista-divisao-especial-a-1.js` | 317 | BB_LEAGUE_FORMAT_REGISTRY | 38, 39, 40, 41 | open |
| 38 | `parts/03-leagues-and-teams/27-league-formats-2-international-european-north-basketball-league.js` | 316 |  | 37 | open |
| 39 | `parts/03-leagues-and-teams/28-league-formats-3-international-u20-central-american-and-caribbean.js` | 316 |  | 37 | open |
| 40 | `parts/03-leagues-and-teams/29-league-formats-4-usa-ncaa-division-i-national-championship.js` | 311 |  | 37 | open |
| 41 | `parts/03-leagues-and-teams/30-ncaa-team-map.js` | 203 | bbGetLeagueFormatRegistryEntry, bbResolveVerifiedRegulationPeriods, getLeagueFetchRulesForLeague, key, entry, ruleP, lk, direct and 3 more | 14, 36, 37, 42, 47, 56, 60, 62, 68, 241 | open |
| 42 | `parts/03-leagues-and-teams/31-search-team-from-api.js` 🔒 | 385 | bbLiveFetchEspnEvents, getTrackedLeagueApiBase, getLeagueBase, bbTmFetchCompetition, fetchLeagueTeamCatalog, highlight, closeDrop, selectTeam and 70 more | 9, 35, 41, 51, 54, 72, 87, 96, 103, 246 | open |
| 43 | `parts/03-leagues-and-teams/32-classify-injury-status.js` | 37 | bbClassifyInjuryStatus, cands, norm, OUT, AWAY, DTD, rank | 165, 464 | open |
| 44 | `parts/03-leagues-and-teams/33-resolve-market-line-for-display.js` | 81 | getLeagueMarketEligibility, getAllowedMarketsForLeague, bbResolveMarketLineForDisplay, key, mk, periods, isWnba, _set and 4 more | 36, 57, 146, 169, 213, 214, 218, 382, 388, 389 | open |
| 45 | `parts/03-leagues-and-teams/34-on-league-change.js` | 208 | bbApplyNcaaMen2HRestrictions, onLeagueChange, key, periods, twoPeriod, fourPeriod, isWnbaFamily, el and 38 more | 8, 9, 35, 51, 54, 108, 116, 196, 206, 210 | open |
| 46 | `parts/03-leagues-and-teams/35-league-picker.js` | 378 | init, opts, letterOf, label, render, measure, jump, startLabelPolling and 50 more | 9, 42, 45, 186, 196, 210, 289, 392, 472 | open |
| 47 | `parts/03-leagues-and-teams/36-new-leagues.js` | 24 | good, add, take, hold, bbNewLeagues | 34, 41, 84, 202, 248, 309, 340, 341 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 48 | `parts/04-data-sources/01-ss-sofa-normalize-event.js` | 255 | reportSoftFailure, bbClearSideUnresolved, markSettlementSideUnresolved, bbReportSideUnresolved, clampNumber, bbInjMult, stashSeriesDates, _seriesDateCacheKey and 65 more | 6, 56, 59, 109, 148, 241, 264, 275, 304, 320 | open |
| 49 | `parts/04-data-sources/02-sofa-league-match.js` | 281 | isWomenLeagueKey, bbIsExcludedWomenLeague, WOMEN_LEAGUE_IRREGULAR_KEYS, k, BB_WOMEN_KEEP_LEAGUES, txt, SOFA_LEAGUE_MATCH, WORKER_BASE_URL and 2 more | 7, 36, 48, 51, 54, 59, 60, 61, 62, 68 | open |
| 50 | `parts/04-data-sources/03-espn-league-aliases.js` 🔒 | 57 | getEspnLeagueSlug, bbEspnNormTag, bbEspnEventMatchesLeague, ESPN_LEAGUE_SLUGS, _k, ESPN_LEAGUE_ALIASES, want, L and 4 more | 36, 42, 60, 62, 68, 93, 96, 114, 142, 157 | open |
| 51 | `parts/04-data-sources/04-default-massacre-fetch-context.js` | 134 | bbSchedCacheEntry, bbSchedCacheStore, defaultInjuryMeta, defaultMassacreFetchContext, bbResultKey, _schedCache, BB_SCHED_CACHE_TTL_MS, hit and 21 more | 8, 42, 45, 77, 82, 83, 196, 210, 232, 374 | open |
| 52 | `parts/04-data-sources/05-read-box-stat.js` | 62 | _parseMadeAttempted, _readBoxStat, s, m, n, keys, read, pair and 4 more | 99, 143, 169 | open |
| 53 | `parts/04-data-sources/06-espn-reconstruct-period-boxscores-from-plays.js` 🔒 | 261 | bbEspnReconstructPeriodBoxscoresFromPlays, o, result, plays, teamId, opponentId, regPeriods, regulationMinutes and 42 more | 57, 63, 71, 79, 80, 81, 299, 322, 408, 409 | open |
| 54 | `parts/04-data-sources/07-build-compact-fetch-status.js` | 134 | cacheSet, escapeHtml, safeText, normalizeTeamName, bbNormalizeTeamNameText, normalizeDashes, readVal, extractFirstHalf and 33 more | 42, 45, 63, 77, 82, 83, 94, 98, 159, 210 | open |
| 55 | `parts/04-data-sources/08-p3-resolve-competition-id.js` | 163 | parseGames, bbModelCompetitionId, bbModelSeasonId, bbRecencyBlendLambdaFor, bbLastWindowMode, bbL5RecencyBlendMean, bbWeightedWindow, bbCombineRecentWindows and 42 more | 8, 36, 131, 132, 155, 169, 170, 192, 199, 314 | open |
| 56 | `parts/04-data-sources/09-get-current-competition-identity.js` | 61 | bbCoerceSeasonType, bbSeasonTypeLabel, getCurrentCompetitionIdentity, bbCompetitionClass, n, root, meta, raw and 10 more | 8, 36, 48, 57, 68, 109, 131, 144, 149, 190 | open |
| 57 | `parts/04-data-sources/10-bb-h2h-verify-incrowd-euro-feed.js` | 57 | bbH2HVerifyIncrowdEuroFeedScope, bbH2HVerifyKblOfficialFeedScope, normalized, meta, expectedCode, source, season, eventId and 5 more | 53, 56, 71, 73, 75, 76, 126, 136, 148, 149 | open |
| 58 | `parts/04-data-sources/11-fetch-t.js` 🔒 | 91 | bbSpListQuality, bbSpListStore, bbSpEventStore, bbFetchT, _timeoutError, _timedBodyReader, BB_SP_EVENT_CACHE_MAX, _keys and 8 more | 7, 59, 78, 87, 107, 111, 112, 113, 258, 261 | open |
| 59 | `parts/04-data-sources/12-rd-proxy-fetch-net.js` 🔒 | 312 | _proxyFetchCacheEvictIfNeeded, proxyFetch, bbRdCacheable, bbRdDirectBlocked, _bbRdProxyFetchNet, proxyFetchCacheTtlMs, proxyFetchDirectLabel, fetchJson and 45 more | 7, 42, 48, 49, 54, 58, 61, 62, 63, 352 | open |
| 60 | `parts/04-data-sources/13-prime-from-worker.js` 🔒 | 177 | bbEspnCompetitionIdentity, bbPackStampOf, bbPrimeFromWorker, slug, leagueId, stageRaw, stage, tournament and 32 more | 36, 41, 49, 50, 51, 54, 61, 62, 68, 96 | open |
| 61 | `parts/04-data-sources/14-pack-ingest.js` | 167 | bbWorkerCaps, bbProbeWorker, bbWorkerReady, bbNetKey, bbNetPut, bbPackNetGet, bbPairKey, bbPackIngest and 23 more | 49, 59, 60, 154, 159, 288, 348, 352 | open |
| 62 | `parts/04-data-sources/15-fetch-schedule-core-1-unique-all.js` 🔒 | 190 | fetchScheduleCore, rules, _verifiedRegP, tId, _diag, gameRefs, currentSeason, summerRefs and 50 more | 7, 50, 51, 63, 64, 65, 66, 67, 152, 256 | open |
| 63 | `parts/04-data-sources/16-fetch-schedule-core-2-summarize-ref.js` | 286 | _summarizeRef, ms, os, isHome, h1m, gotLS, qMine, qOpp and 59 more | 1, 53, 54, 62, 70, 71, 143, 165, 188, 409 | open |
| 64 | `parts/04-data-sources/17-fetch-schedule-core-3-map-summary-to-ledger-row.js` | 237 | _needH1Complete, _needQComplete, _validFtGame, _hasH1Game, _hasQGame, _hasAlignedPeriodGame, _isCompleteGame, _allSummaries and 54 more | 36, 62, 63, 65, 66, 67, 71, 94, 96, 99 | open |
| 65 | `parts/04-data-sources/18-fetch-schedule-core-4-ft-ledger-aligned.js` | 45 | awayQRows5, h1Scored5Dates, _h1Aligned, _quartersAligned, _ftLedgerAligned, _periodLedgerAligned, _bbDiagEntry, g | 62, 63, 64, 67, 169 | open |
| 66 | `parts/04-data-sources/19-fetch-schedule-core-5-season-ledger.js` | 116 | _seasonLedger, out, newest, t, sid, seasonRefs, examined, byEvent and 2 more | 62, 64, 67, 106, 136, 299, 334, 365 | open |
| 67 | `parts/04-data-sources/20-fetch-schedule-core-6-order-check.js` | 194 | _bbOrderCheck, prevMs, t, _purgeSchedPrefix, _purgeUrlPrefix | 51, 54, 56, 62, 63, 64, 65, 66, 73, 99 | open |
| 68 | `parts/04-data-sources/21-fetch-h2h-core.js` 🔒 | 315 | fetchH2HCore, bbNCAANormalizeName, renderInjuryBox, getEuroleagueSeasonCodes, rules, _verifiedRegP, tA, tB and 85 more | 41, 51, 54, 56, 60, 72, 75, 148, 154, 280 | open |
| 69 | `parts/04-data-sources/22-incrowd-game-to-espn-competition.js` 🔒 | 314 | euroleagueGamesUrl, euroleagueClubsUrl, bbH2HHasInvalidSettlementStatus, euroleagueGameSides, euroleagueStatus, euroleagueGameIsPlayed, euroleagueGameIsUpcoming, euroleagueGameIsLive and 63 more | 70, 71, 72, 73, 75, 77, 78, 80, 81, 92 | open |
| 70 | `parts/04-data-sources/23-euro-extract-game-stats.js` 🔒 | 311 | normalizeApiLiveEuroGame, fetchApiLiveEuroSeasonGames, bbEuroStatNumber, bbEuroFlattenStats, bbEuroLeagueStatsMap, bbEuroSideCode, bbEuroSideName, bbEuroExtractGameStats and 87 more | 59, 63, 69, 71, 72, 75, 78, 98, 134, 135 | open |
| 71 | `parts/04-data-sources/24-euro-apply-history-boxscore.js` 🔒 | 328 | bbEuroPersistGameBoxscore, bbEuroFetchGameBoxscore, bbEuroApplyHistoryBoxscore, bbEuroRefreshCurrentAdvancedRows, bbEuroScheduleHistoryBoxscores, bbEuroAttachHistoryBoxscores, map, rows and 51 more | 57, 63, 69, 70, 73, 75, 78, 123, 124, 409 | open |
| 72 | `parts/04-data-sources/25-poll-incrowd-euro-live-for-league.js` 🔒 | 311 | findIncrowdEuroGameByEventId, enrichIncrowdGameWithLiveHeader, bbLiveScoreOf, pollIncrowdEuroLiveForLeague, fetchIncrowdEuroCompetitionForEvent, fetchEuroleagueSeasonGames, fetchEuroleagueClubs, loadEuroleagueGamesForStats and 51 more | 42, 57, 68, 69, 70, 75, 77, 116, 136, 245 | open |
| 73 | `parts/04-data-sources/26-build-euroleague-team-stats-1-played.js` | 232 | buildEuroleagueTeamStats, tCode, _regUnverifiedCount, _qn, _allUnique, played, hc, ac and 46 more | 8, 57, 63, 67, 69, 71, 72, 74, 75, 123 | open |
| 74 | `parts/04-data-sources/27-build-euroleague-team-stats-2-overall-game-rows5.js` | 241 | scored5, allowed5, scoredDates5, allowedDates5, eventIds5, overallGameRows5, h1Scored5, h1Allowed5 and 15 more | 71, 73 | open |
| 75 | `parts/04-data-sources/28-load-fixtures-euroleague.js` 🔒 | 290 | bbEuroGameSideCode, buildEuroleagueH2H, _euroNormName, bbEuroNameTokens, bbEuroAliasMatch, _euroSideIdentityNodes, _euroSideNames, _euroCollectClubEntries and 76 more | 57, 68, 69, 70, 71, 77, 115, 148, 172, 196 | open |
| 76 | `parts/04-data-sources/29-euro-build-target-fixture-meta.js` 🔒 | 68 | bbEuroBuildTargetFixtureMeta, bbEuroGiveFeedIdentity, ds, ev, eventId, meta, probe, scope and 4 more | 48, 57, 69, 72, 75, 77, 88, 96, 123, 387 | open |
| 77 | `parts/04-data-sources/30-fetch-euroleague-core.js` 🔒 | 408 | fetchEuroleagueCore, _fillSide, _fetchGen, _fetchLeague, _nameA, _nameB, _stillValid, curLeague and 66 more | 51, 54, 69, 72, 75, 76, 94, 139, 185, 196 | open |
| 78 | `parts/04-data-sources/31-kbl-game-to-espn-competition.js` 🔒 | 313 | kblTruthy, kblYmd, kblGameToIso, kblGameIsPlayed, kblGameIsLive, kblGameIsUpcoming, kblTeamDisplayName, bbKblSeasonFromDate and 75 more | 42, 58, 59, 68, 69, 71, 79, 80, 81, 82 | open |
| 79 | `parts/04-data-sources/32-enrich-kbl-games-with-details.js` 🔒 | 73 | kblIsDomesticRegular, loadKblGamesForStats, bbStillMissing, enrichKblGamesWithDetails, cat, teamMap, now, from and 14 more | 34, 53, 68, 78, 80, 81, 82, 90, 94, 136 | open |
| 80 | `parts/04-data-sources/33-build-kbl-team-stats.js` | 403 | buildKblTeamStats, tCode, _regUnverifiedCount, _allUnique, played, hc, ac, isHome and 66 more | 53, 57, 68, 69, 71, 78, 79, 82, 83, 109 | open |
| 81 | `parts/04-data-sources/34-build-kbl-h2h.js` 🔒 | 326 | buildKblH2H, bbMeetingFailed, resolveKblTeamCode, findKblGameByEventId, fetchKblCompetitionForEvent, pollKblLiveForLeague, loadFixturesKbl, tA and 68 more | 1, 69, 75, 78, 82, 103, 115, 148, 196, 245 | open |
| 82 | `parts/04-data-sources/35-fetch-kbl-core.js` 🔒 | 223 | fetchKblCore, _fillSide, _fetchGen, _fetchLeague, _nameA, _nameB, _stillValid, curLeague and 37 more | 51, 54, 78, 79, 81, 94, 139, 185, 196, 407 | open |
| 83 | `parts/04-data-sources/36-fetch-sportradar-core.js` 🔒 | 264 | fetchSportradarCore, _fillSide, _fetchGen, _fetchLeague, _nameA, _nameB, _stillValid, curLeague and 50 more | 8, 35, 51, 54, 89, 94, 123, 139, 196, 407 | open |
| 84 | `parts/04-data-sources/37-sr-leagues-1-international-u20-central-american-and-caribbean.js` | 335 | SR_LEAGUES | 47, 83, 85, 86, 87, 88, 91, 92, 115, 142 | open |
| 85 | `parts/04-data-sources/38-sr-leagues-2-usa-ncaa-division-i-national-championship.js` | 337 |  | 84 | open |
| 86 | `parts/04-data-sources/39-sr-leagues-3-taipei-tpbl.js` | 334 |  | 84 | open |
| 87 | `parts/04-data-sources/40-sr-match-to-espn-competition.js` 🔒 | 312 | srGet, srMatchToEspnCompetition, srPeriodsFromCard, fetchSportradarCompetitionForEvent, pollSportradarLiveForLeague, isSportradarAutoFetchLeague, srRegPeriodsForUtid, _srCache and 67 more | 3, 36, 42, 88, 159, 245, 246, 277, 329, 403 | open |
| 88 | `parts/04-data-sources/41-sr-normalize-match.js` 🔒 | 238 | srRegisteredUtidForSeason, srMatchStatusText, srIsCompletedMatchPayload, bbFixtureVenueMeta, bbApplyFixtureVenueMeta, srNormalizeMatch, srSeasonIds, key and 59 more | 3, 10, 36, 48, 71, 72, 87, 89, 91, 93 | open |
| 89 | `parts/04-data-sources/42-sr-season-matches.js` 🔒 | 283 | srSeasonMatches, srResolveTeam, srNegCacheActive, srPeriodsLoad, srPeriodsSave, srDiagNote, srNoResultsDiagnosis, srSideHas4 and 53 more | 7, 83, 88, 90, 91, 92, 103, 175, 408, 464 | open |
| 90 | `parts/04-data-sources/43-sr-enrich-quarters.js` 🔒 | 119 | srEnrichQuarters, worker, stats, A, played, want, isA, takeA and 8 more | 79, 89, 91, 134, 241 | open |
| 91 | `parts/04-data-sources/44-sr-load-games-for-stats.js` 🔒 | 308 | srLoadGamesForStats, _requestedKey, spec, uts, _sameComp, fx, idA, idB and 57 more | 7, 36, 71, 83, 84, 88, 89, 90, 115, 336 | open |
| 92 | `parts/04-data-sources/45-sr-build-h2h.js` 🔒 | 227 | srBuildH2H, srPrefetchFormForEvents, loadFixturesSportradar, tA, empty, coverage, _pool, _ex and 35 more | 36, 51, 57, 69, 71, 75, 89, 115, 148, 196 | open |
| 93 | `parts/04-data-sources/46-load-fixtures-espn.js` 🔒 | 203 | bbEspnScoreboardUrl, loadFixturesESPN, bbLabelEligible, bbLabelCapture, urlBase, key, isNcaaMen, qs and 44 more | 35, 36, 42, 45, 48, 50, 51, 88, 115, 196 | open |
| 94 | `parts/04-data-sources/47-fetch-espn-core.js` 🔒 | 97 | fetchESPN, fetchESPN_CORE, league, teamAName, teamBName, marketFields, _lineFixtureOpt, _marketLineKey and 12 more | 8, 9, 51, 54, 77, 82, 83, 95, 121, 406 | open |
| 95 | `parts/04-data-sources/48-persist-l5-window-espn.js` 🔒 | 91 | bbPersistL5WindowESPN, fetchESPNCore, result, store, rowById, games, _expectedWindowIds, write and 12 more | 51, 57, 88, 94, 96, 97, 98, 99, 139, 163 | open |
| 96 | `parts/04-data-sources/49-fetch-espn-core-1-h2h-early-p.js` | 261 | isNcaa, isNcaaW, _nA, _nB, leagueSlug, espnBase, teamAId, _autoMetaLocal and 35 more | 8, 42, 51, 54, 60, 95, 97, 109, 122, 196 | open |
| 97 | `parts/04-data-sources/50-fetch-espn-core-2-app-state-context-data.js` | 98 | lastMs, _autoRd, eventMs, rawDays | 8, 48, 51, 56, 57, 88, 95, 96, 124, 169 | open |
| 98 | `parts/04-data-sources/51-fetch-espn-core-3-bind-p3-side-identity.js` | 100 | _bindP3SideIdentity, rows, rowTeamIds, rowCompetitionIds, identity, selectedId, uniqueRowTeam, _otherTeam and 10 more | 1, 8, 35, 51, 53, 54, 68, 95, 147, 196 | open |
| 99 | `parts/04-data-sources/52-tm-backfill-game-scores.js` | 275 | bbTmExtractGames, bbTmAllTrackedPicks, bbTmScoreFromCompetition, bbTmBackfillCandidates, bbTmBackfillGameScores, bbTmRawTrackedPicks, byEvent, lg and 49 more | 8, 36, 42, 52, 64, 67, 95, 96, 212, 403 | open |
| 100 | `parts/04-data-sources/53-ctx-carry-pack.js` | 62 | scrollResultsIntoViewNow, bbCtxCarryPack, bbCtxCarryUnpack, target, pool, mark, out, walk and 5 more | 216, 230, 376 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 101 | `parts/05-games-and-lines/01-last5-fixture-series.js` | 92 | bbLast5FixtureSeries, bbLast5LastOwnHalfRows, root, periods, quarterMarket, take, value, q and 11 more | 8, 123, 125, 130, 241, 280 | open |
| 102 | `parts/05-games-and-lines/02-sporty-phrases.js` | 101 | bbStoreIndex, bbNormTeam, bbNameScore, s, games, raw, reg, idx and 8 more | 103, 130, 135, 137, 176, 177, 234, 247, 392, 414 | open |
| 103 | `parts/05-games-and-lines/03-sporty-match-event.js` 🔒 | 288 | bbSportyDice, bbSportyCover, bbSportyNameScore2, bbStrictTeamNameMatch, bbGameSides, bbSportyLeagueBoost, bbSportyMatchEvent, wrongLeagueGender and 58 more | 42, 75, 81, 89, 102, 106, 112, 116, 121, 464 | open |
| 104 | `parts/05-games-and-lines/04-sporty-main-line.js` 🔒 | 260 | bbSportyOutcomePrices, bbSportyOutcomeIds, bbSportyOutcomeSide, bbSportySidePrices, bbSportyIsEstimatedMarket, bbSportyMainLine, bbSportyPickLine, bbPickSide and 29 more | 36, 105, 106, 113, 117, 119, 120, 169, 342, 389 | open |
| 105 | `parts/05-games-and-lines/05-sporty-desc-match.js` 🔒 | 263 | bbSportyResetFieldPlaceholders, bbSportyNameIn, bbSportyQxTeamish, bbSportyDescMatch, bbSportyIsExplicitFtHandicapLabel, bbSportyParseHandicapSpecifier, bbSportyHandicapLadder, bbHalfLine and 45 more | 70, 104, 106, 107, 108, 117, 130, 201, 309, 389 | open |
| 106 | `parts/05-games-and-lines/06-sporty-resolve-handicap-line.js` 🔒 | 275 | bbSportyHcpWholeToHalf, bbSportyResolveHandicapLine, bbSportyH2Plausible, bbSportyResolveField, bbSportyParseEvent, bbSportyQxSanity, bbSportyEngineSidesReversed, bbSportySwapTeamField and 46 more | 35, 53, 103, 104, 105, 117, 119, 121, 342, 389 | open |
| 107 | `parts/05-games-and-lines/07-sporty-flatten-events.js` 🔒 | 82 | bbSportyCompactOutcomes, bbTodayTomorrow, bbYounger, bbSportyFlattenEvents, arr, t, now, _bbSpListCache and 9 more | 9, 48, 58, 103, 105, 112, 113, 116, 383, 389 | open |
| 108 | `parts/05-games-and-lines/08-parse-market-range-meta.js` | 163 | openSection, closeSection, lockSection, unlockSection, accordionOpen, lockFrom, parseMarketLine, applySmartLineToPick and 21 more | 9, 45, 54, 105, 116, 121, 186, 189, 196, 232 | open |
| 109 | `parts/05-games-and-lines/09-get-current-fixture-meta.js` | 76 | bbAutoMetaOfNow, getCurrentFixtureMeta, m, both, typed, fixtureSelect, selectedOpt, allOpts and 19 more | 48, 51, 56, 62, 68, 80, 96, 129, 148, 304 | open |
| 110 | `parts/05-games-and-lines/10-get-line-move-against-side.js` | 91 | rememberMarketLine, getLineMoveAgainstSide, mk, eventId, key, prev, firstSeenLine, entry and 9 more | 36, 48, 109, 169, 191, 195, 218, 234, 408 | open |
| 111 | `parts/05-games-and-lines/11-sporty-json.js` 🔒 | 224 | bbSportyFindPayload, bbSportyResponseDiagnostic, bbLinesLog, bbSportyEventFlags, bbSportySelectionSnapshot, bbSportySelectionStillCurrent, bbSportyTimingStart, bbSportyTimingFinish and 41 more | 7, 58, 106, 112, 113, 116, 121, 145, 150, 215 | open |
| 112 | `parts/05-games-and-lines/12-sporty-get-list.js` 🔒 | 271 | bbSportyGetList, bbSportyGetListFast, bbIsWomensCompetitionLabel, bbWomensLeagueAllowed, bbSportyLookup, _earlyHit, _joined, _mine and 35 more | 3, 57, 58, 98, 103, 106, 107, 121, 248, 299 | open |
| 113 | `parts/05-games-and-lines/13-sporty-fetch-event.js` 🔒 | 255 | bbSportyLiveCheckEvent, bbSlatePrefetchBudget, bbSportySlateIds, bbSportyPrefetchSlate, bbSportyFetchEvent, _bbSpLiveCheckCache, BB_SP_LIVE_CHECK_TTL, eventKey and 43 more | 3, 7, 9, 58, 69, 107, 111, 121, 256, 389 | open |
| 114 | `parts/05-games-and-lines/14-fetch-nba-summer-game-refs-via.js` 🔒 | 78 | fetchNbaSummerGameRefsViaScoreboard, tId, _thisYear, _scanYear, startDate, endDate, dateKeys, _summerBatchSize and 19 more | 48, 50, 51, 54, 59, 62, 68, 75, 136, 152 | open |
| 115 | `parts/05-games-and-lines/15-append-book-fixtures.js` 🔒 | 149 | bbFixtureLeagueIsNonNormal, bbAppendBookFixtures, loadFixtures, BB_FIXTURE_NON_NORMAL_RE, BB_FIXTURE_NON_NORMAL_LEAGUES, k, o, myToken and 6 more | 35, 48, 75, 81, 91, 92, 93, 196, 376, 384 | open |
| 116 | `parts/05-games-and-lines/16-auto-resolve-sporty-event.js` 🔒 | 226 | bbVisibleWipe, bbAfterBlank, bbAutoLinesStatus, bbWarmStatsFeeds, bbAutoResolveSportyEvent, root, el, t and 35 more | 45, 54, 72, 103, 107, 108, 111, 121, 406, 409 | open |
| 117 | `parts/05-games-and-lines/17-apply-main-lines.js` 🔒 | 356 | bbAutoHandicapFallback, bbAutoInventory, bbAutoFieldShown, bbWholeLineOver, bbBufferStashRecord, bbBufferSimTrial, bbApplyOwnHandicapLine, bbApplyOwnWouLine and 66 more | 104, 105, 106, 119, 170, 183, 204, 310, 342, 372 | open |
| 118 | `parts/05-games-and-lines/17b-extra-prices.js` | 36 | bbLoadExtraPrices, bbShadowPrice, BB_EXTRA_PRICE_TTL, BB_EXTRA_MARKETS, id, mine, keys, none and 8 more | 3, 103, 117, 119, 121, 203, 245, 470, 477 | open |
| 119 | `parts/05-games-and-lines/18-auto-apply-event.js` 🔒 | 143 | bbAutoApplyEvent, out, data, quoteFetchedAt, quoteAgeKnown, quoteAgeMs, _isSnap, put and 19 more | 34, 103, 104, 106, 113, 116, 117, 118, 204, 447 | open |
| 120 | `parts/05-games-and-lines/19-auto-parse-diag.js` 🔒 | 65 | bbAutoMissingLabels, bbAutoNotInFeed, bbAutoParseDiag, bbAutoLinesShowTag, L, need, rows, ms and 1 more | 104, 117, 121, 186, 278, 374, 389 | open |
| 121 | `parts/05-games-and-lines/20-auto-fetch-lines.js` 🔒 | 318 | bbLinesNote, bbAutoFetchLines, onFixtureSelect, pickFixture, bbSettleFetchAlerts, c, fs, opt and 52 more | 51, 54, 94, 103, 106, 112, 116, 120, 374, 403 | open |
| 122 | `parts/05-games-and-lines/21-resolve-auto-fetch-event-meta.js` 🔒 | 66 | resolveAutoFetchEventMeta, queryDates, payloadResults, payloads, _refKnown, _refMs, f, v and 13 more | 48, 56, 59, 60, 93, 96, 109, 163, 196, 255 | open |
| 123 | `parts/05-games-and-lines/22-get-fixture-side-role.js` | 92 | showRunError, avgOrNaN, getFixtureSideRole, bbSideWord, bbParseEventTimeMs, bbEventStrictlyBeforeCutoff, normalizeAsOfCutoff, bbResolvePredictionCutoffMs and 18 more | 127, 129, 138, 150, 154, 155, 167, 192, 195, 199 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 124 | `parts/06-form-and-meetings/01-last5-h2h-team-ids.js` | 162 | bbLast5H2HFromMs, bbLast5H2HTeamIds, bbLast5PrerequisiteReason, bbLast5RegulationRows, bbLast5FtSeries, league, pair, root and 36 more | 8, 12, 13, 36, 51, 55, 71, 125, 138, 171 | open |
| 125 | `parts/06-form-and-meetings/02-last5-series.js` | 63 | bbLast5TeamTotalSeries, bbLast5Series, cut, ar, rows, S, teamA | 101, 124, 127, 130, 171 | open |
| 126 | `parts/06-form-and-meetings/03-last5-h2h.js` | 132 | bbH2HGateRowCompetitionVerified, bbH2HPossible, bbLast5H2H, rawLeague, rawCurrent, league, current, ids and 21 more | 8, 12, 36, 55, 57, 123, 127, 129, 148, 171 | open |
| 127 | `parts/06-form-and-meetings/04-last5-h2h-margins.js` | 123 | bbLast5FormSeries, bbLast5H2HMargins, bbLast5EvaluateMargin, S, out, fb, have, alt and 15 more | 8, 12, 57, 71, 123, 124, 126, 148, 171, 175 | open |
| 128 | `parts/06-form-and-meetings/05-last5-h2h-qualification.js` | 46 | bbLast5H2HQualification, rows, values, n, c, hits, decided, requiredHits | 171, 175, 234 | open |
| 129 | `parts/06-form-and-meetings/06-bb-h2h-final-evaluate.js` | 367 | bbH2HFinalFin, bbH2HFinalQ4, bbH2HFinalFT, bbH2HFinalRowValue, bbH2HCurrentFixtureEventIds, bbH2HFinalMeetings, bbH2HFinalManual, bbH2HFinalObservations and 58 more | 8, 12, 57, 109, 123, 126, 148, 155, 171, 175 | open |
| 130 | `parts/06-form-and-meetings/07-build-opponent-period-context.js` | 265 | bbBuildOpponentPeriodContext, seasonKeyOf, addTeam, bbOpponentPreviousSeasonKey, bbOpponentAdjustedPeriodValue, ctx, keys, seenByMarket and 46 more | 1, 101, 102, 105, 123, 124, 125, 133, 137, 177 | open |
| 131 | `parts/06-form-and-meetings/08-qx-league-sample.js` | 226 | bbQxIsKey, bbQxName, bbQxRec4, bbQxGame, bbQxCurrentCompetitionIdentity, bbQxSameComp, bbQxTeamGames, bbQxLeagueSample and 34 more | 8, 48, 53, 55, 56, 123, 130, 133, 138, 374 | open |
| 132 | `parts/06-form-and-meetings/09-qx-team-scoring-shape.js` | 175 | bbQxTeamScoringShape, bbQxRng, bbQxSeedOf, bbQxSummarise, valid, own, allowed, home and 25 more | 55, 130, 133, 169, 180, 357 | open |
| 133 | `parts/06-form-and-meetings/10-qx-model.js` | 352 | bbQxModel, res, G, cutoffMs, teamAProj, idx, idA, _qxHaveIds and 61 more | 8, 12, 55, 123, 130, 131, 132, 219, 220, 223 | open |
| 134 | `parts/06-form-and-meetings/11-qx-store-save.js` | 287 | bbQxLineSanity, bbQxThreshold, bbSingleQuarterThreshold, bbQxActualFromQuarters, bbQxQuartersFromLinescores, bbQxQuartersFromCompetition, bbQxTake, bbQxStoreLoad and 42 more | 1, 5, 33, 70, 136, 256, 268, 274, 275, 414 | open |
| 135 | `parts/06-form-and-meetings/12-qx-reg-only-record.js` | 140 | bbQxSeasonOf, bbQxQ4, bbQxRegOnlyRecord, bbQxPeriods, d, seasonYear, q, out and 29 more | 35, 48, 70, 71, 73, 80, 102, 134, 136, 137 | open |
| 136 | `parts/06-form-and-meetings/13-qx-ingest-rows.js` | 262 | bbQxIngestRows, bbQxIngestEspnGame, ledger, reject, st, H, formatKey, hAllP and 48 more | 36, 48, 53, 57, 72, 79, 134, 135, 138, 169 | open |
| 137 | `parts/06-form-and-meetings/14-qx-index-build.js` | 67 | bbQxIndexBuild, bbQxIndex, bbQxNorm, base, r, namespace, baseFixtureKey, raw and 6 more | 5, 13, 36, 84, 102, 130, 133, 134, 135, 374 | open |
| 138 | `parts/06-form-and-meetings/15-qx-team-ids.js` | 232 | bbQxTeamIds, fullId, canonicalName, namesMatch, checkedRawId, findName, addNS, scanAll and 47 more | 8, 13, 35, 36, 51, 57, 123, 124, 131, 136 | open |
| 139 | `parts/06-form-and-meetings/16-persist-provider-l5-window.js` | 219 | bbStrictL5Window, bbProviderSeasonId, bbStrictL5FromProviderRows, bbPersistProviderL5Window, bbProviderL5SideState, bbWriteProviderL5VerifiedState, REQUIRED, _bbSeen10 and 32 more | 64, 68, 77, 78, 82, 83, 95, 99, 109, 163 | open |
| 140 | `parts/06-form-and-meetings/17-show-games-used.js` | 59 | bbRestZone, bbL5State, bbL5Note, bbShowGamesUsed, getFixtureTournamentId, bbPickFirstNonEmptyArray, v, s and 12 more | 8, 51, 54, 55, 56, 68, 71, 75, 168, 185 | open |
| 141 | `parts/06-form-and-meetings/18-period-collapse.js` | 122 | bbPeriodCollapse, fin, wilsonLow, p, out, list, PERIOD_MK, byEvent and 13 more | 169, 313, 331, 356 | open |
| 142 | `parts/06-form-and-meetings/19-resolve-history-provider.js` | 65 | bbResolveHistoryProvider, isEspnAutoFetchLeague, getIncrowdEuroCompetition, k, slug | 14, 35, 36, 42, 45, 50, 57, 68, 73, 84 | open |
| 143 | `parts/06-form-and-meetings/20-extract-team-box-stat-map-from.js` 🔒 | 153 | _extractTeamBoxStatMap, _extractTeamBoxStatMapFromPlayers, bbEspnOvertimePositivelyVerified, bbMergeMissingPaceComponents, sMap, v, myPlayers, block and 33 more | 52, 54, 63, 87, 99, 185, 202, 215, 216, 277 | open |
| 144 | `parts/06-form-and-meetings/21-bb-h2h-evidence.js` | 128 | bbH2HEvidence, bbSampleStats, filterSeriesForCurrentCompetition, P, L, series, one, num and 24 more | 48, 56, 129, 150, 154, 169, 187, 190, 191, 280 | open |
| 145 | `parts/06-form-and-meetings/22-apply-l5-completeness-gate.js` | 110 | bbT3Bounds, bbApplyL5CompletenessGate, L, _doc, _countOf, el, parts, n and 22 more | 1, 8, 36, 51, 57, 67, 89, 98, 163, 189 | open |
| 146 | `parts/06-form-and-meetings/23-validate-last5-series-inputs.js` | 88 | last5SeriesFieldIds, countLast5Values, validateLast5SeriesInputs, bbNoDataResultsHtml, applyLast5SeriesAlert, bindLast5SeriesGuards, ids, LAST5_MAX_GAMES and 14 more | 9, 44, 54, 77, 82, 83, 98, 116, 170, 217 | open |
| 147 | `parts/06-form-and-meetings/24-p3-select-validated-history.js` | 224 | bbP3ResolveTeamId, bbP3SameEventTime, bbP3RowsForSeries, bbP3SelectValidatedHistory, bbP3HistoryProvenance, sideData, candidates, valid and 38 more | 8, 51, 55, 77, 98, 109, 123, 138, 154, 194 | open |
| 148 | `parts/06-form-and-meetings/25-bb-h2h-target-pair.js` | 105 | bbH2HCleanId, bbH2HExactTeamPair, bbH2HTargetPair, bbH2HSeenTwin, bbH2HCanonicalGameFingerprint, bbH2HEventCompetitionId, bbH2HSelectedCompetitionIds, bbH2HVerifyEventCompetition and 22 more | 48, 68, 75, 81, 92, 126, 127, 129, 149, 155 | open |
| 149 | `parts/06-form-and-meetings/26-select-auto-h2h-window.js` | 336 | bbH2HAttachSelectedIds, h2hCompetitionKey, selectAutoH2HWindow, poolFrom, meanN, bbH2HStatusMessage, bbJoinH2HNotes, bbApplyAutoH2HToBoxes and 82 more | 8, 12, 56, 57, 75, 148, 171, 172, 175, 260 | open |
| 150 | `parts/06-form-and-meetings/27-get-period-advanced-series.js` | 318 | bbFormulaInputs, bbTeamPoints, bbH2HWeightInputs, getH2HWeight, getCombinedOffDefVolatilityRatio, getSampleTier, finiteCount, getPeriodAdvancedSeries and 89 more | 123, 151, 155, 197, 198, 199, 212, 280, 356, 408 | open |
| 151 | `parts/06-form-and-meetings/28-compute-pace-adjusted-matchup-projection.js` | 250 | bbComputePaceAdjustedMatchupProjection, selectedFeatureLength, getLineSanityBands, BB_P2_PERIOD_OBSERVATION_MAX_RATING_PER100, clean, _seriesAligned, n, ids and 52 more | 33, 36, 150, 188, 197, 198, 199, 408, 409, 411 | open |
| 152 | `parts/06-form-and-meetings/29-select-ncaa-season-pool.js` | 52 | isGameOnOrAfter2022, bbSchedWhy, bbSelectNcaaSeasonPool, ts, d, x, lk, scope and 5 more | 7, 36, 56, 62, 73, 75, 80, 81, 96, 114 | open |
| 153 | `parts/06-form-and-meetings/30-ensure-h2h-loaded.js` 🔒 | 105 | bbPurgeH2HCaches, bbFetchH2HWithRetry, bbEnsureH2HLoaded, tA, schedPrefix, urlPrefix, m, games and 9 more | 8, 35, 36, 50, 51, 54, 68, 87, 89, 94 | open |
| 154 | `parts/06-form-and-meetings/31-p3-select-canonical-ledger-series.js` 🔒 | 372 | filterEventsAsOf, resolvePredictionAsOf, bbTagsForSeries, bbP3SelectCanonicalLedgerSeries, bbP3HistoryProviderAllowed, getFetchedSeries, getManualSeries, getManualAllowedSeries and 84 more | 48, 68, 123, 147, 155, 171, 190, 194, 211, 213 | open |
| 155 | `parts/06-form-and-meetings/32-get-massacre-h2h-series.js` | 268 | bbH2HTemporalDecayProfile, bbValidatedH2HFallback, getMassacreH2HSeries, BB_H2H_TIME_DECAY_HALF_LIFE_DAYS, ref, weights, ms, valid and 60 more | 12, 55, 123, 129, 148, 150, 154, 171, 172, 197 | open |
| 156 | `parts/06-form-and-meetings/33-ncaa-second-half-series-for-side.js` | 208 | bbH2ModelRows, bbH2ProjectionValues, bbH2RawValues, bbH2DisplayValues, bbH2PersistModelHistory, bbReadH2InputSeries, bbWriteH2InputSeries, bbClearSecondHalfInputSeries and 33 more | 8, 55, 96, 114, 123, 169, 199, 234, 280, 408 | open |
| 157 | `parts/06-form-and-meetings/34-ledger-feed-scope-matches-league.js` | 69 | bbLedgerCompetitionMatchesLeague, bbLedgerFeedScopeMatchesLeague, bbLedgerRowHasVerifiedCompetition, cid, key, rest, leaguePart, wantSlug and 16 more | 35, 36, 49, 50, 53, 57, 83, 84, 98, 142 | open |
| 158 | `parts/06-form-and-meetings/35-qx-fill-quarter-inputs.js` | 197 | bbQxAllInputIds, bbQxEveryInputId, bbQxClearQuarterInputs, bbQxParseBox, bbQxReadSide, bbQxManualQuarterGames, bbQxSnapshotSeries, bbQxSetDirect and 31 more | 8, 62, 77, 82, 83, 98, 133, 162, 196, 199 | open |
| 159 | `parts/06-form-and-meetings/36-regulation-only.js` | 396 | installRegulationOnlyIntegrityLayer, requiredSeriesIds, inspectInputs, clearHistoryBeforeRetry, surfaceIncompleteWarning, surfaceMissingNotice, $, SCORE_METRICS and 70 more | 8, 51, 54, 57, 60, 61, 62, 68, 70, 87 | open |
| 160 | `parts/06-form-and-meetings/37-canonicalize-1-ms-of.js` | 266 | installBBStage10CanonicalHistory, canonicalize, safeInt, msOf, n, listRows, periods, teamId and 47 more | 1, 71, 123, 130, 161, 162, 241, 331 | open |
| 161 | `parts/06-form-and-meetings/38-canonicalize-2-output.js` | 198 | cutoffRaw, cutoff, _d, eligible, _settleMs, rows, pick, halfRows and 33 more | 1, 8, 57, 123, 130, 160, 182, 230, 280, 299 | open |
| 162 | `parts/06-form-and-meetings/39-canonical-history-4-10-canonicalize-side.js` 🔒 | 59 | root, node, own, expected, normalized, p, write, el and 4 more | 8, 36, 51, 77, 94, 158, 160, 186, 194, 241 | open |
| 163 | `parts/06-form-and-meetings/40-hist-ledger-step3.js` | 185 | emptyState, load, persist, slotKey, isFiniteMs, normalizeGame, playedMsOf, slot and 7 more | 3, 42, 55, 57, 88, 95, 96, 122, 139, 145 | open |

## 07. Injuries and rest days

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 164 | `parts/07-injuries-and-rest/01-rest-fatigue.js` | 173 | bbRestAndStart, bbRestFatigue, sd, rows, valid, ft, s1, fin and 26 more | 8, 169, 265, 286, 299, 304, 331, 336 | open |
| 165 | `parts/07-injuries-and-rest/02-fetch-injury-meta.js` 🔒 | 234 | bbPlayersOnCourt, bbPlayerNameKey, bbPlayerGames, fetchInjuryMeta, stripOTFromScores, side, block, iMin and 50 more | 34, 36, 43, 48, 54, 59, 63, 70, 75, 280 | open |
| 166 | `parts/07-injuries-and-rest/03-label-restore.js` | 48 | bbLabelRestore, n, setAttr, root, p | 93, 210 | open |
| 167 | `parts/07-injuries-and-rest/04-home-court-side-adjustment.js` | 92 | bbRenderTeamMemorySection, bbVenueReliabilityShrink, bbHomeCourtSideAdjustment, count, k, raw, num, _neutral and 27 more | 48, 70, 88, 109, 123, 140, 169, 197, 198, 199 | open |
| 168 | `parts/07-injuries-and-rest/05-refresh-home-venue-readouts.js` | 51 | bbRefreshHomeVenueReadouts, stale, el, root, venueDefs, sEl, aEl, ctx and 10 more | 8, 9, 45, 109, 140, 159, 169, 194, 232, 374 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 169 | `parts/08-engine/01-wnba-family-and-math.js` | 118 | bbStrictFinite, cleanSeries, _bbErfc, _normalCdf, BB_WNBA_FAMILY, text, x2, f and 7 more | 12, 34, 35, 36, 44, 55, 136, 170, 192, 218 | open |
| 170 | `parts/08-engine/02-signal-model-params.js` | 190 | bbPickDir, bbAttachPlayReasons, bbSignalBucket, bbSignalModelParams, bbUnsupportedSplitSettlementLine, bbResolveKnownPushProbability, bbConditionalWinProbability, bbSignalOutcomeProbabilities and 47 more | 55, 117, 169, 176, 196, 198, 201, 226, 227, 380 | open |
| 171 | `parts/08-engine/03-last5-cutoff-ms.js` | 97 | bbH2HHides, bbLast5FormCheck, bbLast5MarginFormCheck, bbLast5H2HRequiredHits, bbLast5Parse, bbLast5Value, bbLast5Valid, bbLast5Count and 17 more | 12, 124, 126, 127, 128, 129, 149, 154, 155, 175 | open |
| 172 | `parts/08-engine/04-last5-gate-rows-from-games.js` | 131 | bbQuartersOf, bbQuartersFromArr, bbLast5FillQuarterBoxes, bbH2HStrictScoreInt, bbH2HValidatedQuarterPair, bbLast5GateRowsFromGames, q, v and 19 more | 12, 55, 68, 69, 71, 75, 79, 81, 149, 155 | open |
| 173 | `parts/08-engine/05-last5-box-fallback.js` | 48 | bbLast5BoxNums, bbLast5BoxPair, bbLast5BoxFallback, e, x, w, out, p and 3 more | 127, 129, 171 | open |
| 174 | `parts/08-engine/06-last5-margin-qualification.js` | 51 | bbLast5MarginQualification, rows, margins, n, hits, v, decided, requiredHits | 171, 175, 234 | open |
| 175 | `parts/08-engine/07-last5-apply-gate.js` | 112 | bbLast5H2HGap, bbLast5ApplyGate, g, old, y, mk, pickText, directionMatch and 13 more | 8, 44, 89, 127, 128, 129, 149, 171, 191, 389 | open |
| 176 | `parts/08-engine/08-eval-for-pick.js` | 76 | bbEvalForPick, bbPlayReasonText, bbStoreLoad, bbLsChars, mk, lg, edge, ctx and 8 more | 12, 102, 117, 145, 169, 170, 184, 194, 195, 226 | open |
| 177 | `parts/08-engine/09-per-val.js` | 62 | bbIsOtEvent, bbSeasonKeyOf, bbPerVal, ft, p, g, reg, qIndex and 5 more | 5, 71, 88, 102, 130, 131, 137, 172, 305, 374 | open |
| 178 | `parts/08-engine/10-fixture-start-ms.js` | 81 | relabel, bbCurLeague, bbFixtureStartMs, _origErr, _inHook, _args, _msg, a and 7 more | 48, 103, 107, 109, 121, 210, 356, 400 | open |
| 179 | `parts/08-engine/11-unified-sim-joint-wou.js` | 164 | bbUnifiedSimClamp, bbUnifiedSimParam, bbUnifiedSimNormal, bbUnifiedSimSummary, bbUnifiedCalibrateForecastErrorSamples, bbUnifiedSimNormShape, bbUnifiedSimMarginSummary, bbUnifiedSimJointWou and 20 more | 57, 150, 169, 170, 175, 180, 181, 182, 183, 189 | open |
| 180 | `parts/08-engine/12-build-unified-full-market-simulation-1-samples.js` | 253 | bbBuildUnifiedFullMarketSimulation, aMean, fail, league, _regMinutes, _otFormatKnown, _otMarginSeed, _configuredOtTeamA and 80 more | 12, 34, 35, 132, 134, 145, 169, 179, 181, 182 | open |
| 181 | `parts/08-engine/13-build-unified-full-market-simulation-2-forecast-error-market-inputs.js` | 261 | qCal, betterIn, clampShare, whole, qa, dA12, dB12, ownHalf and 52 more | 75, 133, 134, 138, 169, 179, 180, 182, 183, 184 | open |
| 182 | `parts/08-engine/14-build-unified-full-market-simulation-3-meta.js` | 208 | empirical, meta, own | 53, 57, 71, 133, 138, 150, 159, 161, 180, 181 | open |
| 183 | `parts/08-engine/15-apply-unified-simulation-to-pick.js` | 298 | bbUnifiedWilsonLowerBound, bbVerifyUnifiedSimulationProvenance, bbApplyUnifiedSimulationToPick, n, den, half, cfg, s and 27 more | 71, 117, 123, 150, 169, 175, 179, 181, 186, 227 | open |
| 184 | `parts/08-engine/16-unified-sim-sync-margin-pick-projection.js` | 178 | bbUnifiedSimSyncPickProjection, bbUnifiedSimSyncMarginPickProjection, mk, supported, otSensitive, raw, total, v and 22 more | 145, 169, 176, 180, 181, 189, 195, 227, 241, 310 | open |
| 185 | `parts/08-engine/17-other-competition-games.js` | 71 | bbKnowGame, bbKnowBoth, bbOtherCompetitionGames, bbEspnNextGames, bbNoteTeamGames, _bbKnownGames, id, k and 17 more | 8, 36, 59, 62, 68, 77, 82, 83, 140, 464 | open |
| 186 | `parts/08-engine/18-apply-grade-gate.js` | 96 | bbNormalizeGradeLabel, bbCanonicalPredictionGrade, bbResultRowGrade, bbSetFinalConfidenceGrade, bbApplyGradeGate, INJURY_OPPONENT_BOOST_FACTOR, g, valid and 10 more | 189, 201, 211, 213, 227, 240, 251, 253, 264, 318 | open |
| 187 | `parts/08-engine/19-bb-protected-edge-policy.js` | 65 | bbEdgeBucketForMarket, bbLeagueEdgeTierValue, mk, bucket, lk, read, v, own and 2 more | 12, 15, 36, 134, 144, 150, 189, 191, 194, 195 | open |
| 188 | `parts/08-engine/20-calculate-advanced-metrics.js` | 47 | bbEstimateTeamPossessions, calculateAdvancedMetrics, BB_FT_POSSESSION_COEFFICIENT, mine, opponent, possM, possO, policy and 8 more | 63, 71, 151, 169, 299, 408, 409 | open |
| 189 | `parts/08-engine/21-apply-sibling-market-contradiction-gate.js` | 271 | forcePickNoPlayWithNote, rangeStateOf, buildRangeState, isMarketInputBad, applySiblingMarketContradictionGate, applyTeamMarginConsistencyGate, bbMergeT6IntoIntegrity, bbRecentFormEvidence and 69 more | 8, 55, 70, 108, 129, 145, 186, 191, 218, 227 | open |
| 190 | `parts/08-engine/22-trap-sample.js` | 146 | bbTrapSample, bbUnderEdgeFactor, bbShadowLog, root, single, src, vals, v and 39 more | 8, 48, 56, 138, 144, 154, 169, 191, 280, 351 | open |
| 191 | `parts/08-engine/23-apply-bb-market-gate.js` | 346 | applyBBMarketGate, getRawMarketInputMap, originalCandidatePick, mk, _volCapRaw, _volCap, VOL_CAP, txt and 52 more | 57, 70, 110, 144, 175, 189, 190, 194, 218, 408 | open |
| 192 | `parts/08-engine/24-p3-legacy-equal-weight-average.js` | 153 | bbP3LegacyEqualWeightAverage, getDateAwareOrFallbackAverage, stdDev, safeArr, displayLine, formatProjectionWhole, formatPickLine, formatTrackedDate and 43 more | 8, 55, 123, 154, 169, 240, 251, 270, 331, 342 | open |
| 193 | `parts/08-engine/25-resolve-q1-team-total-projection.js` | 72 | bbResolveQ1TeamTotalProjection, side, full, meta, bundle, rows, q1, toleranceRaw and 15 more | 169, 221, 324, 336, 357, 371, 408 | open |
| 194 | `parts/08-engine/26-get-pick.js` | 200 | validateLines, validateLinesFromExtracted, getResolvedInputSource, isFetchedAuthoritative, setTeamInputIntegrityTag, getOverallSeries, computeEffectivePointThreshold, getPick and 45 more | 147, 154, 176, 187, 191, 195, 214, 215, 239, 280 | open |
| 195 | `parts/08-engine/27-select-lock.js` | 297 | detectTrapMeta, detectTrap, bbLockable, bbLockRankPool, bbLockHistory, bbLockRankChoose, bbLockSelectorCandidateFromPick, selectLock and 95 more | 110, 117, 123, 187, 194, 196, 201, 223, 228, 256 | open |
| 196 | `parts/08-engine/28-get-confidence-grade-raw.js` | 372 | getConfidenceModelProvenance, bbClearServedConfidence, getConfidenceGrade, _bbGetConfidenceGradeRaw, readLooseSeries, applyAvailabilityLayer, setFieldValues, setDisplayValues and 62 more | 9, 45, 51, 54, 77, 82, 83, 115, 170, 232 | open |
| 197 | `parts/08-engine/29-compute-ft-projection.js` | 252 | computeFTProjection, _ctxRoot, _injuryConfigRaw, _injuryConfigScale, _requiredData, eb, leagueBase, volLimit and 68 more | 12, 150, 201, 212, 218, 219, 222, 223, 225, 404 | open |
| 198 | `parts/08-engine/30-compute-1-h-projection.js` | 253 | compute1HProjection, getMarketVolLimit, getSeasonYearForDateAndLeague, _ctxRoot, _injuryConfigRaw1H, _injuryConfigScale1H, _requiredData1H, eb and 70 more | 35, 150, 151, 212, 218, 222, 223, 224, 225, 404 | open |
| 199 | `parts/08-engine/31-compute-second-half-projection.js` | 316 | bbPrefillSecondHalfInputs, bbCombineCorrelatedTotalVolatilityRatio, bbComputeSecondHalfProjection, root, fixture, write, pack, compId and 61 more | 35, 36, 48, 51, 55, 123, 150, 151, 156, 212 | open |
| 200 | `parts/08-engine/32-enforce-grade-nan.js` | 47 | bbEnforceGradeNaN, bbGradeNaNObserver, arm, cells, grade, prediction, passed, busy and 1 more | 213, 218, 256, 313, 314, 334, 335, 363, 384, 484 | open |
| 201 | `parts/08-engine/33-mm-wou-pick.js` | 218 | bbMmNoPlay, bbMmBase, bbMmMargin, bbMmFinish, bbMmGradeRank, bbMmComponent, bbMmHandicapLineFromInput, bbMmHandicapPick and 26 more | 44, 105, 169, 170, 186, 195, 197, 198, 204, 214 | open |
| 202 | `parts/08-engine/34-team-ratings.js` | 73 | bbTeamRatingsInstall, bases, row, base, fix, ready, pull, seasons and 6 more | 3, 8, 34, 35, 47, 84, 123, 143, 200, 216 | open |
| 203 | `parts/08-engine/35-one-pick.js` | 84 | bbOnePickInstall, steps, wouOf, sideOf, lineOf, madeAt, newestOf, marketOf and 12 more | 240, 251, 256, 304, 310, 385, 386, 463, 470, 476 | open |
| 204 | `parts/08-engine/36-more-markets.js` | 97 | bbLineStashNow, bbMoreGames, bbMoreSamples, bbMoreBacked, bbMoreMean, bbMoreBell, bbMorePick, bbMorePull and 26 more | 8, 35, 117, 119, 186, 201, 227, 275, 372, 373 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 205 | `parts/09-predict/01-page-league-section.html` | 351 | #leagueSection, #leagueSelect |  | open |
| 206 | `parts/09-predict/02-page-espn-section.html` | 130 | #espnSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect, #teamALabel, #teamAName and 54 more | 9, 45, 53, 115, 186, 282, 322, 350 | open |
| 207 | `parts/09-predict/03-page-a-2-h-section.html` | 135 | #a1HAllowed, #a1HScoredHome, #a1HAllowedHome, #a2HSection, #a2HScored, #a2HAllowed, #a2HScoredHome, #a2HAllowedHome and 57 more | 186, 282, 322 | open |
| 208 | `parts/09-predict/04-page-h2h-section.html` | 173 | #bQ4ScoredLabel, #bQ4Scored, #bQ4Allowed, #bQ4ScoredAway, #bQ4AllowedAway, #h2hSection, #h2hAutoTag, #useFTH2HLabel and 37 more | 9, 145, 186, 282, 289, 340, 356, 387 | open |
| 209 | `parts/09-predict/05-validate-fetch-section.js` | 52 | validateFetchSection, league, fetchBtn, _fetchRoute, teamAName, teamBName, fixtureOpt, hasActivity and 12 more | 8, 9, 35, 42, 45, 51, 54, 115, 121, 196 | open |
| 210 | `parts/09-predict/06-wipe-match-state.js` | 124 | bbWipeMatchState, _rb, el, _dash, _bm, _snap, __bbMatchGen, __espnCoreFetchGen and 9 more | 8, 42, 45, 46, 51, 54, 59, 196, 403, 406 | open |
| 211 | `parts/09-predict/07-get-pick-explanation-factors.js` | 127 | getPickExplanationFactors, bbLineNoteHtml, bbShortWhyFactors, buildPickExplanationDetails, getConfidenceClass, formatEdge, factors, _n and 40 more | 1, 54, 75, 109, 145, 154, 169, 186, 213, 484 | open |
| 212 | `parts/09-predict/08-validate-required-prediction-data.js` | 245 | bbMarketKeyFromLabel, bbResolveMarketIdentity, validateRequiredPredictionData, sanitizePredictionResult, noPlayProjectionResult, validateAdvancedObservationAlignment, bbPaceAuditPeriodDurationMinutes, getAdvancedStatsEligibility and 57 more | 99, 150, 154, 197, 198, 199, 218, 280, 282, 298 | open |
| 213 | `parts/09-predict/09-build-result-rows.js` | 192 | buildResultRows, tracked, outputAllowedMarkets, leagueFinalPicks, isLock, isNoPlay, _isConditionalQ1Team, _q1TeamDisplayLine and 43 more | 1, 44, 154, 186, 199, 200, 211, 228, 318, 385 | open |
| 214 | `parts/09-predict/10-extract-inputs.js` | 113 | withErrorBoundary, extractInputs, readLine, readSeries, bbCloneRunExtractedInputs, bbRunDataStamp, bbCaptureRunInputSnapshot, msg and 15 more | 8, 44, 194, 201, 218, 222, 223, 224, 225, 264 | open |
| 215 | `parts/09-predict/11-validate-input-integrity-for-run.js` | 354 | validateInputIntegrityForRun, validateExtractedInputs, chk, bbRunPaintClock, bbRunClearWatchdog, bbRunArmWatchdog, bbRunRenderNaNTable, bbRunProgressRow and 82 more | 8, 44, 54, 123, 194, 216, 218, 222, 227, 231 | open |
| 216 | `parts/09-predict/12-run-engine.js` | 157 | bbCtxCarryRestore, bbRunWhenInputsArrive, bbRunReleaseQueued, bbLineBoxes, bbLinesAt, bbRunFresh, bbReadNewLines, bbShowPredicted and 32 more | 9, 121, 215, 217, 222, 230, 231, 304, 374, 376 | open |
| 217 | `parts/09-predict/13-run-engine-1-typo.js` | 103 | bbRunEngineImpl, _countSeries, _currentRunMarket, _runMatchGeneration, _bbRunAbandoned, runBtn, table, leagueSelectEl and 14 more | 146, 216, 218, 222, 223, 227, 228, 230, 231, 402 | open |
| 218 | `parts/09-predict/14-run-engine-1-policy-no-play-reason.js` | 358 | _localState, _merged, isWnbaRun, leagueAllowedMarkets, marketAllowedForLeague, _liveNoPlayReasons, _runMinValidGames, _policyNoPlayReason and 52 more | 197, 214, 215, 220, 222, 223, 224, 225, 226, 404 | open |
| 219 | `parts/09-predict/15-run-engine-2.js` | 34 | _qxBase, _pre | 8, 133, 154, 197, 214, 217, 218, 411 | open |
| 220 | `parts/09-predict/16-run-engine-3-qx-row.js` | 80 | _qxRow, out, sub, b, lineOk, san | 131, 133, 134, 169, 197, 214, 217, 218, 221, 223 | open |
| 221 | `parts/09-predict/17-run-engine-4-q1-team-market.js` | 95 | hqQ, hqPick, qQ, _qxPreOf, _q1TeamMarket, out, teamIsA, ownShares and 12 more | 57, 169, 193, 197, 217, 218, 220, 222, 223, 225 | open |
| 222 | `parts/09-predict/18-run-engine-5-p10-push.js` | 276 | q1TeamAQ, q1TeamBQ, _simHandicapLine, _rawSimHandicapLine, _simPeriodCount, _simFixtureId, _p10PreSimCandidates, _p10CandidateByKey and 41 more | 197, 198, 214, 215, 216, 217, 218, 223, 225, 290 | open |
| 223 | `parts/09-predict/19-run-engine-6-refresh-final-pick.js` | 270 | _simAligned, _formMeta, _simRegDeltaA, _simRegDeltaB, qxFinalRes, _qxFinalBase, _why, _q1TeamA_final and 5 more | 133, 195, 197, 198, 214, 217, 218, 221, 222, 224 | open |
| 224 | `parts/09-predict/20-run-engine-7-q1-team-grade.js` | 220 | ftConfidence, h1VolatilityForConf, h2VolatilityForConf, h2Trap, h2Confidence, h1Trap, h1Confidence, h1ConfidenceFinal and 21 more | 48, 51, 169, 195, 197, 198, 214, 218, 223, 225 | open |
| 225 | `parts/09-predict/21-run-engine-8-picks.js` | 279 | _q1TeamAG, _q1TeamBG, _qG, phase2Activation, netA, netB, picks | 169, 186, 197, 198, 214, 218, 222, 223, 224, 265 | open |
| 226 | `parts/09-predict/22-run-engine-9-final-picks-for-display.js` | 262 | edgeValue, side, selectedEdge, outcome, _ftWipeKeys, mk, _ftReason, proj and 24 more | 12, 108, 131, 149, 169, 170, 186, 218, 227, 255 | open |
| 227 | `parts/09-predict/23-run-engine-10-validate-final-prediction-integrity.js` | 268 | bbGateFailed, validateFinalPredictionIntegrity, _simErrMarket, _mkSimFail, _g2, safely, netADisplay, netBDisplay and 28 more | 170, 183, 186, 189, 196, 204, 215, 217, 218, 226 | open |
| 228 | `parts/09-predict/24-run-engine-11-lock-idx.js` | 29 | _heBase, threshold, edgeMultiple, _heGrade, _strongThr, lockIdx | 169, 186, 187, 195, 200, 213, 215, 217, 226, 229 | open |
| 229 | `parts/09-predict/25-run-engine-12-tracked-to-save.js` | 67 | trackedToSave, s, m | 8, 48, 51, 169, 197, 198, 212, 217, 218, 223 | open |
| 230 | `parts/09-predict/26-run-engine-13-actionable-picks.js` | 183 | actionablePicks, _bbTrackablePicks, persistableTrackedPicks, _withPersistTimeout, operation, settled, timer, error and 21 more | 3, 10, 54, 57, 100, 186, 216, 217, 242, 404 | open |
| 231 | `parts/09-predict/27-run-engine-14.js` | 69 | _invariantMsg, _runFailureLeague, _runFailureMarket, _runFailureSample, _runFailureProposal, __engineRunInProgress | 48, 54, 123, 186, 200, 215, 216, 217, 226, 282 | open |
| 232 | `parts/09-predict/28-clear-all.js` | 92 | clearAll, ls, espn, el, t, dash, fixtureSelect, __seriesDateCache and 6 more | 8, 42, 48, 51, 54, 108, 116, 146, 196, 403 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 233 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 79 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #waitingGamesBody, #trackerDeleteConfirm and 17 more | 9, 175, 186, 213, 289, 308, 350, 387 | open |
| 234 | `parts/10-tracked-picks/02-get-tracker-state-local-score.js` | 215 | purgeLineMemoryTTL, getTrackerUserKey, getTrackerLocalStateStableKey, getTrackerLocalStateBuildKey, getTrackerLocalStateCandidateKeys, getTrackerStateLocalScore, isBetterTrackerStateCandidate, unionDeletedSignaturesAcrossCandidates and 65 more | 7, 110, 235, 237, 238, 239, 247, 290, 404, 451 | open |
| 235 | `parts/10-tracked-picks/03-load-tracker-state-from-local.js` | 268 | loadTrackerStateFromLocal, bbStartTrackerHydrationBackground, bbTrackerStateCopy, bbTrackerJoinOtherTab, _saveTrackerStateToLocalUnsafe, saveTrackerStateToLocal, keys, candidates and 55 more | 3, 7, 218, 234, 237, 242, 244, 247, 248, 403 | open |
| 236 | `parts/10-tracked-picks/04-default-tracker-derived-state.js` | 42 | getTrackerHeaders, defaultTrackerDerivedState, headers, g_trackerState | 3, 8, 239, 242, 243, 244, 247, 261, 262, 420 | open |
| 237 | `parts/10-tracked-picks/05-tracker-ledger-entry-for.js` | 304 | isPickEligibleForLearning, getLearningTrackedPicks, getTotalSettledCountForLeague, getCanonicalTrackedPicksPool, bbBuildCanonicalTrackedPicksPool, getAllTrackedPicksForReport, bbTrackerStatusCategory, bbTrackerPickOutcome and 67 more | 234, 235, 238, 239, 247, 248, 252, 253, 276, 288 | open |
| 238 | `parts/10-tracked-picks/06-resolve-tracked-pick-core.js` | 311 | bbTrackerIsOver, bbTrackerRetainArchive, bbTrackerLifetimeAggregate, bbTrackerHistoryMeta, bbTrackedResultOf, bbTrackedManualState, bbTrackedEvidence, bbCompareEvidenceArrays and 67 more | 1, 8, 234, 237, 239, 247, 248, 256, 347, 484 | open |
| 239 | `parts/10-tracked-picks/07-rd-build-tracker-derived-state-from.js` | 273 | finalizeDerivedBucket, collectDerivedSignals, applyResultToDerivedBucket, upsertDerivedBucket, derivedMapToObject, buildFallbackProfileKey, buildFallbackEnvironmentKey, buildTrackerDerivedStateFromPicks and 88 more | 8, 237, 238, 242, 244, 245, 253, 256, 265, 291 | open |
| 240 | `parts/10-tracked-picks/08-ensure-tracked-pick-keys.js` | 311 | bbTrackerSlimMemory, bbTrackerSlimPick, bbPriceReceiptSummary, bbShadowMeasurementReport, ensureTrackedPickKeys, getConfidenceRank, getTrackedPickEdgeAbsPoints, getEdgeBucketSortRank and 69 more | 186, 192, 203, 213, 237, 251, 252, 253, 256, 265 | open |
| 241 | `parts/10-tracked-picks/09-normalize-tracker-state.js` | 289 | repairMisclassifiedNoPlayTrackedPicks, bbStoredScoreImplausible, bbRestoreWronglyRepairedPicks, getLeagueRegulationPeriods, bbRepairImplausibleSettledPicks, bbActiveOverflowEntries, bbSplitActive, bbArchiveActiveOverflow and 56 more | 41, 48, 186, 199, 239, 242, 248, 256, 270, 336 | open |
| 242 | `parts/10-tracked-picks/10-push-tracker-state-to-server.js` | 319 | pushTrackerStateToServer, _flushTrackerSaveUnsafe, flushTrackerSave, scheduleTrackerSave, getPersistedTrackerCoverageKeys, trackerHoldsMarket, repairMissingTrackerCoverage, _empty and 44 more | 7, 121, 230, 235, 236, 239, 241, 243, 252, 261 | open |
| 243 | `parts/10-tracked-picks/11-tk3-cache-read.js` | 286 | forceTrackerSaveNow, bbTk3Day, bbTk3IsSettled, bbTk3Key, bbTk3CacheKey, bbTk3Stable, bbTk3HashStr, bbTk3LeanForUpload and 52 more | 7, 236, 239, 242, 244, 247, 248, 256, 261, 262 | open |
| 244 | `parts/10-tracked-picks/12-tk3-load-missing-snapshots.js` | 286 | bbTk3LoadMissingSnapshots, bbTk3DeleteQueueKey, bbTk3NormalizeDeleteQueue, bbTk3ReadDeleteQueue, bbTk3WriteDeleteQueue, bbTk3EnsureDeleteQueueLoaded, bbTk3QueueDelete, bbTk3ServerIndex and 48 more | 235, 236, 239, 243, 245, 247, 251, 252, 261, 262 | open |
| 245 | `parts/10-tracked-picks/13-refresh-tracker-in-background.js` | 302 | refreshTrackerInBackground, parseClockToSeconds, secondsToClock, bbLiveRemember, bbLiveEffectivePeriod, bbLiveNormalizeInfo, bbLiveTeamAIsAway, bbLiveOvertimeLabel and 77 more | 9, 72, 81, 87, 239, 246, 251, 277, 404, 484 | open |
| 246 | `parts/10-tracked-picks/14-poll-live-game-clocks-impl.js` | 210 | freshLiveGameClocks, _pollLiveGameClocksImpl, _liveClockSignal, mine, _stageAbort, _ownPoll, _scheduleIfStandalone, byLeague and 31 more | 35, 42, 72, 81, 87, 239, 245, 247, 266, 404 | open |
| 247 | `parts/10-tracked-picks/15-hydrate-tracked-picks.js` | 280 | hydrateTrackedPicks, createEmptyTrackerState, getPendingActivePickCount, bbOpenPickCount, getTrackerActivePickCount, getTrackerArchivedPickCount, getTrackerPickStamp, trackedLineSegment and 69 more | 234, 235, 236, 237, 238, 239, 243, 244, 248, 261 | open |
| 248 | `parts/10-tracked-picks/16-reconcile-tracker-bucket-conflicts.js` | 292 | eventStillHasPendingPicks, isPeriodAutoSettleMarket, lockDeletedPickKeys, bbKeyTwins, isPickDeleted, mergeTrackerStates, mergeTrackerActivePicks, mergeTrackerArchivedPicks and 69 more | 237, 238, 239, 241, 247, 249, 256, 262, 266, 277 | open |
| 249 | `parts/10-tracked-picks/17-tracker-repair-sweep.js` | 81 | bbTrackerRepairIsStalePending, bbTrackerRepairVoid, bbTrackerRepairSweep, status, gameTs, seen, at, state and 9 more | 8, 51, 240, 244, 247, 248, 250, 256, 277, 282 | open |
| 250 | `parts/10-tracked-picks/18-sort-tracked-picks-by-status-and.js` | 85 | safeParseDate, makeTrackedSignature, getTrackedPickTimeMs, isTrackedPickLiveOnPage, getTrackedPickListGroup, bbScheduledFixtureStartMs, bbIsFutureFixtureDate, bbSortTrackedPicksByStatusAndStartTime and 12 more | 7, 48, 75, 81, 92, 123, 203, 237, 247, 251 | open |
| 251 | `parts/10-tracked-picks/19-render-tracked-picks.js` | 292 | lockPageBehindTracker, unlockPageBehindTracker, startTrackerHousekeepingTicker, stopTrackerHousekeepingTicker, openTrackerModal, closeTrackerModal, isRetainedMarketKey, bbTrackerLeagueLabel and 83 more | 9, 186, 244, 245, 250, 253, 255, 256, 396, 484 | open |
| 252 | `parts/10-tracked-picks/20-tracker-look.js` | 126 | bbSetTrackerSyncError, bbScheduleSyncRetry, bbSyncRetryIfNeeded, bbTrackerLook, bbTrackerSummarySnapshot, bbRenderTrackerSummaryHeader, bbEdgePctText, g_bbTrackerSyncError and 22 more | 7, 237, 239, 240, 242, 244, 251, 256, 262, 484 | open |
| 253 | `parts/10-tracked-picks/21-render-tracker-analytics-1-market-label.js` | 220 | renderTrackerAnalytics, marketLabel, formatPct, buildRecord, buildGroupedRows, statusFromTeamRow, getReviewStatusClass, makeReviewItem and 62 more | 186, 213, 237, 239, 240, 251, 254, 255, 288, 406 | open |
| 254 | `parts/10-tracked-picks/22-render-tracker-analytics-2-report-body-html.js` | 11 | reportBodyHtml, engineStatus, statusClass, diag, nA, nB, edge, _geSig | 54, 165, 167, 169, 237, 239, 251, 253, 256, 484 | open |
| 255 | `parts/10-tracked-picks/23-refresh-tracker-signal-snapshot.js` | 288 | getEmpiricalPriorWinRate, loadTrackerSignalSnapshot, saveTrackerSignalSnapshot, computeTrackerSignalBuckets, getTrackerPosteriorWinProbFromSnapshot, refreshTrackerSignalSnapshot, getAllSettledTrackedPicks, getPickSideFromText and 65 more | 35, 213, 226, 237, 251, 253, 256, 275, 276, 288 | open |
| 256 | `parts/10-tracked-picks/24-handle-tracked-picks-action-click.js` 🔒 | 263 | hideTrackerDeleteConfirm, showTrackerDeleteConfirm, applyTrackedPickDeletion, deleteTrackedPickBySignature, bbSigEncode, bbSigDecode, handleTrackedPicksActionClick, bbEspnNotPlayed and 56 more | 9, 62, 239, 243, 248, 251, 270, 271, 273, 274 | open |
| 257 | `parts/10-tracked-picks/25-competition-matches-tracked-pick.js` | 71 | bbTrackedCompetitionIds, bbTrackedCompetitionIdentity, bbCompetitionMatchesTrackedPick, out, v, c, fixture, snapFixture and 27 more | 13, 36, 48, 103, 250, 256, 273, 274, 306, 325 | open |
| 258 | `parts/10-tracked-picks/26-archive-pull.js` | 324 | bbArchiveAlertThrottled, bbArchivePermanentFailure, bbArchiveUser, bbArchiveUrl, bbArchiveLog, bbArchiveCanonical, bbArchiveFingerprint, bbArchiveChecksum and 38 more | 3, 8, 48, 51, 58, 130, 169, 259, 260, 265 | open |
| 259 | `parts/10-tracked-picks/27-archive-flush-samples.js` | 321 | bbArchiveEmptyQueue, bbArchiveParseQueue, bbArchiveQueueMerge, bbArchiveEnsureQueueReady, bbArchiveLoadQueue, bbArchiveSaveQueue, bbArchiveQueueHas, bbArchiveQueueInsert and 17 more | 7, 57, 70, 106, 130, 235, 236, 258, 260, 404 | open |
| 260 | `parts/10-tracked-picks/28-add-tracked-picks.js` | 291 | bbArchiveScheduleTrackerBackup, bbArchiveBackupLedger, bbArchiveBoot, bbArchiveResolveConfig, bbArchiveBuildConfigSnapshot, bbArchiveStableConfigsBody, bbArchiveBackupConfigs, loadTrackedPicks and 28 more | 8, 36, 75, 106, 140, 148, 149, 197, 258, 259 | open |
| 261 | `parts/10-tracked-picks/29-tk3-fetch-server-state-inner.js` | 212 | withTrackerCacheBust, fetchTrackerJson, _armedFetch, bbTk3FetchChunks, bbTk3Serialize, bbTk3FetchServerState, bbTk3FetchServerStateInner, bbTk3PushDelta and 37 more | 234, 236, 242, 243, 244, 247, 262, 350, 420, 458 | open |
| 262 | `parts/10-tracked-picks/30-tk3-push-delta-inner.js` | 279 | bbTk3PushDeltaInner, cache, _revBefore, _revSteps, _breath, idx, deletedList, items and 42 more | 3, 7, 213, 236, 239, 243, 244, 248, 252, 261 | open |
| 263 | `parts/10-tracked-picks/31-live-fetch-json.js` 🔒 | 63 | bbLiveEspnDateKeys, bbLiveFetchJson, keys, addTs, d, parts, g, active and 4 more | 36, 42, 58, 59, 196, 236, 250 | open |
| 264 | `parts/10-tracked-picks/32-build-tracked-pick-payload-1-snapshot.js` | 238 | buildTrackedPickPayload, getSampleTierForMarket, getProjectionOnlyForMarket, getHasH2HForMarket, getVolatilityBucket, getInjuryBucketForPayload, getEdgeBucket, getLineBucket and 32 more | 8, 36, 48, 186, 197, 198, 213, 214, 265, 280 | open |
| 265 | `parts/10-tracked-picks/33-build-tracked-pick-payload-2-payload.js` | 212 | getPaceRiskForMarket, getDefFloorForMarket, sampleTier, projectionOnly, hasH2H, volatilityValue, volatilityBucket, injuryBucket and 16 more | 117, 194, 225, 239, 240, 258, 264, 290, 304, 412 | open |
| 266 | `parts/10-tracked-picks/34-auto-picks.js` | 132 | bbAutoPicksInstall, loadDone, saveDone, slotKey, onMain, relock, mainOf, toMainLine and 10 more | 3, 213, 240, 246, 248, 331, 375, 386, 404, 463 | open |
| 267 | `parts/10-tracked-picks/35-tracker-fullscreen.js` | 148 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 16 more | 42, 186, 289, 331, 387, 472 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 268 | `parts/11-settle-picks/01-shadow-settle-from-competition.js` | 66 | bbShadowSettle, bbShadowSettleFromCompetition, arr, a, open, comps, homes, home and 12 more | 134, 169, 241, 256, 271, 273, 402 | open |
| 269 | `parts/11-settle-picks/02-validate-manual-settlement-score.js` | 353 | isTrackerSupportedLeague, isWinnerMarketKey, bbMoreManual, manualSettlePlaceholder, manualSettleMarketLabel, combineManualTeamScores, normalizeManualSettleValue, bbSetManualSettlementViewportLock and 68 more | 12, 35, 36, 57, 116, 159, 169, 170, 175, 270 | open |
| 270 | `parts/11-settle-picks/03-apply-manual-settlement-to-tracked-pick.js` | 259 | settleTrackedPick, settleTrackedPickManualFull, applyManualSettlementToTrackedPick, pick, _sigMatch, score, _validation, _newClosing and 36 more | 192, 239, 240, 241, 242, 247, 248, 256, 269, 276 | open |
| 271 | `parts/11-settle-picks/04-is-pick-period-complete.js` | 118 | bbEarlyWrong, bbFinalSettled, bbFinalToCheck, bbEarlySettled, bbCheckWithFinal, bbEarlyToCheck, isPickPeriodComplete, D and 26 more | 35, 99, 113, 134, 256, 273, 274, 277, 305, 467 | open |
| 272 | `parts/11-settle-picks/05-apply-auto-settle-status.js` | 47 | bbIsCommitSafeSettlementStatus, applyAutoSettleStatus, queueSettleSave, g_settleSaveTimer, g_settleSavePicks, batch | 234, 239, 243, 248, 256, 271, 273, 277, 402 | open |
| 273 | `parts/11-settle-picks/06-settle-pending-picks-from-competition.js` | 242 | bbStatsSoon, settlePendingPicksFromCompetition, bbSettleNum, bbSettleScoresFromCompetition, bbSettleIsH1Market, bbTwoSides, bbWholeScore, bbSettleFtPlausible and 55 more | 44, 48, 53, 256, 257, 271, 272, 274, 275, 305 | open |
| 274 | `parts/11-settle-picks/07-settle-gate.js` | 246 | bbSettleGate, settleTrackedPickFromCompetition, bbScNorm, bbScNameMatch, bbScPeriodOfMarket, bbPeriodScorelineForPick, bbFinalWord, bbIsCompetitionFinalStatus and 46 more | 44, 53, 134, 256, 271, 273, 275, 277, 329, 464 | open |
| 275 | `parts/11-settle-picks/08-settle-tracked-pick-from-competition-core.js` | 341 | _settleTrackedPickFromCompetitionCore, completed, state, status, competitors, _curPeriod, _liveMeta, _feedRegP and 68 more | 35, 48, 134, 169, 204, 241, 255, 273, 274, 305 | open |
| 276 | `parts/11-settle-picks/09-record-settled-results-now.js` | 207 | bbTrackerResultDue, bbRealGameIds, bbAccuracyName, bbForgetSettledResult, bbRecordSettledResults, bbRecordSettledResultsNow, BB_GAME_CAN_END_MS, g_bbResultAskedAt and 42 more | 3, 12, 186, 237, 255, 270, 277, 288, 292, 404 | open |
| 277 | `parts/11-settle-picks/10-refresh-tracked-pick-results.js` | 383 | refreshTrackedPickResults, _bbSummaryOnce, active, archived, allBuckets, changed, changedPicks, _askNow and 59 more | 35, 87, 239, 240, 245, 248, 256, 271, 274, 276 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 278 | `parts/12-learner/01-learners-are-fully-automatic.js` | 93 | isActive, blocked, allowsMutation, ENABLED, VERSION, initAt, blockedLog, entry and 6 more | 104, 107, 120, 239, 253, 281, 283, 284, 311, 315 | open |
| 279 | `parts/12-learner/02-get-market-calibration-correction.js` | 76 | bbGetMarketCalibrationCorrection, bbApplyMarketCalibrationBin, p, strength, _cutMs, _asOfActive, raw, map and 12 more | 8, 12, 36, 123, 169, 256, 266, 271, 281, 290 | open |
| 280 | `parts/12-learner/03-tunable-param-registry.js` | 383 | injuryOpponentBoostMultiplier, resolveFtSeries, inj, f, BB_LIVE_FORM_WINDOW, limit, contextData, manual and 2 more | 68, 150, 154, 156, 165, 186, 194, 195, 197, 198 | open |
| 281 | `parts/12-learner/04-set-tunable-param.js` | 308 | bbClampRegistryValue, loadTunableParamRegistryOverrides, saveTunableParamRegistryOverrides, loadTunableParamLeagueOverrides, saveTunableParamLeagueOverrides, bbStaticSeedVolLimit, pruneUnverifiedLeagueOverrideDrift, getTunableParam and 44 more | 15, 33, 34, 36, 55, 136, 282, 283, 288, 348 | open |
| 282 | `parts/12-learner/05-mark-tuner-proposal-freshness.js` | 175 | getTunerScopeKey, getTunerConfigSnapshot, getConfigFingerprintSafe, getStoredTunerProposalRaw, markTunerProposalFreshness, getTunerProposalStatus, recordTunerAppliedHistory, createTunerProposalRecord and 26 more | 150, 212, 231, 280, 281, 283, 288, 290, 332, 347 | open |
| 283 | `parts/12-learner/06-apply-tuner-proposal.js` | 295 | applyTunerProposal, getParam, initLeagueOverridesFromDefaults, _frzG18, scopeKey, rawProposal, proposal, forMarket and 31 more | 1, 150, 281, 282, 288, 311, 314, 328, 334, 348 | open |
| 284 | `parts/12-learner/07-refresh-all-market-ece-from-tracker.js` | 172 | getTotalSettledCountForLeagueMarket, testConfigurationSignificance, calculateCalibrationMetrics, bbPlainStore, recordMarketECE, recordMarketCalibrationBins, refreshAllMarketECEFromTracker, all and 32 more | 1, 36, 71, 73, 150, 169, 231, 237, 255, 256 | open |
| 285 | `parts/12-learner/08-edge-mining.js` | 210 | bbMatchupProfiles, bbEdgeMining, fin, wilson, p, out, list, buckets and 21 more | 169, 183, 286, 299, 331, 336 | open |
| 286 | `parts/12-learner/09-start-finish-tendency.js` | 229 | bbStartFinishTendency, updateEnginePerformanceScore, parseFinalScore, fin, wilson, p, tendOf, m and 33 more | 9, 48, 164, 169, 186, 237, 238, 239, 253, 336 | open |
| 287 | `parts/12-learner/10-evaluate-pick-with-params.js` | 251 | actualForMarket, evaluatePickWithParams, buildRecordFromEval, _seededRandom, seededShuffle, assertInvariant, computeRMSE, pairedBootstrapTest and 59 more | 99, 130, 169, 197, 198, 231, 234, 240, 288, 303 | open |
| 288 | `parts/12-learner/11-run-coordinate-ascent-tuner.js` | 300 | _getCanaryHealth, checkTunerCanaries, runCoordinateAscentTuner, getPhase2ActivationState, canaries, c, league, health and 68 more | 1, 237, 239, 253, 255, 276, 281, 282, 283, 287 | open |
| 289 | `parts/12-learner/12-observed-league-margin-threshold.js` | 75 | bbVerifiedLeagueParam, bbProtectedEdgeFloor, bbObservedLeagueMarginThreshold, _bbLeagueFtEdge, _ro, lk, e, P and 26 more | 1, 7, 8, 15, 33, 36, 123, 218, 237, 288 | open |
| 290 | `parts/12-learner/13-get-live-config-fingerprint.js` | 69 | normalizeModelVersion, getCurrentModelVersion, getCurrentPipelineCompatId, bbPipelineCompatIdOf, getLiveConfigFingerprint, djb2Hash, bbCanonicalJson, bbCyrb53 and 14 more | 35, 36, 170, 195, 222, 234, 237, 265, 282, 304 | open |
| 291 | `parts/12-learner/14-get-bucket-reliability-score.js` | 48 | getBucketReliabilityScore, getBucketReliabilityTier, getStabilizedBucketWinRate, getBucketSignalStrength, getBucketSignalDirection, getBucketActionability, n, w and 5 more | 169, 239, 299 | open |
| 292 | `parts/12-learner/15-collapse-picks-to-event-observations.js` | 85 | bbCollapsePicksToEventObservations, bbMeanEventWinFraction, bbEventMeanStandardError, runOutOfSampleValidation, persistOutOfSampleValidationResult, groups, outcome, directEventId and 15 more | 35, 36, 123, 130, 237, 270, 276, 282, 286, 412 | open |
| 293 | `parts/12-learner/16-line-score.js` | 10 | bbLineScore, x, BB_MIN_WIN_RATE | 35, 183, 309, 315, 316, 319, 340 | open |
| 294 | `parts/12-learner/17-learner-1-al-safe-clone.js` | 272 | installBBAutonomousLearner, bbALStores, bbALNowIso, bbALYieldToBrowser, bbALInvalidateCaches, bbALMarkSizeEstimateDirty, bbALNum, bbALDateMs and 84 more | 295, 296, 297, 298, 302, 307, 309, 311, 312, 317 | open |
| 295 | `parts/12-learner/18-learner-2-al-vault-flush-run.js` | 311 | bbALVaultFetch, bbIRServerEnable, bbIRServerCardRow, bbIRServerStatus, bbIRProgressStripHtml, bbIRPullTwins, bbALVaultMetaSig, bbALVaultQueueMeta and 49 more | 7, 53, 200, 236, 294, 296, 297, 298, 300, 336 | open |
| 296 | `parts/12-learner/19-learner-3-al-vault-restore.js` | 395 | bbALVaultList, bbALVaultFile, bbALVaultIdSetLoad, bbALVaultIdSetSave, bbALDeviceCopy, bbALSealCompact, bbALBusyForUser, bbALWaitIdle and 82 more | 175, 200, 235, 294, 295, 298, 302, 317, 387, 463 | open |
| 297 | `parts/12-learner/20-learner-4-al-seal-original-prediction-snapshot.js` | 284 | bbALVaultScheduleRestore, bbALSaveMeta, bbALFlushFallbackBatchWrites, bbALFreezeDeep, bbALSnapshotHashValid, bbALFrozenSnapshotMarket, bbALSealOriginalPredictionSnapshot, bbALGoneSave and 34 more | 294, 295, 298, 300, 302, 303, 304, 307, 312, 317 | open |
| 298 | `parts/12-learner/21-learner-5-al-put-batch.js` | 297 | bbALPutBatch, bbALSaveBatch, bbALRecomputeBatch, bbIRLoadState, bbIRPersistState, bbIRNormLg, bbIRTeamKey, bbIRPushGame and 47 more | 36, 99, 212, 294, 295, 296, 297, 299, 300, 301 | open |
| 299 | `parts/12-learner/22-learner-6-ir-repair-market.js` | 260 | bbIRWindow, bbIRStoredTeamDelta, bbIRRepairMarket, bbIRMemoryMatchFor, bbIRRecoverProvenance, bbInputRepairStatus, bbIRSaver, once and 44 more | 1, 6, 53, 112, 298, 300, 333, 354, 408, 440 | open |
| 300 | `parts/12-learner/23-learner-7-input-repair-run.js` | 296 | bbInputRepairRun, bbALDeleteBatches, bbALRowHasNoLine, bbALPurgeNoLineRecords, st, runState, unsaved, auditOnly and 41 more | 3, 53, 106, 112, 294, 295, 297, 298, 299, 301 | open |
| 301 | `parts/12-learner/24-learner-8-al-purge-unsettled-records.js` | 268 | bbALPurgeUnsettleableRecords, bbALPurgeUnsettledRecords, bbALUnrepairableIds, bbALPurgeUnrepairableRecords, bbALEstimateBatchBytes, bbALRefreshSizeEstimate, bbALUpdateBatchSizeEstimate, bbALNotify and 34 more | 57, 106, 124, 169, 200, 238, 294, 298, 300, 302 | open |
| 302 | `parts/12-learner/25-learner-9-al-init.js` | 308 | bbALInit, bbALMergeMeta, bbALAddBatch, bbALGetLegacyTrackerState, bbALLegacyMarketKey, myGen, _noCache, _failOpen and 18 more | 8, 70, 194, 294, 296, 297, 301, 304, 317, 415 | open |
| 303 | `parts/12-learner/26-learner-10-al-legacy-actual-value.js` | 165 | bbALLegacyActualValue, bbALTryLegacyMigration, bbALScheduleLegacyMigration, bbALReadInputNames, bbALInferSide, bbALReason, bbALGateClass, bbALCaptureVisibleInputs and 37 more | 145, 146, 169, 186, 194, 287, 294, 297, 304, 318 | open |
| 304 | `parts/12-learner/27-learner-11-al-capture-prediction-batch.js` | 334 | bbALCapturePredictionBatch, finalPicks, meta, league, names, roleA, r, capturedAtMs and 50 more | 48, 109, 203, 265, 294, 303, 307, 315, 322, 463 | open |
| 305 | `parts/12-learner/28-learner-12-al-competition-scores.js` | 245 | bbALResolveTeamARole, bbALSides, bbALCompetitionScores, bbALMoreGame, bbALActualForMarket, bbALWouLegs, bbALScoreWinnerTotal, bbALScoreResult and 72 more | 35, 245, 271, 273, 275, 294, 306, 307, 317, 464 | open |
| 306 | `parts/12-learner/29-learner-13-al-settle-from-competition.js` | 291 | bbALSettleFromCompetition, bbALQxStoreMatches, bbALQxSyntheticCompetition, bbALVenueBackfillFromQxStore, final, _notPlayed, _settleStatus, eid and 39 more | 5, 48, 57, 103, 134, 169, 294, 297, 305, 307 | open |
| 307 | `parts/12-learner/30-learner-14-al-settle-from-qx-store.js` | 253 | bbALSettleFromQxStore, bbALRoleKept, bbALFrozenMarketIntegrity, bbALRecordPregameEligible, bbALLatestByEventMarket, bbALAllMarketRows, bbALAllTrainingRows, bbALForecastErrorProjectionForMarket and 53 more | 1, 294, 297, 304, 305, 306, 308, 311, 316, 317 | open |
| 308 | `parts/12-learner/31-learner-15-al-forecast-error-profile.js` | 282 | bbALForecastFeatureValue, bbALForecastFeatureCorrelation, bbALForecastErrorStats, bbALForecastErrorProfile, bbALGateAllowedForThreshold, bbALGetThresholdEvents, f, fv and 47 more | 1, 6, 35, 36, 53, 294, 304, 307, 309, 317 | open |
| 309 | `parts/12-learner/32-learner-16-al-analyze-threshold-bucket.js` | 290 | bbALSettledGateIndex, bbALScoreEventAtMultiplier, bbALBootCi, bbALEvaluateMultiplier, bbALAnalyzeThresholdBucket, bbALTeamKeys, bbALPairKey, bbALClamp and 62 more | 47, 105, 145, 159, 294, 304, 308, 310, 311, 317 | open |
| 310 | `parts/12-learner/33-learner-17-al-fit-bias-with-validation.js` | 289 | bbALEstimateCorrection, bbALFitBiasWithValidation, bbALBuildSampleFromPick, bbALRecalcProbability, bbALBuildPickForEdge, bbALCanReviveNoPlay, bbBrShadowEvaluate, bbALApplyProjectionCorrections and 38 more | 117, 170, 186, 195, 294, 309, 311, 313, 315, 372 | open |
| 311 | `parts/12-learner/34-learner-18-al-train-all.js` | 318 | bbALFirstId, bbALBatchCompetitionId, bbALBatchSeasonId, bbALScheduleTraining, bbALTrainAll, bbALCheckCanaries, v, b and 31 more | 3, 48, 57, 194, 200, 283, 294, 307, 309, 310 | open |
| 312 | `parts/12-learner/35-learner-19-al-import-file.js` | 347 | bbALExport, bbALTunHash, bbALInternTunables, bbALStreamBatches, bbALApplyLearner, bbALAwaitPersistenceSettled, bbALAfterMerge, bbALCloneForImport and 44 more | 134, 175, 200, 240, 247, 294, 297, 337, 347, 417 | open |
| 313 | `parts/12-learner/36-al-render-page-1-recent-html.js` | 65 | bbALBuildCodeSnippet, bbALRenderStatusPill, bbALRenderPage, multiplier, models, stats, allMarkets, latest and 24 more | 57, 105, 141, 169, 175, 200, 294, 310, 314, 315 | open |
| 314 | `parts/12-learner/37-al-render-page-2.js` | 3 |  | 55, 57, 81, 155, 186, 200, 283, 294, 313, 387 | open |
| 315 | `parts/12-learner/38-learner-23-bbo-snapshot-estimator.js` | 269 | bbALForceTrain, bbRenderLearnerPage, bbLiveChangeCount, bbRenderLearnerSection, bbALOpenConfigPage, bbALSetMode, bboCdf, bboGroup and 42 more | 12, 106, 109, 294, 304, 310, 313, 316, 317, 372 | open |
| 316 | `parts/12-learner/39-learner-24-bbo-backtest.js` | 318 | bboBacktest, bboCells, bboBinomP, bboFdr, bboNull, bboWhy, bboFunnel, bboHash and 42 more | 200, 293, 294, 296, 297, 304, 307, 308, 315, 317 | open |
| 317 | `parts/12-learner/40-learner-25-br-run.js` | 353 | bboReadinessHtml, bboNorm, bbBrSave, bbBrLog, bbBrWilson, bbBrEngineFp, bbBrCheckEra, bbBrRows and 67 more | 170, 294, 296, 297, 305, 309, 315, 316, 318, 335 | open |
| 318 | `parts/12-learner/41-learner-26-br-render.js` | 213 | bbBrApply, bbBrRender, bbBrRepairLegacyActuals, bbBrCapAudit, bbBrTick, traps, mk, side and 38 more | 3, 186, 213, 294, 297, 303, 310, 317, 335, 338 | open |
| 319 | `parts/12-learner/42-omega-1-boot-ci.js` | 285 | installBBOmega, sdOf, erf, lgamma, betacf, betaCdf, cyrb53, bbOmegaLookAlpha and 53 more | 293, 320, 321, 324, 325, 327, 329, 331, 332, 335 | open |
| 320 | `parts/12-learner/43-omega-2-hist-event-row.js` | 309 | kvSet, kvGet, histCpSave, histCpLoad, histBatchId, histBatchKey, histRecoverySummary, histFixtureMeta and 58 more | 5, 48, 57, 70, 319, 321, 323, 324, 337, 414 | open |
| 321 | `parts/12-learner/44-omega-3-recover-historical-ledger.js` | 305 | recoverHistoricalLedger, cp, processed, st, store, touchedFacts, writeOwnFacts, fresh and 28 more | 57, 70, 96, 109, 304, 319, 320, 322, 335, 337 | open |
| 322 | `parts/12-learner/45-omega-4-load-facts.js` | 349 | alReady, cfgSnapshot, checkEra, checkCfg, probationActive, corrScale, allRowsRaw, latestPerEventMarket and 57 more | 53, 304, 323, 327, 328, 329, 333, 335, 336, 337 | open |
| 323 | `parts/12-learner/46-omega-5-build-facts.js` | 304 | buildFacts, canonToks, canonIndex, resolveTeam, games, teamId, rawId, canonical and 50 more | 1, 3, 53, 95, 96, 121, 320, 322, 324, 325 | open |
| 324 | `parts/12-learner/47-omega-6-mem-predict.js` | 274 | leagueBase, fixtureUt, teamSide, memPredict, playRows, segKeys, thetaGrid, upper and 41 more | 109, 193, 304, 319, 320, 322, 323, 325, 332, 337 | open |
| 325 | `parts/12-learner/48-omega-7-run-lab.js` | 287 | evalTheta, breath, budgetYield, runLab, plays, diffs, M, r and 38 more | 3, 69, 70, 88, 154, 159, 319, 323, 324, 337 | open |
| 326 | `parts/12-learner/49-omega-8-core-proj.js` | 298 | applyLabResult, captureSeries, bbOmegaQxSeriesIndex, bbOmegaQxPeriodPts, bbOmegaQxSeriesFor, extractSeries, bbMeetPairs, coreProj and 64 more | 134, 135, 239, 241, 280, 282, 299, 304, 327, 337 | open |
| 327 | `parts/12-learner/50-omega-9-run-core-lab.js` | 291 | runCoreLab, compOf, f, v, out, lgOf, raw, latest and 63 more | 48, 57, 109, 215, 256, 278, 282, 319, 322, 326 | open |
| 328 | `parts/12-learner/51-omega-10-core-canary.js` | 271 | coreCanary, coreWeight, tunerAutopilot, eceOf, logLoss, fitPlattLite, calibRows, refitCalibration and 59 more | 8, 55, 57, 105, 283, 304, 322, 331, 333, 337 | open |
| 329 | `parts/12-learner/52-omega-11-catch-up-settle.js` | 275 | bbALMemoryCompetitionFor, fetchCompetitionFor, pendingLedgerEvents, catchUpSettle, bbSettleServerEnable, settleResultNotNeeded, b0, F and 40 more | 35, 42, 87, 274, 319, 322, 330, 333, 335, 337 | open |
| 330 | `parts/12-learner/53-omega-12-settle-pull.js` | 228 | bbWaitingGamesSave, bbWaitingGamesLoad, bbWaitingGamesCapture, bbWaitingGamesMarketLabel, pending, againIds, againNow, pendingIds and 34 more | 87, 106, 113, 186, 261, 266, 279, 300, 329, 331 | open |
| 331 | `parts/12-learner/54-omega-13-watchdog.js` | 382 | bbRenderWaitingGames, storageGuard, changepoints, watchdog, body, saved, snap, live and 70 more | 1, 192, 251, 266, 285, 310, 318, 319, 328, 330 | open |
| 332 | `parts/12-learner/55-omega-14-learner-change-report.js` | 292 | hardcodePack, bbLearnerChangeReport, liveWalk, metaTime, blendDelta, postGate, onCapture, noteError and 42 more | 15, 48, 51, 255, 282, 319, 324, 333, 336, 337 | open |
| 333 | `parts/12-learner/56-omega-15-css.js` | 107 | runJob, tick, sig, rows, res, histLastCheckAt, stale, CSS and 2 more | 3, 70, 81, 299, 322, 328, 329, 331, 332, 337 | open |
| 334 | `parts/12-learner/57-omega-16-info.js` | 103 | showInfo, closeInfo, INFO, lastInfoTrigger, overlay, title, body, d and 3 more | 200, 283, 288, 319, 331, 335, 336, 337, 374, 395 | open |
| 335 | `parts/12-learner/58-omega-17-learning-hub-html.js` | 230 | rejectedLab, learningHubHtml, bbOmegaSettleCoverageSection, all, sig, CLS, MIN, k and 56 more | 200, 239, 304, 317, 318, 319, 321, 322, 329, 336 | open |
| 336 | `parts/12-learner/59-omega-18-render.js` | 142 | render, j, row, infoBtn, sec, metric, sm, statusClass and 28 more | 91, 239, 241, 285, 286, 295, 322, 331, 335, 410 | open |
| 337 | `parts/12-learner/60-omega-19.js` | 239 | refreshUi, captureDetailsState, restoreDetailsState, ensureLearnerInfoButtons, boot, uiT, state, key and 33 more | 310, 312, 319, 320, 321, 322, 324, 328, 332, 333 | open |
| 338 | `parts/12-learner/61-learner-copy.js` | 215 | sleep, fallbackCopy, bbCopyControlText, ta, t, panel, doneLabel, prior and 40 more | 8, 9, 83, 203, 213, 288, 299, 318, 336, 387 | open |
| 339 | `parts/12-learner/62-learner-mode-at-start.js` | 17 | _frzG13, state | 278, 294, 315, 337 | open |
| 340 | `parts/12-learner/63-edge-lab-1-ledger-rows.js` | 274 | bbEdgeLabModule, num, lc, esc, pct, fx, sgn, $ and 47 more | 1, 304, 317, 341, 342, 343, 344, 345, 347, 371 | open |
| 341 | `parts/12-learner/64-edge-lab-2-replay-scope.js` | 300 | replayScope, shDecided, computeScopes, releaseEpoch, relStore, scopeSig, scopeSigNow, scopes and 32 more | 47, 109, 143, 186, 189, 213, 304, 340, 344, 345 | open |
| 342 | `parts/12-learner/65-edge-lab-3-calibration.js` | 340 | calibration, pickSide, sideDir, parseLines, loadEvent, captureClosing, clvData, split and 55 more | 8, 75, 104, 106, 117, 192, 340, 343, 344, 346 | open |
| 343 | `parts/12-learner/66-edge-lab-4-render-pause.js` | 259 | registerTab, buildTabs, table, cls, renderClv, recRow, topGroups, groupBy and 32 more | 34, 42, 121, 191, 213, 266, 340, 342, 344, 347 | open |
| 344 | `parts/12-learner/67-edge-lab-5.js` | 86 | wire, closing, bbEdgeLab, bbApplyAutoPauseGate | 3, 7, 204, 227, 240, 336, 340, 341, 342, 343 | open |
| 345 | `parts/12-learner/68-edge-lab-two-1-w.js` | 294 | bbEdgeLab2Module, ago, loadS, saveS, fail, send, start, scopesSource and 38 more | 8, 113, 121, 186, 237, 240, 340, 341, 346, 347 | open |
| 346 | `parts/12-learner/69-edge-lab-two-2-line-watch-tick.js` | 286 | renderQuality, rec, notifPerm, notify, tell, pay, settledWatch, rememberAlert and 45 more | 1, 103, 113, 186, 194, 242, 342, 345, 347, 484 | open |
| 347 | `parts/12-learner/70-edge-lab-two-3-render-tools.js` | 250 | toCsv, stamp, z, deliver, exportPicksCsv, exportLedgerCsv, exportBackup, restoreFrom and 31 more | 3, 238, 242, 248, 282, 312, 340, 343, 345, 346 | open |
| 348 | `parts/12-learner/71-learn-tidy.js` | 124 | bbLearnTidyInstall, opened, boxKey, glance, liveEntries, tunerLive, learnedNow, honestTop and 11 more | 1, 15, 35, 59, 60, 61, 62, 281, 283, 372 | open |

## 13. Brain that works in the background

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 349 | `parts/ORDER-shared-bb-evidence-engine.js` | 13 |  | 288, 299 | open |
| 350 | `parts/13-background-brain/01-shadow-slate-guard.js` | 91 | bbShadowSlateGuard, markedUpload, allowed, workerRoute, unneeded, on, nativeFetch, verifyingOnly and 12 more | 1, 3, 7, 113, 119, 121, 261, 374, 376, 377 | open |
| 351 | `parts/13-background-brain/02-last5-shadow-log-veto.js` | 63 | bbLast5ShadowMarginSide, bbLast5ShadowLogVeto, roleA, pickA, form, entry, h2h, pickText and 2 more | 109, 123, 169, 171, 175, 190, 191, 234 | open |
| 352 | `parts/13-background-brain/03-resolve-team-venue-is-home.js` 🔒 | 212 | bbPackFetchPair, bbSlateResetForLeague, bbSlateCollect, bbSlateEligible, bbSlateFetch, bbPreloadSlate, bbPackTouch, bbSlateTimer and 26 more | 3, 7, 36, 49, 54, 59, 60, 61, 63, 73 | open |
| 353 | `parts/13-background-brain/04-shadow-veto-lab.js` | 105 | esc, readArr, agg, stats, table, renderTab, a, settled and 17 more | 191, 340, 343, 344, 374 | open |
| 354 | `parts/13-background-brain/05-point-in-time-window.js` | 266 | spendAlpha, num, isMs, lower, normName, mean, sd, round and 19 more | 48, 55, 57, 299, 335, 355, 358, 359, 360, 366 | open |
| 355 | `parts/13-background-brain/06-flatten.js` | 268 | sideOf, gradeOf, pickActual, savedPickOf, actualOf, pairClean, seriesOf, seriesDepth and 14 more | 109, 186, 239, 304, 354, 356, 357, 358, 360, 366 | open |
| 356 | `parts/13-background-brain/07-coverage-matrix.js` | 287 | tierOf, coverageMatrix, bucket, recencyBlendMean, coreProjection, wavg, fin, h2hWeight and 14 more | 1, 48, 53, 55, 57, 150, 355, 357, 361, 366 | open |
| 357 | `parts/13-background-brain/08-complete-games.js` | 244 | rawOf, deltaReplay, codeId, plus, formOf, median, averagesOf, completeGames and 19 more | 67, 96, 355, 356, 358, 359, 360, 361, 363, 366 | open |
| 358 | `parts/13-background-brain/09-projection-experiment.js` | 243 | projectionPrior, uniqEvents, exclusionTally, fingerprintOf, dataFingerprint, stampExperiment, frozenOf, hypothesisOf and 14 more | 57, 155, 195, 354, 355, 357, 359, 360, 361, 366 | open |
| 359 | `parts/13-background-brain/10-threshold-experiment.js` | 210 | thresholdExperiment, gains, advReplay, advancedExperiment, err, diffs, thresholdMultExperiment, calibrationLab and 3 more | 57, 186, 195, 200, 234, 354, 357, 358, 361, 366 | open |
| 360 | `parts/13-background-brain/11-canary-monitor.js` | 261 | teamMarketMemory, shadowVetoLab, slimFeatures, slimBatch, mixtureRho, asObs, clusteredSigma2, harmSequence and 17 more | 109, 145, 304, 354, 355, 357, 358, 361, 366, 367 | open |
| 361 | `parts/13-background-brain/12-advance-promotions.js` | 257 | incumbentOf, incumbentKey, freshDiffs, scopeWho, promotionExplain, syncMirror, newEntry, validateRegistry and 10 more | 1, 7, 9, 356, 357, 358, 359, 360, 366, 367 | open |
| 362 | `parts/13-background-brain/13-honest-walk.js` | 201 | legacyLive, livePromotionFor, live, pack, controlRepeatedTesting, honestSide, honestRow, honestRows and 17 more | 57, 71, 134, 195, 200, 239, 363, 364, 366, 372 | open |
| 363 | `parts/13-background-brain/14-rated-report.js` | 140 | honestDrift, honestReport, tidy, soundRate, ratedNumbers, pair, ratedGame, pairs and 9 more | 71, 133, 181, 200, 202, 248, 357, 362, 364, 366 | open |
| 364 | `parts/13-background-brain/14a-centre.js` | 106 | betterShifts, betterGame, betterQuarters, centreParams, centreHeight, centreSd, centreChance, centrePair and 7 more | 133, 134, 181, 182, 204, 222, 362, 363, 366, 372 | open |
| 365 | `parts/13-background-brain/14b-exam.js` | 41 | examRows, examBlock, examReport | 66, 240, 325, 340, 362, 366 | open |
| 366 | `parts/13-background-brain/15-run-all.js` | 173 | runAll, inc, liveThreshold | 354, 356, 357, 358, 359, 360, 361, 362, 363, 364 | open |
| 367 | `parts/13-background-brain/16-evidence-runner-1-live-changes-html.js` | 213 | bbEvidenceRunnerInstall, esc, pct, whole, trim, batches, thresholds, engineSource and 16 more | 3, 57, 70, 81, 360, 361, 368, 369, 371, 372 | open |
| 368 | `parts/13-background-brain/16b-exam-html.js` | 18 | examHtml | 186, 213, 240, 248, 367, 371 | open |
| 369 | `parts/13-background-brain/16c-centre-html.js` | 14 | centreHtml | 186, 213, 248, 340, 367, 371, 387, 483 | open |
| 370 | `parts/13-background-brain/16d-health-html.js` | 16 | pullHealth, healthHtml, healthNow | 3, 121, 186, 213, 248, 265, 288, 367, 371 | open |
| 371 | `parts/13-background-brain/17-evidence-runner-2-card-html.js` | 168 | ratingsHtml, formulaHtml, brainHtml, backtestHtml, cardHtml, render, evOpen, prevRender and 2 more | 34, 35, 57, 75, 81, 113, 186, 193, 340, 367 | open |
| 372 | `parts/13-background-brain/18-evidence-promotion.js` | 291 | bbEvidencePromotionInstall, add, E, lower, killed, resting, parseSeries, seriesFor and 23 more | 3, 117, 204, 222, 310, 315, 348, 362, 364, 367 | open |
| 373 | `parts/13-background-brain/19-specials.js` | 39 | pull, fresh, good, pair, sure, rowOf, facing, picksFor and 4 more | 3, 35, 134, 202, 204, 216, 248, 305, 350, 356 | open |
| 374 | `parts/13-background-brain/20-fast-repredict.js` | 300 | bbFastRepredictInstall, fieldEls, marketEls, jclone, jsonOf, plainOf, baseline, storeSlice and 41 more | 35, 51, 121, 131, 137, 216, 304, 317, 376, 377 | open |
| 375 | `parts/13-background-brain/21-ready.js` | 158 | bbReadyInstall, disk, take, use, join, joined, deleted, extra and 13 more | 9, 34, 35, 36, 196, 203, 266, 385, 386, 392 | open |
| 376 | `parts/13-background-brain/22-shadow-slate-1-book-plan.js` | 235 | bbShadowSlateInstall, save, log, sleep, waitFor, withTimeout, lk, providerFor and 34 more | 3, 8, 35, 48, 115, 216, 304, 350, 374, 377 | open |
| 377 | `parts/13-background-brain/23-shadow-slate-2-main.js` | 265 | main, nearWorkerCap, collectCapHit, finishSlate, predictAndUpload, awaitFastVerdicts, learnedSettings, verifyFast and 12 more | 3, 57, 115, 116, 121, 143, 194, 350, 374, 376 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 378 | `parts/14-auto-parlay/01-page-ap-modal.html` | 85 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more | 81, 186, 383 | open |
| 379 | `parts/14-auto-parlay/02-load.js` | 310 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 44 more | 48, 380, 384, 386, 387, 388, 389, 390, 392, 393 | open |
| 380 | `parts/14-auto-parlay/03-ap-attach-sporty-book.js` | 278 | saveNow, save, flushSaveNow, hydrateFromIdb, gradeRank, usedLine, isFullPlay, strength and 53 more | 170, 186, 240, 379, 381, 382, 385, 386, 389, 393 | open |
| 381 | `parts/14-auto-parlay/04-ap-resolve-sporty-book-async.js` | 323 | apResolveSportyBookAsync, bestOfGame, dirOfCand, leagueTier, normLg, sideDir, buildTrackRecord, add and 44 more | 3, 8, 36, 117, 380, 382, 385, 393, 394, 475 | open |
| 382 | `parts/14-auto-parlay/05-select-parlay-ex.js` | 298 | getTrack, getTrackCached, shrinkRes, calibrate, candKey, selectParlayEx, rank, better and 62 more | 44, 49, 380, 381, 383, 388, 389, 393, 475, 482 | open |
| 383 | `parts/14-auto-parlay/06-draw-leagues-all.js` | 331 | matchSportyTournamentToLeague, spCache, spBase, spFresh, allFresh, spDayKeyOfMs, bbMatchBookTournamentToLeague, bbAllLeaguesForDay and 52 more | 3, 48, 107, 382, 384, 386, 392, 393, 396, 471 | open |
| 384 | `parts/14-auto-parlay/07-predict-one-now.js` | 316 | leagueLabel, readFixtureOptions, hasFixture, ensureFixtures, apFindSameGame, apOfDay, apToDay, discover and 46 more | 9, 115, 200, 379, 383, 385, 386, 387, 392, 393 | open |
| 385 | `parts/14-auto-parlay/08-ap-tracked-picks-for.js` | 294 | apHasLines, apNoLineGame, apKeepReady, apBookTurn, go, apFinishGame, apTrackedPicksFor, apShadowNormalizeName and 40 more | 36, 203, 213, 375, 380, 381, 384, 386, 387, 393 | open |
| 386 | `parts/14-auto-parlay/09-ap-shadow-slate-picks-for.js` | 267 | apShadowHasLine, apLoadShadowFastDay, apRowUsable, apReadyGames, apReadyLeagues, apBrokenGame, apNoAnswer, apReadyBeats and 19 more | 203, 213, 375, 380, 384, 385, 387, 392, 393, 463 | open |
| 387 | `parts/14-auto-parlay/10-run-loop.js` | 339 | apIntentGet, apAutoResume, apAutoResumeSoon, apNotifyDone, apAskNotifyOnce, runLoop, pauseRun, counts and 37 more | 48, 216, 296, 314, 384, 385, 386, 388, 392, 393 | open |
| 388 | `parts/14-auto-parlay/11-render-all-games.js` | 326 | lineOf, apStoredHasH2HFail, apNoGamesText, renderAllGames, candidates, addCandidate, candidateRank, liveStatusRows and 60 more | 44, 186, 379, 380, 382, 387, 389, 390, 391, 393 | open |
| 389 | `parts/14-auto-parlay/12-sporty-validate-live-selection.js` 🔒 | 317 | slipStats, parlayText, bbSportyValidateLiveSelection, liveCheck, bookBaseUrl, legName, usedAlready, bookIdOf and 63 more | 44, 104, 105, 113, 380, 390, 391, 393, 475, 481 | open |
| 390 | `parts/14-auto-parlay/13-book-slip-now.js` | 292 | bookSafe, bangCode, bangHtml, postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox and 47 more | 58, 81, 98, 106, 113, 379, 388, 389, 391, 393 | open |
| 391 | `parts/14-auto-parlay/14-run-split.js` | 306 | multiKey, multiN, askGone, setMultiN, updateMultiHint, setMultiMode, renderMultiTools, randomInt and 45 more | 60, 81, 106, 113, 155, 159, 186, 388, 389, 390 | open |
| 392 | `parts/14-auto-parlay/15-bind.js` | 412 | copyText, fallback, apSportyBoard, apBoardFilter, openLeagues, closeLeagues, drawLeagues, setLeague and 47 more | 3, 42, 103, 375, 379, 383, 384, 386, 387, 393 | open |
| 393 | `parts/14-auto-parlay/16-bb-auto-parlay.js` | 128 | init, m, __bbApShowAllRows, __bbParlaySuppressAutoload, __bbFixtureFetchP, BBAutoParlay | 380, 381, 382, 383, 384, 385, 386, 387, 389, 392 | open |
| 394 | `parts/14-auto-parlay/17-ticket-book.js` | 54 | digits, lineOf, sideOf, startOf, teamsMatch, identityFor, bbTicketBook | 103, 104, 105, 106, 109, 123, 240, 250, 320, 381 | open |
| 395 | `parts/14-auto-parlay/18-lock-rank.js` | 151 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 10 more | 1, 129, 140, 175, 189, 195, 200, 239, 258, 334 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 396 | `parts/15-results-and-reports/01-results-by-match.js` | 216 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install, allRows and 17 more | 9, 81, 186, 213, 237, 245, 251, 255, 383, 484 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 397 | `parts/16-debug/01-cloudflare-count.js` | 17 | bbUsageFmt, bbUsageBadgeHtml, bbUsageRefresh, g_bbUsage | 3, 121, 186, 383, 387, 403 | open |
| 398 | `parts/16-debug/02-early-debug.js` | 78 | earlyEngineDebug, replay, bbToDate12, bbFmt12Time, bbFmt12DateTime, queue, attempts, BB_MON_SHORT and 13 more | 1, 8, 48, 63, 64, 150, 170, 192, 196, 217 | open |
| 399 | `parts/16-debug/03-last5-build-form-window-diagnostics.js` | 49 | bbLast5BuildFormWindowDiagnostics, dirWord, S, summarize, seen, valid, isRecord, value and 2 more | 1, 124, 130, 154, 171, 175, 239, 275, 280, 304 | open |
| 400 | `parts/16-debug/04-classify-engine-diagnostic.js` | 140 | bbEngineDiagnosticContext, bbClassifyEngineDiagnostic, bbEngineDiagnosticSignature, bbCaptureEngineErrorNote, out, ls, fs, opt and 13 more | 7, 8, 57, 67, 88, 105, 113, 121, 138, 389 | open |
| 401 | `parts/16-debug/05-loss-forensics.js` | 99 | bbLossForensics, fin, wilsonLow, p, out, list, plays, cats and 10 more | 169, 286, 331, 335, 336 | open |
| 402 | `parts/16-debug/06-tracker-debug.js` | 63 | isTrackerPicksView, isTrackerReportView, isTrackerDebugView, isTrackerConfigsView, isTrackerHealthView, trackerDebug, renderTrackerDebugPanel, stamp and 8 more | 8, 9, 217, 239, 242, 244, 251, 403, 404, 406 | open |
| 403 | `parts/16-debug/07-debug-panel.js` | 267 | renderEngineDebugPanel, esc, log, clear, toggleFilter, copy, _render, open and 47 more | 8, 54, 87, 99, 121, 210, 217, 232, 402, 404 | open |
| 404 | `parts/16-debug/08-trigger-tracker-military-raid.js` | 270 | triggerTrackerMilitaryRaid, getDebugSeverity, getDebugSeverityClass, isIgnoredEngineWatchLine, maybeReadH2HEnabled, summarizeFetchMetaForDebug, summarizeFixtureMetaForDebug, summarizeParsedForDebug and 42 more | 8, 9, 186, 197, 198, 218, 230, 234, 402, 403 | open |
| 405 | `parts/16-debug/09-copy-tracker-data.js` | 28 | copyTrackerData, copyConfigsData, text | 9, 236, 404 | open |
| 406 | `parts/16-debug/10-render-header-error-state.js` | 100 | syncTrackerModalView, setTrackerModalView, toggleTrackerDebugView, toggleTrackerConfigsView, toggleTrackerHealthView, renderHeaderErrorState, setFetchInputErrors, setFetchAuditIssues and 18 more | 8, 9, 42, 45, 94, 116, 210, 253, 402, 403 | open |
| 407 | `parts/16-debug/11-build-fetch-audit-issues.js` | 51 | getSelectedFixtureOption, buildFetchAuditIssues, select, opt, issues, fixtureOpt, homeId, awayId and 12 more | 36, 51, 57, 77, 82, 83, 91, 94, 96, 98 | open |
| 408 | `parts/16-debug/12-pace-audit-read-inputs.js` | 236 | bbPaceAuditReadStat, bbPaceAuditReadMadeStat, bbPaceAuditReadPossessionStat, bbPaceAuditReadInputs, bbBuildPaceAuditFeatureSide, bbPaceAuditRelativeDisagreement, bbPaceAuditResolveConsistencyPolicy, bbPaceAuditAcceptStoredPolicy and 58 more | 53, 57, 71, 89, 150, 151, 188, 191, 299, 409 | open |
| 409 | `parts/16-debug/13-build-pace-audit-observation.js` | 301 | bbBuildPaceAuditPeriodMetrics, bbBuildPaceAuditObservation, logDebug, source, periods, keys, item, a and 30 more | 34, 42, 53, 57, 63, 71, 116, 151, 188, 408 | open |
| 410 | `parts/16-debug/14-render-health-dashboard-panel.js` | 86 | getEngineHealthSnapshot, renderHealthDashboardPanel, g_lastRenderedTrackerView, BB_HEALTH_LOG_WINDOW, league, modelHealth, calibration, recentDebugLines and 17 more | 3, 8, 54, 169, 186, 200, 234, 253, 336, 404 | open |
| 411 | `parts/16-debug/15-pace-audit-self-derived-period-reconciliation.js` | 204 | bbPaceAuditSelfDerivedPeriodReconciliation, bbPaceAuditBuildQuarterProjectionBundle, bbPaceAuditSelfDerivedRatingRange, bbPaceAuditResolveCompetitionEfficiencyBaseline, BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION, fullA, list, valid and 19 more | 8, 42, 55, 78, 98, 133, 151, 212, 241, 408 | open |
| 412 | `parts/16-debug/16-compute-model-health-from-picks.js` | 64 | bbComputeModelHealthFromPicks, checkModelHealth, getTrackedInputSource, bbChance, bbPickChances, allEvents, recentWindow, recentEvents and 19 more | 8, 36, 169, 170, 237, 265, 276, 282, 288, 292 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 413 | `parts/17-phone-app/01-durable-storage-1-open-db.js` | 303 | bbDurableInstall, qxInv, tombs, setTombs, skipKey, lsGet, lsSet, now and 41 more | 5, 136, 200, 310, 414, 415, 416, 417 | open |
| 414 | `parts/17-phone-app/02-durable-storage-2-merge-stores.js` | 293 | makeRoom, spaceByKey, parse, mergeStores, trimmedCopy, scheduleBigWrites, writeBigIdb, writeBigLs and 28 more | 5, 102, 134, 176, 310, 312, 320, 413, 415, 417 | open |
| 415 | `parts/17-phone-app/03-durable-storage-3-sync-ledger.js` | 308 | hydrate, lateHydrateBig, askPersist, mirrorBatch, mirrorMeta, flushLedger, flushLedgerNow, pendingDeletes and 36 more | 1, 88, 136, 213, 230, 302, 413, 414, 416, 417 | open |
| 416 | `parts/17-phone-app/04-durable-storage-4-drain-main-ledger.js` | 285 | trackerNow, trackerWait, trackerBack, collectLs, alHash36, buildBackup, setLastBackup, ledgerFollowUp and 39 more | 1, 7, 70, 81, 186, 213, 235, 413, 415, 417 | open |
| 417 | `parts/17-phone-app/05-durable-storage-5-restore-from-input.js` | 327 | restoreFromInput, fmt, panelHtml, f, files, importDone, parsed, raw and 40 more | 5, 70, 113, 297, 312, 336, 413, 414, 415, 416 | open |
| 418 | `parts/17-phone-app/06-no-last-visit.js` | 7 |  | 239 | open |
| 419 | `parts/17-phone-app/09-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 42, 81, 99, 186, 239, 253, 265, 266, 282, 289 | open |
| 420 | `parts/17-phone-app/10-app-notify.js` 🔒 | 188 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 19 more | 8, 48, 81, 113, 186, 203, 236, 241, 261, 387 | open |
| 421 | `parts/17-phone-app/11-app-fullbleed.js` | 33 | solid, bgOf, overlayAt, check, soon, start | 3, 186, 200, 387 | open |
| 422 | `parts/17-phone-app/12-refresh-on-open.js` | 116 | touched, busy, held, offer, typing, reloadOnce, askWorker, check and 1 more | 10, 34, 99, 136, 159, 186, 239, 266, 303, 340 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 423 | `parts/18-look/01-engine-1-dark-mode-section.css` | 308 |  | 42, 81, 186, 265, 289, 299, 303, 308, 340, 383 | open |
| 424 | `parts/18-look/02-engine-2-autocomplete-list-fetch-status.css` | 307 |  | 9, 81, 115, 186, 299, 303, 340, 387, 470 | open |
| 425 | `parts/18-look/03-engine-3-tracked-picks-table-dark-mode.css` | 310 |  | 81, 115, 175, 186, 213, 253, 265, 289, 308, 340 | open |
| 426 | `parts/18-look/04-engine-4-engine-alert-tracker-kpi-card.css` | 309 |  | 9, 81, 175, 186, 253, 265, 289, 299, 340, 350 | open |
| 427 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 310 |  | 9, 81, 186, 253, 265, 288, 289, 299, 383, 388 | open |
| 428 | `parts/18-look/06-engine-6-bb-edge-lab-tracked-picks-table.css` | 312 |  | 81, 175, 186, 265, 289, 299, 340, 344, 383, 387 | open |
| 429 | `parts/18-look/07-theme.js` | 10 |  | 472 | open |
| 430 | `parts/18-look/08-league-picker.css` | 18 |  | 81, 175, 186, 253, 265, 308, 387 | open |
| 431 | `parts/18-look/09-auto-parlay.css` | 245 |  | 81, 115, 175, 186, 253, 265, 303, 340, 383, 387 | open |
| 432 | `parts/18-look/10-copy-confirm.js` | 12 |  | 9, 350 | open |
| 433 | `parts/18-look/11-tracker-fullscreen.css` | 30 |  | 81, 186, 265, 289, 303, 340, 387 | open |
| 434 | `parts/18-look/12-touch-area.css` | 27 |  | 9, 265, 303, 387 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 435 | `parts/ORDER-new-worker.js` | 26 |  | 248, 289, 470 | open |
| 436 | `parts/19-server/01-sb-settle-batch-candidate.js` 🔒 | 252 | bbFetch, liveJson, sbSettleEspnSlug, sbSettleNewState, sbSoundState, sbRepSoundState, sbSettleSoundState, sbSettleBatchCandidate and 67 more | 437, 438, 439, 440, 441, 442, 451, 457, 458, 463 | open |
| 437 | `parts/19-server/02-sporty-bet-gate-1-fetch-locked.js` | 301 | SportyBetGate | 7, 35, 88, 124, 203, 234, 236, 299, 325, 436 | open |
| 438 | `parts/19-server/03-sporty-bet-gate-2-repair-tick.js` | 291 |  | 53, 106, 112, 200, 234, 236, 239, 436, 440, 451 | open |
| 439 | `parts/19-server/04-sporty-bet-gate-3-settle-scan-step.js` | 266 |  | 71, 112, 134, 234, 236, 321, 331, 387, 436, 451 | open |
| 440 | `parts/19-server/05-sb-gate-fetch.js` 🔒 | 271 | sbRepNewState, sbRepNormLg, sbRepTeamKey, sbRepShardAddGame, sbRepAddBatchGames, sbRepRecomputeForm, sbRepDelta, sbRepRepairBatch and 4 more | 53, 58, 99, 299, 436, 438, 441, 442, 456, 458 | open |
| 441 | `parts/19-server/06-sporty-book-route.js` 🔒 | 272 | sbRetryAfterSecs, sbSleep, sbParseUpstream, sbNormalizeEnvelope, sbCacheBuster, sbReadText, bbReadJson, sbCacheGet and 24 more | 7, 215, 436, 440, 442, 444, 445, 446, 447, 458 | open |
| 442 | `parts/19-server/07-sporty-booking-route.js` 🔒 | 156 | bbSportyBookingRoute, sbReqId, sbDiag, sbFetchWithBackoff, sbCacheStatusRoute, SB_BOOKING_URL, BB_WORKER_VERSION | 7, 121, 236, 239, 261, 265, 436, 440, 441, 448 | open |
| 443 | `parts/19-server/09-game-numbers.js` | 24 | bbNamesLoad, bbRealIds, BB_NAMES_KEY | 415, 446, 447, 448 | open |
| 444 | `parts/19-server/10-srm-team-score.js` 🔒 | 172 | bbSnapshotStatus, bbSnapshotCron, srmNorm, srmWomen, srmYouth, srmReserve, srmToks, srmSim and 12 more | 35, 121, 236, 383, 436, 440, 441, 446, 448, 459 | open |
| 445 | `parts/19-server/10a-sporty-menu.js` | 32 | bbMenuOf, bbMenuGame, bbMenuTick, BB_MENU_KEY | 7, 203, 356, 389, 441, 458 | open |
| 446 | `parts/19-server/11-book-translate.js` 🔒 | 87 | bbBookTranslate, bbSportyBookTranslated, bbSnapNameKey, bbIdNum, sridMapLoad, sridMapGet, bbSnapByName, BB_BOOK_LOG and 2 more | 7, 236, 261, 441, 443, 444, 447, 448, 455, 459 | open |
| 447 | `parts/19-server/12-book-games.js` | 85 | bbBookAsk, bbNamedTeam, bbGames, bbGameEvent, bbGamesList, bbTrueNumber, bbGameLines, bbLinesOne and 3 more | 34, 119, 121, 310, 325, 441, 443, 446, 448, 459 | open |
| 448 | `parts/19-server/12-sporty-route.js` 🔒 | 180 | bbSportyRoute, tk3Key, tk3RealDay, tk3Day, tk3IsSettled, tk3PickKey, tk3Stamp, tk3Prefer and 14 more | 442, 443, 446, 447, 449, 450, 451, 455, 456, 458 | open |
| 449 | `parts/19-server/13-write-tracker-state.js` | 303 | jsonResponse, textResponse, cloneDefaultTrackerState, sanitizeTrackerUser, getTrackerStateKey, normalizeTeamName, trackedLine, normalizeModelVersion and 18 more | 186, 234, 448, 450, 451, 452, 453, 454, 455, 458 | open |
| 450 | `parts/19-server/14-tk3-delta-attempt.js` | 322 | tk3Text, tk3Err, tk3HasV2, tk3IdList, tk3Whole, tk3HandleGet, tk3HandleDelta, tk3DeltaAttempt and 8 more | 7, 234, 236, 261, 262, 389, 448, 449, 451, 458 | open |
| 451 | `parts/19-server/15-evidence-route.js` 🔒 | 288 | tk3LegacyGet, sbSrGetCacheKey, getAllowedProxyConfig, learnJson, bbEvidenceRoute, bbEvidenceBaseRoute, SB_SRGET_TTL_MS, SB_SRGET_HISTORY_TTL_MS and 14 more | 234, 436, 438, 448, 449, 450, 455, 456, 457, 458 | open |
| 452 | `parts/19-server/16-ratings-route.js` | 233 | bbRatingsRoute, histJson, histListAll, histListVersions, histPutVersion, histReadBodyText, histPutLatest, histHandlePut and 15 more | 7, 70, 195, 234, 236, 261, 449, 451, 453, 458 | open |
| 453 | `parts/19-server/17-hist-handle-chunk-put.js` | 269 | histHandleChunkPut, histHandleChunkGet, histIngestJson, histSha256Hex, histHandleIngest, bbMaintTimingSafeEq, bbAdminTokenOk, bbAdminAuth and 7 more | 7, 234, 236, 241, 261, 262, 449, 452, 454, 458 | open |
| 454 | `parts/19-server/18-inventory-route.js` | 260 | bbMaintBlockedPayload, bbMaintBlockedResponse, bbMaintGate, bbMaintRoute, bbInventoryNamespaceOf, bbRedactKeyForViewer, bbInventoryClassify, bbInventorySummarize and 22 more | 7, 35, 57, 88, 138, 449, 451, 453, 455, 458 | open |
| 455 | `parts/19-server/19-lock-route.js` | 267 | bbLockGate, shortText, bbLockRoute, callerOf, soundCount, bbPurgeV1Route, learnTombsLoad, learnTombsAdd and 10 more | 7, 53, 261, 448, 449, 451, 454, 456, 457, 458 | open |
| 456 | `parts/19-server/20-learn-handle-get.js` | 253 | learnShadowEntry, learnShadowIndexWrite, learnShadowEntryOk, learnShadowIndexReadDay, learnFetchRowsFast, learnShadowUtcDays, learnShadowFastGet, learnHandleGet and 1 more | 203, 234, 236, 241, 261, 440, 448, 451, 455, 463 | open |
| 457 | `parts/19-server/21-learn-handle-post.js` | 157 | learnHandlePost, bbDayScores, bbOwnPagesOnly, BB_OWN_PAGE_RE | 7, 106, 121, 203, 234, 436, 451, 455, 458, 463 | open |
| 458 | `parts/19-server/22-worker-v3-default.js` | 302 | worker_v3_default, APP_MIRROR_ORIGIN, APP_MIRROR_TYPES | 261, 436, 441, 448, 449, 451, 452, 453, 454, 460 | open |
| 459 | `parts/19-server/23-extra-prices.js` | 20 | bbExtraPrices | 7, 34, 88, 236, 261, 374, 441, 444, 446, 447 | open |
| 460 | `parts/19-server/23-push-watch-tick.js` | 221 | appMirrorRoute, pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange and 20 more | 2, 7, 88, 116, 121, 236, 261, 273, 458, 461 | open |
| 461 | `parts/19-server/24-push-route.js` | 64 | pushCleanSub, pushRenew, pushRoute, BB_PUSH_CFG | 2, 7, 88, 236, 248, 261, 312, 415, 458, 460 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 462 | `shared/absences.js` | 38 | pull, ready, id, find, ABSENCES_CFG, engineAbsences | 1, 35, 48, 70, 88, 200, 216, 248, 340, 356 | open |
| 463 | `shared/bb-compact.js` | 134 | features, lean, ready, compact, mergeInto, technical, pickOf, offMain and 11 more | 203, 266, 296, 304, 386, 436, 457, 540, 555, 569 | open |
| 464 | `shared/bb-teams.js` | 152 | set, norm, women, youth, reserve, words, glue, near and 11 more | 13, 89, 103, 115, 185, 274, 305, 522, 555, 558 | open |
| 465 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 35, 88, 200, 248, 266, 325, 335, 356, 361 | open |
| 466 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 35, 197, 198, 200, 304, 325, 345, 380, 388 | open |
| 467 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 35, 75, 113, 194, 245, 256, 271, 325, 356, 384 | open |
| 468 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 35, 71, 140, 163, 185, 374, 387 | open |
| 469 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 35, 248, 348, 465 | open |
| 470 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 3, 9, 10, 35, 108, 117, 118, 203, 213, 253 | open |
| 471 | `shared/look.css` | 87 |  | 9, 35, 42, 81, 175, 186, 194, 253, 265, 383 | open |
| 472 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 9, 35, 42, 46, 75, 81, 88, 186, 261, 387 | open |
| 473 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 35, 81, 175, 186, 253, 265, 340, 375, 387 | open |
| 474 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 35, 81, 200, 251, 312, 340, 343, 384, 387, 388 | open |
| 475 | `shared/more-markets.js` | 94 | num, has, def, sign, group, allowed, text, parse and 12 more | 44, 71, 103, 134, 161, 213, 380, 381, 382, 389 | open |
| 476 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 35, 129, 145, 171, 203, 520, 540, 559, 570, 576 | open |
| 477 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 35, 117, 118, 119, 204, 265, 278, 304, 380, 389 | open |
| 478 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 35, 88, 236, 248, 261, 266, 420, 472 | open |
| 479 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 9, 35, 113, 143, 191, 203, 248, 266, 289, 299 | open |
| 480 | `shared/slip-bangbet.js` | 76 | id, bare, lines, find, ask, pool, rowsForBook, keyOf and 2 more | 35, 203, 236, 261, 278, 389, 390, 481, 484 | open |
| 481 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 7, 35, 71, 145, 203, 248, 266, 278, 389, 390 | open |
| 482 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 301, 334, 379, 382, 387, 388, 392, 559 | open |
| 483 | `shared/switches.js` | 72 | has, plain, name, sound, of, change, cfg, kept and 8 more | 1, 35, 70, 88, 134, 200, 204, 248, 545, 574 | open |
| 484 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 7, 200, 211, 213, 237, 238, 239, 245, 251, 396 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 485 | `worker/bb-line-history.js` | 133 | lhRow, lhMarkets, lhPackSporty, lhPackBook, lhPackScores, lhTick, lhBooks, lhScores and 13 more | 486, 489, 490, 509, 529, 554, 555, 556, 560, 568 | open |
| 486 | `worker/bb-snapshot.js` 🔒 | 256 | bbsListPath, bbsBlocked, bbsMarket, bbsFewLines, bbsEvent, bbsRawCount, bbsMerge, bbsSoonFits and 30 more | 485, 507, 523, 529 | open |
| 487 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 489, 490, 523 | open |
| 488 | `worker/book-log.js` | 23 | bookEntry, bookNote, bookTell, KEEP, text | 508 | open |
| 489 | `worker/books-sport.js` | 33 | OU, GROUPS, PREFIX, AHEAD_H, MARKETS, NAMES, MORE, SPORT_NAME and 2 more | 485, 487, 490 | open |
| 490 | `worker/books.js` | 221 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, round and 29 more | 485, 487, 489, 523, 529, 571 | open |
| 491 | `worker/usage.js` | 28 | readUsage, usageRoute, USAGE_CACHE_S, FREE_DAILY |  | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 492 | `american-football/index.html` | 1 |  |  | open |
| 493 | `baseball/index.html` | 1 |  |  | open |
| 494 | `football/index.html` | 1 |  |  | open |
| 495 | `functions/_side.js` | 24 | side, SIDES, TYPES, FILES | 496, 497, 498, 499, 500 | open |
| 496 | `functions/american-football/[[path]].js` | 2 | onRequest | 495 | open |
| 497 | `functions/baseball/[[path]].js` | 2 | onRequest | 495 | open |
| 498 | `functions/football/[[path]].js` | 2 | onRequest | 495 | open |
| 499 | `functions/ice-hockey/[[path]].js` | 2 | onRequest | 495 | open |
| 500 | `functions/tennis/[[path]].js` | 2 | onRequest | 495 | open |
| 501 | `ice-hockey/index.html` | 1 |  |  | open |
| 502 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |
| 503 | `tennis/index.html` | 1 |  |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 504 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 512 | open |
| 505 | `tools/autopause-sim.js` | 99 | cut, loadEdgeLab, bbEdgeLabModule, rng, checkOpt, oneRun, simulate, args and 2 more |  | open |
| 506 | `tools/backtest-core.mjs` | 123 | under, appRules, getParam, normalizeLeagueKey, bbHistoricalCutoffActive, formBefore, addCells, replay and 12 more | 507, 526, 533, 536, 538, 542, 544, 546, 547, 552 | open |
| 507 | `tools/backtest-job.mjs` | 140 | appLeagues, onDay, runFill, factsOf, runReplay, runCheck, arg, note and 5 more | 486, 506, 519, 523, 551, 554, 562, 578 | open |
| 508 | `tools/book-check.mjs` | 52 | look, boxesOf, leagueTable, muteLine, menuLines, run, num, LINE_NO | 488, 519, 551, 555, 577, 590 | open |
| 509 | `tools/books-core.mjs` | 53 | came, compare, reference, quietOf, readBooks, NEAR_MS, add, HCP and 4 more | 485, 517, 529, 554 | open |
| 510 | `tools/box-core.mjs` | 54 | boxOf, boxes, pastOf, statRow, statTest, LASTS, made, statsOf and 2 more | 571 | open |
| 511 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 551, 579, 581 | open |
| 512 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 504, 578, 579, 581, 582, 583, 584, 585, 586, 588 | open |
| 513 | `tools/cf-usage.py` | 139 |  | 580, 583, 589 | open |
| 514 | `tools/clock.mjs` | 28 | late, main, HOUR, JOBS | 581, 589 | open |
| 515 | `tools/door-core.mjs` | 20 | doorBets, door, DOOR, opens, say, tellDoor | 517, 554 | open |
| 516 | `tools/early-core.mjs` | 62 | fitter, chances, firstOf, rowOf, closeOf, settle, keepRows, cells and 8 more | 517, 553, 559, 567, 568, 578 | open |
| 517 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 509, 515, 516, 554, 559 | open |
| 518 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 589 | open |
| 519 | `tools/evidence-job.js` | 382 | workerBase, engineUser, leagueThresholdTable, thresholdMap, getJson, listRecords, readRecords, sendGz and 30 more | 507, 508, 523, 525, 551, 552, 554, 555, 560, 575 | open |
| 520 | `tools/example-job.mjs` | 31 | judge, tell, TEAMS, KINDS | 476, 539, 551, 553, 562, 564, 578 | open |
| 521 | `tools/facts-core.mjs` | 48 | factsOf, game, distance, ahead, trip, F, whole, poss and 3 more | 567, 568, 572, 578 | open |
| 522 | `tools/games-core.mjs` | 148 | bookGames, sportradarGames, espnGames, accepted, learnTeam, learn, publicNames, openRow and 21 more | 464, 523 | open |
| 523 | `tools/games-job.mjs` | 78 | WRITE, now, espn, state, older, files, fresh, done and 12 more | 486, 487, 490, 507, 519, 522, 551, 562, 581, 589 | open |
| 524 | `tools/health-job.mjs` | 34 | health, jobsOf, line, write, main, HOUR, RED, row and 2 more | 525, 551, 581, 588 | open |
| 525 | `tools/health-sport.mjs` | 12 | HEALTH_KEY, SOURCES | 519, 524, 562 | open |
| 526 | `tools/home-job.mjs` | 56 | withHome, learn, numbers, judge, round, run, WAYS, num and 5 more | 506, 538, 539, 551, 553, 562, 576, 578 | open |
| 527 | `tools/honest-lab.js` | 66 | slope, winRate, lab, path, E, r3, FORMULA_CHANGE_MS, by and 1 more |  | open |
| 528 | `tools/learner-sim.js` | 120 | useEngine, rng, game, history, freshRows, runOne, runRepeated, checkOpt and 6 more |  | open |
| 529 | `tools/line-history-job.mjs` | 214 | fairLine, look, turn, newStore, loadDay, gameAt, addLines, foldPiece and 21 more | 485, 486, 490, 509, 555, 581, 584 | open |
| 530 | `tools/lines-lab.mjs` | 29 | trust, measure, lg, fair, cell, tell | 538 | open |
| 531 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 532 | `tools/locked-notes.mjs` | 62 | check, markdown, ROOT, at, load, bare, bareOf |  | open |
| 533 | `tools/meetings-job.mjs` | 30 | compare, run, WAYS, join, line, rulesOf | 506, 551, 562, 578 | open |
| 534 | `tools/mismatch-core.mjs` | 41 | detect, groups, CONFIG, LOW, any, safely | 568, 578 | open |
| 535 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 554, 560 | open |
| 536 | `tools/overtime-job.mjs` | 57 | overtimeOf, withOvertime, ruled, play, run, KEYS, add, cell and 3 more | 506, 538, 539, 551, 553, 562, 576, 578 | open |
| 537 | `tools/past-lines-ask.mjs` | 7 | source | 538, 542, 568, 571 | open |
| 538 | `tools/past-lines-job.mjs` | 35 | games, run, LEAGUES, phi, track, betsAt, clean | 506, 526, 530, 536, 537, 539, 551, 553, 560, 562 | open |
| 539 | `tools/past-lines.mjs` | 60 | side, rowOf, readLines, listed, readGames, joinGames, CORE, num and 8 more | 520, 526, 536, 538, 542, 544, 560, 564, 568, 571 | open |
| 540 | `tools/picks-job.mjs` | 40 | ruleOf, judge, run, need, bare, parts, sideOf | 463, 476, 551, 555, 569, 578 | open |
| 541 | `tools/players-core.mjs` | 56 | squad, missing, absences, fit, judge, tonight, plays, marked and 6 more | 542, 545 | open |
| 542 | `tools/players-job.mjs` | 37 | run, r4, looksOf | 506, 537, 539, 541, 543, 544, 551, 578, 581 | open |
| 543 | `tools/players-read.mjs` | 19 | minutes, readBox, readOut, readBoxes, SITE, column | 542, 544, 545 | open |
| 544 | `tools/players-sport.mjs` | 16 | misses, appRows, STEP, LEAGUES, readTeam | 506, 539, 542, 543, 545, 553, 555, 562, 571 | open |
| 545 | `tools/players-value.mjs` | 59 | readMaybe, lineups, watch, lastOnly, valueLayer, VALUE, readValue, points | 483, 541, 543, 544, 562, 572, 573 | open |
| 546 | `tools/pool-core.mjs` | 46 | levels, read, pool, baseMix, verdict, tellPool, CLUB, cell and 1 more | 506, 547, 553, 554 | open |
| 547 | `tools/pool-job.mjs` | 8 | store | 506, 546, 551, 562, 578 | open |
| 548 | `tools/pooling-sim.js` | 94 | rng, gauss, league, truth, one, ci, meanCI, simulate and 6 more |  | open |
| 549 | `tools/r2-cleanup.py` | 152 |  | 587 | open |
| 550 | `tools/r2-sizes.py` | 28 |  | 580 | open |
| 551 | `tools/r2-store.mjs` | 26 | openStore | 507, 508, 511, 519, 520, 523, 524, 526, 533, 536 | open |
| 552 | `tools/ratings-bench.mjs` | 46 | bench, judge, run, text, ALONE, used, GROUPS, WAYS | 506, 519, 551, 553, 562, 578 | open |
| 553 | `tools/ratings-core.mjs` | 96 | trackRest, prepare, track, blend, trackParts, follow, TOTAL, LEVEL and 5 more | 516, 520, 526, 536, 538, 544, 546, 552, 554, 559 | open |
| 554 | `tools/ratings-job.mjs` | 147 | pastMiss, rateSaved, restOf, rateNext, baseSums, basesOf, seasonsMissing, addBooks and 13 more | 485, 506, 507, 509, 515, 517, 519, 535, 546, 551 | open |
| 555 | `tools/ready-job.mjs` | 157 | newest, readyRow, openInputs, pack, unpack, stepsOf, readSlate, lineAt and 14 more | 463, 464, 485, 508, 519, 529, 540, 544, 551, 556 | open |
| 556 | `tools/record-job.mjs` | 46 | balanced, middle, besideMain, besideSporty, wonAt, run, E, tell | 485, 551, 555, 584 | open |
| 557 | `tools/record-pack.js` | 44 | finished, empty, read, add, keepOnly, wants, write, path and 3 more |  | open |
| 558 | `tools/ref-job.mjs` | 36 | readList, place, main, REF, day, turn | 464, 551, 554, 562, 581 | open |
| 559 | `tools/rules-core.mjs` | 98 | pointsOf, numberOf, needOf, linesOf, rowsOf, sum, judge, slips and 15 more | 476, 482, 506, 516, 517, 553, 560 | open |
| 560 | `tools/rules-job.mjs` | 51 | pointsTable, pastOf, daysOf, tellGround, run, html, NAMES, once | 485, 506, 519, 535, 538, 539, 551, 554, 559, 562 | open |
| 561 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 566 | open |
| 562 | `tools/season-store.mjs` | 91 | packGame, packNext, source, readSeason, rivals, olderSeasons, fill, SS_PREFIX and 2 more | 507, 520, 523, 525, 526, 533, 536, 538, 544, 545 | open |
| 563 | `tools/settings-core.mjs` | 160 | solve, fit, miss2, walk, row, sums, choose, holds and 29 more | 565 | open |
| 564 | `tools/settings-job.mjs` | 23 | bring, add, PARTS, shares, load, plan | 506, 520, 538, 539, 553, 562, 565, 578 | open |
| 565 | `tools/settings-run.mjs` | 24 | thread, main | 551, 563, 564 | open |
| 566 | `tools/shadow-slate-job.js` | 275 | workerBaseUrl, withLock, serve, main, wkRoute, verifySnapshots, runOnce, fetch and 9 more | 561, 589 | open |
| 567 | `tools/signals-core.mjs` | 79 | seasons, advanced, whistles, walk, slope, invert, nearer, verdicts and 6 more | 516, 521, 568, 572, 578 | open |
| 568 | `tools/signals-job.mjs` | 112 | readFacts, rated, beside, earlyOf, schools, collegeFacts, college, closeReceipts and 12 more | 485, 506, 516, 521, 534, 537, 538, 539, 551, 553 | open |
| 569 | `tools/slate-report.mjs` | 64 | reasonOf, priceCount, gates, switched, summary, run, few, top | 463, 540, 551, 555, 589, 590 | open |
| 570 | `tools/specials-core.mjs` | 50 | bell, groupChances, backed, runsOf, walk, picksOf, settle, runLines and 6 more | 476, 553, 571 | open |
| 571 | `tools/specials-job.mjs` | 56 | readRuns, runsFor, boxFor, endedOf, past, comingOf, keep, run and 2 more | 490, 506, 510, 537, 539, 544, 551, 554, 562, 570 | open |
| 572 | `tools/stakes-core.mjs` | 45 | luck, table, rowsOf, leftOut, standings, judge, HARD, QUESTIONS and 2 more | 521, 545, 567, 568 | open |
| 573 | `tools/switches-sport.mjs` | 2 | KEY | 545, 574 | open |
| 574 | `tools/switches.mjs` | 14 | lines, main, S | 483, 551, 573, 591 | open |
| 575 | `tools/waiting-games.mjs` | 36 | store | 519, 551, 584 | open |
| 576 | `tools/window-job.mjs` | 61 | formOk, meetOk, picks, view, play, tuned, run, FIVE and 6 more | 476, 506, 526, 536, 538, 539, 551, 553, 562, 578 | open |
| 577 | `tools/worker-lock.js` | 31 | workerLockToken, fetch, NO_PIN | 508, 555 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 578 | `.github/workflows/backtest.yml` | 87 |  | 506, 507, 512, 516, 520, 521, 526, 533, 534, 536 | open |
| 579 | `.github/workflows/brain.yml` | 37 |  | 511, 512 | open |
| 580 | `.github/workflows/cf-usage.yml` | 21 |  | 513, 550 | open |
| 581 | `.github/workflows/clock.yml` | 114 |  | 511, 512, 514, 523, 524, 529, 542, 555, 558, 571 | open |
| 582 | `.github/workflows/deploy-worker.yml` | 131 |  | 512 | open |
| 583 | `.github/workflows/evidence-engine.yml` | 68 |  | 512, 513, 519 | open |
| 584 | `.github/workflows/line-history.yml` | 39 |  | 512, 529, 556, 575 | open |
| 585 | `.github/workflows/locked-inputs.yml` | 19 |  | 512 | open |
| 586 | `.github/workflows/page-tests.yml` | 56 |  | 512 | open |
| 587 | `.github/workflows/r2-cleanup.yml` | 36 |  | 549 | open |
| 588 | `.github/workflows/seal.yml` | 37 |  | 512, 524 | open |
| 589 | `.github/workflows/shadow-slate.yml` | 164 |  | 512, 513, 514, 518, 523, 555, 566, 569 | open |
| 590 | `.github/workflows/slate-report.yml` | 48 |  | 508, 512, 555, 569 | open |
| 591 | `.github/workflows/switches.yml` | 60 |  | 574 | open |

## The paths between the files

Checked after all files are finished: follow one real game through every step.

| Path | From where to where | Subjects | Audit |
|---|---|---|---|
| path-1 | Open the page, unlock, change the sport | 01, 02, 17, 20 | open |
| path-2 | League to the games of the day | 03, 04, 05 | open |
| path-3 | Chosen game to form, meetings, injuries and lines | 04, 05, 06, 07, 08 | open |
| path-4 | Numbers to prediction and its reason | 06, 07, 08, 09 | open |
| path-5 | Prediction to tracked pick, to the server and back | 09, 10, 19, 21 | open |
| path-6 | Finished game to settled pick and Results | 04, 10, 11, 15 | open |
| path-7 | Settled picks to the learner to the next prediction | 08, 11, 12 | open |
| path-8 | Background brain to picks and messages | 08, 13, 17, 19, 21 | open |
| path-9 | Auto Parlay to slip to booking | 05, 09, 14, 20 | open |
| path-10 | Phone storage, cloud copy and bringing it back | 01, 10, 17, 19, 21 | open |
| path-11 | Debug says the truth about every step | 04, 08, 11, 16 | open |
| path-12 | Timers, jobs and what they save on the server | 19, 21, 23, 24 | open |
