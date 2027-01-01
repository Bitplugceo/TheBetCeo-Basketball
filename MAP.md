# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

1382 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `new-worker.js`, `shared/bb-evidence-engine.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 1419 | #time-limit-v1, #engine-one-rule-v1, #bb-shadow-slate-guard-v1, #bb-rate-429-v1, #bb-retired-individual-period-market-inputs, #bb-no-tap-zoom-v1, #bb-ios-no-focus-zoom-v1, #look-css and 50 more | 5, 18, 19, 84, 88, 113, 162, 220, 473, 519 | open |
| 2 | `parts/01-start/01-rate-429.js` | 38 | bbRate429Guard, isWorker, nf, st, rem, url, sentAt, __bbRate429 and 3 more | 5, 19, 20, 624, 636, 667, 1229, 1231, 1232 | open |
| 3 | `parts/01-start/02-addresses-and-first-safety-02.js` | 96 | bbLockHold, ended, hasTok, open, waitOpen, poll, inner, base and 20 more | 5, 19, 323, 517, 580, 588, 592, 816, 837, 926 | open |
| 4 | `parts/01-start/02-addresses-and-first-safety-03.js` | 31 | quiet, touched, t, __bbQuietUntil, __bbLastInteract | 1000 | open |
| 5 | `parts/01-start/02-addresses-and-first-safety.js` | 65 | bbWorkerBase, bbLockFetchGate, lockToken, limited, plainRequest, BB_WORKER_BASE_URL, nf, base and 12 more | 1, 2, 3, 12, 19, 20, 21, 131, 244, 1006 | open |
| 6 | `parts/01-start/03-ios-no-focus-zoom.js` | 9 |  | 678 | open |
| 7 | `parts/01-start/04-free-storage.js` | 97 | bbFreeStorage, done, readJ, writeJ, tailArr, trimTeamStore, bbQxIndexInvalidate, o and 12 more | 354, 355, 362, 453, 795, 842, 851, 886, 888, 1110 | open |
| 8 | `parts/01-start/05-boot-errors.js` | 95 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, t, esc, file, msg and 16 more | 131, 323, 473, 547, 678, 751, 770, 802, 887, 911 | open |
| 9 | `parts/01-start/06-write-async-storage-02.js` | 100 | initBBDatabase, _bbIdbTxOnce, p, db, migrated, v, done, result and 6 more | 10, 12, 148, 323, 601, 662, 973, 1119 | open |
| 10 | `parts/01-start/06-write-async-storage-03.js` | 63 | _bbIdbTx, readAsyncStorage, bbLeanTrackerJson, bbPruneTrackerJsonArchived, _name, _msg, _retryable, raw and 6 more | 9, 11, 12, 148, 585, 587, 588, 590, 616, 617 | open |
| 11 | `parts/01-start/06-write-async-storage-04.js` | 97 | writeAsyncStorage, bbTrackerSyncErrorLabel, serialized, _idbErrName, _idbErrMsg, _idbStage, ban, _rescueLadder and 9 more | 10, 12, 131, 133, 220, 323, 473, 517, 586, 612 | open |
| 12 | `parts/01-start/06-write-async-storage.js` | 91 | bbTrackerPickAgeRefMs, bbTrackerPickOnPage, _bbNoteIdbFailure, bbIdbDiagnostics, _bbResetDb, _bbIdbOpenOnce, parse, ref and 12 more | 5, 9, 10, 11, 13, 19, 133, 148, 638, 1255 | open |
| 13 | `parts/01-start/07-app-state-02.js` | 95 | engineDebug, _quietProbe, _isRejection, stamp, detail, copy, line, _sevDbg and 1 more | 12, 136, 512, 591, 598, 601, 745, 1080, 1085, 1091 | open |
| 14 | `parts/01-start/07-app-state.js` | 99 | g_engineAlertNeedsReview, g_engineAlertLastLine, AppState | 16, 88, 89, 120, 129, 137, 145, 530, 601, 1085 | open |
| 15 | `parts/01-start/08-page-is-ready-02.js` | 95 | resumeLiveTrackerNow, leagueSelect, fixturesTodayBtn, fixturesTomorrowBtn, fixtureSelect, _bbPfTimer, teamSearchTimeoutA, teamSearchTimeoutB and 13 more | 16, 114, 122, 263, 292, 294, 304, 498, 525, 1033 | open |
| 16 | `parts/01-start/08-page-is-ready-03.js` | 81 | modalOpen, banner, handleExit, el, handleH2HInputSync, tag, bucketMap, handleManualStatInput and 3 more | 14, 15, 17, 18, 137, 143, 220, 473, 498, 591 | open |
| 17 | `parts/01-start/08-page-is-ready-04.js` | 84 | integrityTag, el, detail, err, inputsCopyBtn, ids, out, picks and 3 more | 16, 143, 186, 379, 439, 473, 497, 498, 529, 1093 | open |
| 18 | `parts/01-start/08-page-is-ready.js` | 100 | applySystemTheme, applySavedTheme, prefersDark, mq, headerErrorBtn, trackerToggleBtn, trackerMilitaryRaidBtn, raidTap and 9 more | 1, 528, 583, 641, 1090, 1093, 1150, 1164, 1242, 1243 | open |

## 02. PIN lock

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 19 | `parts/02-pin-lock/01-pin-lock-02.js` | 78 | lockEnded, lockOpened, lockHeld, lockLater, lockBootCheck, lockUntil, pinEmptied, tryUnlock and 19 more | 1, 2, 3, 5, 12, 20, 21, 517, 636, 799 | open |
| 20 | `parts/02-pin-lock/01-pin-lock-03.js` | 46 | tryUnlockOnce, unlockByItself, err, r, lockBusy, autoTimer, box, send and 1 more | 2, 5, 19, 21, 245, 591, 636, 669, 1241 | open |
| 21 | `parts/02-pin-lock/01-pin-lock.js` | 97 | recordEarlyStorageError, lockFetch, lockShow, storageLost, storageMemory, diagnostics, storageDeleted, safeStorage and 17 more | 5, 19, 20, 353, 354, 355, 517, 580, 636 | open |
| 22 | `parts/02-pin-lock/02-lock-message-stays.js` | 9 | orig, ov, __bbLockShow |  | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 23 | `parts/03-leagues-and-teams/01-bb-league-group.js` | 93 | bbSignalProbability, bbClearOldLearnerLists, bbOtAllowance, outcome, pWin, decisive, p, cond and 5 more | 329, 332, 334, 340, 405, 406, 445, 474, 501, 504 | open |
| 24 | `parts/03-leagues-and-teams/02-loose-team-name-match.js` | 67 | bbLooseTeamNameMatch, STOP, QUAL, tok, A, q, other, core and 2 more | 329, 362, 365, 654, 1235 | open |
| 25 | `parts/03-leagues-and-teams/03-retired-no-history-leagues.js` | 9 | bbIsRetiredNoHistoryLeague, BB_RETIRED_NO_HISTORY_LEAGUES | 90, 112, 309, 372, 725, 1008 | open |
| 26 | `parts/03-leagues-and-teams/04-edge-points-of-leagues-1-australia-nbl1-wildcard-02.js` | 101 |  | 29, 770 | open |
| 27 | `parts/03-leagues-and-teams/04-edge-points-of-leagues-1-australia-nbl1-wildcard-03.js` | 101 |  | 29, 770 | open |
| 28 | `parts/03-leagues-and-teams/04-edge-points-of-leagues-1-australia-nbl1-wildcard-04.js` | 2 |  | 29 | open |
| 29 | `parts/03-leagues-and-teams/04-edge-points-of-leagues-1-australia-nbl1-wildcard.js` | 101 | LEAGUE_EDGE_POINT_THRESHOLDS | 26, 27, 28, 30, 31, 32, 33, 34, 35, 36 | open |
| 30 | `parts/03-leagues-and-teams/05-edge-points-of-leagues-2-belgium-beker-van-belgie-02.js` | 101 |  | 29, 770 | open |
| 31 | `parts/03-leagues-and-teams/05-edge-points-of-leagues-2-belgium-beker-van-belgie-03.js` | 101 |  | 29, 770 | open |
| 32 | `parts/03-leagues-and-teams/05-edge-points-of-leagues-2-belgium-beker-van-belgie.js` | 101 |  | 29, 770 | open |
| 33 | `parts/03-leagues-and-teams/06-edge-points-of-leagues-3-brazil-paulista-divisao-especial-a-1-02.js` | 101 |  | 29, 770 | open |
| 34 | `parts/03-leagues-and-teams/06-edge-points-of-leagues-3-brazil-paulista-divisao-especial-a-1-03.js` | 101 |  | 29, 770 | open |
| 35 | `parts/03-leagues-and-teams/06-edge-points-of-leagues-3-brazil-paulista-divisao-especial-a-1.js` | 101 |  | 29, 770 | open |
| 36 | `parts/03-leagues-and-teams/07-edge-points-of-leagues-4-czech-republic-cesky-pohar-02.js` | 101 |  | 29, 770 | open |
| 37 | `parts/03-leagues-and-teams/07-edge-points-of-leagues-4-czech-republic-cesky-pohar-03.js` | 101 |  | 29, 770 | open |
| 38 | `parts/03-leagues-and-teams/07-edge-points-of-leagues-4-czech-republic-cesky-pohar.js` | 101 |  | 29, 770 | open |
| 39 | `parts/03-leagues-and-teams/08-edge-points-of-leagues-5-fiba-intercontinental-cup-02.js` | 101 |  | 29, 770 | open |
| 40 | `parts/03-leagues-and-teams/08-edge-points-of-leagues-5-fiba-intercontinental-cup-03.js` | 101 |  | 29, 770 | open |
| 41 | `parts/03-leagues-and-teams/08-edge-points-of-leagues-5-fiba-intercontinental-cup.js` | 101 |  | 29, 770 | open |
| 42 | `parts/03-leagues-and-teams/09-edge-points-of-leagues-6-germany-bbl-pokal-26-27-02.js` | 101 |  | 29, 770 | open |
| 43 | `parts/03-leagues-and-teams/09-edge-points-of-leagues-6-germany-bbl-pokal-26-27-03.js` | 101 |  | 29, 770 | open |
| 44 | `parts/03-leagues-and-teams/09-edge-points-of-leagues-6-germany-bbl-pokal-26-27.js` | 101 |  | 29, 770 | open |
| 45 | `parts/03-leagues-and-teams/10-edge-points-of-leagues-7-international-asia-cup-qualification-02.js` | 101 |  | 29, 770 | open |
| 46 | `parts/03-leagues-and-teams/10-edge-points-of-leagues-7-international-asia-cup-qualification-03.js` | 101 |  | 29, 770 | open |
| 47 | `parts/03-leagues-and-teams/10-edge-points-of-leagues-7-international-asia-cup-qualification.js` | 101 |  | 29, 770 | open |
| 48 | `parts/03-leagues-and-teams/11-edge-points-of-leagues-8-international-european-north-basketball-league-02.js` | 101 |  | 29, 770 | open |
| 49 | `parts/03-leagues-and-teams/11-edge-points-of-leagues-8-international-european-north-basketball-league-03.js` | 101 |  | 29, 770 | open |
| 50 | `parts/03-leagues-and-teams/11-edge-points-of-leagues-8-international-european-north-basketball-league.js` | 101 |  | 29, 770 | open |
| 51 | `parts/03-leagues-and-teams/12-edge-points-of-leagues-9-international-u18-next-generation-tournament-02.js` | 101 |  | 29, 770 | open |
| 52 | `parts/03-leagues-and-teams/12-edge-points-of-leagues-9-international-u18-next-generation-tournament-03.js` | 101 |  | 29, 770 | open |
| 53 | `parts/03-leagues-and-teams/12-edge-points-of-leagues-9-international-u18-next-generation-tournament.js` | 101 |  | 29, 770 | open |
| 54 | `parts/03-leagues-and-teams/13-edge-points-of-leagues-10-international-u20-central-american-and-caribbean-02.js` | 101 |  | 29, 770 | open |
| 55 | `parts/03-leagues-and-teams/13-edge-points-of-leagues-10-international-u20-central-american-and-caribbean-03.js` | 101 |  | 29, 770 | open |
| 56 | `parts/03-leagues-and-teams/13-edge-points-of-leagues-10-international-u20-central-american-and-caribbean.js` | 101 |  | 29, 770 | open |
| 57 | `parts/03-leagues-and-teams/14-edge-points-of-leagues-11-japan-b-league-one-02.js` | 101 |  | 29, 770 | open |
| 58 | `parts/03-leagues-and-teams/14-edge-points-of-leagues-11-japan-b-league-one-03.js` | 101 |  | 29, 770 | open |
| 59 | `parts/03-leagues-and-teams/14-edge-points-of-leagues-11-japan-b-league-one.js` | 101 |  | 29, 770 | open |
| 60 | `parts/03-leagues-and-teams/15-edge-points-of-leagues-12-netherlands-basketball-netherlands-super-cup-02.js` | 101 |  | 29, 770 | open |
| 61 | `parts/03-leagues-and-teams/15-edge-points-of-leagues-12-netherlands-basketball-netherlands-super-cup-03.js` | 101 |  | 29, 770 | open |
| 62 | `parts/03-leagues-and-teams/15-edge-points-of-leagues-12-netherlands-basketball-netherlands-super-cup.js` | 101 |  | 29, 770 | open |
| 63 | `parts/03-leagues-and-teams/16-edge-points-of-leagues-13-netherlands-bnxt-dutch-league-02.js` | 101 |  | 29, 770 | open |
| 64 | `parts/03-leagues-and-teams/16-edge-points-of-leagues-13-netherlands-bnxt-dutch-league-03.js` | 101 |  | 29, 770 | open |
| 65 | `parts/03-leagues-and-teams/16-edge-points-of-leagues-13-netherlands-bnxt-dutch-league.js` | 101 |  | 29, 770 | open |
| 66 | `parts/03-leagues-and-teams/17-edge-points-of-leagues-14-republic-of-korea-kbl-cup-02.js` | 101 |  | 29, 770 | open |
| 67 | `parts/03-leagues-and-teams/17-edge-points-of-leagues-14-republic-of-korea-kbl-cup-03.js` | 101 |  | 29, 770 | open |
| 68 | `parts/03-leagues-and-teams/17-edge-points-of-leagues-14-republic-of-korea-kbl-cup.js` | 101 |  | 29, 770 | open |
| 69 | `parts/03-leagues-and-teams/18-edge-points-of-leagues-15-spain-copa-del-rey-2026.js` | 101 |  | 29, 770 | open |
| 70 | `parts/03-leagues-and-teams/19-edge-points-of-leagues-16-switzerland-swiss-cup.js` | 101 |  | 29, 770 | open |
| 71 | `parts/03-leagues-and-teams/20-edge-points-of-leagues-17-usa-college-basketball-crown-02.js` | 101 |  | 29, 770 | open |
| 72 | `parts/03-leagues-and-teams/20-edge-points-of-leagues-17-usa-college-basketball-crown-03.js` | 101 |  | 29, 770 | open |
| 73 | `parts/03-leagues-and-teams/20-edge-points-of-leagues-17-usa-college-basketball-crown-04.js` | 21 |  | 29, 770 | open |
| 74 | `parts/03-leagues-and-teams/20-edge-points-of-leagues-17-usa-college-basketball-crown.js` | 101 |  | 29, 770 | open |
| 75 | `parts/03-leagues-and-teams/21-edge-points-of-leagues-18-usa-ncaa-division-i-national-championship-02.js` | 101 |  | 29, 770 | open |
| 76 | `parts/03-leagues-and-teams/21-edge-points-of-leagues-18-usa-ncaa-division-i-national-championship-03.js` | 101 |  | 29, 770 | open |
| 77 | `parts/03-leagues-and-teams/21-edge-points-of-leagues-18-usa-ncaa-division-i-national-championship-04.js` | 22 |  | 29, 770 | open |
| 78 | `parts/03-leagues-and-teams/21-edge-points-of-leagues-18-usa-ncaa-division-i-national-championship.js` | 101 |  | 29, 770 | open |
| 79 | `parts/03-leagues-and-teams/22-league-bases-02.js` | 101 | LEAGUE_BASES | 82, 89, 93, 266, 394 | open |
| 80 | `parts/03-leagues-and-teams/22-league-bases-03.js` | 101 |  |  | open |
| 81 | `parts/03-leagues-and-teams/22-league-bases-04.js` | 54 |  |  | open |
| 82 | `parts/03-leagues-and-teams/22-league-bases.js` | 76 | bbEdgePointsFor, bbWinnerThresholdFloor, bbHandicapThresholdFloor, bbMarginFloorFor, bbMarginMarketThreshold, _bbRawLeagueEdgePointThreshold, getLeagueEdgePointThreshold, getLeagueEdgePointThreshold_BASE and 22 more | 29, 79, 90, 356, 474, 489, 607, 719, 720, 745 | open |
| 83 | `parts/03-leagues-and-teams/23-league-regulation-minutes-02.js` | 101 |  |  | open |
| 84 | `parts/03-leagues-and-teams/23-league-regulation-minutes-03.js` | 90 | getLeagueRegulationMinutes, bbResolveRecencyWeights, lk, minutes, shaped, decay, d, LEAGUE_VOL_LIMITS | 1, 85, 89, 90, 137, 160, 184, 212, 320, 721 | open |
| 85 | `parts/03-leagues-and-teams/23-league-regulation-minutes.js` | 101 | LEAGUE_REGULATION_MINUTES | 84, 128 | open |
| 86 | `parts/03-leagues-and-teams/24-update-league-vol-cache-02.js` | 101 | updateLeagueVolCache, key, samples, value, rawId, _volTeam, cache, entry and 19 more | 89, 90, 203, 224, 227, 265, 269, 290, 441, 746 | open |
| 87 | `parts/03-leagues-and-teams/24-update-league-vol-cache-03.js` | 64 | bbKeptLeagueNumbers, getLearnedLeagueStats, bbFatigueShift, cacheKeys, ta, tb, lk, kept and 11 more | 88, 89, 90, 93, 441, 503, 504, 506, 509, 718 | open |
| 88 | `parts/03-leagues-and-teams/24-update-league-vol-cache-04.js` | 39 | bbLeagueTeamScoreBase, per, lk, cut, upTo, shared, kept, hit and 8 more | 1, 14, 87, 89, 90, 277, 315, 327, 354, 358 | open |
| 89 | `parts/03-leagues-and-teams/24-update-league-vol-cache.js` | 85 | isIncrowdEuroAutoFetchLeague, isKblAutoFetchLeague, isAutoFetchLeague, isUsEspnLeague, bbHistoricalCutoffActive, bbSharedLeagueBase, getLeagueVolLimit, safeLocalStorageJSON and 21 more | 86, 87, 117, 309, 372, 397, 410, 516, 627, 713 | open |
| 90 | `parts/03-leagues-and-teams/25-league-fetch-rules-02.js` | 101 | normalizeLeagueKey, raw, memo, work, _k, out, LEAGUE_FETCH_RULES | 25, 82, 84, 86, 87, 88, 89, 93, 112, 113 | open |
| 91 | `parts/03-leagues-and-teams/25-league-fetch-rules-03.js` | 101 |  | 793 | open |
| 92 | `parts/03-leagues-and-teams/25-league-fetch-rules-04.js` | 4 |  | 793 | open |
| 93 | `parts/03-leagues-and-teams/25-league-fetch-rules.js` | 91 | getLeagueScoreBase, removeLegacyVolatilityLimitOverrides, lk, learned, LEAGUE_CONFIG_MAP, BB_DEDUPED_LEAGUE_ALIASES, changed, row | 79, 87, 89, 90, 394, 441, 503, 506, 508, 720 | open |
| 94 | `parts/03-leagues-and-teams/26-league-formats-1-brazil-paulista-divisao-especial-a-1-02.js` | 101 |  | 97 | open |
| 95 | `parts/03-leagues-and-teams/26-league-formats-1-brazil-paulista-divisao-especial-a-1-03.js` | 101 |  | 97 | open |
| 96 | `parts/03-leagues-and-teams/26-league-formats-1-brazil-paulista-divisao-especial-a-1-04.js` | 17 |  | 97 | open |
| 97 | `parts/03-leagues-and-teams/26-league-formats-1-brazil-paulista-divisao-especial-a-1.js` | 101 | BB_LEAGUE_FORMAT_REGISTRY | 94, 95, 96, 98, 99, 100, 101, 102, 103, 104 | open |
| 98 | `parts/03-leagues-and-teams/27-league-formats-2-international-european-north-basketball-league-02.js` | 101 |  | 97 | open |
| 99 | `parts/03-leagues-and-teams/27-league-formats-2-international-european-north-basketball-league-03.js` | 101 |  | 97 | open |
| 100 | `parts/03-leagues-and-teams/27-league-formats-2-international-european-north-basketball-league-04.js` | 16 |  | 97 | open |
| 101 | `parts/03-leagues-and-teams/27-league-formats-2-international-european-north-basketball-league.js` | 101 |  | 97 | open |
| 102 | `parts/03-leagues-and-teams/28-league-formats-3-international-u20-central-american-and-caribbean-02.js` | 101 |  | 97 | open |
| 103 | `parts/03-leagues-and-teams/28-league-formats-3-international-u20-central-american-and-caribbean-03.js` | 101 |  | 97 | open |
| 104 | `parts/03-leagues-and-teams/28-league-formats-3-international-u20-central-american-and-caribbean-04.js` | 16 |  | 97 | open |
| 105 | `parts/03-leagues-and-teams/28-league-formats-3-international-u20-central-american-and-caribbean.js` | 101 |  | 97 | open |
| 106 | `parts/03-leagues-and-teams/29-league-formats-4-usa-ncaa-division-i-national-championship-02.js` | 101 |  | 97 | open |
| 107 | `parts/03-leagues-and-teams/29-league-formats-4-usa-ncaa-division-i-national-championship-03.js` | 101 |  | 97 | open |
| 108 | `parts/03-leagues-and-teams/29-league-formats-4-usa-ncaa-division-i-national-championship-04.js` | 11 |  | 97 | open |
| 109 | `parts/03-leagues-and-teams/29-league-formats-4-usa-ncaa-division-i-national-championship.js` | 101 |  | 97 | open |
| 110 | `parts/03-leagues-and-teams/30-ncaa-team-map-02.js` | 79 | NCAA_TEAM_MAP | 114 | open |
| 111 | `parts/03-leagues-and-teams/30-ncaa-team-map-03.js` | 33 | WNBA_TEAM_MAP | 114 | open |
| 112 | `parts/03-leagues-and-teams/30-ncaa-team-map.js` | 93 | bbGetLeagueFormatRegistryEntry, bbResolveVerifiedRegulationPeriods, getLeagueFetchRulesForLeague, key, entry, ruleP, lk, direct and 1 more | 25, 90, 97, 114, 128, 146, 154, 158, 175, 608 | open |
| 113 | `parts/03-leagues-and-teams/31-search-team-from-api-02.js` 🔒 | 94 | fetchLeagueTeamCatalog, highlight, lk, promise, clubs, kblWrapped, seasons, euroWrapped and 13 more | 1, 90, 114, 116, 117, 137, 143, 152, 174, 189 | open |
| 114 | `parts/03-leagues-and-teams/31-search-team-from-api-03.js` | 95 | closeDrop, selectTeam, lookupTeamId, onTeamInput, drop, inputId, dropId, n and 10 more | 15, 89, 90, 110, 111, 112, 113, 115, 137, 143 | open |
| 115 | `parts/03-leagues-and-teams/31-search-team-from-api-04.js` | 75 | makeSectionsCollapsible, validateTeamId, dropId, drop, items, current, idx, heading and 8 more | 18, 90, 114, 116, 123, 137, 267, 682, 924, 1046 | open |
| 116 | `parts/03-leagues-and-teams/31-search-team-from-api-05.js` | 71 | searchTeamFromAPI, n, scoreName, normalized, data, leagues, teams, byId and 12 more | 113, 115, 152, 267, 277, 1100, 1104 | open |
| 117 | `parts/03-leagues-and-teams/31-search-team-from-api.js` 🔒 | 54 | bbLiveFetchEspnEvents, getTrackedLeagueApiBase, getLeagueBase, bbTmFetchCompetition, found, urls, boards, id and 7 more | 89, 90, 113, 135, 152, 189, 218, 242, 627, 673 | open |
| 118 | `parts/03-leagues-and-teams/32-classify-injury-status.js` | 37 | bbClassifyInjuryStatus, cands, norm, OUT, AWAY, DTD, rank | 436, 1235 | open |
| 119 | `parts/03-leagues-and-teams/33-resolve-market-line-for-display.js` | 81 | getLeagueMarketEligibility, getAllowedMarketsForLeague, bbResolveMarketLineForDisplay, key, mk, periods, isWnba, _set and 4 more | 90, 147, 379, 441, 540, 542, 554, 1024, 1051, 1052 | open |
| 120 | `parts/03-leagues-and-teams/34-on-league-change-02.js` | 92 | h2El, _periodFormatForMarkets, _hasVerifiedPeriodFormat, _fmtHost, _fmtNote, _fmtUnverified, h2MarketEl, teamAQ1MarketEl and 8 more | 14, 122, 131, 136, 137, 142, 147, 261, 294, 497 | open |
| 121 | `parts/03-leagues-and-teams/34-on-league-change-03.js` | 17 | _noAuto, __bbLabelLeague | 122, 261, 309, 311, 313, 498, 530 | open |
| 122 | `parts/03-leagues-and-teams/34-on-league-change.js` | 101 | bbApplyNcaaMen2HRestrictions, onLeagueChange, key, periods, twoPeriod, fourPeriod, isWnbaFamily, el and 22 more | 15, 89, 90, 114, 120, 121, 137, 143, 497, 525 | open |
| 123 | `parts/03-leagues-and-teams/35-league-picker-02.js` | 89 | measure, jump, startLabelPolling, open, close, letterAtY, keep, y and 6 more | 115, 124, 1066 | open |
| 124 | `parts/03-leagues-and-teams/35-league-picker-03.js` | 89 | go, L, i, t, bbLeaguePicker | 122, 123, 125, 473, 531, 1066 | open |
| 125 | `parts/03-leagues-and-teams/35-league-picker-04.js` | 100 | bbDayLeaguesInstall, select, showAll, apply, init, bbViewportFill, isStandalone, measureBottomGap and 13 more | 18, 124, 126, 473, 498, 745, 1243 | open |
| 126 | `parts/03-leagues-and-teams/35-league-picker-05.js` | 9 | hd | 125 | open |
| 127 | `parts/03-leagues-and-teams/35-league-picker.js` | 95 | init, opts, letterOf, label, render, sel, existingBtn, existingValue and 16 more | 473 | open |
| 128 | `parts/03-leagues-and-teams/36-new-leagues.js` | 24 | good, add, take, hold, bbNewLeagues | 85, 112, 231, 516, 636, 807, 911, 915 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 129 | `parts/04-data-sources/01-ss-sofa-normalize-event-02.js` | 67 | stashSeriesDates, _seriesDateCacheKey, getStashedSeriesDates, ssSofaEventBody, ssSofaNormalizeTeam, ssSofaNormalizeScore, _k, league and 7 more | 14, 130, 203, 224, 227, 265, 295, 473, 487, 956 | open |
| 130 | `parts/04-data-sources/01-ss-sofa-normalize-event-03.js` | 91 | ssSofaNormalizeEvent, ssSofaFirstId, ssSofaCompetitionInfo, raw, asObj, tournamentRaw, uniqueRaw, uniqueId and 28 more | 129, 146, 260, 292, 295, 310, 384, 654, 790, 842 | open |
| 131 | `parts/04-data-sources/01-ss-sofa-normalize-event.js` | 99 | reportSoftFailure, bbClearSideUnresolved, markSettlementSideUnresolved, bbReportSideUnresolved, clampNumber, bbInjMult, msg, badge and 16 more | 5, 8, 11, 18, 89, 151, 610, 674, 702, 703 | open |
| 132 | `parts/04-data-sources/02-sofa-league-match-02.js` | 101 |  |  | open |
| 133 | `parts/04-data-sources/02-sofa-league-match-03.js` | 81 | WORKER_BASE_URL, CACHE_MAX, BB_CONFIG | 11, 12, 131, 136, 143, 150, 154, 156, 599, 601 | open |
| 134 | `parts/04-data-sources/02-sofa-league-match.js` | 101 | isWomenLeagueKey, bbIsExcludedWomenLeague, WOMEN_LEAGUE_IRREGULAR_KEYS, k, BB_WOMEN_KEEP_LEAGUES, txt, SOFA_LEAGUE_MATCH | 90, 158, 175, 309, 410, 1008, 1014, 1026, 1036, 1038 | open |
| 135 | `parts/04-data-sources/03-espn-league-aliases.js` 🔒 | 57 | getEspnLeagueSlug, bbEspnNormTag, bbEspnEventMatchesLeague, ESPN_LEAGUE_SLUGS, _k, ESPN_LEAGUE_ALIASES, want, L and 4 more | 90, 117, 154, 157, 173, 262, 267, 308, 372, 410 | open |
| 136 | `parts/04-data-sources/04-default-massacre-fetch-context-02.js` | 48 | defaultMassacreFetchContext, bbResultKey, g_massacreFetchContext, TRACKED_PICKS_LIMIT, TRACKER_ARCHIVED_LIMIT, TRACKER_SETTLED_VISIBLE_MS, BB_TRACKER_STALE_ANSWERED_MS, BB_RESULT_SEEN and 2 more | 13, 90, 120, 133, 263, 324, 498, 517, 532, 637 | open |
| 137 | `parts/04-data-sources/04-default-massacre-fetch-context.js` | 87 | bbSchedCacheEntry, bbSchedCacheStore, defaultInjuryMeta, _schedCache, BB_SCHED_CACHE_TTL_MS, hit, _summaryCache, _fixtureCache and 11 more | 14, 114, 120, 224, 227, 324, 498, 532, 582, 1000 | open |
| 138 | `parts/04-data-sources/05-read-box-stat.js` | 62 | _parseMadeAttempted, _readBoxStat, s, m, n, keys, read, pair and 4 more | 271, 373, 374, 441 | open |
| 139 | `parts/04-data-sources/06-espn-reconstruct-period-boxscores-from-plays-02.js` | 101 | eventId, scoreValue, worth, c, scoringMismatches, totals, official, keys and 1 more | 140, 141, 147, 162, 212, 217, 220, 221, 346, 360 | open |
| 140 | `parts/04-data-sources/06-espn-reconstruct-period-boxscores-from-plays-03.js` | 61 | periodMap, makeSide, addCounters, makeItem, key, h1Team, h1Opp, h2Team and 1 more | 139, 141, 162, 291, 394, 489, 491, 535, 793, 1101 | open |
| 141 | `parts/04-data-sources/06-espn-reconstruct-period-boxscores-from-plays.js` 🔒 | 101 | bbEspnReconstructPeriodBoxscoresFromPlays, o, result, plays, teamId, opponentId, regPeriods, regulationMinutes and 24 more | 139, 140, 147, 160, 162, 269, 451, 643, 646, 697 | open |
| 142 | `parts/04-data-sources/07-build-compact-fetch-status-02.js` | 39 | setManualSource, normalizeId, matchesTeam, s, bare, tMatch, groups, tid and 4 more | 120, 137, 149, 151, 152, 162, 175, 398, 416, 532 | open |
| 143 | `parts/04-data-sources/07-build-compact-fetch-status.js` | 96 | cacheSet, escapeHtml, safeText, normalizeTeamName, bbNormalizeTeamNameText, normalizeDashes, readVal, extractFirstHalf and 21 more | 122, 205, 223, 226, 263, 269, 416, 417, 498, 532 | open |
| 144 | `parts/04-data-sources/08-p3-resolve-competition-id-02.js` | 93 | bbWeightedWindow, bbCombineRecentWindows, avg, weightedRecentAverage, bbArithmeticMean, bbRecencyWeightedMean, bbP3ResolveCompetitionId, selected and 22 more | 130, 145, 327, 345, 348, 369, 382, 399, 441, 487 | open |
| 145 | `parts/04-data-sources/08-p3-resolve-competition-id.js` | 71 | parseGames, bbModelCompetitionId, bbModelSeasonId, bbRecencyBlendLambdaFor, bbLastWindowMode, bbL5RecencyBlendMean, el, raw and 15 more | 14, 90, 144, 329, 332, 345, 347, 352, 442, 823 | open |
| 146 | `parts/04-data-sources/09-get-current-competition-identity.js` | 61 | bbCoerceSeasonType, bbSeasonTypeLabel, getCurrentCompetitionIdentity, bbCompetitionClass, n, root, meta, raw and 10 more | 14, 90, 112, 130, 147, 295, 346, 375, 388, 481 | open |
| 147 | `parts/04-data-sources/10-bb-h2h-verify-incrowd-euro-feed.js` | 57 | bbH2HVerifyIncrowdEuroFeedScope, bbH2HVerifyKblOfficialFeedScope, normalized, meta, expectedCode, source, season, eventId and 5 more | 146, 184, 194, 201, 202, 332, 359, 384, 388, 1096 | open |
| 148 | `parts/04-data-sources/11-fetch-t.js` 🔒 | 91 | bbSpListQuality, bbSpListStore, bbSpEventStore, bbFetchT, _timeoutError, _timedBodyReader, BB_SP_EVENT_CACHE_MAX, _keys and 8 more | 9, 10, 12, 149, 150, 152, 209, 244, 292, 297 | open |
| 149 | `parts/04-data-sources/12-rd-proxy-fetch-net-02.js` 🔒 | 101 | bbRdDirectBlocked, _bbRdProxyFetchNet, proxyFetchCacheTtlMs, proxyFetchDirectLabel, fetchJson, t, err, fetchLabel and 13 more | 12, 142, 148, 150, 151, 152, 263, 441, 591, 636 | open |
| 150 | `parts/04-data-sources/12-rd-proxy-fetch-net-03.js` | 101 | timeoutError, _uCheck, _host, _allowedHost, _directLabel, _kblHeaders, _wc, _m and 5 more | 12, 133, 142, 148, 149, 151, 152, 263, 290, 944 | open |
| 151 | `parts/04-data-sources/12-rd-proxy-fetch-net-04.js` | 49 | workerData, _workerMsg, _directMsg, _finalErr | 12, 131, 142, 149, 150, 152, 901, 1085 | open |
| 152 | `parts/04-data-sources/12-rd-proxy-fetch-net.js` 🔒 | 64 | _proxyFetchCacheEvictIfNeeded, proxyFetch, bbRdCacheable, now, ttl, s, entries, overflow and 9 more | 113, 116, 117, 142, 148, 149, 150, 151, 155, 158 | open |
| 153 | `parts/04-data-sources/13-prime-from-worker-02.js` | 92 | placed, g, evs, h, ids, groups, bad, m and 7 more | 137, 143, 154, 267, 487, 727, 1060 | open |
| 154 | `parts/04-data-sources/13-prime-from-worker.js` 🔒 | 86 | bbEspnCompetitionIdentity, bbPackStampOf, bbPrimeFromWorker, slug, leagueId, stageRaw, stage, tournament and 20 more | 90, 112, 133, 135, 153, 155, 157, 172, 173, 267 | open |
| 155 | `parts/04-data-sources/14-pack-ingest-02.js` | 75 | bbPackNetGet, bbPairKey, bbPackIngest, bbPackGet, k, __bbPacks, __bbPackPair, t0 and 9 more | 152, 154, 156, 403, 416, 418, 939, 943, 944, 945 | open |
| 156 | `parts/04-data-sources/14-pack-ingest.js` | 93 | bbWorkerCaps, bbProbeWorker, bbWorkerReady, bbNetKey, bbNetPut, __bbCaps, BB_CAPS_MAX_AGE_MS, BB_CAPS_MAX_CONSECUTIVE_FAILURES and 7 more | 133, 155, 416, 744, 943, 944, 945 | open |
| 157 | `parts/04-data-sources/15-fetch-schedule-core-1-unique-all-02.js` | 90 | comp, done, _them, competitors, mine, opp, ps, raw and 28 more | 90, 135, 142, 158, 163, 165, 166, 168, 169, 396 | open |
| 158 | `parts/04-data-sources/15-fetch-schedule-core-1-unique-all.js` 🔒 | 101 | fetchScheduleCore, rules, _verifiedRegP, tId, _diag, gameRefs, currentSeason, summerRefs and 14 more | 12, 90, 112, 134, 137, 152, 157, 159, 160, 161 | open |
| 159 | `parts/04-data-sources/16-fetch-schedule-core-2-summarize-ref-02.js` | 101 | opp, _hh, lm, lo, _rp, _allM, _regM, _finalM and 27 more | 142, 143, 158, 160, 162, 181, 184, 374, 475, 1098 | open |
| 160 | `parts/04-data-sources/16-fetch-schedule-core-2-summarize-ref-03.js` | 83 | _regMins, _plays, _periodPbp | 84, 141, 143, 157, 158, 159, 162, 373, 475, 793 | open |
| 161 | `parts/04-data-sources/16-fetch-schedule-core-2-summarize-ref-04.js` | 29 |  | 158, 162, 793 | open |
| 162 | `parts/04-data-sources/16-fetch-schedule-core-2-summarize-ref.js` | 76 | _summarizeRef, ms, os, isHome, h1m, gotLS, qMine, qOpp and 21 more | 1, 12, 137, 139, 140, 142, 159, 160, 161, 436 | open |
| 163 | `parts/04-data-sources/17-fetch-schedule-core-3-map-summary-to-ledger-row-02.js` | 87 | _seasonBackfill, _newestRef, t, _sid, _inSeason, _examinedIds, _pending, _bBatch and 15 more | 157, 158, 162, 164, 165, 166, 168, 169, 263, 271 | open |
| 164 | `parts/04-data-sources/17-fetch-schedule-core-3-map-summary-to-ledger-row-03.js` | 82 | _historyDiagKey, _mapSummaryToLedgerRow, _homeVenue, _awayVenue, homeGameRows5, awayGameRows5, homeH1GameRows5, awayH1GameRows5 and 4 more | 90, 158, 163, 165, 166, 169, 265, 267, 353, 770 | open |
| 165 | `parts/04-data-sources/17-fetch-schedule-core-3-map-summary-to-ledger-row.js` | 70 | _needH1Complete, _needQComplete, _validFtGame, _hasH1Game, _hasQGame, _hasAlignedPeriodGame, _isCompleteGame, _allSummaries and 19 more | 157, 158, 162, 163, 164, 166, 168, 169, 290, 451 | open |
| 166 | `parts/04-data-sources/18-fetch-schedule-core-4-ft-ledger-aligned.js` | 45 | awayQRows5, h1Scored5Dates, _h1Aligned, _quartersAligned, _ftLedgerAligned, _periodLedgerAligned, _bbDiagEntry, g | 157, 158, 162, 163, 164, 165, 169, 170, 441 | open |
| 167 | `parts/04-data-sources/19-fetch-schedule-core-5-season-ledger-02.js` | 34 | rows, g | 158, 168, 770 | open |
| 168 | `parts/04-data-sources/19-fetch-schedule-core-5-season-ledger.js` | 83 | _seasonLedger, out, newest, t, sid, seasonRefs, examined, byEvent | 157, 158, 163, 165, 167, 169, 290, 361, 770, 898 | open |
| 169 | `parts/04-data-sources/20-fetch-schedule-core-6-order-check-02.js` | 101 |  | 157, 158, 162, 163, 164, 165, 166, 168, 192, 271 | open |
| 170 | `parts/04-data-sources/20-fetch-schedule-core-6-order-check-03.js` | 39 |  | 146, 157, 158, 166 | open |
| 171 | `parts/04-data-sources/20-fetch-schedule-core-6-order-check.js` | 56 | _bbOrderCheck, prevMs, t, _purgeSchedPrefix, _purgeUrlPrefix | 137, 142, 158, 939, 1082 | open |
| 172 | `parts/04-data-sources/21-fetch-h2h-core-02.js` | 101 | _bbStRaw, _bbSt, competitors, rawDate, gameTs, refs, _h2hAsOf, _fmH and 22 more | 130, 137, 143, 146, 152, 154, 173, 175, 201, 403 | open |
| 173 | `parts/04-data-sources/21-fetch-h2h-core-03.js` | 94 | bbNCAANormalizeName, renderInjuryBox, _extraAH2H, _otEvidenceH2H, gapA, _wentToOTH2H, h1A, h1B and 14 more | 130, 135, 143, 146, 147, 154, 172, 175, 179, 384 | open |
| 174 | `parts/04-data-sources/21-fetch-h2h-core-04.js` | 22 | getEuroleagueSeasonCodes, now, y, month, primaryYear, meta, prefix, oldestSeasonYear and 1 more | 113, 188, 190, 191, 200, 207, 311, 368, 372 | open |
| 175 | `parts/04-data-sources/21-fetch-h2h-core.js` 🔒 | 101 | fetchH2HCore, rules, _verifiedRegP, tA, tB, currentSeason, lookbackYears, HARD_MIN_TS and 27 more | 112, 134, 137, 142, 146, 152, 172, 173, 263, 716 | open |
| 176 | `parts/04-data-sources/22-incrowd-game-to-espn-competition-02.js` | 97 | bbRegCore, bbH2HRegScore, bbPeriodPoints, F, q, n, periods, v and 7 more | 147, 177, 179, 181, 183, 194, 201, 217, 221, 259 | open |
| 177 | `parts/04-data-sources/22-incrowd-game-to-espn-competition-03.js` 🔒 | 58 | bbQuarterH1, euroleagueQuartersToLinescores, bbLiveQuarter, bbLiveFeedClock, bbFeedGameOver, q, n, a and 6 more | 176, 178, 194, 201, 208, 217, 221, 259, 353, 864 | open |
| 178 | `parts/04-data-sources/22-incrowd-game-to-espn-competition-04.js` | 65 | incrowdGameToEspnCompetition, matchIncrowdGameByEventId, _some, home, away, _hsRaw, _asRaw, _hsN and 13 more | 177, 179, 188, 189, 191, 208 | open |
| 179 | `parts/04-data-sources/22-incrowd-game-to-espn-competition.js` 🔒 | 97 | euroleagueGamesUrl, euroleagueClubsUrl, bbH2HHasInvalidSettlementStatus, euroleagueGameSides, euroleagueStatus, euroleagueGameIsPlayed, euroleagueGameIsUpcoming, euroleagueGameIsLive and 21 more | 173, 176, 178, 181, 188, 189, 191, 200, 205, 207 | open |
| 180 | `parts/04-data-sources/23-euro-extract-game-stats-02.js` 🔒 | 75 | bbEuroLeagueStatsMap, bbEuroSideCode, bbEuroSideName, norm, sources, flat, same, get and 20 more | 181, 183, 198, 802 | open |
| 181 | `parts/04-data-sources/23-euro-extract-game-stats-03.js` 🔒 | 100 | bbEuroExtractGameStats, bbEuroOvertimeStatus, bbEuroBoxscoreCacheKey, two, some, local, road, stats and 28 more | 159, 162, 176, 179, 180, 182, 185, 186, 187, 198 | open |
| 182 | `parts/04-data-sources/23-euro-extract-game-stats-04.js` 🔒 | 48 | bbEuroPersistentBoxscoreCache, bbEuroBoxscoreIsGame, bbEuroReadCachedGameBoxscore, BB_EURO_BOXSCORE_CACHE_MAX, map, raw, obj, v and 10 more | 162, 181, 184, 185, 186, 187, 191, 201, 211, 354 | open |
| 183 | `parts/04-data-sources/23-euro-extract-game-stats.js` 🔒 | 91 | normalizeApiLiveEuroGame, fetchApiLiveEuroSeasonGames, bbEuroStatNumber, bbEuroFlattenStats, scoreOf, withOvertime, q, out and 12 more | 152, 176, 179, 180, 191, 353, 358, 361, 1100 | open |
| 184 | `parts/04-data-sources/24-euro-apply-history-boxscore-02.js` 🔒 | 77 | bbEuroApplyHistoryBoxscore, overtime, homeCode, hInputs, hm, euroCompetitionId, euroFeedScope, euroPaceCompetitionId and 3 more | 84, 147, 159, 182, 185, 186, 191, 201, 211, 384 | open |
| 185 | `parts/04-data-sources/24-euro-apply-history-boxscore-03.js` 🔒 | 101 | bbEuroRefreshCurrentAdvancedRows, bbEuroScheduleHistoryBoxscores, root, id, data, changed, targetPools, code and 11 more | 14, 162, 181, 182, 184, 186, 187, 192, 307, 730 | open |
| 186 | `parts/04-data-sources/24-euro-apply-history-boxscore-04.js` 🔒 | 75 | bbEuroAttachHistoryBoxscores, games, root, cutoff, byId, id, dt, hc and 7 more | 14, 17, 147, 162, 179, 181, 182, 184, 185, 327 | open |
| 187 | `parts/04-data-sources/24-euro-apply-history-boxscore.js` 🔒 | 78 | bbEuroPersistGameBoxscore, bbEuroFetchGameBoxscore, map, rows, obj, key, cache, hit and 11 more | 152, 162, 181, 182, 185, 191, 290 | open |
| 188 | `parts/04-data-sources/25-poll-incrowd-euro-live-for-league-02.js` | 96 | pollIncrowdEuroLiveForLeague, didChange, games, g, comp, completed, _liveMeta, period and 7 more | 174, 178, 179, 189, 191, 245, 601, 624, 626, 627 | open |
| 189 | `parts/04-data-sources/25-poll-incrowd-euro-live-for-league-03.js` 🔒 | 81 | fetchIncrowdEuroCompetitionForEvent, fetchEuroleagueSeasonGames, fetchEuroleagueClubs, g0, g, code, comp, maxAgeMs and 9 more | 113, 117, 152, 173, 178, 179, 188, 190, 191, 200 | open |
| 190 | `parts/04-data-sources/25-poll-incrowd-euro-live-for-league-04.js` 🔒 | 73 | loadEuroleagueGamesForStats, meta, competition, codes, report, _isDefinitiveFeedError, loadOne, _gateRelevant and 10 more | 174, 189, 194, 207, 263, 311, 1054 | open |
| 191 | `parts/04-data-sources/25-poll-incrowd-euro-live-for-league.js` | 64 | findIncrowdEuroGameByEventId, enrichIncrowdGameWithLiveHeader, bbLiveScoreOf, eid, maxAgeMs, _rdSeason, hit, _rdLive and 8 more | 147, 152, 174, 178, 179, 181, 182, 183, 188, 189 | open |
| 192 | `parts/04-data-sources/26-build-euroleague-team-stats-1-played-02.js` | 97 | h1AllowedDates, eventIds, overallGameRows, paceAuditRows, _feedCompetitionCode, _feedScopeKey, _paceProvider, qSc and 2 more | 147, 162, 169, 185, 194, 196, 372, 730, 1095 | open |
| 193 | `parts/04-data-sources/26-build-euroleague-team-stats-1-played-03.js` | 36 | h1GameRows | 194 | open |
| 194 | `parts/04-data-sources/26-build-euroleague-team-stats-1-played.js` | 101 | buildEuroleagueTeamStats, tCode, _regUnverifiedCount, _qn, _allUnique, played, hc, ac and 35 more | 14, 147, 176, 177, 179, 190, 192, 193, 195, 327 | open |
| 195 | `parts/04-data-sources/27-build-euroleague-team-stats-2-overall-game-rows5-02.js` | 82 | qGameRows5, _mapEuroVenueRow, _homeVenue, _awayVenue, homeGameRows5, awayGameRows5, homeH1GameRows5, awayH1GameRows5 and 3 more | 194 | open |
| 196 | `parts/04-data-sources/27-build-euroleague-team-stats-2-overall-game-rows5-03.js` | 82 | awayQGameRows5 | 192, 194 | open |
| 197 | `parts/04-data-sources/27-build-euroleague-team-stats-2-overall-game-rows5.js` | 79 | scored5, allowed5, scoredDates5, allowedDates5, eventIds5, overallGameRows5, h1Scored5, h1Allowed5 and 3 more | 194 | open |
| 198 | `parts/04-data-sources/28-load-fixtures-euroleague-02.js` 🔒 | 90 | _euroNormName, bbEuroNameTokens, bbEuroAliasMatch, _euroSideIdentityNodes, _euroSideNames, _euroCollectClubEntries, stop, aa and 20 more | 180, 181, 199, 201, 207, 365, 534, 652, 922, 994 | open |
| 199 | `parts/04-data-sources/28-load-fixtures-euroleague-03.js` 🔒 | 55 | euroleagueCodeMatchesName, resolveEuroleagueTeamCode, BB_EURO_TEAM_MARKS, c, n, entries, names, parts and 9 more | 198, 200, 207, 277 | open |
| 200 | `parts/04-data-sources/28-load-fixtures-euroleague-04.js` 🔒 | 81 | bbFixtureFailMsg, loadFixturesEuroleague, m, sel, targetLocalKey, meta, games, _primaryErr and 12 more | 137, 174, 179, 189, 191, 199, 220, 245, 309, 498 | open |
| 201 | `parts/04-data-sources/28-load-fixtures-euroleague.js` 🔒 | 67 | bbEuroGameSideCode, buildEuroleagueH2H, nodes, raw, tA, tB, minTs, _euFeedIds and 18 more | 147, 172, 173, 176, 177, 179, 384, 388, 435, 447 | open |
| 202 | `parts/04-data-sources/29-euro-build-target-fixture-meta.js` 🔒 | 68 | bbEuroBuildTargetFixtureMeta, bbEuroGiveFeedIdentity, ds, ev, eventId, meta, probe, scope and 4 more | 130, 147, 179, 191, 201, 204, 207, 245, 267, 327 | open |
| 203 | `parts/04-data-sources/30-fetch-euroleague-core-02.js` | 101 | _fillSide, _write, _set, el, _euroBoxscoreAudit, aStats, bStats, _l5A and 2 more | 14, 86, 129, 137, 162, 186, 194, 207, 366, 498 | open |
| 204 | `parts/04-data-sources/30-fetch-euroleague-core-03.js` | 101 | tag, h2hGames, _h2hRes, _gateRelevantFailedSeasons, _euroH2hIncomplete, lastMs, eventMs, __bbAutoH2H | 14, 137, 143, 201, 202, 207, 250, 385, 441, 473 | open |
| 205 | `parts/04-data-sources/30-fetch-euroleague-core-04.js` | 101 | rawDays, lastMs, eventMs, _euroTargetMeta, _euroTargetIdentity, _euroTargetVerified, _bindEuroSide, sideData and 8 more | 14, 137, 143, 179, 201, 207, 269, 369, 379, 472 | open |
| 206 | `parts/04-data-sources/30-fetch-euroleague-core-05.js` | 8 | _failLabel | 143, 207, 372, 1100 | open |
| 207 | `parts/04-data-sources/30-fetch-euroleague-core.js` 🔒 | 101 | fetchEuroleagueCore, _fetchGen, _fetchLeague, _nameA, _nameB, _stillValid, curLeague, curA and 33 more | 14, 137, 143, 179, 198, 199, 203, 204, 205, 263 | open |
| 208 | `parts/04-data-sources/31-kbl-game-to-espn-competition-02.js` | 88 | kblApplyDetailScoreStatus, kblGameToEspnCompetition, g, tr, homeTr, awayTr, total, sideQs and 20 more | 177, 178, 179, 211, 212, 218, 219, 353, 441, 1095 | open |
| 209 | `parts/04-data-sources/31-kbl-game-to-espn-competition-03.js` 🔒 | 89 | kblProxyGet, fetchKblTeams, fetchKblTeamMap, fetchKblMatchList, fetchKblTodayList, url, cacheKey, hit and 13 more | 113, 148, 152, 210, 211, 212, 218, 219, 220, 221 | open |
| 210 | `parts/04-data-sources/31-kbl-game-to-espn-competition-04.js` 🔒 | 48 | fetchKblMatchDetail, id, maxAgeMs, cacheKey, hit, data, _g, tc and 2 more | 209, 211, 212, 218, 219, 441, 1100 | open |
| 211 | `parts/04-data-sources/31-kbl-game-to-espn-competition.js` | 91 | kblTruthy, kblYmd, kblGameToIso, kblGameIsPlayed, kblGameIsLive, kblGameIsUpcoming, kblTeamDisplayName, bbKblSeasonFromDate and 22 more | 172, 179, 208, 209, 210, 212, 217, 218, 219, 220 | open |
| 212 | `parts/04-data-sources/32-enrich-kbl-games-with-details.js` 🔒 | 73 | kblIsDomesticRegular, loadKblGamesForStats, bbStillMissing, enrichKblGamesWithDetails, cat, teamMap, now, from and 14 more | 84, 139, 172, 208, 209, 210, 211, 217, 220, 224 | open |
| 213 | `parts/04-data-sources/33-build-kbl-team-stats-02.js` | 93 | h1Allowed, h1ScoredDates, h1AllowedDates, eventIds, overallGameRows, qSc, qGames, h1GameRows and 5 more |  | open |
| 214 | `parts/04-data-sources/33-build-kbl-team-stats-03.js` | 95 | overallGameRows5, h1Scored5, h1Allowed5, h1ScoredDates5, h1AllowedDates5, h1GameRows5, qGameRows5 |  | open |
| 215 | `parts/04-data-sources/33-build-kbl-team-stats-04.js` | 77 | _mapKblVenueRow, _homeVenue, _awayVenue, homeGameRows5, awayGameRows5, homeH1GameRows5, awayH1GameRows5, homeH2GameRows5 and 3 more |  | open |
| 216 | `parts/04-data-sources/33-build-kbl-team-stats-05.js` | 41 |  |  | open |
| 217 | `parts/04-data-sources/33-build-kbl-team-stats.js` | 101 | buildKblTeamStats, tCode, _regUnverifiedCount, _allUnique, played, hc, ac, isHome and 35 more | 139, 147, 172, 176, 177, 179, 211, 212, 224, 227 | open |
| 218 | `parts/04-data-sources/34-build-kbl-h2h-02.js` 🔒 | 67 | findKblGameByEventId, fetchKblCompetitionForEvent, eid, maxAgeMs, _rdTodayP, teamMap, _rdToday, today and 9 more | 117, 208, 209, 210, 211, 219, 441, 709, 881 | open |
| 219 | `parts/04-data-sources/34-build-kbl-h2h-03.js` | 88 | pollKblLiveForLeague, didChange, _rdTodayP, teamMap, todayRows, todayById, raw, norm and 12 more | 191, 208, 209, 210, 211, 218, 245, 601, 624, 626 | open |
| 220 | `parts/04-data-sources/34-build-kbl-h2h-04.js` 🔒 | 88 | loadFixturesKbl, sel, targetLocalKey, teamMap, rows, todayKey, _rangeRows, y and 14 more | 1, 11, 16, 137, 139, 179, 209, 211, 309, 498 | open |
| 221 | `parts/04-data-sources/34-build-kbl-h2h.js` | 86 | buildKblH2H, bbMeetingFailed, resolveKblTeamCode, tA, tB, _kblFeedIds, _kblSelectedIds, _kblOut and 20 more | 139, 147, 172, 176, 177, 179, 201, 209, 277, 384 | open |
| 222 | `parts/04-data-sources/35-fetch-kbl-core-02.js` | 101 | h2hGames, _h2hRes, _kblEventDate, _kblRest, lastMs, eventMs, rawDays, _kblSide and 6 more | 14, 137, 143, 221, 385, 441, 472, 497, 498, 1093 | open |
| 223 | `parts/04-data-sources/35-fetch-kbl-core-03.js` | 23 | compactFetchStatus, statusClass, _last5Issues | 143, 224, 369, 379, 412, 1100 | open |
| 224 | `parts/04-data-sources/35-fetch-kbl-core.js` 🔒 | 101 | fetchKblCore, _fillSide, _fetchGen, _fetchLeague, _nameA, _nameB, _stillValid, curLeague and 20 more | 14, 86, 129, 137, 143, 209, 212, 263, 472, 498 | open |
| 225 | `parts/04-data-sources/36-fetch-sportradar-core-02.js` | 101 | h2hGames, _srH2hIncomplete, _h2hRes, _kblEventDate, _kblRest, lastMs, eventMs, rawDays and 8 more | 14, 143, 259, 385, 410, 441, 472, 497, 511, 1093 | open |
| 226 | `parts/04-data-sources/36-fetch-sportradar-core-03.js` | 64 | bGameCount, _resolvedHistoryCutoff, _historyCutoff, _nowEnd, _verifiedHistoryCount, rows, sideData, expectedComp and 11 more | 14, 137, 143, 147, 227, 244, 327, 369, 379, 412 | open |
| 227 | `parts/04-data-sources/36-fetch-sportradar-core.js` 🔒 | 101 | fetchSportradarCore, _fillSide, _fetchGen, _fetchLeague, _nameA, _nameB, _stillValid, curLeague and 17 more | 14, 86, 90, 129, 137, 143, 217, 248, 263, 498 | open |
| 228 | `parts/04-data-sources/37-sr-leagues-1-international-u20-central-american-and-caribbean-02.js` | 101 |  | 231 | open |
| 229 | `parts/04-data-sources/37-sr-leagues-1-international-u20-central-american-and-caribbean-03.js` | 101 |  | 231 | open |
| 230 | `parts/04-data-sources/37-sr-leagues-1-international-u20-central-american-and-caribbean-04.js` | 35 |  | 231 | open |
| 231 | `parts/04-data-sources/37-sr-leagues-1-international-u20-central-american-and-caribbean.js` | 101 | SR_LEAGUES | 128, 227, 228, 229, 230, 232, 233, 234, 235, 372 | open |
| 232 | `parts/04-data-sources/38-sr-leagues-2-usa-ncaa-division-i-national-championship-02.js` | 101 |  | 231 | open |
| 233 | `parts/04-data-sources/38-sr-leagues-2-usa-ncaa-division-i-national-championship-03.js` | 101 |  | 231 | open |
| 234 | `parts/04-data-sources/38-sr-leagues-2-usa-ncaa-division-i-national-championship-04.js` | 37 |  | 231 | open |
| 235 | `parts/04-data-sources/38-sr-leagues-2-usa-ncaa-division-i-national-championship.js` | 101 |  | 231 | open |
| 236 | `parts/04-data-sources/39-sr-leagues-3-taipei-tpbl-02.js` | 101 |  | 231 | open |
| 237 | `parts/04-data-sources/39-sr-leagues-3-taipei-tpbl-03.js` | 101 |  | 231 | open |
| 238 | `parts/04-data-sources/39-sr-leagues-3-taipei-tpbl-04.js` | 34 |  | 231 | open |
| 239 | `parts/04-data-sources/39-sr-leagues-3-taipei-tpbl.js` | 101 |  | 231 | open |
| 240 | `parts/04-data-sources/40-sr-match-to-espn-competition-02.js` 🔒 | 101 | srMatchToEspnCompetition, _srGetOnce, key, hit, p, clear, st, res and 38 more | 241, 242, 247, 374, 441, 608, 669, 770, 882, 956 | open |
| 241 | `parts/04-data-sources/40-sr-match-to-espn-competition-03.js` | 47 | side, t, srHasPeriods | 240, 242, 353, 441, 1045 | open |
| 242 | `parts/04-data-sources/40-sr-match-to-espn-competition-04.js` 🔒 | 89 | srPeriodsFromCard, fetchSportradarCompetitionForEvent, pollSportradarLiveForLeague, isSportradarAutoFetchLeague, id, r, d, m and 12 more | 90, 117, 191, 231, 240, 241, 627, 713, 881, 1087 | open |
| 243 | `parts/04-data-sources/40-sr-match-to-espn-competition-05.js` 🔒 | 22 | srRegPeriodsForUtid, __srRegPeriodsCache, u, out, seen | 231, 245, 247, 416, 608 | open |
| 244 | `parts/04-data-sources/40-sr-match-to-espn-competition.js` 🔒 | 57 | srGet, _srCache, hit, _srParse, d, _srAttempt, ctrl, t and 3 more | 5, 148, 226, 416, 517 | open |
| 245 | `parts/04-data-sources/41-sr-normalize-match-02.js` 🔒 | 101 | bbFixtureVenueMeta, bbApplyFixtureVenueMeta, srNormalizeMatch, src, venue, valueText, venueObject, address and 34 more | 5, 20, 130, 188, 200, 202, 246, 247, 256, 260 | open |
| 246 | `parts/04-data-sources/41-sr-normalize-match-03.js` 🔒 | 47 | srSeasonIds, id, key, spec | 90, 231, 245, 250, 311, 353 | open |
| 247 | `parts/04-data-sources/41-sr-normalize-match.js` 🔒 | 92 | srRegisteredUtidForSeason, srMatchStatusText, srIsCompletedMatchPayload, key, sid, spec, uts, ut and 17 more | 90, 231, 240, 243, 245, 307, 770, 864, 956, 1034 | open |
| 248 | `parts/04-data-sources/42-sr-season-matches-02.js` 🔒 | 99 | srResolveTeam, srNegCacheActive, srPeriodsLoad, srPeriodsSave, srDiagNote, srNoResultsDiagnosis, srSideHas4, raw and 17 more | 12, 227, 249, 250, 251, 252, 253, 256, 277, 1235 | open |
| 249 | `parts/04-data-sources/42-sr-season-matches-03.js` 🔒 | 85 | srQuartersFromPeriods, srSetQuarterDetail, srSideRegulationPeriodsVerified, srGameRegulationPeriodsVerified, h, p, regH, oH and 6 more | 248, 252, 353, 441, 956, 1097 | open |
| 250 | `parts/04-data-sources/42-sr-season-matches.js` 🔒 | 101 | srSeasonMatches, o, minValidRows, maxSeasonRequests, out, allIds, preferred, selectedIds and 18 more | 204, 245, 246, 248, 253, 254, 256, 257, 258, 451 | open |
| 251 | `parts/04-data-sources/43-sr-enrich-quarters-02.js` | 19 |  | 212, 248 | open |
| 252 | `parts/04-data-sources/43-sr-enrich-quarters.js` 🔒 | 101 | srEnrichQuarters, worker, stats, A, played, want, isA, takeA and 8 more | 212, 248, 249, 253, 254, 353, 608 | open |
| 253 | `parts/04-data-sources/44-sr-load-games-for-stats-02.js` | 101 | _h2hMissing, _untilVs, games, _srVenueNeed, _valid, need, side, counts and 6 more | 12, 90, 231, 248, 250, 252, 254, 255, 256, 269 | open |
| 254 | `parts/04-data-sources/44-sr-load-games-for-stats-03.js` | 101 | _utToKey, _xl, _h2hExtra, _isPairGame, u, _k, _bad, side and 12 more | 245, 248, 250, 252, 253, 256, 257, 259, 310, 451 | open |
| 255 | `parts/04-data-sources/44-sr-load-games-for-stats-04.js` | 8 |  | 253, 256, 451 | open |
| 256 | `parts/04-data-sources/44-sr-load-games-for-stats.js` 🔒 | 101 | srLoadGamesForStats, _requestedKey, spec, uts, _sameComp, fx, idA, idB and 27 more | 90, 227, 231, 245, 248, 250, 253, 254, 255, 353 | open |
| 257 | `parts/04-data-sources/45-sr-build-h2h-02.js` 🔒 | 72 | srPrefetchFormForEvents, result, _cov, _srFormPrefetch, key, seen, list, ts and 4 more | 147, 201, 221, 250, 254, 259, 388, 447, 451 | open |
| 258 | `parts/04-data-sources/45-sr-build-h2h-03.js` 🔒 | 56 | loadFixturesSportradar, sel, targetLocalKey, games, _srInc, events, next, opt | 137, 200, 245, 250, 309, 451, 498, 499, 638, 1100 | open |
| 259 | `parts/04-data-sources/45-sr-build-h2h.js` 🔒 | 101 | srBuildH2H, tA, empty, coverage, _pool, _ex, _seen, _srFeedIds and 15 more | 90, 147, 176, 177, 201, 225, 231, 250, 257, 384 | open |
| 260 | `parts/04-data-sources/46-load-fixtures-espn-02.js` | 82 | bbLabelEligible, _noteOpt, comp, competitors, _saidHome, home, away, homeName and 12 more | 130, 137, 146, 154, 200, 245, 261, 262, 309, 437 | open |
| 261 | `parts/04-data-sources/46-load-fixtures-espn-03.js` | 22 | bbLabelCapture, root, map, all | 120, 121, 122, 260 | open |
| 262 | `parts/04-data-sources/46-load-fixtures-espn.js` 🔒 | 101 | bbEspnScoreboardUrl, loadFixturesESPN, urlBase, key, isNcaaMen, qs, sel, leagueSlug and 21 more | 89, 90, 117, 135, 137, 143, 152, 260, 309, 498 | open |
| 263 | `parts/04-data-sources/47-fetch-espn-core.js` 🔒 | 97 | fetchESPN, fetchESPN_CORE, league, teamAName, teamBName, marketFields, _lineFixtureOpt, _marketLineKey and 12 more | 14, 15, 136, 143, 207, 224, 227, 264, 324, 1093 | open |
| 264 | `parts/04-data-sources/48-persist-l5-window-espn.js` 🔒 | 91 | bbPersistL5WindowESPN, fetchESPNCore, result, store, rowById, games, _expectedWindowIds, write and 12 more | 137, 147, 245, 263, 265, 266, 267, 268, 269, 428 | open |
| 265 | `parts/04-data-sources/49-fetch-espn-core-1-h2h-early-p-02.js` | 88 | compSet, c, messages, __bbL5Verified, bbLast5FetchReport | 14, 86, 129, 137, 143, 147, 164, 264, 267, 498 | open |
| 266 | `parts/04-data-sources/49-fetch-espn-core-1-h2h-early-p-03.js` | 80 | aTag, _aTagNone, bTag, _bTagNone, h2hGames, _h2hRes, leagueAvgFallback, aAvg and 2 more | 79, 137, 142, 143, 147, 264, 267, 271, 369, 385 | open |
| 267 | `parts/04-data-sources/49-fetch-espn-core-1-h2h-early-p.js` | 95 | isNcaa, isNcaaW, _nA, _nB, leagueSlug, espnBase, teamAId, _autoMetaLocal and 20 more | 90, 112, 114, 154, 264, 265, 266, 268, 295, 326 | open |
| 268 | `parts/04-data-sources/50-fetch-espn-core-2-app-state-context-data.js` | 98 | lastMs, _autoRd, eventMs, rawDays | 14, 130, 137, 146, 147, 245, 264, 267, 329, 441 | open |
| 269 | `parts/04-data-sources/51-fetch-espn-core-3-bind-p3-side-identity.js` | 100 | _bindP3SideIdentity, rows, rowTeamIds, rowCompetitionIds, identity, selectedId, uniqueRowTeam, _otherTeam and 10 more | 1, 14, 86, 137, 141, 143, 173, 181, 194, 264 | open |
| 270 | `parts/04-data-sources/52-tm-backfill-game-scores-02.js` | 52 | bbTmScoreFromCompetition, bbTmBackfillCandidates, g_bbTmBackfillController, comps, home, away, val, sH and 10 more | 90, 271, 272, 536, 608, 652, 693, 695, 700, 1180 | open |
| 271 | `parts/04-data-sources/52-tm-backfill-game-scores-03.js` | 73 | bbTmBackfillGameScores, o, now, joined, abortJoinedBackfill, controller, outerSignal, relayAbort and 8 more | 117, 138, 163, 169, 264, 270, 272, 273, 536, 1087 | open |
| 272 | `parts/04-data-sources/52-tm-backfill-game-scores-04.js` | 52 | bbTmRawTrackedPicks, gs, live, st | 14, 90, 270, 271, 273, 290, 536, 619, 745 | open |
| 273 | `parts/04-data-sources/52-tm-backfill-game-scores.js` | 101 | bbTmExtractGames, bbTmAllTrackedPicks, byEvent, lg, keyA, keyB, id, g and 15 more | 14, 90, 271, 272, 536, 595, 740, 745, 767, 956 | open |
| 274 | `parts/04-data-sources/53-ctx-carry-pack.js` | 62 | scrollResultsIntoViewNow, bbCtxCarryPack, bbCtxCarryUnpack, target, pool, mark, out, walk and 5 more | 548, 580, 1006 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 275 | `parts/05-games-and-lines/01-last5-fixture-series.js` | 92 | bbLast5FixtureSeries, bbLast5LastOwnHalfRows, root, periods, quarterMarket, take, value, q and 11 more | 14, 327, 330, 608, 719 | open |
| 276 | `parts/05-games-and-lines/02-sporty-phrases.js` | 101 | bbStoreIndex, bbNormTeam, bbNameScore, s, games, raw, reg, idx and 8 more | 277, 278, 342, 358, 362, 452, 453, 584, 631, 1069 | open |
| 277 | `parts/05-games-and-lines/03-sporty-match-event-02.js` 🔒 | 98 | bbSportyDice, bbSportyCover, bbSportyNameScore2, bbStrictTeamNameMatch, m, g, h, tot and 15 more | 88, 116, 181, 199, 221, 248, 276, 278, 290, 1235 | open |
| 278 | `parts/05-games-and-lines/03-sporty-match-event-03.js` 🔒 | 101 | bbGameSides, bbSportyLeagueBoost, bbSportyMatchEvent, wrongLeagueGender, scoreAll, d, tn, lab and 31 more | 130, 277, 279, 301, 302, 311, 312, 322, 325, 1235 | open |
| 279 | `parts/05-games-and-lines/03-sporty-match-event-04.js` | 33 | need, scored, r | 278 | open |
| 280 | `parts/05-games-and-lines/03-sporty-match-event.js` | 59 | BB_SPORTY_SPONSOR | 277 | open |
| 281 | `parts/05-games-and-lines/04-sporty-main-line-02.js` 🔒 | 96 | bbCanonSpec, bbSportySidePrices, bbSportyIsEstimatedMarket, bbSportyMainLine, out, arr, explicitActive, side and 13 more | 269, 282, 283, 286, 305, 315, 317, 319, 320, 441 | open |
| 282 | `parts/05-games-and-lines/04-sporty-main-line-03.js` 🔒 | 80 | bbSportyPickLine, bbPickSide, bbSportyFieldAllowedForLeague, list, mt, _enabledOnly, _ladder, pr and 5 more | 90, 281, 283, 287, 289, 319, 321, 491, 770, 918 | open |
| 283 | `parts/05-games-and-lines/04-sporty-main-line.js` 🔒 | 92 | bbSportyOutcomePrices, bbSportyOutcomeIds, bbSportyOutcomeSide, out, arr, candidates, explicitActive, label and 5 more | 281, 282, 287, 441, 714, 1052, 1055 | open |
| 284 | `parts/05-games-and-lines/05-sporty-desc-match-02.js` 🔒 | 57 | bbSportyDescMatch, bbSportyIsExplicitFtHandicapLabel, d, dqTeam, hasHome, hasAway, _dq, _mq and 5 more | 286, 287, 289, 342, 956 | open |
| 285 | `parts/05-games-and-lines/05-sporty-desc-match-03.js` 🔒 | 71 | bbSportyParseHandicapSpecifier, raw, parts, aliases, found, malformed, eq, bare and 4 more | 181, 286, 317, 806, 822, 875, 903, 975, 1055, 1083 | open |
| 286 | `parts/05-games-and-lines/05-sporty-desc-match-04.js` 🔒 | 80 | bbSportyHandicapLadder, bbHalfLine, bbHcpFixture, bbHcpWholeNote, bbSportyPartSpecifier, bbHcpListNote, bbHcpOwnLine, out and 14 more | 281, 284, 285, 288, 291, 293, 314, 317, 515, 919 | open |
| 287 | `parts/05-games-and-lines/05-sporty-desc-match.js` 🔒 | 58 | bbSportyResetFieldPlaceholders, bbSportyNameIn, bbSportyQxTeamish, el, BB_SPORTY_QX_IDS, BB_SPORTY_KINDS, BB_SPORTY_ALT_IDS, n and 2 more | 282, 283, 284, 289, 292 | open |
| 288 | `parts/05-games-and-lines/06-sporty-resolve-handicap-line-02.js` 🔒 | 67 | bbSportyResolveHandicapLine, bbSportyH2Plausible, _allHcp, _openHcp, candidates, _m, _hw, c0 and 2 more | 286, 289, 290, 291, 315, 319, 1054 | open |
| 289 | `parts/05-games-and-lines/06-sporty-resolve-handicap-line-03.js` 🔒 | 74 | bbSportyResolveField, bbSportyParseEvent, kind, desired, candidates, qn, q236, tag and 11 more | 282, 284, 287, 288, 320, 325, 918, 919, 1072 | open |
| 290 | `parts/05-games-and-lines/06-sporty-resolve-handicap-line-04.js` 🔒 | 87 | bbSportyQxSanity, bbSportyEngineSidesReversed, bbSportySwapTeamField, bbSportySwapParsedTeamFields, skipped, avg, _h2e, e and 11 more | 86, 150, 154, 158, 163, 165, 168, 169, 277, 320 | open |
| 291 | `parts/05-games-and-lines/06-sporty-resolve-handicap-line.js` 🔒 | 50 | bbSportyHcpWholeToHalf, el, n, half, hl, x, __bbTypedWhole | 140, 286, 288, 314 | open |
| 292 | `parts/05-games-and-lines/07-sporty-flatten-events.js` 🔒 | 82 | bbSportyCompactOutcomes, bbTodayTomorrow, bbYounger, bbSportyFlattenEvents, arr, t, now, _bbSpListCache and 9 more | 15, 130, 148, 278, 287, 301, 303, 305, 311, 1032 | open |
| 293 | `parts/05-games-and-lines/08-parse-market-range-meta-02.js` | 83 | parseMarketRangeMeta, raw, normalizedRaw, normalizeLine, rangeMatch, a, b, reversed and 8 more | 143, 286, 294, 476, 477, 479, 482, 483, 551, 652 | open |
| 294 | `parts/05-games-and-lines/08-parse-market-range-meta.js` | 81 | openSection, closeSection, lockSection, unlockSection, accordionOpen, lockFrom, parseMarketLine, applySmartLineToPick and 5 more | 15, 120, 293, 313, 324, 473, 498, 540, 542, 582 | open |
| 295 | `parts/05-games-and-lines/09-get-current-fixture-meta.js` | 76 | bbAutoMetaOfNow, getCurrentFixtureMeta, m, both, typed, fixtureSelect, selectedOpt, allOpts and 19 more | 129, 130, 137, 146, 157, 172, 267, 336, 384, 790 | open |
| 296 | `parts/05-games-and-lines/10-get-line-move-against-side.js` | 91 | rememberMarketLine, getLineMoveAgainstSide, mk, eventId, key, prev, firstSeenLine, entry and 9 more | 90, 131, 295, 441, 482, 483, 495, 551, 586, 1095 | open |
| 297 | `parts/05-games-and-lines/11-sporty-json-02.js` 🔒 | 101 | bbSportyJson, _url, _isMarketRoute, _routeKind, _callSite, tries, _quiet, lastErr and 16 more | 12, 148, 290, 298, 299, 323, 591, 636, 1054 | open |
| 298 | `parts/05-games-and-lines/11-sporty-json-03.js` | 31 |  | 12, 297, 299, 305, 378, 1054 | open |
| 299 | `parts/05-games-and-lines/11-sporty-json.js` 🔒 | 94 | bbSportyFindPayload, bbSportyResponseDiagnostic, bbLinesLog, bbSportyEventFlags, bbSportySelectionSnapshot, bbSportySelectionStillCurrent, bbSportyTimingStart, bbSportyTimingFinish and 17 more | 12, 297, 298, 300, 303, 304, 305, 311, 389, 545 | open |
| 300 | `parts/05-games-and-lines/12-sporty-get-list-02.js` 🔒 | 54 | bbSportyGetListFast, bbIsWomensCompetitionLabel, seen, eventId, result, s, BB_WOMEN_ALLOWED_KEYS | 148, 278, 299, 301, 303, 451, 635, 770, 1029 | open |
| 301 | `parts/05-games-and-lines/12-sporty-get-list-03.js` 🔒 | 101 | bbWomensLeagueAllowed, bbSportyLookup, k, base, pairs, _srId, _fs, _stopLeague and 13 more | 5, 147, 278, 292, 300, 302, 303, 312, 325, 378 | open |
| 302 | `parts/05-games-and-lines/12-sporty-get-list-04.js` | 18 | result | 269, 278, 290, 301, 305, 451 | open |
| 303 | `parts/05-games-and-lines/12-sporty-get-list.js` 🔒 | 101 | bbSportyGetList, _earlyHit, _joined, _mine, startedAt, ahead, askPage, js and 8 more | 292, 299, 300, 301, 309, 310, 323, 547, 580, 770 | open |
| 304 | `parts/05-games-and-lines/13-sporty-fetch-event-02.js` 🔒 | 97 | bbSportyPrefetchSlate, mine, sel, ids, c, _left, base, runChunk and 9 more | 5, 15, 148, 290, 299, 307 | open |
| 305 | `parts/05-games-and-lines/13-sporty-fetch-event-03.js` 🔒 | 102 | bbSportyFetchEvent, base, eventKey, _fresh, cached, _order, envelope, _evFlags and 12 more | 5, 12, 148, 269, 278, 281, 292, 298, 299, 302 | open |
| 306 | `parts/05-games-and-lines/13-sporty-fetch-event-04.js` | 6 |  |  | open |
| 307 | `parts/05-games-and-lines/13-sporty-fetch-event.js` 🔒 | 54 | bbSportyLiveCheckEvent, bbSlatePrefetchBudget, bbSportySlateIds, _bbSpLiveCheckCache, BB_SP_LIVE_CHECK_TTL, eventKey, key, hit and 10 more | 12, 179, 185, 186, 247, 269, 292, 304, 547, 1054 | open |
| 308 | `parts/05-games-and-lines/14-fetch-nba-summer-game-refs-via.js` 🔒 | 78 | fetchNbaSummerGameRefsViaScoreboard, tId, _thisYear, _scanYear, startDate, endDate, dateKeys, _summerBatchSize and 19 more | 130, 135, 137, 142, 152, 158, 175, 201, 359, 396 | open |
| 309 | `parts/05-games-and-lines/15-append-book-fixtures-02.js` 🔒 | 54 | loadFixtures, myToken, league, toolbar, sel, isAbs, offset, absoluteDateKey | 89, 200, 220, 258, 262, 310, 498, 1008, 1036, 1137 | open |
| 310 | `parts/05-games-and-lines/15-append-book-fixtures.js` 🔒 | 96 | bbFixtureLeagueIsNonNormal, bbAppendBookFixtures, BB_FIXTURE_NON_NORMAL_RE, BB_FIXTURE_NON_NORMAL_LEAGUES, k, o | 5, 89, 90, 130, 137, 154, 254, 309, 498, 1235 | open |
| 311 | `parts/05-games-and-lines/16-auto-resolve-sporty-event-02.js` 🔒 | 101 | bbWarmStatsFeeds, bbAutoResolveSportyEvent, league, route, now, st, warmKey, meta and 18 more | 1, 12, 121, 174, 189, 278, 292, 299, 312, 325 | open |
| 312 | `parts/05-games-and-lines/16-auto-resolve-sporty-event-03.js` | 48 | m, res, v, r | 12, 278, 301, 305, 311 | open |
| 313 | `parts/05-games-and-lines/16-auto-resolve-sporty-event.js` 🔒 | 79 | bbVisibleWipe, bbAfterBlank, bbAutoLinesStatus, root, el, t, gen, raf and 7 more | 120, 121, 143, 294, 311, 322, 323, 324, 325, 1093 | open |
| 314 | `parts/05-games-and-lines/17-apply-main-lines-02.js` | 95 | bbBufferSimTrial, bbApplyOwnHandicapLine, bbApplyOwnWouLine, bbApplyMainLines, sim, t, v, line and 7 more | 286, 291, 317, 441, 442, 443, 452, 466, 493, 995 | open |
| 315 | `parts/05-games-and-lines/17-apply-main-lines-03.js` | 116 | bbCanonMarketId, bbBufferLadderOf, bbHcpPrices, bbPricePass, bbSportyMarketStop, bbPriceStop, bbWouWords, bbWouBook and 23 more | 88, 278, 281, 288, 316, 317, 320, 810, 1020, 1052 | open |
| 316 | `parts/05-games-and-lines/17-apply-main-lines-04.js` | 63 | bbWouPrice, bbReceiptBook, bbReceiptScope, bbMakePriceReceipt, bbSameBetPrice, bbAttachMissingReceipt, none, m and 7 more | 278, 315, 441, 603, 677, 919, 920, 1241, 1248 | open |
| 317 | `parts/05-games-and-lines/17-apply-main-lines.js` 🔒 | 100 | bbAutoHandicapFallback, bbAutoInventory, bbAutoFieldShown, bbWholeLineOver, bbBufferStashRecord, cands, spec, d and 15 more | 281, 285, 286, 314, 315, 319, 320, 321, 322, 473 | open |
| 318 | `parts/05-games-and-lines/17b-extra-prices.js` | 36 | bbLoadExtraPrices, bbShadowPrice, BB_EXTRA_PRICE_TTL, BB_EXTRA_MARKETS, id, mine, keys, none and 8 more | 5, 278, 323, 517, 624, 1241, 1248 | open |
| 319 | `parts/05-games-and-lines/18-auto-apply-event-02.js` | 43 | it, line, hv, hc, fb, lineA, labels, el | 278, 281, 282, 288, 315, 317 | open |
| 320 | `parts/05-games-and-lines/18-auto-apply-event.js` 🔒 | 108 | bbAutoApplyEvent, out, data, quoteFetchedAt, quoteAgeKnown, quoteAgeMs, _isSnap, put and 15 more | 84, 278, 281, 289, 290, 305, 315, 317, 518, 1192 | open |
| 321 | `parts/05-games-and-lines/19-auto-parse-diag.js` 🔒 | 65 | bbAutoMissingLabels, bbAutoNotInFeed, bbAutoParseDiag, bbAutoLinesShowTag, L, need, rows, ms and 1 more | 282, 317, 322, 325, 473, 714, 1001, 1055 | open |
| 322 | `parts/05-games-and-lines/20-auto-fetch-lines-02.js` | 101 | notInFeed, evId, tried, worthRetry, topUp, res2, d2, ok2 and 6 more | 278, 290, 305, 313, 317, 320, 321, 325, 614, 923 | open |
| 323 | `parts/05-games-and-lines/20-auto-fetch-lines-03.js` 🔒 | 55 | onFixtureSelect, timer, timeout, select, opt | 1, 3, 8, 9, 11, 12, 15, 152, 189, 313 | open |
| 324 | `parts/05-games-and-lines/20-auto-fetch-lines-04.js` | 64 | pickFixture, bbSettleFetchAlerts, fxOpt, own, _prevDash, _pFlds, el, _fastP and 9 more | 14, 114, 136, 137, 143, 263, 313, 498, 1002, 1087 | open |
| 325 | `parts/05-games-and-lines/20-auto-fetch-lines.js` 🔒 | 101 | bbLinesNote, bbAutoFetchLines, c, fs, opt, gen, engA, startMs and 17 more | 278, 289, 290, 301, 305, 310, 311, 313, 320, 321 | open |
| 326 | `parts/05-games-and-lines/21-resolve-auto-fetch-event-meta.js` 🔒 | 66 | resolveAutoFetchEventMeta, queryDates, payloadResults, payloads, _refKnown, _refMs, f, v and 13 more | 130, 146, 152, 154, 262, 267, 295, 428, 498, 648 | open |
| 327 | `parts/05-games-and-lines/22-get-fixture-side-role.js` | 92 | showRunError, avgOrNaN, getFixtureSideRole, bbSideWord, bbParseEventTimeMs, bbEventStrictlyBeforeCutoff, normalizeAsOfCutoff, bbResolvePredictionCutoffMs and 18 more | 143, 186, 194, 226, 364, 403, 404, 406, 438, 487 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 328 | `parts/06-form-and-meetings/01-last5-h2h-team-ids-02.js` | 66 | bbLast5RegulationRows, bbLast5FtSeries, root, side, rows, max, none, cutoffMs and 4 more | 14, 327, 330, 445, 719 | open |
| 329 | `parts/06-form-and-meetings/01-last5-h2h-team-ids.js` | 97 | bbLast5H2HFromMs, bbLast5H2HTeamIds, bbLast5PrerequisiteReason, league, pair, root, expectedSport, teamA and 25 more | 14, 23, 24, 90, 137, 145, 146, 147, 365, 445 | open |
| 330 | `parts/06-form-and-meetings/02-last5-series.js` | 63 | bbLast5TeamTotalSeries, bbLast5Series, cut, ar, rows, S, teamA | 275, 328, 329, 334, 445 | open |
| 331 | `parts/06-form-and-meetings/03-last5-h2h-02.js` | 46 | _qaTeam, _aH2, _qa, a | 332, 441 | open |
| 332 | `parts/06-form-and-meetings/03-last5-h2h.js` | 87 | bbH2HGateRowCompetitionVerified, bbH2HPossible, bbLast5H2H, rawLeague, rawCurrent, league, current, ids and 17 more | 14, 23, 90, 147, 327, 331, 334, 336, 384, 445 | open |
| 333 | `parts/06-form-and-meetings/04-last5-h2h-margins-02.js` | 37 | bbLast5EvaluateMargin, txt, roleA, line, info | 327, 451, 485 | open |
| 334 | `parts/06-form-and-meetings/04-last5-h2h-margins.js` | 87 | bbLast5FormSeries, bbLast5H2HMargins, S, out, fb, have, alt, cut and 10 more | 14, 23, 147, 327, 329, 330, 332, 336, 384, 445 | open |
| 335 | `parts/06-form-and-meetings/05-last5-h2h-qualification.js` | 46 | bbLast5H2HQualification, rows, values, n, c, hits, decided, requiredHits | 445, 450, 451, 584 | open |
| 336 | `parts/06-form-and-meetings/06-bb-h2h-final-evaluate-02.js` | 68 | bbH2HCurrentFixtureEventIds, bbH2HFinalMeetings, bbH2HFinalManual, data, fixture, current, auto, given and 13 more | 14, 147, 295, 327, 329, 332, 334, 337, 340, 384 | open |
| 337 | `parts/06-form-and-meetings/06-bb-h2h-final-evaluate-03.js` | 75 | bbH2HFinalObservations, bbH2HFinalPickTeam, meetings, totalKey, e, ft, ok, dated and 5 more | 290, 327, 336, 338, 339, 340, 451 | open |
| 338 | `parts/06-form-and-meetings/06-bb-h2h-final-evaluate-04.js` | 97 | bbH2HFinalEvaluate, mk, res, isTotal, txt, team, lineSrc, S and 4 more | 290, 337, 340, 378, 441, 445, 451, 584 | open |
| 339 | `parts/06-form-and-meetings/06-bb-h2h-final-evaluate-05.js` | 66 | bbFormFinalCheck, bbH2HFinalGate, mk, team, dir, tot, wt, cur and 7 more | 337, 340, 378, 406, 441, 445, 450, 473, 479, 540 | open |
| 340 | `parts/06-form-and-meetings/06-bb-h2h-final-evaluate.js` | 65 | bbH2HFinalFin, bbH2HFinalQ4, bbH2HFinalFT, bbH2HFinalRowValue, BB_H2H_FINAL, isA, ftQ, a2 and 2 more | 23, 336, 337, 338, 339, 356, 441 | open |
| 341 | `parts/06-form-and-meetings/07-build-opponent-period-context-02.js` | 81 | bbOpponentPreviousSeasonKey, bucket, totalRecords, m, ut, curT, best, rows and 1 more | 342, 343, 890 | open |
| 342 | `parts/06-form-and-meetings/07-build-opponent-period-context-03.js` | 99 | bbOpponentAdjustedPeriodValue, raw, base, market, fixtureId, row, bucket, id and 26 more | 1, 276, 284, 341, 343, 348, 349, 483 | open |
| 343 | `parts/06-form-and-meetings/07-build-opponent-period-context.js` | 87 | bbBuildOpponentPeriodContext, seasonKeyOf, addTeam, ctx, keys, seenByMarket, pack, rec and 6 more | 327, 341, 342, 346, 352, 362, 453, 793, 890 | open |
| 344 | `parts/06-form-and-meetings/08-qx-league-sample-02.js` | 93 | bbQxTeamGames, bbQxLeagueSample, id, r, g, _requestedLimit, _lim, keys and 10 more | 327, 346, 352, 364, 453, 719 | open |
| 345 | `parts/06-form-and-meetings/08-qx-league-sample-03.js` | 44 | bbQxShares, bbQxTeamShape, s, rows, value, out, teamShare | 144, 145, 352 | open |
| 346 | `parts/06-form-and-meetings/08-qx-league-sample.js` | 91 | bbQxIsKey, bbQxName, bbQxRec4, bbQxGame, bbQxCurrentCompetitionIdentity, bbQxSameComp, BB_QX, l and 11 more | 14, 130, 139, 146, 343, 344, 349, 352, 364, 1003 | open |
| 347 | `parts/06-form-and-meetings/09-qx-team-scoring-shape-02.js` | 91 | bbQxRng, bbQxSeedOf, bbQxSummarise, q1Sd, q1Avg, a, t, h and 6 more | 145, 348, 351, 441, 457, 459, 961 | open |
| 348 | `parts/06-form-and-meetings/09-qx-team-scoring-shape.js` | 85 | bbQxTeamScoringShape, valid, own, allowed, home, rowAdjusted, period, ownAdj and 12 more | 144, 342, 347, 349, 350, 352 | open |
| 349 | `parts/06-form-and-meetings/10-qx-model-02.js` | 89 | seen, rec, t, _qxLineageAValid, _qxLineageBValid, _qxOffA, _mk, _w and 14 more | 147, 327, 342, 346, 348, 350, 352, 378, 725, 770 | open |
| 350 | `parts/06-form-and-meetings/10-qx-model-03.js` | 101 | _p1MaxRel, _p1QuarterTotals, _p1QuarterSum, _qxAppliedCounts, _qxAdjustmentActuallyApplied, zvecs, ftParams, sdG | 348, 349, 352, 442, 729, 1105 | open |
| 351 | `parts/06-form-and-meetings/10-qx-model-04.js` | 64 | ot, ftRef, Gc, seed, rng, hqRaw, qRaw, gauss and 7 more | 23, 347, 352, 353, 441, 542 | open |
| 352 | `parts/06-form-and-meetings/10-qx-model.js` | 101 | bbQxModel, res, G, cutoffMs, teamAProj, idx, idA, _qxHaveIds and 16 more | 14, 145, 344, 345, 349, 350, 351, 555, 556, 561 | open |
| 353 | `parts/06-form-and-meetings/11-qx-store-save-02.js` | 54 | bbQxQuartersFromCompetition, bbQxTake, comps, home, lsH, quarters, parseScore, raw and 8 more | 1, 21, 164, 176, 177, 179, 354, 355, 360, 698 | open |
| 354 | `parts/06-form-and-meetings/11-qx-store-save-03.js` | 86 | bbQxStoreLoad, bbQxFlushSoon, durableRaw, localRaw, parseStore, __m, v, last and 6 more | 7, 21, 88, 182, 353, 355, 360, 361, 362, 620 | open |
| 355 | `parts/06-form-and-meetings/11-qx-store-save-04.js` | 72 | bbQxStoreSave, keys, durableOk, ds, kept | 7, 21, 182, 353, 354, 360, 652, 819, 1095, 1113 | open |
| 356 | `parts/06-form-and-meetings/11-qx-store-save.js` | 78 | bbQxLineSanity, bbQxThreshold, bbSingleQuarterThreshold, bbQxActualFromQuarters, bbQxQuartersFromLinescores, ot, ft, avgQ and 9 more | 23, 82, 332, 340, 353, 364, 441, 460, 474, 501 | open |
| 357 | `parts/06-form-and-meetings/12-qx-reg-only-record-02.js` | 45 | bbQxPeriods, q, basePairs, twoHalves, otValues, primary, ov, laterPresent and 2 more | 181, 353, 361, 441 | open |
| 358 | `parts/06-form-and-meetings/12-qx-reg-only-record.js` | 96 | bbQxSeasonOf, bbQxQ4, bbQxRegOnlyRecord, d, seasonYear, q, out, n and 22 more | 88, 130, 183, 194, 217, 276, 353, 359, 360, 361 | open |
| 359 | `parts/06-form-and-meetings/13-qx-ingest-rows-02.js` | 79 | ms, t, hc, provider, normalizedIngestLeague, srSpecForIngest, srUtidForIngest, competition and 15 more | 90, 147, 172, 179, 212, 231, 308, 358, 360, 384 | open |
| 360 | `parts/06-form-and-meetings/13-qx-ingest-rows-03.js` | 88 | bbQxIngestEspnGame, _n, activeLeagueNow, activeLeagueNorm, ingestLeagueNorm, persisted, mk, __bbQxActiveNamespace and 1 more | 90, 139, 146, 147, 159, 353, 355, 359, 361, 365 | open |
| 361 | `parts/06-form-and-meetings/13-qx-ingest-rows.js` | 97 | bbQxIngestRows, ledger, reject, st, H, formatKey, hAllP, hf and 16 more | 130, 168, 183, 189, 212, 224, 253, 354, 357, 360 | open |
| 362 | `parts/06-form-and-meetings/14-qx-index-build.js` | 67 | bbQxIndexBuild, bbQxIndex, bbQxNorm, base, r, namespace, baseFixtureKey, raw and 6 more | 7, 24, 90, 231, 276, 343, 352, 354, 358, 364 | open |
| 363 | `parts/06-form-and-meetings/15-qx-team-ids-02.js` | 58 | scanAll, chooseHit, allNS, _o, cut, hits, a, scoped and 2 more | 88, 365 | open |
| 364 | `parts/06-form-and-meetings/15-qx-team-ids-03.js` | 78 | bbQxTrapSample, bbUnifiedSimForecastErrorInput, cutoffMs, ids, idx, _tgs, _pv, key and 8 more | 14, 147, 327, 329, 344, 346, 356, 362, 365, 381 | open |
| 365 | `parts/06-form-and-meetings/15-qx-team-ids.js` | 98 | bbQxTeamIds, fullId, canonicalName, namesMatch, checkedRawId, findName, addNS, rawA and 23 more | 24, 89, 90, 137, 147, 198, 242, 329, 360, 363 | open |
| 366 | `parts/06-form-and-meetings/16-persist-provider-l5-window-02.js` | 69 | bbPersistProviderL5Window, result, _provSeason, _fxSource, sel, winIds, rowById, winRows and 5 more | 203, 224, 227, 264, 271, 295, 353, 368, 378, 428 | open |
| 367 | `parts/06-form-and-meetings/16-persist-provider-l5-window-03.js` | 68 | bbProviderL5SideState, bbWriteProviderL5VerifiedState, _rowById, _compSet, row, c, _fxMetaL5p, __bbL5Verified and 1 more | 203, 224, 227, 271, 295 | open |
| 368 | `parts/06-form-and-meetings/16-persist-provider-l5-window.js` | 84 | bbStrictL5Window, bbProviderSeasonId, bbStrictL5FromProviderRows, REQUIRED, _bbSeen10, list, _id, meta and 10 more | 163, 174, 211, 295, 366, 378, 428, 535, 552, 641 | open |
| 369 | `parts/06-form-and-meetings/17-show-games-used.js` | 59 | bbRestZone, bbL5State, bbL5Note, bbShowGamesUsed, getFixtureTournamentId, bbPickFirstNonEmptyArray, v, s and 12 more | 14, 137, 143, 144, 146, 175, 201, 205, 439, 472 | open |
| 370 | `parts/06-form-and-meetings/18-period-collapse-02.js` | 22 | low | 371, 822, 956 | open |
| 371 | `parts/06-form-and-meetings/18-period-collapse.js` | 101 | bbPeriodCollapse, fin, wilsonLow, p, out, list, PERIOD_MK, byEvent and 12 more | 370, 441, 888 | open |
| 372 | `parts/06-form-and-meetings/19-resolve-history-provider.js` | 65 | bbResolveHistoryProvider, isEspnAutoFetchLeague, getIncrowdEuroCompetition, k, slug | 25, 89, 90, 114, 122, 135, 147, 174, 192, 231 | open |
| 373 | `parts/06-form-and-meetings/20-extract-team-box-stat-map-from-02.js` 🔒 | 56 | bbEspnOvertimePositivelyVerified, bbMergeMissingPaceComponents, vm, sm, out, specs, filled, current and 1 more | 138, 143, 159, 160, 1097 | open |
| 374 | `parts/06-form-and-meetings/20-extract-team-box-stat-map-from.js` | 98 | _extractTeamBoxStatMap, _extractTeamBoxStatMapFromPlayers, sMap, v, myPlayers, block, keys, find and 24 more | 138, 142, 159, 240, 271, 472, 516, 544, 547, 713 | open |
| 375 | `parts/06-form-and-meetings/21-bb-h2h-evidence-02.js` | 44 | filterSeriesForCurrentCompetition, tags, current, out, same, t, tagId, tagType and 2 more | 130, 146, 441, 481, 719 | open |
| 376 | `parts/06-form-and-meetings/21-bb-h2h-evidence.js` | 85 | bbH2HEvidence, bbSampleStats, P, L, series, one, num, typed and 14 more | 336, 392, 401, 441, 474, 482, 483, 719, 1095 | open |
| 377 | `parts/06-form-and-meetings/22-apply-l5-completeness-gate-02.js` | 11 | note | 479 | open |
| 378 | `parts/06-form-and-meetings/22-apply-l5-completeness-gate.js` | 100 | bbT3Bounds, bbApplyL5CompletenessGate, L, _doc, _countOf, el, parts, n and 21 more | 1, 14, 90, 137, 147, 169, 250, 269, 295, 428 | open |
| 379 | `parts/06-form-and-meetings/23-validate-last5-series-inputs.js` | 88 | last5SeriesFieldIds, countLast5Values, validateLast5SeriesInputs, bbNoDataResultsHtml, applyLast5SeriesAlert, bindLast5SeriesGuards, ids, LAST5_MAX_GAMES and 14 more | 15, 17, 119, 143, 203, 205, 223, 226, 269, 550 | open |
| 380 | `parts/06-form-and-meetings/24-p3-select-validated-history-02.js` | 90 | selectedTeamId, hasProviderOrCanonical, providerSet, currentEventId, fm, byId, alignedRecordCount, isPeriodMarket and 4 more | 205, 269, 295, 327, 381, 382, 389, 441, 799, 857 | open |
| 381 | `parts/06-form-and-meetings/24-p3-select-validated-history-03.js` | 51 | bbP3HistoryProvenance, sig, conflictCount, uniqueValidatedCount, selected, out | 269, 364, 380, 382, 491, 503, 506, 549, 799, 857 | open |
| 382 | `parts/06-form-and-meetings/24-p3-select-validated-history.js` | 85 | bbP3ResolveTeamId, bbP3SameEventTime, bbP3RowsForSeries, bbP3SelectValidatedHistory, sideData, candidates, valid, rows and 22 more | 14, 137, 144, 327, 380, 381, 399, 400, 403, 491 | open |
| 383 | `parts/06-form-and-meetings/25-bb-h2h-target-pair-02.js` | 9 | bbH2HVerifyEventCompetition, a, sel | 147, 173, 201, 221, 250, 259, 332, 384, 388 | open |
| 384 | `parts/06-form-and-meetings/25-bb-h2h-target-pair.js` | 97 | bbH2HCleanId, bbH2HExactTeamPair, bbH2HTargetPair, bbH2HSeenTwin, bbH2HCanonicalGameFingerprint, bbH2HEventCompetitionId, bbH2HSelectedCompetitionIds, t and 20 more | 130, 147, 173, 201, 332, 334, 336, 388, 404, 406 | open |
| 385 | `parts/06-form-and-meetings/26-select-auto-h2h-window-02.js` | 92 | bbH2HStatusMessage, bbJoinH2HNotes, bbApplyAutoH2HToBoxes, decision, _activeSelect, _activeLeague, _isNCAA, bad and 11 more | 14, 23, 146, 204, 222, 225, 250, 386, 388, 451 | open |
| 386 | `parts/06-form-and-meetings/26-select-auto-h2h-window-03.js` | 100 | takeSelectedH2H, pairs, A, _xr, ft, tag, h1, h1Note and 11 more | 14, 201, 385, 388, 441, 446, 447, 473, 562, 608 | open |
| 387 | `parts/06-form-and-meetings/26-select-auto-h2h-window-04.js` | 50 | bbPreAdjustmentPair, bbPreAdjustmentForMarket, bbH2HRampShare, a, hw, tilt, pa, pb and 6 more | 23, 392, 441, 501, 504, 570, 721 | open |
| 388 | `parts/06-form-and-meetings/26-select-auto-h2h-window.js` | 97 | bbH2HAttachSelectedIds, h2hCompetitionKey, selectAutoH2HWindow, poolFrom, meanN, cid, feedScope, kblScope and 33 more | 130, 146, 147, 201, 221, 257, 384, 385, 445, 665 | open |
| 389 | `parts/06-form-and-meetings/27-get-period-advanced-series-02.js` | 101 | getPeriodAdvancedSeries, mk, supported, side, overall, root, fixture, targetCompetitionId and 29 more | 14, 137, 145, 147, 176, 259, 390, 391, 535, 1096 | open |
| 390 | `parts/06-form-and-meetings/27-get-period-advanced-series-03.js` | 100 | rej, no, rowCompetitionId, rowSeasonId, eventId, eventKey, date, audit and 6 more | 84, 327, 389, 393, 410, 441, 730, 1095, 1096 | open |
| 391 | `parts/06-form-and-meetings/27-get-period-advanced-series-04.js` | 41 | selected, selectedFeatures, sources, featureSources, featureKeys | 327, 389, 393, 535, 609, 719, 725, 729 | open |
| 392 | `parts/06-form-and-meetings/27-get-period-advanced-series.js` | 79 | bbFormulaInputs, bbTeamPoints, bbH2HWeightInputs, getH2HWeight, getCombinedOffDefVolatilityRatio, getSampleTier, finiteCount, num and 35 more | 405, 406, 474, 501, 503, 504, 506, 508, 509, 535 | open |
| 393 | `parts/06-form-and-meetings/28-compute-pace-adjusted-matchup-projection-02.js` | 100 | prior, uniquePaces, recentPacePer48, pacePer48, ranges, minimumPacePer48, maximumPacePer48, baseExpectedPossessions and 20 more | 390, 391, 394, 395, 475, 506, 509, 1095, 1096, 1098 | open |
| 394 | `parts/06-form-and-meetings/28-compute-pace-adjusted-matchup-projection-03.js` | 60 | selectedFeatureLength, getLineSanityBands, ids, _lk, cfg, eb, sanityMin, sanityMax | 79, 90, 93, 140, 147, 364, 393, 395, 441, 489 | open |
| 395 | `parts/06-form-and-meetings/28-compute-pace-adjusted-matchup-projection.js` | 92 | bbComputePaceAdjustedMatchupProjection, BB_P2_PERIOD_OBSERVATION_MAX_RATING_PER100, clean, _seriesAligned, n, ids, aO, bO and 18 more | 393, 394, 441, 503, 506, 509, 535, 719, 1095, 1104 | open |
| 396 | `parts/06-form-and-meetings/29-select-ncaa-season-pool.js` | 52 | isGameOnOrAfter2022, bbSchedWhy, bbSelectNcaaSeasonPool, ts, d, x, lk, scope and 5 more | 12, 90, 146, 157, 158, 194, 201, 217, 221, 265 | open |
| 397 | `parts/06-form-and-meetings/30-ensure-h2h-loaded-02.js` | 41 | bbEnsureH2HLoaded, val, league, lk, slug, idA, base, gen and 2 more | 14, 89, 90, 135, 137, 142, 242, 250, 385, 398 | open |
| 398 | `parts/06-form-and-meetings/30-ensure-h2h-loaded.js` 🔒 | 65 | bbPurgeH2HCaches, bbFetchH2HWithRetry, tA, schedPrefix, urlPrefix, m, games, clean | 137, 142, 175, 263, 267, 397, 451, 939, 1054, 1082 | open |
| 399 | `parts/06-form-and-meetings/31-p3-select-canonical-ledger-series-02.js` | 72 | bbP3SelectCanonicalLedgerSeries, rows, teamId, competitionId, cutoff, mk, key, currentMeta and 17 more | 144, 295, 327, 382, 400, 441, 491, 1096 | open |
| 400 | `parts/06-form-and-meetings/31-p3-select-canonical-ledger-series-03.js` 🔒 | 81 | bbP3HistoryProviderAllowed, getFetchedSeries, getManualSeries, getManualAllowedSeries, bbCleanManualSeries, getManualSeries_RAW, p, source and 15 more | 14, 144, 269, 382, 399, 401, 403, 481, 506, 535 | open |
| 401 | `parts/06-form-and-meetings/31-p3-select-canonical-ledger-series-04.js` | 87 | getManualAllowedSeries_RAW, getH2HSeries, getPredictionClass, humanizeNoPlayReason, root, prefix, key, manual and 11 more | 14, 23, 295, 313, 376, 400, 402, 403, 404, 538 | open |
| 402 | `parts/06-form-and-meetings/31-p3-select-canonical-ledger-series-05.js` | 60 | getDisplayedEdgeThreshold, bbWhyPickFormH2HFactor, propagated, league, base, signedEdge, eff, _mkLower and 13 more | 334, 364, 401, 406, 441, 489, 534, 538, 584, 719 | open |
| 403 | `parts/06-form-and-meetings/31-p3-select-canonical-ledger-series.js` | 76 | filterEventsAsOf, resolvePredictionAsOf, bbTagsForSeries, cutoff, ban, currentEventId, fm, evId and 9 more | 1, 14, 130, 131, 154, 172, 327, 382, 445, 491 | open |
| 404 | `parts/06-form-and-meetings/32-get-massacre-h2h-series-02.js` | 97 | getMassacreH2HSeries, _h2hRoot, _h2hLeagueRaw, _h2hLeagueKey, games, selected, _h2hAsOf, _h2hCutoff and 17 more | 14, 90, 130, 145, 147, 327, 329, 384, 405, 406 | open |
| 405 | `parts/06-form-and-meetings/32-get-massacre-h2h-series-03.js` | 77 | _ck, h2hSampleWindow, rawA, rawB, decayWeights, _h2hOrient, isTeamA, _regPeriodsH2H and 17 more | 23, 147, 201, 327, 384, 392, 404, 406, 441, 447 | open |
| 406 | `parts/06-form-and-meetings/32-get-massacre-h2h-series.js` | 96 | bbH2HTemporalDecayProfile, bbValidatedH2HFallback, BB_H2H_TIME_DECAY_HALF_LIFE_DAYS, ref, weights, ms, valid, ctx and 11 more | 23, 84, 144, 327, 384, 392, 404, 405, 445, 823 | open |
| 407 | `parts/06-form-and-meetings/33-ncaa-second-half-series-for-side-02.js` | 77 | bbH2InputsHaveText, bbH2Take, bbNCAASecondHalfSeriesForSide, bbH2RowFits, el, most, root, sideData and 15 more | 14, 308, 327, 408, 409, 507, 508, 511, 584, 719 | open |
| 408 | `parts/06-form-and-meetings/33-ncaa-second-half-series-for-side-03.js` | 37 | bbRecentSecondHalfSeries, root, side, fixture, competitionId, seasonId, rows, take and 1 more | 14, 144, 327, 407, 409, 508, 584, 719 | open |
| 409 | `parts/06-form-and-meetings/33-ncaa-second-half-series-for-side.js` | 96 | bbH2ModelRows, bbH2ProjectionValues, bbH2RawValues, bbH2DisplayValues, bbH2PersistModelHistory, bbReadH2InputSeries, bbWriteH2InputSeries, bbClearSecondHalfInputSeries and 9 more | 265, 266, 407, 408, 441, 507, 508, 510, 511, 584 | open |
| 410 | `parts/06-form-and-meetings/34-ledger-feed-scope-matches-league.js` | 69 | bbLedgerCompetitionMatchesLeague, bbLedgerFeedScopeMatchesLeague, bbLedgerRowHasVerifiedCompetition, cid, key, rest, leaguePart, wantSlug and 16 more | 89, 90, 134, 135, 139, 147, 225, 231, 269, 372 | open |
| 411 | `parts/06-form-and-meetings/35-qx-fill-quarter-inputs-02.js` | 94 | bbQxReadSide, bbQxManualQuarterGames, bbQxSnapshotSeries, bbQxSetDirect, side, lists, metric, r and 9 more | 157, 352, 413, 497, 676, 699, 956 | open |
| 412 | `parts/06-form-and-meetings/35-qx-fill-quarter-inputs-03.js` | 52 | bbQxFillQuarterInputs, bindQxInputs, root, league, periods, prefix, own, allowed and 6 more | 14, 203, 205, 223, 226, 269, 413, 427, 511, 608 | open |
| 413 | `parts/06-form-and-meetings/35-qx-fill-quarter-inputs.js` | 53 | bbQxAllInputIds, bbQxEveryInputId, bbQxClearQuarterInputs, bbQxParseBox, BB_QX_INPUT_TEAMS, ids, p, el and 5 more | 207, 411, 412, 498 | open |
| 414 | `parts/06-form-and-meetings/36-regulation-only-02.js` | 92 | fieldMap, verifyRows, latest, adds, seenRows, sideNode, ftRows, latestFt and 4 more | 147, 269, 353, 415, 652, 725, 857, 1045 | open |
| 415 | `parts/06-form-and-meetings/36-regulation-only-03.js` | 52 | clearHistoryBeforeRetry, valuesOk, displayedManual, ftIdSet, eid, displayed, seenMissing, uniqueMissing and 3 more | 378, 414, 417, 419, 439, 465, 473, 809, 823, 857 | open |
| 416 | `parts/06-form-and-meetings/36-regulation-only-04.js` | 85 | surfaceIncompleteWarning, surfaceMissingNotice, clearMap, n, issues, prefix, status, labels and 9 more | 14, 137, 142, 143, 155, 156, 173, 181, 417, 418 | open |
| 417 | `parts/06-form-and-meetings/36-regulation-only-05.js` | 64 | isQuarter, pack, overall, originalFetchCore, wrappedFetchCore, args, gen, result and 6 more | 143, 157, 263, 378, 415, 416, 418, 419, 451, 699 | open |
| 418 | `parts/06-form-and-meetings/36-regulation-only-06.js` | 46 | secondError, __bbFreshHistoryRetry, __bbLastInputIntegrity, fetchESPN_CORE | 143, 147, 154, 155, 378, 416, 417, 419 | open |
| 419 | `parts/06-form-and-meetings/36-regulation-only.js` | 62 | installRegulationOnlyIntegrityLayer, requiredSeriesIds, inspectInputs, $, SCORE_METRICS, CORE_IDS, parseFive, raw and 16 more | 14, 147, 415, 417, 418, 608 | open |
| 420 | `parts/06-form-and-meetings/37-canonicalize-1-ms-of-02.js` | 100 | empty, sourceRows, providerRows, allLedgers, id, byId, candidates, given and 13 more | 421, 423, 424, 890 | open |
| 421 | `parts/06-form-and-meetings/37-canonicalize-1-ms-of-03.js` | 60 | rOpp, merged, extraDate, extraOpponent, q, oq, h1, oh1 and 10 more | 420, 422, 423, 890 | open |
| 422 | `parts/06-form-and-meetings/37-canonicalize-1-ms-of-04.js` | 48 | rowIsHome | 421, 423 | open |
| 423 | `parts/06-form-and-meetings/37-canonicalize-1-ms-of.js` | 61 | installBBStage10CanonicalHistory, canonicalize, safeInt, msOf, n, listRows, periods, teamId and 8 more | 1, 327, 420, 421, 422, 424, 425, 426, 427, 608 | open |
| 424 | `parts/06-form-and-meetings/38-canonicalize-2-output-02.js` | 78 | output | 1, 420, 423, 425, 426, 464, 580, 719, 1246, 1255 | open |
| 425 | `parts/06-form-and-meetings/38-canonicalize-2-output-03.js` | 28 |  | 147, 423, 424, 426, 770, 890, 1095 | open |
| 426 | `parts/06-form-and-meetings/38-canonicalize-2-output.js` | 94 | cutoffRaw, cutoff, _d, eligible, _settleMs, rows, pick, halfRows and 32 more | 14, 327, 423, 424, 425 | open |
| 427 | `parts/06-form-and-meetings/39-canonical-history-4-10-canonicalize-side.js` 🔒 | 59 | root, node, own, expected, normalized, p, write, el and 4 more | 14, 90, 137, 203, 263, 412, 423, 473, 491, 608 | open |
| 428 | `parts/06-form-and-meetings/40-hist-ledger-step3-02.js` | 99 | recordGames, getWindow, updateLabels, updateAll, BBLast5, bbUpdateSampleCountLabels | 145, 147, 245, 264, 265, 266, 326, 366, 378, 430 | open |
| 429 | `parts/06-form-and-meetings/40-hist-ledger-step3-03.js` | 15 | installStyle | 113, 644, 1095 | open |
| 430 | `parts/06-form-and-meetings/40-hist-ledger-step3.js` | 73 | emptyState, load, persist, slotKey, isFiniteMs, normalizeGame, playedMsOf, slot | 147, 245, 428 | open |

## 07. Injuries and rest days

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 431 | `parts/07-injuries-and-rest/01-rest-fatigue-02.js` | 83 | bbRestFatigue, fin, wilson, p, sideRest, m, a, picked and 19 more | 441, 888, 903 | open |
| 432 | `parts/07-injuries-and-rest/01-rest-fatigue-03.js` | 44 | push | 735, 770 | open |
| 433 | `parts/07-injuries-and-rest/01-rest-fatigue.js` | 48 | bbRestAndStart, sd, rows, valid, ft, s1 | 14, 441, 678, 770, 787 | open |
| 434 | `parts/07-injuries-and-rest/02-fetch-injury-meta-02.js` | 99 | isDTD, athlete, playerName, tag, inGames, share5, gamesText, ppg and 14 more | 84, 90, 131, 162, 436, 647, 717, 727, 1044, 1100 | open |
| 435 | `parts/07-injuries-and-rest/02-fetch-injury-meta-03.js` | 36 | stripOTFromScores, refuse, rp, la, lb, valuesA, regA, regB and 4 more | 143, 162, 201, 358, 361, 441, 479, 519, 793, 823 | open |
| 436 | `parts/07-injuries-and-rest/02-fetch-injury-meta.js` 🔒 | 101 | bbPlayersOnCourt, bbPlayerNameKey, bbPlayerGames, fetchInjuryMeta, side, block, iMin, out and 16 more | 118, 142, 152, 162, 181, 266, 434, 441, 717, 941 | open |
| 437 | `parts/07-injuries-and-rest/03-label-restore.js` | 48 | bbLabelRestore, n, setAttr, root, p | 260, 531 | open |
| 438 | `parts/07-injuries-and-rest/04-home-court-side-adjustment.js` | 92 | bbRenderTeamMemorySection, bbVenueReliabilityShrink, bbHomeCourtSideAdjustment, count, k, raw, num, _neutral and 27 more | 131, 182, 245, 295, 327, 369, 441, 503, 506, 509 | open |
| 439 | `parts/07-injuries-and-rest/05-refresh-home-venue-readouts.js` | 51 | bbRefreshHomeVenueReadouts, stale, el, root, venueDefs, sEl, aEl, ctx and 10 more | 14, 17, 120, 295, 369, 415, 441, 491, 582, 1000 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 440 | `parts/08-engine/01-wnba-family-and-math-02.js` | 47 | p, w | 360, 441, 680, 785 | open |
| 441 | `parts/08-engine/01-wnba-family-and-math.js` | 72 | bbStrictFinite, cleanSeries, _bbErfc, _normalCdf, BB_WNBA_FAMILY, text, x2, f and 5 more | 23, 84, 86, 87, 88, 89, 119, 144, 443, 487 | open |
| 442 | `parts/08-engine/02-signal-model-params-02.js` | 73 | bbSignalModelParams, bbUnsupportedSplitSettlementLine, bbResolveKnownPushProbability, bbConditionalWinProbability, bucket, baseSd, _spreadOf, leagueScaledDefaultSd and 21 more | 14, 90, 145, 147, 314, 327, 444, 496, 835, 1017 | open |
| 443 | `parts/08-engine/02-signal-model-params-03.js` | 59 | bbSignalOutcomeProbabilities, edge, cfg, side, biasDirection, intercept, mu, cdf and 4 more | 23, 314, 441, 442, 452, 500, 513, 515, 571, 572 | open |
| 444 | `parts/08-engine/02-signal-model-params.js` | 60 | bbPickDir, bbAttachPlayReasons, bbSignalBucket, BB_H2H_Q_IDS, t, reason, BB_SIGNAL_K_DEFAULTS, BB_SIGNAL_SD_DEFAULTS and 6 more | 84, 89, 379, 442, 447, 452, 496, 498, 500, 505 | open |
| 445 | `parts/08-engine/03-last5-cutoff-ms.js` | 97 | bbH2HHides, bbLast5FormCheck, bbLast5MarginFormCheck, bbLast5H2HRequiredHits, bbLast5Parse, bbLast5Value, bbLast5Valid, bbLast5Count and 17 more | 23, 328, 329, 332, 334, 335, 339, 388, 403, 451 | open |
| 446 | `parts/08-engine/04-last5-gate-rows-from-games-02.js` | 47 | bbLast5GateRowsFromGames, A, aFT, h1a, directH2A, _quarterPair, aq, quarterH2Valid and 3 more | 145, 201, 384, 386, 441, 447, 453, 665 | open |
| 447 | `parts/08-engine/04-last5-gate-rows-from-games.js` | 85 | bbQuartersOf, bbQuartersFromArr, bbLast5FillQuarterBoxes, bbH2HStrictScoreInt, bbH2HValidatedQuarterPair, q, v, sc and 8 more | 23, 173, 179, 201, 212, 221, 224, 257, 332, 405 | open |
| 448 | `parts/08-engine/05-last5-box-fallback.js` | 48 | bbLast5BoxNums, bbLast5BoxPair, bbLast5BoxFallback, e, x, w, out, p and 3 more | 334, 336, 445 | open |
| 449 | `parts/08-engine/06-last5-margin-qualification.js` | 51 | bbLast5MarginQualification, rows, margins, n, hits, v, decided, requiredHits | 445, 451, 584 | open |
| 450 | `parts/08-engine/07-last5-apply-gate-02.js` | 12 | e, met | 332, 335, 339, 378, 445, 451, 584, 1247 | open |
| 451 | `parts/08-engine/07-last5-apply-gate.js` | 101 | bbLast5H2HGap, bbLast5ApplyGate, g, old, y, mk, pickText, directionMatch and 12 more | 14, 119, 141, 147, 165, 207, 250, 338, 385, 445 | open |
| 452 | `parts/08-engine/08-eval-for-pick.js` | 76 | bbEvalForPick, bbPlayReasonText, bbStoreLoad, bbLsChars, mk, lg, edge, ctx and 8 more | 23, 276, 314, 378, 441, 443, 444, 470, 471, 489 | open |
| 453 | `parts/08-engine/09-per-val.js` | 62 | bbIsOtEvent, bbSeasonKeyOf, bbPerVal, ft, p, g, reg, qIndex and 5 more | 7, 245, 276, 343, 344, 362, 446, 793, 1003 | open |
| 454 | `parts/08-engine/10-fixture-start-ms.js` | 81 | relabel, bbCurLeague, bbFixtureStartMs, _origErr, _inHook, _args, _msg, a and 7 more | 130, 278, 292, 295, 324, 325, 532, 956, 1082 | open |
| 455 | `parts/08-engine/11-unified-sim-joint-wou-02.js` | 79 | bbUnifiedCalibrateForecastErrorSamples, bbUnifiedSimNormShape, bbUnifiedSimMarginSummary, bbUnifiedSimJointWou, arr, mean, variance, d and 11 more | 147, 441, 451, 456, 459, 460, 466, 467, 477, 799 | open |
| 456 | `parts/08-engine/11-unified-sim-joint-wou.js` | 86 | bbUnifiedSimClamp, bbUnifiedSimParam, bbUnifiedSimNormal, bbUnifiedSimSummary, BB_UNIFIED_SIM_CONFIG, p, sd, u and 4 more | 147, 392, 441, 442, 455, 457, 459, 460, 461, 467 | open |
| 457 | `parts/08-engine/12-build-unified-full-market-simulation-1-samples-02.js` | 89 | baseAMean, marginTarget, marginShift, seedText, rng, quarterRng, samples, useH1 and 23 more | 88, 347, 353, 441, 458, 459, 460, 462, 463, 465 | open |
| 458 | `parts/08-engine/12-build-unified-full-market-simulation-1-samples-03.js` | 65 | p1NoIndependentHalves, p1BundleReconcilesToFt, halvesReconcile, p1PartialBundle, p1PartialByMarket, p1PartialUsed, p1Q3, p1Q4 and 9 more | 441, 457, 459, 1105 | open |
| 459 | `parts/08-engine/12-build-unified-full-market-simulation-1-samples.js` | 101 | bbBuildUnifiedFullMarketSimulation, aMean, fail, league, _regMinutes, _otFormatKnown, _otMarginSeed, _configuredOtTeamA and 34 more | 23, 84, 347, 456, 457, 460, 461, 462, 463, 465 | open |
| 460 | `parts/08-engine/13-build-unified-full-market-simulation-2-forecast-error-market-inputs-02.js` | 67 | q3B, q4B, remainA, shA, qNoiseA, qTotals, highQuarter, L and 1 more | 201, 356, 455, 456, 457, 459, 462 | open |
| 461 | `parts/08-engine/13-build-unified-full-market-simulation-2-forecast-error-market-inputs-03.js` | 95 | _nJoint, _allocPair, t, a, first, _adjA, _adjB, _rawA and 17 more | 364, 441, 456, 459, 463, 465, 468, 471, 959 | open |
| 462 | `parts/08-engine/13-build-unified-full-market-simulation-2-forecast-error-market-inputs.js` | 101 | qCal, betterIn, clampShare, whole, qa, dA12, dB12, ownHalf and 18 more | 201, 352, 441, 456, 457, 459, 460, 950, 973, 980 | open |
| 463 | `parts/08-engine/14-build-unified-full-market-simulation-3-meta-02.js` | 97 | own | 441, 457, 459, 461, 669 | open |
| 464 | `parts/08-engine/14-build-unified-full-market-simulation-3-meta-03.js` | 12 |  | 392, 424, 456, 459, 601 | open |
| 465 | `parts/08-engine/14-build-unified-full-market-simulation-3-meta.js` | 101 | empirical, meta | 139, 147, 352, 364, 415, 456, 457, 459, 461, 519 | open |
| 466 | `parts/08-engine/15-apply-unified-simulation-to-pick-02.js` | 63 | bbApplyUnifiedSimulationToPick, mk, _otSensitive, _scopeRaw, hs, ws, _roleA, _pickSide | 314, 327, 441, 455, 456, 467, 473, 479, 575, 734 | open |
| 467 | `parts/08-engine/15-apply-unified-simulation-to-pick-03.js` | 85 | _isTeamA, _marketArray, _requiredSimMarkets, txt, decisiveN, conditionalLower, winnerN, totalN and 6 more | 455, 456, 466, 468, 469, 473, 479, 518 | open |
| 468 | `parts/08-engine/15-apply-unified-simulation-to-pick-04.js` | 80 | directionSupported, failReason | 441, 451, 456, 461, 467, 473, 479, 601, 749, 857 | open |
| 469 | `parts/08-engine/15-apply-unified-simulation-to-pick.js` | 73 | bbUnifiedWilsonLowerBound, bbVerifyUnifiedSimulationProvenance, n, den, half, cfg, s, finite and 3 more | 314, 392, 441, 451, 456, 467, 573, 601 | open |
| 470 | `parts/08-engine/16-unified-sim-sync-margin-pick-projection-02.js` | 88 | bbUnifiedSimSyncMarginPickProjection, target, marginKey, marginSamples, msum, otTotal, settlementMargin, ft and 9 more | 441, 452, 457, 471, 479, 493 | open |
| 471 | `parts/08-engine/16-unified-sim-sync-margin-pick-projection.js` | 91 | bbUnifiedSimSyncPickProjection, mk, supported, otSensitive, raw, total, v, calibratedMean and 7 more | 378, 441, 452, 461, 470, 479, 575, 609, 812, 956 | open |
| 472 | `parts/08-engine/17-other-competition-games.js` | 71 | bbKnowGame, bbKnowBoth, bbOtherCompetitionGames, bbEspnNextGames, bbNoteTeamGames, _bbKnownGames, id, k and 17 more | 14, 90, 152, 157, 172, 205, 207, 224, 369, 1235 | open |
| 473 | `parts/08-engine/18-apply-grade-gate.js` | 109 | bbNormalizeGradeLabel, bbCanonicalPredictionGrade, bbResultRowGrade, bbSetFinalConfidenceGrade, bbApplyGradeGate, INJURY_OPPONENT_BOOST_FACTOR, g, valid and 12 more | 1, 479, 497, 534, 540, 575, 603, 639, 674, 838 | open |
| 474 | `parts/08-engine/19-bb-protected-edge-policy.js` | 64 | bbEdgeBucketForMarket, bbLeagueEdgeTierValue, mk, bucket, lk, read, v, play and 2 more | 23, 82, 90, 356, 376, 392, 477, 478, 489, 493 | open |
| 475 | `parts/08-engine/20-calculate-advanced-metrics.js` | 47 | bbEstimateTeamPossessions, calculateAdvancedMetrics, BB_FT_POSSESSION_COEFFICIENT, mine, opponent, possM, possO, policy and 8 more | 159, 160, 184, 393, 441, 770, 1095, 1097, 1098, 1100 | open |
| 476 | `parts/08-engine/21-apply-sibling-market-contradiction-gate-02.js` | 89 | applySiblingMarketContradictionGate, raw, lineOf, meta, row, forceKeys, prev, pickProjection and 22 more | 293, 441, 473, 479, 551, 575, 652 | open |
| 477 | `parts/08-engine/21-apply-sibling-market-contradiction-gate-03.js` | 101 | applyTeamMarginConsistencyGate, bbMergeT6IntoIntegrity, raw, mult, rowOf, lineOf, meta, r and 24 more | 14, 145, 181, 293, 441, 455, 474, 479, 485, 575 | open |
| 478 | `parts/08-engine/21-apply-sibling-market-contradiction-gate-04.js` | 35 | bbRecentFormEvidence, P, L, win, vals, v, support, n and 3 more | 378, 392, 441, 474, 482 | open |
| 479 | `parts/08-engine/21-apply-sibling-market-contradiction-gate.js` | 52 | forcePickNoPlayWithNote, rangeStateOf, buildRangeState, isMarketInputBad, _g, reason, key, raw and 2 more | 293, 339, 377, 435, 451, 466, 467, 468, 473, 551 | open |
| 480 | `parts/08-engine/22-trap-sample-02.js` | 46 | bbUnderEdgeFactor, bbShadowLog, out, _o, arr, key, k, i | 364, 403, 481, 484, 485, 719, 942 | open |
| 481 | `parts/08-engine/22-trap-sample.js` | 101 | bbTrapSample, root, single, src, vals, v, pair, _d and 32 more | 14, 130, 146, 375, 400, 441, 480, 482, 719 | open |
| 482 | `parts/08-engine/23-apply-bb-market-gate-02.js` | 80 | add, vr, _smp, S, win, bk, meta, t3 and 15 more | 293, 296, 376, 378, 392, 441, 451, 474, 478, 485 | open |
| 483 | `parts/08-engine/23-apply-bb-market-gate-03.js` | 95 | _tt, _h2h, _hTxt, _rm, _move, preEdge, requiredPreEdge, status and 2 more | 147, 181, 293, 296, 342, 376, 392, 441, 485, 489 | open |
| 484 | `parts/08-engine/23-apply-bb-market-gate-04.js` | 80 | getRawMarketInputMap, warningThreshold, why, _t, _msg | 181, 295, 327, 441, 473, 479, 480, 485, 489, 551 | open |
| 485 | `parts/08-engine/23-apply-bb-market-gate.js` | 94 | applyBBMarketGate, originalCandidatePick, mk, _volCapRaw, _volCap, VOL_CAP, txt, side and 14 more | 181, 212, 295, 327, 333, 428, 441, 451, 482, 483 | open |
| 486 | `parts/08-engine/24-p3-legacy-equal-weight-average-02.js` | 56 | formatProjectionWhole, formatPickLine, formatTrackedDate, makeTrackedMatchupKey, bbClvSide, computeClv, pred, saved and 12 more | 441, 538, 603, 604, 640, 647, 691, 886, 919, 920 | open |
| 487 | `parts/08-engine/24-p3-legacy-equal-weight-average.js` | 98 | bbP3LegacyEqualWeightAverage, getDateAwareOrFallbackAverage, stdDev, safeArr, displayLine, raw, _rw, _wmean and 25 more | 14, 84, 129, 144, 145, 153, 269, 295, 327, 441 | open |
| 488 | `parts/08-engine/25-resolve-q1-team-total-projection.js` | 72 | bbResolveQ1TeamTotalProjection, side, full, meta, bundle, rows, q1, toleranceRaw and 15 more | 441, 557, 858, 902, 959, 994, 1095 | open |
| 489 | `parts/08-engine/26-get-pick-02.js` | 98 | computeEffectivePointThreshold, getPick, mk, directionalMarket, pointThreshold, blowoutMultApplied, effective, gapParam and 20 more | 82, 119, 402, 452, 474, 483, 490, 493, 600, 679 | open |
| 490 | `parts/08-engine/26-get-pick-03.js` | 16 | _thresholdFloor | 378, 489, 770 | open |
| 491 | `parts/08-engine/26-get-pick.js` | 92 | validateLines, validateLinesFromExtracted, getResolvedInputSource, isFetchedAuthoritative, setTeamInputIntegrityTag, getOverallSeries, bands, checks and 20 more | 14, 131, 137, 140, 382, 399, 403, 542, 719, 1091 | open |
| 492 | `parts/08-engine/27-select-lock-02.js` | 65 | bbLockSelectorCandidateFromPick, selectLock, playMatch, candidates, getProbability, valid, integrityStatus, mk and 13 more | 441, 473, 495, 576, 603, 658, 812, 827, 939, 962 | open |
| 493 | `parts/08-engine/27-select-lock-03.js` | 68 | getMarginPick, selectedSideEdgeForProbability, buildConfidenceFeatures, mk, signal, info, threshold, baseThreshold and 17 more | 131, 314, 327, 378, 441, 452, 470, 474, 489, 513 | open |
| 494 | `parts/08-engine/27-select-lock-04.js` | 79 | getMarketECE, applyD13EceGradeCap, resolveConfidenceGradeFromWinProbability, _cutMs, _asOfActive, raw, map, lk and 20 more | 14, 90, 327, 441, 442, 496, 500, 584, 719, 727 | open |
| 495 | `parts/08-engine/27-select-lock.js` | 88 | detectTrapMeta, detectTrap, bbLockable, bbLockRankPool, bbLockHistory, bbLockRankChoose, empty, edgePct and 31 more | 296, 441, 473, 482, 492, 505, 540, 562, 576, 1073 | open |
| 496 | `parts/08-engine/28-get-confidence-grade-raw-02.js` | 69 | winProb, _gradeCapMeta, _decisiveWinProb | 441, 442, 444, 494, 497, 708 | open |
| 497 | `parts/08-engine/28-get-confidence-grade-raw-03.js` | 87 | readLooseSeries, applyAvailabilityLayer, setFieldValues, setDisplayValues, hideInjuryBox, _grade, _mk, parsedSeries and 4 more | 14, 17, 120, 122, 137, 145, 203, 473, 496, 582 | open |
| 498 | `parts/08-engine/28-get-confidence-grade-raw-04.js` | 101 | clearSideFields, clearH2HFields, clearAutoFill, updateSectionLocks, getDateKeyLocal, getLocalDateKey, bbRealDay, getLocalDateKeyFromISO and 16 more | 15, 125, 137, 143, 200, 203, 220, 224, 227, 258 | open |
| 499 | `parts/08-engine/28-get-confidence-grade-raw-05.js` | 72 | bbShiftDateKey, dateStringToLocalKey, formatFixtureTime, getCurrentSeasonYear, m, d, BB_SEASON_START_MONTH, BB_SINGLE_YEAR_LEAGUES and 7 more | 90, 154, 158, 163, 175, 200, 220, 258, 498, 505 | open |
| 500 | `parts/08-engine/28-get-confidence-grade-raw.js` | 47 | getConfidenceModelProvenance, bbClearServedConfidence, getConfidenceGrade, _bbGetConfidenceGradeRaw, model, fittedN, e, eceN and 11 more | 90, 441, 442, 443, 444, 493, 494, 571, 573, 648 | open |
| 501 | `parts/08-engine/29-compute-ft-projection-02.js` | 94 | _ftAppliedH2h, massacreH2H, _verifiedH2HPair, decayH2HA, decayH2HB, _ftH2hRaw, _ftH2hFactor, _ftH2hW and 21 more | 23, 392, 502, 503, 514, 535, 558, 562, 563, 569 | open |
| 502 | `parts/08-engine/29-compute-ft-projection-03.js` | 59 | bEdge | 393, 441, 444, 501, 503, 535, 600, 609, 877, 1003 | open |
| 503 | `parts/08-engine/29-compute-ft-projection.js` | 101 | computeFTProjection, _ctxRoot, _injuryConfigRaw, _injuryConfigScale, _requiredData, eb, leagueBase, volLimit and 38 more | 392, 501, 502, 515, 535, 562, 567, 569, 719, 1089 | open |
| 504 | `parts/08-engine/30-compute-1-h-projection-02.js` | 84 | _h1TotalVariance, _h1TotalSd, combinedVol, h1HasH2H, _h1PreAdjHw, _h1AppliedH2h, massacreH2H, _verifiedH2HPair and 17 more | 23, 87, 131, 295, 327, 392, 505, 506, 569, 1089 | open |
| 505 | `parts/08-engine/30-compute-1-h-projection-03.js` | 70 | getMarketVolLimit, getSeasonYearForDateAndLeague, h1Edge, BB_H1_VOL_SCALE_PRIOR, BB_H2_VOL_SCALE_PRIOR, lk, baseRaw, base and 8 more | 89, 90, 444, 499, 504, 506, 535, 562, 566, 569 | open |
| 506 | `parts/08-engine/30-compute-1-h-projection.js` | 101 | compute1HProjection, _ctxRoot, _injuryConfigRaw1H, _injuryConfigScale1H, _requiredData1H, eb, volLimit, aS1 and 29 more | 392, 393, 400, 504, 505, 535, 536, 552, 567, 719 | open |
| 507 | `parts/08-engine/31-compute-second-half-projection-02.js` | 55 | bbComputeSecondHalfProjection, root, fail, _leagueKeyH2, regPeriods, manualAS, manualBS, _h2Typed and 7 more | 14, 90, 147, 327, 382, 403, 407, 409, 508, 510 | open |
| 508 | `parts/08-engine/31-compute-second-half-projection-03.js` | 76 | asOf, aScored, aAllowed, bScored, bAllowed, tier, mean, _h2Avg and 6 more | 88, 93, 144, 392, 409, 507, 509, 510, 535, 538 | open |
| 509 | `parts/08-engine/31-compute-second-half-projection-04.js` | 87 | _advancedEligibilityH2, _advancedProjectionH2, volLimit, aVolRatio, bVolRatio, h2VolRatio, h2Volatility, h2h and 18 more | 23, 87, 131, 295, 392, 393, 395, 508, 510, 536 | open |
| 510 | `parts/08-engine/31-compute-second-half-projection-05.js` | 40 | total | 147, 409, 507, 508, 509, 812 | open |
| 511 | `parts/08-engine/31-compute-second-half-projection.js` | 62 | bbPrefillSecondHalfInputs, bbCombineCorrelatedTotalVolatilityRatio, root, fixture, write, pack, compId, seasonId and 6 more | 14, 130, 137, 144, 203, 225, 269, 327, 407, 409 | open |
| 512 | `parts/08-engine/32-enforce-grade-nan.js` | 47 | bbEnforceGradeNaN, bbGradeNaNObserver, arm, cells, grade, prediction, passed, busy and 1 more | 1, 13, 538, 540, 607, 822, 823, 898, 979, 1255 | open |
| 513 | `parts/08-engine/33-mm-wou-pick-02.js` | 50 | bbMmHandicapPick, league, mg, L, dec, side, oc, g | 441, 442, 443, 473, 493, 505, 514, 515, 519, 807 | open |
| 514 | `parts/08-engine/33-mm-wou-pick-03.js` | 69 | bbMmWouPick, bbBuildMarginMarketPicks, league, mg, L, tEdge, wDec, tPick and 7 more | 119, 441, 442, 473, 493, 501, 505, 513, 515, 519 | open |
| 515 | `parts/08-engine/33-mm-wou-pick.js` | 101 | bbMmNoPlay, bbMmBase, bbMmMargin, bbMmFinish, bbMmGradeRank, bbMmComponent, bbMmHandicapLineFromInput, fc and 7 more | 286, 441, 442, 443, 473, 493, 503, 513, 514, 518 | open |
| 516 | `parts/08-engine/34-team-ratings.js` | 73 | bbTeamRatingsInstall, bases, row, base, fix, ready, pull, seasons and 6 more | 5, 14, 84, 89, 128, 231, 327, 374, 512, 519 | open |
| 517 | `parts/08-engine/35-one-pick.js` | 84 | bbOnePickInstall, steps, wouOf, sideOf, lineOf, madeAt, newestOf, marketOf and 12 more | 3, 5, 11, 639, 790, 1037, 1043, 1234, 1241, 1247 | open |
| 518 | `parts/08-engine/36-more-markets.js` | 96 | bbLineStashNow, bbMoreGames, bbMoreSamples, bbMoreBacked, bbMoreMean, bbMoreBell, bbMorePick, bbMorePull and 25 more | 14, 88, 119, 278, 315, 320, 473, 515, 702, 999 | open |
| 519 | `parts/08-engine/37-bb-full-close.js` | 107 | clamp, legState, interval, apply, devig, calibrate, evMargin, joint and 8 more | 1, 131, 147, 606, 823, 898, 939, 950, 973, 1215 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 520 | `parts/09-predict/01-page-league-section-02.html` | 98 |  |  | open |
| 521 | `parts/09-predict/01-page-league-section-03.html` | 97 |  |  | open |
| 522 | `parts/09-predict/01-page-league-section-04.html` | 59 |  |  | open |
| 523 | `parts/09-predict/01-page-league-section.html` | 100 | #leagueSection, #leagueSelect |  | open |
| 524 | `parts/09-predict/02-page-espn-section-02.html` | 35 | #qxIndividualTotalLines, #q1Market, #q2Market, #q3Market, #q4Market, #hqMarketLabel, #hqMarket, #lqMarketLabel and 13 more | 473, 725 | open |
| 525 | `parts/09-predict/02-page-espn-section.html` | 96 | #espnSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect, #teamALabel, #teamAName and 33 more | 15, 122, 139, 309, 473 | open |
| 526 | `parts/09-predict/03-page-a-2-h-section-02.html` | 35 | #bQxSection, #bQ1ScoredLabel, #bQ1Scored, #bQ1Allowed, #bQ1ScoredAway, #bQ1AllowedAway, #bQ2ScoredLabel, #bQ2Scored and 8 more | 473, 725 | open |
| 527 | `parts/09-predict/03-page-a-2-h-section.html` | 101 | #a1HAllowed, #a1HScoredHome, #a1HAllowedHome, #a2HSection, #a2HScored, #a2HAllowed, #a2HScoredHome, #a2HAllowedHome and 41 more | 473, 725 | open |
| 528 | `parts/09-predict/04-page-h2h-section-02.html` | 81 | #results, #trackerModal, #trackerHeadTitle, #trackerStatusLabel, #trackerAutoParlayBtn, #trackerMilitaryRaidBtn, #trackerConfigBtn, #trackerCopyDataBtn and 4 more | 18, 473, 745, 1044 | open |
| 529 | `parts/09-predict/04-page-h2h-section.html` | 93 | #bQ4ScoredLabel, #bQ4Scored, #bQ4Allowed, #bQ4ScoredAway, #bQ4AllowedAway, #h2hSection, #h2hAutoTag, #useFTH2HLabel and 25 more | 15, 17, 378, 473, 725, 911, 956 | open |
| 530 | `parts/09-predict/05-validate-fetch-section.js` | 52 | validateFetchSection, league, fetchBtn, _fetchRoute, teamAName, teamBName, fixtureOpt, hasActivity and 12 more | 14, 17, 89, 114, 120, 121, 137, 143, 309, 324 | open |
| 531 | `parts/09-predict/06-wipe-match-state-02.js` | 25 | _bm, _snap | 14, 122, 124, 437, 1087, 1093 | open |
| 532 | `parts/09-predict/06-wipe-match-state.js` | 100 | bbWipeMatchState, _rb, el, _dash, __bbMatchGen, __espnCoreFetchGen, __bbRunSeq, __engineRunInProgress and 7 more | 14, 114, 122, 136, 137, 142, 143, 152, 309, 498 | open |
| 533 | `parts/09-predict/07-get-pick-explanation-factors-02.js` | 36 | buildPickExplanationDetails, getConfidenceClass, formatEdge, wrap, summary, body, factors, _allFactors and 3 more | 143, 441, 473, 534, 537, 538, 540, 1095, 1246 | open |
| 534 | `parts/09-predict/07-get-pick-explanation-factors.js` | 92 | getPickExplanationFactors, bbLineNoteHtml, bbShortWhyFactors, factors, _n, isNoPlayRow, _projVal, _edgeVal and 30 more | 198, 295, 378, 401, 402, 441, 442, 473, 533, 1255 | open |
| 535 | `parts/09-predict/08-validate-required-prediction-data-02.js` | 90 | validateRequiredPredictionData, sanitizePredictionResult, noPlayProjectionResult, validateAdvancedObservationAlignment, bbPaceAuditPeriodDurationMinutes, root, mk, minRequired and 17 more | 389, 392, 400, 501, 503, 505, 506, 508, 536, 553 | open |
| 536 | `parts/09-predict/08-validate-required-prediction-data-03.js` | 94 | getAdvancedStatsEligibility, bbTmLoad, bbTmSave, bbTeamMemoryEnabled, bbTmNum, bbTmIsPlaceholderName, bbTmCleanId, bbTeamKey and 25 more | 14, 270, 271, 273, 503, 506, 509, 535, 767, 1104 | open |
| 537 | `parts/09-predict/08-validate-required-prediction-data.js` | 63 | bbMarketKeyFromLabel, bbResolveMarketIdentity, BB_MARKET_KEY_ALIASES, BB_MARKET_LABEL_RULES, n, more, m, labelKey and 4 more | 389, 533, 1017, 1024, 1051, 1246 | open |
| 538 | `parts/09-predict/09-build-result-rows-02.js` | 86 | _pred, _leanV, tdEdge, _needEdge, tdConf, _confDisplay, tdPred, predContainer and 11 more | 1, 119, 269, 327, 401, 402, 508, 512, 533, 540 | open |
| 539 | `parts/09-predict/09-build-result-rows-03.js` | 18 | _oddLines, _oddCell | 473, 512, 540 | open |
| 540 | `parts/09-predict/09-build-result-rows.js` | 90 | buildResultRows, tracked, outputAllowedMarkets, leagueFinalPicks, isLock, isNoPlay, _isConditionalQ1Team, _q1TeamDisplayLine and 22 more | 119, 473, 512, 538, 576, 604, 607, 644, 676, 1241 | open |
| 541 | `parts/09-predict/10-extract-inputs-02.js` | 27 | bbCaptureRunInputSnapshot, league, meta, fixtureMeta | 137, 295, 484, 542, 547, 551 | open |
| 542 | `parts/09-predict/10-extract-inputs.js` | 87 | withErrorBoundary, extractInputs, readLine, readSeries, bbCloneRunExtractedInputs, bbRunDataStamp, msg, rb and 11 more | 119, 541, 551, 553, 558, 559, 560, 563, 566, 569 | open |
| 543 | `parts/09-predict/11-validate-input-integrity-for-run-02.js` | 81 | validateExtractedInputs, chk, bbRunPaintClock, bbRunClearWatchdog, errors, normA, normB, tAId and 15 more | 137, 143, 491, 544, 545, 547, 551, 580, 581 | open |
| 544 | `parts/09-predict/11-validate-input-integrity-for-run-03.js` | 87 | bbRunArmWatchdog, bbRunRenderNaNTable, labels, order, marketKeys, allowed, header, th and 5 more | 119, 143, 327, 374, 543, 545, 547, 549, 554, 559 | open |
| 545 | `parts/09-predict/11-validate-input-integrity-for-run-04.js` | 97 | bbRunProgressRow, bbRunYieldToBrowser, bbQueueResultsAutoScroll, bbRunShowProgress, bbRunHideProgress, pickCell, cell, stale and 9 more | 14, 143, 299, 327, 473, 540, 544, 547, 548, 554 | open |
| 546 | `parts/09-predict/11-validate-input-integrity-for-run.js` | 92 | validateInputIntegrityForRun, errors, root, parsed, minGames, series, pre, ctx and 32 more | 14, 137, 147, 269, 311, 378, 410, 441, 491, 551 | open |
| 547 | `parts/09-predict/12-run-engine-02.js` | 86 | runEngine, bbRunAbsence, bbAbsencePoints, _bbRunId, _bbRunStartedAt, _bbRunSnapshot, _rb, o and 10 more | 8, 15, 88, 122, 137, 295, 545, 548, 550, 581 | open |
| 548 | `parts/09-predict/12-run-engine.js` | 72 | bbCtxCarryRestore, bbRunWhenInputsArrive, bbRunReleaseQueued, bbLineBoxes, bbLinesAt, bbRunFresh, bbReadNewLines, bbShowPredicted and 15 more | 14, 15, 143, 263, 274, 324, 545, 547, 790, 1002 | open |
| 549 | `parts/09-predict/13-run-engine-1-typo-02.js` | 23 | _unverifiedMarkets, el, _suffix | 131, 381, 473, 512, 544, 550, 586, 591, 725, 745 | open |
| 550 | `parts/09-predict/13-run-engine-1-typo.js` | 81 | bbRunEngineImpl, _countSeries, _currentRunMarket, _runMatchGeneration, _bbRunAbandoned, runBtn, table, leagueSelectEl and 11 more | 379, 547, 551, 553, 554, 559, 560, 561, 574, 581 | open |
| 551 | `parts/09-predict/14-run-engine-1-policy-no-play-reason-02.js` | 98 | validation, integrity, msg, fixtureMeta, baseLines, _runFTWeights, _runH1Weights, finalLines and 8 more | 479, 484, 542, 550, 552, 554, 570, 575, 577, 1089 | open |
| 552 | `parts/09-predict/14-run-engine-1-policy-no-play-reason-03.js` | 100 | _appliedCfg, ftCalc, _ftInputDiag, h1Calc, _h1InputDiag, _h1VolRatio, __engineInvariantFailed | 137, 503, 553, 554, 558, 562, 563, 564, 566, 577 | open |
| 553 | `parts/09-predict/14-run-engine-1-policy-no-play-reason-04.js` | 68 | ftPick, h1Pick, h2Calc, h2ProjA, h2ProjB, h2Proj, h2Edge, h2Pick and 8 more | 542, 550, 554, 558, 562, 563, 564, 566, 567, 569 | open |
| 554 | `parts/09-predict/14-run-engine-1-policy-no-play-reason.js` | 95 | _localState, _merged, isWnbaRun, leagueAllowedMarkets, marketAllowedForLeague, _liveNoPlayReasons, _runMinValidGames, _policyNoPlayReason and 13 more | 119, 545, 552, 553, 557, 561, 562, 569, 570, 572 | open |
| 555 | `parts/09-predict/15-run-engine-2.js` | 34 | _qxBase, _pre | 14, 352, 403, 501, 503, 542, 550, 552, 553, 554 | open |
| 556 | `parts/09-predict/16-run-engine-3-qx-row.js` | 80 | _qxRow, out, sub, b, lineOk, san | 346, 352, 356, 441, 501, 542, 550, 551, 552, 554 | open |
| 557 | `parts/09-predict/17-run-engine-4-q1-team-market.js` | 95 | hqQ, hqPick, qQ, _qxPreOf, _q1TeamMarket, out, teamIsA, ownShares and 12 more | 147, 441, 488, 503, 550, 551, 552, 554, 556, 561 | open |
| 558 | `parts/09-predict/18-run-engine-5-p10-push-02.js` | 94 | _p10Delta, v, _hasP10H1, _hasP10H2, _runCorrections, d, _runNumbers, _fittedOwn and 6 more | 88, 501, 503, 542, 552, 553, 554, 559, 560, 563 | open |
| 559 | `parts/09-predict/18-run-engine-5-p10-push-03.js` | 90 | _p10QuarterTeamCorrections, mx, dA, move, both, own, _p10MarginDeltas, _p10MarginApplied and 3 more | 14, 314, 403, 503, 542, 550, 552, 558, 560, 563 | open |
| 560 | `parts/09-predict/18-run-engine-5-p10-push.js` | 94 | q1TeamAQ, q1TeamBQ, _simHandicapLine, _rawSimHandicapLine, _simPeriodCount, _simFixtureId, _p10PreSimCandidates, _p10CandidateByKey and 17 more | 503, 542, 550, 552, 554, 558, 559, 561, 563, 567 | open |
| 561 | `parts/09-predict/19-run-engine-6-refresh-final-pick-02.js` | 94 | qxFinalRes, _qxFinalBase, _why, _q1TeamA_final, _q1TeamB_final | 14, 352, 441, 501, 503, 545, 550, 554, 557, 560 | open |
| 562 | `parts/09-predict/19-run-engine-6-refresh-final-pick-03.js` | 84 | _refreshFinalPick, ftVolatilityForConf, ftTrapMeta, ftTrap | 495, 501, 503, 505, 542, 552, 553, 554, 566, 569 | open |
| 563 | `parts/09-predict/19-run-engine-6-refresh-final-pick.js` | 94 | _simAligned, _formMeta, _simRegDeltaA, _simRegDeltaB | 352, 501, 503, 542, 552, 553, 554, 558, 559, 560 | open |
| 564 | `parts/09-predict/20-run-engine-7-q1-team-grade-02.js` | 94 | bConfidence, h1aVolatilityForConf, h1aTrap, h1aConfidence, h1bVolatilityForConf, h1bTrap, h1bConfidence, _qxGrade and 3 more | 131, 137, 441, 495, 503, 504, 552, 553, 566, 567 | open |
| 565 | `parts/09-predict/20-run-engine-7-q1-team-grade-03.js` | 34 | _q1TeamGrade, volLim, qVol, trap, conf | 131, 137, 441, 495, 505, 550, 552, 554, 569, 600 | open |
| 566 | `parts/09-predict/20-run-engine-7-q1-team-grade.js` | 94 | ftConfidence, h1VolatilityForConf, h2VolatilityForConf, h2Trap, h2Confidence, h1Trap, h1Confidence, h1ConfidenceFinal and 7 more | 131, 137, 503, 505, 542, 552, 553, 562, 564, 569 | open |
| 567 | `parts/09-predict/21-run-engine-8-picks-02.js` | 101 |  | 473, 503, 504, 505, 506, 552, 553, 560, 564, 569 | open |
| 568 | `parts/09-predict/21-run-engine-8-picks-03.js` | 79 |  | 473, 505, 550, 552, 557, 560, 569, 600, 679, 812 | open |
| 569 | `parts/09-predict/21-run-engine-8-picks.js` | 101 | _q1TeamAG, _q1TeamBG, _qG, phase2Activation, netA, netB, picks | 501, 503, 504, 505, 542, 552, 553, 554, 560, 566 | open |
| 570 | `parts/09-predict/22-run-engine-9-final-picks-for-display-02.js` | 101 | mktOrderMap, otAllowance, _usedOt, finalPicksForDisplay, _marginPicks, mk, calcMap, c and 1 more | 23, 294, 346, 387, 441, 452, 489, 551, 552, 554 | open |
| 571 | `parts/09-predict/22-run-engine-9-final-picks-for-display-03.js` | 105 | _modelProv, _store, _served, _servedPush, _edgeForCanonicalProb, _sideForCanonicalProb, _selectedEdgeForCanonicalProb, _outcomeForCanonicalProb and 5 more | 23, 315, 441, 442, 443, 473, 479, 493, 500, 519 | open |
| 572 | `parts/09-predict/22-run-engine-9-final-picks-for-display.js` | 62 | edgeValue, side, selectedEdge, outcome, _ftWipeKeys, mk, _ftReason, proj and 3 more | 23, 441, 443, 473, 479, 493, 503, 550, 552, 554 | open |
| 573 | `parts/09-predict/23-run-engine-10-validate-final-prediction-integrity-02.js` | 97 | bbGateFailed, validateFinalPredictionIntegrity, existingDash, inv, why, errors, warnings, rows and 11 more | 441, 469, 473, 479, 497, 500, 518, 540, 550, 574 | open |
| 574 | `parts/09-predict/23-run-engine-10-validate-final-prediction-integrity-03.js` | 86 | eventDateAvailable, _bbFmtIntegrityErrors, _finalIntegrity, hitKeys, k, mine, __lastPredictionIntegrity | 295, 307, 339, 379, 444, 473, 479, 491, 550, 573 | open |
| 575 | `parts/09-predict/23-run-engine-10-validate-final-prediction-integrity.js` | 87 | _simErrMarket, _mkSimFail, _g2, safely, netADisplay, netBDisplay, netAColor, netBColor and 2 more | 220, 314, 378, 441, 442, 466, 471, 473, 477, 551 | open |
| 576 | `parts/09-predict/24-run-engine-11-lock-idx.js` | 29 | _heBase, threshold, edgeMultiple, _heGrade, _strongThr, lockIdx | 441, 473, 474, 492, 495, 512, 540, 545, 550, 570 | open |
| 577 | `parts/09-predict/25-run-engine-12-tracked-to-save.js` | 67 | trackedToSave, s, m | 14, 131, 137, 441, 503, 504, 506, 535, 551, 552 | open |
| 578 | `parts/09-predict/26-run-engine-13-actionable-picks-02.js` | 68 | persistedCount, blockedSummary, missingSummary, _persistWithRetry, _persistMsg, _persistTimedOut, __bbTrackerPersistStatus, __bbTrackerPersistQueue | 143, 147, 352, 540, 550, 577, 579, 580, 591, 639 | open |
| 579 | `parts/09-predict/26-run-engine-13-actionable-picks-03.js` | 47 | _persistWarning, __bbTrackerPersistStatus | 143, 548, 550, 578, 580, 639, 745, 911, 941, 1116 | open |
| 580 | `parts/09-predict/26-run-engine-13-actionable-picks.js` | 70 | actionablePicks, _bbTrackablePicks, persistableTrackedPicks, _withPersistTimeout, operation, settled, timer, error and 12 more | 3, 21, 274, 303, 473, 550, 578, 579, 613, 1089 | open |
| 581 | `parts/09-predict/27-run-engine-14.js` | 69 | _invariantMsg, _runFailureLeague, _runFailureMarket, _runFailureSample, _runFailureProposal, __engineRunInProgress | 131, 143, 327, 473, 512, 543, 547, 550, 570, 591 | open |
| 582 | `parts/09-predict/28-clear-all.js` | 92 | clearAll, ls, espn, el, t, dash, fixtureSelect, __seriesDateCache and 6 more | 14, 114, 131, 136, 137, 142, 143, 294, 313, 497 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 583 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 79 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #waitingGamesBody, #trackerDeleteConfirm and 17 more | 18, 451, 473, 540, 745, 802, 941, 1044 | open |
| 584 | `parts/10-tracked-picks/02-get-tracker-state-local-score-02.js` | 100 | getTrackerStateLocalScore, isBetterTrackerStateCandidate, unionDeletedSignaturesAcrossCandidates, activeRaw, archivedRaw, deleted, notDeleted, activeValid and 36 more | 90, 276, 327, 335, 338, 339, 402, 590, 596, 598 | open |
| 585 | `parts/10-tracked-picks/02-get-tracker-state-local-score-03.js` | 55 | stripDeletedFromCandidate, purgeZombieTrackerStorageKeys, isGone, keys, purged, q, g_zombiePurgeRanThisSession | 10, 586, 587, 590, 636, 745, 1091 | open |
| 586 | `parts/10-tracked-picks/02-get-tracker-state-local-score.js` | 62 | purgeLineMemoryTTL, getTrackerUserKey, getTrackerLocalStateStableKey, getTrackerLocalStateBuildKey, getTrackerLocalStateCandidateKeys, ENGINE_MODEL_VERSION, ENGINE_PIPELINE_COMPAT_ID, BB_PIPELINE_COMPAT_BY_MODEL_VERSION and 16 more | 11, 131, 296, 549, 585, 587, 588, 590, 595, 746 | open |
| 587 | `parts/10-tracked-picks/03-load-tracker-state-from-local-02.js` | 70 | bbStartTrackerHydrationBackground, bbTrackerStateCopy, bbTrackerJoinOtherTab, _ledgerAcc, canonicalKey, _canonOk, _text, start and 12 more | 10, 11, 14, 554, 585, 588, 590, 592, 613, 621 | open |
| 588 | `parts/10-tracked-picks/03-load-tracker-state-from-local-03.js` | 92 | _saveTrackerStateToLocalUnsafe, onDisk, _breath, _now, reconciled, _vId, _body, primaryKey and 11 more | 3, 10, 11, 14, 84, 131, 587, 589, 592, 1087 | open |
| 589 | `parts/10-tracked-picks/03-load-tracker-state-from-local-04.js` | 11 | saveTrackerStateToLocal, task | 580, 588, 601, 613, 619, 622, 630, 635, 660, 664 | open |
| 590 | `parts/10-tracked-picks/03-load-tracker-state-from-local.js` | 98 | loadTrackerStateFromLocal, keys, candidates, _readFailed, _read, _raws, key, raw and 16 more | 10, 290, 584, 585, 586, 587, 588, 632, 634, 888 | open |
| 591 | `parts/10-tracked-picks/04-default-tracker-derived-state.js` | 42 | getTrackerHeaders, defaultTrackerDerivedState, headers, g_trackerState | 5, 13, 600, 612, 617, 622, 632, 667, 670, 1129 | open |
| 592 | `parts/10-tracked-picks/05-tracker-ledger-entry-for-02.js` | 87 | bbTrackerRecord, bbTrackerHash53, bbTrackerHash53Soon, bbTrackerText, bbStableStringify, bbTrackerLedgerEmpty, base, s and 7 more | 3, 584, 587, 588, 593, 595, 596, 597, 598, 1255 | open |
| 593 | `parts/10-tracked-picks/05-tracker-ledger-entry-for-03.js` | 97 | bbTrackerLedgerNormalize, bbTrackerLedgerEntryFor, bbTrackerLedgerPrefer, bbTrackerLedgerPut, bbTrackerLedgerMerge, bbTrackerDeletedHashSet, out, e and 19 more | 90, 352, 587, 592, 594, 595, 596, 601, 638, 1255 | open |
| 594 | `parts/10-tracked-picks/05-tracker-ledger-entry-for-04.js` | 23 | bbTrackerLedgerPurgeDeleted, bbTrackerLedgerRecordRemoved, l, e | 587, 593, 599, 636 | open |
| 595 | `parts/10-tracked-picks/05-tracker-ledger-entry-for.js` | 100 | isPickEligibleForLearning, getLearningTrackedPicks, getTotalSettledCountForLeague, getCanonicalTrackedPicksPool, bbBuildCanonicalTrackedPicksPool, getAllTrackedPicksForReport, bbTrackerStatusCategory, bbTrackerPickOutcome and 26 more | 599, 600, 601, 639, 642, 646, 647, 649, 706, 707 | open |
| 596 | `parts/10-tracked-picks/06-resolve-tracked-pick-core-02.js` | 99 | bbTrackerLifetimeAggregate, bbTrackerHistoryMeta, bbTrackedResultOf, bbTrackedManualState, rows, rec, l, live and 15 more | 14, 90, 584, 592, 593, 595, 598, 633, 634, 1255 | open |
| 597 | `parts/10-tracked-picks/06-resolve-tracked-pick-core-03.js` | 70 | bbTrackedEvidence, bbCompareEvidenceArrays, bbTrackedFixtureConflict, bbTrackedPickCanonical, bbSameContent, bbTrackedPickBase, bbTrackedConflictOf, bbTrackedMakeConflict and 15 more | 327, 512, 517, 519, 592, 595, 596, 598, 633, 638 | open |
| 598 | `parts/10-tracked-picks/06-resolve-tracked-pick-core-04.js` | 89 | _bbResolveTrackedPickCore, bbTrackerStateCanonStamp, makeDerivedBucket, A, B, mA, settledAfter, undone and 10 more | 13, 519, 584, 591, 592, 596, 597, 602, 605, 630 | open |
| 599 | `parts/10-tracked-picks/06-resolve-tracked-pick-core.js` | 56 | bbTrackerIsOver, bbTrackerRetainArchive, src, cap, now, pruneMs, kept, unsettled and 5 more | 1, 133, 594, 595, 609, 614, 633, 635, 638, 1255 | open |
| 600 | `parts/10-tracked-picks/07-rd-build-tracker-derived-state-from-02.js` | 101 | derivedMapToObject, buildFallbackProfileKey, buildFallbackEnvironmentKey, buildTrackerDerivedStateFromPicks, _bbRdBuildTrackerDerivedStateFromPicks, buildTrackerDerivedState, out, A and 24 more | 392, 441, 489, 591, 595, 601, 602, 679, 743, 1255 | open |
| 601 | `parts/10-tracked-picks/07-rd-build-tracker-derived-state-from-03.js` | 74 | buildTrackerVersionStates, rebuildTrackerDerivedState, bbIsPermaDeletedPick, bbLiveScoreValue, byVersion, version, out, g_lastDerivedUpdatedAt and 28 more | 14, 612, 615, 619, 621, 623, 626, 630, 646, 653 | open |
| 602 | `parts/10-tracked-picks/07-rd-build-tracker-derived-state-from.js` | 100 | finalizeDerivedBucket, collectDerivedSignals, applyResultToDerivedBucket, upsertDerivedBucket, wins, losses, eventPushes, eventDecisive and 21 more | 1, 90, 441, 584, 595, 598, 600, 647, 747, 1255 | open |
| 603 | `parts/10-tracked-picks/08-ensure-tracked-pick-keys-02.js` | 103 | ensureTrackedPickKeys, getConfidenceRank, getTrackedPickEdgeAbsPoints, getEdgeBucketSortRank, labelFromKeyMap, getTrackedPickEdgeBucketLabel, getTrackerImpactKeyFromPickLike, next and 8 more | 316, 441, 473, 486, 492, 540, 604, 606, 644, 679 | open |
| 604 | `parts/10-tracked-picks/08-ensure-tracked-pick-keys-03.js` | 90 | getTrackerImpactLabel, getLatestSeenLineForTrackedPick, getTrackedPickLineMoveProxy, buildSettledPickRecord, getBestPickShadowSortScore, buildBestPickOnlyShadowExperiment, cl, lineAtPick and 18 more | 119, 441, 442, 473, 486, 517, 540, 603, 644, 1255 | open |
| 605 | `parts/10-tracked-picks/08-ensure-tracked-pick-keys-04.js` | 46 | rebuildTrackerStats, all, _divergent, _rec, _timeOf, _settledSorted, _recentWindow, _recentWins and 3 more | 14, 441, 517, 584, 588, 592, 595, 598, 609, 1255 | open |
| 606 | `parts/10-tracked-picks/08-ensure-tracked-pick-keys.js` | 78 | bbTrackerSlimMemory, bbTrackerSlimPick, bbPriceReceiptSummary, bbShadowMeasurementReport, BB_TRACKER_SETTLED_DROP, BB_TRACKER_UPLOAD_DROP, BB_TRACKER_SNAPSHOT_KEEP_MS, g_bbSlimPicks and 16 more | 5, 512, 519, 540, 603, 616, 642, 651, 724, 745 | open |
| 607 | `parts/10-tracked-picks/08b-regrade-saved-picks.js` | 263 | bbRegradeStripPrice, bbRegradeBucket, bbRegradeNum, bbRegradeGrade, bbRegradeText, bbRegradeWasPlay, bbRegradeVerdict, bbRegradeUnderlying and 37 more | 82, 336, 378, 473, 512, 540, 603, 604, 609, 898 | open |
| 608 | `parts/10-tracked-picks/09-normalize-tracker-state-02.js` | 96 | bbRestoreWronglyRepairedPicks, getLeagueRegulationPeriods, bbRepairImplausibleSettledPicks, bbActiveOverflowEntries, bbSplitActive, bbArchiveActiveOverflow, n, r and 12 more | 14, 112, 119, 120, 122, 158, 609, 614, 636, 689 | open |
| 609 | `parts/10-tracked-picks/09-normalize-tracker-state-03.js` | 104 | normalizeAndRetainTrackerState, normalizeTrackerState, st, deletedSignatures, rawActive, rawArchived, ledgerIn, dedupe and 15 more | 14, 131, 295, 391, 471, 502, 506, 607, 608, 611 | open |
| 610 | `parts/10-tracked-picks/09-normalize-tracker-state-04.js` | 16 | ensureFreshBuild, isTrackerStateMeaningfullyEmpty, seenBuild, active, archived | 18, 131 | open |
| 611 | `parts/10-tracked-picks/09-normalize-tracker-state.js` | 82 | repairMisclassifiedNoPlayTrackedPicks, bbStoredScoreImplausible, mutateLive, st, marginMarkets, repaired, lists, res and 12 more | 14, 441, 473, 493, 540, 600, 607, 608, 609, 614 | open |
| 612 | `parts/10-tracked-picks/10-push-tracker-state-to-server-02.js` | 83 | payload, res, _srvErr, _transient, _srvDetail, _stripped, errMsg, isNetworkError and 1 more | 11, 12, 323, 591, 601, 613, 615, 643, 669, 1085 | open |
| 613 | `parts/10-tracked-picks/10-push-tracker-state-to-server-03.js` | 60 | _flushTrackerSaveUnsafe, flushTrackerSave, scheduleTrackerSave, getPersistedTrackerCoverageKeys, trackerHoldsMarket, _sentSig, pushed, merged and 4 more | 11, 14, 580, 587, 589, 601, 614, 619, 643, 690 | open |
| 614 | `parts/10-tracked-picks/10-push-tracker-state-to-server-04.js` | 79 | repairMissingTrackerCoverage, expected, keys, missing, k, deleted, blocked, repairable and 14 more | 322, 360, 591, 599, 605, 608, 611, 613, 619, 636 | open |
| 615 | `parts/10-tracked-picks/10-push-tracker-state-to-server.js` | 100 | pushTrackerStateToServer, _empty, _t3, stateToPush, rawSize, _lean, rest, KEEPALIVE_BUDGET_BYTES and 4 more | 16, 290, 601, 612, 613, 617, 619, 620, 630, 643 | open |
| 616 | `parts/10-tracked-picks/11-tk3-cache-read-02.js` | 83 | bbTk3LeanForUpload, bbTk3PickHash, bbTk3IsTomb, bbTk3Budget, bbTk3CacheRead, o, bytes, must and 11 more | 10, 89, 307, 586, 606, 617, 619, 636, 667, 672 | open |
| 617 | `parts/10-tracked-picks/11-tk3-cache-read-03.js` | 91 | bbTk3CacheWrite, bbTk3SnapCacheRead, bbTk3SnapCacheWrite, bbTk3CachedStateFrom, bbTk3GetManifest, bbTk3DetectMode, chunks, rec and 3 more | 10, 591, 601, 615, 616, 618, 619, 622, 668, 669 | open |
| 618 | `parts/10-tracked-picks/11-tk3-cache-read-04.js` | 19 | bbTk3SeedFromCacheIfEmpty, empty, cache, st | 616, 617, 619, 630, 632 | open |
| 619 | `parts/10-tracked-picks/11-tk3-cache-read.js` | 96 | forceTrackerSaveNow, bbTk3Day, bbTk3IsSettled, bbTk3Key, bbTk3CacheKey, bbTk3Stable, bbTk3HashStr, g_bbRdSaveHold and 22 more | 601, 613, 616, 617, 621, 622, 630, 667, 671, 672 | open |
| 620 | `parts/10-tracked-picks/12-tk3-load-missing-snapshots-02.js` | 92 | bbTk3ReadDeleteQueue, bbTk3WriteDeleteQueue, bbTk3EnsureDeleteQueueLoaded, bbTk3QueueDelete, user, q, items, rec and 7 more | 1, 10, 16, 354, 586, 601, 619, 622, 671, 672 | open |
| 621 | `parts/10-tracked-picks/12-tk3-load-missing-snapshots-03.js` | 96 | bbTk3ServerIndex, bbTk3ApplyAccepted, primeTrackerStateForRun, clearTrackerFollowupRefresh, queueTrackerFollowupRefresh, throttledRefreshBackground, idx, cache and 12 more | 3, 14, 587, 591, 601, 616, 619, 626, 630, 641 | open |
| 622 | `parts/10-tracked-picks/12-tk3-load-missing-snapshots.js` | 100 | bbTk3LoadMissingSnapshots, bbTk3DeleteQueueKey, bbTk3NormalizeDeleteQueue, m, st, all, missing, days and 16 more | 14, 586, 589, 591, 616, 617, 619, 620, 668, 669 | open |
| 623 | `parts/10-tracked-picks/13-refresh-tracker-in-background-02.js` | 101 | bbLiveNormalizeInfo, bbLiveTeamAIsAway, bbLiveOvertimeLabel, bbLivePeriodRowLabel, bbLivePeriodTag, bbLiveClockText, bbLiveInterpolatedInfo, _tickLiveClocks and 18 more | 16, 90, 245, 295, 441, 601, 626, 639, 640, 1077 | open |
| 624 | `parts/10-tracked-picks/13-refresh-tracker-in-background-03.js` | 83 | stopLiveClockTicker, isEspnCompetitionLive, pendingTrackedEventIdsByLeague, bbLivePollDelayMs, scheduleLiveClockPoll, t, state, name and 17 more | 2, 15, 16, 18, 188, 625, 626, 628, 629, 641 | open |
| 625 | `parts/10-tracked-picks/13-refresh-tracker-in-background-04.js` | 28 | pollLiveGameClocks, joined, abortJoinedPoll, mine | 624, 628, 629, 1091 | open |
| 626 | `parts/10-tracked-picks/13-refresh-tracker-in-background.js` | 93 | refreshTrackerInBackground, parseClockToSeconds, secondsToClock, bbLiveRemember, bbLiveEffectivePeriod, _bbRunId, _late, _bbLimit and 25 more | 15, 16, 84, 601, 621, 623, 624, 640, 641, 1255 | open |
| 627 | `parts/10-tracked-picks/14-poll-live-game-clocks-impl-02.js` | 96 | _follow, _euroChanged, _kblChanged, base, _own, comp, completed, _fin and 13 more | 89, 117, 188, 219, 242, 601, 624, 626, 628, 629 | open |
| 628 | `parts/10-tracked-picks/14-poll-live-game-clocks-impl-03.js` | 64 | _pAwayScore, _split, g_bbHydrateGood, g_bbHydrateMiss | 245, 290, 307, 601, 624, 627, 629, 630, 632, 680 | open |
| 629 | `parts/10-tracked-picks/14-poll-live-game-clocks-impl.js` | 52 | freshLiveGameClocks, _pollLiveGameClocksImpl, _liveClockSignal, mine, _stageAbort, _ownPoll, _scheduleIfStandalone, byLeague and 6 more | 242, 307, 591, 601, 624, 625, 627, 628, 639, 1091 | open |
| 630 | `parts/10-tracked-picks/15-hydrate-tracked-picks-02.js` | 93 | createEmptyTrackerState, serverHasState, mergedState, _bbRepair, localPendingActive, serverPendingActive, mergedPendingActive, serverActiveCount and 22 more | 14, 131, 584, 587, 589, 601, 619, 628, 631, 632 | open |
| 631 | `parts/10-tracked-picks/15-hydrate-tracked-picks-03.js` | 90 | getPendingActivePickCount, bbOpenPickCount, getTrackerActivePickCount, getTrackerArchivedPickCount, getTrackerPickStamp, trackedLineSegment, makeTrackerActiveMergeKey, bbTrackerBuildMergeKey and 28 more | 14, 90, 269, 276, 327, 441, 630, 632, 638, 689 | open |
| 632 | `parts/10-tracked-picks/15-hydrate-tracked-picks.js` | 99 | hydrateTrackedPicks, myGen, myPromise, _m, _fromStart, localState, _liveNow, hadLocalState and 3 more | 3, 12, 591, 601, 619, 628, 630, 631, 667, 669 | open |
| 633 | `parts/10-tracked-picks/16-reconcile-tracker-bucket-conflicts-02.js` | 69 | mergeTrackerActivePicks, mergeTrackerArchivedPicks, isTrackedPickSettled, resolveTrackedPick, merged, settledArchivedKeys, takenBack, m and 6 more | 596, 597, 599, 608, 609, 634, 636, 638, 651, 681 | open |
| 634 | `parts/10-tracked-picks/16-reconcile-tracker-bucket-conflicts-03.js` | 68 | reconcileTrackerBucketConflicts, active, archived, archivedBySlot, slotKey, activeBySlot, archiveSlotKey, archivedPick and 13 more | 136, 588, 590, 592, 596, 609, 633, 638, 690, 724 | open |
| 635 | `parts/10-tracked-picks/16-reconcile-tracker-bucket-conflicts-04.js` | 81 | archiveExpiredTrackedPicks, bbTrackerRepairWomensLeaguePurge, active, archived, now, cutoffMs, stripHeavyData, lean and 15 more | 14, 15, 90, 136, 300, 301, 589, 592, 599, 601 | open |
| 636 | `parts/10-tracked-picks/16-reconcile-tracker-bucket-conflicts.js` | 77 | eventStillHasPendingPicks, isPeriodAutoSettleMarket, lockDeletedPickKeys, bbKeyTwins, isPickDeleted, mergeTrackerStates, eid, active and 18 more | 1, 2, 5, 601, 608, 616, 637, 653, 672, 712 | open |
| 637 | `parts/10-tracked-picks/17-tracker-repair-sweep.js` | 81 | bbTrackerRepairIsStalePending, bbTrackerRepairVoid, bbTrackerRepairSweep, status, gameTs, seen, at, state and 9 more | 14, 136, 605, 620, 630, 631, 635, 636, 638, 651 | open |
| 638 | `parts/10-tracked-picks/18-sort-tracked-picks-by-status-and.js` | 85 | safeParseDate, makeTrackedSignature, getTrackedPickTimeMs, isTrackedPickLiveOnPage, getTrackedPickListGroup, bbScheduledFixtureStartMs, bbIsFutureFixtureDate, bbSortTrackedPicksByStatusAndStartTime and 12 more | 12, 130, 200, 220, 258, 327, 517, 593, 631, 639 | open |
| 639 | `parts/10-tracked-picks/19-render-tracked-picks-02.js` | 101 | renderTrackedPicks, summaryEl, emptyEl, wrapEl, bodyEl, active, archived, _recentArchivedSettled and 31 more | 12, 473, 517, 595, 623, 638, 640, 641, 653, 1085 | open |
| 640 | `parts/10-tracked-picks/19-render-tracked-picks-03.js` | 96 | bbKeepFocus, bbReportViewKey, _pendingLabel, _liveBlock, _regP2, _curP2, safeClock, _lq and 26 more | 14, 143, 486, 623, 626, 639, 641, 646, 650, 1255 | open |
| 641 | `parts/10-tracked-picks/19-render-tracked-picks.js` | 97 | lockPageBehindTracker, unlockPageBehindTracker, startTrackerHousekeepingTicker, stopTrackerHousekeepingTicker, openTrackerModal, closeTrackerModal, isRetainedMarketKey, bbTrackerLeagueLabel and 13 more | 3, 18, 621, 624, 626, 639, 640, 647, 1077, 1255 | open |
| 642 | `parts/10-tracked-picks/20-tracker-look-02.js` | 61 | bbTrackerSummarySnapshot, bbRenderTrackerSummaryHeader, bbEdgePctText, kept, pool, buckets, open, k and 7 more | 12, 441, 584, 592, 595, 601, 606, 639, 643, 1255 | open |
| 643 | `parts/10-tracked-picks/20-tracker-look.js` | 66 | bbSetTrackerSyncError, bbScheduleSyncRetry, bbSyncRetryIfNeeded, bbTrackerLook, g_bbTrackerSyncError, _quiet, g_bbSyncRetryNeeded, g_bbSyncRetryAttempt and 7 more | 14, 16, 141, 491, 592, 612, 613, 615, 642, 671 | open |
| 644 | `parts/10-tracked-picks/21-render-tracker-analytics-1-market-label-02.js` | 101 | statusFromTeamRow, getReviewStatusClass, makeReviewItem, key, won, allMarkets, allLeagues, marketRows and 35 more | 1, 429, 441, 473, 540, 603, 604, 645, 646, 647 | open |
| 645 | `parts/10-tracked-picks/21-render-tracker-analytics-1-market-label-03.js` | 21 | weakTeam, strongTeam, teamDisplayRows, marketDisplayRows, leagueDisplayRows | 473, 519, 540, 644, 646, 647, 735, 745, 770, 1077 | open |
| 646 | `parts/10-tracked-picks/21-render-tracker-analytics-1-market-label.js` | 100 | renderTrackerAnalytics, marketLabel, formatPct, buildRecord, buildGroupedRows, _page, panel, currentView and 15 more | 18, 141, 595, 601, 640, 644, 645, 647, 1093, 1102 | open |
| 647 | `parts/10-tracked-picks/22-render-tracker-analytics-2-report-body-html.js` | 11 | reportBodyHtml, engineStatus, statusClass, diag, nA, nB, edge, _geSig | 143, 434, 438, 595, 641, 644, 645, 646, 653, 1255 | open |
| 648 | `parts/10-tracked-picks/23-refresh-tracker-signal-snapshot-02.js` | 101 | refreshTrackerSignalSnapshot, getAllSettledTrackedPicks, getPickSideFromText, formatMarginPickForDisplay, entry, allSettled, stored, priorFreezeTs and 14 more | 158, 262, 290, 308, 326, 401, 452, 495, 500, 650 | open |
| 649 | `parts/10-tracked-picks/23-refresh-tracker-signal-snapshot-03.js` | 93 | bbMarginPickEnsureLine, formatTotalsPickWithLine, applySoftTrackerInfluenceToPicks, bbIsGenericSrFallbackLeague, text, upper, _wl, _wm and 17 more | 14, 89, 90, 117, 242, 327, 372, 441, 540, 595 | open |
| 650 | `parts/10-tracked-picks/23-refresh-tracker-signal-snapshot.js` | 96 | getEmpiricalPriorWinRate, loadTrackerSignalSnapshot, saveTrackerSignalSnapshot, computeTrackerSignalBuckets, getTrackerPosteriorWinProbFromSnapshot, engineLines, trackerLines, relevant and 22 more | 14, 89, 143, 182, 640, 646, 647, 648, 649, 651 | open |
| 651 | `parts/10-tracked-picks/24-handle-tracked-picks-action-click-02.js` | 87 | handleTrackedPicksActionClick, target, deleteBtn, encoded, sig, dispToggle, pid, encodedSettleSig and 11 more | 18, 473, 495, 517, 536, 584, 595, 601, 653, 691 | open |
| 652 | `parts/10-tracked-picks/24-handle-tracked-picks-action-click-03.js` 🔒 | 88 | bbEspnNotPlayed, bbEarlySure, bbLiveGame, bbCountNow, bbTotalSide, bbSettleDecided, t, name and 22 more | 119, 149, 157, 158, 159, 165, 693, 697, 700, 1238 | open |
| 653 | `parts/10-tracked-picks/24-handle-tracked-picks-action-click.js` | 90 | hideTrackerDeleteConfirm, showTrackerDeleteConfirm, applyTrackedPickDeletion, deleteTrackedPickBySignature, bbSigEncode, bbSigDecode, overlay, resolver and 9 more | 14, 18, 512, 517, 540, 601, 636, 639, 647, 651 | open |
| 654 | `parts/10-tracked-picks/25-competition-matches-tracked-pick.js` | 71 | bbTrackedCompetitionIds, bbTrackedCompetitionIdentity, bbCompetitionMatchesTrackedPick, out, v, c, fixture, snapFixture and 27 more | 24, 90, 130, 277, 638, 652, 695, 697, 698, 797 | open |
| 655 | `parts/10-tracked-picks/26-archive-pull-02.js` | 62 | bbArchiveFetch, bbArchiveHexOf, bbArchivePush, g_bbArchiveGzipBlocked | 148, 591, 656, 658, 659, 661, 663, 666, 669, 672 | open |
| 656 | `parts/10-tracked-picks/26-archive-pull-03.js` | 86 | bbArchivePull, bbArchiveWriteRecord, bbArchiveRowIdentity, _bbArchiveScore, _bbArchiveFin, __bbArchivePullMemo | 591, 595, 655, 657, 658, 659, 660, 661, 663, 666 | open |
| 657 | `parts/10-tracked-picks/26-archive-pull-04.js` | 78 | bbArchiveCaptureWindowIdentities, bbArchiveBuildPickRecord | 14, 130, 137, 441, 651, 656, 658, 660, 679 | open |
| 658 | `parts/10-tracked-picks/26-archive-pull.js` | 101 | bbArchiveAlertThrottled, bbArchivePermanentFailure, bbArchiveUser, bbArchiveUrl, bbArchiveLog, bbArchiveCanonical, bbArchiveFingerprint, bbArchiveChecksum and 26 more | 5, 492, 655, 656, 659, 660, 661, 662, 663, 666 | open |
| 659 | `parts/10-tracked-picks/27-archive-flush-samples-02.js` | 101 | bbArchiveMarkSignaturesVerified, bbArchiveWriteAndVerifyPick, bbArchiveFlushSamples | 147, 290, 591, 595, 636, 655, 656, 658, 660, 662 | open |
| 660 | `parts/10-tracked-picks/27-archive-flush-samples-03.js` | 91 | bbArchiveIsPhone, bbArchiveVerifyPendingPicks, bbArchiveOnPicksChanged, bbArchiveLeanPick, bbArchiveLeanPicks, bbArchiveBodyFromTrackerState, bbArchiveStableTrackerBody, bbArchiveRestorePicks and 1 more | 147, 290, 589, 591, 636, 639, 658, 661, 662, 666 | open |
| 661 | `parts/10-tracked-picks/27-archive-flush-samples-04.js` | 33 | bbArchivePushTrackerState | 290, 591, 655, 656, 658, 660, 666, 932, 1091 | open |
| 662 | `parts/10-tracked-picks/27-archive-flush-samples.js` | 99 | bbArchiveEmptyQueue, bbArchiveParseQueue, bbArchiveQueueMerge, bbArchiveEnsureQueueReady, bbArchiveLoadQueue, bbArchiveSaveQueue, bbArchiveQueueHas, bbArchiveQueueInsert and 4 more | 9, 10, 182, 609, 658, 659, 660, 664, 890, 901 | open |
| 663 | `parts/10-tracked-picks/28-add-tracked-picks-02.js` | 65 | bbArchiveResolveConfig, bbArchiveBuildConfigSnapshot, bbArchiveStableConfigsBody, bbArchiveBackupConfigs, __bbArchiveLastTick | 90, 290, 505, 655, 656, 658, 660, 666, 679, 719 | open |
| 664 | `parts/10-tracked-picks/28-add-tracked-picks-03.js` | 90 | loadTrackedPicks, saveTrackedPicks, addTrackedPicks, current, archived, changed, accepted, p and 6 more | 14, 441, 503, 512, 517, 580, 589, 591, 631, 665 | open |
| 665 | `parts/10-tracked-picks/28-add-tracked-picks-04.js` | 52 | h2hGameTimeMs, bbFirstScore, h2hGameTotalPts, archivedIdx, _made, persistencePromise, raw, n and 4 more | 201, 369, 384, 385, 388, 441, 446, 512, 639, 664 | open |
| 666 | `parts/10-tracked-picks/28-add-tracked-picks.js` | 87 | bbArchiveScheduleTrackerBackup, bbArchiveBackupLedger, bbArchiveBoot, g_bbArchiveTrackerFails, g_bbArchiveTrackerNextAt | 290, 452, 491, 655, 656, 658, 660, 661, 663, 664 | open |
| 667 | `parts/10-tracked-picks/29-tk3-fetch-server-state-inner-02.js` | 54 | bbTk3FetchChunks, bbTk3Serialize, bbTk3FetchServerState, got, bundles, maxConcurrent, nextBundle, workers and 5 more | 2, 5, 591, 615, 616, 619, 632, 668, 669, 671 | open |
| 668 | `parts/10-tracked-picks/29-tk3-fetch-server-state-inner-03.js` | 84 | bbTk3FetchServerStateInner, bbTk3PushDelta, manifest, user, cache, ids, need, removed and 9 more | 1, 14, 584, 586, 615, 616, 617, 619, 622, 667 | open |
| 669 | `parts/10-tracked-picks/29-tk3-fetch-server-state-inner.js` | 76 | withTrackerCacheBust, fetchTrackerJson, _armedFetch, u, joiner, _budget, _deadline, method and 8 more | 11, 20, 612, 617, 622, 632, 667, 670, 1185, 1216 | open |
| 670 | `parts/10-tracked-picks/30-tk3-push-delta-inner-02.js` | 99 | chosenItems, trial, delChunk, single, refetch, _rdLastPostAt, b, body and 4 more | 11, 591, 619, 636, 643, 669, 671, 672 | open |
| 671 | `parts/10-tracked-picks/30-tk3-push-delta-inner-03.js` | 82 | _transient, _srvDetail, keptSet, prevRevs, dk, row, m, ids and 1 more | 617, 619, 620, 621, 636, 643, 667, 668, 670, 672 | open |
| 672 | `parts/10-tracked-picks/30-tk3-push-delta-inner.js` | 100 | bbTk3PushDeltaInner, cache, _revBefore, _revSteps, _breath, idx, deletedList, items and 22 more | 3, 538, 601, 615, 616, 619, 620, 636, 670, 671 | open |
| 673 | `parts/10-tracked-picks/31-live-fetch-json.js` 🔒 | 63 | bbLiveEspnDateKeys, bbLiveFetchJson, keys, addTs, d, parts, g, active and 4 more | 90, 117, 148, 152, 498, 591, 638 | open |
| 674 | `parts/10-tracked-picks/32-build-tracked-pick-payload-1-snapshot-02.js` | 100 | getSampleTierForMarket, getProjectionOnlyForMarket, _slimSide, _ap, marketKey, side, grade, isABQualified | 14, 131, 201, 441, 473, 487, 503, 506, 676, 679 | open |
| 675 | `parts/10-tracked-picks/32-build-tracked-pick-payload-1-snapshot-03.js` | 67 | getHasH2HForMarket, getVolatilityBucket, getInjuryBucketForPayload, getEdgeBucket, getLineBucket, v, injA, injB and 6 more | 93, 441, 503, 504, 676, 679, 739, 770 | open |
| 676 | `parts/10-tracked-picks/32-build-tracked-pick-payload-1-snapshot.js` | 73 | buildTrackedPickPayload, fixtureMeta, _bbTeamAIsAway, _bbTeamAName, _bbTeamBName, _bbTeamAId, _bbTeamBId, rawEventId and 10 more | 14, 269, 290, 295, 411, 441, 540, 542, 674, 677 | open |
| 677 | `parts/10-tracked-picks/33-build-tracked-pick-payload-2-payload-02.js` | 67 |  | 154, 316, 441, 604, 648, 676, 679, 746, 1017, 1106 | open |
| 678 | `parts/10-tracked-picks/33-build-tracked-pick-payload-2-payload-03.js` | 79 | content | 1, 5, 6, 8, 90, 181, 433, 441, 679, 746 | open |
| 679 | `parts/10-tracked-picks/33-build-tracked-pick-payload-2-payload.js` | 68 | getPaceRiskForMarket, getDefFloorForMarket, sampleTier, projectionOnly, hasH2H, volatilityValue, volatilityBucket, injuryBucket and 15 more | 119, 130, 489, 600, 603, 674, 675, 677, 678, 787 | open |
| 680 | `parts/10-tracked-picks/34-auto-picks-02.js` | 32 | importAuto, waiting, __bbAutoImportBusy, __bbAutoImportLast, bbAutoPicks | 3, 14, 186, 440, 512, 619, 628, 681, 1005, 1091 | open |
| 681 | `parts/10-tracked-picks/34-auto-picks.js` | 101 | bbAutoPicksInstall, loadDone, saveDone, slotKey, onMain, relock, mainOf, toMainLine and 5 more | 14, 473, 512, 517, 540, 604, 605, 619, 680, 1234 | open |
| 682 | `parts/10-tracked-picks/35-tracker-fullscreen-02.js` | 48 | check, consider, queue, install, __v4Fullscreen | 115, 683, 745, 887, 1243 | open |
| 683 | `parts/10-tracked-picks/35-tracker-fullscreen.js` | 101 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 11 more | 473, 682, 1044, 1243 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 684 | `parts/11-settle-picks/01-shadow-settle-from-competition.js` | 66 | bbShadowSettle, bbShadowSettleFromCompetition, arr, a, open, comps, homes, home and 12 more | 353, 356, 441, 608, 652, 693, 697, 1085 | open |
| 685 | `parts/11-settle-picks/02-validate-manual-settlement-score-02.js` | 94 | promptManualSettleValue, overlay, titleEl, matchEl, marketEl, inputEl, okBtn, cancelBtn and 15 more | 416, 652, 686, 688, 691, 740, 888, 1246 | open |
| 686 | `parts/11-settle-picks/02-validate-manual-settlement-score-03.js` | 99 | bbValidateManualSettlementScore, norm, onBackdrop, onKey, el, finalStatus, mk, scoreText and 12 more | 23, 147, 311, 441, 443, 519, 604, 652, 685, 688 | open |
| 687 | `parts/11-settle-picks/02-validate-manual-settlement-score-04.js` | 84 | side, implied, sideToken, lineVal, teamAMargin, cover, total, winnerWins and 5 more | 147, 441, 451, 519, 604, 686 | open |
| 688 | `parts/11-settle-picks/02-validate-manual-settlement-score.js` | 79 | isTrackerSupportedLeague, isWinnerMarketKey, bbMoreManual, manualSettlePlaceholder, manualSettleMarketLabel, combineManualTeamScores, normalizeManualSettleValue, bbSetManualSettlementViewportLock and 16 more | 88, 89, 90, 649, 678, 685, 686, 693, 713, 956 | open |
| 689 | `parts/11-settle-picks/03-apply-manual-settlement-to-tracked-pick-02.js` | 100 | applyManualSettlementToTrackedPick, _livePick, normalizedStatus, nowIso, extraScore, touchedPick, matchesSig, active and 8 more | 14, 586, 599, 608, 631, 635, 651, 686, 690, 691 | open |
| 690 | `parts/11-settle-picks/03-apply-manual-settlement-to-tracked-pick-03.js` | 60 | reconciled, _bbIdle, _oosResult2 | 14, 136, 323, 601, 605, 613, 689, 708, 748, 1085 | open |
| 691 | `parts/11-settle-picks/03-apply-manual-settlement-to-tracked-pick.js` | 101 | settleTrackedPick, settleTrackedPickManualFull, pick, _sigMatch, score, _validation, _newClosing, _clvHint and 17 more | 14, 441, 486, 604, 631, 647, 651, 685, 686, 689 | open |
| 692 | `parts/11-settle-picks/04-is-pick-period-complete-02.js` | 32 | isPickPeriodComplete, marketKey, key, isPeriodMarket, regP, p, clock, clockAtZero and 5 more | 652, 695, 697, 705, 710, 711, 792, 793, 1017 | open |
| 693 | `parts/11-settle-picks/04-is-pick-period-complete.js` | 87 | bbEarlyWrong, bbFinalSettled, bbFinalToCheck, bbEarlySettled, bbCheckWithFinal, bbEarlyToCheck, D, holds and 13 more | 89, 270, 307, 353, 624, 636, 652, 697, 713, 1238 | open |
| 694 | `parts/11-settle-picks/05-apply-auto-settle-status.js` | 47 | bbIsCommitSafeSettlementStatus, applyAutoSettleStatus, queueSettleSave, g_settleSaveTimer, g_settleSavePicks, batch | 519, 586, 601, 619, 636, 651, 652, 693, 697, 711 | open |
| 695 | `parts/11-settle-picks/06-settle-pending-picks-from-competition-02.js` | 88 | bbSettleScoresFromCompetition, bbSettleIsH1Market, bbTwoSides, bbWholeScore, bbSettleFtPlausible, bbSettleH1Plausible, comps, ftH and 20 more | 119, 191, 270, 441, 608, 697, 698, 699, 701, 705 | open |
| 696 | `parts/11-settle-picks/06-settle-pending-picks-from-competition-03.js` | 67 | bbSettleFinalPeriodsReconcile, bbNotPlayedKind, bbSettleExplicitVoid, competitors, home, away, regP, h and 6 more | 172, 608, 693, 697, 698, 711, 792, 793, 797, 1229 | open |
| 697 | `parts/11-settle-picks/06-settle-pending-picks-from-competition.js` | 89 | bbStatsSoon, settlePendingPicksFromCompetition, bbSettleNum, g_bbStatsTimer, explicitFinal, settlementCompetition, eid, active and 18 more | 131, 141, 441, 591, 605, 652, 693, 694, 695, 696 | open |
| 698 | `parts/11-settle-picks/07-settle-gate-02.js` | 97 | settleTrackedPickFromCompetition, bbScNorm, _qh, _reconcile, sides, fits, _gate, grade and 1 more | 346, 353, 441, 451, 654, 680, 695, 696, 699, 701 | open |
| 699 | `parts/11-settle-picks/07-settle-gate-03.js` | 91 | bbScNameMatch, bbScPeriodOfMarket, bbPeriodScorelineForPick, bbFinalWord, p, t, raw, key and 18 more | 346, 411, 417, 491, 608, 624, 652, 695, 698, 1235 | open |
| 700 | `parts/11-settle-picks/07-settle-gate-04.js` | 15 | bbIsCompetitionFinalStatus, status, type, statusText, state, name | 270, 627, 652, 693, 695, 697, 699, 701, 705, 709 | open |
| 701 | `parts/11-settle-picks/07-settle-gate.js` | 46 | bbSettleGate, _mk, _periodDependent, _periods, _eligibility, final, sumFits, sc and 6 more | 119, 139, 147, 346, 378, 441, 519, 608, 695, 698 | open |
| 702 | `parts/11-settle-picks/08-settle-tracked-pick-from-competition-core-02.js` | 101 | _more, actualWinnerSide, predTxt, pickedHomeAtCreation, pickedAwayAtCreation, predictedTeamId, predictedWinnerSide, predUp and 19 more | 131, 518, 608, 699, 703, 705, 793, 1246 | open |
| 703 | `parts/11-settle-picks/08-settle-tracked-pick-from-competition-core-03.js` | 94 | isWin, _q1Home, _qi, _qt, _wt, _wIsA, _wA, _nm and 6 more | 131, 356, 608, 699, 702, 704, 705, 793 | open |
| 704 | `parts/11-settle-picks/08-settle-tracked-pick-from-competition-core-04.js` | 49 | _wWentOver, _wWin, pickSide, fromText, said, isOver, isUnder, engineGrade | 131, 648, 703, 705, 1081 | open |
| 705 | `parts/11-settle-picks/08-settle-tracked-pick-from-competition-core.js` | 100 | _settleTrackedPickFromCompetitionCore, completed, state, status, competitors, _curPeriod, _liveMeta, _feedRegP and 24 more | 88, 131, 356, 441, 608, 624, 648, 695, 702, 703 | open |
| 706 | `parts/11-settle-picks/09-record-settled-results-now-02.js` | 75 | _ei, share, _bEntries, _recent, _brier, _bins, bi, _ece and 8 more | 23, 90, 441, 519, 584, 595, 638, 648, 651, 707 | open |
| 707 | `parts/11-settle-picks/09-record-settled-results-now-03.js` | 43 | _learnLeague, lg, _snapResult | 3, 584, 595, 648, 706, 741, 744, 748, 1106 | open |
| 708 | `parts/11-settle-picks/09-record-settled-results-now.js` | 91 | bbTrackerResultDue, bbRealGameIds, bbAccuracyName, bbForgetSettledResult, bbRecordSettledResults, bbRecordSettledResultsNow, BB_GAME_CAN_END_MS, g_bbResultAskedAt and 23 more | 5, 84, 441, 473, 496, 517, 604, 690, 713, 1091 | open |
| 709 | `parts/11-settle-picks/10-refresh-tracked-pick-results-02.js` | 95 | data, competition, url, _sumKey, _rdNetErr, _rdDirect, _directCtrl, _directTimer and 9 more | 90, 136, 152, 218, 242, 591, 700, 710, 713 | open |
| 710 | `parts/11-settle-picks/10-refresh-tracked-pick-results-03.js` | 54 | livePendingPicks, lp, data, competition, _dbgKey, apiFinal, clock, period and 8 more | 90, 601, 604, 608, 651, 692, 700, 709, 711, 712 | open |
| 711 | `parts/11-settle-picks/10-refresh-tracked-pick-results-04.js` | 80 | _explicitVoid, settled, _liveMeta, _isLiveNow, _isHalf, _existingLive, _rlCompetitors, _rlHome and 6 more | 89, 245, 586, 601, 604, 608, 624, 626, 636, 710 | open |
| 712 | `parts/11-settle-picks/10-refresh-tracked-pick-results-05.js` | 58 | _isPeriodMarket, midSettled, keysToDelete, archivedChanged, __bbSettlePassAt | 3, 586, 591, 601, 604, 605, 619, 635, 636, 710 | open |
| 713 | `parts/11-settle-picks/10-refresh-tracked-pick-results.js` | 100 | refreshTrackedPickResults, _bbSummaryOnce, active, archived, allBuckets, changed, changedPicks, _askNow and 10 more | 89, 90, 117, 189, 242, 267, 693, 708, 709, 1087 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 714 | `parts/12-learner/01-learners-are-fully-automatic.js` | 93 | isActive, blocked, allowsMutation, ENABLED, VERSION, initAt, blockedLog, entry and 6 more | 281, 283, 292, 321, 601, 644, 721, 729, 730, 813 | open |
| 715 | `parts/12-learner/02-get-market-calibration-correction.js` | 76 | bbGetMarketCalibrationCorrection, bbApplyMarketCalibrationBin, p, strength, _cutMs, _asOfActive, raw, map and 12 more | 14, 23, 90, 327, 441, 603, 607, 652, 681, 693 | open |
| 716 | `parts/12-learner/03-tunable-param-registry-02.js` | 101 |  | 147, 175, 378, 495, 600, 1074 | open |
| 717 | `parts/12-learner/03-tunable-param-registry-03.js` | 101 |  | 147, 434, 436, 473, 519, 807, 812, 877, 988, 1017 | open |
| 718 | `parts/12-learner/03-tunable-param-registry-04.js` | 83 |  | 87, 378, 473, 725, 857, 956 | open |
| 719 | `parts/12-learner/03-tunable-param-registry.js` | 101 | injuryOpponentBoostMultiplier, resolveFtSeries, inj, f, BB_LIVE_FORM_WINDOW, limit, contextData, manual and 2 more | 82, 84, 275, 327, 392, 407, 491, 503, 506, 535 | open |
| 720 | `parts/12-learner/04-set-tunable-param-02.js` | 98 | loadTunableParamLeagueOverrides, saveTunableParamLeagueOverrides, bbStaticSeedVolLimit, pruneUnverifiedLeagueOverrideDrift, raw, parsed, normalized, originalOverrides and 14 more | 29, 82, 84, 90, 93, 441, 721, 722, 723, 725 | open |
| 721 | `parts/12-learner/04-set-tunable-param-03.js` | 87 | getTunableParam, setTunableParam, entry, rawMarket, marketKey, overrideValue, resolveMarketOverride, mo and 10 more | 84, 90, 145, 387, 406, 438, 441, 722, 723, 729 | open |
| 722 | `parts/12-learner/04-set-tunable-param-04.js` | 49 | leagueKey, existing, was | 90, 360, 720, 721, 723, 729 | open |
| 723 | `parts/12-learner/04-set-tunable-param.js` | 77 | bbClampRegistryValue, loadTunableParamRegistryOverrides, saveTunableParamRegistryOverrides, TUNABLE_PARAM_REGISTRY_STORAGE_KEY, entry, hasRange, n, fallback and 9 more | 93, 441, 719, 720, 721, 722, 724, 725, 726, 728 | open |
| 724 | `parts/12-learner/05-mark-tuner-proposal-freshness-02.js` | 86 | createTunerProposalRecord, persistTunerProposalRecord, validateTunableParamValue, bbLeagueOverrideStamp, scope, createdAt, candidateConfigHash, proposalId and 4 more | 12, 389, 441, 495, 517, 536, 725, 726, 729, 742 | open |
| 725 | `parts/12-learner/05-mark-tuner-proposal-freshness.js` | 90 | getTunerScopeKey, getTunerConfigSnapshot, getConfigFingerprintSafe, getStoredTunerProposalRaw, markTunerProposalFreshness, getTunerProposalStatus, recordTunerAppliedHistory, TUNER_REQUIRED_SAMPLE and 14 more | 1, 25, 90, 154, 724, 726, 727, 729, 742, 746 | open |
| 726 | `parts/12-learner/06-apply-tuner-proposal-02.js` | 98 | _metaSnapshot, appliedAt, appliedRecord, rollback, snap, _rbOk, _propMk, _entry and 3 more | 658, 719, 720, 723, 724, 725, 727, 729, 814, 815 | open |
| 727 | `parts/12-learner/06-apply-tuner-proposal-03.js` | 73 | getParam, b, canaries, openTrial, first, _rbComplete | 87, 153, 175, 392, 434, 451, 725, 726, 729, 741 | open |
| 728 | `parts/12-learner/06-apply-tuner-proposal-04.js` | 31 | initLeagueOverridesFromDefaults, seedIfAbsent, edgeRegistryDefaults, defaultEdgeRow, edgeParamByField, lk, value | 29, 82, 93, 441, 719, 723 | open |
| 729 | `parts/12-learner/06-apply-tuner-proposal.js` | 96 | applyTunerProposal, _frzG18, scopeKey, rawProposal, proposal, forMarket, scopeLeague, validated and 7 more | 1, 350, 352, 391, 721, 724, 725, 726, 727, 874 | open |
| 730 | `parts/12-learner/07-refresh-all-market-ece-from-tracker-02.js` | 92 | recordMarketECE, recordMarketCalibrationBins, refreshAllMarketECEFromTracker, _frzG21, map, lk, mk, modelVersion and 7 more | 1, 90, 185, 192, 389, 390, 441, 595, 651, 731 | open |
| 731 | `parts/12-learner/07-refresh-all-market-ece-from-tracker.js` | 81 | getTotalSettledCountForLeagueMarket, testConfigurationSignificance, calculateCalibrationMetrics, bbPlainStore, all, lk, mk, nc and 20 more | 90, 441, 581, 595, 648, 651, 725, 730, 741 | open |
| 732 | `parts/12-learner/08-edge-mining-02.js` | 67 | bbEdgeMining, fin, wilson, p, bandOf, L, venueOf, sd and 17 more | 441, 888, 903 | open |
| 733 | `parts/12-learner/08-edge-mining-03.js` | 48 |  | 735 | open |
| 734 | `parts/12-learner/08-edge-mining.js` | 97 | bbMatchupProfiles, fin, wilson, p, out, list, buckets, totalRows and 11 more | 441, 466, 735, 770, 888, 903 | open |
| 735 | `parts/12-learner/09-start-finish-tendency-02.js` | 69 | updateEnginePerformanceScore, MIN_N, log, saved, decisive, withProb, badge, fill and 8 more | 18, 131, 432, 441, 473, 598, 602, 644, 645, 647 | open |
| 736 | `parts/12-learner/09-start-finish-tendency-03.js` | 68 | parseFinalScore, s, m, home, n | 595, 740, 1077 | open |
| 737 | `parts/12-learner/09-start-finish-tendency.js` | 94 | bbStartFinishTendency, fin, wilson, p, tendOf, m, picked, out and 14 more | 441, 735, 770, 888, 903 | open |
| 738 | `parts/12-learner/10-evaluate-pick-with-params-02.js` | 64 | buildRecordFromEval, _seededRandom, seededShuffle, assertInvariant, computeRMSE, base, s, rnd and 8 more | 441, 501, 504, 581, 584, 739, 741, 1070 | open |
| 739 | `parts/12-learner/10-evaluate-pick-with-params-03.js` | 93 | pairedBootstrapTest, buildWalkForwardFolds, benjaminiHochbergFilter, n, deltas, meanDelta, rnd, reps and 24 more | 603, 675, 681, 738, 741, 742, 806, 812, 813, 814 | open |
| 740 | `parts/12-learner/10-evaluate-pick-with-params.js` | 96 | actualForMarket, evaluatePickWithParams, mk, raw, s, parsed, looksScoreline, n and 14 more | 273, 441, 595, 604, 648, 685, 686, 691, 741, 786 | open |
| 741 | `parts/12-learner/11-run-coordinate-ascent-tuner-02.js` | 94 | runCoordinateAscentTuner, settledUniverse, settled, minRequired, _tunerSeed, walkForwardFolds, _finalFold, trainPicks and 33 more | 1, 90, 290, 638, 727, 738, 739, 740, 742, 744 | open |
| 742 | `parts/12-learner/11-run-coordinate-ascent-tuner-03.js` | 96 | promo, _bhUniverse, survivors, survivorIds, finalPromotions, oneStep, _scopeLeague, _sampleCount and 4 more | 595, 646, 724, 725, 739, 741, 743, 812 | open |
| 743 | `parts/12-learner/11-run-coordinate-ascent-tuner-04.js` | 48 | getPhase2ActivationState, TRACKER_SOFT_EFFECTS, PHASE2_CONTROL, PHASE2_ACTIVATION_RULES, derived, settled, marketSideSignals, profileSignals and 6 more | 14, 569, 586, 591, 600, 646, 649, 742, 745, 799 | open |
| 744 | `parts/12-learner/11-run-coordinate-ascent-tuner.js` | 65 | _getCanaryHealth, checkTunerCanaries, canaries, c, league, health, newSettledSinceApply, stored and 2 more | 1, 90, 156, 595, 646, 648, 707, 720, 741, 1106 | open |
| 745 | `parts/12-learner/12-observed-league-margin-threshold.js` | 66 | bbVerifiedLeagueParam, bbProtectedEdgeFloor, bbObservedLeagueMarginThreshold, _bbLeagueFtEdge, _ro, lk, e, P and 23 more | 1, 11, 13, 14, 82, 90, 125, 327, 554, 595 | open |
| 746 | `parts/12-learner/13-get-live-config-fingerprint.js` | 69 | normalizeModelVersion, getCurrentModelVersion, getCurrentPipelineCompatId, bbPipelineCompatIdOf, getLiveConfigFingerprint, djb2Hash, bbCanonicalJson, bbCyrb53 and 14 more | 86, 90, 442, 560, 586, 595, 677, 678, 725, 790 | open |
| 747 | `parts/12-learner/14-get-bucket-reliability-score.js` | 48 | getBucketReliabilityScore, getBucketReliabilityTier, getStabilizedBucketWinRate, getBucketSignalStrength, getBucketSignalDirection, getBucketActionability, n, w and 5 more | 441, 602, 770 | open |
| 748 | `parts/12-learner/15-collapse-picks-to-event-observations.js` | 85 | bbCollapsePicksToEventObservations, bbMeanEventWinFraction, bbEventMeanStandardError, runOutOfSampleValidation, persistOutOfSampleValidationResult, groups, outcome, directEventId and 15 more | 89, 90, 327, 595, 690, 707, 724, 735, 814, 1106 | open |
| 749 | `parts/12-learner/16-line-score.js` | 10 | bbLineScore, x, BB_MIN_WIN_RATE | 88, 468, 805, 825, 828, 839, 841, 913 | open |
| 750 | `parts/12-learner/17-learner-1-al-safe-clone-02.js` | 93 | bbALInvalidateCaches, bbALMarkSizeEstimateDirty, bbALNum, bbALDateMs, bbALNormalizeName, bbALEscape, bbALSafeClone, bbALCanonicalJson and 11 more | 751, 752, 753, 759, 761, 762, 763, 774, 781, 790 | open |
| 751 | `parts/12-learner/17-learner-1-al-safe-clone-03.js` | 88 | bbALBucketFamily, bbALBucket, bbALActiveMultiplier, bbALConfigInventory, bbALVaultUser, bbALVaultUrl, k, stored and 22 more | 750, 752, 753, 754, 755, 756, 765, 806, 822, 832 | open |
| 752 | `parts/12-learner/17-learner-1-al-safe-clone.js` | 93 | installBBAutonomousLearner, bbALStores, bbALNowIso, bbALYieldToBrowser, BB_AL_HARDCODED_DEFAULTS, BB_AL_DB_NAME, BB_AL_DB_VERSION, store and 36 more | 750, 751, 762, 764, 769, 782, 784, 814, 816, 817 | open |
| 753 | `parts/12-learner/18-learner-2-al-vault-flush-run-02.js` | 92 | bbIRProgressStripHtml, bbIRPullTwins, bbALVaultMetaSig, bbALVaultQueueMeta, bbALVaultQueueBatch, cached, body, srv and 19 more | 139, 601, 611, 750, 751, 752, 754, 755, 756, 765 | open |
| 754 | `parts/12-learner/18-learner-2-al-vault-flush-run-03.js` | 46 | bbALVaultQueueDelete, bbALVaultPartitions, bbALVaultFlush, tombs, parts, cur, bytes | 751, 752, 753, 755, 759, 761, 765, 774 | open |
| 755 | `parts/12-learner/18-learner-2-al-vault-flush-run-04.js` | 82 | bbALVaultFlushRun, flushError, meta, batchIds, delIds, remoteMeta, byId, rows and 2 more | 512, 669, 751, 752, 753, 754, 765, 782 | open |
| 756 | `parts/12-learner/18-learner-2-al-vault-flush-run.js` | 94 | bbALVaultFetch, bbIRServerEnable, bbIRServerCardRow, bbIRServerStatus, u, init, ctl, to and 12 more | 12, 139, 591, 611, 636, 669, 750, 751, 752, 753 | open |
| 757 | `parts/12-learner/19-learner-3-al-vault-restore-02.js` | 82 | bbALCompactFlush, bbALCompactPass, bbALVaultRestore, byId, part, bad, held, n and 23 more | 648, 750, 751, 752, 758, 759, 761, 765, 769, 1234 | open |
| 758 | `parts/12-learner/19-learner-3-al-vault-restore-03.js` | 97 | takeRow, part, rows, res, nowMs, mergeIds, againChecks, lb and 8 more | 512, 752, 757, 759, 760, 761, 769, 790, 807, 1234 | open |
| 759 | `parts/12-learner/19-learner-3-al-vault-restore-04.js` | 101 | differs, vmIds, removed, keptMarkets, lmId, pushed, extra, pushErr and 2 more | 451, 588, 630, 669, 750, 751, 752, 757, 758, 761 | open |
| 760 | `parts/12-learner/19-learner-3-al-vault-restore-05.js` | 20 | bits | 752, 758, 761, 779 | open |
| 761 | `parts/12-learner/19-learner-3-al-vault-restore.js` | 99 | bbALVaultList, bbALVaultFile, bbALVaultIdSetLoad, bbALVaultIdSetSave, bbALDeviceCopy, bbALSealCompact, bbALBusyForUser, bbALWaitIdle and 27 more | 519, 591, 750, 754, 757, 758, 759, 782, 835, 1234 | open |
| 762 | `parts/12-learner/20-learner-4-al-seal-original-prediction-snapshot-02.js` | 82 | bbALFlushFallbackBatchWrites, bbALFreezeDeep, bbALSnapshotHashValid, queued, waiters, key, before, rows and 8 more | 616, 750, 752, 763, 769, 793, 798, 817, 818, 835 | open |
| 763 | `parts/12-learner/20-learner-4-al-seal-original-prediction-snapshot-03.js` | 100 | bbALFrozenSnapshotMarket, bbALSealOriginalPredictionSnapshot, snap, id, _ix, xid, xk, row and 6 more | 750, 752, 762, 790, 797, 798, 799, 800, 812, 838 | open |
| 764 | `parts/12-learner/20-learner-4-al-seal-original-prediction-snapshot-04.js` | 19 | bbALGoneSave, bbALDropped, bbALReopen, bbALLost | 601, 752, 765, 769, 773, 774, 781, 784, 818 | open |
| 765 | `parts/12-learner/20-learner-4-al-seal-original-prediction-snapshot.js` | 86 | bbALVaultScheduleRestore, bbALSaveMeta, bbALVaultRetryTimer, bbALVaultRetryDelayMs, dueAt, bbALUnread, meta, tx | 491, 751, 752, 753, 754, 755, 757, 764, 774, 781 | open |
| 766 | `parts/12-learner/21-learner-5-al-put-batch-02.js` | 76 | bbIRLoadState, bbIRPersistState, bbIRNormLg, bbIRTeamKey, bbIRPushGame, bbIRAddBatchGames, s, lg and 11 more | 90, 536, 601, 750, 752, 753, 767, 768, 772, 776 | open |
| 767 | `parts/12-learner/21-learner-5-al-put-batch-03.js` | 78 | bbIRBuildGameIndex, bbIRRecomputeTeamForm, bbIRNormTeam, bbIRBuildFactsIndex, idx, picks, aliases, list and 8 more | 273, 324, 441, 536, 591, 752, 766, 768, 772, 776 | open |
| 768 | `parts/12-learner/21-learner-5-al-put-batch-04.js` | 48 | bbIRFactsTeamGames, nm, ids, lg, scoped, games, id, home and 2 more | 752, 766, 767, 772 | open |
| 769 | `parts/12-learner/21-learner-5-al-put-batch.js` | 104 | bbALPutBatch, bbALSaveBatch, bbALRecomputeBatch, _rg, run, items, db, fin and 8 more | 607, 752, 753, 757, 758, 759, 764, 770, 772, 776 | open |
| 770 | `parts/12-learner/22-learner-6-ir-repair-market-02.js` | 91 | bbIRMemoryMatchFor, complete, wantA, glg, expected, cap, koKnown, anchor and 8 more | 1, 8, 26, 27, 29, 30, 31, 32, 33, 769 | open |
| 771 | `parts/12-learner/22-learner-6-ir-repair-market-03.js` | 70 | bbIRRecoverProvenance, bbInputRepairStatus, bbIRSaver, dirty, mt, g, hn, wantA and 2 more | 303, 601, 611, 752, 766, 769, 770, 776, 790, 900 | open |
| 772 | `parts/12-learner/22-learner-6-ir-repair-market.js` | 101 | bbIRWindow, bbIRStoredTeamDelta, bbIRRepairMarket, once, elig, v, b, gaps and 20 more | 269, 601, 752, 766, 767, 768, 769, 776, 790, 949 | open |
| 773 | `parts/12-learner/23-learner-7-input-repair-run-02.js` | 81 | bbALDeleteBatches, bbIRLastCount, st, n, nowMs, doneN, newer, set and 10 more | 3, 307, 601, 752, 753, 757, 764, 766, 769, 774 | open |
| 774 | `parts/12-learner/23-learner-7-input-repair-run-03.js` | 91 | bbALRowHasNoLine, bbALPurgeNoLineRecords, key, real, pick, doomed, dropped, cut and 4 more | 750, 752, 754, 764, 765, 769, 773, 779, 1124 | open |
| 775 | `parts/12-learner/23-learner-7-input-repair-run-04.js` | 27 | KEY, tries, attempt, bbALPurgeNoLineRecords | 752 | open |
| 776 | `parts/12-learner/23-learner-7-input-repair-run.js` | 100 | bbInputRepairRun, st, runState, unsaved, auditOnly, idx, F, fx and 9 more | 139, 290, 303, 307, 601, 752, 766, 767, 769, 771 | open |
| 777 | `parts/12-learner/24-learner-8-al-purge-unsettled-records-02.js` | 82 | bbALPurgeUnsettledRecords, bbALUnrepairableIds, grace, now, delIds, editedBatches, dropped, evMs and 8 more | 441, 599, 659, 750, 752, 765, 769, 773, 778, 779 | open |
| 778 | `parts/12-learner/24-learner-8-al-purge-unsettled-records-03.js` | 89 | bbALPurgeUnrepairableRecords, bbALEstimateBatchBytes, ids, rows, deleted, res, KEY, tries and 8 more | 290, 750, 752, 765, 773, 777, 779, 890, 911, 919 | open |
| 779 | `parts/12-learner/24-learner-8-al-purge-unsettled-records-04.js` | 38 | bbALRefreshSizeEstimate, bbALUpdateBatchSizeEstimate, bbALNotify, next, total, estimate, oldBytes, nextBytes and 1 more | 750, 752, 760, 769, 774, 777, 778, 780, 781, 782 | open |
| 780 | `parts/12-learner/24-learner-8-al-purge-unsettled-records.js` | 62 | bbALPurgeUnsettleableRecords, EVIDS, doomed, dropped, deleted, delIds, failed, KEY and 2 more | 147, 329, 512, 750, 752, 765, 773, 779, 901 | open |
| 781 | `parts/12-learner/25-learner-9-al-init-02.js` | 95 | br, metaDone, done, db, _rg, _changed, ix, key and 1 more | 182, 607, 620, 750, 752, 757, 761, 764, 765, 769 | open |
| 782 | `parts/12-learner/25-learner-9-al-init-03.js` | 84 | bbALMergeMeta, bbALAddBatch, bbALGetLegacyTrackerState, _small, _failed, ix, prior | 14, 491, 591, 745, 750, 752, 755, 757, 761, 784 | open |
| 783 | `parts/12-learner/25-learner-9-al-init-04.js` | 38 | bbALLegacyMarketKey, k, aliases | 752 | open |
| 784 | `parts/12-learner/25-learner-9-al-init.js` | 101 | bbALInit, myGen, _noCache, _failOpen, meta, rows, req, _openTo and 2 more | 547, 750, 752, 764, 779, 781, 782, 786, 816, 819 | open |
| 785 | `parts/12-learner/26-learner-10-al-legacy-actual-value-02.js` | 65 | bbALGateClass, bbALCaptureVisibleInputs, bbALNormCbEventId, bbALStashKey, bbALShadowPrior, pick, reason, dataSuspect and 11 more | 378, 379, 440, 473, 512, 546, 551, 636, 752, 790 | open |
| 786 | `parts/12-learner/26-learner-10-al-legacy-actual-value.js` | 101 | bbALLegacyActualValue, bbALTryLegacyMigration, bbALScheduleLegacyMigration, bbALReadInputNames, bbALInferSide, bbALReason, direct, n and 18 more | 491, 636, 648, 740, 745, 750, 752, 765, 790, 838 | open |
| 787 | `parts/12-learner/27-learner-11-al-capture-prediction-batch-02.js` | 88 | gateClass, keys, features, fwd, fwBuilt, marketAllowed | 119, 334, 433, 451, 473, 514, 679, 750, 752, 790 | open |
| 788 | `parts/12-learner/27-learner-11-al-capture-prediction-batch-03.js` | 101 | configSnapshot, _appDataForCompetition, _autoMetaForCompetition, _batchCompetitionId, _batchCompetitionName, batch | 14, 130, 145, 267, 295, 329, 503, 504, 752, 790 | open |
| 789 | `parts/12-learner/27-learner-11-al-capture-prediction-batch-04.js` | 47 | _captureShape, _captureFingerprint, __bbShadowKeptOlder | 491, 512, 517, 750, 752, 765, 782, 790, 893, 904 | open |
| 790 | `parts/12-learner/27-learner-11-al-capture-prediction-batch.js` | 101 | bbALCapturePredictionBatch, finalPicks, meta, league, names, roleA, r, capturedAtMs and 35 more | 130, 295, 517, 548, 750, 786, 787, 788, 789, 799 | open |
| 791 | `parts/12-learner/28-learner-12-al-competition-scores-02.js` | 101 | bbALMoreGame, bbALActualForMarket, bbALWouLegs, bbALScoreWinnerTotal, quarterTotals, mk, scope, scopeSensitive and 11 more | 88, 245, 518, 752, 793, 794, 797, 799, 800, 835 | open |
| 792 | `parts/12-learner/28-learner-12-al-competition-scores-03.js` | 77 | bbALScoreResult, bbALEarlyActual, bbALMarkSettleBlock, bbALExplicitVoid, bbALFeedIdentityOk, side, line, overWins and 17 more | 608, 624, 652, 692, 752, 793, 794, 797, 800, 835 | open |
| 793 | `parts/12-learner/28-learner-12-al-competition-scores.js` | 69 | bbALResolveTeamARole, bbALSides, bbALCompetitionScores, _snap, comps, ids, aid, homeIds and 31 more | 90, 91, 92, 112, 696, 702, 791, 792, 800, 1235 | open |
| 794 | `parts/12-learner/29-learner-13-al-settle-from-competition-02.js` | 73 | _settleMk, res, _wouScope | 441, 512, 519, 680, 750, 752, 765, 791, 792, 797 | open |
| 795 | `parts/12-learner/29-learner-13-al-settle-from-competition-03.js` | 87 | bbALQxStoreMatches, bbALQxSyntheticCompetition, store, lg, suffix, out, _by, g and 5 more | 7, 354, 752, 796, 800 | open |
| 796 | `parts/12-learner/29-learner-13-al-settle-from-competition-04.js` | 34 | bbALVenueBackfillFromQxStore, st, changed, cur, comp, home, away, fA and 2 more | 147, 278, 512, 752, 765, 779, 790, 795 | open |
| 797 | `parts/12-learner/29-learner-13-al-settle-from-competition.js` | 100 | bbALSettleFromCompetition, final, _notPlayed, _settleStatus, eid, sourceCompetitionId, matching, _bComp and 14 more | 130, 512, 652, 654, 696, 700, 750, 752, 792, 794 | open |
| 798 | `parts/12-learner/30-learner-14-al-settle-from-qx-store-02.js` | 80 | bbALFrozenMarketIntegrity, bbALRecordPregameEligible, bbALLatestByEventMarket, bbALAllMarketRows, bbALAllTrainingRows, snap, fm, s and 17 more | 295, 750, 752, 799, 800, 802, 803, 816, 829, 832 | open |
| 799 | `parts/12-learner/30-learner-14-al-settle-from-qx-store-03.js` | 83 | bbALForecastErrorProjectionForMarket, bbALForecastErrorRows, mk, scope, forecast, otSensitiveScore, otSensitiveMargin, periodForecast and 17 more | 1, 19, 364, 380, 381, 442, 750, 752, 790, 798 | open |
| 800 | `parts/12-learner/30-learner-14-al-settle-from-qx-store.js` | 92 | bbALSettleFromQxStore, bbALRoleKept, st, byEvent, k, changed, comp, scores and 9 more | 147, 441, 512, 750, 752, 791, 792, 793, 795, 798 | open |
| 801 | `parts/12-learner/31-learner-15-al-forecast-error-profile-02.js` | 53 | bbALForecastErrorStats, validRows, errors, n, bias, mae, rmse, sd and 1 more | 750, 752, 802, 803, 804 | open |
| 802 | `parts/12-learner/31-learner-15-al-forecast-error-profile-03.js` | 98 | bbALForecastErrorProfile, mk, lk, comp, cutoff, baseSd, empty, cacheKey and 20 more | 1, 8, 86, 87, 90, 752, 798, 803, 806, 835 | open |
| 803 | `parts/12-learner/31-learner-15-al-forecast-error-profile-04.js` | 70 | bbALGateAllowedForThreshold, bbALGetThresholdEvents, pairRows, usable, result, rows, by, k | 147, 601, 750, 751, 752, 787, 798, 801, 802, 806 | open |
| 804 | `parts/12-learner/31-learner-15-al-forecast-error-profile.js` | 64 | bbALForecastFeatureValue, bbALForecastFeatureCorrelation, f, fv, d, advanced, pickNumeric, n and 6 more | 393, 750, 752, 801, 803 | open |
| 805 | `parts/12-learner/32-learner-16-al-analyze-threshold-bucket-02.js` | 62 | bbALScoreEventAtMultiplier, bbALBootCi, bbALEvaluateMultiplier, sum, recs, m, base, threshold and 9 more | 749, 750, 752, 790, 806, 812, 815, 890 | open |
| 806 | `parts/12-learner/32-learner-16-al-analyze-threshold-bucket-03.js` | 93 | bbALAnalyzeThresholdBucket, bbALTeamKeys, bbALPairKey, bbALClamp, bbALMean, events, current, _gateEvents and 15 more | 285, 378, 751, 752, 802, 803, 805, 807, 808, 812 | open |
| 807 | `parts/12-learner/32-learner-16-al-analyze-threshold-bucket-04.js` | 84 | bbALFitBias, residuals, rawGlobal, model, byLeague, lk, residual, teamAgg and 11 more | 128, 416, 513, 516, 548, 574, 578, 601, 752, 806 | open |
| 808 | `parts/12-learner/32-learner-16-al-analyze-threshold-bucket.js` | 54 | bbALSettledGateIndex, events, addEvent, e, bucket, dateMs, idOk, key and 5 more | 651, 750, 751, 752, 790, 798, 806, 835 | open |
| 809 | `parts/12-learner/33-learner-17-al-fit-bias-with-validation-02.js` | 86 | bbALBuildSampleFromPick, bbALRecalcProbability, bbALBuildPickForEdge, bbALCanReviveNoPlay, bbBrShadowEvaluate, mk, side, isMargin and 12 more | 327, 378, 415, 442, 443, 473, 479, 493, 810, 838 | open |
| 810 | `parts/12-learner/33-learner-17-al-fit-bias-with-validation-03.js` | 58 | bbALApplyProjectionCorrections, bbALApplyProjectionCorrectionsCore, _p10Pre, k, mk, projection, omegaMeta | 315, 560, 601, 750, 752, 790, 809, 812, 827, 892 | open |
| 811 | `parts/12-learner/33-learner-17-al-fit-bias-with-validation-04.js` | 56 | bbALBuildInsights, out | 365, 584, 752, 798, 822, 827, 835 | open |
| 812 | `parts/12-learner/33-learner-17-al-fit-bias-with-validation.js` | 92 | bbALEstimateCorrection, bbALFitBiasWithValidation, mk, value, pair, rows, snap, cut and 11 more | 1, 147, 314, 378, 471, 492, 752, 806, 813, 822 | open |
| 813 | `parts/12-learner/34-learner-18-al-train-all-02.js` | 76 | _frzBlock, previous, thresholdAnalyses, thresholdBuckets, proposals, _frzG2, _frzBlock2, p | 519, 601, 714, 739, 752, 806, 812, 814, 822, 839 | open |
| 814 | `parts/12-learner/34-learner-18-al-train-all-03.js` | 84 | change, activeCanaries, closedCanaries, room, provenProjection, again | 3, 512, 519, 726, 729, 739, 748, 750, 751, 752 | open |
| 815 | `parts/12-learner/34-learner-18-al-train-all-04.js` | 83 | bbALCheckCanaries, appliedMs, evs, hasFresh, base, diffs, ci, _frzG3 and 1 more | 519, 714, 726, 739, 750, 752, 803, 805, 814, 890 | open |
| 816 | `parts/12-learner/34-learner-18-al-train-all.js` | 78 | bbALFirstId, bbALBatchCompetitionId, bbALBatchSeasonId, bbALScheduleTraining, bbALTrainAll, v, b, season and 8 more | 3, 130, 147, 491, 752, 765, 779, 784, 798, 812 | open |
| 817 | `parts/12-learner/35-learner-19-al-import-file-02.js` | 85 | bbALApplyLearner, bbALAwaitPersistenceSettled, bbALAfterMerge, bbALCloneForImport, s, c, obj, buf and 3 more | 451, 512, 672, 750, 752, 762, 765, 779, 816, 819 | open |
| 818 | `parts/12-learner/35-learner-19-al-import-file-03.js` | 95 | bbALPersistImportAtomically, bbALMergeIncomingForAtomicImport, list, fallbackOk, tx, store, key, existing and 5 more | 752, 762, 764, 769, 800, 819, 821, 934, 1111 | open |
| 819 | `parts/12-learner/35-learner-19-al-import-file-04.js` | 68 | bbALImportFile, file, stats, reg, working, o, changedRows, commit and 4 more | 355, 606, 632, 752, 769, 770, 784, 817, 818, 820 | open |
| 820 | `parts/12-learner/35-learner-19-al-import-file-05.js` | 43 | notice, message | 752, 753, 765, 779, 817, 819, 823, 835, 895, 906 | open |
| 821 | `parts/12-learner/35-learner-19-al-import-file.js` | 60 | bbALExport, bbALTunHash, bbALInternTunables, bbALStreamBatches, bbALTunH, h, j, cs and 7 more | 672, 750, 752, 788, 818, 819, 822, 1119, 1124 | open |
| 822 | `parts/12-learner/36-al-render-page-1-recent-html.js` | 65 | bbALBuildCodeSnippet, bbALRenderStatusPill, bbALRenderPage, multiplier, models, stats, allMarkets, latest and 24 more | 147, 285, 370, 441, 512, 751, 752, 812, 823, 827 | open |
| 823 | `parts/12-learner/37-al-render-page-2.js` | 3 |  | 145, 147, 220, 378, 406, 473, 512, 519, 752, 822 | open |
| 824 | `parts/12-learner/38-learner-23-bbo-snapshot-estimator-02.js` | 79 | bbALSetMode, bboCdf, bboGroup, bboRows, next, _frzG7, previous, BBO and 12 more | 23, 714, 751, 752, 765, 779, 787, 790, 798, 835 | open |
| 825 | `parts/12-learner/38-learner-23-bbo-snapshot-estimator-03.js` | 90 | bboEstimate, bboSnapshotEstimator, hl, cn, w, p, sd, maps and 6 more | 749, 752, 824, 831, 835 | open |
| 826 | `parts/12-learner/38-learner-23-bbo-snapshot-estimator-04.js` | 19 | bboVerdict, sd | 752, 824, 828, 831, 998 | open |
| 827 | `parts/12-learner/38-learner-23-bbo-snapshot-estimator.js` | 84 | bbALForceTrain, bbRenderLearnerPage, bbLiveChangeCount, bbRenderLearnerSection, bbALOpenConfigPage, quiet, trainingSkipped, training and 12 more | 290, 295, 310, 492, 519, 750, 752, 765, 779, 822 | open |
| 828 | `parts/12-learner/39-learner-24-bbo-backtest-02.js` | 82 | bboCells, bboBinomP, bboFdr, p, sd, e, v, r and 6 more | 749, 752, 824, 826, 829, 830, 835, 911 | open |
| 829 | `parts/12-learner/39-learner-24-bbo-backtest-03.js` | 97 | bboNull, bboWhy, bboFunnel, bboHash, seed, rnd, byF, tot and 10 more | 512, 751, 752, 759, 762, 790, 798, 803, 828, 835 | open |
| 830 | `parts/12-learner/39-learner-24-bbo-backtest-04.js` | 42 | bboLedgerRead, bboLedgerOk, bboLedgerCycle, rows, ev, prev | 752, 814, 824, 828, 829, 831, 835, 911 | open |
| 831 | `parts/12-learner/39-learner-24-bbo-backtest.js` | 100 | bboBacktest, o, hl, key, sorted, prev, v, touch and 9 more | 752, 825, 826, 830, 835, 911 | open |
| 832 | `parts/12-learner/40-learner-25-br-run-02.js` | 87 | bbBrSave, bbBrLog, bbBrWilson, bbBrEngineFp, bbBrCheckEra, bbBrRows, bbBrSegKeys, bbBr and 11 more | 307, 473, 678, 751, 752, 798, 833, 834, 837, 838 | open |
| 833 | `parts/12-learner/40-learner-25-br-run-03.js` | 98 | bbBrRun, rows, N, s, ek, es, own, ln and 5 more | 3, 303, 307, 750, 752, 790, 832, 836, 837 | open |
| 834 | `parts/12-learner/40-learner-25-br-run-04.js` | 83 | fhi, byVal, w, kk, s, perKey, best | 3, 307, 751, 752, 788, 822, 832, 887, 901, 973 | open |
| 835 | `parts/12-learner/40-learner-25-br-run.js` | 88 | bboReadinessHtml, bboNorm, rows, estimateNow, cells, fd, state, cellRows and 30 more | 442, 750, 752, 761, 762, 792, 802, 808, 824, 828 | open |
| 836 | `parts/12-learner/41-learner-26-br-render-02.js` | 85 | bbBrCapAudit, live, mk, d, currentHost, host, cache, revision and 9 more | 1, 113, 220, 473, 538, 644, 725, 745, 752, 838 | open |
| 837 | `parts/12-learner/41-learner-26-br-render-03.js` | 39 | bbBrTick, __rev, sig, pending | 3, 307, 473, 752, 769, 779, 784, 786, 790, 832 | open |
| 838 | `parts/12-learner/41-learner-26-br-render.js` | 91 | bbBrApply, bbBrRender, bbBrRepairLegacyActuals, traps, mk, side, lg, _trapTeams and 18 more | 139, 473, 540, 750, 752, 786, 809, 832, 836, 901 | open |
| 839 | `parts/12-learner/42-omega-1-boot-ci-02.js` | 101 | wilson, norm, gradeSide, B, s, p, esc, sleep0 and 6 more | 307, 519, 725, 749, 813, 835, 840, 841, 865, 879 | open |
| 840 | `parts/12-learner/42-omega-1-boot-ci-03.js` | 90 | save, saveNow, log, kvOpen, kvWriteDb, S, o, d and 6 more | 725, 839, 841, 845 | open |
| 841 | `parts/12-learner/42-omega-1-boot-ci.js` | 96 | installBBOmega, sdOf, erf, lgamma, betacf, betaCdf, cyrb53, bbOmegaLookAlpha and 28 more | 845, 846, 851, 853, 860, 862, 864, 871, 886, 893 | open |
| 842 | `parts/12-learner/43-omega-2-hist-event-row-02.js` | 77 | histRecoverySummary, histFixtureMeta, histCompetition, histStoreRead, histStoreWrite, histStoreWriteRaw, f, raw and 3 more | 7, 130, 182, 191, 406, 472, 653, 841, 846, 849 | open |
| 843 | `parts/12-learner/43-omega-2-hist-event-row-03.js` | 83 | histEventRow, get, scoreA, total, x, teamAName, a, roleA and 25 more | 147, 201, 608, 841, 844, 845, 846, 847, 854, 857 | open |
| 844 | `parts/12-learner/43-omega-2-hist-event-row-04.js` | 67 | row | 147, 201, 790, 841, 843, 857 | open |
| 845 | `parts/12-learner/43-omega-2-hist-event-row.js` | 85 | kvSet, kvGet, histCpSave, histCpLoad, histBatchId, histBatchKey, db, lsKey and 13 more | 441, 790, 840, 841, 843, 846, 847, 848, 849, 895 | open |
| 846 | `parts/12-learner/44-omega-3-recover-historical-ledger-02.js` | 95 | eventKey, ev, reversed, swapRole, roleFromBatch, swapMarket, mRows, originalMk and 7 more | 389, 441, 787, 790, 841, 842, 843, 845, 849, 900 | open |
| 847 | `parts/12-learner/44-omega-3-recover-historical-ledger-03.js` | 78 | normB, persist, __bbOmegaHistoricalRecoveryState | 147, 182, 307, 406, 770, 841, 842, 843, 845, 849 | open |
| 848 | `parts/12-learner/44-omega-3-recover-historical-ledger-04.js` | 34 | persist, cp, __bbOmegaHistoricalRecoveryState | 182, 841, 842, 845, 849 | open |
| 849 | `parts/12-learner/44-omega-3-recover-historical-ledger.js` | 101 | recoverHistoricalLedger, cp, processed, st, store, touchedFacts, writeOwnFacts, fresh and 11 more | 265, 295, 303, 307, 406, 465, 842, 845, 846, 847 | open |
| 850 | `parts/12-learner/45-omega-4-load-facts-02.js` | 100 | latestPerEventMarket, settledPlayCount, settledAnyCount, labRows, factLeague, by, eventKey, marketKey and 19 more | 90, 295, 601, 787, 790, 798, 841, 853, 901, 903 | open |
| 851 | `parts/12-learner/45-omega-4-load-facts-03.js` | 90 | bbFactRawHash, loadFacts, h, raw, qStore, learnerState, ledgerBatches, ledgerSettled and 6 more | 3, 7, 324, 354, 358, 835, 841, 847, 850, 854 | open |
| 852 | `parts/12-learner/45-omega-4-load-facts-04.js` | 65 | qid, rawGame, regulation, recovery, cp, __fb | 139, 358, 841, 850, 857, 899, 903, 905, 917, 923 | open |
| 853 | `parts/12-learner/45-omega-4-load-facts.js` | 97 | alReady, cfgSnapshot, checkEra, checkCfg, probationActive, corrScale, allRowsRaw, AL and 14 more | 601, 719, 723, 835, 841, 850, 874, 895, 904, 905 | open |
| 854 | `parts/12-learner/46-omega-5-build-facts-02.js` | 88 | canonToks, pref, P, n, c, sourceCounts, src, ck and 4 more | 841, 843, 851, 855, 856, 857, 864 | open |
| 855 | `parts/12-learner/46-omega-5-build-facts-03.js` | 56 | canonIndex, exact, toks, key, mostGames, best, indexes, c and 2 more | 3, 324, 354, 512, 841, 854, 856, 879 | open |
| 856 | `parts/12-learner/46-omega-5-build-facts-04.js` | 84 | resolveTeam, F, n, validIds, ex, matches, cacheKey, hit and 14 more | 841, 854, 855, 859, 862, 879, 904 | open |
| 857 | `parts/12-learner/46-omega-5-build-facts.js` | 79 | buildFacts, games, teamId, rawId, canonical, comp, hp, isTwoHalves and 13 more | 1, 139, 264, 266, 281, 315, 378, 380, 381, 858 | open |
| 858 | `parts/12-learner/47-omega-6-mem-predict-02.js` | 51 | teamSide, F, g, c, saved, home, ws, w and 1 more | 488, 841, 843, 857, 859 | open |
| 859 | `parts/12-learner/47-omega-6-mem-predict-03.js` | 95 | memPredict, playRows, segKeys, F, mk, competitionId, idA, asOf and 17 more | 295, 790, 841, 842, 850, 853, 856, 857, 858, 892 | open |
| 860 | `parts/12-learner/47-omega-6-mem-predict-04.js` | 56 | thetaGrid, Walk, s, p0, best, p, KS, out and 2 more | 841, 859, 863 | open |
| 861 | `parts/12-learner/47-omega-6-mem-predict.js` | 75 | leagueBase, fixtureUt, upper, lo, mid, F, n, c and 6 more | 841, 843, 857, 859, 862, 905 | open |
| 862 | `parts/12-learner/48-omega-7-run-lab-02.js` | 66 | runLab, N, info, W, j, r, cfgs, F and 7 more | 839, 841, 850, 856, 859, 861, 863, 896, 905, 1074 | open |
| 863 | `parts/12-learner/48-omega-7-run-lab-03.js` | 83 | c, m, e, covered, grid, base, trainBase, best and 1 more | 182, 472, 841, 859, 860, 862, 864, 865, 1170 | open |
| 864 | `parts/12-learner/48-omega-7-run-lab-04.js` | 78 | res, th, perGame, x, ci, ab, enough, slim | 177, 247, 401, 416, 518, 538, 647, 648, 841, 863 | open |
| 865 | `parts/12-learner/48-omega-7-run-lab.js` | 63 | evalTheta, breath, budgetYield, plays, diffs, M, r, bu and 9 more | 3, 839, 841, 850, 863, 864, 905 | open |
| 866 | `parts/12-learner/49-omega-8-core-proj-02.js` | 56 | bbOmegaQxSeriesIndex, bbOmegaQxPeriodPts, now, idx, store, teams, nm, g and 9 more | 354, 358, 841, 867, 870 | open |
| 867 | `parts/12-learner/49-omega-8-core-proj-03.js` | 52 | bbOmegaQxSeriesFor, evMs, capMs, cutoff, fA, nameA, nameB, an and 6 more | 719, 790, 841, 866, 868, 870 | open |
| 868 | `parts/12-learner/49-omega-8-core-proj-04.js` | 58 | extractSeries, bbMeetPairs, sound, s, st0, fourOk0, mismatch0, ri and 8 more | 601, 611, 770, 841, 867, 869, 870, 871, 905, 919 | open |
| 869 | `parts/12-learner/49-omega-8-core-proj-05.js` | 53 | coreProj, r, wavg, v, ws, w, avg, _win and 7 more | 719, 841, 868, 871, 873, 905 | open |
| 870 | `parts/12-learner/49-omega-8-core-proj.js` | 83 | applyLabResult, captureSeries, prevStatus, th, SID, out, add, wholeSeries and 7 more | 725, 841, 866, 867, 868, 893, 896 | open |
| 871 | `parts/12-learner/50-omega-9-run-core-lab-02.js` | 96 | err, e, v, both, applied, appRho, def, _defErr and 14 more | 546, 790, 841, 868, 869, 872, 873, 919, 973, 1003 | open |
| 872 | `parts/12-learner/50-omega-9-run-core-lab-03.js` | 100 | _scopeKeys, tested, g, runningQ, q, entries, _frzG8, _frzCoreBlocked and 6 more | 519, 714, 725, 729, 790, 812, 839, 841, 871, 873 | open |
| 873 | `parts/12-learner/50-omega-9-run-core-lab.js` | 97 | runCoreLab, compOf, f, v, out, lgOf, raw, latest and 29 more | 130, 147, 295, 546, 651, 790, 841, 850, 871, 872 | open |
| 874 | `parts/12-learner/51-omega-10-core-canary-02.js` | 92 | tunerAutopilot, eceOf, logLoss, fitPlattLite, settled, scopes, lg, F and 14 more | 729, 841, 850, 853, 875, 876, 890, 895, 896, 966 | open |
| 875 | `parts/12-learner/51-omega-10-core-canary-03.js` | 101 | calibRows, refitCalibration, eligible, raw, push, p0, settledMs, n and 14 more | 147, 285, 295, 748, 790, 827, 841, 842, 874, 887 | open |
| 876 | `parts/12-learner/51-omega-10-core-canary-04.js` | 14 | calibrate, f, ps, q, settleBusy | 841, 874, 878, 879, 906 | open |
| 877 | `parts/12-learner/51-omega-10-core-canary.js` | 67 | coreCanary, coreWeight, c, key, parts, _scopeParts, _scopeLeague, _scopeComp and 13 more | 14, 145, 295, 303, 349, 392, 451, 502, 512, 790 | open |
| 878 | `parts/12-learner/52-omega-11-catch-up-settle-02.js` | 73 | pendingLedgerEvents, catchUpSettle, st, k, qxSettled, _vb, n, ev and 4 more | 147, 271, 290, 307, 519, 636, 777, 790, 817, 879 | open |
| 879 | `parts/12-learner/52-omega-11-catch-up-settle-03.js` | 74 | comp, synth, lk, unresolved, missTxt, message, BB_SETTLE_SERVER_ENABLE_KEY | 131, 147, 182, 259, 271, 451, 609, 839, 878, 881 | open |
| 880 | `parts/12-learner/52-omega-11-catch-up-settle-04.js` | 36 | bbSettleServerEnable, settleResultNotNeeded, nowEn, last, st, v, __bbSettleServerEnabledAt, __bbSettlePullBusy and 1 more | 669, 841, 879, 885 | open |
| 881 | `parts/12-learner/52-omega-11-catch-up-settle.js` | 95 | bbALMemoryCompetitionFor, fetchCompetitionFor, b0, F, expected, wantA, glg, tLo and 14 more | 89, 117, 139, 189, 218, 242, 324, 649, 841, 879 | open |
| 882 | `parts/12-learner/53-omega-12-settle-pull-02.js` | 57 | bbWaitingGamesSave, bbWaitingGamesLoad, comp, BB_WAITING_GAMES_KV_KEY, bbWaitingGamesCache, o, __bbSettlePullBusy, pendingLedgerEvents and 1 more | 240, 669, 841, 883, 885, 886, 890, 906 | open |
| 883 | `parts/12-learner/53-omega-12-settle-pull-03.js` | 83 | bbWaitingGamesCapture, st, batches, lim, byEv, k, ev, mk2 and 7 more | 473, 680, 790, 841, 853, 881, 882, 884, 886, 890 | open |
| 884 | `parts/12-learner/53-omega-12-settle-pull-04.js` | 26 | bbWaitingGamesMarketLabel, labels, k, bbWaitingGamesEnabled | 841, 883, 886, 890 | open |
| 885 | `parts/12-learner/53-omega-12-settle-pull.js` | 65 | pending, againIds, againNow, pendingIds, ids, list, got, stale and 8 more | 290, 307, 669, 715, 773, 792, 841, 853, 880, 882 | open |
| 886 | `parts/12-learner/54-omega-13-watchdog-02.js` | 88 | storageGuard, changepoints, _gradeCell, rows, headKey, sep, lastStoreGuard, freed and 7 more | 7, 473, 486, 519, 641, 680, 745, 841, 883, 890 | open |
| 887 | `parts/12-learner/54-omega-13-watchdog-03.js` | 88 | watchdog, F, add, st, mism, touched, sd, exp and 10 more | 1, 8, 147, 358, 406, 519, 544, 576, 599, 875 | open |
| 888 | `parts/12-learner/54-omega-13-watchdog-04.js` | 86 | cps, lf, pc, mp, em, rf, sf, lab and 8 more | 7, 371, 431, 590, 685, 725, 732, 734, 737, 841 | open |
| 889 | `parts/12-learner/54-omega-13-watchdog-05.js` | 23 | o | 841, 888 | open |
| 890 | `parts/12-learner/54-omega-13-watchdog.js` | 101 | bbRenderWaitingGames, body, saved, snap, live, st, k, mkts and 23 more | 1, 264, 341, 343, 353, 420, 421, 882, 883, 886 | open |
| 891 | `parts/12-learner/55-omega-14-learner-change-report-02.js` | 77 | liveWalk, metaTime, hist, pv, er, app, keys, a and 5 more | 130, 648, 724, 725, 726, 841, 859, 892 | open |
| 892 | `parts/12-learner/55-omega-14-learner-change-report-03.js` | 86 | blendDelta, postGate, mk, line, _cm, mem, armed, delta and 7 more | 182, 473, 479, 540, 650, 810, 841, 859, 891, 904 | open |
| 893 | `parts/12-learner/55-omega-14-learner-change-report-04.js` | 62 | onCapture, noteError, jobSig, e, inj, f, k, o and 4 more | 137, 789, 841, 850, 870, 879, 895, 896, 904 | open |
| 894 | `parts/12-learner/55-omega-14-learner-change-report.js` | 70 | hardcodePack, bbLearnerChangeReport, lines, r, L, bar, sec2, ov and 7 more | 29, 147, 182, 519, 723, 839, 841, 898, 903, 904 | open |
| 895 | `parts/12-learner/56-omega-15-css-02.js` | 34 | tick, stale, CSS, sectionOpen, pc | 3, 220, 307, 309, 441, 451, 473, 853, 893, 896 | open |
| 896 | `parts/12-learner/56-omega-15-css.js` | 74 | runJob, sig, rows, res, histLastCheckAt | 3, 182, 303, 307, 324, 770, 841, 850, 893, 895 | open |
| 897 | `parts/12-learner/57-omega-16-info-02.js` | 5 | _rejCache | 841, 901 | open |
| 898 | `parts/12-learner/57-omega-16-info.js` | 99 | showInfo, closeInfo, INFO, lastInfoTrigger, overlay, title, body, d and 2 more | 5, 139, 147, 168, 182, 512, 519, 607, 904, 1073 | open |
| 899 | `parts/12-learner/58-omega-17-learning-hub-html-02.js` | 65 | learningHubHtml, g, when, bar, chip, body, bpct, rpct and 9 more | 147, 182, 307, 441, 485, 512, 519, 538, 602, 901 | open |
| 900 | `parts/12-learner/58-omega-17-learning-hub-html-03.js` | 88 | bbOmegaSettleCoverageSection, st, batches, grace, now, byEv, pendingRecords, noted and 18 more | 130, 336, 369, 374, 485, 519, 595, 602, 631, 680 | open |
| 901 | `parts/12-learner/58-omega-17-learning-hub-html.js` | 79 | rejectedLab, all, sig, CLS, MIN, k, valid, latest and 14 more | 147, 151, 194, 259, 838, 841, 850, 899, 903, 950 | open |
| 902 | `parts/12-learner/59-omega-18-render-02.js` | 55 | txt, rs, c, repBody, hs, ehBody, r, appKey and 2 more | 139, 182, 303, 389, 488, 512, 519, 584, 903, 1102 | open |
| 903 | `parts/12-learner/59-omega-18-render.js` | 88 | render, j, row, infoBtn, sec, metric, sm, statusClass and 18 more | 12, 84, 147, 182, 256, 850, 894, 901, 902, 1124 | open |
| 904 | `parts/12-learner/60-omega-19-02.js` | 90 | prevRender, panel, detailsState, pageY, panelScrollTop, dashboardHost, legacyDetails, prevGate and 11 more | 14, 295, 841, 853, 892, 893, 894, 898, 905, 906 | open |
| 905 | `parts/12-learner/60-omega-19-03.js` | 75 | boot, _next, tries, iv, historyRecovery, __bbOmegaHistoricalRecoveryState | 3, 841, 842, 843, 845, 849, 852, 853, 859, 904 | open |
| 906 | `parts/12-learner/60-omega-19.js` | 76 | refreshUi, captureDetailsState, restoreDetailsState, ensureLearnerInfoButtons, uiT, state, key, summary and 9 more | 307, 415, 512, 519, 538, 770, 820, 841, 847, 904 | open |
| 907 | `parts/12-learner/61-learner-copy-02.js` | 86 | t, body, edgeText, elRoot0, wasOpen, prevTabBtn, prevTab, collect and 16 more | 18, 226, 909, 926, 1044, 1093 | open |
| 908 | `parts/12-learner/61-learner-copy-03.js` | 35 | payload, __bbCopyPageBusy, bbDownloadEntireLearningPage | 838, 903, 909 | open |
| 909 | `parts/12-learner/61-learner-copy.js` | 96 | sleep, fallbackCopy, bbCopyControlText, ta, t, panel, doneLabel, prior and 17 more | 14, 18, 517, 538, 744, 770, 785, 836, 907, 908 | open |
| 910 | `parts/12-learner/62-learner-mode-at-start.js` | 17 | _frzG13, state | 714, 752, 824, 904 | open |
| 911 | `parts/12-learner/63-edge-lab-1-ledger-rows-02.js` | 99 | label, wilson, tally, alState, pregameOk, settledOk, normGrade, judged and 14 more | 1, 835, 912, 914, 915, 923, 925, 926, 928, 937 | open |
| 912 | `parts/12-learner/63-edge-lab-1-ledger-rows-03.js` | 90 | winReset, winPush, triggerFromState, triggerCheck, recoverCheck, res, outRows, relScopes and 12 more | 473, 790, 911, 913, 914, 917, 926, 927 | open |
| 913 | `parts/12-learner/63-edge-lab-1-ledger-rows.js` | 88 | bbEdgeLabModule, num, lc, esc, pct, fx, sgn, $ and 6 more | 749, 911, 912, 914, 915, 916, 917, 919, 921, 926 | open |
| 914 | `parts/12-learner/64-edge-lab-2-replay-scope-02.js` | 129 | computeScopes, releaseEpoch, relStore, releaseScope, scopeSig, scopeSigNow, groups, a and 17 more | 295, 473, 519, 596, 787, 911, 912, 915, 926, 928 | open |
| 915 | `parts/12-learner/64-edge-lab-2-replay-scope-03.js` | 76 | scopes, pauseFor, scopeCache, asyncRefresher, s, had, map, ls and 2 more | 128, 374, 807, 890, 911, 913, 914, 916, 923, 926 | open |
| 916 | `parts/12-learner/64-edge-lab-2-replay-scope-04.js` | 49 | applyGate, pk, mk, st, also, _mg, why | 473, 479, 540, 913, 915, 923, 926 | open |
| 917 | `parts/12-learner/64-edge-lab-2-replay-scope.js` | 83 | replayScope, shDecided, st, n, coolMs, postProb, pw, why | 852, 911, 912, 913, 914, 923, 926, 927 | open |
| 918 | `parts/12-learner/65-edge-lab-3-calibration-02.js` | 58 | parseLines, loadEvent, out, r, data, r2, capAsked | 278, 282, 289, 290, 301, 305, 680, 919, 926, 931 | open |
| 919 | `parts/12-learner/65-edge-lab-3-calibration-03.js` | 83 | captureClosing, captured, now, mk, ko, mins, gk, list and 12 more | 14, 278, 286, 289, 305, 316, 486, 913, 918, 920 | open |
| 920 | `parts/12-learner/65-edge-lab-3-calibration-04.js` | 95 | clvData, split, rec, receiptBook, pool, settled, withClv, fresh and 6 more | 316, 486, 595, 613, 651, 680, 913, 919, 921, 925 | open |
| 921 | `parts/12-learner/65-edge-lab-3-calibration-05.js` | 24 | markets, s, pend, mk, tab, extraTabs | 14, 651, 745, 913, 919, 920, 924, 925 | open |
| 922 | `parts/12-learner/65-edge-lab-3-calibration.js` | 84 | calibration, pickSide, sideDir, excludedMissingPushProbability, calibrated, push, decisive, play and 12 more | 198, 282, 406, 807, 864, 913, 956, 1055 | open |
| 923 | `parts/12-learner/66-edge-lab-4-render-pause-02.js` | 92 | renderCal, renderPause, c, t, map, paused, watch, sh and 6 more | 322, 485, 519, 540, 807, 822, 852, 864, 911, 924 | open |
| 924 | `parts/12-learner/66-edge-lab-4-render-pause-03.js` | 79 | render, ensureOverlay, open, close, body, tabs, html, ext and 5 more | 115, 913, 914, 919, 921, 923, 925, 926 | open |
| 925 | `parts/12-learner/66-edge-lab-4-render-pause.js` | 98 | registerTab, buildTabs, table, cls, renderClv, recRow, topGroups, groupBy and 8 more | 84, 680, 890, 911, 913, 919, 920, 921, 924, 926 | open |
| 926 | `parts/12-learner/67-edge-lab-5.js` | 87 | wire, closing, bbEdgeLab, bbApplyAutoPauseGate | 3, 518, 574, 911, 912, 913, 914, 915, 918, 925 | open |
| 927 | `parts/12-learner/68-edge-lab-two-1-w-02.js` | 85 | start, scopesSource, d, src, scopesJobDefined, fns, bbWorker | 307, 323, 912, 914, 917, 926, 928, 930 | open |
| 928 | `parts/12-learner/68-edge-lab-two-1-w-03.js` | 98 | onScopes, refreshScopes, pool, active, pending, koOf, sigOf, gradeOf and 8 more | 14, 473, 595, 604, 638, 651, 697, 911, 914, 927 | open |
| 929 | `parts/12-learner/68-edge-lab-two-1-w-04.js` | 29 | dqOfPick, tier, lvl, why, bbDqChipHtml | 640, 930, 933, 935, 937, 1237 | open |
| 930 | `parts/12-learner/68-edge-lab-two-1-w.js` | 85 | bbEdgeLab2Module, ago, loadS, saveS, fail, send, EL, H and 10 more | 323, 926, 927, 928, 929, 931, 932, 933, 934, 935 | open |
| 931 | `parts/12-learner/69-edge-lab-two-2-line-watch-tick-02.js` | 95 | rememberAlert, lineWatchTick, watch, now, mk, ko, mins, gk and 11 more | 278, 305, 918, 930, 932, 933, 935 | open |
| 932 | `parts/12-learner/69-edge-lab-two-2-line-watch-tick-03.js` | 92 | renderLines, wrap, fnv, fingerprint, syncState, syncNow, csvCell, rows and 13 more | 1, 473, 491, 613, 626, 651, 934, 935, 937, 1255 | open |
| 933 | `parts/12-learner/69-edge-lab-two-2-line-watch-tick.js` | 101 | renderQuality, rec, notifPerm, notify, tell, pay, settledWatch, rows and 14 more | 1, 491, 651, 819, 928, 929, 930, 931, 934, 935 | open |
| 934 | `parts/12-learner/70-edge-lab-two-3-render-tools-02.js` | 55 | restoreFrom, pickBackupFile, renderTools, o, listOk, before, total, incoming and 7 more | 14, 256, 307, 589, 596, 605, 613, 932, 933, 935 | open |
| 935 | `parts/12-learner/70-edge-lab-two-3-render-tools-03.js` | 77 | afterTools, on, msg, el, m, p, s, ok and 1 more | 819, 925, 929, 930, 931, 932, 933, 934, 937 | open |
| 936 | `parts/12-learner/70-edge-lab-two-3-render-tools-04.js` | 36 | init | 3, 517, 615, 628, 632, 636, 928, 930 | open |
| 937 | `parts/12-learner/70-edge-lab-two-3-render-tools.js` | 85 | toCsv, stamp, z, deliver, exportPicksCsv, exportLedgerCsv, exportBackup, d and 6 more | 14, 596, 601, 651, 724, 725, 745, 911, 932, 935 | open |
| 938 | `parts/12-learner/71-learn-tidy-02.js` | 24 | start, css, renderConfigsPanel | 451, 473, 538, 939, 1030 | open |
| 939 | `parts/12-learner/71-learn-tidy.js` | 101 | bbLearnTidyInstall, opened, boxKey, glance, liveEntries, tunerLive, learnedNow, honestTop and 8 more | 1, 29, 88, 149, 152, 154, 155, 158, 519, 938 | open |

## 13. Brain that works in the background

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 940 | `parts/ORDER-shared-bb-evidence-engine.js` | 38 |  | 741, 770 | open |
| 941 | `parts/13-background-brain/01-shadow-slate-guard.js` | 91 | bbShadowSlateGuard, markedUpload, allowed, workerRoute, unneeded, on, nativeFetch, verifyingOnly and 12 more | 1, 3, 5, 12, 305, 320, 322, 1002, 1008, 1009 | open |
| 942 | `parts/13-background-brain/02-last5-shadow-log-veto.js` | 63 | bbLast5ShadowMarginSide, bbLast5ShadowLogVeto, roleA, pickA, form, entry, h2h, pickText and 2 more | 295, 327, 441, 445, 451, 480, 485, 584 | open |
| 943 | `parts/13-background-brain/03-resolve-team-venue-is-home-02.js` 🔒 | 65 | bbSlateFetch, bbPreloadSlate, part, have, ctrl, tm, r, j and 3 more | 133, 155, 156, 309, 591, 669, 944, 945 | open |
| 944 | `parts/13-background-brain/03-resolve-team-venue-is-home-03.js` 🔒 | 72 | bbPackTouch, bbSlateTimer, bbWorkerCacheOn, bbNeutralGame, bbResolveTeamVenueIsHome, league, lk, caps and 11 more | 3, 12, 90, 142, 150, 155, 156, 159, 943, 945 | open |
| 945 | `parts/13-background-brain/03-resolve-team-venue-is-home.js` 🔒 | 77 | bbPackFetchPair, bbSlateResetForLeague, bbSlateCollect, bbSlateEligible, caps, ctrl, tm, r and 4 more | 90, 133, 154, 155, 156, 372, 403, 943, 944 | open |
| 946 | `parts/13-background-brain/04-shadow-veto-lab-02.js` | 12 | sup | 911, 925, 926, 947 | open |
| 947 | `parts/13-background-brain/04-shadow-veto-lab.js` | 94 | esc, readArr, agg, stats, table, renderTab, a, settled and 16 more | 485, 911, 946, 1003 | open |
| 948 | `parts/13-background-brain/05-point-in-time-window-02.js` | 79 | seedOf, rng, wilson, shrink, holm, binomLowerTail, normCdf, tCdf and 1 more | 307, 949, 962, 966, 968, 972, 984 | open |
| 949 | `parts/13-background-brain/05-point-in-time-window-03.js` | 101 | clusteredBootstrap, asMs, finalAvailableAt, pointInTimeWindow, eventKeyOf, competitionOf, resultOf | 130, 329, 406, 772, 790, 948, 951, 952, 954, 984 | open |
| 950 | `parts/13-background-brain/05-point-in-time-window.js` | 88 | spendAlpha, num, isMs, lower, normName, mean, sd, round and 3 more | 145, 147, 269, 378, 392, 451, 462, 519, 901, 954 | open |
| 951 | `parts/13-background-brain/06-flatten-02.js` | 69 | gateFailures, bufferOf, reconstructionUsable, shiftOf, gameOf, lists, flatten | 601, 790, 809, 949, 952, 954, 956, 961, 962, 966 | open |
| 952 | `parts/13-background-brain/06-flatten-03.js` | 59 |  | 473, 787, 790, 949, 950, 951, 953, 954, 961 | open |
| 953 | `parts/13-background-brain/06-flatten-04.js` | 56 | sameFinals, pairs, otherFinals, dedupeGames, score, better | 952, 984 | open |
| 954 | `parts/13-background-brain/06-flatten.js` | 87 | sideOf, gradeOf, pickActual, savedPickOf, actualOf, pairClean, seriesOf, seriesDepth and 1 more | 295, 777, 786, 790, 838, 901, 949, 950, 951, 984 | open |
| 955 | `parts/13-background-brain/07-coverage-matrix-02.js` | 84 | recencyBlendMean, coreProjection, wavg, fin, h2hWeight, soundInputs, teamPoints | 145, 392, 616, 956, 957, 961, 984 | open |
| 956 | `parts/13-background-brain/07-coverage-matrix-03.js` | 97 | fitGame, D, withShift, marketNumber, withAverages, rawNumbers, points, cfgNo and 2 more | 1, 129, 131, 139, 955, 957, 959, 961, 973, 984 | open |
| 957 | `parts/13-background-brain/07-coverage-matrix-04.js` | 28 | settingShift, replayWith | 812, 955, 956, 961, 973, 984, 998 | open |
| 958 | `parts/13-background-brain/07-coverage-matrix.js` | 81 | tierOf, coverageMatrix, bucket | 147, 584, 901, 954, 984, 985, 1111 | open |
| 959 | `parts/13-background-brain/08-complete-games-02.js` | 98 | finishRunForm, own, checkFormula, replayParity, formulaReport, chronoSplit, perEvent | 457, 461, 488, 563, 956, 961, 962, 966, 968, 984 | open |
| 960 | `parts/13-background-brain/08-complete-games-03.js` | 48 | candidateGrid, cfgId, sameCfg, windowOk, poolingK, parentLeagues, absErrCached | 406, 759, 911, 954, 956, 962, 964, 965, 968, 984 | open |
| 961 | `parts/13-background-brain/08-complete-games.js` | 100 | rawOf, deltaReplay, codeId, plus, formOf, median, averagesOf, completeGames and 5 more | 169, 266, 347, 352, 456, 955, 956, 957, 959, 984 | open |
| 962 | `parts/13-background-brain/09-projection-experiment-02.js` | 88 | projectionExperiment, absErr, pairedDiffs | 147, 492, 512, 519, 715, 739, 802, 959, 960, 965 | open |
| 963 | `parts/13-background-brain/09-projection-experiment-03.js` | 86 | rowWin, sideOutcome, paidOf, lineScore, moneyProof, policyStats, decisionType, thresholdEligible and 2 more | 584, 735, 787, 911, 923, 959, 967, 968, 971, 984 | open |
| 964 | `parts/13-background-brain/09-projection-experiment-04.js` | 17 | thresholdPrior | 406, 959, 960, 963, 965, 968, 971 | open |
| 965 | `parts/13-background-brain/09-projection-experiment.js` | 55 | projectionPrior, uniqEvents, exclusionTally, fingerprintOf, dataFingerprint, stampExperiment, frozenOf, hypothesisOf | 147, 406, 492, 960, 962, 966, 968, 971, 974, 984 | open |
| 966 | `parts/13-background-brain/10-threshold-experiment-02.js` | 101 | advReplay, advancedExperiment, err, diffs, thresholdMultExperiment, calibrationLab | 147, 473, 492, 512, 802, 959, 965, 975, 984, 985 | open |
| 967 | `parts/13-background-brain/10-threshold-experiment-03.js` | 36 | categorizeReason, noPlayLab, residualProfile | 584, 607, 949, 959, 963, 984, 985 | open |
| 968 | `parts/13-background-brain/10-threshold-experiment.js` | 75 | thresholdExperiment, gains | 147, 512, 519, 606, 802, 827, 959, 960, 963, 965 | open |
| 969 | `parts/13-background-brain/11-canary-monitor-02.js` | 47 | mixtureRho, asObs, clusteredSigma2, harmSequence | 473, 669, 970, 980, 984 | open |
| 970 | `parts/13-background-brain/11-canary-monitor-03.js` | 70 | canaryMonitor, passTest, verdictPass, seqTest, championMonitor | 607, 669, 949, 969, 973, 974, 975, 984, 986 | open |
| 971 | `parts/13-background-brain/11-canary-monitor-04.js` | 61 | hash32, canaryArm, rowReturn, scopeRows, perEventChrono, thresholdPopulation, settingOf, settingId and 4 more | 378, 492, 601, 963, 964, 965, 973, 974, 975, 984 | open |
| 972 | `parts/13-background-brain/11-canary-monitor.js` | 86 | teamMarketMemory, shadowVetoLab, slimFeatures, slimBatch | 295, 473, 584, 601, 607, 787, 790, 948, 984, 988 | open |
| 973 | `parts/13-background-brain/12-advance-promotions-02.js` | 67 | migrateRegistry, rec, pastVerdict, at, proven, pastSummary | 9, 182, 462, 519, 956, 971, 974, 975, 984, 985 | open |
| 974 | `parts/13-background-brain/12-advance-promotions-03.js` | 97 | advancePromotions, log, archive, summary | 1, 15, 147, 307, 324, 965, 970, 971, 973, 975 | open |
| 975 | `parts/13-background-brain/12-advance-promotions.js` | 95 | incumbentOf, incumbentKey, freshDiffs, scopeWho, promotionExplain, syncMirror, newEntry, validateRegistry | 285, 492, 519, 601, 725, 966, 971, 973, 974, 984 | open |
| 976 | `parts/13-background-brain/13-honest-walk-02.js` | 87 | honestSide, honestRow, honestRows, honestShape, honestTrust, honestChance, honestPair, honestAt and 6 more | 353, 911, 956, 963, 977, 979, 980, 982, 984, 996 | open |
| 977 | `parts/13-background-brain/13-honest-walk-03.js` | 61 | honestWalk, learnUntil, honestMean, honestOld, honestScore, sq | 512, 519, 601, 864, 911, 956, 976, 979, 980, 984 | open |
| 978 | `parts/13-background-brain/13-honest-walk.js` | 55 | legacyLive, livePromotionFor, live, pack, controlRepeatedTesting | 147, 492, 601, 725, 932, 950, 971, 984, 985, 995 | open |
| 979 | `parts/13-background-brain/14-rated-report-02.js` | 64 | ratedOf, ratedRow, linkRates, ratedReport, part, tell, won, groupBy | 512, 636, 725, 911, 961, 976, 977, 980, 984, 985 | open |
| 980 | `parts/13-background-brain/14-rated-report.js` | 77 | honestDrift, honestReport, tidy, soundRate, ratedNumbers, pair, ratedGame, pairs and 1 more | 352, 462, 512, 516, 636, 725, 977, 979, 982, 984 | open |
| 981 | `parts/13-background-brain/14a-centre-02.js` | 11 | centreReport | 911, 965, 977, 982, 984, 985 | open |
| 982 | `parts/13-background-brain/14a-centre.js` | 96 | betterShifts, betterGame, betterQuarters, centreParams, centreHeight, centreSd, centreChance, centrePair and 6 more | 352, 353, 462, 465, 518, 976, 980, 981, 984, 996 | open |
| 983 | `parts/13-background-brain/14b-exam.js` | 41 | examRows, examBlock, examReport | 168, 606, 864, 911, 977, 984, 985 | open |
| 984 | `parts/13-background-brain/15-run-all-02.js` | 96 |  | 949, 955, 956, 959, 963, 966, 973, 975, 976, 982 | open |
| 985 | `parts/13-background-brain/15-run-all.js` | 78 | runAll, inc, liveThreshold | 492, 725, 741, 807, 911, 958, 959, 966, 973, 979 | open |
| 986 | `parts/13-background-brain/16-evidence-runner-1-live-changes-html-02.js` | 93 | pullServer, current, statusPill, cfgText, settingText, liveChangesHtml, moneyHtml, shadowHtml and 1 more | 5, 147, 181, 220, 323, 473, 987, 992, 993, 994 | open |
| 987 | `parts/13-background-brain/16-evidence-runner-1-live-changes-html-03.js` | 22 | honestHtml | 473, 538, 725, 986, 988, 992, 997, 1045 | open |
| 988 | `parts/13-background-brain/16-evidence-runner-1-live-changes-html.js` | 100 | bbEvidenceRunnerInstall, esc, pct, whole, trim, batches, thresholds, engineSource and 6 more | 3, 82, 307, 489, 519, 607, 636, 717, 741, 972 | open |
| 989 | `parts/13-background-brain/16b-exam-html.js` | 18 | examHtml | 473, 538, 606, 636, 986, 988, 992 | open |
| 990 | `parts/13-background-brain/16c-centre-html.js` | 14 | centreHtml | 473, 538, 636, 911, 986, 988, 992, 1045, 1254 | open |
| 991 | `parts/13-background-brain/16d-health-html.js` | 16 | pullHealth, healthHtml, healthNow | 5, 323, 473, 519, 538, 636, 678, 744, 988, 992 | open |
| 992 | `parts/13-background-brain/17-evidence-runner-2-card-html-02.js` | 76 | cardHtml, render, evOpen | 84, 147, 220, 307, 473, 519, 538, 607, 986, 994 | open |
| 993 | `parts/13-background-brain/17-evidence-runner-2-card-html-03.js` | 33 | prevRender, renderConfigsPanel, bbEvidence | 307, 519, 636, 903, 941, 986, 988, 992 | open |
| 994 | `parts/13-background-brain/17-evidence-runner-2-card-html.js` | 61 | ratingsHtml, formulaHtml, brainHtml, backtestHtml | 88, 198, 473, 488, 512, 538, 601, 636, 986, 992 | open |
| 995 | `parts/13-background-brain/18-evidence-promotion-02.js` | 91 | better, postSim, __bbBetterNow, __bbEvRunRate | 314, 317, 327, 442, 473, 516, 540, 601, 996, 998 | open |
| 996 | `parts/13-background-brain/18-evidence-promotion-03.js` | 92 | takeChance, honestPass, betterMarks, centrePass, pull | 5, 323, 442, 473, 512, 519, 976, 982, 995, 998 | open |
| 997 | `parts/13-background-brain/18-evidence-promotion-04.js` | 13 | liveEntries, bbEvPromotions | 518, 558, 560, 810, 827, 903, 939, 986, 987, 998 | open |
| 998 | `parts/13-background-brain/18-evidence-promotion.js` | 98 | bbEvidencePromotionInstall, add, E, lower, killed, resting, parseSeries, seriesFor and 12 more | 14, 518, 560, 601, 636, 812, 826, 995, 996, 997 | open |
| 999 | `parts/13-background-brain/19-specials.js` | 39 | pull, fresh, good, pair, sure, rowOf, facing, picksFor and 4 more | 5, 88, 353, 516, 518, 519, 547, 636, 791, 941 | open |
| 1000 | `parts/13-background-brain/20-fast-repredict-02.js` | 95 | capture, seal, unseal, regen, apply, undo, undoOf, __bbAbsence and 1 more | 1, 4, 14, 87, 88, 90, 137, 1002, 1003, 1006 | open |
| 1001 | `parts/13-background-brain/20-fast-repredict-03.js` | 77 | usable, find, readyRow, ask, saved, linesOf, fillLines, rowsOf and 4 more | 143, 147, 321, 472, 512, 591, 636, 1002, 1003, 1239 | open |
| 1002 | `parts/13-background-brain/20-fast-repredict-04.js` | 54 | tryApplyForSelectedFixture, pruneExpired, __bbFastVerifySnap, __bbFetchBusy, bbFastRepredict | 87, 130, 263, 311, 324, 548, 941, 1000, 1001, 1003 | open |
| 1003 | `parts/13-background-brain/20-fast-repredict.js` | 77 | bbFastRepredictInstall, fieldEls, marketEls, jclone, jsonOf, plainOf, baseline, storeSlice and 15 more | 88, 346, 362, 365, 453, 502, 512, 1000, 1001, 1002 | open |
| 1004 | `parts/13-background-brain/21-ready-02.js` | 72 | pull, bookKey, bookOf, keepBooks, playsFirst, kept, fromPhone, matchListKnown and 1 more | 15, 88, 90, 499, 517, 591, 1039, 1041, 1043, 1064 | open |
| 1005 | `parts/13-background-brain/21-ready.js` | 87 | bbReadyInstall, disk, take, use, join, joined, deleted, extra and 4 more | 84, 538, 621, 636, 680, 745, 752, 790, 835, 890 | open |
| 1006 | `parts/13-background-brain/22-shadow-slate-1-book-plan-02.js` | 98 | predictOne, capturedIndex, readAgain, sameGame, onHold, bookPlan, SOON_FIRST_MS, __bbFixtureFetchP and 5 more | 5, 14, 130, 186, 274, 278, 303, 1000, 1007, 1008 | open |
| 1007 | `parts/13-background-brain/22-shadow-slate-1-book-plan-03.js` | 45 | nbaFirst, predictPlan | 636, 790, 807, 1006, 1008, 1009, 1011, 1234 | open |
| 1008 | `parts/13-background-brain/22-shadow-slate-1-book-plan.js` | 94 | bbShadowSlateInstall, save, log, sleep, waitFor, withTimeout, lk, providerFor and 19 more | 25, 89, 90, 130, 309, 941, 1006, 1007, 1009, 1011 | open |
| 1009 | `parts/13-background-brain/23-shadow-slate-2-main-02.js` | 93 | predictAndUpload, awaitFastVerdicts, learnedSettings, verifyFast, firstDiff, uploadShadowBatches, __bbFastVerdicts, __bbFastVerifyResult and 3 more | 147, 311, 324, 374, 491, 547, 941, 1008, 1010, 1011 | open |
| 1010 | `parts/13-background-brain/23-shadow-slate-2-main-03.js` | 75 | ssUploadSig, settleHeadless, sig, uploadRecords, MODE_VERIFY | 5, 147, 586, 591, 607, 669, 752, 757, 790, 1009 | open |
| 1011 | `parts/13-background-brain/23-shadow-slate-2-main.js` | 99 | main, nearWorkerCap, collectCapHit, finishSlate | 309, 323, 547, 636, 752, 807, 919, 1007, 1008, 1009 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1012 | `parts/14-auto-parlay/01-page-ap-modal.html` | 85 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more | 220, 473, 1030 | open |
| 1013 | `parts/14-auto-parlay/02-load-02.js` | 90 | fmtTime, freshCfg, load, stored, providerFields, hasProviderTime, providerMs, providerRaw and 6 more | 130, 147, 327, 389, 759, 1016, 1034, 1048, 1049, 1055 | open |
| 1014 | `parts/14-auto-parlay/02-load-03.js` | 100 | apWaitAgain, apForMode, idbOpen, idbPut, cutoff, g, IDB_NAME, rq and 1 more | 134, 231, 1015, 1016, 1033, 1034, 1036, 1040, 1071, 1078 | open |
| 1015 | `parts/14-auto-parlay/02-load-04.js` | 28 | idbGet, idbFlush, rq, _idbDirty, json | 182, 1014, 1019 | open |
| 1016 | `parts/14-auto-parlay/02-load.js` | 95 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 19 more | 148, 307, 309, 327, 498, 1013, 1014, 1024, 1034, 1047 | open |
| 1017 | `parts/14-auto-parlay/03-ap-attach-sporty-book-02.js` | 95 | isFullPlay, strength, edgeMult, cmpPick, marketName, pickText, resolveMarketIdentity, canonicalParlayMarketKey and 21 more | 442, 473, 537, 1018, 1024, 1040, 1051, 1052, 1070, 1246 | open |
| 1018 | `parts/14-auto-parlay/03-ap-attach-sporty-book-03.js` | 98 | candFromPick, apAttachSportyBook, ln, mk, _st, _s, stash, norm and 15 more | 282, 315, 320, 441, 473, 540, 715, 1017, 1019, 1020 | open |
| 1019 | `parts/14-auto-parlay/03-ap-attach-sporty-book.js` | 87 | saveNow, save, flushSaveNow, hydrateFromIdb, gradeRank, usedLine, json, own and 6 more | 307, 473, 512, 911, 1015, 1017, 1018, 1020, 1023, 1034 | open |
| 1020 | `parts/14-auto-parlay/04-ap-resolve-sporty-book-async-02.js` | 77 | bestOfGame, dirOfCand, n, w, wou, ln, ok, alts and 5 more | 295, 315, 604, 843, 1017, 1018, 1019, 1024, 1039, 1040 | open |
| 1021 | `parts/14-auto-parlay/04-ap-resolve-sporty-book-async-03.js` | 97 | leagueTier, normLg, sideDir, TIER_EXPLICIT, TIER0_RE, s, CAL, TIER_PEN | 90, 352, 556, 557, 1022, 1024, 1027, 1070 | open |
| 1022 | `parts/14-auto-parlay/04-ap-resolve-sporty-book-async-04.js` | 58 | buildTrackRecord, add, readTrackedPicks, T, r, res, pw, push and 7 more | 14, 651, 745, 1021, 1027, 1070 | open |
| 1023 | `parts/14-auto-parlay/04-ap-resolve-sporty-book-async.js` | 94 | apResolveSportyBookAsync, TB, dirOf, m, need, proto, dig, t and 15 more | 5, 148, 278, 282, 303, 315, 320, 512, 1072, 1246 | open |
| 1024 | `parts/14-auto-parlay/05-select-parlay-ex-02.js` | 97 | selectParlayEx, rank, better, backupFor, gameOf, n, now, out and 17 more | 119, 147, 442, 445, 537, 1016, 1017, 1025, 1246, 1253 | open |
| 1025 | `parts/14-auto-parlay/05-select-parlay-ex-03.js` | 100 | legOf, selectParlay, pickLabel, marketLabel, sameSelection, fmtPct, apBookableMarketKey, diffMk and 17 more | 1023, 1024, 1034, 1035, 1055, 1070, 1246, 1253 | open |
| 1026 | `parts/14-auto-parlay/05-select-parlay-ex-04.js` | 45 | apCompleteBook, leagueOptions, spDistinct, spWordContains, b, sel, out, BB_SPORTY_DISTINCT | 134, 198, 1017, 1028, 1030, 1032, 1043, 1053, 1070, 1246 | open |
| 1027 | `parts/14-auto-parlay/05-select-parlay-ex.js` | 59 | getTrack, getTrackCached, shrinkRes, calibrate, candKey, all, cur, _trackCache and 7 more | 746, 1021, 1022, 1024, 1048, 1070 | open |
| 1028 | `parts/14-auto-parlay/06-draw-leagues-all-02.js` | 70 | bbAllLeaguesForDay, allStopTimer, allSearchText, c, opts, gk, st, g and 3 more | 1026, 1029, 1030, 1032, 1044, 1070, 1078 | open |
| 1029 | `parts/14-auto-parlay/06-draw-leagues-all-03.js` | 52 | allEnsureList, allPrefetch, tok, el, done, c, q | 300, 1028, 1030, 1031, 1032, 1033, 1064, 1069 | open |
| 1030 | `parts/14-auto-parlay/06-draw-leagues-all-04.js` | 84 | updateLeagueCount, apLetter, drawLeaguesAll, l, list, countEl, msg, _rdDay and 11 more | 607, 640, 770, 823, 838, 886, 895, 938, 996, 1032 | open |
| 1031 | `parts/14-auto-parlay/06-draw-leagues-all-05.js` | 28 | extra, noMatches, b | 211, 451, 1029, 1030, 1032, 1033 | open |
| 1032 | `parts/14-auto-parlay/06-draw-leagues-all.js` | 101 | matchSportyTournamentToLeague, spCache, spBase, spFresh, allFresh, spDayKeyOfMs, bbMatchBookTournamentToLeague, t and 15 more | 5, 130, 231, 292, 362, 1026, 1028, 1029, 1030, 1070 | open |
| 1033 | `parts/14-auto-parlay/07-predict-one-now-02.js` | 79 | discover, bbApLog, bbApBoardWarn, setErr, predictOne, turn, off, _dLs and 8 more | 15, 1014, 1016, 1029, 1034, 1036, 1040, 1044, 1045, 1069 | open |
| 1034 | `parts/14-auto-parlay/07-predict-one-now-03.js` | 89 | predictOneNow, off, kickoffAtStartGate, _saved, _reloads, fs, busy, started and 7 more | 247, 311, 334, 512, 681, 698, 849, 1016, 1033, 1036 | open |
| 1035 | `parts/14-auto-parlay/07-predict-one-now-04.js` | 71 | startedMeanwhile, gate, rr, picks, normTeam, metaHome, comparableEventIds, rt and 1 more | 269, 325, 397, 512, 547, 788, 807, 1016, 1025, 1039 | open |
| 1036 | `parts/14-auto-parlay/07-predict-one-now.js` | 80 | leagueLabel, readFixtureOptions, hasFixture, ensureFixtures, apFindSameGame, apOfDay, apToDay, o and 8 more | 134, 137, 278, 309, 406, 807, 1033, 1034, 1038, 1071 | open |
| 1037 | `parts/14-auto-parlay/08-ap-tracked-picks-for-02.js` | 94 | apTrackedPicksFor, apShadowNormalizeName, apNameKey, apSameTeams, apLeagueKey, apForgottenAt, apSavedPredictionFor, st and 14 more | 90, 278, 295, 512, 517, 540, 591, 1038, 1041, 1044 | open |
| 1038 | `parts/14-auto-parlay/08-ap-tracked-picks-for-03.js` | 101 | apShadowNormalizeId, apSavedRows, apReadyRowOk, apImportShadowFastRows, apSeedShadowGamesForDay | 134, 295, 498, 512, 517, 1036, 1037, 1041, 1043, 1070 | open |
| 1039 | `parts/14-auto-parlay/08-ap-tracked-picks-for.js` | 101 | apHasLines, apNoLineGame, apKeepReady, apBookTurn, go, apFinishGame, AP_NO_LINES, el and 13 more | 295, 323, 473, 512, 517, 538, 540, 679, 1004, 1035 | open |
| 1040 | `parts/14-auto-parlay/09-ap-shadow-slate-picks-for-02.js` | 71 | apFillReady, apReadyOf, apProcessShadowFastQueue | 307, 378, 445, 512, 540, 1017, 1033, 1041, 1043, 1044 | open |
| 1041 | `parts/14-auto-parlay/09-ap-shadow-slate-picks-for-03.js` | 95 | apShadowSlatePicksFor, pendingFor, scopeGames, acquireWake, releaseWake, order, _wakeTurn, turn and 1 more | 12, 325, 473, 1004, 1037, 1038, 1040, 1044, 1045, 1070 | open |
| 1042 | `parts/14-auto-parlay/09-ap-shadow-slate-picks-for-04.js` | 14 | apIntentSet, apIntentClear | 1016, 1041, 1044, 1045, 1047, 1064 | open |
| 1043 | `parts/14-auto-parlay/09-ap-shadow-slate-picks-for.js` | 90 | apShadowHasLine, apLoadShadowFastDay, apRowUsable, apReadyGames, apReadyLeagues, apBrokenGame, apNoAnswer, apReadyBeats and 5 more | 12, 295, 517, 1004, 1038, 1040, 1044, 1045, 1070, 1234 | open |
| 1044 | `parts/14-auto-parlay/10-run-loop-02.js` | 92 | runLoop, dk, again, _shadowLocalSeeded, _shadowRemoteDone, _shadowRemoteUsed, lg, _tDisc0 and 7 more | 8, 11, 16, 131, 134, 1033, 1037, 1040, 1041, 1043 | open |
| 1045 | `parts/14-auto-parlay/10-run-loop-03.js` | 97 | pauseRun, counts, renderLive, go, turns, finished, c, _rlLast and 3 more | 130, 146, 202, 240, 241, 247, 1033, 1041, 1043, 1047 | open |
| 1046 | `parts/14-auto-parlay/10-run-loop-04.js` | 75 | renderProgressOnly, render, markSeg, c, pct, status, bar, pill and 6 more | 115, 290, 307, 849, 1016, 1034, 1044, 1050, 1051, 1243 | open |
| 1047 | `parts/14-auto-parlay/10-run-loop.js` | 78 | apIntentGet, apAutoResume, apAutoResumeSoon, apNotifyDone, apAskNotifyOnce, it, engineReady, dk and 2 more | 301, 307, 309, 1016, 1041, 1042, 1044, 1045, 1051, 1067 | open |
| 1048 | `parts/14-auto-parlay/11-render-all-games-02.js` | 100 | candidateRank, liveStatusRows, isLocked, mode, ar, hardHiddenGames, groups, picks and 14 more | 307, 903, 1013, 1024, 1027, 1049, 1051, 1095, 1253 | open |
| 1049 | `parts/14-auto-parlay/11-render-all-games-03.js` | 83 | row, makeSlipSnapshot, slipSnapshotKey, b, match, first, AP_TABLE_ROW_CAP, shownGroups and 5 more | 364, 1013, 1048, 1050, 1052, 1056, 1059, 1070, 1071, 1237 | open |
| 1050 | `parts/14-auto-parlay/11-render-all-games-04.js` | 55 | renderBook, bar, sel, snapshot, so, anyPlay, layout, toggle and 4 more | 1004, 1016, 1041, 1046, 1049, 1055, 1056, 1063, 1069, 1070 | open |
| 1051 | `parts/14-auto-parlay/11-render-all-games.js` | 91 | lineOf, apStoredHasH2HFail, apNoGamesText, renderAllGames, candidates, addCandidate, t, m and 14 more | 119, 147, 307, 445, 473, 537, 1017, 1041, 1046, 1047 | open |
| 1052 | `parts/14-auto-parlay/12-sporty-validate-live-selection-02.js` | 92 | liveCheck, bookBaseUrl, legName, usedAlready, bookIdOf, skipHtmlOf, movedHtmlOf, onceEach and 18 more | 119, 315, 1017, 1054, 1055, 1056, 1057, 1058, 1059, 1061 | open |
| 1053 | `parts/14-auto-parlay/12-sporty-validate-live-selection-03.js` | 54 | poolMap, worker, legData, fillBooks, sameSlip, res, i, ws and 7 more | 148, 295, 517, 591, 1023, 1026, 1054, 1056, 1059, 1070 | open |
| 1054 | `parts/14-auto-parlay/12-sporty-validate-live-selection-04.js` | 73 | validateLegs, base, listed, results, k, liveData, response, providerKickoffCheck and 5 more | 162, 189, 190, 200, 307, 1052, 1053, 1083, 1091, 1252 | open |
| 1055 | `parts/14-auto-parlay/12-sporty-validate-live-selection.js` 🔒 | 101 | slipStats, parlayText, bbSportyValidateLiveSelection, combined, c, st, b, returnedId and 12 more | 269, 278, 281, 283, 285, 292, 305, 1052, 1070, 1246 | open |
| 1056 | `parts/14-auto-parlay/13-book-slip-now-02.js` | 99 | legLine, bindCopyBox, bookSlip, bookSlipNow, bkClean, bkLoad, codesLostHtml, b and 11 more | 290, 307, 415, 1049, 1052, 1053, 1057, 1058, 1059, 1061 | open |
| 1057 | `parts/14-auto-parlay/13-book-slip-now-03.js` | 95 | bkSave, bkKeep, bkCut, bkAdd, bkReset, openGames, renderBookings, rndLoad and 14 more | 220, 473, 538, 678, 1052, 1056, 1059, 1061, 1062, 1063 | open |
| 1058 | `parts/14-auto-parlay/13-book-slip-now.js` | 102 | bookSafe, bangCode, bangHtml, postBook, sortByKickoff, splitIsCorrect, finalChecks, g and 10 more | 148, 269, 290, 591, 669, 1052, 1056, 1060, 1061, 1070 | open |
| 1059 | `parts/14-auto-parlay/14-run-split-02.js` | 58 | renderRand, multiBegin, multiGoText, multiEnd, goneOn, slipChanged, el, usedN and 6 more | 220, 307, 473, 538, 1049, 1052, 1056, 1057, 1060, 1061 | open |
| 1060 | `parts/14-auto-parlay/14-run-split-03.js` | 53 | runSplit, m, n, pf, accepted, chunks, noTime, bangs and 2 more | 153, 290, 307, 415, 512, 849, 1013, 1052, 1058, 1059 | open |
| 1061 | `parts/14-auto-parlay/14-run-split-04.js` | 56 | runRandom, m, n, pf, accepted, pool, pick, bang and 2 more | 220, 290, 307, 415, 1052, 1056, 1057, 1058, 1059, 1063 | open |
| 1062 | `parts/14-auto-parlay/14-run-split-05.js` | 57 | bindMulti, bw, b, sp, so | 307, 941, 1056, 1057, 1059, 1060, 1061, 1063, 1068, 1095 | open |
| 1063 | `parts/14-auto-parlay/14-run-split.js` | 86 | multiKey, multiN, askGone, setMultiN, updateMultiHint, setMultiMode, renderMultiTools, randomInt and 13 more | 290, 406, 473, 835, 1050, 1052, 1057, 1059, 1061, 1062 | open |
| 1064 | `parts/14-auto-parlay/15-bind-02.js` | 67 | setLeague, openPanel, closePanel, clearAll, forgetAll, i, m, bo0 and 4 more | 134, 639, 745, 941, 1004, 1013, 1029, 1042, 1065, 1070 | open |
| 1065 | `parts/14-auto-parlay/15-bind-03.js` | 94 | bind, setLegs, setDay, positionApDayMenu, closeApDayMenu, openApDayMenu, hb, raw and 3 more | 307, 1016, 1043, 1044, 1045, 1064, 1069, 1253 | open |
| 1066 | `parts/14-auto-parlay/15-bind-04.js` | 47 | seg, bindLeagueAZ, jump, go, b, t, az, dragging and 2 more | 115, 123, 124, 1030, 1044, 1064, 1067, 1069 | open |
| 1067 | `parts/14-auto-parlay/15-bind-05.js` | 96 | L, b, t, boxes | 1030, 1047, 1064, 1066 | open |
| 1068 | `parts/14-auto-parlay/15-bind-06.js` | 15 | resumePending | 307, 785, 1016, 1041, 1044, 1045, 1062, 1064 | open |
| 1069 | `parts/14-auto-parlay/15-bind.js` | 98 | copyText, fallback, apSportyBoard, apBoardFilter, openLeagues, closeLeagues, drawLeagues, ta and 15 more | 5, 276, 277, 278, 290, 303, 451, 770, 1033, 1066 | open |
| 1070 | `parts/14-auto-parlay/16-bb-auto-parlay-02.js` | 70 | BBAutoParlay | 310, 1017, 1032, 1038, 1041, 1043, 1053, 1055, 1058, 1064 | open |
| 1071 | `parts/14-auto-parlay/16-bb-auto-parlay.js` | 59 | init, m, __bbApShowAllRows, __bbParlaySuppressAutoload, __bbFixtureFetchP | 18, 88, 307, 512, 1014, 1019, 1033, 1036, 1037, 1045 | open |
| 1072 | `parts/14-auto-parlay/17-ticket-book.js` | 54 | digits, lineOf, sideOf, startOf, teamsMatch, identityFor, bbTicketBook | 278, 282, 286, 289, 295, 327, 604, 638, 843, 1023 | open |
| 1073 | `parts/14-auto-parlay/18-lock-rank-02.js` | 75 | tally, decide, choose, describe, known, LockRankV1 | 339, 369, 451, 479, 495, 519, 601, 607, 898, 1074 | open |
| 1074 | `parts/14-auto-parlay/18-lock-rank.js` | 77 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 4 more | 1, 512, 658, 716, 717, 834, 838, 862, 888, 1073 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1075 | `parts/15-results-and-reports/01-results-by-match-02.js` | 53 | allRows, oneEach, build, put, render | 1076, 1078 | open |
| 1076 | `parts/15-results-and-reports/01-results-by-match-03.js` | 54 | save, open, close, addButton, __rvRepaint, ResultsView, installResultsView | 18, 540, 642, 745, 1075, 1077, 1078, 1243, 1255 | open |
| 1077 | `parts/15-results-and-reports/01-results-by-match-04.js` | 56 | niceLeague, margin, actualText, pickText, winPct, rows | 245, 473, 517, 540, 592, 595, 596, 623, 641, 1255 | open |
| 1078 | `parts/15-results-and-reports/01-results-by-match.js` | 56 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install | 220, 451, 473, 540, 678, 745, 911, 1014, 1028, 1076 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1079 | `parts/16-debug/01-cloudflare-count.js` | 17 | bbUsageFmt, bbUsageBadgeHtml, bbUsageRefresh, g_bbUsage | 5, 323, 473, 1030, 1044, 1086 | open |
| 1080 | `parts/16-debug/02-early-debug.js` | 78 | earlyEngineDebug, replay, bbToDate12, bbFmt12Time, bbFmt12DateTime, queue, attempts, BB_MON_SHORT and 13 more | 1, 13, 131, 160, 165, 392, 444, 486, 499, 550 | open |
| 1081 | `parts/16-debug/03-last5-build-form-window-diagnostics.js` | 49 | bbLast5BuildFormWindowDiagnostics, dirWord, S, summarize, seen, valid, isRecord, value and 2 more | 1, 329, 402, 445, 451, 601, 704, 719, 787, 1095 | open |
| 1082 | `parts/16-debug/04-classify-engine-diagnostic-02.js` | 47 | bbEngineDiagnosticSignature, bbCaptureEngineErrorNote, scope, code, normal, store, classification, context and 1 more | 13, 171, 245, 323, 378, 385, 398, 451, 454, 1083 | open |
| 1083 | `parts/16-debug/04-classify-engine-diagnostic.js` | 94 | bbEngineDiagnosticContext, bbClassifyEngineDiagnostic, out, ls, fs, opt, ds, a and 4 more | 12, 147, 285, 305, 323, 364, 451, 491, 1054, 1082 | open |
| 1084 | `parts/16-debug/05-loss-forensics.js` | 99 | bbLossForensics, fin, wilsonLow, p, out, list, plays, cats and 10 more | 441, 735, 888, 901, 903 | open |
| 1085 | `parts/16-debug/06-tracker-debug.js` | 63 | isTrackerPicksView, isTrackerReportView, isTrackerDebugView, isTrackerConfigsView, isTrackerHealthView, trackerDebug, renderTrackerDebugPanel, stamp and 8 more | 13, 14, 18, 550, 601, 612, 639, 1090, 1091, 1093 | open |
| 1086 | `parts/16-debug/07-debug-panel-02.js` | 95 | _render, open, close, applyGlobalEngineAlertState, textArr, line, text, finish and 16 more | 14, 115, 220, 324, 451, 473, 1079, 1088, 1090, 1093 | open |
| 1087 | `parts/16-debug/07-debug-panel-03.js` | 77 | triggerGlobalEngineAlert, ownAlarmText, ownAlarm, storageAlarmSolved, acknowledgeGlobalEngineAlert, bbRdLimiter, raidLog, _sig and 8 more | 13, 14, 18, 143, 242, 263, 271, 324, 588, 713 | open |
| 1088 | `parts/16-debug/07-debug-panel.js` | 97 | renderEngineDebugPanel, esc, log, clear, toggleFilter, copy, AFDB, LOG_LIMIT and 9 more | 13, 143, 550, 582, 646, 898, 1080, 1085, 1086 | open |
| 1089 | `parts/16-debug/08-trigger-tracker-military-raid-02.js` | 98 | maybeReadH2HEnabled, summarizeFetchMetaForDebug, summarizeFixtureMetaForDebug, summarizeParsedForDebug, summarizeCalcForDebug, summarizePickDecisionForDebug, getEngineFetchLabel, getTrackerStateDebugScore and 6 more | 14, 149, 473, 501, 503, 504, 505, 506, 551, 580 | open |
| 1090 | `parts/16-debug/08-trigger-tracker-military-raid-03.js` | 73 | updateTrackerInsightsButton, copyTextToClipboard, _flashTrackerCopyBtn, _trackerPanelCopyText, copyBtn, configBtn, militaryBtn, titleEl and 9 more | 13, 17, 18, 473, 641, 650, 735, 1085, 1086, 1092 | open |
| 1091 | `parts/16-debug/08-trigger-tracker-military-raid.js` | 101 | triggerTrackerMilitaryRaid, getDebugSeverity, getDebugSeverityClass, isIgnoredEngineWatchLine, all, open, known, held and 11 more | 5, 12, 13, 491, 601, 619, 680, 708, 1054, 1085 | open |
| 1092 | `parts/16-debug/09-copy-tracker-data.js` | 28 | copyTrackerData, copyConfigsData, text | 18, 591, 1090 | open |
| 1093 | `parts/16-debug/10-render-header-error-state.js` | 100 | syncTrackerModalView, setTrackerModalView, toggleTrackerDebugView, toggleTrackerConfigsView, toggleTrackerHealthView, renderHeaderErrorState, setFetchInputErrors, setFetchAuditIssues and 18 more | 14, 17, 18, 114, 122, 263, 313, 646, 1085, 1086 | open |
| 1094 | `parts/16-debug/11-build-fetch-audit-issues.js` | 51 | getSelectedFixtureOption, buildFetchAuditIssues, select, opt, issues, fixtureOpt, homeId, awayId and 12 more | 90, 137, 147, 207, 222, 224, 225, 227, 256, 263 | open |
| 1095 | `parts/16-debug/12-pace-audit-read-inputs-02.js` | 96 | bbBuildPaceAuditFeatureSide, bbPaceAuditRelativeDisagreement, bbPaceAuditResolveConsistencyPolicy, ratio, fga, fta, oreb, tov and 18 more | 8, 17, 390, 393, 475, 1096, 1098, 1099, 1100, 1101 | open |
| 1096 | `parts/16-debug/12-pace-audit-read-inputs-03.js` | 43 | bbPaceAuditAcceptStoredPolicy, bbPaceAuditCompetitionIdentity, bbPaceAuditCanonicalEventKey, refused, fresh, same, row, audit and 14 more | 90, 139, 144, 147, 205, 269, 389, 390, 393, 1095 | open |
| 1097 | `parts/16-debug/12-pace-audit-read-inputs.js` | 99 | bbPaceAuditReadStat, bbPaceAuditReadMadeStat, bbPaceAuditReadPossessionStat, bbPaceAuditReadInputs, keys, norm, want, key and 11 more | 141, 159, 184, 249, 373, 473, 475, 485, 689, 1098 | open |
| 1098 | `parts/16-debug/13-build-pace-audit-observation-02.js` | 101 | bbBuildPaceAuditObservation, drtgOpponentPossessions, a, b, missing, row | 159, 160, 162, 184, 393, 475, 519, 1095, 1097, 1101 | open |
| 1099 | `parts/16-debug/13-build-pace-audit-observation-03.js` | 82 | componentIssues, estimatedPossA, estimatedPossB, policyCompetitionId, policy, calculatedDisagreement, diagnosticMetrics, pointsFor and 3 more | 147, 162, 271, 311, 378, 406, 441, 475, 1095, 1100 | open |
| 1100 | `parts/16-debug/13-build-pace-audit-observation-04.js` | 43 | logDebug, pace48 | 113, 116, 160, 173, 175, 393, 475, 1095, 1099, 1101 | open |
| 1101 | `parts/16-debug/13-build-pace-audit-observation.js` | 78 | bbBuildPaceAuditPeriodMetrics, source, periods, keys, item, a, b, missing and 16 more | 84, 140, 147, 162, 271, 441, 475, 1095, 1098, 1100 | open |
| 1102 | `parts/16-debug/14-render-health-dashboard-panel.js` | 86 | getEngineHealthSnapshot, renderHealthDashboardPanel, g_lastRenderedTrackerView, BB_HEALTH_LOG_WINDOW, league, modelHealth, calibration, recentDebugLines and 17 more | 5, 14, 143, 441, 473, 512, 584, 591, 646, 902 | open |
| 1103 | `parts/16-debug/15-pace-audit-self-derived-period-reconciliation-02.js` | 51 | scaledSumB | 729, 1105 | open |
| 1104 | `parts/16-debug/15-pace-audit-self-derived-period-reconciliation-03.js` | 98 | bbPaceAuditBuildQuarterProjectionBundle, bbPaceAuditSelfDerivedRatingRange, bbPaceAuditResolveCompetitionEfficiencyBaseline, root, byMarket, e, p, item and 6 more | 14, 116, 145, 209, 269, 353, 393, 395, 441, 536 | open |
| 1105 | `parts/16-debug/15-pace-audit-self-derived-period-reconciliation.js` | 57 | bbPaceAuditSelfDerivedPeriodReconciliation, BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION, fullA, list, valid, sumA, sumB, relA and 4 more | 350, 441, 458, 1103, 1104 | open |
| 1106 | `parts/16-debug/16-compute-model-health-from-picks.js` | 64 | bbComputeModelHealthFromPicks, checkModelHealth, getTrackedInputSource, bbChance, bbPickChances, allEvents, recentWindow, recentEvents and 19 more | 14, 90, 441, 442, 595, 677, 679, 707, 744, 748 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1107 | `parts/17-phone-app/01-durable-storage-1-open-db-02.js` | 99 | fail, tx, to, d, out | 1110 | open |
| 1108 | `parts/17-phone-app/01-durable-storage-1-open-db-03.js` | 96 | reqP, note, currentVal, flushDirty, flushDirtyNow, dirtyFlushP, keys, s and 5 more | 1109, 1110, 1122, 1123, 1124 | open |
| 1109 | `parts/17-phone-app/01-durable-storage-1-open-db-04.js` | 19 | tellTabs, markLarge, n, ks | 1108, 1110, 1114, 1118 | open |
| 1110 | `parts/17-phone-app/01-durable-storage-1-open-db.js` | 92 | bbDurableInstall, qxInv, tombs, setTombs, skipKey, lsGet, lsSet, now and 20 more | 1107, 1108, 1109, 1111, 1112, 1114, 1115, 1118, 1122, 1124 | open |
| 1111 | `parts/17-phone-app/02-durable-storage-2-merge-stores-02.js` | 80 | parse, mergeStores, trimmedCopy, r, o, out, quarantined, cap and 4 more | 276, 818, 958, 1110, 1112, 1115, 1118, 1122 | open |
| 1112 | `parts/17-phone-app/02-durable-storage-2-merge-stores-03.js` | 97 | scheduleBigWrites, writeBigIdb, writeBigLs, flushBigStores, deleteBig, getBig, keys, done and 7 more | 7, 354, 452, 842, 851, 1110, 1111, 1118, 1122, 1124 | open |
| 1113 | `parts/17-phone-app/02-durable-storage-2-merge-stores-04.js` | 28 | setBig, s2, p2 | 7, 355, 842, 1110, 1112, 1124 | open |
| 1114 | `parts/17-phone-app/02-durable-storage-2-merge-stores.js` | 91 | makeRoom, spaceByKey, list, k, key, r, room, keys and 1 more | 809, 1109, 1110, 1112, 1116, 1124 | open |
| 1115 | `parts/17-phone-app/03-durable-storage-3-sync-ledger-02.js` | 97 | lateHydrateBig, askPersist, mirrorBatch, mirrorMeta, flushLedger, flushLedgerNow, pendingDeletes, s and 7 more | 360, 765, 769, 1110, 1111, 1116, 1117, 1118, 1122, 1124 | open |
| 1116 | `parts/17-phone-app/03-durable-storage-3-sync-ledger-03.js` | 47 | savePendingDeletes, deleteBatches, countLedger, written, pend, step, part, s and 1 more | 579, 588, 592, 607, 611, 658, 689, 1110, 1115, 1117 | open |
| 1117 | `parts/17-phone-app/03-durable-storage-3-sync-ledger-04.js` | 74 | syncLedger, pend, mirrorN, out, have, mirrorIds, missing, pull and 8 more | 245, 540, 781, 1110, 1115, 1116, 1118, 1121, 1122, 1124 | open |
| 1118 | `parts/17-phone-app/03-durable-storage-3-sync-ledger.js` | 93 | hydrate, s, c, cur, restored, big, rec, want and 3 more | 1, 620, 626, 630, 632, 1091, 1110, 1112, 1115, 1124 | open |
| 1119 | `parts/17-phone-app/04-durable-storage-4-drain-main-ledger-02.js` | 98 | ledgerFollowUp, backupNow, kvFile, exportIdbStores, importIdbStores, backupGo, dl, wait and 9 more | 1, 9, 182, 473, 540, 821, 898, 1110, 1121, 1123 | open |
| 1120 | `parts/17-phone-app/04-durable-storage-4-drain-main-ledger-03.js` | 90 | drainMainLedger, brokenPart, t0, res, check, g, want, rq and 6 more | 182, 220, 745, 835, 1044, 1110, 1122, 1123 | open |
| 1121 | `parts/17-phone-app/04-durable-storage-4-drain-main-ledger.js` | 99 | trackerNow, trackerWait, trackerBack, collectLs, alHash36, buildBackup, setLastBackup, out and 11 more | 182, 540, 589, 591, 601, 745, 788, 1110, 1117, 1119 | open |
| 1122 | `parts/17-phone-app/05-durable-storage-5-restore-from-input-02.js` | 90 | blob, imported, dirtyOk, drained, ledgerOk, bigOk, rd, data and 6 more | 182, 616, 620, 729, 941, 1110, 1112, 1117, 1120, 1125 | open |
| 1123 | `parts/17-phone-app/05-durable-storage-5-restore-from-input-03.js` | 60 | fmt, fallbackSaved, blob, imported, dirtyOk, drained, ledgerOk, hasRestoredBigStores and 2 more | 307, 620, 745, 770, 819, 1085, 1108, 1110, 1112, 1115 | open |
| 1124 | `parts/17-phone-app/05-durable-storage-5-restore-from-input-04.js` | 81 | panelHtml, last, row, h, v, lc, gst, ok and 1 more | 7, 354, 355, 360, 903, 1108, 1110, 1112, 1115, 1118 | open |
| 1125 | `parts/17-phone-app/05-durable-storage-5-restore-from-input.js` | 99 | restoreFromInput, f, files, importDone, parsed, raw, reader, data and 13 more | 652, 752, 763, 765, 788, 941, 1110, 1122, 1124 | open |
| 1126 | `parts/17-phone-app/06-no-last-visit.js` | 7 |  | 601 | open |
| 1127 | `parts/17-phone-app/09-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 113, 220, 271, 473, 601, 644, 678, 680, 725, 745 | open |
| 1128 | `parts/17-phone-app/10-app-notify-02.js` | 89 | hcapOf, recipe, watchItem, sendWatch, panel, appNotifyPanel | 220, 307, 473, 608, 636, 678, 819, 911, 937, 1129 | open |
| 1129 | `parts/17-phone-app/10-app-notify.js` 🔒 | 100 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 13 more | 14, 130, 517, 591, 636, 651, 667, 669, 745, 1128 | open |
| 1130 | `parts/17-phone-app/11-app-fullbleed.js` | 33 | solid, bgOf, overlayAt, check, soon, start | 473, 512, 1044 | open |
| 1131 | `parts/17-phone-app/12-refresh-on-open-02.js` | 17 | __refreshOnOpen | 360, 785, 1132 | open |
| 1132 | `parts/17-phone-app/12-refresh-on-open.js` | 100 | touched, busy, held, offer, typing, reloadOnce, askWorker, check | 19, 84, 271, 417, 473, 601, 680, 911, 1016, 1044 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1133 | `parts/18-look/01-engine-1-dark-mode-section-02.css` | 87 |  | 220, 473, 678, 802, 911, 1030, 1044, 1095 | open |
| 1134 | `parts/18-look/01-engine-1-dark-mode-section-03.css` | 97 |  | 220, 473, 678, 785, 911, 1030, 1044 | open |
| 1135 | `parts/18-look/01-engine-1-dark-mode-section-04.css` | 44 |  | 473, 911, 1241 | open |
| 1136 | `parts/18-look/01-engine-1-dark-mode-section.css` | 83 |  | 113, 745, 770, 911, 1044 | open |
| 1137 | `parts/18-look/02-engine-2-autocomplete-list-fetch-status-02.css` | 90 |  | 220, 309, 473, 770, 1044 | open |
| 1138 | `parts/18-look/02-engine-2-autocomplete-list-fetch-status-03.css` | 98 |  | 15, 220, 473, 785, 911 | open |
| 1139 | `parts/18-look/02-engine-2-autocomplete-list-fetch-status-04.css` | 21 |  |  | open |
| 1140 | `parts/18-look/02-engine-2-autocomplete-list-fetch-status.css` | 101 |  | 473, 911, 1241 | open |
| 1141 | `parts/18-look/03-engine-3-tracked-picks-table-dark-mode-02.css` | 91 |  | 220, 473, 745, 911 | open |
| 1142 | `parts/18-look/03-engine-3-tracked-picks-table-dark-mode-03.css` | 79 |  | 220, 309, 451, 473, 644, 678, 802, 911, 1044 | open |
| 1143 | `parts/18-look/03-engine-3-tracked-picks-table-dark-mode-04.css` | 42 |  | 473, 745, 802 | open |
| 1144 | `parts/18-look/03-engine-3-tracked-picks-table-dark-mode.css` | 101 |  | 473, 538 | open |
| 1145 | `parts/18-look/04-engine-4-engine-alert-tracker-kpi-card-02.css` | 96 |  | 220, 473, 678, 745, 911, 941, 1044 | open |
| 1146 | `parts/18-look/04-engine-4-engine-alert-tracker-kpi-card-03.css` | 96 |  | 473, 678, 745, 770, 1030 | open |
| 1147 | `parts/18-look/04-engine-4-engine-alert-tracker-kpi-card-04.css` | 20 |  | 220, 473, 678, 745, 1030 | open |
| 1148 | `parts/18-look/04-engine-4-engine-alert-tracker-kpi-card.css` | 100 |  | 15, 18, 220, 451, 473, 644, 678, 745, 911, 941 | open |
| 1149 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-02.css` | 97 |  | 220, 473, 644, 678, 745, 770, 1030 | open |
| 1150 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-03.css` | 98 |  | 18, 473, 744, 745, 770, 1030 | open |
| 1151 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-04.css` | 17 |  | 745, 1030 | open |
| 1152 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 101 |  | 220, 473, 745, 770, 1030, 1050 | open |
| 1153 | `parts/18-look/06-engine-6-bb-edge-lab-tracked-picks-table-02.css` | 97 |  | 220, 473, 678, 745, 911, 1030, 1044, 1050 | open |
| 1154 | `parts/18-look/06-engine-6-bb-edge-lab-tracked-picks-table-03.css` | 101 |  | 220, 451, 473, 678, 745, 926, 1030, 1044 | open |
| 1155 | `parts/18-look/06-engine-6-bb-edge-lab-tracked-picks-table-04.css` | 26 |  | 473, 745, 926, 1030 | open |
| 1156 | `parts/18-look/06-engine-6-bb-edge-lab-tracked-picks-table.css` | 91 |  | 220, 473, 678, 745, 770, 1030 | open |
| 1157 | `parts/18-look/07-theme.js` | 10 |  | 1243 | open |
| 1158 | `parts/18-look/08-league-picker.css` | 18 |  | 220, 451, 473, 644, 678, 802, 1044 | open |
| 1159 | `parts/18-look/09-auto-parlay-02.css` | 101 |  | 220, 309, 473, 678, 785, 911, 1030, 1044, 1050 | open |
| 1160 | `parts/18-look/09-auto-parlay-03.css` | 85 |  | 220, 451, 473, 644, 678, 911, 1030, 1044 | open |
| 1161 | `parts/18-look/09-auto-parlay.css` | 61 |  | 220, 451, 473, 678, 785, 911, 1030, 1044 | open |
| 1162 | `parts/18-look/10-copy-confirm.js` | 12 |  | 18, 941 | open |
| 1163 | `parts/18-look/11-tracker-fullscreen.css` | 30 |  | 220, 473, 678, 745, 785, 911, 1044 | open |
| 1164 | `parts/18-look/12-touch-area.css` | 27 |  | 15, 17, 18, 678, 785, 1044 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1165 | `parts/ORDER-new-worker.js` | 67 |  | 519, 636, 745, 1241 | open |
| 1166 | `parts/19-server/01-sb-settle-batch-candidate-02.js` | 98 | sbSettleEspnSlug, sbSettleNewState, sbSoundState, sbRepSoundState, sbSettleSoundState, sbSettleBatchCandidate, sbSettleGame, sbSettleWholeScore and 3 more | 303, 307, 517, 790, 879, 1168, 1172, 1175, 1176, 1177 | open |
| 1167 | `parts/19-server/01-sb-settle-batch-candidate-03.js` 🔒 | 56 | sbSettleListRecent, sbSettlePickScanIds, sbSettleRetryLater, sbParseRetryAfter, sbClassifyUpstream | 890, 1054, 1168, 1175, 1177, 1180, 1184, 1203 | open |
| 1168 | `parts/19-server/01-sb-settle-batch-candidate.js` 🔒 | 100 | bbFetch, liveJson, __defProp, __name, LIVE_CORS, LIVE_NO_STORE, SB_GATE_NAME, SB_GATE_DEFAULT_COOLDOWN_MS and 51 more | 1167, 1171, 1172, 1173, 1174, 1175, 1176, 1177, 1178, 1181 | open |
| 1169 | `parts/19-server/02-sporty-bet-gate-1-fetch-locked-02.js` | 101 |  | 12, 245, 517, 1168, 1171, 1235, 1238 | open |
| 1170 | `parts/19-server/02-sporty-bet-gate-1-fetch-locked-03.js` | 101 |  | 88, 586, 770, 863, 1168, 1171 | open |
| 1171 | `parts/19-server/02-sporty-bet-gate-1-fetch-locked.js` | 101 | SportyBetGate | 88, 329, 591, 1168, 1169, 1170, 1172, 1173, 1174, 1175 | open |
| 1172 | `parts/19-server/03-sporty-bet-gate-2-repair-tick-02.js` | 101 |  | 303, 586, 849, 890, 1045, 1116, 1166, 1168, 1181, 1203 | open |
| 1173 | `parts/19-server/03-sporty-bet-gate-2-repair-tick-03.js` | 100 |  | 139, 290, 303, 512, 586, 601, 611, 890, 1166, 1168 | open |
| 1174 | `parts/19-server/03-sporty-bet-gate-2-repair-tick.js` | 92 |  | 303, 586, 591, 601, 669, 1168, 1171, 1181 | open |
| 1175 | `parts/19-server/04-sporty-bet-gate-3-settle-scan-step-02.js` | 101 |  | 353, 586, 591, 1045, 1166, 1167, 1168, 1171, 1203 | open |
| 1176 | `parts/19-server/04-sporty-bet-gate-3-settle-scan-step-03.js` | 83 |  | 586, 591, 890, 1045, 1166, 1168, 1171, 1211 | open |
| 1177 | `parts/19-server/04-sporty-bet-gate-3-settle-scan-step.js` | 84 |  | 303, 586, 849, 1045, 1054, 1166, 1167, 1168, 1171, 1203 | open |
| 1178 | `parts/19-server/05-sb-gate-fetch-02.js` | 49 | sbRepRepairBatch | 139, 290, 512, 601, 611, 770, 772, 790, 1168, 1181 | open |
| 1179 | `parts/19-server/05-sb-gate-fetch-03.js` 🔒 | 53 | sbRepListIds, sbGateStub, sbGateCall | 374, 517, 591, 652, 669, 890, 1054, 1116, 1168, 1220 | open |
| 1180 | `parts/19-server/05-sb-gate-fetch-04.js` 🔒 | 72 | sbGateFetch | 148, 270, 323, 591, 1167, 1168, 1179, 1183, 1184, 1185 | open |
| 1181 | `parts/19-server/05-sb-gate-fetch.js` | 100 | sbRepNewState, sbRepNormLg, sbRepTeamKey, sbRepShardAddGame, sbRepAddBatchGames, sbRepRecomputeForm, sbRepDelta | 303, 772, 790, 807, 890, 1168, 1172, 1173, 1174, 1178 | open |
| 1182 | `parts/19-server/06-sporty-book-route-02.js` | 98 | sbReadText, bbReadJson, sbCacheGet, sbCachePut, sbCacheHeaders, sbTimingHeaders, bbSportyJson, SB_BOOK_URL | 545, 591, 1116, 1168, 1183, 1184, 1185, 1190, 1191, 1192 | open |
| 1183 | `parts/19-server/06-sporty-book-route-03.js` | 97 | bbBookJson, bbBookReason, bbBookField, bbSportyBookRoute, SB_BOOK_HEADERS, MAX_BOOK_SELECTIONS | 12, 590, 591, 652, 669, 1004, 1168, 1182, 1186, 1191 | open |
| 1184 | `parts/19-server/06-sporty-book-route.js` 🔒 | 79 | sbRetryAfterSecs, sbSleep, sbParseUpstream, sbNormalizeEnvelope, sbCacheBuster, sbUpstreamActive, sbUpstreamQueue, BB_SPORTY_BASE and 10 more | 591, 1167, 1168, 1180, 1182, 1185, 1186, 1189, 1190, 1224 | open |
| 1185 | `parts/19-server/07-sporty-booking-route-02.js` 🔒 | 85 | sbFetchWithBackoff, sbCacheStatusRoute, BB_WORKER_VERSION | 12, 323, 591, 601, 669, 678, 1080, 1168, 1182, 1184 | open |
| 1186 | `parts/19-server/07-sporty-booking-route.js` | 72 | bbSportyBookingRoute, sbReqId, sbDiag, SB_BOOKING_URL | 12, 591, 669, 1168, 1180, 1183, 1184, 1185, 1194 | open |
| 1187 | `parts/19-server/09-game-numbers.js` | 24 | bbNamesLoad, bbRealIds, BB_NAMES_KEY | 1116, 1191, 1192, 1194 | open |
| 1188 | `parts/19-server/10-srm-team-score-02.js` 🔒 | 76 | srmFind, srmFlatten, sridCompact, sridDay, sridResolve, SRID_PREFIX, SRID_SPORT | 323, 591, 1168, 1189, 1191 | open |
| 1189 | `parts/19-server/10-srm-team-score.js` 🔒 | 97 | bbSnapshotStatus, bbSnapshotCron, srmNorm, srmWomen, srmYouth, srmReserve, srmToks, srmSim and 5 more | 88, 591, 1030, 1180, 1184, 1188, 1194, 1227, 1228, 1255 | open |
| 1190 | `parts/19-server/10a-sporty-menu.js` | 32 | bbMenuOf, bbMenuGame, bbMenuTick, BB_MENU_KEY | 12, 517, 956, 1055, 1182, 1184, 1227 | open |
| 1191 | `parts/19-server/11-book-translate.js` 🔒 | 87 | bbBookTranslate, bbSportyBookTranslated, bbSnapNameKey, bbIdNum, sridMapLoad, sridMapGet, bbSnapByName, BB_BOOK_LOG and 2 more | 12, 591, 669, 1182, 1183, 1184, 1187, 1188, 1192, 1194 | open |
| 1192 | `parts/19-server/12-book-games.js` | 85 | bbBookAsk, bbNamedTeam, bbGames, bbGameEvent, bbGamesList, bbTrueNumber, bbGameLines, bbLinesOne and 3 more | 84, 320, 323, 809, 864, 1182, 1187, 1191, 1194, 1228 | open |
| 1193 | `parts/19-server/12-sporty-route-02.js` | 87 | tk3StatsFromManifest, tk3EmptyManifest, tk3Lean, r2KvAdapter, TK3_DROP, BB_REGRADE_PRICE_FIELDS, TK3_SETTLED_DROP, TK3_FIRST_WRITE_WILDCARD and 2 more | 512, 584, 715, 1194, 1198, 1199, 1202, 1217, 1220, 1225 | open |
| 1194 | `parts/19-server/12-sporty-route.js` 🔒 | 105 | bbSportyRoute, tk3Key, tk3RealDay, tk3Day, tk3IsSettled, tk3PickKey, tk3Stamp, tk3Prefer and 5 more | 12, 519, 1187, 1191, 1192, 1193, 1198, 1199, 1200, 1202 | open |
| 1195 | `parts/19-server/13-write-tracker-state-02.js` | 93 | ensureTrackedPickKeys, getTrackerPickStamp, getTrackerStateUpdatedAtMs, isBetterLineForSide, makeTrackerActiveMergeKey, choosePreferredActivePick, mergeTrackerActivePicks | 473, 540, 651, 724, 934, 1017, 1168, 1196, 1197 | open |
| 1196 | `parts/19-server/13-write-tracker-state-03.js` | 86 | mergeTrackerArchivedPicks, rebuildTrackerStatsForState, normalizeTrackerState, mergeTrackerStates, isTrackerStateMeaningfullyEmpty | 584, 651, 934, 1168, 1195 | open |
| 1197 | `parts/19-server/13-write-tracker-state-04.js` | 37 | writeTrackerState | 586, 630, 1193, 1195, 1198, 1202, 1225 | open |
| 1198 | `parts/19-server/13-write-tracker-state.js` | 91 | jsonResponse, textResponse, cloneDefaultTrackerState, sanitizeTrackerUser, getTrackerStateKey, normalizeTeamName, trackedLine, normalizeModelVersion and 5 more | 1193, 1194, 1197, 1202, 1203, 1204, 1205, 1206, 1216, 1225 | open |
| 1199 | `parts/19-server/14-tk3-delta-attempt-02.js` | 101 | tk3DeltaAttempt | 586, 668, 672, 1116, 1193, 1194, 1202, 1206 | open |
| 1200 | `parts/19-server/14-tk3-delta-attempt-03.js` | 101 |  | 586, 668, 672, 1054, 1194, 1202 | open |
| 1201 | `parts/19-server/14-tk3-delta-attempt-04.js` | 25 |  | 586, 668, 1193, 1194, 1202 | open |
| 1202 | `parts/19-server/14-tk3-delta-attempt.js` | 98 | tk3Text, tk3Err, tk3HasV2, tk3IdList, tk3Whole, tk3HandleGet, tk3HandleDelta, TK3_RMW_ATTEMPTS and 7 more | 12, 1193, 1194, 1197, 1198, 1199, 1200, 1201, 1206, 1224 | open |
| 1203 | `parts/19-server/15-evidence-route-02.js` 🔒 | 90 | sbSrGetCacheKey, getAllowedProxyConfig, learnJson, SB_SRGET_TTL_MS, SB_SRGET_HISTORY_TTL_MS, SB_SRGET_KEY_PREFIX, SB_SRGET_PREFIXES, LEARN_V1_PREFIX and 8 more | 1172, 1177, 1198, 1217, 1219, 1220, 1221, 1222, 1223, 1225 | open |
| 1204 | `parts/19-server/15-evidence-route-03.js` | 88 | bbEvidenceRoute, BB_EVIDENCE_PREFIX, BB_EVIDENCE_MAX_BYTES, BB_EVIDENCE_BASE_MAX_BYTES | 12, 519, 584, 586, 591, 669, 725, 741, 1198, 1205 | open |
| 1205 | `parts/19-server/15-evidence-route-04.js` | 23 | bbEvidenceBaseRoute | 12, 519, 586, 591, 669, 799, 1193, 1198, 1203, 1204 | open |
| 1206 | `parts/19-server/15-evidence-route.js` | 90 | tk3LegacyGet | 584, 586, 591, 601, 672, 1034, 1168, 1193, 1198, 1202 | open |
| 1207 | `parts/19-server/16-ratings-route-02.js` | 70 | histReadBodyText, histPutLatest, histHandlePut | 12, 586, 591, 672, 932, 1116, 1168, 1208, 1209, 1212 | open |
| 1208 | `parts/19-server/16-ratings-route-03.js` | 95 | histHandleRecordPut, histHandleRecordGet, histHandleRecordList, histHandleGet, HIST_CHUNK_SCHEMA, HIST_CHUNK_MAX_BYTES, HIST_CHUNK_MAX_PARTS, HIST_CHUNK_RUN_RE | 12, 586, 591, 672, 890, 932, 1209, 1210, 1212, 1225 | open |
| 1209 | `parts/19-server/16-ratings-route.js` | 70 | bbRatingsRoute, histJson, histListAll, histListVersions, histPutVersion, HIST_V1_PREFIX, HIST_MAX_BYTES, HIST_KINDS and 4 more | 12, 181, 492, 1198, 1207, 1208, 1210, 1212, 1224, 1225 | open |
| 1210 | `parts/19-server/17-hist-handle-chunk-put-02.js` | 99 | histHandleChunkGet, histIngestJson, histSha256Hex, histHandleIngest, HIST_INGEST_MAX_BYTES, HIST_INGEST_SOURCE_RE, BB_MAINT_KEY, BB_MAINT_SCHEMA and 1 more | 12, 586, 591, 611, 1198, 1208, 1209, 1211, 1215, 1225 | open |
| 1211 | `parts/19-server/17-hist-handle-chunk-put-03.js` | 71 | bbMaintTimingSafeEq, bbAdminTokenOk, bbAdminAuth, bbMaintParseFlagText, bbMaintRead | 12, 591, 799, 1116, 1168, 1172, 1176, 1210, 1213, 1215 | open |
| 1212 | `parts/19-server/17-hist-handle-chunk-put.js` | 101 | histHandleChunkPut | 12, 586, 591, 668, 672, 770, 932, 1207, 1208, 1209 | open |
| 1213 | `parts/19-server/18-inventory-route-02.js` | 73 | bbInventorySummarize, bbInventoryListAll, bbInventoryRoute | 12, 365, 586, 591, 601, 669, 770, 1198, 1211, 1215 | open |
| 1214 | `parts/19-server/18-inventory-route-03.js` | 94 | bbLegacyTrackerKey, bbIsLegacyTracker, bbPurgePrefixes, bbPurgeListAll, bbAutomationBudgetRoute, bbLockSha256Hex, bbLockHmacHex, bbLockSameHex and 12 more | 12, 245, 519, 586, 591, 636, 669, 745, 1216, 1218 | open |
| 1215 | `parts/19-server/18-inventory-route.js` | 95 | bbMaintBlockedPayload, bbMaintBlockedResponse, bbMaintGate, bbMaintRoute, bbInventoryNamespaceOf, bbRedactKeyForViewer, bbInventoryClassify | 12, 88, 147, 519, 1198, 1210, 1211, 1213, 1224, 1225 | open |
| 1216 | `parts/19-server/19-lock-route-02.js` | 94 | bbPurgeV1Route, learnTombsLoad, learnTombsAdd, learnRetiredLoad, learnBatchKeyPrefix, learnParseJsonCap, learnMetaTs, readSlip and 1 more | 12, 586, 591, 669, 1198, 1214, 1217, 1219, 1220, 1223 | open |
| 1217 | `parts/19-server/19-lock-route-03.js` | 91 | learnListBatchIds, learnFetchRows, learnRawRows, learnListPart | 12, 517, 586, 591, 890, 1054, 1193, 1203, 1216, 1220 | open |
| 1218 | `parts/19-server/19-lock-route.js` | 84 | bbLockGate, shortText, bbLockRoute, callerOf, soundCount | 12, 141, 245, 517, 591, 616, 636, 669, 1179, 1214 | open |
| 1219 | `parts/19-server/20-learn-handle-get-02.js` | 67 | learnFetchRowsFast, learnShadowUtcDays, learnShadowFastGet | 586, 667, 790, 1193, 1203, 1216, 1220, 1221, 1234 | open |
| 1220 | `parts/19-server/20-learn-handle-get-03.js` | 99 | learnHandleGet | 517, 586, 591, 611, 1179, 1193, 1203, 1216, 1217, 1234 | open |
| 1221 | `parts/19-server/20-learn-handle-get.js` | 89 | learnShadowEntry, learnShadowIndexWrite, learnShadowEntryOk, learnShadowIndexReadDay, LEARN_SHADOW_FAST_MAX_ROWS | 586, 790, 911, 1116, 1168, 1203, 1217, 1219, 1222, 1234 | open |
| 1222 | `parts/19-server/21-learn-handle-post-02.js` | 57 | bbDayScores, bbOwnPagesOnly, BB_OWN_PAGE_RE | 12, 290, 323, 517, 586, 591, 1168, 1179, 1203, 1227 | open |
| 1223 | `parts/19-server/21-learn-handle-post.js` | 101 | learnHandlePost | 12, 290, 586, 591, 799, 890, 1193, 1203, 1216, 1234 | open |
| 1224 | `parts/19-server/22-worker-v3-default-02.js` | 101 |  | 12, 245, 517, 519, 1168, 1184, 1198, 1202, 1209, 1215 | open |
| 1225 | `parts/19-server/22-worker-v3-default-03.js` | 93 |  | 12, 586, 591, 1193, 1198, 1203, 1208, 1209, 1210, 1215 | open |
| 1226 | `parts/19-server/22-worker-v3-default-04.js` | 42 | APP_MIRROR_ORIGIN, APP_MIRROR_TYPES | 323, 329, 591, 668, 669, 678, 877, 1193, 1198, 1231 | open |
| 1227 | `parts/19-server/22-worker-v3-default.js` | 69 | worker_v3_default | 12, 245, 271, 323, 591, 667, 669, 725, 1222, 1232 | open |
| 1228 | `parts/19-server/23-extra-prices.js` | 20 | bbExtraPrices | 12, 84, 245, 591, 669, 1003, 1184, 1189, 1191, 1192 | open |
| 1229 | `parts/19-server/23-push-watch-tick-02.js` | 95 | pushEncrypt, pushSendOne, pushSendAll, pushSettledMessage, pushCleanWatch, pushSrFinal, pushVerdict, PUSH_ICON | 2, 323, 591, 669, 696, 1116, 1230, 1231, 1232 | open |
| 1230 | `parts/19-server/23-push-watch-tick-03.js` | 42 | pushWatchTick | 245, 1227, 1229, 1231 | open |
| 1231 | `parts/19-server/23-push-watch-tick.js` | 86 | appMirrorRoute, pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange and 11 more | 2, 12, 311, 323, 591, 669, 1226, 1229, 1230, 1232 | open |
| 1232 | `parts/19-server/24-push-route.js` | 64 | pushCleanSub, pushRenew, pushRoute, BB_PUSH_CFG | 2, 12, 245, 591, 636, 669, 819, 1227, 1229, 1231 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1233 | `shared/absences.js` | 38 | pull, ready, id, find, ABSENCES_CFG, engineAbsences | 1, 88, 131, 181, 245, 512, 547, 636, 911, 956 | open |
| 1234 | `shared/bb-compact.js` | 134 | features, lean, ready, compact, mergeInto, technical, pickOf, offMain and 11 more | 517, 681, 757, 758, 761, 1043, 1223, 1322, 1339, 1359 | open |
| 1235 | `shared/bb-teams.js` | 152 | set, norm, women, youth, reserve, words, glue, near and 11 more | 248, 277, 278, 310, 472, 699, 793, 1302, 1339, 1344 | open |
| 1236 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 88, 245, 512, 636, 680, 864, 901, 956, 973 | open |
| 1237 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 88, 503, 504, 506, 512, 787, 864, 929, 1018, 1049 | open |
| 1238 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 88, 198, 307, 491, 624, 652, 693, 864, 956, 1034 | open |
| 1239 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 88, 369, 428, 472, 1001, 1045 | open |
| 1240 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 88, 636, 939, 1236 | open |
| 1241 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 3, 5, 15, 19, 20, 88, 294, 316, 517, 540 | open |
| 1242 | `shared/look.css` | 87 |  | 18, 88, 113, 220, 451, 473, 491, 644, 678, 745 | open |
| 1243 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 18, 88, 115, 125, 198, 220, 245, 473, 491, 517 | open |
| 1244 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 88, 220, 451, 473, 644, 678, 911, 1004, 1044 | open |
| 1245 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 88, 220, 512, 640, 819, 911, 923, 1034, 1044, 1049 | open |
| 1246 | `shared/more-markets.js` | 94 | num, has, def, sign, group, allowed, text, parse and 12 more | 119, 278, 353, 540, 1017, 1023, 1024, 1026, 1052, 1055 | open |
| 1247 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 88, 339, 378, 445, 517, 1300, 1322, 1345, 1360, 1367 | open |
| 1248 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 88, 315, 316, 318, 518, 677, 714, 787, 1018, 1054 | open |
| 1249 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 88, 245, 591, 636, 667, 669, 680, 1128, 1129, 1243 | open |
| 1250 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 18, 88, 307, 374, 485, 517, 636, 680, 745, 770 | open |
| 1251 | `shared/slip-bangbet.js` | 76 | id, bare, lines, find, ask, pool, rowsForBook, keyOf and 2 more | 88, 517, 591, 669, 714, 1055, 1058, 1252, 1255 | open |
| 1252 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 12, 88, 185, 378, 517, 636, 680, 714, 1053, 1054 | open |
| 1253 | `shared/slip-mix.js` | 53 | num, allows, worth, pick, table, take, said, box and 4 more | 777, 898, 1013, 1024, 1025, 1046, 1048, 1049, 1065, 1345 | open |
| 1254 | `shared/switches.js` | 72 | has, plain, name, sound, of, change, cfg, kept and 8 more | 1, 88, 181, 245, 353, 512, 518, 636, 1327, 1365 | open |
| 1255 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 12, 512, 534, 592, 593, 595, 596, 599, 600, 626 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1256 | `worker/bb-line-history-01.js` | 97 | lhRow, lhMarkets, lhPackSporty, lhPackBook, lhPackScores, TWO, many, LH_PREFIX and 10 more | 1257, 1258, 1259, 1265, 1266 | open |
| 1257 | `worker/bb-line-history-02.js` | 41 | lhTick, lhBooks, lhScores | 1256, 1258 | open |
| 1258 | `worker/bb-line-history.js` | 4 |  | 1256, 1257, 1289, 1311, 1336, 1337, 1340, 1342, 1346, 1357 | open |
| 1259 | `worker/bb-snapshot.js` 🔒 | 256 | bbsListPath, bbsBlocked, bbsMarket, bbsFewLines, bbsEvent, bbsRawCount, bbsMerge, bbsSoonFits and 30 more | 1256, 1285, 1305, 1311 | open |
| 1260 | `worker/book-lines.js` | 81 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, canonSpec and 2 more | 1265, 1266, 1305 | open |
| 1261 | `worker/book-log.js` | 23 | bookEntry, bookNote, bookTell, KEEP, text | 1288 | open |
| 1262 | `worker/books-01.js` | 97 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, MIN and 14 more | 1263, 1264, 1265, 1266 | open |
| 1263 | `worker/books-02.js` | 103 | round, store, booksMeta, booksNow, booksTick, booksLast, booksRead, booksHealth and 4 more | 1262, 1264, 1265, 1266 | open |
| 1264 | `worker/books-03.js` | 29 | shadowPrice, shadowPrices, shadowTell | 1262, 1263, 1265, 1266 | open |
| 1265 | `worker/books-sport.js` | 31 | OU, GROUPS, PREFIX, AHEAD_H, MARKETS, NAMES, MORE, SPORT_NAME and 2 more | 1256, 1260, 1262, 1263, 1264 | open |
| 1266 | `worker/books.js` | 5 |  | 1256, 1260, 1262, 1263, 1264, 1305, 1311, 1361 | open |
| 1267 | `worker/usage.js` | 28 | readUsage, usageRoute, USAGE_CACHE_S, FREE_DAILY |  | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1268 | `american-football/index.html` | 1 |  |  | open |
| 1269 | `baseball/index.html` | 1 |  |  | open |
| 1270 | `football/index.html` | 1 |  |  | open |
| 1271 | `functions/_side.js` | 24 | side, SIDES, TYPES, FILES | 1272, 1273, 1274, 1275, 1276 | open |
| 1272 | `functions/american-football/[[path]].js` | 2 | onRequest | 1271 | open |
| 1273 | `functions/baseball/[[path]].js` | 2 | onRequest | 1271 | open |
| 1274 | `functions/football/[[path]].js` | 2 | onRequest | 1271 | open |
| 1275 | `functions/ice-hockey/[[path]].js` | 2 | onRequest | 1271 | open |
| 1276 | `functions/tennis/[[path]].js` | 2 | onRequest | 1271 | open |
| 1277 | `ice-hockey/index.html` | 1 |  |  | open |
| 1278 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |
| 1279 | `tennis/index.html` | 1 |  |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1280 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 1292 | open |
| 1281 | `tools/autopause-sim.js` | 99 | cut, loadEdgeLab, bbEdgeLabModule, rng, checkOpt, oneRun, simulate, args and 2 more |  | open |
| 1282 | `tools/backtest-core-01.mjs` | 98 | under, appRules, getParam, normalizeLeagueKey, bbHistoricalCutoffActive, formBefore, addCells, replay and 8 more | 1283, 1284 | open |
| 1283 | `tools/backtest-core-02.mjs` | 27 | readCells, gaps, resultOf, NOT_PLAYED | 1282, 1284 | open |
| 1284 | `tools/backtest-core.mjs` | 4 |  | 1282, 1283, 1285, 1286, 1308, 1315, 1318, 1320, 1324, 1326 | open |
| 1285 | `tools/backtest-job-01.mjs` | 79 | appLeagues, onDay, runFill, factsOf, arg, note, read, html and 1 more | 1259, 1284, 1286, 1287, 1299, 1333, 1348 | open |
| 1286 | `tools/backtest-job-02.mjs` | 77 | runReplay, runCheck, jobs, direct | 1284, 1285, 1287, 1299, 1333, 1348 | open |
| 1287 | `tools/backtest-job.mjs` | 4 |  | 1285, 1286, 1305, 1337, 1369 | open |
| 1288 | `tools/book-check.mjs` | 52 | look, boxesOf, leagueTable, muteLine, menuLines, run, num, LINE_NO | 1261, 1299, 1333, 1341, 1368, 1381 | open |
| 1289 | `tools/books-core.mjs` | 53 | came, compare, reference, quietOf, readBooks, NEAR_MS, add, HCP and 4 more | 1258, 1297, 1311, 1336 | open |
| 1290 | `tools/box-core.mjs` | 54 | boxOf, boxes, pastOf, statRow, statTest, LASTS, made, statsOf and 2 more | 1361 | open |
| 1291 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 1333, 1370, 1372 | open |
| 1292 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 1280, 1369, 1370, 1372, 1373, 1374, 1375, 1376, 1377, 1379 | open |
| 1293 | `tools/cf-usage.py` | 139 |  | 1371, 1374, 1380 | open |
| 1294 | `tools/clock.mjs` | 28 | late, main, HOUR, JOBS | 1372, 1380 | open |
| 1295 | `tools/door-core.mjs` | 20 | doorBets, door, DOOR, opens, say, tellDoor | 1297, 1336, 1337 | open |
| 1296 | `tools/early-core.mjs` | 62 | fitter, chances, firstOf, rowOf, closeOf, settle, keepRows, cells and 8 more | 1297, 1335, 1345, 1355, 1356, 1357, 1369 | open |
| 1297 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 1289, 1295, 1296, 1337, 1345 | open |
| 1298 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 1380 | open |
| 1299 | `tools/evidence-job.js` | 382 | workerBase, engineUser, leagueThresholdTable, thresholdMap, getJson, listRecords, readRecords, sendGz and 30 more | 1285, 1286, 1288, 1305, 1307, 1333, 1334, 1337, 1339, 1340 | open |
| 1300 | `tools/example-job.mjs` | 31 | judge, tell, TEAMS, KINDS | 1247, 1321, 1333, 1335, 1348, 1352, 1369 | open |
| 1301 | `tools/facts-core.mjs` | 48 | factsOf, game, distance, ahead, trip, F, whole, poss and 3 more | 1355, 1356, 1363, 1369 | open |
| 1302 | `tools/games-core-01.mjs` | 100 | bookGames, sportradarGames, espnGames, accepted, learnTeam, learn, publicNames, openRow and 11 more | 1235, 1303, 1304 | open |
| 1303 | `tools/games-core-02.mjs` | 51 | scoreText, waiting, numbersFor, readSportradar, withSeason, readEspn, corrected, NEVER and 2 more | 1302, 1304 | open |
| 1304 | `tools/games-core.mjs` | 4 |  | 1302, 1303, 1305 | open |
| 1305 | `tools/games-job.mjs` | 78 | WRITE, now, espn, state, older, files, fresh, done and 12 more | 1259, 1260, 1266, 1287, 1299, 1304, 1333, 1348, 1372, 1380 | open |
| 1306 | `tools/health-job.mjs` | 34 | health, jobsOf, line, write, main, HOUR, RED, row and 2 more | 1307, 1333, 1372, 1379 | open |
| 1307 | `tools/health-sport.mjs` | 12 | HEALTH_KEY, SOURCES | 1299, 1306, 1348 | open |
| 1308 | `tools/home-job.mjs` | 56 | withHome, learn, numbers, judge, round, run, WAYS, num and 5 more | 1284, 1320, 1321, 1333, 1335, 1348, 1367, 1369 | open |
| 1309 | `tools/honest-lab.js` | 66 | slope, winRate, lab, path, E, r3, FORMULA_CHANGE_MS, by and 1 more |  | open |
| 1310 | `tools/learner-sim.js` | 120 | useEngine, rng, game, history, freshRows, runOne, runRepeated, checkOpt and 6 more |  | open |
| 1311 | `tools/line-history-job.mjs` | 214 | fairLine, look, turn, newStore, loadDay, gameAt, addLines, foldPiece and 21 more | 1258, 1259, 1266, 1289, 1340, 1372, 1375 | open |
| 1312 | `tools/lines-lab.mjs` | 29 | trust, measure, lg, fair, cell, tell | 1320 | open |
| 1313 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 1314 | `tools/locked-notes.mjs` | 63 | check, markdown, ROOT, at, load, bare, bareOf | 1362 | open |
| 1315 | `tools/meetings-job.mjs` | 30 | compare, run, WAYS, join, line, rulesOf | 1284, 1333, 1348, 1369 | open |
| 1316 | `tools/mismatch-core.mjs` | 41 | detect, groups, CONFIG, LOW, any, safely | 1356, 1357, 1369 | open |
| 1317 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 1337, 1346 | open |
| 1318 | `tools/overtime-job.mjs` | 57 | overtimeOf, withOvertime, ruled, play, run, KEYS, add, cell and 3 more | 1284, 1320, 1321, 1333, 1335, 1348, 1367, 1369 | open |
| 1319 | `tools/past-lines-ask.mjs` | 7 | source | 1320, 1324, 1357, 1361 | open |
| 1320 | `tools/past-lines-job.mjs` | 35 | games, run, LEAGUES, phi, track, betsAt, clean | 1284, 1308, 1312, 1318, 1319, 1321, 1333, 1335, 1346, 1348 | open |
| 1321 | `tools/past-lines.mjs` | 60 | side, rowOf, readLines, listed, readGames, joinGames, CORE, num and 8 more | 1300, 1308, 1318, 1320, 1324, 1326, 1346, 1352, 1356, 1361 | open |
| 1322 | `tools/picks-job.mjs` | 40 | ruleOf, judge, run, need, bare, parts, sideOf | 1234, 1247, 1333, 1341, 1359, 1369 | open |
| 1323 | `tools/players-core.mjs` | 56 | squad, missing, absences, fit, judge, tonight, plays, marked and 6 more | 1324, 1327 | open |
| 1324 | `tools/players-job.mjs` | 37 | run, r4, looksOf | 1284, 1319, 1321, 1323, 1325, 1326, 1333, 1369, 1372 | open |
| 1325 | `tools/players-read.mjs` | 19 | minutes, readBox, readOut, readBoxes, SITE, column | 1324, 1326, 1327 | open |
| 1326 | `tools/players-sport.mjs` | 16 | misses, appRows, STEP, LEAGUES, readTeam | 1284, 1321, 1324, 1325, 1327, 1335, 1340, 1348, 1361 | open |
| 1327 | `tools/players-value.mjs` | 59 | readMaybe, lineups, watch, lastOnly, valueLayer, VALUE, readValue, points | 1254, 1323, 1325, 1326, 1348, 1363, 1364 | open |
| 1328 | `tools/pool-core.mjs` | 46 | levels, read, pool, baseMix, verdict, tellPool, CLUB, cell and 1 more | 1284, 1329, 1335, 1336 | open |
| 1329 | `tools/pool-job.mjs` | 8 | store | 1284, 1328, 1333, 1348, 1369 | open |
| 1330 | `tools/pooling-sim.js` | 94 | rng, gauss, league, truth, one, ci, meanCI, simulate and 6 more |  | open |
| 1331 | `tools/r2-cleanup.py` | 152 |  | 1378 | open |
| 1332 | `tools/r2-sizes.py` | 28 |  | 1371 | open |
| 1333 | `tools/r2-store.mjs` | 26 | openStore | 1285, 1286, 1288, 1291, 1299, 1300, 1305, 1306, 1308, 1315 | open |
| 1334 | `tools/ratings-bench.mjs` | 46 | bench, judge, run, text, ALONE, used, GROUPS, WAYS | 1284, 1299, 1333, 1335, 1348, 1369 | open |
| 1335 | `tools/ratings-core.mjs` | 96 | trackRest, prepare, track, blend, trackParts, follow, TOTAL, LEVEL and 5 more | 1296, 1300, 1308, 1318, 1320, 1326, 1328, 1334, 1336, 1337 | open |
| 1336 | `tools/ratings-job-01.mjs` | 102 | pastMiss, rateSaved, restOf, rateNext, baseSums, basesOf, seasonsMissing, addBooks and 9 more | 1258, 1284, 1289, 1295, 1328, 1335, 1337, 1338, 1344, 1348 | open |
| 1337 | `tools/ratings-job-02.mjs` | 68 | playedBets, addMoney, addShadow, run | 1258, 1284, 1287, 1295, 1297, 1299, 1317, 1333, 1335, 1336 | open |
| 1338 | `tools/ratings-job.mjs` | 4 |  | 1336, 1337, 1346, 1361, 1369 | open |
| 1339 | `tools/ready-job-01.mjs` | 101 | newest, readyRow, openInputs, pack, unpack, stepsOf, readSlate, lineAt and 8 more | 1234, 1235, 1299, 1340, 1341 | open |
| 1340 | `tools/ready-job-02.mjs` | 68 | linesNow, writeAgain, once, ask, main, kb | 1258, 1299, 1311, 1326, 1333, 1339, 1341, 1368 | open |
| 1341 | `tools/ready-job.mjs` | 4 |  | 1288, 1322, 1339, 1340, 1342, 1359, 1372, 1380, 1381 | open |
| 1342 | `tools/record-job.mjs` | 46 | balanced, middle, besideMain, besideSporty, wonAt, run, E, tell | 1258, 1333, 1341, 1375 | open |
| 1343 | `tools/record-pack.js` | 44 | finished, empty, read, add, keepOnly, wants, write, path and 3 more |  | open |
| 1344 | `tools/ref-job.mjs` | 36 | readList, place, main, REF, day, turn | 1235, 1333, 1336, 1348, 1372 | open |
| 1345 | `tools/rules-core.mjs` | 98 | pointsOf, numberOf, needOf, linesOf, rowsOf, sum, judge, slips and 15 more | 1247, 1253, 1284, 1296, 1297, 1335, 1346 | open |
| 1346 | `tools/rules-job.mjs` | 51 | pointsTable, pastOf, daysOf, tellGround, run, html, NAMES, once | 1258, 1284, 1299, 1317, 1320, 1321, 1333, 1338, 1345, 1348 | open |
| 1347 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 1354 | open |
| 1348 | `tools/season-store.mjs` | 91 | packGame, packNext, source, readSeason, rivals, olderSeasons, fill, SS_PREFIX and 2 more | 1285, 1286, 1300, 1305, 1307, 1308, 1315, 1318, 1320, 1326 | open |
| 1349 | `tools/settings-core-01.mjs` | 101 | solve, fit, miss2, walk, row, sums, choose, holds and 17 more | 1350, 1351 | open |
| 1350 | `tools/settings-core-02.mjs` | 61 | rules, prove, shut, addTo, tellSettings, tellChoice, tellProof, tellRules and 4 more | 1349, 1351 | open |
| 1351 | `tools/settings-core.mjs` | 4 |  | 1349, 1350, 1353 | open |
| 1352 | `tools/settings-job.mjs` | 23 | bring, add, PARTS, shares, load, plan | 1284, 1300, 1320, 1321, 1335, 1348, 1353, 1369 | open |
| 1353 | `tools/settings-run.mjs` | 24 | thread, main | 1333, 1351, 1352 | open |
| 1354 | `tools/shadow-slate-job.js` | 275 | workerBaseUrl, withLock, serve, main, wkRoute, verifySnapshots, runOnce, fetch and 9 more | 1347, 1380 | open |
| 1355 | `tools/signals-core.mjs` | 79 | seasons, advanced, whistles, walk, slope, invert, nearer, verdicts and 6 more | 1296, 1301, 1357, 1363, 1369 | open |
| 1356 | `tools/signals-job-01.mjs` | 96 | readFacts, rated, beside, earlyOf, schools, collegeFacts, college, closeReceipts and 11 more | 1296, 1301, 1316, 1320, 1321, 1335, 1348, 1357, 1358 | open |
| 1357 | `tools/signals-job-02.mjs` | 36 | run | 1258, 1284, 1296, 1316, 1319, 1333, 1348, 1355, 1356, 1358 | open |
| 1358 | `tools/signals-job.mjs` | 4 |  | 1356, 1357, 1369 | open |
| 1359 | `tools/slate-report.mjs` | 64 | reasonOf, priceCount, gates, switched, summary, run, few, top | 1234, 1322, 1333, 1341, 1380, 1381 | open |
| 1360 | `tools/specials-core.mjs` | 50 | bell, groupChances, backed, runsOf, walk, picksOf, settle, runLines and 6 more | 1247, 1335, 1361 | open |
| 1361 | `tools/specials-job.mjs` | 56 | readRuns, runsFor, boxFor, endedOf, past, comingOf, keep, run and 2 more | 1266, 1284, 1290, 1319, 1321, 1326, 1333, 1338, 1348, 1360 | open |
| 1362 | `tools/split-text.mjs` | 26 | readSplit, ROOT | 1314 | open |
| 1363 | `tools/stakes-core.mjs` | 45 | luck, table, rowsOf, leftOut, standings, judge, HARD, QUESTIONS and 2 more | 1301, 1327, 1355, 1357 | open |
| 1364 | `tools/switches-sport.mjs` | 2 | KEY | 1327, 1365 | open |
| 1365 | `tools/switches.mjs` | 14 | lines, main, S | 1254, 1333, 1364, 1382 | open |
| 1366 | `tools/waiting-games.mjs` | 36 | store | 1299, 1333, 1375 | open |
| 1367 | `tools/window-job.mjs` | 61 | formOk, meetOk, picks, view, play, tuned, run, FIVE and 6 more | 1247, 1284, 1308, 1318, 1320, 1321, 1333, 1335, 1348, 1369 | open |
| 1368 | `tools/worker-lock.js` | 31 | workerLockToken, fetch, NO_PIN | 1288, 1340 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1369 | `.github/workflows/backtest.yml` | 87 |  | 1284, 1287, 1292, 1296, 1300, 1301, 1308, 1315, 1316, 1318 | open |
| 1370 | `.github/workflows/brain.yml` | 37 |  | 1291, 1292 | open |
| 1371 | `.github/workflows/cf-usage.yml` | 21 |  | 1293, 1332 | open |
| 1372 | `.github/workflows/clock.yml` | 114 |  | 1291, 1292, 1294, 1305, 1306, 1311, 1324, 1341, 1344, 1361 | open |
| 1373 | `.github/workflows/deploy-worker.yml` | 131 |  | 1292 | open |
| 1374 | `.github/workflows/evidence-engine.yml` | 68 |  | 1292, 1293, 1299 | open |
| 1375 | `.github/workflows/line-history.yml` | 39 |  | 1292, 1311, 1342, 1366 | open |
| 1376 | `.github/workflows/locked-inputs.yml` | 19 |  | 1292 | open |
| 1377 | `.github/workflows/page-tests.yml` | 56 |  | 1292 | open |
| 1378 | `.github/workflows/r2-cleanup.yml` | 36 |  | 1331 | open |
| 1379 | `.github/workflows/seal.yml` | 37 |  | 1292, 1306 | open |
| 1380 | `.github/workflows/shadow-slate.yml` | 164 |  | 1292, 1293, 1294, 1298, 1305, 1341, 1354, 1359 | open |
| 1381 | `.github/workflows/slate-report.yml` | 48 |  | 1288, 1292, 1341, 1359 | open |
| 1382 | `.github/workflows/switches.yml` | 60 |  | 1365 | open |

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
