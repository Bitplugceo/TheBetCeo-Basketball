# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

551 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `new-worker.js`, `shared/bb-evidence-engine.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 667 | #time-limit-v1, #engine-one-rule-v1, #bb-shadow-slate-guard-v1, #bb-rate-429-v1, #bb-retired-individual-period-market-inputs, #bb-no-tap-zoom-v1, #bb-ios-no-focus-zoom-v1, #look-css and 45 more | 3, 9, 10, 34, 35, 42, 184, 285, 328, 343 | open |
| 2 | `parts/01-start/01-rate-429.js` | 38 | bbRate429Guard, isWorker, nf, st, rem, url, sentAt, __bbRate429 and 3 more | 3, 10, 242, 245, 258, 452, 453 | open |
| 3 | `parts/01-start/02-addresses-and-first-safety.js` | 190 | bbWorkerBase, bbLockFetchGate, lockToken, limited, plainRequest, bbLockHold, ended, hasTok and 37 more | 1, 10, 273, 308, 315, 330, 341, 347, 362, 368 | open |
| 4 | `parts/01-start/03-ios-no-focus-zoom.js` | 9 |  | 262 | open |
| 5 | `parts/01-start/04-free-storage.js` | 97 | bbFreeStorage, done, readJ, writeJ, tailArr, trimTeamStore, bbQxIndexInvalidate, o and 12 more | 132, 135, 175, 303, 317, 319, 328, 405, 406, 409 | open |
| 6 | `parts/01-start/05-boot-errors.js` | 95 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, t, esc, file, msg and 16 more | 47, 119, 184, 213, 262, 291, 296, 305, 328, 337 | open |
| 7 | `parts/01-start/06-write-async-storage.js` | 348 | bbTrackerPickAgeRefMs, bbTrackerPickOnPage, _bbNoteIdbFailure, bbIdbDiagnostics, _bbResetDb, _bbIdbOpenOnce, initBBDatabase, _bbIdbTxOnce and 56 more | 47, 48, 57, 231, 232, 239, 240, 247, 256, 469 | open |
| 8 | `parts/01-start/07-app-state.js` | 193 | engineDebug, g_engineAlertNeedsReview, g_engineAlertLastLine, AppState, _quietProbe, _isRejection, stamp, detail and 4 more | 50, 206, 235, 236, 286, 394, 395, 396, 411, 412 | open |
| 9 | `parts/01-start/08-page-is-ready.js` | 357 | applySystemTheme, applySavedTheme, resumeLiveTrackerNow, prefersDark, mq, headerErrorBtn, trackerToggleBtn, trackerMilitaryRaidBtn and 50 more | 194, 205, 230, 242, 248, 396, 398, 428, 462, 463 | open |

## 02. PIN lock

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 10 | `parts/02-pin-lock/01-pin-lock.js` | 216 | recordEarlyStorageError, lockFetch, lockShow, lockEnded, lockOpened, lockLater, lockBootCheck, lockUntil and 48 more | 1, 2, 3, 87, 132, 201, 227, 233, 245, 258 | open |
| 11 | `parts/02-pin-lock/02-lock-message-stays.js` | 9 | orig, ov, __bbLockShow |  | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 12 | `parts/03-leagues-and-teams/01-bb-league-group.js` | 93 | bbSignalProbability, bbClearOldLearnerLists, bbOtAllowance, outcome, pWin, decisive, p, cond and 5 more | 122, 124, 125, 127, 131, 153, 169, 185, 195, 223 | open |
| 13 | `parts/03-leagues-and-teams/02-loose-team-name-match.js` | 67 | bbLooseTeamNameMatch, STOP, QUAL, tok, A, q, other, core and 2 more | 122, 135, 136, 254, 456 | open |
| 14 | `parts/03-leagues-and-teams/03-retired-no-history-leagues.js` | 9 | bbIsRetiredNoHistoryLeague, BB_RETIRED_NO_HISTORY_LEAGUES | 36, 41, 114, 140, 279, 368 | open |
| 15 | `parts/03-leagues-and-teams/04-edge-points-of-leagues-1-australia-nbl1-wildcard.js` | 302 | LEAGUE_EDGE_POINT_THRESHOLDS | 16, 17, 18, 19, 20, 21, 22, 23, 24, 25 | open |
| 16 | `parts/03-leagues-and-teams/05-edge-points-of-leagues-2-belgium-beker-van-belgie.js` | 301 |  | 15, 296 | open |
| 17 | `parts/03-leagues-and-teams/06-edge-points-of-leagues-3-brazil-paulista-divisao-especial-a-1.js` | 301 |  | 15, 296 | open |
| 18 | `parts/03-leagues-and-teams/07-edge-points-of-leagues-4-czech-republic-cesky-pohar.js` | 301 |  | 15, 296 | open |
| 19 | `parts/03-leagues-and-teams/08-edge-points-of-leagues-5-fiba-intercontinental-cup.js` | 301 |  | 15, 296 | open |
| 20 | `parts/03-leagues-and-teams/09-edge-points-of-leagues-6-germany-bbl-pokal-26-27.js` | 301 |  | 15, 296 | open |
| 21 | `parts/03-leagues-and-teams/10-edge-points-of-leagues-7-international-asia-cup-qualification.js` | 301 |  | 15, 296 | open |
| 22 | `parts/03-leagues-and-teams/11-edge-points-of-leagues-8-international-european-north-basketball-league.js` | 301 |  | 15, 296 | open |
| 23 | `parts/03-leagues-and-teams/12-edge-points-of-leagues-9-international-u18-next-generation-tournament.js` | 301 |  | 15, 296 | open |
| 24 | `parts/03-leagues-and-teams/13-edge-points-of-leagues-10-international-u20-central-american-and-caribbean.js` | 301 |  | 15, 296 | open |
| 25 | `parts/03-leagues-and-teams/14-edge-points-of-leagues-11-japan-b-league-one.js` | 301 |  | 15, 296 | open |
| 26 | `parts/03-leagues-and-teams/15-edge-points-of-leagues-12-netherlands-basketball-netherlands-super-cup.js` | 301 |  | 15, 296 | open |
| 27 | `parts/03-leagues-and-teams/16-edge-points-of-leagues-13-netherlands-bnxt-dutch-league.js` | 301 |  | 15, 296 | open |
| 28 | `parts/03-leagues-and-teams/17-edge-points-of-leagues-14-republic-of-korea-kbl-cup.js` | 301 |  | 15, 296 | open |
| 29 | `parts/03-leagues-and-teams/18-edge-points-of-leagues-15-spain-copa-del-rey-2026.js` | 101 |  | 15, 296 | open |
| 30 | `parts/03-leagues-and-teams/19-edge-points-of-leagues-16-switzerland-swiss-cup.js` | 101 |  | 15, 296 | open |
| 31 | `parts/03-leagues-and-teams/20-edge-points-of-leagues-17-usa-college-basketball-crown.js` | 321 |  | 15, 296 | open |
| 32 | `parts/03-leagues-and-teams/21-edge-points-of-leagues-18-usa-ncaa-division-i-national-championship.js` | 322 |  | 15, 296 | open |
| 33 | `parts/03-leagues-and-teams/22-league-bases.js` | 320 | bbWinnerThresholdFloor, bbHandicapThresholdFloor, bbMarginFloorFor, bbMarginMarketThreshold, _bbRawLeagueEdgePointThreshold, getLeagueEdgePointThreshold, getLeagueEdgePointThreshold_BASE, mk and 20 more | 15, 35, 36, 95, 132, 149, 192, 277, 278, 286 | open |
| 34 | `parts/03-leagues-and-teams/23-league-regulation-minutes.js` | 290 | getLeagueRegulationMinutes, bbResolveRecencyWeights, LEAGUE_REGULATION_MINUTES, lk, minutes, shaped, decay, d and 1 more | 1, 35, 36, 50, 62, 70, 78, 148, 153, 278 | open |
| 35 | `parts/03-leagues-and-teams/24-update-league-vol-cache.js` | 286 | isIncrowdEuroAutoFetchLeague, isKblAutoFetchLeague, isAutoFetchLeague, isUsEspnLeague, bbHistoricalCutoffActive, bbSharedLeagueBase, getLeagueVolLimit, safeLocalStorageJSON and 77 more | 36, 42, 114, 136, 140, 151, 196, 252, 274, 366 | open |
| 36 | `parts/03-leagues-and-teams/25-league-fetch-rules.js` | 294 | getLeagueScoreBase, removeLegacyVolatilityLimitOverrides, normalizeLeagueKey, lk, learned, LEAGUE_CONFIG_MAP, BB_DEDUPED_LEAGUE_ALIASES, changed and 7 more | 14, 33, 34, 35, 41, 42, 149, 196, 197, 278 | open |
| 37 | `parts/03-leagues-and-teams/26-league-formats-1-brazil-paulista-divisao-especial-a-1.js` | 317 | BB_LEAGUE_FORMAT_REGISTRY | 38, 39, 40, 41 | open |
| 38 | `parts/03-leagues-and-teams/27-league-formats-2-international-european-north-basketball-league.js` | 316 |  | 37 | open |
| 39 | `parts/03-leagues-and-teams/28-league-formats-3-international-u20-central-american-and-caribbean.js` | 316 |  | 37 | open |
| 40 | `parts/03-leagues-and-teams/29-league-formats-4-usa-ncaa-division-i-national-championship.js` | 311 |  | 37 | open |
| 41 | `parts/03-leagues-and-teams/30-ncaa-team-map.js` | 203 | bbGetLeagueFormatRegistryEntry, bbResolveVerifiedRegulationPeriods, getLeagueFetchRulesForLeague, key, entry, ruleP, lk, direct and 3 more | 14, 36, 37, 42, 55, 59, 61, 67, 95, 238 | open |
| 42 | `parts/03-leagues-and-teams/31-search-team-from-api.js` 🔒 | 385 | bbLiveFetchEspnEvents, getTrackedLeagueApiBase, getLeagueBase, bbTmFetchCompetition, fetchLeagueTeamCatalog, highlight, closeDrop, selectTeam and 70 more | 9, 35, 41, 50, 53, 71, 86, 95, 102, 243 | open |
| 43 | `parts/03-leagues-and-teams/32-classify-injury-status.js` | 37 | bbClassifyInjuryStatus, cands, norm, OUT, AWAY, DTD, rank | 163, 456 | open |
| 44 | `parts/03-leagues-and-teams/33-resolve-market-line-for-display.js` | 80 | getLeagueMarketEligibility, getAllowedMarketsForLeague, bbResolveMarketLineForDisplay, key, mk, periods, isWnba, _set and 4 more | 36, 56, 144, 167, 210, 211, 215, 374, 380, 381 | open |
| 45 | `parts/03-leagues-and-teams/34-on-league-change.js` | 211 | bbApplyNcaaMen2HRestrictions, onLeagueChange, key, periods, twoPeriod, fourPeriod, isWnbaFamily, el and 38 more | 8, 9, 35, 50, 53, 107, 115, 194, 203, 207 | open |
| 46 | `parts/03-leagues-and-teams/35-league-picker.js` | 378 | init, opts, letterOf, label, render, measure, jump, startLabelPolling and 50 more | 9, 42, 45, 184, 194, 207, 286, 308, 376, 384 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 47 | `parts/04-data-sources/01-ss-sofa-normalize-event.js` | 255 | reportSoftFailure, bbClearSideUnresolved, markSettlementSideUnresolved, bbReportSideUnresolved, clampNumber, bbInjMult, stashSeriesDates, _seriesDateCacheKey and 65 more | 6, 55, 58, 108, 146, 238, 261, 272, 301, 317 | open |
| 48 | `parts/04-data-sources/02-sofa-league-match.js` | 281 | isWomenLeagueKey, bbIsExcludedWomenLeague, WOMEN_LEAGUE_IRREGULAR_KEYS, k, BB_WOMEN_KEEP_LEAGUES, txt, SOFA_LEAGUE_MATCH, WORKER_BASE_URL and 2 more | 7, 36, 47, 50, 53, 58, 59, 60, 61, 67 | open |
| 49 | `parts/04-data-sources/03-espn-league-aliases.js` 🔒 | 57 | getEspnLeagueSlug, bbEspnNormTag, bbEspnEventMatchesLeague, ESPN_LEAGUE_SLUGS, _k, ESPN_LEAGUE_ALIASES, want, L and 4 more | 36, 42, 59, 61, 67, 92, 95, 113, 140, 155 | open |
| 50 | `parts/04-data-sources/04-default-massacre-fetch-context.js` | 134 | bbSchedCacheEntry, bbSchedCacheStore, defaultInjuryMeta, defaultMassacreFetchContext, bbResultKey, _schedCache, BB_SCHED_CACHE_TTL_MS, hit and 21 more | 8, 42, 45, 76, 194, 207, 229, 366, 411, 412 | open |
| 51 | `parts/04-data-sources/05-read-box-stat.js` | 62 | _parseMadeAttempted, _readBoxStat, s, m, n, keys, read, pair and 4 more | 98, 141, 167 | open |
| 52 | `parts/04-data-sources/06-espn-reconstruct-period-boxscores-from-plays.js` 🔒 | 261 | bbEspnReconstructPeriodBoxscoresFromPlays, o, result, plays, teamId, opponentId, regPeriods, regulationMinutes and 42 more | 56, 62, 70, 78, 79, 80, 296, 319, 400, 401 | open |
| 53 | `parts/04-data-sources/07-build-compact-fetch-status.js` | 134 | cacheSet, escapeHtml, safeText, normalizeTeamName, bbNormalizeTeamNameText, normalizeDashes, readVal, extractFirstHalf and 33 more | 42, 45, 62, 76, 81, 82, 93, 97, 157, 207 | open |
| 54 | `parts/04-data-sources/08-p3-resolve-competition-id.js` | 163 | parseGames, bbModelCompetitionId, bbModelSeasonId, bbRecencyBlendLambdaFor, bbLastWindowMode, bbL10RecencyBlendMean, bbWeightedWindow, bbCombineRecentWindows and 42 more | 8, 36, 129, 130, 153, 167, 168, 190, 197, 311 | open |
| 55 | `parts/04-data-sources/09-get-current-competition-identity.js` | 61 | bbCoerceSeasonType, bbSeasonTypeLabel, getCurrentCompetitionIdentity, bbCompetitionClass, n, root, meta, raw and 10 more | 8, 36, 47, 56, 67, 108, 129, 142, 147, 188 | open |
| 56 | `parts/04-data-sources/10-bb-h2h-verify-incrowd-euro-feed.js` | 57 | bbH2HVerifyIncrowdEuroFeedScope, bbH2HVerifyKblOfficialFeedScope, normalized, meta, expectedCode, source, season, eventId and 5 more | 52, 55, 70, 72, 74, 75, 124, 134, 146, 147 | open |
| 57 | `parts/04-data-sources/11-fetch-t.js` 🔒 | 91 | bbSpListQuality, bbSpListStore, bbSpEventStore, bbFetchT, _timeoutError, _timedBodyReader, BB_SP_EVENT_CACHE_MAX, _keys and 8 more | 7, 58, 77, 86, 106, 110, 111, 112, 255, 258 | open |
| 58 | `parts/04-data-sources/12-rd-proxy-fetch-net.js` 🔒 | 312 | _proxyFetchCacheEvictIfNeeded, proxyFetch, bbRdCacheable, bbRdDirectBlocked, _bbRdProxyFetchNet, proxyFetchCacheTtlMs, proxyFetchDirectLabel, fetchJson and 45 more | 42, 47, 48, 53, 57, 60, 61, 62, 67, 349 | open |
| 59 | `parts/04-data-sources/13-prime-from-worker.js` 🔒 | 177 | bbEspnCompetitionIdentity, bbPackStampOf, bbPrimeFromWorker, slug, leagueId, stageRaw, stage, tournament and 32 more | 36, 41, 48, 49, 50, 53, 60, 61, 67, 95 | open |
| 60 | `parts/04-data-sources/14-pack-ingest.js` | 167 | bbWorkerCaps, bbProbeWorker, bbWorkerReady, bbNetKey, bbNetPut, bbPackNetGet, bbPairKey, bbPackIngest and 23 more | 48, 58, 59, 127, 152, 157, 285, 345, 349 | open |
| 61 | `parts/04-data-sources/15-fetch-schedule-core-1-unique-all.js` 🔒 | 190 | fetchScheduleCore, rules, _verifiedRegP, tId, _diag, gameRefs, currentSeason, summerRefs and 50 more | 36, 49, 50, 62, 63, 64, 65, 66, 150, 253 | open |
| 62 | `parts/04-data-sources/16-fetch-schedule-core-2-summarize-ref.js` | 286 | _summarizeRef, ms, os, isHome, h1m, gotLS, qMine, qOpp and 59 more | 1, 52, 53, 61, 69, 70, 141, 163, 186, 401 | open |
| 63 | `parts/04-data-sources/17-fetch-schedule-core-3-map-summary-to-ledger-row.js` | 237 | _needH1Complete, _needQComplete, _validFtGame, _hasH1Game, _hasQGame, _hasAlignedPeriodGame, _isCompleteGame, _allSummaries and 54 more | 36, 61, 62, 64, 65, 66, 70, 93, 95, 98 | open |
| 64 | `parts/04-data-sources/18-fetch-schedule-core-4-ft-ledger-aligned.js` | 45 | awayQRows5, h1Scored5Dates, _h1Aligned, _quartersAligned, _ftLedgerAligned, _periodLedgerAligned, _bbDiagEntry, g | 61, 62, 63, 66, 167 | open |
| 65 | `parts/04-data-sources/19-fetch-schedule-core-5-season-ledger.js` | 116 | _seasonLedger, out, newest, t, sid, seasonRefs, examined, byEvent and 2 more | 61, 63, 66, 105, 134, 296, 331 | open |
| 66 | `parts/04-data-sources/20-fetch-schedule-core-6-order-check.js` | 194 | _bbOrderCheck, prevMs, t, _purgeSchedPrefix, _purgeUrlPrefix | 50, 53, 55, 61, 62, 63, 64, 65, 72, 98 | open |
| 67 | `parts/04-data-sources/21-fetch-h2h-core.js` 🔒 | 315 | fetchH2HCore, bbNCAANormalizeName, renderInjuryBox, getEuroleagueSeasonCodes, rules, _verifiedRegP, tA, tB and 85 more | 41, 50, 53, 55, 59, 71, 74, 146, 152, 277 | open |
| 68 | `parts/04-data-sources/22-incrowd-game-to-espn-competition.js` 🔒 | 314 | euroleagueGamesUrl, euroleagueClubsUrl, bbH2HHasInvalidSettlementStatus, euroleagueGameSides, euroleagueStatus, euroleagueGameIsPlayed, euroleagueGameIsUpcoming, euroleagueGameIsLive and 63 more | 69, 70, 71, 72, 74, 76, 77, 79, 80, 91 | open |
| 69 | `parts/04-data-sources/23-euro-extract-game-stats.js` 🔒 | 311 | normalizeApiLiveEuroGame, fetchApiLiveEuroSeasonGames, bbEuroStatNumber, bbEuroFlattenStats, bbEuroLeagueStatsMap, bbEuroSideCode, bbEuroSideName, bbEuroExtractGameStats and 87 more | 58, 62, 68, 70, 71, 74, 77, 97, 132, 133 | open |
| 70 | `parts/04-data-sources/24-euro-apply-history-boxscore.js` 🔒 | 328 | bbEuroPersistGameBoxscore, bbEuroFetchGameBoxscore, bbEuroApplyHistoryBoxscore, bbEuroRefreshCurrentAdvancedRows, bbEuroScheduleHistoryBoxscores, bbEuroAttachHistoryBoxscores, map, rows and 51 more | 56, 62, 68, 69, 72, 74, 77, 121, 122, 401 | open |
| 71 | `parts/04-data-sources/25-poll-incrowd-euro-live-for-league.js` 🔒 | 311 | findIncrowdEuroGameByEventId, enrichIncrowdGameWithLiveHeader, bbLiveScoreOf, pollIncrowdEuroLiveForLeague, fetchIncrowdEuroCompetitionForEvent, fetchEuroleagueSeasonGames, fetchEuroleagueClubs, loadEuroleagueGamesForStats and 51 more | 42, 56, 67, 68, 69, 74, 76, 115, 134, 242 | open |
| 72 | `parts/04-data-sources/26-build-euroleague-team-stats-1-played.js` | 232 | buildEuroleagueTeamStats, tCode, _regUnverifiedCount, _qn, _allUnique, played, hc, ac and 46 more | 8, 56, 62, 66, 68, 70, 71, 73, 74, 121 | open |
| 73 | `parts/04-data-sources/27-build-euroleague-team-stats-2-overall-game-rows5.js` | 241 | scored5, allowed5, scoredDates5, allowedDates5, eventIds5, overallGameRows5, h1Scored5, h1Allowed5 and 15 more | 70, 72 | open |
| 74 | `parts/04-data-sources/28-load-fixtures-euroleague.js` 🔒 | 290 | bbEuroGameSideCode, buildEuroleagueH2H, _euroNormName, bbEuroNameTokens, bbEuroAliasMatch, _euroSideIdentityNodes, _euroSideNames, _euroCollectClubEntries and 76 more | 56, 67, 68, 69, 70, 76, 114, 146, 170, 194 | open |
| 75 | `parts/04-data-sources/29-euro-build-target-fixture-meta.js` 🔒 | 68 | bbEuroBuildTargetFixtureMeta, bbEuroGiveFeedIdentity, ds, ev, eventId, meta, probe, scope and 4 more | 47, 56, 68, 71, 74, 76, 87, 95, 121, 308 | open |
| 76 | `parts/04-data-sources/30-fetch-euroleague-core.js` 🔒 | 408 | fetchEuroleagueCore, _fillSide, _fetchGen, _fetchLeague, _nameA, _nameB, _stillValid, curLeague and 66 more | 50, 53, 68, 71, 74, 75, 93, 137, 183, 194 | open |
| 77 | `parts/04-data-sources/31-kbl-game-to-espn-competition.js` 🔒 | 313 | kblTruthy, kblYmd, kblGameToIso, kblGameIsPlayed, kblGameIsLive, kblGameIsUpcoming, kblTeamDisplayName, bbKblSeasonFromDate and 75 more | 42, 57, 58, 67, 68, 70, 78, 79, 80, 81 | open |
| 78 | `parts/04-data-sources/32-enrich-kbl-games-with-details.js` 🔒 | 73 | kblIsDomesticRegular, loadKblGamesForStats, bbStillMissing, enrichKblGamesWithDetails, cat, teamMap, now, from and 14 more | 34, 52, 67, 77, 79, 80, 81, 89, 93, 134 | open |
| 79 | `parts/04-data-sources/33-build-kbl-team-stats.js` | 403 | buildKblTeamStats, tCode, _regUnverifiedCount, _allUnique, played, hc, ac, isHome and 66 more | 52, 56, 67, 68, 70, 77, 78, 81, 82, 108 | open |
| 80 | `parts/04-data-sources/34-build-kbl-h2h.js` 🔒 | 326 | buildKblH2H, bbMeetingFailed, resolveKblTeamCode, findKblGameByEventId, fetchKblCompetitionForEvent, pollKblLiveForLeague, loadFixturesKbl, tA and 68 more | 1, 68, 74, 77, 81, 102, 114, 146, 194, 242 | open |
| 81 | `parts/04-data-sources/35-fetch-kbl-core.js` 🔒 | 223 | fetchKblCore, _fillSide, _fetchGen, _fetchLeague, _nameA, _nameB, _stillValid, curLeague and 37 more | 50, 53, 77, 78, 80, 93, 137, 183, 194, 399 | open |
| 82 | `parts/04-data-sources/36-fetch-sportradar-core.js` 🔒 | 264 | fetchSportradarCore, _fillSide, _fetchGen, _fetchLeague, _nameA, _nameB, _stillValid, curLeague and 50 more | 8, 35, 50, 53, 88, 93, 121, 137, 194, 399 | open |
| 83 | `parts/04-data-sources/37-sr-leagues-1-international-u20-central-american-and-caribbean.js` | 335 | SR_LEAGUES | 82, 84, 85, 86, 87, 90, 91, 114, 134, 140 | open |
| 84 | `parts/04-data-sources/38-sr-leagues-2-usa-ncaa-division-i-national-championship.js` | 337 |  | 83 | open |
| 85 | `parts/04-data-sources/39-sr-leagues-3-taipei-tpbl.js` | 334 |  | 83 | open |
| 86 | `parts/04-data-sources/40-sr-match-to-espn-competition.js` 🔒 | 292 | srGet, srMatchToEspnCompetition, fetchSportradarCompetitionForEvent, pollSportradarLiveForLeague, isSportradarAutoFetchLeague, srRegPeriodsForUtid, _srCache, hit and 60 more | 3, 36, 42, 87, 157, 242, 243, 274, 326, 395 | open |
| 87 | `parts/04-data-sources/41-sr-normalize-match.js` 🔒 | 238 | srRegisteredUtidForSeason, srMatchStatusText, srIsCompletedMatchPayload, bbFixtureVenueMeta, bbApplyFixtureVenueMeta, srNormalizeMatch, srSeasonIds, key and 59 more | 3, 10, 36, 47, 70, 71, 86, 88, 90, 92 | open |
| 88 | `parts/04-data-sources/42-sr-season-matches.js` 🔒 | 283 | srSeasonMatches, srResolveTeam, srNegCacheActive, srPeriodsLoad, srPeriodsSave, srDiagNote, srNoResultsDiagnosis, srSideHas4 and 53 more | 70, 82, 87, 89, 90, 91, 102, 173, 400, 456 | open |
| 89 | `parts/04-data-sources/43-sr-enrich-quarters.js` 🔒 | 119 | srEnrichQuarters, worker, stats, A, played, want, isA, takeA and 8 more | 78, 88, 90, 132, 238, 308 | open |
| 90 | `parts/04-data-sources/44-sr-load-games-for-stats.js` 🔒 | 308 | srLoadGamesForStats, _requestedKey, spec, uts, _sameComp, fx, idA, idB and 57 more | 36, 70, 82, 83, 87, 88, 89, 91, 114, 333 | open |
| 91 | `parts/04-data-sources/45-sr-build-h2h.js` 🔒 | 227 | srBuildH2H, srPrefetchFormForEvents, loadFixturesSportradar, tA, empty, coverage, _pool, _ex and 35 more | 36, 50, 56, 68, 70, 74, 88, 114, 146, 194 | open |
| 92 | `parts/04-data-sources/46-load-fixtures-espn.js` 🔒 | 203 | bbEspnScoreboardUrl, loadFixturesESPN, bbLabelEligible, bbLabelCapture, urlBase, key, isNcaaMen, qs and 44 more | 35, 36, 42, 45, 47, 49, 50, 87, 114, 194 | open |
| 93 | `parts/04-data-sources/47-fetch-espn-core.js` 🔒 | 97 | fetchESPN, fetchESPN_CORE, league, teamAName, teamBName, marketFields, _lineFixtureOpt, _marketLineKey and 12 more | 8, 9, 50, 53, 76, 81, 82, 94, 119, 398 | open |
| 94 | `parts/04-data-sources/48-persist-l10-window-espn.js` 🔒 | 91 | bbPersistL10WindowESPN, fetchESPNCore, result, store, rowById, games, _expectedWindowIds, write and 12 more | 50, 56, 87, 93, 95, 96, 97, 98, 137, 161 | open |
| 95 | `parts/04-data-sources/49-fetch-espn-core-1-h2h-early-p.js` | 261 | isNcaa, isNcaaW, _nA, _nB, leagueSlug, espnBase, teamAId, _autoMetaLocal and 35 more | 42, 50, 53, 59, 94, 96, 108, 120, 194, 410 | open |
| 96 | `parts/04-data-sources/50-fetch-espn-core-2-app-state-context-data.js` | 98 | lastMs, _autoRd, eventMs, rawDays | 8, 47, 50, 55, 56, 87, 94, 95, 167 | open |
| 97 | `parts/04-data-sources/51-fetch-espn-core-3-bind-p3-side-identity.js` | 100 | _bindP3SideIdentity, rows, rowTeamIds, rowCompetitionIds, identity, selectedId, uniqueRowTeam, _otherTeam and 10 more | 1, 8, 35, 50, 52, 53, 67, 94, 145, 194 | open |
| 98 | `parts/04-data-sources/52-tm-backfill-game-scores.js` | 275 | bbTmExtractGames, bbTmAllTrackedPicks, bbTmScoreFromCompetition, bbTmBackfillCandidates, bbTmBackfillGameScores, bbTmRawTrackedPicks, byEvent, lg and 49 more | 8, 36, 42, 51, 63, 66, 94, 95, 209, 395 | open |
| 99 | `parts/04-data-sources/53-ctx-carry-pack.js` | 62 | scrollResultsIntoViewNow, bbCtxCarryPack, bbCtxCarryUnpack, target, pool, mark, out, walk and 5 more | 213, 227, 368 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 100 | `parts/05-games-and-lines/01-710-fixture-series.js` | 92 | bb710FixtureSeries, bb710LastOwnHalfRows, root, periods, quarterMarket, take, value, q and 11 more | 8, 121, 123, 128, 238, 277 | open |
| 101 | `parts/05-games-and-lines/02-sporty-phrases.js` | 101 | bbStoreIndex, bbNormTeam, bbNameScore, s, games, raw, reg, idx and 8 more | 102, 128, 133, 135, 174, 175, 231, 244, 384, 406 | open |
| 102 | `parts/05-games-and-lines/03-sporty-match-event.js` 🔒 | 288 | bbSportyDice, bbSportyCover, bbSportyNameScore2, bbStrictTeamNameMatch, bbGameSides, bbSportyLeagueBoost, bbSportyMatchEvent, wrongLeagueGender and 58 more | 42, 74, 80, 88, 101, 105, 111, 115, 119, 456 | open |
| 103 | `parts/05-games-and-lines/04-sporty-main-line.js` 🔒 | 265 | bbSportyOutcomePrices, bbSportyOutcomeIds, bbSportyOutcomeSide, bbSportySidePrices, bbSportyIsEstimatedMarket, bbSportyMainLine, bbSportyPickLine, bbPickSide and 30 more | 36, 104, 105, 112, 116, 117, 118, 167, 339, 381 | open |
| 104 | `parts/05-games-and-lines/05-sporty-desc-match.js` 🔒 | 263 | bbSportyResetFieldPlaceholders, bbSportyNameIn, bbSportyQxTeamish, bbSportyDescMatch, bbSportyIsExplicitFtHandicapLabel, bbSportyParseHandicapSpecifier, bbSportyHandicapLadder, bbHalfLine and 45 more | 69, 103, 105, 106, 107, 116, 128, 199, 306, 381 | open |
| 105 | `parts/05-games-and-lines/06-sporty-resolve-handicap-line.js` 🔒 | 275 | bbSportyHcpWholeToHalf, bbSportyResolveHandicapLine, bbSportyH2Plausible, bbSportyResolveField, bbSportyParseEvent, bbSportyQxSanity, bbSportyEngineSidesReversed, bbSportySwapTeamField and 46 more | 35, 52, 102, 103, 104, 116, 117, 119, 339, 381 | open |
| 106 | `parts/05-games-and-lines/07-sporty-flatten-events.js` 🔒 | 82 | bbSportyCompactOutcomes, bbTodayTomorrow, bbYounger, bbSportyFlattenEvents, arr, t, now, _bbSpListCache and 9 more | 9, 47, 57, 102, 104, 111, 112, 115, 375, 381 | open |
| 107 | `parts/05-games-and-lines/08-parse-market-range-meta.js` | 163 | openSection, closeSection, lockSection, unlockSection, accordionOpen, lockFrom, parseMarketLine, applySmartLineToPick and 21 more | 9, 45, 53, 104, 115, 119, 184, 187, 194, 229 | open |
| 108 | `parts/05-games-and-lines/09-get-current-fixture-meta.js` | 76 | bbAutoMetaOfNow, getCurrentFixtureMeta, m, both, typed, fixtureSelect, selectedOpt, allOpts and 19 more | 47, 50, 55, 61, 67, 79, 95, 127, 146, 301 | open |
| 109 | `parts/05-games-and-lines/10-get-line-move-against-side.js` | 91 | rememberMarketLine, getLineMoveAgainstSide, mk, eventId, key, prev, firstSeenLine, entry and 9 more | 36, 47, 108, 167, 189, 193, 215, 231, 400 | open |
| 110 | `parts/05-games-and-lines/11-sporty-json.js` 🔒 | 224 | bbSportyFindPayload, bbSportyResponseDiagnostic, bbLinesLog, bbSportyEventFlags, bbSportySelectionSnapshot, bbSportySelectionStillCurrent, bbSportyTimingStart, bbSportyTimingFinish and 41 more | 57, 105, 111, 112, 115, 119, 143, 148, 212, 233 | open |
| 111 | `parts/05-games-and-lines/12-sporty-get-list.js` 🔒 | 271 | bbSportyGetList, bbSportyGetListFast, bbIsWomensCompetitionLabel, bbWomensLeagueAllowed, bbSportyLookup, _earlyHit, _joined, _mine and 35 more | 3, 56, 57, 97, 102, 105, 106, 119, 245, 296 | open |
| 112 | `parts/05-games-and-lines/13-sporty-fetch-event.js` 🔒 | 249 | bbSportyLiveCheckEvent, bbSlatePrefetchBudget, bbSportySlateIds, bbSportyPrefetchSlate, bbSportyFetchEvent, _bbSpLiveCheckCache, BB_SP_LIVE_CHECK_TTL, eventKey and 43 more | 3, 9, 57, 68, 70, 106, 110, 119, 253, 381 | open |
| 113 | `parts/05-games-and-lines/14-fetch-nba-summer-game-refs-via.js` 🔒 | 78 | fetchNbaSummerGameRefsViaScoreboard, tId, _thisYear, _scanYear, startDate, endDate, dateKeys, _summerBatchSize and 19 more | 47, 49, 50, 53, 58, 61, 67, 74, 134, 150 | open |
| 114 | `parts/05-games-and-lines/15-append-cloudbet-fixtures.js` 🔒 | 149 | bbFixtureLeagueIsNonNormal, bbAppendCloudbetFixtures, loadFixtures, BB_FIXTURE_NON_NORMAL_RE, BB_FIXTURE_NON_NORMAL_LEAGUES, k, o, myToken and 6 more | 35, 47, 74, 80, 90, 91, 92, 194, 368, 376 | open |
| 115 | `parts/05-games-and-lines/16-auto-resolve-sporty-event.js` 🔒 | 224 | bbVisibleWipe, bbAfterBlank, bbAutoLinesStatus, bbWarmStatsFeeds, bbAutoResolveSportyEvent, root, el, t and 35 more | 45, 53, 71, 102, 106, 107, 110, 119, 398, 401 | open |
| 116 | `parts/05-games-and-lines/17-apply-main-lines.js` 🔒 | 252 | bbAutoHandicapFallback, bbAutoInventory, bbAutoFieldShown, bbWholeLineOver, bbBufferStashRecord, bbBufferSimTrial, bbApplyOwnHandicapLine, bbApplyOwnWouLine and 42 more | 103, 104, 105, 117, 168, 181, 184, 193, 307, 364 | open |
| 117 | `parts/05-games-and-lines/18-auto-apply-event.js` 🔒 | 136 | bbAutoApplyEvent, out, data, quoteFetchedAt, quoteAgeKnown, quoteAgeMs, _isSnap, put and 18 more | 102, 103, 105, 112, 115, 116, 119, 308, 372, 438 | open |
| 118 | `parts/05-games-and-lines/19-auto-parse-diag.js` 🔒 | 65 | bbAutoMissingLabels, bbAutoNotInFeed, bbAutoParseDiag, bbAutoLinesShowTag, L, need, rows, ms and 1 more | 103, 116, 119, 184, 275, 308, 381 | open |
| 119 | `parts/05-games-and-lines/20-auto-fetch-lines.js` 🔒 | 311 | bbAutoFetchLines, onFixtureSelect, pickFixture, bbSettleFetchAlerts, fs, opt, gen, engA and 50 more | 50, 53, 93, 102, 105, 111, 115, 118, 366, 395 | open |
| 120 | `parts/05-games-and-lines/21-resolve-auto-fetch-event-meta.js` 🔒 | 66 | resolveAutoFetchEventMeta, queryDates, payloadResults, payloads, _refKnown, _refMs, f, v and 13 more | 47, 55, 58, 59, 92, 95, 108, 161, 194, 252 | open |
| 121 | `parts/05-games-and-lines/22-get-fixture-side-role.js` | 92 | showRunError, avgOrNaN, getFixtureSideRole, bbSideWord, bbParseEventTimeMs, bbEventStrictlyBeforeCutoff, normalizeAsOfCutoff, bbResolvePredictionCutoffMs and 18 more | 125, 127, 136, 148, 152, 153, 165, 190, 193, 197 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 122 | `parts/06-form-and-meetings/01-710-h2h-team-ids.js` | 162 | bb710H2HFromMs, bb710H2HTeamIds, bb710PrerequisiteReason, bb710RegulationRows, bb710FtSeries, league, pair, root and 36 more | 8, 12, 13, 36, 70, 123, 127, 136, 169, 412 | open |
| 123 | `parts/06-form-and-meetings/02-710-series.js` | 63 | bb710TeamTotalSeries, bb710Series, cut, ar, rows, S, teamA | 100, 122, 125, 128, 169 | open |
| 124 | `parts/06-form-and-meetings/03-710-h2h.js` | 132 | bbH2HGateRowCompetitionVerified, bbH2HPossible, bb710H2H, rawLeague, rawCurrent, league, current, ids and 21 more | 8, 12, 36, 54, 56, 121, 125, 127, 146, 169 | open |
| 125 | `parts/06-form-and-meetings/04-710-h2h-margins.js` | 123 | bb710FormSeries, bb710H2HMargins, bb710EvaluateMargin, S, out, fb, have, alt and 15 more | 8, 12, 56, 70, 121, 124, 127, 146, 169, 173 | open |
| 126 | `parts/06-form-and-meetings/05-710-h2h-qualification.js` | 46 | bb710H2HQualification, rows, values, n, c, hits, decided, requiredHits | 169, 173, 231 | open |
| 127 | `parts/06-form-and-meetings/06-bb-h2h-final-evaluate.js` | 367 | bbH2HFinalFin, bbH2HFinalQ4, bbH2HFinalFT, bbH2HFinalRowValue, bbH2HCurrentFixtureEventIds, bbH2HFinalMeetings, bbH2HFinalManual, bbH2HFinalObservations and 58 more | 108, 121, 122, 124, 125, 146, 153, 169, 173, 465 | open |
| 128 | `parts/06-form-and-meetings/07-build-opponent-period-context.js` | 265 | bbBuildOpponentPeriodContext, seasonKeyOf, addTeam, bbOpponentPreviousSeasonKey, bbOpponentAdjustedPeriodValue, ctx, keys, seenByMarket and 46 more | 1, 100, 101, 104, 121, 122, 123, 131, 135, 175 | open |
| 129 | `parts/06-form-and-meetings/08-qx-league-sample.js` | 226 | bbQxIsKey, bbQxName, bbQxRec4, bbQxGame, bbQxCurrentCompetitionIdentity, bbQxSameComp, bbQxTeamGames, bbQxLeagueSample and 34 more | 8, 47, 52, 54, 55, 121, 128, 131, 136, 366 | open |
| 130 | `parts/06-form-and-meetings/09-qx-team-scoring-shape.js` | 175 | bbQxTeamScoringShape, bbQxRng, bbQxSeedOf, bbQxSummarise, valid, own, allowed, home and 25 more | 54, 128, 131, 167, 178, 354 | open |
| 131 | `parts/06-form-and-meetings/10-qx-model.js` | 352 | bbQxModel, res, G, cutoffMs, teamAProj, idx, idA, _qxHaveIds and 61 more | 8, 12, 54, 121, 128, 129, 130, 216, 217, 220 | open |
| 132 | `parts/06-form-and-meetings/11-qx-store-save.js` | 287 | bbQxLineSanity, bbQxThreshold, bbSingleQuarterThreshold, bbQxActualFromQuarters, bbQxQuartersFromLinescores, bbQxQuartersFromCompetition, bbQxTake, bbQxStoreLoad and 42 more | 1, 5, 33, 69, 134, 253, 265, 271, 272, 406 | open |
| 133 | `parts/06-form-and-meetings/12-qx-reg-only-record.js` | 140 | bbQxSeasonOf, bbQxQ4, bbQxRegOnlyRecord, bbQxPeriods, d, seasonYear, q, out and 29 more | 35, 47, 69, 70, 72, 79, 101, 132, 134, 135 | open |
| 134 | `parts/06-form-and-meetings/13-qx-ingest-rows.js` | 262 | bbQxIngestRows, bbQxIngestEspnGame, ledger, reject, st, H, formatKey, hAllP and 48 more | 36, 47, 52, 56, 71, 78, 132, 133, 136, 167 | open |
| 135 | `parts/06-form-and-meetings/14-qx-index-build.js` | 67 | bbQxIndexBuild, bbQxIndex, bbQxNorm, base, r, namespace, baseFixtureKey, raw and 6 more | 5, 13, 36, 83, 101, 128, 131, 132, 133, 366 | open |
| 136 | `parts/06-form-and-meetings/15-qx-team-ids.js` | 232 | bbQxTeamIds, fullId, canonicalName, namesMatch, checkedRawId, findName, addNS, scanAll and 47 more | 8, 13, 35, 36, 50, 56, 121, 122, 129, 134 | open |
| 137 | `parts/06-form-and-meetings/16-persist-provider-l10-window.js` | 219 | bbStrictL10Window, bbProviderSeasonId, bbStrictL10FromProviderRows, bbPersistProviderL10Window, bbProviderL10SideState, bbWriteProviderL10VerifiedState, REQUIRED, _bbSeen10 and 32 more | 63, 67, 76, 77, 81, 82, 94, 98, 108, 161 | open |
| 138 | `parts/06-form-and-meetings/17-show-games-used.js` | 59 | bbRestZone, bbL10State, bbL10Note, bbShowGamesUsed, getFixtureTournamentId, bbPickFirstNonEmptyArray, v, s and 12 more | 8, 50, 53, 54, 55, 67, 70, 74, 166, 183 | open |
| 139 | `parts/06-form-and-meetings/18-period-collapse.js` | 122 | bbPeriodCollapse, fin, wilsonLow, p, out, list, PERIOD_MK, byEvent and 13 more | 167, 310, 328, 353 | open |
| 140 | `parts/06-form-and-meetings/19-resolve-history-provider.js` | 65 | bbResolveHistoryProvider, isEspnAutoFetchLeague, getIncrowdEuroCompetition, k, slug | 14, 35, 36, 42, 45, 49, 56, 67, 72, 83 | open |
| 141 | `parts/06-form-and-meetings/20-extract-team-box-stat-map-from.js` 🔒 | 153 | _extractTeamBoxStatMap, _extractTeamBoxStatMapFromPlayers, bbEspnOvertimePositivelyVerified, bbMergeMissingPaceComponents, sMap, v, myPlayers, block and 33 more | 51, 53, 62, 86, 98, 183, 200, 212, 213, 308 | open |
| 142 | `parts/06-form-and-meetings/21-bb-h2h-evidence.js` | 128 | bbH2HEvidence, bbSampleStats, filterSeriesForCurrentCompetition, P, L, series, one, num and 24 more | 47, 55, 127, 148, 152, 167, 185, 188, 189, 277 | open |
| 143 | `parts/06-form-and-meetings/22-apply-l10-completeness-gate.js` | 110 | bbT3Bounds, bbApplyL10CompletenessGate, L, _doc, _countOf, el, parts, n and 22 more | 1, 8, 36, 50, 56, 66, 88, 97, 161, 187 | open |
| 144 | `parts/06-form-and-meetings/23-validate-last5-series-inputs.js` | 88 | last5SeriesFieldIds, countLast5Values, validateLast5SeriesInputs, bbNoDataResultsHtml, applyLast5SeriesAlert, bindLast5SeriesGuards, ids, LAST10_MAX_GAMES and 14 more | 9, 44, 53, 76, 81, 82, 97, 115, 168, 214 | open |
| 145 | `parts/06-form-and-meetings/24-p3-select-validated-history.js` | 224 | bbP3ResolveTeamId, bbP3SameEventTime, bbP3RowsForSeries, bbP3SelectValidatedHistory, bbP3HistoryProvenance, sideData, candidates, valid and 38 more | 8, 50, 54, 76, 97, 108, 121, 136, 152, 192 | open |
| 146 | `parts/06-form-and-meetings/25-bb-h2h-target-pair.js` | 105 | bbH2HCleanId, bbH2HExactTeamPair, bbH2HTargetPair, bbH2HSeenTwin, bbH2HCanonicalGameFingerprint, bbH2HEventCompetitionId, bbH2HSelectedCompetitionIds, bbH2HVerifyEventCompetition and 22 more | 47, 67, 74, 80, 91, 124, 125, 127, 147, 153 | open |
| 147 | `parts/06-form-and-meetings/26-select-auto-h2h-window.js` | 336 | bbH2HAttachSelectedIds, h2hCompetitionKey, selectAutoH2HWindow, poolFrom, meanN, bbH2HStatusMessage, bbJoinH2HNotes, bbApplyAutoH2HToBoxes and 82 more | 8, 12, 55, 56, 74, 146, 169, 170, 173, 257 | open |
| 148 | `parts/06-form-and-meetings/27-get-period-advanced-series.js` | 318 | bbFormulaInputs, bbTeamPoints, bbH2HWeightInputs, getH2HWeight, getCombinedOffDefVolatilityRatio, getSampleTier, finiteCount, getPeriodAdvancedSeries and 89 more | 121, 149, 153, 195, 196, 197, 209, 277, 353, 400 | open |
| 149 | `parts/06-form-and-meetings/28-compute-pace-adjusted-matchup-projection.js` | 250 | bbComputePaceAdjustedMatchupProjection, selectedFeatureLength, getLineSanityBands, BB_P2_PERIOD_OBSERVATION_MAX_RATING_PER100, clean, _seriesAligned, n, ids and 52 more | 33, 36, 148, 186, 195, 196, 197, 400, 401, 403 | open |
| 150 | `parts/06-form-and-meetings/29-select-ncaa-season-pool.js` | 52 | isGameOnOrAfter2022, bbSchedWhy, bbSelectNcaaSeasonPool, ts, d, x, lk, scope and 5 more | 36, 55, 61, 72, 74, 79, 80, 95, 113, 121 | open |
| 151 | `parts/06-form-and-meetings/30-ensure-h2h-loaded.js` 🔒 | 105 | bbPurgeH2HCaches, bbFetchH2HWithRetry, bbEnsureH2HLoaded, tA, schedPrefix, urlPrefix, m, games and 9 more | 8, 35, 36, 49, 50, 53, 67, 86, 88, 93 | open |
| 152 | `parts/06-form-and-meetings/31-p3-select-canonical-ledger-series.js` 🔒 | 372 | filterEventsAsOf, resolvePredictionAsOf, bbTagsForSeries, bbP3SelectCanonicalLedgerSeries, bbP3HistoryProviderAllowed, getFetchedSeries, getManualSeries, getManualAllowedSeries and 84 more | 47, 67, 121, 145, 153, 169, 188, 192, 208, 210 | open |
| 153 | `parts/06-form-and-meetings/32-get-massacre-h2h-series.js` | 268 | bbH2HTemporalDecayProfile, bbValidatedH2HFallback, getMassacreH2HSeries, BB_H2H_TIME_DECAY_HALF_LIFE_DAYS, ref, weights, ms, valid and 60 more | 12, 54, 121, 127, 146, 148, 152, 169, 170, 195 | open |
| 154 | `parts/06-form-and-meetings/33-ncaa-second-half-series-for-side.js` | 208 | bbH2ModelRows, bbH2ProjectionValues, bbH2RawValues, bbH2DisplayValues, bbH2PersistModelHistory, bbReadH2InputSeries, bbWriteH2InputSeries, bbClearSecondHalfInputSeries and 33 more | 8, 54, 95, 113, 121, 167, 197, 231, 277, 400 | open |
| 155 | `parts/06-form-and-meetings/34-ledger-feed-scope-matches-league.js` | 69 | bbLedgerCompetitionMatchesLeague, bbLedgerFeedScopeMatchesLeague, bbLedgerRowHasVerifiedCompetition, cid, key, rest, leaguePart, wantSlug and 16 more | 35, 36, 48, 49, 52, 56, 82, 83, 97, 140 | open |
| 156 | `parts/06-form-and-meetings/35-qx-fill-quarter-inputs.js` | 197 | bbQxAllInputIds, bbQxEveryInputId, bbQxClearQuarterInputs, bbQxParseBox, bbQxReadSide, bbQxManualQuarterGames, bbQxSnapshotSeries, bbQxSetDirect and 31 more | 8, 61, 76, 81, 82, 97, 131, 160, 194, 197 | open |
| 157 | `parts/06-form-and-meetings/36-regulation-only.js` | 397 | installRegulationOnlyIntegrityLayer, requiredSeriesIds, inspectInputs, clearHistoryBeforeRetry, surfaceIncompleteWarning, surfaceMissingNotice, $, SCORE_METRICS and 71 more | 8, 50, 53, 56, 59, 60, 61, 67, 69, 86 | open |
| 158 | `parts/06-form-and-meetings/37-canonicalize-1-ms-of.js` | 266 | installBBStage10CanonicalHistory, canonicalize, safeInt, msOf, n, listRows, periods, teamId and 47 more | 1, 70, 121, 128, 159, 160, 238, 328 | open |
| 159 | `parts/06-form-and-meetings/38-canonicalize-2-output.js` | 198 | cutoffRaw, cutoff, _d, eligible, _settleMs, rows, pick, halfRows and 33 more | 1, 8, 56, 121, 128, 158, 180, 227, 277, 296 | open |
| 160 | `parts/06-form-and-meetings/39-canonical-history-4-10-canonicalize-side.js` 🔒 | 59 | root, node, own, expected, normalized, p, write, el and 4 more | 8, 36, 50, 76, 93, 156, 158, 184, 192, 238 | open |
| 161 | `parts/06-form-and-meetings/40-hist-ledger-step3.js` | 185 | emptyState, load, persist, slotKey, isFiniteMs, normalizeGame, playedMsOf, slot and 7 more | 3, 42, 54, 56, 87, 94, 95, 120, 137, 143 | open |

## 07. Injuries and rest days

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 162 | `parts/07-injuries-and-rest/01-rest-fatigue.js` | 173 | bbRestAndStart, bbRestFatigue, sd, rows, valid, ft, s1, fin and 26 more | 8, 167, 262, 283, 296, 301, 308, 328, 333, 392 | open |
| 163 | `parts/07-injuries-and-rest/02-fetch-injury-meta.js` 🔒 | 234 | bbPlayersOnCourt, bbPlayerNameKey, bbPlayerGames, fetchInjuryMeta, stripOTFromScores, side, block, iMin and 50 more | 34, 36, 43, 47, 53, 58, 62, 69, 74, 277 | open |
| 164 | `parts/07-injuries-and-rest/03-label-restore.js` | 48 | bbLabelRestore, n, setAttr, root, p | 92, 207 | open |
| 165 | `parts/07-injuries-and-rest/04-home-court-side-adjustment.js` | 92 | bbRenderTeamMemorySection, bbVenueReliabilityShrink, bbHomeCourtSideAdjustment, count, k, raw, num, _neutral and 27 more | 47, 69, 87, 108, 121, 138, 167, 195, 196, 197 | open |
| 166 | `parts/07-injuries-and-rest/05-refresh-home-venue-readouts.js` | 51 | bbRefreshHomeVenueReadouts, stale, el, root, venueDefs, sEl, aEl, ctx and 10 more | 8, 9, 45, 108, 138, 157, 167, 192, 229, 366 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 167 | `parts/08-engine/01-wnba-family-and-math.js` | 118 | bbStrictFinite, cleanSeries, _bbErfc, _normalCdf, BB_WNBA_FAMILY, text, x2, f and 7 more | 12, 34, 35, 36, 44, 54, 134, 168, 190, 215 | open |
| 168 | `parts/08-engine/02-signal-model-params.js` | 190 | bbPickDir, bbAttachPlayReasons, bbSignalBucket, bbSignalModelParams, bbUnsupportedSplitSettlementLine, bbResolveKnownPushProbability, bbConditionalWinProbability, bbSignalOutcomeProbabilities and 47 more | 54, 116, 167, 174, 194, 196, 199, 223, 224, 372 | open |
| 169 | `parts/08-engine/03-710-cutoff-ms.js` | 97 | bbH2HHides, bb710FormCheck, bb710MarginFormCheck, bb710H2HRequiredHits, bb710Parse, bb710Value, bb710Valid, bb710Count and 17 more | 12, 122, 124, 125, 126, 127, 147, 152, 153, 173 | open |
| 170 | `parts/08-engine/04-710-gate-rows-from-games.js` | 131 | bbQuartersOf, bbQuartersFromArr, bb710FillQuarterBoxes, bbH2HStrictScoreInt, bbH2HValidatedQuarterPair, bb710GateRowsFromGames, q, v and 19 more | 12, 54, 67, 68, 70, 74, 78, 80, 147, 153 | open |
| 171 | `parts/08-engine/05-710-box-fallback.js` | 48 | bb710BoxNums, bb710BoxPair, bb710BoxFallback, e, x, w, out, p and 3 more | 125, 127, 169 | open |
| 172 | `parts/08-engine/06-710-margin-qualification.js` | 51 | bb710MarginQualification, rows, margins, n, hits, v, decided, requiredHits | 169, 173, 231 | open |
| 173 | `parts/08-engine/07-710-apply-gate.js` | 112 | bb710H2HGap, bb710ApplyGate, g, old, y, mk, pickText, directionMatch and 13 more | 8, 44, 88, 125, 126, 127, 147, 169, 189, 381 | open |
| 174 | `parts/08-engine/08-eval-for-pick.js` | 76 | bbEvalForPick, bbPlayReasonText, bbStoreLoad, bbLsChars, mk, lg, edge, ctx and 8 more | 12, 101, 116, 143, 167, 168, 182, 192, 193, 223 | open |
| 175 | `parts/08-engine/09-per-val.js` | 62 | bbIsOtEvent, bbSeasonKeyOf, bbPerVal, ft, p, g, reg, qIndex and 5 more | 5, 70, 87, 101, 128, 129, 135, 170, 302, 366 | open |
| 176 | `parts/08-engine/10-fixture-start-ms.js` | 81 | relabel, bbCurLeague, bbFixtureStartMs, _origErr, _inHook, _args, _msg, a and 7 more | 47, 102, 106, 108, 119, 207, 353, 392 | open |
| 177 | `parts/08-engine/11-unified-sim-joint-wou.js` | 164 | bbUnifiedSimClamp, bbUnifiedSimParam, bbUnifiedSimNormal, bbUnifiedSimSummary, bbUnifiedCalibrateForecastErrorSamples, bbUnifiedSimNormShape, bbUnifiedSimMarginSummary, bbUnifiedSimJointWou and 20 more | 56, 148, 167, 168, 173, 178, 179, 180, 181, 187 | open |
| 178 | `parts/08-engine/12-build-unified-full-market-simulation-1-samples.js` | 253 | bbBuildUnifiedFullMarketSimulation, aMean, fail, league, _regMinutes, _otFormatKnown, _otMarginSeed, _configuredOtTeamA and 80 more | 12, 34, 35, 130, 132, 143, 167, 177, 179, 180 | open |
| 179 | `parts/08-engine/13-build-unified-full-market-simulation-2-forecast-error-market-inputs.js` | 254 | qCal, clampShare, whole, qa, dA12, dB12, h2BaseA, h2BaseB and 50 more | 74, 132, 136, 167, 177, 178, 180, 181, 182, 354 | open |
| 180 | `parts/08-engine/14-build-unified-full-market-simulation-3-meta.js` | 204 | empirical, meta, own | 52, 56, 70, 131, 136, 148, 157, 159, 178, 179 | open |
| 181 | `parts/08-engine/15-apply-unified-simulation-to-pick.js` | 296 | bbUnifiedWilsonLowerBound, bbVerifyUnifiedSimulationProvenance, bbApplyUnifiedSimulationToPick, n, den, half, cfg, s and 26 more | 70, 116, 121, 148, 167, 173, 177, 179, 184, 224 | open |
| 182 | `parts/08-engine/16-unified-sim-sync-margin-pick-projection.js` | 178 | bbUnifiedSimSyncPickProjection, bbUnifiedSimSyncMarginPickProjection, mk, supported, otSensitive, raw, total, v and 22 more | 143, 167, 174, 178, 179, 187, 193, 224, 238, 307 | open |
| 183 | `parts/08-engine/17-other-competition-games.js` | 71 | bbKnowGame, bbKnowBoth, bbOtherCompetitionGames, bbEspnNextGames, bbNoteTeamGames, _bbKnownGames, id, k and 17 more | 8, 36, 58, 61, 67, 76, 81, 82, 138, 456 | open |
| 184 | `parts/08-engine/18-apply-grade-gate.js` | 96 | bbNormalizeGradeLabel, bbCanonicalPredictionGrade, bbResultRowGrade, bbSetFinalConfidenceGrade, bbApplyGradeGate, INJURY_OPPONENT_BOOST_FACTOR, g, valid and 10 more | 187, 199, 208, 210, 224, 237, 248, 250, 261, 315 | open |
| 185 | `parts/08-engine/19-bb-protected-edge-policy.js` | 65 | bbEdgeBucketForMarket, bbLeagueEdgeTierValue, mk, bucket, lk, read, v, own and 2 more | 12, 15, 36, 132, 142, 148, 187, 189, 192, 193 | open |
| 186 | `parts/08-engine/20-calculate-advanced-metrics.js` | 47 | bbEstimateTeamPossessions, calculateAdvancedMetrics, BB_FT_POSSESSION_COEFFICIENT, mine, opponent, possM, possO, policy and 8 more | 62, 70, 149, 167, 296, 400, 401 | open |
| 187 | `parts/08-engine/21-apply-sibling-market-contradiction-gate.js` | 271 | forcePickNoPlayWithNote, rangeStateOf, buildRangeState, isMarketInputBad, applySiblingMarketContradictionGate, applyTeamMarginConsistencyGate, bbMergeT6IntoIntegrity, bbRecentFormEvidence and 69 more | 8, 54, 69, 107, 127, 143, 184, 189, 215, 224 | open |
| 188 | `parts/08-engine/22-trap-sample.js` | 146 | bbTrapSample, bbUnderEdgeFactor, bbShadowLog, root, single, src, vals, v and 39 more | 8, 47, 55, 136, 142, 152, 167, 189, 262, 277 | open |
| 189 | `parts/08-engine/23-apply-bb-market-gate.js` | 346 | applyBBMarketGate, getRawMarketInputMap, originalCandidatePick, mk, _volCapRaw, _volCap, VOL_CAP, txt and 52 more | 56, 69, 109, 142, 173, 187, 188, 192, 215, 400 | open |
| 190 | `parts/08-engine/24-p3-legacy-equal-weight-average.js` | 153 | bbP3LegacyEqualWeightAverage, getDateAwareOrFallbackAverage, stdDev, safeArr, displayLine, formatProjectionWhole, formatPickLine, formatTrackedDate and 43 more | 8, 54, 121, 152, 167, 237, 248, 267, 328, 339 | open |
| 191 | `parts/08-engine/25-resolve-q1-team-total-projection.js` | 72 | bbResolveQ1TeamTotalProjection, side, full, meta, bundle, rows, q1, toleranceRaw and 15 more | 167, 218, 321, 333, 354, 363, 400, 410 | open |
| 192 | `parts/08-engine/26-get-pick.js` | 200 | validateLines, validateLinesFromExtracted, getResolvedInputSource, isFetchedAuthoritative, setTeamInputIntegrityTag, getOverallSeries, computeEffectivePointThreshold, getPick and 45 more | 145, 152, 174, 185, 189, 193, 211, 212, 236, 277 | open |
| 193 | `parts/08-engine/27-select-lock.js` | 297 | detectTrapMeta, detectTrap, bbLockable, bbLockRankPool, bbLockHistory, bbLockRankChoose, bbLockSelectorCandidateFromPick, selectLock and 95 more | 109, 116, 121, 185, 192, 194, 199, 220, 225, 253 | open |
| 194 | `parts/08-engine/28-get-confidence-grade-raw.js` | 372 | getConfidenceModelProvenance, bbClearServedConfidence, getConfidenceGrade, _bbGetConfidenceGradeRaw, readLooseSeries, applyAvailabilityLayer, setFieldValues, setDisplayValues and 62 more | 9, 45, 50, 53, 76, 81, 82, 114, 168, 229 | open |
| 195 | `parts/08-engine/29-compute-ft-projection.js` | 252 | computeFTProjection, _ctxRoot, _injuryConfigRaw, _injuryConfigScale, _requiredData, eb, leagueBase, volLimit and 68 more | 148, 199, 209, 215, 216, 219, 220, 221, 222, 396 | open |
| 196 | `parts/08-engine/30-compute-1-h-projection.js` | 253 | compute1HProjection, getMarketVolLimit, getSeasonYearForDateAndLeague, _ctxRoot, _injuryConfigRaw1H, _injuryConfigScale1H, _requiredData1H, eb and 70 more | 35, 148, 149, 209, 215, 219, 220, 221, 222, 396 | open |
| 197 | `parts/08-engine/31-compute-second-half-projection.js` | 316 | bbPrefillSecondHalfInputs, bbCombineCorrelatedTotalVolatilityRatio, bbComputeSecondHalfProjection, root, fixture, write, pack, compId and 61 more | 35, 36, 47, 50, 54, 121, 148, 149, 154, 209 | open |
| 198 | `parts/08-engine/32-enforce-grade-nan.js` | 47 | bbEnforceGradeNaN, bbGradeNaNObserver, arm, cells, grade, prediction, passed, busy and 1 more | 210, 215, 253, 310, 311, 331, 332, 360, 376, 469 | open |
| 199 | `parts/08-engine/33-mm-wou-pick.js` | 218 | bbMmNoPlay, bbMmBase, bbMmMargin, bbMmFinish, bbMmGradeRank, bbMmComponent, bbMmHandicapLineFromInput, bbMmHandicapPick and 26 more | 44, 104, 167, 168, 184, 193, 195, 196, 210, 211 | open |
| 200 | `parts/08-engine/34-team-ratings.js` | 73 | bbTeamRatingsInstall, bases, row, base, fix, ready, pull, seasons and 6 more | 3, 8, 34, 35, 83, 121, 141, 198, 213, 245 | open |
| 201 | `parts/08-engine/35-one-pick.js` | 84 | bbOnePickInstall, steps, wouOf, sideOf, lineOf, madeAt, newestOf, marketOf and 12 more | 208, 237, 248, 253, 301, 307, 377, 378, 455, 461 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 202 | `parts/09-predict/01-page-league-section.html` | 351 | #leagueSection, #leagueSelect |  | open |
| 203 | `parts/09-predict/02-page-espn-section.html` | 131 | #espnSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect, #teamALabel, #teamAName and 54 more | 9, 34, 45, 52, 70, 114, 184, 279, 319, 411 | open |
| 204 | `parts/09-predict/03-page-a-2-h-section.html` | 135 | #a1HAllowed, #a1HScoredHome, #a1HAllowedHome, #a2HSection, #a2HScored, #a2HAllowed, #a2HScoredHome, #a2HAllowedHome and 57 more | 184, 279, 319, 411 | open |
| 205 | `parts/09-predict/04-page-h2h-section.html` | 173 | #bQ4ScoredLabel, #bQ4Scored, #bQ4Allowed, #bQ4ScoredAway, #bQ4AllowedAway, #h2hSection, #h2hAutoTag, #useFTH2HLabel and 37 more | 9, 127, 143, 184, 279, 286, 337, 353, 379, 411 | open |
| 206 | `parts/09-predict/05-validate-fetch-section.js` | 52 | validateFetchSection, league, fetchBtn, _fetchRoute, teamAName, teamBName, fixtureOpt, hasActivity and 12 more | 8, 9, 35, 42, 45, 50, 53, 114, 119, 194 | open |
| 207 | `parts/09-predict/06-wipe-match-state.js` | 124 | bbWipeMatchState, _rb, el, _dash, _bm, _snap, __bbMatchGen, __espnCoreFetchGen and 9 more | 8, 42, 45, 46, 50, 53, 58, 194, 395, 398 | open |
| 208 | `parts/09-predict/07-get-pick-explanation-factors.js` | 126 | getPickExplanationFactors, bbLineNoteHtml, bbShortWhyFactors, buildPickExplanationDetails, getConfidenceClass, formatEdge, factors, _n and 40 more | 1, 53, 74, 108, 116, 152, 184, 201, 210, 469 | open |
| 209 | `parts/09-predict/08-validate-required-prediction-data.js` | 244 | bbMarketKeyFromLabel, bbResolveMarketIdentity, validateRequiredPredictionData, sanitizePredictionResult, noPlayProjectionResult, validateAdvancedObservationAlignment, bbPaceAuditPeriodDurationMinutes, getAdvancedStatsEligibility and 56 more | 98, 148, 152, 195, 196, 197, 215, 277, 279, 295 | open |
| 210 | `parts/09-predict/09-build-result-rows.js` | 192 | buildResultRows, tracked, outputAllowedMarkets, leagueFinalPicks, isLock, isNoPlay, _isConditionalQ1Team, _q1TeamDisplayLine and 43 more | 44, 152, 184, 197, 198, 208, 225, 237, 250, 252 | open |
| 211 | `parts/09-predict/10-extract-inputs.js` | 113 | withErrorBoundary, extractInputs, readLine, readSeries, bbCloneRunExtractedInputs, bbRunDataStamp, bbCaptureRunInputSnapshot, msg and 15 more | 8, 44, 192, 199, 215, 219, 220, 221, 222, 261 | open |
| 212 | `parts/09-predict/11-validate-input-integrity-for-run.js` | 354 | validateInputIntegrityForRun, validateExtractedInputs, chk, bbRunPaintClock, bbRunClearWatchdog, bbRunArmWatchdog, bbRunRenderNaNTable, bbRunProgressRow and 82 more | 8, 44, 53, 121, 192, 213, 215, 219, 224, 228 | open |
| 213 | `parts/09-predict/12-run-engine.js` | 120 | bbCtxCarryRestore, bbRunWhenInputsArrive, bbRunReleaseQueued, runEngine, bbRunAbsence, bbAbsencePoints, fa, data and 19 more | 6, 8, 9, 35, 45, 212, 214, 228, 366, 368 | open |
| 214 | `parts/09-predict/13-run-engine-1-typo.js` | 103 | bbRunEngineImpl, _countSeries, _currentRunMarket, _runMatchGeneration, _bbRunAbandoned, runBtn, table, leagueSelectEl and 14 more | 144, 213, 215, 219, 220, 224, 225, 227, 228, 394 | open |
| 215 | `parts/09-predict/14-run-engine-1-policy-no-play-reason.js` | 358 | _localState, _merged, isWnbaRun, leagueAllowedMarkets, marketAllowedForLeague, _liveNoPlayReasons, _runMinValidGames, _policyNoPlayReason and 52 more | 195, 211, 212, 217, 219, 220, 221, 222, 223, 396 | open |
| 216 | `parts/09-predict/15-run-engine-2.js` | 34 | _qxBase, _pre | 8, 131, 152, 195, 211, 214, 215, 403 | open |
| 217 | `parts/09-predict/16-run-engine-3-qx-row.js` | 80 | _qxRow, out, sub, b, lineOk, san | 129, 131, 132, 167, 195, 211, 214, 215, 218, 220 | open |
| 218 | `parts/09-predict/17-run-engine-4-q1-team-market.js` | 95 | hqQ, hqPick, qQ, _qxPreOf, _q1TeamMarket, out, teamIsA, ownShares and 12 more | 56, 167, 191, 195, 214, 215, 217, 219, 220, 222 | open |
| 219 | `parts/09-predict/18-run-engine-5-p10-push.js` | 273 | q1TeamAQ, q1TeamBQ, _simHandicapLine, _rawSimHandicapLine, _simPeriodCount, _simFixtureId, _p10PreSimCandidates, _p10CandidateByKey and 37 more | 195, 196, 211, 212, 214, 215, 220, 222, 287, 307 | open |
| 220 | `parts/09-predict/19-run-engine-6-refresh-final-pick.js` | 267 | _simAligned, _simRegDeltaA, _simRegDeltaB, qxFinalRes, _qxFinalBase, _why, _q1TeamA_final, _q1TeamB_final and 4 more | 131, 193, 195, 196, 211, 214, 215, 218, 219, 221 | open |
| 221 | `parts/09-predict/20-run-engine-7-q1-team-grade.js` | 220 | ftConfidence, h1VolatilityForConf, h2VolatilityForConf, h2Trap, h2Confidence, h1Trap, h1Confidence, h1ConfidenceFinal and 21 more | 47, 50, 167, 193, 195, 196, 211, 215, 220, 222 | open |
| 222 | `parts/09-predict/21-run-engine-8-picks.js` | 279 | _q1TeamAG, _q1TeamBG, _qG, phase2Activation, netA, netB, picks | 167, 184, 195, 196, 211, 215, 219, 220, 221, 262 | open |
| 223 | `parts/09-predict/22-run-engine-9-final-picks-for-display.js` | 262 | edgeValue, side, selectedEdge, outcome, _ftWipeKeys, mk, _ftReason, proj and 24 more | 12, 107, 129, 147, 167, 168, 184, 215, 224, 252 | open |
| 224 | `parts/09-predict/23-run-engine-10-validate-final-prediction-integrity.js` | 262 | bbGateFailed, validateFinalPredictionIntegrity, _simErrMarket, _mkSimFail, _g2, safely, netADisplay, netBDisplay and 28 more | 80, 168, 181, 184, 187, 194, 212, 214, 215, 223 | open |
| 225 | `parts/09-predict/24-run-engine-11-lock-idx.js` | 29 | _heBase, threshold, edgeMultiple, _heGrade, _strongThr, lockIdx | 115, 167, 184, 185, 193, 198, 210, 212, 214, 223 | open |
| 226 | `parts/09-predict/25-run-engine-12-tracked-to-save.js` | 67 | trackedToSave, s, m | 8, 47, 50, 167, 195, 196, 209, 214, 215, 220 | open |
| 227 | `parts/09-predict/26-run-engine-13-actionable-picks.js` | 181 | actionablePicks, _bbTrackablePicks, persistableTrackedPicks, _withPersistTimeout, operation, settled, timer, error and 21 more | 3, 10, 53, 56, 99, 111, 112, 184, 214, 396 | open |
| 228 | `parts/09-predict/27-run-engine-14.js` | 69 | _invariantMsg, _runFailureLeague, _runFailureMarket, _runFailureSample, _runFailureProposal, __engineRunInProgress | 47, 53, 121, 184, 198, 212, 213, 214, 223, 279 | open |
| 229 | `parts/09-predict/28-clear-all.js` | 92 | clearAll, ls, espn, el, t, dash, fixtureSelect, __seriesDateCache and 6 more | 8, 42, 47, 50, 53, 107, 115, 144, 194, 395 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 230 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 79 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #waitingGamesBody, #trackerDeleteConfirm and 17 more | 9, 173, 184, 210, 286, 305, 347, 379 | open |
| 231 | `parts/10-tracked-picks/02-get-tracker-state-local-score.js` | 215 | purgeLineMemoryTTL, getTrackerUserKey, getTrackerLocalStateStableKey, getTrackerLocalStateBuildKey, getTrackerLocalStateCandidateKeys, getTrackerStateLocalScore, isBetterTrackerStateCandidate, unionDeletedSignaturesAcrossCandidates and 65 more | 7, 109, 232, 234, 235, 236, 244, 287, 396, 444 | open |
| 232 | `parts/10-tracked-picks/03-load-tracker-state-from-local.js` | 268 | loadTrackerStateFromLocal, bbStartTrackerHydrationBackground, bbTrackerStateCopy, bbTrackerJoinOtherTab, _saveTrackerStateToLocalUnsafe, saveTrackerStateToLocal, keys, candidates and 55 more | 3, 7, 215, 231, 234, 239, 241, 244, 245, 395 | open |
| 233 | `parts/10-tracked-picks/04-default-tracker-derived-state.js` | 42 | getTrackerHeaders, defaultTrackerDerivedState, headers, g_trackerState | 3, 8, 236, 239, 240, 241, 244, 258, 259, 414 | open |
| 234 | `parts/10-tracked-picks/05-tracker-ledger-entry-for.js` | 304 | isPickEligibleForLearning, getLearningTrackedPicks, getTotalSettledCountForLeague, getCanonicalTrackedPicksPool, bbBuildCanonicalTrackedPicksPool, getAllTrackedPicksForReport, bbTrackerStatusCategory, bbTrackerPickOutcome and 67 more | 231, 232, 235, 236, 244, 245, 249, 250, 273, 285 | open |
| 235 | `parts/10-tracked-picks/06-resolve-tracked-pick-core.js` | 311 | bbTrackerIsOver, bbTrackerRetainArchive, bbTrackerLifetimeAggregate, bbTrackerHistoryMeta, bbTrackedResultOf, bbTrackedManualState, bbTrackedEvidence, bbCompareEvidenceArrays and 67 more | 1, 8, 231, 234, 236, 244, 245, 253, 344, 469 | open |
| 236 | `parts/10-tracked-picks/07-rd-build-tracker-derived-state-from.js` | 273 | finalizeDerivedBucket, collectDerivedSignals, applyResultToDerivedBucket, upsertDerivedBucket, derivedMapToObject, buildFallbackProfileKey, buildFallbackEnvironmentKey, buildTrackerDerivedStateFromPicks and 88 more | 8, 234, 235, 239, 241, 242, 250, 253, 262, 288 | open |
| 237 | `parts/10-tracked-picks/08-ensure-tracked-pick-keys.js` | 250 | bbTrackerSlimMemory, bbTrackerSlimPick, ensureTrackedPickKeys, getConfidenceRank, getTrackedPickEdgeAbsPoints, getEdgeBucketSortRank, labelFromKeyMap, getTrackedPickEdgeBucketLabel and 55 more | 184, 190, 201, 210, 234, 248, 250, 253, 262, 263 | open |
| 238 | `parts/10-tracked-picks/09-normalize-tracker-state.js` | 289 | repairMisclassifiedNoPlayTrackedPicks, bbStoredScoreImplausible, bbRestoreWronglyRepairedPicks, getLeagueRegulationPeriods, bbRepairImplausibleSettledPicks, bbActiveOverflowEntries, bbSplitActive, bbArchiveActiveOverflow and 56 more | 41, 47, 184, 197, 236, 239, 245, 253, 267, 333 | open |
| 239 | `parts/10-tracked-picks/10-push-tracker-state-to-server.js` | 315 | pushTrackerStateToServer, _flushTrackerSaveUnsafe, flushTrackerSave, scheduleTrackerSave, getPersistedTrackerCoverageKeys, repairMissingTrackerCoverage, _empty, _t3 and 43 more | 7, 119, 232, 233, 236, 238, 240, 245, 249, 258 | open |
| 240 | `parts/10-tracked-picks/11-tk3-cache-read.js` | 286 | forceTrackerSaveNow, bbTk3Day, bbTk3IsSettled, bbTk3Key, bbTk3CacheKey, bbTk3Stable, bbTk3HashStr, bbTk3LeanForUpload and 52 more | 7, 233, 236, 239, 241, 244, 245, 253, 258, 259 | open |
| 241 | `parts/10-tracked-picks/12-tk3-load-missing-snapshots.js` | 286 | bbTk3LoadMissingSnapshots, bbTk3DeleteQueueKey, bbTk3NormalizeDeleteQueue, bbTk3ReadDeleteQueue, bbTk3WriteDeleteQueue, bbTk3EnsureDeleteQueueLoaded, bbTk3QueueDelete, bbTk3ServerIndex and 48 more | 232, 233, 236, 240, 242, 244, 248, 249, 258, 259 | open |
| 242 | `parts/10-tracked-picks/13-refresh-tracker-in-background.js` | 300 | refreshTrackerInBackground, parseClockToSeconds, secondsToClock, bbLiveRemember, bbLiveEffectivePeriod, bbLiveNormalizeInfo, bbLiveTeamAIsAway, bbLiveOvertimeLabel and 76 more | 9, 71, 80, 86, 236, 241, 243, 248, 274, 396 | open |
| 243 | `parts/10-tracked-picks/14-poll-live-game-clocks-impl.js` | 209 | freshLiveGameClocks, _pollLiveGameClocksImpl, _liveClockSignal, mine, _stageAbort, _ownPoll, _scheduleIfStandalone, byLeague and 30 more | 35, 42, 71, 80, 86, 87, 105, 236, 242, 396 | open |
| 244 | `parts/10-tracked-picks/15-hydrate-tracked-picks.js` | 278 | hydrateTrackedPicks, createEmptyTrackerState, getPendingActivePickCount, bbOpenPickCount, getTrackerActivePickCount, getTrackerArchivedPickCount, getTrackerPickStamp, trackedLineSegment and 69 more | 231, 232, 233, 234, 235, 236, 240, 241, 245, 258 | open |
| 245 | `parts/10-tracked-picks/16-reconcile-tracker-bucket-conflicts.js` | 292 | eventStillHasPendingPicks, isPeriodAutoSettleMarket, lockDeletedPickKeys, bbKeyTwins, isPickDeleted, mergeTrackerStates, mergeTrackerActivePicks, mergeTrackerArchivedPicks and 69 more | 234, 235, 236, 238, 244, 246, 253, 259, 274, 396 | open |
| 246 | `parts/10-tracked-picks/17-tracker-repair-sweep.js` | 81 | bbTrackerRepairIsStalePending, bbTrackerRepairVoid, bbTrackerRepairSweep, status, gameTs, seen, at, state and 9 more | 8, 50, 237, 241, 244, 245, 247, 253, 274, 279 | open |
| 247 | `parts/10-tracked-picks/18-sort-tracked-picks-by-status-and.js` | 85 | safeParseDate, makeTrackedSignature, getTrackedPickTimeMs, isTrackedPickLiveOnPage, getTrackedPickListGroup, bbScheduledFixtureStartMs, bbIsFutureFixtureDate, bbSortTrackedPicksByStatusAndStartTime and 12 more | 7, 47, 74, 80, 91, 121, 201, 234, 244, 248 | open |
| 248 | `parts/10-tracked-picks/19-render-tracked-picks.js` | 292 | lockPageBehindTracker, unlockPageBehindTracker, startTrackerHousekeepingTicker, stopTrackerHousekeepingTicker, openTrackerModal, closeTrackerModal, isRetainedMarketKey, bbTrackerLeagueLabel and 83 more | 9, 184, 241, 242, 247, 250, 252, 253, 388, 469 | open |
| 249 | `parts/10-tracked-picks/20-tracker-look.js` | 124 | bbSetTrackerSyncError, bbScheduleSyncRetry, bbSyncRetryIfNeeded, bbTrackerLook, bbTrackerSummarySnapshot, bbRenderTrackerSummaryHeader, bbEdgePctText, g_bbTrackerSyncError and 22 more | 7, 8, 9, 234, 236, 239, 241, 248, 253, 259 | open |
| 250 | `parts/10-tracked-picks/21-render-tracker-analytics-1-market-label.js` | 220 | renderTrackerAnalytics, marketLabel, formatPct, buildRecord, buildGroupedRows, statusFromTeamRow, getReviewStatusClass, makeReviewItem and 62 more | 184, 210, 234, 236, 237, 248, 251, 252, 285, 398 | open |
| 251 | `parts/10-tracked-picks/22-render-tracker-analytics-2-report-body-html.js` | 11 | reportBodyHtml, engineStatus, statusClass, diag, nA, nB, edge, _geSig | 53, 163, 165, 167, 234, 236, 248, 250, 253, 469 | open |
| 252 | `parts/10-tracked-picks/23-refresh-tracker-signal-snapshot.js` | 287 | getEmpiricalPriorWinRate, loadTrackerSignalSnapshot, saveTrackerSignalSnapshot, computeTrackerSignalBuckets, getTrackerPosteriorWinProbFromSnapshot, refreshTrackerSignalSnapshot, getAllSettledTrackedPicks, getPickSideFromText and 65 more | 35, 210, 223, 234, 248, 250, 253, 272, 273, 285 | open |
| 253 | `parts/10-tracked-picks/24-handle-tracked-picks-action-click.js` 🔒 | 263 | hideTrackerDeleteConfirm, showTrackerDeleteConfirm, applyTrackedPickDeletion, deleteTrackedPickBySignature, bbSigEncode, bbSigDecode, handleTrackedPicksActionClick, bbEspnNotPlayed and 56 more | 9, 61, 236, 240, 245, 248, 267, 268, 270, 271 | open |
| 254 | `parts/10-tracked-picks/25-competition-matches-tracked-pick.js` | 71 | bbTrackedCompetitionIds, bbTrackedCompetitionIdentity, bbCompetitionMatchesTrackedPick, out, v, c, fixture, snapFixture and 27 more | 13, 36, 47, 102, 247, 253, 270, 271, 303, 322 | open |
| 255 | `parts/10-tracked-picks/26-archive-pull.js` | 324 | bbArchiveAlertThrottled, bbArchivePermanentFailure, bbArchiveUser, bbArchiveUrl, bbArchiveLog, bbArchiveCanonical, bbArchiveFingerprint, bbArchiveChecksum and 38 more | 3, 8, 47, 50, 57, 128, 167, 256, 257, 262 | open |
| 256 | `parts/10-tracked-picks/27-archive-flush-samples.js` | 321 | bbArchiveEmptyQueue, bbArchiveParseQueue, bbArchiveQueueMerge, bbArchiveEnsureQueueReady, bbArchiveLoadQueue, bbArchiveSaveQueue, bbArchiveQueueHas, bbArchiveQueueInsert and 17 more | 7, 56, 69, 105, 128, 232, 233, 255, 257, 396 | open |
| 257 | `parts/10-tracked-picks/28-add-tracked-picks.js` | 291 | bbArchiveScheduleTrackerBackup, bbArchiveBackupLedger, bbArchiveBoot, bbArchiveResolveConfig, bbArchiveBuildConfigSnapshot, bbArchiveStableConfigsBody, bbArchiveBackupConfigs, loadTrackedPicks and 28 more | 8, 36, 74, 105, 138, 146, 147, 195, 255, 256 | open |
| 258 | `parts/10-tracked-picks/29-tk3-fetch-server-state-inner.js` | 212 | withTrackerCacheBust, fetchTrackerJson, _armedFetch, bbTk3FetchChunks, bbTk3Serialize, bbTk3FetchServerState, bbTk3FetchServerStateInner, bbTk3PushDelta and 37 more | 231, 233, 239, 240, 241, 244, 259, 347, 414, 451 | open |
| 259 | `parts/10-tracked-picks/30-tk3-push-delta-inner.js` | 279 | bbTk3PushDeltaInner, cache, _revBefore, _revSteps, _breath, idx, deletedList, items and 42 more | 3, 7, 233, 236, 239, 240, 241, 245, 249, 258 | open |
| 260 | `parts/10-tracked-picks/31-live-fetch-json.js` 🔒 | 63 | bbLiveEspnDateKeys, bbLiveFetchJson, keys, addTs, d, parts, g, active and 4 more | 36, 42, 57, 58, 194, 233, 247, 308 | open |
| 261 | `parts/10-tracked-picks/32-build-tracked-pick-payload-1-snapshot.js` | 238 | buildTrackedPickPayload, getSampleTierForMarket, getProjectionOnlyForMarket, getHasH2HForMarket, getVolatilityBucket, getInjuryBucketForPayload, getEdgeBucket, getLineBucket and 32 more | 8, 36, 47, 184, 195, 196, 210, 211, 262, 277 | open |
| 262 | `parts/10-tracked-picks/33-build-tracked-pick-payload-2-payload.js` | 206 | getPaceRiskForMarket, getDefFloorForMarket, sampleTier, projectionOnly, hasH2H, volatilityValue, volatilityBucket, injuryBucket and 17 more | 192, 222, 236, 237, 255, 261, 280, 287, 301, 404 | open |
| 263 | `parts/10-tracked-picks/34-auto-picks.js` | 128 | bbAutoPicksInstall, loadDone, saveDone, slotKey, onMain, relock, mainOf, toMainLine and 9 more | 8, 184, 198, 210, 237, 245, 367, 378, 396, 455 | open |
| 264 | `parts/10-tracked-picks/35-tracker-fullscreen.js` | 148 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 16 more | 42, 184, 286, 308, 328, 376, 379, 411, 463 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 265 | `parts/11-settle-picks/01-shadow-settle-from-competition.js` | 66 | bbShadowSettle, bbShadowSettleFromCompetition, arr, a, open, comps, homes, home and 12 more | 132, 167, 238, 253, 268, 270, 394 | open |
| 266 | `parts/11-settle-picks/02-validate-manual-settlement-score.js` | 336 | isTrackerSupportedLeague, isWinnerMarketKey, manualSettlePlaceholder, manualSettleMarketLabel, combineManualTeamScores, normalizeManualSettleValue, bbSetManualSettlementViewportLock, promptManualSettleValue and 64 more | 12, 35, 36, 56, 115, 157, 167, 168, 173, 267 | open |
| 267 | `parts/11-settle-picks/03-apply-manual-settlement-to-tracked-pick.js` | 259 | settleTrackedPick, settleTrackedPickManualFull, applyManualSettlementToTrackedPick, pick, _sigMatch, score, _validation, _newClosing and 36 more | 190, 236, 237, 238, 239, 244, 245, 253, 266, 273 | open |
| 268 | `parts/11-settle-picks/04-is-pick-period-complete.js` | 118 | bbEarlyWrong, bbFinalSettled, bbFinalToCheck, bbEarlySettled, bbCheckWithFinal, bbEarlyToCheck, isPickPeriodComplete, D and 26 more | 35, 98, 112, 132, 253, 270, 271, 274, 302, 459 | open |
| 269 | `parts/11-settle-picks/05-apply-auto-settle-status.js` | 47 | bbIsCommitSafeSettlementStatus, applyAutoSettleStatus, queueSettleSave, g_settleSaveTimer, g_settleSavePicks, batch | 231, 236, 240, 245, 253, 268, 270, 274, 394 | open |
| 270 | `parts/11-settle-picks/06-settle-pending-picks-from-competition.js` | 242 | bbStatsSoon, settlePendingPicksFromCompetition, bbSettleNum, bbSettleScoresFromCompetition, bbSettleIsH1Market, bbTwoSides, bbWholeScore, bbSettleFtPlausible and 55 more | 44, 47, 52, 253, 254, 268, 269, 271, 272, 302 | open |
| 271 | `parts/11-settle-picks/07-settle-gate.js` | 245 | bbSettleGate, settleTrackedPickFromCompetition, bbScNorm, bbScNameMatch, bbScPeriodOfMarket, bbPeriodScorelineForPick, bbFinalWord, bbIsCompetitionFinalStatus and 46 more | 44, 52, 132, 253, 268, 270, 272, 274, 326, 456 | open |
| 272 | `parts/11-settle-picks/08-settle-tracked-pick-from-competition-core.js` | 332 | _settleTrackedPickFromCompetitionCore, completed, state, status, competitors, _curPeriod, _liveMeta, _feedRegP and 67 more | 47, 132, 167, 238, 242, 252, 253, 270, 271, 302 | open |
| 273 | `parts/11-settle-picks/09-record-settled-results-now.js` | 207 | bbTrackerResultDue, bbRealGameIds, bbAccuracyName, bbForgetSettledResult, bbRecordSettledResults, bbRecordSettledResultsNow, BB_GAME_CAN_END_MS, g_bbResultAskedAt and 42 more | 3, 12, 184, 234, 252, 267, 274, 285, 289, 396 | open |
| 274 | `parts/11-settle-picks/10-refresh-tracked-pick-results.js` | 373 | refreshTrackedPickResults, active, archived, allBuckets, changed, changedPicks, _askNow, pendingPicks and 55 more | 35, 86, 236, 237, 242, 245, 253, 268, 271, 273 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 275 | `parts/12-learner/01-learners-are-fully-automatic.js` | 93 | isActive, blocked, allowsMutation, ENABLED, VERSION, initAt, blockedLog, entry and 6 more | 103, 106, 118, 236, 250, 278, 280, 281, 308, 312 | open |
| 276 | `parts/12-learner/02-get-market-calibration-correction.js` | 76 | bbGetMarketCalibrationCorrection, bbApplyMarketCalibrationBin, p, strength, _cutMs, _asOfActive, raw, map and 12 more | 8, 12, 36, 121, 167, 253, 263, 268, 278, 287 | open |
| 277 | `parts/12-learner/03-tunable-param-registry.js` | 393 | injuryOpponentBoostMultiplier, resolveFtSeries, inj, f, BB_LIVE_FORM_WINDOW, limit, contextData, manual and 2 more | 67, 148, 152, 154, 163, 184, 192, 193, 195, 196 | open |
| 278 | `parts/12-learner/04-set-tunable-param.js` | 308 | bbClampRegistryValue, loadTunableParamRegistryOverrides, saveTunableParamRegistryOverrides, loadTunableParamLeagueOverrides, saveTunableParamLeagueOverrides, bbStaticSeedVolLimit, pruneUnverifiedLeagueOverrideDrift, getTunableParam and 44 more | 15, 33, 34, 36, 54, 134, 147, 279, 280, 285 | open |
| 279 | `parts/12-learner/05-mark-tuner-proposal-freshness.js` | 175 | getTunerScopeKey, getTunerConfigSnapshot, getConfigFingerprintSafe, getStoredTunerProposalRaw, markTunerProposalFreshness, getTunerProposalStatus, recordTunerAppliedHistory, createTunerProposalRecord and 26 more | 148, 209, 228, 277, 278, 280, 285, 287, 329, 344 | open |
| 280 | `parts/12-learner/06-apply-tuner-proposal.js` | 295 | applyTunerProposal, getParam, initLeagueOverridesFromDefaults, _frzG18, scopeKey, rawProposal, proposal, forMarket and 31 more | 1, 148, 262, 278, 279, 285, 308, 311, 325, 331 | open |
| 281 | `parts/12-learner/07-refresh-all-market-ece-from-tracker.js` | 172 | getTotalSettledCountForLeagueMarket, testConfigurationSignificance, calculateCalibrationMetrics, bbPlainStore, recordMarketECE, recordMarketCalibrationBins, refreshAllMarketECEFromTracker, all and 32 more | 1, 36, 70, 72, 148, 167, 228, 234, 252, 253 | open |
| 282 | `parts/12-learner/08-edge-mining.js` | 210 | bbMatchupProfiles, bbEdgeMining, fin, wilson, p, out, list, buckets and 21 more | 167, 181, 283, 296, 308, 328, 333 | open |
| 283 | `parts/12-learner/09-start-finish-tendency.js` | 229 | bbStartFinishTendency, updateEnginePerformanceScore, parseFinalScore, fin, wilson, p, tendOf, m and 33 more | 9, 47, 162, 167, 184, 234, 235, 236, 250, 333 | open |
| 284 | `parts/12-learner/10-evaluate-pick-with-params.js` | 252 | actualForMarket, evaluatePickWithParams, buildRecordFromEval, _seededRandom, seededShuffle, assertInvariant, computeRMSE, pairedBootstrapTest and 59 more | 98, 128, 167, 195, 196, 228, 231, 237, 285, 300 | open |
| 285 | `parts/12-learner/11-run-coordinate-ascent-tuner.js` | 300 | _getCanaryHealth, checkTunerCanaries, runCoordinateAscentTuner, getPhase2ActivationState, canaries, c, league, health and 68 more | 1, 234, 236, 250, 252, 273, 278, 279, 280, 284 | open |
| 286 | `parts/12-learner/12-observed-league-margin-threshold.js` | 75 | bbVerifiedLeagueParam, bbProtectedEdgeFloor, bbObservedLeagueMarginThreshold, _bbLeagueFtEdge, _ro, lk, e, P and 26 more | 1, 7, 8, 15, 33, 36, 121, 215, 234, 285 | open |
| 287 | `parts/12-learner/13-get-live-config-fingerprint.js` | 69 | normalizeModelVersion, getCurrentModelVersion, getCurrentPipelineCompatId, bbPipelineCompatIdOf, getLiveConfigFingerprint, djb2Hash, bbCanonicalJson, bbCyrb53 and 14 more | 35, 36, 168, 193, 219, 231, 234, 262, 279, 301 | open |
| 288 | `parts/12-learner/14-get-bucket-reliability-score.js` | 48 | getBucketReliabilityScore, getBucketReliabilityTier, getStabilizedBucketWinRate, getBucketSignalStrength, getBucketSignalDirection, getBucketActionability, n, w and 5 more | 167, 236, 296 | open |
| 289 | `parts/12-learner/15-collapse-picks-to-event-observations.js` | 85 | bbCollapsePicksToEventObservations, bbMeanEventWinFraction, bbEventMeanStandardError, runOutOfSampleValidation, persistOutOfSampleValidationResult, groups, outcome, directEventId and 15 more | 35, 36, 121, 128, 234, 267, 273, 279, 283, 404 | open |
| 290 | `parts/12-learner/16-line-score.js` | 10 | bbLineScore, x, BB_MIN_WIN_RATE | 35, 181, 306, 312, 313, 316, 337 | open |
| 291 | `parts/12-learner/17-learner-1-al-safe-clone.js` | 272 | installBBAutonomousLearner, bbALStores, bbALNowIso, bbALYieldToBrowser, bbALInvalidateCaches, bbALMarkSizeEstimateDirty, bbALNum, bbALDateMs and 84 more | 292, 293, 294, 295, 299, 304, 306, 308, 309, 314 | open |
| 292 | `parts/12-learner/18-learner-2-al-vault-flush-run.js` | 311 | bbALVaultFetch, bbIRServerEnable, bbIRServerCardRow, bbIRServerStatus, bbIRProgressStripHtml, bbIRPullTwins, bbALVaultMetaSig, bbALVaultQueueMeta and 49 more | 52, 198, 233, 236, 291, 293, 294, 295, 297, 333 | open |
| 293 | `parts/12-learner/19-learner-3-al-vault-restore.js` | 395 | bbALVaultList, bbALVaultFile, bbALVaultIdSetLoad, bbALVaultIdSetSave, bbALDeviceCopy, bbALSealCompact, bbALBusyForUser, bbALWaitIdle and 82 more | 173, 198, 232, 291, 292, 295, 299, 314, 379, 455 | open |
| 294 | `parts/12-learner/20-learner-4-al-seal-original-prediction-snapshot.js` | 284 | bbALVaultScheduleRestore, bbALSaveMeta, bbALFlushFallbackBatchWrites, bbALFreezeDeep, bbALSnapshotHashValid, bbALFrozenSnapshotMarket, bbALSealOriginalPredictionSnapshot, bbALGoneSave and 34 more | 291, 292, 295, 297, 299, 300, 301, 304, 309, 314 | open |
| 295 | `parts/12-learner/21-learner-5-al-put-batch.js` | 297 | bbALPutBatch, bbALSaveBatch, bbALRecomputeBatch, bbIRLoadState, bbIRPersistState, bbIRNormLg, bbIRTeamKey, bbIRPushGame and 47 more | 36, 98, 209, 291, 292, 293, 294, 296, 297, 298 | open |
| 296 | `parts/12-learner/22-learner-6-ir-repair-market.js` | 260 | bbIRWindow, bbIRStoredTeamDelta, bbIRRepairMarket, bbIRMemoryMatchFor, bbIRRecoverProvenance, bbInputRepairStatus, bbIRSaver, once and 44 more | 1, 6, 52, 111, 295, 297, 330, 351, 400, 434 | open |
| 297 | `parts/12-learner/23-learner-7-input-repair-run.js` | 296 | bbInputRepairRun, bbALDeleteBatches, bbALRowHasNoLine, bbALPurgeNoLineRecords, st, runState, unsaved, auditOnly and 41 more | 3, 52, 105, 111, 291, 292, 294, 295, 296, 298 | open |
| 298 | `parts/12-learner/24-learner-8-al-purge-unsettled-records.js` | 268 | bbALPurgeUnsettleableRecords, bbALPurgeUnsettledRecords, bbALUnrepairableIds, bbALPurgeUnrepairableRecords, bbALEstimateBatchBytes, bbALRefreshSizeEstimate, bbALUpdateBatchSizeEstimate, bbALNotify and 34 more | 56, 105, 122, 167, 198, 235, 291, 295, 297, 299 | open |
| 299 | `parts/12-learner/25-learner-9-al-init.js` | 308 | bbALInit, bbALMergeMeta, bbALAddBatch, bbALGetLegacyTrackerState, bbALLegacyMarketKey, myGen, _noCache, _failOpen and 18 more | 8, 69, 192, 291, 293, 294, 298, 301, 314, 407 | open |
| 300 | `parts/12-learner/26-learner-10-al-legacy-actual-value.js` | 164 | bbALLegacyActualValue, bbALTryLegacyMigration, bbALScheduleLegacyMigration, bbALReadInputNames, bbALInferSide, bbALReason, bbALGateClass, bbALCaptureVisibleInputs and 37 more | 143, 144, 167, 184, 192, 284, 291, 294, 301, 315 | open |
| 301 | `parts/12-learner/27-learner-11-al-capture-prediction-batch.js` | 330 | bbALCapturePredictionBatch, finalPicks, meta, league, names, roleA, r, capturedAtMs and 50 more | 47, 108, 201, 262, 291, 300, 304, 312, 319, 455 | open |
| 302 | `parts/12-learner/28-learner-12-al-competition-scores.js` | 239 | bbALResolveTeamARole, bbALSides, bbALCompetitionScores, bbALActualForMarket, bbALWouLegs, bbALScoreWinnerTotal, bbALScoreResult, bbALEarlyActual and 71 more | 36, 242, 268, 270, 272, 291, 303, 304, 314, 456 | open |
| 303 | `parts/12-learner/29-learner-13-al-settle-from-competition.js` | 290 | bbALSettleFromCompetition, bbALQxStoreMatches, bbALQxSyntheticCompetition, bbALVenueBackfillFromQxStore, final, _notPlayed, _settleStatus, eid and 39 more | 5, 47, 56, 102, 132, 167, 291, 294, 302, 304 | open |
| 304 | `parts/12-learner/30-learner-14-al-settle-from-qx-store.js` | 253 | bbALSettleFromQxStore, bbALRoleKept, bbALFrozenMarketIntegrity, bbALRecordPregameEligible, bbALLatestByEventMarket, bbALAllMarketRows, bbALAllTrainingRows, bbALForecastErrorProjectionForMarket and 53 more | 1, 291, 294, 301, 302, 303, 305, 308, 313, 314 | open |
| 305 | `parts/12-learner/31-learner-15-al-forecast-error-profile.js` | 282 | bbALForecastFeatureValue, bbALForecastFeatureCorrelation, bbALForecastErrorStats, bbALForecastErrorProfile, bbALGateAllowedForThreshold, bbALGetThresholdEvents, f, fv and 47 more | 1, 6, 35, 36, 52, 291, 301, 304, 306, 314 | open |
| 306 | `parts/12-learner/32-learner-16-al-analyze-threshold-bucket.js` | 290 | bbALSettledGateIndex, bbALScoreEventAtMultiplier, bbALBootCi, bbALEvaluateMultiplier, bbALAnalyzeThresholdBucket, bbALTeamKeys, bbALPairKey, bbALClamp and 62 more | 104, 143, 199, 200, 291, 301, 305, 307, 308, 314 | open |
| 307 | `parts/12-learner/33-learner-17-al-fit-bias-with-validation.js` | 289 | bbALEstimateCorrection, bbALFitBiasWithValidation, bbALBuildSampleFromPick, bbALRecalcProbability, bbALBuildPickForEdge, bbALCanReviveNoPlay, bbBrShadowEvaluate, bbALApplyProjectionCorrections and 38 more | 116, 168, 184, 193, 291, 306, 308, 310, 312, 364 | open |
| 308 | `parts/12-learner/34-learner-18-al-train-all.js` | 318 | bbALFirstId, bbALBatchCompetitionId, bbALBatchSeasonId, bbALScheduleTraining, bbALTrainAll, bbALCheckCanaries, v, b and 31 more | 3, 47, 275, 280, 291, 304, 306, 307, 310, 312 | open |
| 309 | `parts/12-learner/35-learner-19-al-import-file.js` | 347 | bbALExport, bbALTunHash, bbALInternTunables, bbALStreamBatches, bbALApplyLearner, bbALAwaitPersistenceSettled, bbALAfterMerge, bbALCloneForImport and 44 more | 132, 173, 198, 237, 244, 291, 294, 334, 344, 409 | open |
| 310 | `parts/12-learner/36-al-render-page-1-recent-html.js` | 65 | bbALBuildCodeSnippet, bbALRenderStatusPill, bbALRenderPage, multiplier, models, stats, allMarkets, latest and 24 more | 56, 104, 139, 167, 198, 291, 307, 308, 311, 312 | open |
| 311 | `parts/12-learner/37-al-render-page-2.js` | 3 |  | 54, 56, 153, 184, 198, 280, 291, 310, 379, 411 | open |
| 312 | `parts/12-learner/38-learner-23-bbo-snapshot-estimator.js` | 269 | bbALForceTrain, bbRenderLearnerPage, bbLiveChangeCount, bbRenderLearnerSection, bbALOpenConfigPage, bbALSetMode, bboCdf, bboGroup and 42 more | 12, 105, 291, 301, 307, 308, 310, 313, 314, 364 | open |
| 313 | `parts/12-learner/39-learner-24-bbo-backtest.js` | 318 | bboBacktest, bboCells, bboBinomP, bboFdr, bboNull, bboWhy, bboFunnel, bboHash and 42 more | 198, 290, 291, 293, 294, 301, 304, 305, 312, 314 | open |
| 314 | `parts/12-learner/40-learner-25-br-run.js` | 353 | bboReadinessHtml, bboNorm, bbBrSave, bbBrLog, bbBrWilson, bbBrEngineFp, bbBrCheckEra, bbBrRows and 67 more | 168, 291, 293, 294, 302, 306, 312, 313, 315, 332 | open |
| 315 | `parts/12-learner/41-learner-26-br-render.js` | 213 | bbBrApply, bbBrRender, bbBrRepairLegacyActuals, bbBrCapAudit, bbBrTick, traps, mk, side and 38 more | 3, 184, 210, 291, 294, 300, 307, 314, 332, 335 | open |
| 316 | `parts/12-learner/42-omega-1-boot-ci.js` | 285 | installBBOmega, sdOf, erf, lgamma, betacf, betaCdf, cyrb53, bbOmegaLookAlpha and 53 more | 290, 317, 318, 321, 322, 324, 326, 328, 329, 332 | open |
| 317 | `parts/12-learner/43-omega-2-hist-event-row.js` | 309 | kvSet, kvGet, histCpSave, histCpLoad, histBatchId, histBatchKey, histRecoverySummary, histFixtureMeta and 58 more | 5, 47, 56, 69, 316, 318, 320, 321, 334, 406 | open |
| 318 | `parts/12-learner/44-omega-3-recover-historical-ledger.js` | 305 | recoverHistoricalLedger, cp, processed, st, store, touchedFacts, writeOwnFacts, fresh and 28 more | 56, 69, 95, 108, 301, 316, 317, 319, 332, 334 | open |
| 319 | `parts/12-learner/45-omega-4-load-facts.js` | 349 | alReady, cfgSnapshot, checkEra, checkCfg, probationActive, corrScale, allRowsRaw, latestPerEventMarket and 57 more | 52, 301, 320, 324, 325, 326, 330, 332, 333, 334 | open |
| 320 | `parts/12-learner/46-omega-5-build-facts.js` | 304 | buildFacts, canonToks, canonIndex, resolveTeam, games, teamId, rawId, canonical and 50 more | 1, 3, 52, 94, 95, 119, 317, 319, 321, 322 | open |
| 321 | `parts/12-learner/47-omega-6-mem-predict.js` | 274 | leagueBase, fixtureUt, teamSide, memPredict, playRows, segKeys, thetaGrid, upper and 41 more | 108, 191, 301, 316, 317, 319, 320, 322, 329, 334 | open |
| 322 | `parts/12-learner/48-omega-7-run-lab.js` | 287 | evalTheta, breath, budgetYield, runLab, plays, diffs, M, r and 38 more | 3, 68, 69, 87, 152, 157, 316, 320, 321, 334 | open |
| 323 | `parts/12-learner/49-omega-8-core-proj.js` | 298 | applyLabResult, captureSeries, bbOmegaQxSeriesIndex, bbOmegaQxPeriodPts, bbOmegaQxSeriesFor, extractSeries, bbMeetPairs, coreProj and 64 more | 127, 132, 133, 236, 238, 277, 279, 296, 324, 334 | open |
| 324 | `parts/12-learner/50-omega-9-run-core-lab.js` | 291 | runCoreLab, compOf, f, v, out, lgOf, raw, latest and 63 more | 47, 56, 108, 212, 253, 275, 279, 316, 319, 323 | open |
| 325 | `parts/12-learner/51-omega-10-core-canary.js` | 271 | coreCanary, coreWeight, tunerAutopilot, eceOf, logLoss, fitPlattLite, calibRows, refitCalibration and 59 more | 8, 54, 56, 104, 280, 301, 319, 328, 330, 334 | open |
| 326 | `parts/12-learner/52-omega-11-catch-up-settle.js` | 275 | bbALMemoryCompetitionFor, fetchCompetitionFor, pendingLedgerEvents, catchUpSettle, bbSettleServerEnable, settleResultNotNeeded, b0, F and 40 more | 35, 42, 86, 271, 316, 319, 327, 330, 332, 334 | open |
| 327 | `parts/12-learner/53-omega-12-settle-pull.js` | 228 | bbWaitingGamesSave, bbWaitingGamesLoad, bbWaitingGamesCapture, bbWaitingGamesMarketLabel, pending, againIds, againNow, pendingIds and 34 more | 86, 105, 112, 184, 258, 276, 297, 301, 326, 328 | open |
| 328 | `parts/12-learner/54-omega-13-watchdog.js` | 382 | bbRenderWaitingGames, storageGuard, changepoints, watchdog, body, saved, snap, live and 70 more | 1, 190, 248, 282, 307, 308, 315, 316, 325, 327 | open |
| 329 | `parts/12-learner/55-omega-14-learner-change-report.js` | 292 | hardcodePack, bbLearnerChangeReport, liveWalk, metaTime, blendDelta, postGate, onCapture, noteError and 42 more | 15, 47, 50, 252, 279, 316, 321, 330, 333, 334 | open |
| 330 | `parts/12-learner/56-omega-15-css.js` | 107 | runJob, tick, sig, rows, res, histLastCheckAt, stale, CSS and 2 more | 3, 69, 80, 296, 319, 325, 326, 328, 329, 334 | open |
| 331 | `parts/12-learner/57-omega-16-info.js` | 103 | showInfo, closeInfo, INFO, lastInfoTrigger, overlay, title, body, d and 3 more | 198, 280, 285, 308, 316, 328, 332, 333, 334, 387 | open |
| 332 | `parts/12-learner/58-omega-17-learning-hub-html.js` | 230 | rejectedLab, learningHubHtml, bbOmegaSettleCoverageSection, all, sig, CLS, MIN, k and 56 more | 198, 236, 301, 308, 314, 315, 316, 318, 319, 333 | open |
| 333 | `parts/12-learner/59-omega-18-render.js` | 142 | render, j, row, infoBtn, sec, metric, sm, statusClass and 28 more | 90, 236, 238, 282, 283, 292, 308, 319, 332, 402 | open |
| 334 | `parts/12-learner/60-omega-19.js` | 239 | refreshUi, captureDetailsState, restoreDetailsState, ensureLearnerInfoButtons, boot, uiT, state, key and 33 more | 307, 309, 316, 317, 318, 319, 321, 325, 329, 330 | open |
| 335 | `parts/12-learner/61-learner-copy.js` | 215 | sleep, fallbackCopy, bbCopyControlText, ta, t, panel, doneLabel, prior and 40 more | 8, 9, 82, 201, 285, 296, 300, 315, 333, 379 | open |
| 336 | `parts/12-learner/62-learner-mode-at-start.js` | 17 | _frzG13, state | 275, 291, 312, 334 | open |
| 337 | `parts/12-learner/63-edge-lab-1-ledger-rows.js` | 274 | bbEdgeLabModule, num, lc, esc, pct, fx, sgn, $ and 47 more | 1, 301, 314, 338, 339, 340, 341, 342, 344, 363 | open |
| 338 | `parts/12-learner/64-edge-lab-2-replay-scope.js` | 299 | replayScope, shDecided, computeScopes, releaseEpoch, relStore, scopeSig, scopeSigNow, scopes and 32 more | 108, 141, 184, 187, 210, 301, 306, 337, 341, 342 | open |
| 339 | `parts/12-learner/65-edge-lab-3-calibration.js` | 318 | calibration, pickSide, sideDir, parseLines, loadEvent, captureClosing, clvData, split and 51 more | 8, 74, 102, 103, 105, 190, 337, 340, 341, 343 | open |
| 340 | `parts/12-learner/66-edge-lab-4-render-pause.js` | 259 | registerTab, buildTabs, table, cls, renderClv, recRow, topGroups, groupBy and 32 more | 34, 42, 119, 189, 208, 210, 337, 339, 341, 344 | open |
| 341 | `parts/12-learner/67-edge-lab-5.js` | 86 | wire, closing, bbEdgeLab, bbApplyAutoPauseGate | 3, 7, 224, 251, 267, 333, 337, 338, 339, 340 | open |
| 342 | `parts/12-learner/68-edge-lab-two-1-w.js` | 294 | bbEdgeLab2Module, ago, loadS, saveS, fail, send, start, scopesSource and 38 more | 8, 112, 119, 184, 234, 237, 337, 338, 343, 344 | open |
| 343 | `parts/12-learner/69-edge-lab-two-2-line-watch-tick.js` | 286 | renderQuality, rec, notifPerm, notify, tell, pay, settledWatch, rememberAlert and 45 more | 1, 102, 112, 184, 192, 239, 339, 342, 344, 469 | open |
| 344 | `parts/12-learner/70-edge-lab-two-3-render-tools.js` | 250 | toCsv, stamp, z, deliver, exportPicksCsv, exportLedgerCsv, exportBackup, restoreFrom and 31 more | 3, 235, 239, 245, 279, 309, 337, 340, 342, 343 | open |
| 345 | `parts/12-learner/71-learn-tidy.js` | 98 | bbLearnTidyInstall, opened, boxKey, glance, automationTiles, tidy, ensureGlance, schedule and 7 more | 1, 58, 59, 60, 61, 66, 67, 81, 95, 364 | open |

## 13. Brain that works in the background

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 346 | `parts/ORDER-shared-bb-evidence-engine.js` | 11 |  | 285, 296 | open |
| 347 | `parts/13-background-brain/01-shadow-slate-guard.js` | 91 | bbShadowSlateGuard, markedUpload, allowed, workerRoute, unneeded, on, nativeFetch, verifyingOnly and 12 more | 1, 3, 138, 163, 183, 201, 258, 366, 368, 369 | open |
| 348 | `parts/13-background-brain/02-710-shadow-log-veto.js` | 63 | bb710ShadowMarginSide, bb710ShadowLogVeto, roleA, pickA, form, entry, h2h, pickText and 2 more | 108, 121, 167, 169, 173, 188, 189, 231 | open |
| 349 | `parts/13-background-brain/03-resolve-team-venue-is-home.js` 🔒 | 212 | bbPackFetchPair, bbSlateResetForLeague, bbSlateCollect, bbSlateEligible, bbSlateFetch, bbPreloadSlate, bbPackTouch, bbSlateTimer and 26 more | 3, 36, 48, 53, 58, 59, 60, 62, 72, 79 | open |
| 350 | `parts/13-background-brain/04-shadow-veto-lab.js` | 105 | esc, readArr, agg, stats, table, renderTab, a, settled and 17 more | 127, 189, 337, 340, 341, 366 | open |
| 351 | `parts/13-background-brain/05-point-in-time-window.js` | 265 | spendAlpha, num, isMs, lower, normName, mean, sd, round and 19 more | 47, 54, 56, 296, 332, 352, 355, 356, 357, 361 | open |
| 352 | `parts/13-background-brain/06-flatten.js` | 267 | sideOf, gradeOf, pickActual, savedPickOf, actualOf, pairClean, seriesOf, seriesDepth and 14 more | 108, 184, 236, 301, 351, 353, 354, 355, 357, 361 | open |
| 353 | `parts/13-background-brain/07-coverage-matrix.js` | 287 | tierOf, coverageMatrix, bucket, recencyBlendMean, coreProjection, wavg, fin, h2hWeight and 14 more | 1, 47, 52, 54, 56, 148, 352, 354, 358, 361 | open |
| 354 | `parts/13-background-brain/08-complete-games.js` | 244 | rawOf, deltaReplay, codeId, plus, formOf, median, averagesOf, completeGames and 19 more | 66, 95, 352, 353, 355, 356, 357, 358, 360, 361 | open |
| 355 | `parts/13-background-brain/09-projection-experiment.js` | 234 | projectionPrior, uniqEvents, exclusionTally, fingerprintOf, dataFingerprint, stampExperiment, frozenOf, hypothesisOf and 12 more | 56, 153, 193, 351, 352, 354, 356, 357, 358, 361 | open |
| 356 | `parts/13-background-brain/10-threshold-experiment.js` | 210 | thresholdExperiment, gains, advReplay, advancedExperiment, err, diffs, thresholdMultExperiment, calibrationLab and 3 more | 56, 184, 193, 198, 231, 351, 354, 355, 358, 361 | open |
| 357 | `parts/13-background-brain/11-canary-monitor.js` | 261 | teamMarketMemory, shadowVetoLab, slimFeatures, slimBatch, mixtureRho, asObs, clusteredSigma2, harmSequence and 17 more | 108, 143, 301, 351, 352, 354, 355, 358, 361, 362 | open |
| 358 | `parts/13-background-brain/12-advance-promotions.js` | 257 | incumbentOf, incumbentKey, freshDiffs, scopeWho, promotionExplain, syncMirror, newEntry, validateRegistry and 10 more | 1, 7, 9, 353, 354, 355, 356, 357, 361, 362 | open |
| 359 | `parts/13-background-brain/13-honest-walk.js` | 201 | legacyLive, livePromotionFor, live, pack, controlRepeatedTesting, honestSide, honestRow, honestRows and 17 more | 56, 70, 132, 193, 198, 208, 236, 360, 361, 364 | open |
| 360 | `parts/13-background-brain/14-rated-report.js` | 139 | honestDrift, honestReport, tidy, soundRate, ratedNumbers, pair, ratedGame, pairs and 8 more | 70, 131, 198, 200, 208, 245, 279, 354, 359, 361 | open |
| 361 | `parts/13-background-brain/15-run-all.js` | 164 | runAll, inc, liveThreshold | 351, 352, 353, 354, 355, 356, 357, 358, 359, 360 | open |
| 362 | `parts/13-background-brain/16-evidence-runner-1-live-changes-html.js` | 203 | bbEvidenceRunnerInstall, esc, pct, whole, trim, batches, thresholds, engineSource and 15 more | 3, 56, 80, 112, 119, 184, 357, 358, 363, 364 | open |
| 363 | `parts/13-background-brain/17-evidence-runner-2-card-html.js` | 168 | ratingsHtml, formulaHtml, brainHtml, backtestHtml, cardHtml, render, evOpen, prevRender and 2 more | 34, 35, 56, 74, 80, 112, 184, 191, 337, 362 | open |
| 364 | `parts/13-background-brain/18-evidence-promotion.js` | 248 | bbEvidencePromotionInstall, add, E, lower, killed, resting, parseSeries, seriesFor and 18 more | 3, 8, 116, 219, 307, 312, 333, 345, 359, 362 | open |
| 365 | `parts/13-background-brain/19-specials.js` | 61 | pull, fresh, good, pair, sure, grade, word, why and 8 more | 3, 127, 132, 159, 200, 208, 210, 245, 296, 347 | open |
| 366 | `parts/13-background-brain/20-fast-repredict.js` | 271 | bbFastRepredictInstall, fieldEls, marketEls, jclone, jsonOf, plainOf, baseline, storeSlice and 36 more | 35, 50, 119, 129, 135, 213, 301, 314, 368, 369 | open |
| 367 | `parts/13-background-brain/21-ready.js` | 177 | bbReadyInstall, disk, take, use, join, joined, deleted, extra and 14 more | 34, 184, 198, 201, 233, 263, 377, 378, 379, 384 | open |
| 368 | `parts/13-background-brain/22-shadow-slate-1-cloudbet-plan.js` | 235 | bbShadowSlateInstall, save, log, sleep, waitFor, withTimeout, lk, providerFor and 34 more | 3, 8, 35, 47, 114, 213, 301, 347, 366, 369 | open |
| 369 | `parts/13-background-brain/23-shadow-slate-2-main.js` | 265 | main, nearWorkerCap, collectCapHit, finishSlate, predictAndUpload, awaitFastVerdicts, learnedSettings, verifyFast and 12 more | 3, 56, 114, 115, 119, 141, 192, 347, 366, 368 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 370 | `parts/14-auto-parlay/01-page-ap-modal.html` | 85 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more | 80, 184, 375 | open |
| 371 | `parts/14-auto-parlay/02-load.js` | 309 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 44 more | 47, 372, 376, 378, 379, 380, 381, 382, 384, 385 | open |
| 372 | `parts/14-auto-parlay/03-ap-attach-sporty-book.js` | 275 | saveNow, save, flushSaveNow, hydrateFromIdb, gradeRank, usedLine, isFullPlay, strength and 53 more | 168, 184, 237, 262, 371, 373, 377, 378, 381, 385 | open |
| 373 | `parts/14-auto-parlay/04-ap-resolve-sporty-book-async.js` | 314 | apResolveSportyBookAsync, bestOfGame, dirOfCand, leagueTier, normLg, sideDir, buildTrackRecord, add and 44 more | 3, 8, 36, 57, 102, 372, 374, 377, 385, 386 | open |
| 374 | `parts/14-auto-parlay/05-select-parlay-ex.js` | 289 | getTrack, getTrackCached, shrinkRes, calibrate, candKey, selectParlayEx, rank, better and 61 more | 44, 48, 56, 74, 372, 373, 375, 380, 381, 385 | open |
| 375 | `parts/14-auto-parlay/06-draw-leagues-all.js` | 331 | matchSportyTournamentToLeague, spCache, spBase, spFresh, allFresh, spDayKeyOfMs, bbMatchCloudbetTournamentToLeague, bbAllLeaguesForDay and 52 more | 3, 47, 106, 374, 376, 378, 384, 385, 388, 462 | open |
| 376 | `parts/14-auto-parlay/07-predict-one-now.js` | 316 | leagueLabel, readFixtureOptions, hasFixture, ensureFixtures, apFindSameGame, apOfDay, apToDay, discover and 46 more | 9, 114, 119, 198, 371, 375, 377, 378, 379, 385 | open |
| 377 | `parts/14-auto-parlay/08-ap-tracked-picks-for.js` | 294 | apHasLines, apNoLineGame, apKeepReady, apBookTurn, go, apFinishGame, apTrackedPicksFor, apShadowNormalizeName and 40 more | 119, 201, 210, 367, 372, 373, 376, 378, 379, 385 | open |
| 378 | `parts/14-auto-parlay/09-ap-shadow-slate-picks-for.js` | 263 | apShadowHasLine, apLoadShadowFastDay, apRowUsable, apReadyGames, apReadyLeagues, apBrokenGame, apNoAnswer, apReadyBeats and 19 more | 201, 210, 263, 372, 376, 377, 379, 384, 385, 455 | open |
| 379 | `parts/14-auto-parlay/10-run-loop.js` | 340 | apIntentGet, apAutoResume, apAutoResumeSoon, apNotifyDone, apAskNotifyOnce, runLoop, pauseRun, counts and 37 more | 47, 293, 311, 335, 376, 377, 378, 380, 384, 385 | open |
| 380 | `parts/14-auto-parlay/11-render-all-games.js` | 324 | lineOf, apStoredHasH2HFail, apNoGamesText, renderAllGames, candidates, addCandidate, candidateRank, liveStatusRows and 60 more | 44, 184, 371, 372, 374, 379, 381, 382, 383, 385 | open |
| 381 | `parts/14-auto-parlay/12-sporty-validate-live-selection.js` 🔒 | 300 | slipStats, parlayText, bbSportyValidateLiveSelection, bookBaseUrl, legName, usedAlready, bookIdOf, skipHtmlOf and 59 more | 44, 103, 104, 105, 106, 112, 372, 382, 383, 385 | open |
| 382 | `parts/14-auto-parlay/13-book-slip-now.js` | 279 | bookSafe, postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow and 44 more | 57, 80, 97, 105, 112, 371, 380, 381, 383, 385 | open |
| 383 | `parts/14-auto-parlay/14-run-split.js` | 303 | multiKey, multiN, askGone, setMultiN, updateMultiHint, setMultiMode, renderMultiTools, randomInt and 44 more | 59, 80, 105, 112, 153, 157, 184, 380, 381, 382 | open |
| 384 | `parts/14-auto-parlay/15-bind.js` | 412 | copyText, fallback, apSportyBoard, apBoardFilter, openLeagues, closeLeagues, drawLeagues, setLeague and 47 more | 3, 42, 102, 367, 371, 375, 376, 378, 379, 385 | open |
| 385 | `parts/14-auto-parlay/16-bb-auto-parlay.js` | 125 | init, m, __bbApShowAllRows, __bbParlaySuppressAutoload, __bbFixtureFetchP, BBAutoParlay | 372, 373, 374, 375, 376, 377, 378, 379, 381, 384 | open |
| 386 | `parts/14-auto-parlay/17-ticket-book.js` | 54 | digits, lineOf, sideOf, startOf, teamsMatch, identityFor, bbTicketBook | 102, 103, 104, 105, 108, 121, 237, 247, 317, 373 | open |
| 387 | `parts/14-auto-parlay/18-lock-rank.js` | 151 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 10 more | 1, 127, 138, 173, 187, 193, 198, 236, 255, 331 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 388 | `parts/15-results-and-reports/01-results-by-match.js` | 212 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install, allRows and 16 more | 9, 80, 184, 210, 234, 242, 248, 252, 375, 469 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 389 | `parts/16-debug/01-cloudflare-count.js` | 17 | bbUsageFmt, bbUsageBadgeHtml, bbUsageRefresh, g_bbUsage | 3, 119, 184, 375, 379, 395 | open |
| 390 | `parts/16-debug/02-early-debug.js` | 78 | earlyEngineDebug, replay, bbToDate12, bbFmt12Time, bbFmt12DateTime, queue, attempts, BB_MON_SHORT and 13 more | 1, 8, 47, 62, 63, 148, 168, 190, 194, 214 | open |
| 391 | `parts/16-debug/03-710-build-form-window-diagnostics.js` | 49 | bb710BuildFormWindowDiagnostics, dirWord, S, summarize, seen, valid, isRecord, value and 2 more | 1, 122, 127, 128, 152, 169, 173, 236, 272, 277 | open |
| 392 | `parts/16-debug/04-classify-engine-diagnostic.js` | 140 | bbEngineDiagnosticContext, bbClassifyEngineDiagnostic, bbEngineDiagnosticSignature, bbCaptureEngineErrorNote, out, ls, fs, opt and 13 more | 8, 56, 58, 66, 87, 104, 112, 119, 381, 396 | open |
| 393 | `parts/16-debug/05-loss-forensics.js` | 99 | bbLossForensics, fin, wilsonLow, p, out, list, plays, cats and 10 more | 167, 283, 328, 332, 333 | open |
| 394 | `parts/16-debug/06-tracker-debug.js` | 63 | isTrackerPicksView, isTrackerReportView, isTrackerDebugView, isTrackerConfigsView, isTrackerHealthView, trackerDebug, renderTrackerDebugPanel, stamp and 8 more | 8, 9, 214, 236, 239, 241, 248, 395, 396, 398 | open |
| 395 | `parts/16-debug/07-debug-panel.js` | 267 | renderEngineDebugPanel, esc, log, clear, toggleFilter, copy, _render, open and 47 more | 8, 53, 86, 98, 119, 207, 214, 229, 394, 396 | open |
| 396 | `parts/16-debug/08-trigger-tracker-military-raid.js` | 270 | triggerTrackerMilitaryRaid, getDebugSeverity, getDebugSeverityClass, isIgnoredEngineWatchLine, maybeReadH2HEnabled, summarizeFetchMetaForDebug, summarizeFixtureMetaForDebug, summarizeParsedForDebug and 42 more | 8, 9, 184, 195, 196, 215, 227, 231, 394, 395 | open |
| 397 | `parts/16-debug/09-copy-tracker-data.js` | 28 | copyTrackerData, copyConfigsData, text | 9, 233, 396 | open |
| 398 | `parts/16-debug/10-render-header-error-state.js` | 100 | syncTrackerModalView, setTrackerModalView, toggleTrackerDebugView, toggleTrackerConfigsView, toggleTrackerHealthView, renderHeaderErrorState, setFetchInputErrors, setFetchAuditIssues and 18 more | 8, 9, 42, 45, 93, 115, 207, 250, 394, 395 | open |
| 399 | `parts/16-debug/11-build-fetch-audit-issues.js` | 51 | getSelectedFixtureOption, buildFetchAuditIssues, select, opt, issues, fixtureOpt, homeId, awayId and 12 more | 36, 50, 56, 76, 81, 82, 90, 93, 95, 97 | open |
| 400 | `parts/16-debug/12-pace-audit-read-inputs.js` | 236 | bbPaceAuditReadStat, bbPaceAuditReadMadeStat, bbPaceAuditReadPossessionStat, bbPaceAuditReadInputs, bbBuildPaceAuditFeatureSide, bbPaceAuditRelativeDisagreement, bbPaceAuditResolveConsistencyPolicy, bbPaceAuditAcceptStoredPolicy and 58 more | 52, 56, 70, 88, 148, 149, 186, 189, 296, 401 | open |
| 401 | `parts/16-debug/13-build-pace-audit-observation.js` | 301 | bbBuildPaceAuditPeriodMetrics, bbBuildPaceAuditObservation, logDebug, source, periods, keys, item, a and 30 more | 34, 42, 52, 56, 62, 70, 115, 149, 186, 400 | open |
| 402 | `parts/16-debug/14-render-health-dashboard-panel.js` | 86 | getEngineHealthSnapshot, renderHealthDashboardPanel, g_lastRenderedTrackerView, BB_HEALTH_LOG_WINDOW, league, modelHealth, calibration, recentDebugLines and 17 more | 3, 8, 53, 167, 184, 198, 231, 250, 333, 396 | open |
| 403 | `parts/16-debug/15-pace-audit-self-derived-period-reconciliation.js` | 204 | bbPaceAuditSelfDerivedPeriodReconciliation, bbPaceAuditBuildQuarterProjectionBundle, bbPaceAuditSelfDerivedRatingRange, bbPaceAuditResolveCompetitionEfficiencyBaseline, BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION, fullA, list, valid and 19 more | 8, 42, 54, 77, 97, 131, 149, 209, 238, 400 | open |
| 404 | `parts/16-debug/16-compute-model-health-from-picks.js` | 64 | bbComputeModelHealthFromPicks, checkModelHealth, getTrackedInputSource, bbChance, bbPickChances, allEvents, recentWindow, recentEvents and 19 more | 8, 36, 167, 168, 234, 262, 273, 279, 285, 289 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 405 | `parts/17-phone-app/01-durable-storage-1-open-db.js` | 303 | bbDurableInstall, qxInv, tombs, setTombs, skipKey, lsGet, lsSet, now and 41 more | 5, 134, 198, 307, 406, 407, 408, 409 | open |
| 406 | `parts/17-phone-app/02-durable-storage-2-merge-stores.js` | 307 | makeRoom, shrinkScreenCopy, spaceByKey, parse, mergeStores, trimmedCopy, scheduleBigWrites, writeBigIdb and 30 more | 5, 101, 132, 174, 291, 307, 317, 405, 407, 409 | open |
| 407 | `parts/17-phone-app/03-durable-storage-3-sync-ledger.js` | 308 | hydrate, lateHydrateBig, askPersist, mirrorBatch, mirrorMeta, flushLedger, flushLedgerNow, pendingDeletes and 36 more | 1, 87, 134, 210, 227, 299, 405, 406, 408, 409 | open |
| 408 | `parts/17-phone-app/04-durable-storage-4-drain-main-ledger.js` | 285 | trackerNow, trackerWait, trackerBack, collectLs, alHash36, buildBackup, setLastBackup, ledgerFollowUp and 39 more | 1, 7, 69, 80, 184, 210, 232, 405, 407, 409 | open |
| 409 | `parts/17-phone-app/05-durable-storage-5-restore-from-input.js` | 328 | restoreFromInput, fmt, panelHtml, f, files, importDone, parsed, raw and 40 more | 5, 69, 112, 294, 309, 333, 405, 406, 407, 408 | open |
| 410 | `parts/17-phone-app/06-continuity-1-compact-ncaa-pair.js` | 318 | bbPwaContinuityInstall, quickFingerprint, safeParse, safeStringify, cloneSafe, openDb, idbPut, idbGet and 49 more | 9, 56, 95, 122, 134, 136, 147, 184, 411, 412 | open |
| 411 | `parts/17-phone-app/07-continuity-2-collect-runtime.js` | 305 | collectRuntime, makeState, screenMark, liteState, saveNow, runDeferredSave, scheduleSave, findControl and 29 more | 3, 8, 50, 119, 132, 184, 311, 394, 410, 412 | open |
| 412 | `parts/17-phone-app/08-continuity-3-restore-runtime.js` | 283 | restoreResults, restoreRuntime, restoreNow, loadLatestState, retryPendingSelects, boot, table, ds and 16 more | 3, 8, 45, 50, 56, 122, 184, 394, 410, 411 | open |
| 413 | `parts/17-phone-app/09-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 42, 80, 98, 184, 236, 250, 262, 279, 286, 337 | open |
| 414 | `parts/17-phone-app/10-app-notify.js` 🔒 | 183 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 19 more | 8, 47, 80, 112, 184, 201, 233, 238, 258, 379 | open |
| 415 | `parts/17-phone-app/11-app-fullbleed.js` | 33 | solid, bgOf, overlayAt, check, soon, start | 3, 184, 198, 376, 379 | open |
| 416 | `parts/17-phone-app/12-refresh-on-open.js` | 116 | touched, busy, held, offer, typing, reloadOnce, askWorker, check and 1 more | 10, 34, 98, 134, 157, 184, 236, 300, 308, 337 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 417 | `parts/18-look/01-engine-1-dark-mode-section.css` | 308 |  | 42, 80, 184, 262, 286, 296, 300, 305, 337, 375 | open |
| 418 | `parts/18-look/02-engine-2-autocomplete-list-fetch-status.css` | 307 |  | 9, 80, 114, 184, 296, 300, 337, 376, 379, 461 | open |
| 419 | `parts/18-look/03-engine-3-tracked-picks-table-dark-mode.css` | 310 |  | 80, 114, 173, 184, 250, 262, 286, 305, 337, 379 | open |
| 420 | `parts/18-look/04-engine-4-engine-alert-tracker-kpi-card.css` | 309 |  | 9, 80, 173, 184, 250, 262, 286, 296, 337, 347 | open |
| 421 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 310 |  | 9, 80, 184, 250, 262, 285, 286, 296, 375, 380 | open |
| 422 | `parts/18-look/06-engine-6-bb-edge-lab-tracked-picks-table.css` | 312 |  | 80, 173, 184, 262, 286, 296, 337, 341, 375, 379 | open |
| 423 | `parts/18-look/07-theme.js` | 10 |  | 308, 463 | open |
| 424 | `parts/18-look/08-league-picker.css` | 18 |  | 80, 173, 184, 250, 262, 305, 379, 392 | open |
| 425 | `parts/18-look/09-auto-parlay.css` | 245 |  | 80, 114, 173, 184, 250, 262, 300, 337, 375, 379 | open |
| 426 | `parts/18-look/10-copy-confirm.js` | 12 |  | 9, 347 | open |
| 427 | `parts/18-look/11-tracker-fullscreen.css` | 30 |  | 80, 184, 262, 286, 300, 337, 379 | open |
| 428 | `parts/18-look/12-touch-area.css` | 27 |  | 9, 262, 300, 379 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 429 | `parts/ORDER-new-worker.js` | 24 |  | 245, 286, 461 | open |
| 430 | `parts/19-server/01-sb-settle-batch-candidate.js` 🔒 | 248 | bbFetch, liveJson, sbSettleEspnSlug, sbSettleNewState, sbSoundState, sbRepSoundState, sbSettleSoundState, sbSettleBatchCandidate and 67 more | 431, 432, 433, 434, 435, 436, 439, 444, 450, 451 | open |
| 431 | `parts/19-server/02-sporty-bet-gate-1-fetch-locked.js` | 301 | SportyBetGate | 35, 87, 122, 201, 231, 233, 296, 322, 430, 432 | open |
| 432 | `parts/19-server/03-sporty-bet-gate-2-repair-tick.js` | 291 |  | 52, 105, 111, 198, 231, 233, 236, 430, 434, 444 | open |
| 433 | `parts/19-server/04-sporty-bet-gate-3-settle-scan-step.js` | 258 |  | 111, 231, 233, 318, 328, 379, 381, 430, 431, 444 | open |
| 434 | `parts/19-server/05-sb-gate-fetch.js` 🔒 | 271 | sbRepNewState, sbRepNormLg, sbRepTeamKey, sbRepShardAddGame, sbRepAddBatchGames, sbRepRecomputeForm, sbRepDelta, sbRepRepairBatch and 4 more | 52, 57, 98, 105, 296, 430, 432, 435, 436, 449 | open |
| 435 | `parts/19-server/06-sporty-book-route.js` 🔒 | 272 | sbRetryAfterSecs, sbSleep, sbParseUpstream, sbNormalizeEnvelope, sbCacheBuster, sbReadText, bbReadJson, sbCacheGet and 24 more | 212, 232, 430, 434, 436, 438, 439, 440, 441, 451 | open |
| 436 | `parts/19-server/07-sporty-booking-route.js` 🔒 | 241 | bbSportyBookingRoute, sbReqId, sbDiag, sbFetchWithBackoff, sbCacheStatusRoute, cbCacheKey, cbFetch, cbParseKv and 12 more | 98, 119, 258, 430, 434, 435, 437, 438, 440, 441 | open |
| 437 | `parts/19-server/08-cb-explicitly-unsupported-markets.js` 🔒 | 326 | cbClassifyMarketKeys, cbCanonicalComps, cbLineNum, cbResolveTeamSide, cbOutcome, cbMapMarkets, CB_EXPLICITLY_UNSUPPORTED_MARKETS, CB_COMPETITION_ALIASES | 263, 275, 308, 381, 430, 436, 438 | open |
| 438 | `parts/19-server/09-aggregate.js` 🔒 | 314 | cbCountryFromCompKey, cbUtcDate, cbNamesLoad, cbNamed, bbRealIds, cbAggregate, cbAggregateComps, cbEventFromCloudbet and 3 more | 111, 117, 308, 324, 435, 436, 437, 440, 441, 456 | open |
| 439 | `parts/19-server/10-srm-team-score.js` 🔒 | 233 | cbEventsBatchRoute, one, worker, bbSnapshotStatus, bbSnapshotCron, srmNorm, srmWomen, srmYouth and 18 more | 34, 35, 119, 201, 233, 430, 435, 440, 441, 451 | open |
| 440 | `parts/19-server/11-book-translate.js` 🔒 | 228 | bbBookTranslate, bbSportyBookTranslated, bbSnapNameKey, bbCbNum, sridMapLoad, sridMapSave, sridMapReverse, sridMapGet and 9 more | 34, 69, 201, 233, 258, 435, 436, 438, 439, 441 | open |
| 441 | `parts/19-server/12-sporty-route.js` 🔒 | 287 | bbSportyRoute, tk3Key, tk3RealDay, tk3Day, tk3IsSettled, tk3PickKey, tk3Stamp, tk3Prefer and 14 more | 435, 436, 438, 439, 440, 442, 443, 444, 448, 451 | open |
| 442 | `parts/19-server/13-write-tracker-state.js` | 303 | jsonResponse, textResponse, cloneDefaultTrackerState, sanitizeTrackerUser, getTrackerStateKey, normalizeTeamName, trackedLine, normalizeModelVersion and 18 more | 184, 231, 441, 443, 444, 445, 446, 447, 448, 451 | open |
| 443 | `parts/19-server/14-tk3-delta-attempt.js` | 322 | tk3Text, tk3Err, tk3HasV2, tk3IdList, tk3Whole, tk3HandleGet, tk3HandleDelta, tk3DeltaAttempt and 8 more | 231, 233, 258, 259, 381, 407, 441, 442, 444, 451 | open |
| 444 | `parts/19-server/15-evidence-route.js` 🔒 | 288 | tk3LegacyGet, sbSrGetCacheKey, getAllowedProxyConfig, learnJson, bbEvidenceRoute, bbEvidenceBaseRoute, SB_SRGET_TTL_MS, SB_SRGET_HISTORY_TTL_MS and 14 more | 231, 430, 432, 441, 442, 443, 448, 449, 450, 451 | open |
| 445 | `parts/19-server/16-ratings-route.js` | 230 | bbRatingsRoute, histJson, histListAll, histListVersions, histPutVersion, histReadBodyText, histPutLatest, histHandlePut and 15 more | 69, 193, 231, 233, 258, 259, 442, 444, 446, 451 | open |
| 446 | `parts/19-server/17-hist-handle-chunk-put.js` | 269 | histHandleChunkPut, histHandleChunkGet, histIngestJson, histSha256Hex, histHandleIngest, bbMaintTimingSafeEq, bbAdminTokenOk, bbAdminAuth and 7 more | 231, 233, 238, 258, 259, 286, 442, 445, 447, 451 | open |
| 447 | `parts/19-server/18-inventory-route.js` | 260 | bbMaintBlockedPayload, bbMaintBlockedResponse, bbMaintGate, bbMaintRoute, bbInventoryNamespaceOf, bbRedactKeyForViewer, bbInventoryClassify, bbInventorySummarize and 22 more | 35, 56, 87, 136, 231, 442, 444, 446, 448, 451 | open |
| 448 | `parts/19-server/19-lock-route.js` | 267 | bbLockGate, shortText, bbLockRoute, callerOf, soundCount, bbPurgeV1Route, learnTombsLoad, learnTombsAdd and 10 more | 52, 87, 258, 441, 442, 444, 447, 449, 450, 451 | open |
| 449 | `parts/19-server/20-learn-handle-get.js` | 253 | learnShadowEntry, learnShadowIndexWrite, learnShadowEntryOk, learnShadowIndexReadDay, learnFetchRowsFast, learnShadowUtcDays, learnShadowFastGet, learnHandleGet and 1 more | 119, 201, 231, 233, 238, 434, 441, 444, 448, 455 | open |
| 450 | `parts/19-server/21-learn-handle-post.js` | 162 | learnHandlePost, bbCbLines, bbDayScores, bbOwnPagesOnly, BB_OWN_PAGE_RE | 105, 119, 201, 231, 233, 430, 444, 448, 451, 455 | open |
| 451 | `parts/19-server/22-worker-v3-default.js` | 295 | worker_v3_default, APP_MIRROR_ORIGIN, APP_MIRROR_TYPES | 258, 430, 435, 442, 444, 445, 446, 447, 450, 452 | open |
| 452 | `parts/19-server/23-push-watch-tick.js` | 220 | appMirrorRoute, pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange and 20 more | 2, 115, 119, 233, 258, 270, 308, 325, 451, 453 | open |
| 453 | `parts/19-server/24-push-route.js` | 47 | pushRoute, BB_PUSH_CFG | 2, 87, 233, 258, 309, 407, 451, 452 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 454 | `shared/absences.js` | 38 | pull, ready, id, find, ABSENCES_CFG, engineAbsences | 1, 35, 47, 69, 87, 198, 213, 245, 337, 353 | open |
| 455 | `shared/bb-compact.js` | 134 | features, lean, ready, compact, mergeInto, technical, pickOf, offMain and 11 more | 201, 263, 293, 301, 378, 430, 450, 512, 524, 533 | open |
| 456 | `shared/bb-teams.js` | 167 | set, norm, women, youth, reserve, words, glue, near and 13 more | 88, 102, 114, 183, 271, 302, 470, 496, 501, 524 | open |
| 457 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 35, 87, 198, 208, 245, 322, 332, 353, 358 | open |
| 458 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 35, 127, 195, 196, 198, 301, 322, 342, 372, 380 | open |
| 459 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 35, 74, 112, 192, 242, 253, 268, 322, 353, 376 | open |
| 460 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 35, 70, 138, 161, 183, 366, 379 | open |
| 461 | `shared/line-watch.js` | 192 | hard, half, noWhole, judge, open, stand, text, firstOf and 27 more | 3, 9, 10, 35, 107, 127, 168, 201, 210, 250 | open |
| 462 | `shared/look.css` | 87 |  | 9, 35, 42, 80, 173, 184, 192, 245, 250, 375 | open |
| 463 | `shared/look.js` | 215 | $, esc, get, put, chosen, phoneDark, isDark, mark and 36 more | 9, 35, 42, 46, 74, 80, 87, 141, 184, 258 | open |
| 464 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 35, 80, 198, 248, 308, 309, 337, 340, 365, 376 | open |
| 465 | `shared/one-rule.js` | 56 | num, need, count, form, agree, reach, hard, paint and 2 more | 35, 127, 143, 169, 173, 201, 495, 512, 534, 537 | open |
| 466 | `shared/price-rule.js` | 27 | price, shut, keeps, key, list, of, PriceRule | 35, 116, 117, 208, 262, 275, 301, 381 | open |
| 467 | `shared/raid.js` | 77 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 9, 35, 112, 141, 189, 201, 245, 286, 296, 396 | open |
| 468 | `shared/slip-book.js` | 140 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 9 more | 35, 70, 127, 143, 201, 245, 275, 381, 382, 407 | open |
| 469 | `shared/table-view.js` | 79 | shown, num, edge, hcp, team, hcpPick, side, margin and 11 more | 7, 198, 208, 210, 234, 235, 236, 237, 248, 251 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 470 | `worker/bb-line-history.js` | 170 | lhRow, lhMarkets, lhPackSporty, lhPackCloudbet, lhPackScores, lhCloudbetPath, lhNext, lhTick and 12 more | 456, 471, 501, 523, 525 | open |
| 471 | `worker/bb-snapshot.js` 🔒 | 205 | bbsListPath, bbsBlocked, bbsMarket, bbsEvent, bbsRawCount, bbsMerge, bbsNextPage, bbsDue and 19 more | 470, 488 | open |
| 472 | `worker/usage.js` | 28 | readUsage, usageRoute, USAGE_CACHE_S, FREE_DAILY |  | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 473 | `american-football/index.html` | 1 |  |  | open |
| 474 | `baseball/index.html` | 1 |  |  | open |
| 475 | `football/index.html` | 1 |  |  | open |
| 476 | `functions/_side.js` | 24 | side, SIDES, TYPES, FILES | 477, 478, 479, 480, 481 | open |
| 477 | `functions/american-football/[[path]].js` | 2 | onRequest | 476 | open |
| 478 | `functions/baseball/[[path]].js` | 2 | onRequest | 476 | open |
| 479 | `functions/football/[[path]].js` | 2 | onRequest | 476 | open |
| 480 | `functions/ice-hockey/[[path]].js` | 2 | onRequest | 476 | open |
| 481 | `functions/tennis/[[path]].js` | 2 | onRequest | 476 | open |
| 482 | `ice-hockey/index.html` | 1 |  |  | open |
| 483 | `sw-app.js` | 125 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 14 more |  | open |
| 484 | `tennis/index.html` | 1 |  |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 485 | `tools/audit.mjs` | 59 | files, links, paths, map, at, SUBJECTS, PATHS, heads and 2 more | 491 | open |
| 486 | `tools/autopause-sim.js` | 99 | cut, loadEdgeLab, bbEdgeLabModule, rng, checkOpt, oneRun, simulate, args and 2 more |  | open |
| 487 | `tools/backtest-core.mjs` | 118 | under, appRules, getParam, normalizeLeagueKey, bbHistoricalCutoffActive, formBefore, addCells, replay and 10 more | 488, 498, 506, 508, 510, 514, 516, 521, 523, 530 | open |
| 488 | `tools/backtest-job.mjs` | 140 | appLeagues, onDay, runFill, factsOf, runReplay, runCheck, arg, note and 5 more | 471, 487, 494, 497, 520, 523, 528, 539 | open |
| 489 | `tools/book-check.mjs` | 43 | look, run, num, LINE_NO | 494, 520, 524, 538, 551 | open |
| 490 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 520, 540, 542 | open |
| 491 | `tools/build.mjs` | 37 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 485 | open |
| 492 | `tools/cf-usage.py` | 139 |  | 541, 544, 550 | open |
| 493 | `tools/clock.mjs` | 28 | late, main, HOUR, JOBS | 542, 550 | open |
| 494 | `tools/evidence-job.js` | 368 | workerBase, engineUser, leagueThresholdTable, thresholdMap, getJson, listRecords, readRecords, sendGz and 30 more | 488, 489, 497, 520, 521, 523, 524, 536, 544 | open |
| 495 | `tools/example-job.mjs` | 31 | judge, tell, TEAMS, KINDS | 465, 511, 520, 522, 528, 530, 539 | open |
| 496 | `tools/games-core.mjs` | 150 | cloudbetGames, sportradarGames, espnGames, accepted, learnTeam, learn, publicNames, openRow and 21 more | 456, 497 | open |
| 497 | `tools/games-job.mjs` | 79 | WRITE, now, espn, state, older, files, fresh, done and 13 more | 488, 494, 496, 520, 528, 542, 550 | open |
| 498 | `tools/home-job.mjs` | 56 | withHome, learn, numbers, judge, round, run, WAYS, num and 5 more | 487, 510, 511, 520, 522, 528, 537, 539 | open |
| 499 | `tools/honest-lab.js` | 66 | slope, winRate, lab, path, E, r3, FORMULA_CHANGE_MS, by and 1 more |  | open |
| 500 | `tools/learner-sim.js` | 120 | useEngine, rng, game, history, freshRows, runOne, runRepeated, checkOpt and 6 more |  | open |
| 501 | `tools/line-history-job.mjs` | 237 | fairLine, look, turn, turnBook, newStore, loadDay, gameAt, addLines and 23 more | 456, 470, 542, 545 | open |
| 502 | `tools/line-recorder.mjs` | 95 | get, probe, names, shapes, market, CB_BASE, CB_MARKETS, HOUR and 4 more | 535, 546 | open |
| 503 | `tools/lines-lab.mjs` | 29 | trust, measure, lg, fair, cell, tell | 510 | open |
| 504 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 505 | `tools/locked-notes.mjs` | 62 | check, markdown, ROOT, at, load, bare, bareOf |  | open |
| 506 | `tools/meetings-job.mjs` | 30 | compare, run, WAYS, join, line, rulesOf | 487, 520, 528, 539 | open |
| 507 | `tools/money-core.mjs` | 44 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, dayOf, paidFor, chanceOf and 2 more | 523 | open |
| 508 | `tools/overtime-job.mjs` | 57 | overtimeOf, withOvertime, ruled, play, run, KEYS, add, cell and 3 more | 487, 510, 511, 520, 522, 528, 537, 539 | open |
| 509 | `tools/past-lines-ask.mjs` | 7 | source | 510, 514, 535 | open |
| 510 | `tools/past-lines-job.mjs` | 35 | games, run, LEAGUES, phi, track, betsAt, clean | 487, 498, 503, 508, 509, 511, 520, 522, 528, 530 | open |
| 511 | `tools/past-lines.mjs` | 60 | side, rowOf, readLines, listed, readGames, joinGames, CORE, num and 8 more | 495, 498, 508, 510, 514, 516, 530, 535, 537 | open |
| 512 | `tools/picks-job.mjs` | 40 | ruleOf, judge, run, need, bare, parts, sideOf | 455, 465, 520, 524, 533, 539 | open |
| 513 | `tools/players-core.mjs` | 56 | squad, missing, absences, fit, judge, tonight, plays, marked and 6 more | 514 | open |
| 514 | `tools/players-job.mjs` | 36 | run, r4, looksOf | 487, 509, 511, 513, 515, 516, 520, 539, 542 | open |
| 515 | `tools/players-read.mjs` | 19 | minutes, readBox, readOut, readBoxes, SITE, column | 514, 516 | open |
| 516 | `tools/players-sport.mjs` | 16 | misses, appRows, STEP, LEAGUES, readTeam | 487, 511, 514, 515, 522, 524, 528, 535 | open |
| 517 | `tools/pooling-sim.js` | 94 | rng, gauss, league, truth, one, ci, meanCI, simulate and 6 more |  | open |
| 518 | `tools/r2-cleanup.py` | 152 |  | 549 | open |
| 519 | `tools/r2-sizes.py` | 28 |  | 541 | open |
| 520 | `tools/r2-store.mjs` | 26 | openStore | 488, 489, 490, 494, 495, 497, 498, 506, 508, 510 | open |
| 521 | `tools/ratings-bench.mjs` | 46 | bench, judge, run, text, ALONE, used, GROUPS, WAYS | 487, 494, 520, 522, 528, 539 | open |
| 522 | `tools/ratings-core.mjs` | 81 | prepare, track, blend, trackParts, follow, TOTAL, LEVEL, RATING and 2 more | 495, 498, 508, 510, 516, 521, 523, 530, 534, 537 | open |
| 523 | `tools/ratings-job.mjs` | 105 | pastMiss, rateSaved, rateNext, baseSums, basesOf, seasonsMissing, playedBets, run and 4 more | 470, 487, 488, 494, 507, 520, 522, 528, 535, 539 | open |
| 524 | `tools/ready-job.mjs` | 142 | newest, readyRow, openInputs, pack, unpack, stepsOf, readSlate, lineAt and 13 more | 455, 456, 489, 494, 512, 516, 520, 525, 533, 538 | open |
| 525 | `tools/record-job.mjs` | 46 | balanced, middle, besideMain, besideSporty, wonAt, run, E, tell | 470, 520, 524, 545 | open |
| 526 | `tools/record-pack.js` | 44 | finished, empty, read, add, keepOnly, wants, write, path and 3 more |  | open |
| 527 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 532 | open |
| 528 | `tools/season-store.mjs` | 91 | packGame, packNext, source, readSeason, rivals, olderSeasons, fill, SS_PREFIX and 2 more | 488, 495, 497, 498, 506, 508, 510, 516, 521, 523 | open |
| 529 | `tools/settings-core.mjs` | 160 | solve, fit, miss2, walk, row, sums, choose, holds and 29 more | 531 | open |
| 530 | `tools/settings-job.mjs` | 23 | bring, add, PARTS, shares, load, plan | 487, 495, 510, 511, 522, 528, 531, 539 | open |
| 531 | `tools/settings-run.mjs` | 24 | thread, main | 520, 529, 530 | open |
| 532 | `tools/shadow-slate-job.js` | 275 | workerBaseUrl, withLock, serve, main, wkRoute, verifySnapshots, runOnce, fetch and 9 more | 527, 550 | open |
| 533 | `tools/slate-report.mjs` | 38 | reasonOf, summary, run, few, top | 455, 512, 520, 524, 550, 551 | open |
| 534 | `tools/specials-core.mjs` | 53 | bell, groupChances, backed, runsOf, walk, picksOf, settle, runLines and 8 more | 465, 522, 535 | open |
| 535 | `tools/specials-job.mjs` | 49 | readRuns, runsFor, past, comingOf, keep, run, SPECIALS, sumUp | 487, 502, 509, 511, 516, 520, 523, 528, 534, 539 | open |
| 536 | `tools/waiting-games.mjs` | 36 | store | 494, 520, 545 | open |
| 537 | `tools/window-job.mjs` | 62 | formOk, meetOk, picks, view, play, tuned, run, FIVE and 6 more | 465, 487, 498, 508, 510, 511, 520, 522, 528, 539 | open |
| 538 | `tools/worker-lock.js` | 31 | workerLockToken, fetch, NO_PIN | 489, 524 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 539 | `.github/workflows/backtest.yml` | 77 |  | 487, 488, 495, 498, 506, 508, 510, 512, 514, 521 | open |
| 540 | `.github/workflows/brain.yml` | 35 |  | 490 | open |
| 541 | `.github/workflows/cf-usage.yml` | 21 |  | 492, 519 | open |
| 542 | `.github/workflows/clock.yml` | 99 |  | 490, 493, 497, 501, 514, 524, 535 | open |
| 543 | `.github/workflows/deploy-worker.yml` | 132 |  |  | open |
| 544 | `.github/workflows/evidence-engine.yml` | 66 |  | 492, 494 | open |
| 545 | `.github/workflows/line-history.yml` | 37 |  | 501, 525, 536 | open |
| 546 | `.github/workflows/line-recorder.yml` | 33 |  | 502 | open |
| 547 | `.github/workflows/locked-inputs.yml` | 17 |  |  | open |
| 548 | `.github/workflows/page-tests.yml` | 56 |  |  | open |
| 549 | `.github/workflows/r2-cleanup.yml` | 36 |  | 518 | open |
| 550 | `.github/workflows/shadow-slate.yml` | 153 |  | 492, 493, 497, 524, 532, 533 | open |
| 551 | `.github/workflows/slate-report.yml` | 46 |  | 489, 524, 533 | open |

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
