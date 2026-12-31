/* PART of index.html. */
messages.push(_noDataMsg(name, prefix === "a" ? teamAId : teamBId));
return;
}
document.getElementById(prefix + "FTScored").value = stats.scored.slice(0, 20).join(",");
if (stats.allowed?.length > 0) document.getElementById(prefix + "FTAllowed").value = stats.allowed.slice(0, 20).join(",");
if (stats.h1Scored?.length > 0) document.getElementById(prefix + "1HScored").value = stats.h1Scored.slice(0, 20).join(",");
if (stats.h1Allowed?.length > 0) document.getElementById(prefix + "1HAllowed").value = stats.h1Allowed.slice(0, 20).join(",");
const tag = document.getElementById(prefix === "a" ? "aAutoTag" : "bAutoTag");
if (tag) tag.style.display = stats.scored.length >= 5 ? "inline" : "none";
messages.push(safeText(name) + ": " + stats.scored.length + " games ✅");
}
_fillSide("a", aStats, teamAName);
_fillSide("b", bStats, teamBName);
g_fetchMeta.A = {
ft: {
source: _euroMeta.source || "euroleague"
},
h1: {
source: _euroMeta.source || "euroleague"
}
};
g_fetchMeta.B = {
ft: {
source: _euroMeta.source || "euroleague"
},
h1: {
source: _euroMeta.source || "euroleague"
}
};
setStatusHTML('<span class="spinner"></span>Scanning ' + _euroLabel + " H2H...", "loading");
try {
window.__bbAutoH2H = null;
} catch (_rstH2) {}
let h2hGames = [];
try {
h2hGames = buildEuroleagueH2H(teamAId, teamBId, allGames, league);
} catch (e) {
logDebug(_euroLabel + " H2H failed", e);
}
{
const _h2hRes = bbApplyAutoH2HToBoxes(h2hGames, teamAId, {
isTeamA: id => String(id).toUpperCase() === String(teamAId),
isStillValid: () => _stillValid(teamAId, teamBId)
});
if (_h2hRes.stale) return;
messages.push(_h2hRes.message + (!_h2hRes.ok && _failedSeasons.length ? " (feed failed: " + _failedSeasons.join(", ") + ")" : ""));
h2hGames = _h2hRes.sameGames;
}
const _gateRelevantFailedSeasons = _failedSeasons.filter(code => Number(String(code).replace(/^\D+/, "")) >= 2023);
const _euroH2hIncomplete = _gateRelevantFailedSeasons.length ? {
provider: "incrowd-euro",
failedSeasons: _gateRelevantFailedSeasons.slice(),
failures: _gateRelevantFailedSeasons.reduce((acc, code) => {
acc[code] = (_seasonReport.failed || {})[code];
return acc;
}, {})
} : null;
AppState.injuries.A = Object.assign(defaultInjuryMeta(), {
emptyFeed: true,
fetchFailed: true,
highUncertainty: true
});
AppState.injuries.B = Object.assign(defaultInjuryMeta(), {
emptyFeed: true,
fetchFailed: true,
highUncertainty: true
});
AppState.context.data = {
league: league,
fixtureMeta: bbEuroBuildTargetFixtureMeta(league, selectedFixture),
eventDate: String(selectedFixture?.dataset?.eventDate || ""),
h2hIncomplete: _euroH2hIncomplete,
A: {
inputIntegrity: aStats?.inputIntegrity || null,
overall: aStats ? {
...aStats,
ftScored5: aStats.scored5 || aStats.scored || [],
ftAllowed5: aStats.allowed5 || aStats.allowed || [],
ftScoredDates5: (aStats.scoredDates || aStats.ftScoredDates || []).slice(0, 20),
ftAllowedDates5: (aStats.allowedDates || aStats.ftAllowedDates || []).slice(0, 20),
eventIds5: aStats.eventIds5 || aStats.eventIds || [],
gameRows5: aStats.overallGameRows5 || aStats.overallGameRows || [],
h1Scored5: aStats.h1Scored5 || aStats.h1Scored || [],
h1Allowed5: aStats.h1Allowed5 || aStats.h1Allowed || [],
h1ScoredDates5: aStats.h1ScoredDates5 || aStats.h1ScoredDates || [],
h1AllowedDates5: aStats.h1AllowedDates5 || aStats.h1AllowedDates || [],
h2Scored5: aStats.h2Scored5 || aStats.h2Scored || [],
h2Allowed5: aStats.h2Allowed5 || aStats.h2Allowed || [],
h2ScoredDates5: aStats.h2ScoredDates || [],
h2AllowedDates5: aStats.h2AllowedDates || []
} : null,
roster: [],
ortg5: [],
drtg5: [],
pace5: [],
lastGameDate: aStats?.lastGameDate || "",
restDays: (() => {
const lastMs = Date.parse(aStats?.lastGameDate || "");
const eventMs = Date.parse(String(selectedFixture?.dataset?.eventDate || ""));
if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
