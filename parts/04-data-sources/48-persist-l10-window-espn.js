/* PART of index.html. */
async function bbPersistL10WindowESPN(leagueKey, teamId, stats, providerName) {
const result = {
attempted: false,
ok: false,
added: 0,
updated: 0,
size: 0,
readBack: null,
readBackIds: [],
readBackVerified: false,
error: null
};
try {
const store = window.BBLast10;
if (!store || typeof store.recordGames !== "function" || typeof store.getWindow !== "function") {
result.error = "BBLast10 store unavailable";
return result;
}
const rowById = new Map(((stats && stats.overallGameRows) || []).map(r => [String(r.eventId), r]));
const games = (((stats && stats.strictL10 && stats.strictL10.windowEventIds) || []).map(id => rowById.get(String(id))).filter(Boolean)).map(r => ({
id: String(r.eventId),
completedAt: Number.isFinite(Date.parse(String(r.date || ""))) ? Date.parse(String(r.date)) : null,
scheduledAt: Number.isFinite(Date.parse(String(r.date || ""))) ? Date.parse(String(r.date)) : null,
homeAway: r.isHome === true ? "home" : r.isHome === false ? "away" : "neutral",
homeScore: r.isHome === false ? r.oppFT : r.myFT,
awayScore: r.isHome === false ? r.myFT : r.oppFT,
opponent: String(r.opponentId || ""),
leagueKey: String(leagueKey || ""),
seasonId: String(r.seasonId || ""),
provider: String(providerName || "espn"),
verified: true
}));
if (!games.length) {
result.error = "no verified window games to store";
return result;
}
const _expectedWindowIds = ((stats && stats.strictL10 && stats.strictL10.windowEventIds) || []).map(x => String(x));
if (_expectedWindowIds.length && games.length !== _expectedWindowIds.length) {
result.error = "selected L10 window has " + _expectedWindowIds.length + " canonical IDs but only " + games.length + " map to storable records (missing: " + _expectedWindowIds.filter(id => !games.some(g => g.id === id)).slice(0, 5).join(", ") + ")";
return result;
}
if (games.some(g => g.homeAway !== "home" && g.homeAway !== "away")) {
result.error = "a game of the last ten has no known home team";
return result;
}
result.attempted = true;
const write = store.recordGames(String(leagueKey || ""), String(teamId), games);
if (!write || write.ok !== true) {
result.error = write && write.error ? String(write.error) : "recordGames did not return ok:true";
result.added = Number(write && write.added) || 0;
result.updated = Number(write && write.updated) || 0;
result.size = Number(write && write.size) || 0;
return result;
}
result.added = Number(write.added) || 0;
result.updated = Number(write.updated) || 0;
result.size = Number(write.size) || 0;
const win = store.getWindow(String(leagueKey || ""), String(teamId));
result.readBack = Array.isArray(win) ? win.length : null;
result.readBackIds = (Array.isArray(win) ? win : []).map(g => String(g.id));
const expectedIds = games.map(g => String(g.id));
result.readBackVerified = expectedIds.every(id => result.readBackIds.indexOf(id) >= 0);
if (!result.readBackVerified) result.error = "read-back window does not contain every verified window game";
result.ok = result.readBackVerified;
} catch (e) {
result.error = String(e && e.message || e);
}
return result;
}
/* LOCKED INPUT fetchESPNCore: owner order, do not change. */
async function fetchESPNCore(league, teamAName, teamBName) {
const btn = document.getElementById("fetchBtn");
if (typeof window.__espnCoreFetchGen !== "number") window.__espnCoreFetchGen = 0;
const _espnFetchGen = ++window.__espnCoreFetchGen; const _espnMySignal = window.__abortSignal;
const _espnFetchLeague = String(league || "");
const _espnFetchNameA = String(teamAName || "").trim();
const _espnFetchNameB = String(teamBName || "").trim();
const _espnFetchStillValid = function(idA, idB) {
if (window.__espnCoreFetchGen !== _espnFetchGen) return false;
if (window.__abortSignal && window.__abortSignal.aborted) return false;
const curLeague = document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value || _espnFetchLeague;
if (String(curLeague) !== _espnFetchLeague) return false;
const curA = String(document.getElementById("teamAName") && document.getElementById("teamAName").value || "").trim();
const curB = String(document.getElementById("teamBName") && document.getElementById("teamBName").value || "").trim();
if (_espnFetchNameA && curA !== _espnFetchNameA) return false;
if (_espnFetchNameB && curB !== _espnFetchNameB) return false;
if (idA != null && selectedTeamIds && selectedTeamIds.A != null && String(selectedTeamIds.A) !== String(idA)) return false;
if (idB != null && selectedTeamIds && selectedTeamIds.B != null && String(selectedTeamIds.B) !== String(idB)) return false;
return true;
};
