/* PART of index.html. Inside fetchESPNCore, piece 1 of 3. */
try {
const isNcaa = normalizeLeagueKey(league) === "ncaa";
const isNcaaW = normalizeLeagueKey(league) === "ncaaw";
const _nA = String(teamAName || "").trim();
const _nB = String(teamBName || "").trim();
if (!_nA || !_nB || _nA === "undefined" || _nB === "undefined") {
throw new Error("Enter both team names before fetching.");
}
const leagueSlug = getEspnLeagueSlug(league);
if (!leagueSlug) {
throw new Error(`"${league}" has no ESPN auto-fetch source. Enter stats manually for this league.`);
}
const espnBase = `https://site.api.espn.com/apis/site/v2/sports/basketball/${leagueSlug}`;
let teamAId = null, teamBId = null;
teamAId = selectedTeamIds.A || lookupTeamId(teamAName, league);
if (!validateTeamId(teamAId, league)) teamAId = await searchTeamFromAPI(espnBase, teamAName, league);
if (!validateTeamId(teamAId, league)) teamAId = null;
teamBId = selectedTeamIds.B || lookupTeamId(teamBName, league);
if (!validateTeamId(teamBId, league)) teamBId = await searchTeamFromAPI(espnBase, teamBName, league);
if (!validateTeamId(teamBId, league)) teamBId = null;
if (!teamAId) throw new Error(`Can't find "${teamAName}". Try a fuller team name.`);
if (!teamBId) throw new Error(`Can't find "${teamBName}". Try a fuller team name.`);
if (String(teamAId) === String(teamBId)) throw new Error("Team A and Team B cannot be the same team.");
if (!_espnFetchStillValid()) return;
selectedTeamIds.A = String(teamAId);
selectedTeamIds.B = String(teamBId);
window.__bbQxEspnIds = {
A: String(teamAId),
B: String(teamBId)
};
setStatusHTML('<span class="spinner"></span>Loading game stats...', "loading");
const _autoMetaLocal = isNcaa || isNcaaW || getSelectedFixtureOption() ? null : await resolveAutoFetchEventMeta(espnBase, teamAId, teamBId, league);
if (!_espnFetchStillValid(teamAId, teamBId)) return;
window.__autoFetchEventMeta = _autoMetaLocal;
const selectedFixture = getSelectedFixtureOption();
try {
window.__bbResolvedSeasonType = null;
let _bbST = bbCoerceSeasonType(selectedFixture?.dataset?.seasonType);
if (_bbST == null) _bbST = bbCoerceSeasonType(window.__autoFetchEventMeta?.seasonType);
if (_bbST == null) {
const _bbTypes = getLeagueFetchRulesForLeague(league)?.h2hScheduleTypes;
if (Array.isArray(_bbTypes) && _bbTypes.length === 1) _bbST = bbCoerceSeasonType(_bbTypes[0]);
}
if (_bbST == null) {
const _bbSb = await proxyFetch(bbEspnScoreboardUrl(espnBase, "", league)).catch(() => null);
_bbST = bbCoerceSeasonType(_bbSb?.leagues?.[0]?.season?.type?.type);
}
window.__bbResolvedSeasonType = _bbST;
} catch (_eBbST) {
window.__bbResolvedSeasonType = null;
}

try {
window.__bbPrimedSched = null;
window.__bbPrimedH2H = null;
await bbPrimeFromWorker(espnBase, league, teamAId, teamBId);
} catch (_ePrime) {}
let _espnH2hIncomplete = null;
const _nextP = bbEspnNextGames(espnBase, league, [ teamAId, teamBId ]);
const _h2hEarlyP = bbFetchH2HWithRetry(espnBase, teamAId, teamBId, league).catch(e => {
_espnH2hIncomplete = {
provider: "espn",
reason: String(e && e.message || e)
};
logDebug("H2H fetch failed", e);
return [];
});
const [aStats, bStats] = await Promise.all([ fetchScheduleCore(espnBase, teamAId, league, true), fetchScheduleCore(espnBase, teamBId, league, true) ]);
if (!_espnFetchStillValid(teamAId, teamBId)) return;
const [onCourtA, onCourtB] = [ aStats, bStats ].map(stats => {
const list = stats ? stats.onCourt : null;
if (stats) delete stats.onCourt;
return list;
});
window.__bbL10StoreState = window.__bbL10StoreState || {};
const _l10StoreA = aStats && aStats.strictL10 ? await bbPersistL10WindowESPN(league, teamAId, aStats) : {
attempted: false,
ok: false,
error: "no strict L10 window returned by provider fetch"
};
const _l10StoreB = bStats && bStats.strictL10 ? await bbPersistL10WindowESPN(league, teamBId, bStats) : {
attempted: false,
ok: false,
error: "no strict L10 window returned by provider fetch"
};
window.__bbL10StoreState.A = Object.assign({
teamId: String(teamAId),
leagueKey: String(league || "")
}, _l10StoreA);
try {
const _fxMeta20 = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {};
const _verifiedSide20 = (stats, storeState, teamId) => {
const _dg = (window.__bbSummaryFetchDiag || {})[(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim()) + "|" + String(teamId)];
const sl = stats && stats.strictL10 || _dg && _dg.strictL10 || {};
const compSet = [];
((stats && stats.overallGameRows) || []).forEach(r => {
const c = String(r.competitionId || "");
if (c && compSet.indexOf(c) < 0) compSet.push(c);
});
return {
ids: (sl.windowEventIds || []).map(x => String(x)),
status: sl.status || "unknown",
season: bbStrictFinite(sl.currentSeasonRefs) ? Number(sl.currentSeasonRefs) : null,
whole: sl.status === "CURRENT_SEASON_ONLY" && stats ? Math.min(...[ sl.ftVerified, sl.h1Verified, sl.qVerified ].filter(x => x != null).map(Number)) : null,
seasonId: sl.seasonId || "",
seasonResolution: sl.seasonResolution || "unknown",
competitionIds: compSet,
ftCount: sl.ftVerified || 0,
h1Count: sl.h1Verified || 0,
qCount: sl.qVerified,
storeOk: !!(storeState && storeState.ok === true),
storeSize: storeState ? Number(storeState.size) || 0 : 0
};
};
window.__bbL10Verified = {
at: Date.now(),
matchGen: _espnFetchGen,
league: String(league || ""),
provider: "espn",
fixtureEventId: String(_fxMeta20.eventId || ""),
teamIds: {
A: String(teamAId),
B: String(teamBId)
},
A: _verifiedSide20(aStats, _l10StoreA, teamAId),
B: _verifiedSide20(bStats, _l10StoreB, teamBId)
};
} catch (_eV20) {}
window.__bbL10StoreState.B = Object.assign({
teamId: String(teamBId),
leagueKey: String(league || "")
}, _l10StoreB);
if (typeof window.bbLast10FetchReport !== "function") {
window.bbLast10FetchReport = function() {
return {
verified: window.__bbL10Verified || null,
store: window.__bbL10StoreState || null,
diagnostics: window.__bbSummaryFetchDiag || null
};
};
}
if (_l10StoreA.attempted && !_l10StoreA.ok) engineDebug("BBLast10 persistence failed for team A", {
teamId: teamAId,
error: _l10StoreA.error
});
if (_l10StoreB.attempted && !_l10StoreB.ok) engineDebug("BBLast10 persistence failed for team B", {
teamId: teamBId,
error: _l10StoreB.error
});
if (aStats?.scored?.length) updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
if (bStats?.scored?.length) updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
if (aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
if (bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
if (aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
if (bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
if (!aStats && !bStats) throw new Error([ bbL10Note("A", teamAName), bbL10Note("B", teamBName) ].filter(Boolean).join(" • ") || "No recent schedule data found from ESPN." + bbSchedWhy([ teamAId, teamBId ]));
AppState.injuries.A = defaultInjuryMeta();
AppState.injuries.B = defaultInjuryMeta();
g_fetchMeta = defaultFetchMeta();
hideInjuryBox("A");
hideInjuryBox("B");
clearSideFields("A");
clearSideFields("B");
clearH2HFields();
const messages = [];
if (!_espnFetchStillValid(teamAId, teamBId)) {
engineDebug("fetchESPNCore: stale/aborted before DOM write — skipping", {
gen: _espnFetchGen,
current: window.__espnCoreFetchGen
});
return;
}
if (aStats?.recencyGap) messages.push(safeText(teamAName) + ": newer game(s) not final at fetch time — last-10 may exclude the latest result; re-fetch in ~1 min ⚠");
if (bStats?.recencyGap) messages.push(safeText(teamBName) + ": newer game(s) not final at fetch time — last-10 may exclude the latest result; re-fetch in ~1 min ⚠");
if (aStats?.scored?.length > 0) {
document.getElementById("aFTScored").value = aStats.scored.slice(0, 10).join(",");
if (aStats.allowed?.length > 0) document.getElementById("aFTAllowed").value = aStats.allowed.slice(0, 10).join(",");
if (aStats.h1Scored?.length > 0) document.getElementById("a1HScored").value = aStats.h1Scored.slice(0, 10).join(",");
if (aStats.h1Allowed?.length > 0) document.getElementById("a1HAllowed").value = aStats.h1Allowed.slice(0, 10).join(",");
bbWriteH2InputSeries("a2HScored", Array.isArray(aStats.h2Scored) ? aStats.h2Scored.slice(0, 10) : []);
bbWriteH2InputSeries("a2HAllowed", Array.isArray(aStats.h2Allowed) ? aStats.h2Allowed.slice(0, 10) : []);
const aTag = document.getElementById("aAutoTag");
if (aTag) aTag.style.display = aStats.scored.length >= 10 ? "inline" : "none";
messages.push(`${safeText(teamAName)}: ${aStats.scored.length}/10 complete aligned games` + (Number.isFinite(aStats.completeGames) && aStats.completeGames < 10 ? ` ⚠ verified completed-game sample ${aStats.completeGames}/10 after checking ${aStats.summariesExamined} events — NO PLAY until 10/10` : " ✅"));
} else {
const _aTagNone = document.getElementById("aAutoTag");
if (_aTagNone) _aTagNone.style.display = "none";
messages.push(bbL10Note("A", teamAName) || `${safeText(teamAName)}: no data ❌`);
}
if (bStats?.scored?.length > 0) {
document.getElementById("bFTScored").value = bStats.scored.slice(0, 10).join(",");
if (bStats.allowed?.length > 0) document.getElementById("bFTAllowed").value = bStats.allowed.slice(0, 10).join(",");
if (bStats.h1Scored?.length > 0) document.getElementById("b1HScored").value = bStats.h1Scored.slice(0, 10).join(",");
if (bStats.h1Allowed?.length > 0) document.getElementById("b1HAllowed").value = bStats.h1Allowed.slice(0, 10).join(",");
bbWriteH2InputSeries("b2HScored", Array.isArray(bStats.h2Scored) ? bStats.h2Scored.slice(0, 10) : []);
bbWriteH2InputSeries("b2HAllowed", Array.isArray(bStats.h2Allowed) ? bStats.h2Allowed.slice(0, 10) : []);
const bTag = document.getElementById("bAutoTag");
if (bTag) bTag.style.display = bStats.scored && bStats.scored.length >= 10 ? "inline" : "none";
messages.push(`${safeText(teamBName)}: ${bStats.scored.length}/10 complete aligned games` + (Number.isFinite(bStats.completeGames) && bStats.completeGames < 10 ? ` ⚠ verified completed-game sample ${bStats.completeGames}/10 after checking ${bStats.summariesExamined} events — NO PLAY until 10/10` : " ✅"));
} else {
const _bTagNone = document.getElementById("bAutoTag");
if (_bTagNone) _bTagNone.style.display = "none";
messages.push(bbL10Note("B", teamBName) || `${safeText(teamBName)}: no data ❌`);
}
[["A", teamAName, _l10StoreA], ["B", teamBName, _l10StoreB]].forEach(([ _sideKey, _sideName, _l10State ]) => {
if (_l10State && _l10State.attempted && !_l10State.ok) {
messages.push(`${safeText(_sideName)}: canonical BBLast10 persistence FAILED (${_l10State.error}) — history is not verified until the store read-back succeeds`);
}
});
g_fetchMeta.A = {
ft: {
source: "espn"
},
h1: {
source: "espn"
},
h2: {
source: "espn",
availableGames: Array.isArray(aStats?.h2Scored) ? aStats.h2Scored.length : 0
}
};
g_fetchMeta.B = {
ft: {
source: "espn"
},
h1: {
source: "espn"
},
h2: {
source: "espn",
availableGames: Array.isArray(bStats?.h2Scored) ? bStats.h2Scored.length : 0
}
};
setStatusHTML('<span class="spinner"></span>Scanning H2H (2024+ meetings used)...', "loading");
try {
window.__bbAutoH2H = null;
} catch (_rstH2) {}
let h2hGames = [];
try {

h2hGames = await _h2hEarlyP;
} catch (e) {
logDebug("H2H fetch failed", e);
}
{
const _h2hRes = bbApplyAutoH2HToBoxes(h2hGames, teamAId, {
isTeamA: id => normalizeId(id) === String(teamAId),
isStillValid: () => _espnFetchStillValid(teamAId, teamBId)
});
if (_h2hRes.stale) return;
messages.push(_h2hRes.message);
_espnH2hIncomplete = _espnH2hIncomplete || h2hGames && h2hGames.bbIncomplete || _h2hRes.sameGames && _h2hRes.sameGames.bbIncomplete || null;
h2hGames = _h2hRes.sameGames;
}
setStatusHTML('<span class="spinner"></span>Checking injuries...', "loading");
const leagueAvgFallback = Math.round((LEAGUE_BASES[league] || LEAGUE_BASES.unknown || 160) / 2);
const aAvg = aStats?.scored?.length ? avg(aStats.scored) : leagueAvgFallback;
const bAvg = bStats?.scored?.length ? avg(bStats.scored) : leagueAvgFallback;
const [injALive, injBLive] = await Promise.all([ fetchInjuryMeta(espnBase, teamAId, aAvg, league, onCourtA), fetchInjuryMeta(espnBase, teamBId, bAvg, league, onCourtB) ]);
if (!_espnFetchStillValid(teamAId, teamBId)) return;
