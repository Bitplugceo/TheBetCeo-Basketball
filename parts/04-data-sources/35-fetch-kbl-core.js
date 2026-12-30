/* PART of index.html. */
/* LOCKED INPUT fetchKblCore: owner order, do not change. */
async function fetchKblCore(league, teamAName, teamBName) {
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
if (_nameA && curA !== _nameA) return false;
if (_nameB && curB !== _nameB) return false;
if (idA != null && selectedTeamIds && selectedTeamIds.A != null && String(selectedTeamIds.A) !== String(idA)) return false;
if (idB != null && selectedTeamIds && selectedTeamIds.B != null && String(selectedTeamIds.B) !== String(idB)) return false;
return true;
};
try {
if (!_nameA || !_nameB) throw new Error("Enter both team names before fetching.");
const _otherP = bbOtherCompetitionGames(getSelectedFixtureOption(), league);
setStatusHTML('<span class="spinner"></span>Loading KBL schedule feeds...', "loading");
const [allGames0, clubs] = await Promise.all([ loadKblGamesForStats(), fetchKblTeams() ]);
if (!_stillValid()) return;
try {
bbQxIngestRows(allGames0, league, "kbl");
} catch (_qx) {}
let teamAId = selectedTeamIds.A || resolveKblTeamCode(_nameA, clubs, allGames0);
let teamBId = selectedTeamIds.B || resolveKblTeamCode(_nameB, clubs, allGames0);
teamAId = teamAId ? String(teamAId) : null;
teamBId = teamBId ? String(teamBId) : null;
if (!teamAId) throw new Error("Can't find \"" + _nameA + '" in KBL clubs/games.');
if (!teamBId) throw new Error("Can't find \"" + _nameB + '" in KBL clubs/games.');
if (String(teamAId) === String(teamBId)) throw new Error("Team A and Team B cannot be the same team.");
selectedTeamIds.A = String(teamAId);
selectedTeamIds.B = String(teamBId);
(allGames0 || []).forEach(g => bbKnowBoth(league, g, g.home, g.away, kblGameIsPlayed(g) || String(g.status || "").toLowerCase() === "result", false));
setStatusHTML('<span class="spinner"></span>Building recent games for Last-10 form from KBL match list...', "loading");
/* every team gets its own thirty newest games, and older ones as long as fewer than twenty are complete */
const _played = (allGames0 || []).filter(g => g && (kblGameIsPlayed(g) || String(g?.status || "").toLowerCase() === "result")).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
const _has = (g, id) => String(g?.home?.code || "") === String(id) || String(g?.away?.code || "") === String(id);
const _ofTeam = [ teamAId, teamBId ].map(id => _played.filter(g => _has(g, id))), enrichById = new Map;
const _details = async list => { const fresh = Array.from(new Map(list.map(g => [ String(g.id), g ])).values()).filter(g => !enrichById.has(String(g.id))); (await enrichKblGamesWithDetails(fresh, fresh.length)).forEach(g => enrichById.set(String(g.id), g)); };
await _details(_ofTeam[0].slice(0, 30).concat(_ofTeam[1].slice(0, 30), _played.filter(g => _has(g, teamAId) && _has(g, teamBId)).slice(0, 20)));
for (let from = 30; from < 90 && _stillValid(teamAId, teamBId); from += 10) {
const more = _ofTeam.filter(list => list.length > from && list.filter(g => { const x = enrichById.get(String(g.id)); return !!(x && bbQuartersOf(x.home) && bbQuartersOf(x.away)); }).length < 20);
if (!more.length) break;
await _details(more.flatMap(list => list.slice(from, from + 10)));
}
const allGames = (allGames0 || []).map(g => enrichById.get(String(g.id)) || g);
if (!_stillValid(teamAId, teamBId)) return;
const selectedFixture = getSelectedFixtureOption();
const aStats = buildKblTeamStats(teamAId, allGames);
const bStats = buildKblTeamStats(teamBId, allGames);
try {
const _l10A = await bbPersistProviderL10Window("kbl", league, teamAId, aStats);
const _l10B = await bbPersistProviderL10Window("kbl", league, teamBId, bStats);
bbWriteProviderL10VerifiedState("kbl", league, _fetchGen, teamAId, teamBId, _l10A, _l10B, aStats && aStats.strictPool, bStats && bStats.strictPool);
} catch (_eL10p) {}
if (aStats?.scored?.length) updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
if (bStats?.scored?.length) updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
if (aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
if (bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
if (aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
if (bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
if (!aStats && !bStats) throw new Error("No recent KBL schedule data found for these teams.");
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
engineDebug("fetchKblCore: stale/aborted before DOM write — skipping", {
gen: _fetchGen,
current: window.__espnCoreFetchGen
});
return;
}
function _fillSide(prefix, stats, name) {
if (!(stats?.scored?.length > 0)) {
const _tagNone = document.getElementById(prefix === "a" ? "aAutoTag" : "bAutoTag");
if (_tagNone) _tagNone.style.display = "none";
messages.push(safeText(name) + ": no data ❌");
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
source: "korea_kbl"
},
h1: {
source: "korea_kbl"
}
};
g_fetchMeta.B = {
ft: {
source: "korea_kbl"
},
h1: {
source: "korea_kbl"
}
};
setStatusHTML('<span class="spinner"></span>Scanning KBL H2H...', "loading");
try {
window.__bbAutoH2H = null;
} catch (_rstH2) {}
let h2hGames = [];
try {
h2hGames = buildKblH2H(teamAId, teamBId, allGames, league);
} catch (e) {
logDebug("KBL H2H failed", e);
}
{
const _h2hRes = bbApplyAutoH2HToBoxes(h2hGames, teamAId, {
isTeamA: id => String(id) === String(teamAId),
isStillValid: () => _stillValid(teamAId, teamBId)
});
if (_h2hRes.stale) return;
messages.push(_h2hRes.message);
h2hGames = _h2hRes.sameGames;
}
{
const _kblEventDate = String(selectedFixture?.dataset?.eventDate || "");
const _kblRest = st => {
const lastMs = Date.parse(st?.scoredDates?.[0] || "");
const eventMs = Date.parse(_kblEventDate);
if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 864e5) - 1);
return rawDays <= 14 ? rawDays : null;
};
const _kblSide = (st, teamId) => ({
teamId: String(teamId || "") || null,
inputIntegrity: st?.inputIntegrity || null,
overall: st ? {
...st,
ftScored5: st.scored5 || st.scored || [],
ftAllowed5: st.allowed5 || st.allowed || [],
ftScoredDates5: st.scoredDates5 || st.scoredDates || [],
ftAllowedDates5: st.allowedDates5 || st.allowedDates || [],
eventIds5: st.eventIds5 || st.eventIds || [],
gameRows5: st.overallGameRows5 || st.overallGameRows || [],
h1Scored5: st.h1Scored5 || st.h1Scored || [],
h1Allowed5: st.h1Allowed5 || st.h1Allowed || [],
h1ScoredDates5: st.h1ScoredDates5 || st.h1ScoredDates || [],
h1AllowedDates5: st.h1AllowedDates5 || st.h1AllowedDates || []
} : null,
roster: [],
ortg5: [],
drtg5: [],
pace5: [],
lastGameDate: st?.scoredDates?.[0] || "",
restDays: _kblRest(st)
});
AppState.context.data = {
league: league,
eventDate: _kblEventDate,
A: _kblSide(aStats, teamAId),
B: _kblSide(bStats, teamBId),
h2hGames: Array.isArray(h2hGames) ? h2hGames.slice(0, 20) : []
};
}
if (!_stillValid(teamAId, teamBId)) return;
bbNoteTeamGames(league, teamAId, teamBId, typeof _otherP === "undefined" ? null : await _otherP);
if (!_stillValid(teamAId, teamBId)) return;
if (typeof applyAvailabilityLayer === "function") applyAvailabilityLayer();
const fetchAuditIssues = typeof buildFetchAuditIssues === "function" ? buildFetchAuditIssues({
league: league,
teamAName: teamAName,
teamBName: teamBName,
aStats: aStats,
bStats: bStats,
h2hGames: h2hGames
}) : [];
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
const _last5Issues = applyLast5SeriesAlert();
if (_last5Issues.length) {
}
} catch (e) {
logDebug("fetchKblCore failed", e);
setStatusText("❌ KBL fetch failed: " + (e?.message || String(e)), "err");
}
}
/* END LOCKED INPUT */
