/* PART of index.html. Inside fetchESPNCore, piece 1 of 3. */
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
window.__bbL5Verified = {
at: Date.now(),
matchGen: _espnFetchGen,
league: String(league || ""),
provider: "espn",
fixtureEventId: String(_fxMeta20.eventId || ""),
teamIds: {
A: String(teamAId),
B: String(teamBId)
},
A: _verifiedSide20(aStats, _l5StoreA, teamAId),
B: _verifiedSide20(bStats, _l5StoreB, teamBId)
};
} catch (_eV20) {}
window.__bbL5StoreState.B = Object.assign({
teamId: String(teamBId),
leagueKey: String(league || "")
}, _l5StoreB);
if (typeof window.bbLast5FetchReport !== "function") {
window.bbLast5FetchReport = function() {
return {
verified: window.__bbL5Verified || null,
store: window.__bbL5StoreState || null,
diagnostics: window.__bbSummaryFetchDiag || null
};
};
}
if (_l5StoreA.attempted && !_l5StoreA.ok) engineDebug("BBLast5 persistence failed for team A", {
teamId: teamAId,
error: _l5StoreA.error
});
if (_l5StoreB.attempted && !_l5StoreB.ok) engineDebug("BBLast5 persistence failed for team B", {
teamId: teamBId,
error: _l5StoreB.error
});
if (aStats?.scored?.length) updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
if (bStats?.scored?.length) updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
if (aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
if (bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
if (aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
if (bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
if (!aStats && !bStats) throw new Error([ bbL5Note("A", teamAName), bbL5Note("B", teamBName) ].filter(Boolean).join(" • ") || "No recent schedule data found from ESPN." + bbSchedWhy([ teamAId, teamBId ]));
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
if (aStats?.recencyGap) messages.push(safeText(teamAName) + ": newer game(s) not final at fetch time — last-5 may exclude the latest result; re-fetch in ~1 min ⚠");
if (bStats?.recencyGap) messages.push(safeText(teamBName) + ": newer game(s) not final at fetch time — last-5 may exclude the latest result; re-fetch in ~1 min ⚠");
if (aStats?.scored?.length > 0) {
document.getElementById("aFTScored").value = aStats.scored.slice(0, 5).join(",");
if (aStats.allowed?.length > 0) document.getElementById("aFTAllowed").value = aStats.allowed.slice(0, 5).join(",");
if (aStats.h1Scored?.length > 0) document.getElementById("a1HScored").value = aStats.h1Scored.slice(0, 5).join(",");
if (aStats.h1Allowed?.length > 0) document.getElementById("a1HAllowed").value = aStats.h1Allowed.slice(0, 5).join(",");
bbWriteH2InputSeries("a2HScored", Array.isArray(aStats.h2Scored) ? aStats.h2Scored.slice(0, 5) : []);
bbWriteH2InputSeries("a2HAllowed", Array.isArray(aStats.h2Allowed) ? aStats.h2Allowed.slice(0, 5) : []);
