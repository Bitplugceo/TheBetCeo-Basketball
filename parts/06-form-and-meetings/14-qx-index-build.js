/* PART of index.html. */
function bbQxIndexBuild() {
var base = bbStoreIndex(), qs = bbQxStoreLoad(), games = {}, bySeason = {}, teams = {};
Object.keys(base.bySeason || {}).forEach(function(seasonKey) {
(base.bySeason[seasonKey] || []).forEach(function(raw) {
if (!raw || raw.id == null || !String(raw.id).trim()) return;
var r = typeof bbQxRegOnlyRecord === "function" ? bbQxRegOnlyRecord(raw, raw.utn || raw.ut) : null;
if (!r) return;
var namespace = "sofascore|" + String(r.ut || "unknown");
if (r.competitionId == null && r.ut != null && String(r.ut) !== "") r.competitionId = String(r.ut);
r.ns = namespace;
r.hKey = namespace + "::" + String(r.h);
r.aKey = namespace + "::" + String(r.a);
var baseFixtureKey = String(raw.id).trim();
r.fixtureId = String(r.fixtureId || namespace + "::" + baseFixtureKey);
games[r.fixtureId] = r;
(bySeason[seasonKey] = bySeason[seasonKey] || []).push(r);
teams[r.hKey] = String(base.teams[r.h] || teams[r.hKey] || "");
teams[r.aKey] = String(base.teams[r.a] || teams[r.aKey] || "");
});
});
Object.keys(qs.games || {}).forEach(function(key) {
var raw = qs.games[key];
if (!raw || !String(key || "").trim()) return;
var provider = String(raw.src || "unknown").toLowerCase().replace(/-season$/, "");
var r = typeof bbQxRegOnlyRecord === "function" ? bbQxRegOnlyRecord(raw, raw.utn || raw.league || raw.ut) : null;
if (!r) return;
var namespace = r.ns || provider + "|" + String(r.ut || "unknown");
if (!r.competitionId && provider === "sportradar" && r.ut != null) {
var _oldSrLeague = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(r.utn || "") : String(r.utn || "").toLowerCase();
var _oldSrSpec = typeof SR_LEAGUES === "object" && SR_LEAGUES ? SR_LEAGUES[_oldSrLeague] : null;
if (_oldSrSpec && (_oldSrSpec.ut || []).some(function(u) {
return String(u) === String(r.ut);
})) r.competitionId = "sportradar:ut:" + String(r.ut);
}
if (provider === "kbl" && r.sc == null && r.seasonCategory != null) r.sc = String(r.seasonCategory).toUpperCase();
if (r.cs == null) r.cs = provider !== "espn";
r.ns = namespace;
r.hKey = r.hKey || namespace + "::" + String(r.h);
r.aKey = r.aKey || namespace + "::" + String(r.a);
r.fixtureId = String(r.fixtureId || namespace + "::" + String(key));
games[key] = r;
if (!r.fr) {
var sk = bbSeasonKeyOf(r);
(bySeason[sk] = bySeason[sk] || []).push(r);
}
var oldTeams = qs.teams || {};
teams[r.hKey] = String(oldTeams[r.hKey] || oldTeams[String(r.h)] || teams[r.hKey] || "");
teams[r.aKey] = String(oldTeams[r.aKey] || oldTeams[String(r.a)] || teams[r.aKey] || "");
});
return {
games: games,
bySeason: bySeason,
teams: teams
};
}
function bbQxIndex() {
/* Design: a prediction that is worked out again from its saved inputs uses the very games of the league it used the first time, not those this device happens to hold. */
var pin = window.bbFastRepredict && window.bbFastRepredict.pinned ? window.bbFastRepredict.pinned() : null;
if (pin) return pin;
if (__bbQxIndexCache) return __bbQxIndexCache;
__bbQxIndexCache = bbQxIndexBuild();
return __bbQxIndexCache;
}
function bbQxNorm(x) {
return String(x || "").toLowerCase().replace(/\u00e6/g, "ae").replace(/\u00f8/g, "o").replace(/\u00e5/g, "a").replace(/\u00df/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
