/* PART of index.html. */
/* LOCKED INPUT fetchEuroleagueCore: owner order, do not change. */
async function fetchEuroleagueCore(league, teamAName, teamBName) {
if (typeof window.__espnCoreFetchGen !== "number") window.__espnCoreFetchGen = 0;
const _fetchGen = ++window.__espnCoreFetchGen;
const _fetchLeague = String(league || "");
const _nameA = String(teamAName || "").trim();
const _nameB = String(teamBName || "").trim();
const _stillValid = function(idA, idB) {
if (window.__espnCoreFetchGen !== _fetchGen) return false;
if (window.__abortSignal && window.__abortSignal.aborted) return false;
const curLeague = document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value || _fetchLeague;
if (String(curLeague) !== _fetchLeague) return false;
const curA = String(document.getElementById("teamAName") && document.getElementById("teamAName").value || "").trim();
const curB = String(document.getElementById("teamBName") && document.getElementById("teamBName").value || "").trim();
if (curA && _nameA && curA !== _nameA) return false;
if (curB && _nameB && curB !== _nameB) return false;
if (idA != null && selectedTeamIds && selectedTeamIds.A != null && String(selectedTeamIds.A) !== String(idA)) return false;
if (idB != null && selectedTeamIds && selectedTeamIds.B != null && String(selectedTeamIds.B) !== String(idB)) return false;
return true;
};
try {
if (!_nameA || !_nameB) throw new Error("Enter both team names before fetching.");
const _euroMeta = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(league) : {
competition: "E",
label: "EuroLeague",
source: "euroleague"
};
const _euroLabel = _euroMeta.label || "EuroLeague";
const _otherP = bbOtherCompetitionGames(getSelectedFixtureOption(), league);
setStatusHTML('<span class="spinner"></span>Loading ' + _euroLabel + " season feeds...", "loading");
const {primary: primary, competition: competition} = getEuroleagueSeasonCodes(league);
const [allGames, clubs] = await Promise.all([ loadEuroleagueGamesForStats(league), fetchEuroleagueClubs(primary, competition) ]);
const _seasonReport = allGames && allGames.__report || {
loaded: {},
failed: {}
};
const _failedSeasons = Object.keys(_seasonReport.failed || {});
const _seasonWarn = _failedSeasons.length ? "⚠️ " + _euroLabel + " season feed(s) failed to load: " + _failedSeasons.join(", ") + " — stats/H2H may be incomplete. Tap Fetch Stats again." : "";
if (!allGames.length) {
throw new Error("Could not load any " + _euroLabel + " games (" + (_failedSeasons.length ? _failedSeasons.map(k => k + ": " + _seasonReport.failed[k]).join("; ") : "feeds returned no games") + "). Check connection and tap Fetch Stats again.");
}
const _sfOpt = getSelectedFixtureOption();
const _sfHomeName = _sfOpt ? _euroNormName(_sfOpt.dataset.home) : "";
const _sfAwayName = _sfOpt ? _euroNormName(_sfOpt.dataset.away) : "";
const _sfHomeCode = _sfOpt ? String(_sfOpt.dataset.homeId || "").toUpperCase() : "";
const _sfAwayCode = _sfOpt ? String(_sfOpt.dataset.awayId || "").toUpperCase() : "";
const _knownCodes = new Set(Array.from(_euroCollectClubEntries(clubs, allGames).keys()));
const _codeKnown = c => !!c && _knownCodes.has(String(c).toUpperCase());
const _pickCode = (name, selected, fxName, fxCode) => {
const nn = _euroNormName(name);
if (fxCode && nn && fxName && nn === fxName && _codeKnown(fxCode)) return fxCode;
if (selected && _codeKnown(selected) && euroleagueCodeMatchesName(selected, name, clubs, allGames)) return String(selected).toUpperCase();
const r = resolveEuroleagueTeamCode(name, clubs, allGames);
if (r) return r;
if (fxCode && nn && fxName && nn === fxName) return fxCode;
return null;
};
let teamAId = _pickCode(_nameA, selectedTeamIds.A, _sfHomeName, _sfHomeCode);
let teamBId = _pickCode(_nameB, selectedTeamIds.B, _sfAwayName, _sfAwayCode);
teamAId = teamAId ? String(teamAId).toUpperCase() : null;
teamBId = teamBId ? String(teamBId).toUpperCase() : null;
if (!teamAId) throw new Error("Can't find \"" + _nameA + '" in ' + _euroLabel + " clubs/games.");
if (!teamBId) throw new Error("Can't find \"" + _nameB + '" in ' + _euroLabel + " clubs/games.");
if (String(teamAId) === String(teamBId)) throw new Error("Team A and Team B cannot be the same team.");
if (!_stillValid()) return;
selectedTeamIds.A = String(teamAId);
selectedTeamIds.B = String(teamBId);
const _playedCount = code => allGames.filter(g => {
if (!euroleagueGameIsPlayed(g)) return false;
const sides = euroleagueGameSides(g);
return bbEuroGameSideCode(sides.home) === code || bbEuroGameSideCode(sides.away) === code;
}).length;
const _noDataMsg = (name, code) => safeText(name) + " (" + safeText(code) + "): only " + _playedCount(code) + " played game(s) found ❌";
setStatusHTML('<span class="spinner"></span>Building recent games for Last-10 form from Incrowd feeds...', "loading");
const selectedFixture = getSelectedFixtureOption();
bbEuroGiveFeedIdentity(selectedFixture, league, teamAId, teamBId, allGames);
const _asOfFixture = selectedFixture?.dataset?.eventDate || "";
const _fixtureGameId = String(selectedFixture?.dataset?.sourceEventId || (selectedFixture?.dataset?.source === "incrowd" || selectedFixture?.dataset?.source === "euroleague" || selectedFixture?.dataset?.source === "eurocup" ? selectedFixture?.value || "" : ""));
const _ledgerCompetitionId = "euroleague:" + String(competition).toUpperCase();
let _bgRefreshTimer = null;
const _bgRefreshInputs = function() {
if (_bgRefreshTimer) clearTimeout(_bgRefreshTimer);
_bgRefreshTimer = setTimeout(function() {
_bgRefreshTimer = null;
try {
if (!_stillValid(teamAId, teamBId)) return;
if (window.__bbQxManual && (window.__bbQxManual.A === true || window.__bbQxManual.B === true)) return;
const root = typeof AppState !== "undefined" && AppState.context ? AppState.context.data : null;
if (!root || !root.A || !root.B) return;
const _a2 = buildEuroleagueTeamStats(teamAId, allGames, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
const _b2 = buildEuroleagueTeamStats(teamBId, allGames, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
if (!_a2 && !_b2) return;
const _bind = function(side, stats) {
/* a side without games any more keeps no old numbers */
if (!stats) {
root[side].overall = null;
root[side].lastGameDate = "";
return;
}
root[side].overall = {
...stats,
ftScored5: stats.scored5 || stats.scored || [],
ftAllowed5: stats.allowed5 || stats.allowed || [],
ftScoredDates5: (stats.scoredDates || stats.ftScoredDates || []).slice(0, 20),
ftAllowedDates5: (stats.allowedDates || stats.ftAllowedDates || []).slice(0, 20),
eventIds5: stats.eventIds5 || stats.eventIds || [],
gameRows5: stats.overallGameRows5 || stats.overallGameRows || [],
h1Scored5: stats.h1Scored5 || stats.h1Scored || [],
h1Allowed5: stats.h1Allowed5 || stats.h1Allowed || [],
h1ScoredDates5: stats.h1ScoredDates5 || stats.h1ScoredDates || [],
h1AllowedDates5: stats.h1AllowedDates5 || stats.h1AllowedDates || [],
h2Scored5: stats.h2Scored5 || stats.h2Scored || [],
h2Allowed5: stats.h2Allowed5 || stats.h2Allowed || [],
h2ScoredDates5: stats.h2ScoredDates || [],
h2AllowedDates5: stats.h2AllowedDates || []
};
root[side].lastGameDate = stats.lastGameDate || "";
};
_bind("A", _a2);
_bind("B", _b2);
const _write = function(prefix, stats) {
if (!(stats && Array.isArray(stats.scored) && stats.scored.length > 0)) {
[ "FTScored", "FTAllowed", "1HScored", "1HAllowed" ].forEach(function(suffix) { const el = document.getElementById(prefix + suffix); if (el) el.value = ""; });
return;
}
const _set = function(suffix, arr) {
const el = document.getElementById(prefix + suffix);
if (el && Array.isArray(arr) && arr.length) el.value = arr.slice(0, 20).join(",");
};
_set("FTScored", stats.scored);
_set("FTAllowed", stats.allowed);
_set("1HScored", stats.h1Scored);
_set("1HAllowed", stats.h1Allowed);
};
_write("a", _a2);
_write("b", _b2);
/* Design: the rows hold up to twenty games here. They are cut to the ten newest like after the first load, or the quarter boxes stay empty and every market ends as NO PLAY. */
if (typeof window.bb10NormalizeFetchedHistories === "function") window.bb10NormalizeFetchedHistories(league);
try {
bbQxSetDirect("A", teamAId, _a2);
bbQxSetDirect("B", teamBId, _b2);
} catch (_qd2) {}
try {
if (typeof bbQxFillQuarterInputs === "function") bbQxFillQuarterInputs();
} catch (_qf2) {}
try {
if (typeof bbPrefillSecondHalfInputs === "function") bbPrefillSecondHalfInputs(league, root);
} catch (_ph2) {}
try {
if (typeof applyLast5SeriesAlert === "function") applyLast5SeriesAlert();
} catch (_al2) {}
if (typeof engineDebug === "function") engineDebug("EuroLeague post-boxscore input refresh applied", {
league: league,
teamAId: teamAId,
teamBId: teamBId
});
} catch (_bgErr) {
try {
if (typeof engineDebug === "function") engineDebug("EuroLeague post-boxscore input refresh failed", String(_bgErr && _bgErr.message || _bgErr));
} catch (_e2) {}
}
}, 1500);
};
const _euroBoxscoreAudit = await bbEuroAttachHistoryBoxscores(allGames, [ teamAId, teamBId ], league, _asOfFixture, _fixtureGameId, _bgRefreshInputs);
if (typeof engineDebug === "function") engineDebug("EuroLeague historical boxscore advanced-stat coverage", _euroBoxscoreAudit);
if (!_stillValid(teamAId, teamBId)) return;
const aStats = buildEuroleagueTeamStats(teamAId, allGames, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
const bStats = buildEuroleagueTeamStats(teamBId, allGames, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
try {
const _l10A = await bbPersistProviderL10Window("incrowd", league, teamAId, aStats);
const _l10B = await bbPersistProviderL10Window("incrowd", league, teamBId, bStats);
bbWriteProviderL10VerifiedState("incrowd", league, _fetchGen, teamAId, teamBId, _l10A, _l10B, aStats && aStats.strictPool, bStats && bStats.strictPool);
} catch (_eL10p) {}
if (aStats?.scored?.length) updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
if (bStats?.scored?.length) updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
if (aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
if (bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
if (aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
if (bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
if (!aStats && !bStats) throw new Error("No recent " + _euroLabel + " games found for " + _nameA + " (" + teamAId + ": " + _playedCount(teamAId) + " played) or " + _nameB + " (" + teamBId + ": " + _playedCount(teamBId) + " played)." + (_failedSeasons.length ? " Season feeds failed: " + _failedSeasons.join(", ") + "." : ""));
/* an older question that ends late touches nothing */
if (!_stillValid(teamAId, teamBId)) return;
AppState.injuries.A = defaultInjuryMeta();
AppState.injuries.B = defaultInjuryMeta();
g_fetchMeta = defaultFetchMeta();
hideInjuryBox("A");
hideInjuryBox("B");
clearSideFields("A");
clearSideFields("B");
clearH2HFields();
const messages = [];
if (!_stillValid(teamAId, teamBId)) {
engineDebug("fetchEuroleagueCore: stale/aborted before DOM write — skipping", {
gen: _fetchGen,
current: window.__espnCoreFetchGen
});
return;
}
function _fillSide(prefix, stats, name) {
if (!(stats?.scored?.length > 0)) {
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
const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 864e5) - 1);
return rawDays <= 14 ? rawDays : null;
})()
},
B: {
inputIntegrity: bStats?.inputIntegrity || null,
overall: bStats ? {
...bStats,
ftScored5: bStats.scored5 || bStats.scored || [],
ftAllowed5: bStats.allowed5 || bStats.allowed || [],
ftScoredDates5: (bStats.scoredDates || bStats.ftScoredDates || []).slice(0, 20),
ftAllowedDates5: (bStats.allowedDates || bStats.ftAllowedDates || []).slice(0, 20),
eventIds5: bStats.eventIds5 || bStats.eventIds || [],
gameRows5: bStats.overallGameRows5 || bStats.overallGameRows || [],
h1Scored5: bStats.h1Scored5 || bStats.h1Scored || [],
h1Allowed5: bStats.h1Allowed5 || bStats.h1Allowed || [],
h1ScoredDates5: bStats.h1ScoredDates5 || bStats.h1ScoredDates || [],
h1AllowedDates5: bStats.h1AllowedDates5 || bStats.h1AllowedDates || [],
h2Scored5: bStats.h2Scored5 || bStats.h2Scored || [],
h2Allowed5: bStats.h2Allowed5 || bStats.h2Allowed || [],
h2ScoredDates5: bStats.h2ScoredDates || [],
h2AllowedDates5: bStats.h2AllowedDates || []
} : null,
roster: [],
ortg5: [],
drtg5: [],
pace5: [],
lastGameDate: bStats?.lastGameDate || "",
restDays: (() => {
const lastMs = Date.parse(bStats?.lastGameDate || "");
const eventMs = Date.parse(String(selectedFixture?.dataset?.eventDate || ""));
if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 864e5) - 1);
return rawDays <= 14 ? rawDays : null;
})()
},
h2hGames: Array.isArray(h2hGames) ? h2hGames.slice(0, 20) : []
};
try {
const _euroTargetMeta = AppState.context.data.fixtureMeta || {};
const _euroTargetIdentity = bbPaceAuditCompetitionIdentity(_euroTargetMeta, league);
const _euroTargetVerified = !!_euroTargetIdentity && _euroTargetIdentity.indexOf("feed:incrowd-euro:") === 0;
const _bindEuroSide = (side, teamCode) => {
const sideData = AppState.context.data[side];
if (!sideData) return;
sideData.teamId = String(teamCode || "");
sideData.selectedTeamId = String(teamCode || "");
sideData.teamCompetitionId = _euroTargetVerified ? _euroTargetIdentity : null;
sideData.competitionIdentityAudit = {
status: _euroTargetVerified ? "VERIFIED_SOURCE_COMPETITION" : "COMPETITION_ID_UNAVAILABLE",
competitionId: _euroTargetVerified ? _euroTargetIdentity : null,
feedScopeVerified: _euroTargetVerified,
source: "incrowd-euro"
};
sideData.p3HistoryIdentityStatus = _euroTargetVerified ? "VERIFIED_SOURCE_COMPETITION" : "COMPETITION_ID_UNAVAILABLE";
sideData.dataSource = _euroMeta.source || "euroleague"; /* EuroCup says EuroCup */
sideData.dataSourceByMarket = Object.assign({}, sideData.dataSourceByMarket || {}, {
ft: _euroMeta.source || "euroleague",
h1: _euroMeta.source || "euroleague"
});
};
_bindEuroSide("A", teamAId);
_bindEuroSide("B", teamBId);
allGames.forEach(g => { const x = euroleagueGameSides(g); bbKnowBoth(league, g, { code: bbEuroGameSideCode(x.home), name: x.home && (x.home.name || x.home.clubName) }, { code: bbEuroGameSideCode(x.away), name: x.away && (x.away.name || x.away.clubName) }, euroleagueGameIsPlayed(g), false); });
const _otherGames = await _otherP;
if (!_stillValid(teamAId, teamBId)) return;
bbNoteTeamGames(league, teamAId, teamBId, _otherGames);
} catch (_euroP3Bind) {
try {
engineDebug("EuroLeague P3 target identity binding failed", String(_euroP3Bind && _euroP3Bind.message || _euroP3Bind));
} catch (_euroP3Log) {}
}
var fetchAuditIssues = [];
if (_seasonWarn) fetchAuditIssues.push(_seasonWarn);
setFetchAuditIssues(fetchAuditIssues);
const aGameCount = Math.min(aStats?.scored?.length || 0, aStats?.allowed?.length || 0);
const bGameCount = Math.min(bStats?.scored?.length || 0, bStats?.allowed?.length || 0);
const allGood = aGameCount >= 5 && bGameCount >= 5;
if (allGood) {
g_lastFetchedTeams.A = normalizeTeamName(teamAName);
g_lastFetchedTeams.B = normalizeTeamName(teamBName);
updateSectionLocks();
} else {
const missingMsg = "⚠️ " + safeText(teamAName) + " " + aGameCount + " · " + safeText(teamBName) + " " + bGameCount + " games";
if (!fetchAuditIssues.includes(missingMsg)) fetchAuditIssues.push(missingMsg);
setFetchAuditIssues(fetchAuditIssues);
if (!messages.includes(missingMsg)) messages.push(missingMsg);
}
[ [ "A", teamAName ], [ "B", teamBName ] ].forEach(([ side, name ]) => { const n = bbL10Note(side, name); if (n && !messages.includes(n)) messages.push(n); });
const compactFetchStatus = buildCompactFetchStatus(messages, fetchAuditIssues);
const statusClass = bbFetchStatusClass(allGood, messages, fetchAuditIssues);
setStatusHTML(compactFetchStatus ? '<div style="font-weight:bold;">' + compactFetchStatus + "</div>" : "", statusClass);
try {
bbQxSetDirect("A", teamAId, aStats);
bbQxSetDirect("B", teamBId, bStats);
} catch (_qd) {}
try {
if (typeof bbQxFillQuarterInputs === "function") bbQxFillQuarterInputs();
} catch (_qfe) {}
applyLast5SeriesAlert(); /* it shows its own note */
} catch (e) {
logDebug("fetchEuroleagueCore failed", e);
const _failLabel = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(league).label : "EuroLeague";
setStatusText("❌ " + _failLabel + " fetch failed: " + (e?.message || String(e)), "err");
}
}
/* END LOCKED INPUT */
