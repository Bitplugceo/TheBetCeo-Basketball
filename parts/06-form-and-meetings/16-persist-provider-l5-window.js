/* PART of index.html. */
function bbStrictL5Window(games, fixtureSeasonId) {
const REQUIRED = 5;
const _bbSeen10 = new Set;
const list = (Array.isArray(games) ? games : []).filter(g => {
if (!g || g.eventId == null || !Number.isFinite(Number(g.ts)) || Number(g.ts) > Date.now()) return false;
const _id = String(g.eventId);
if (_bbSeen10.has(_id)) return false;
_bbSeen10.add(_id);
return true;
}).slice();
list.sort((a, b) => Number(b.ts) - Number(a.ts));
const meta = {
required: REQUIRED,
seasonId: String(fixtureSeasonId == null ? "" : fixtureSeasonId).trim(),
status: "SEASON_IDENTITY_UNKNOWN",
window: [],
currentSeasonGames: 0,
previousSeasonGames: 0,

};
if (!meta.seasonId) return meta;
const current = list.filter(g => String(g.seasonId || "") === meta.seasonId);
const previous = list.filter(g => String(g.seasonId || "") !== meta.seasonId);
meta.currentSeasonGames = current.length;
meta.previousSeasonGames = previous.length;
if (current.length >= REQUIRED) {
meta.status = "CURRENT_SEASON_ONLY";
meta.window = current.slice(0, REQUIRED);
return meta;
}
meta.status = current.length ? "CURRENT_SEASON_INCOMPLETE" : "NO_CURRENT_SEASON_GAMES";
return meta;
}
function bbProviderSeasonId(providerName, leagueKey) {
if (providerName === "incrowd") return String(getEuroleagueSeasonCodes(leagueKey).primary || "");
if (providerName === "kbl") return bbKblSeasonFromDate(new Date().toISOString()) || "";
let _fx = {};
try {
_fx = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {};
} catch (_eFxSeasonP) {}
return String(_fx.seasonId || "");
}
function bbStrictL5FromProviderRows(rows, seasonId, seasonKnown) {
const list = (Array.isArray(rows) ? rows : []).map(r => ({
eventId: String(r && r.id != null ? r.id : ""),
ts: Date.parse(String(r && r.date || "")),
seasonId: String(r && r.seasonId || "")
})).filter(g => g.eventId && Number.isFinite(g.ts) && g.ts <= Date.now());
let fixtureSeasonId = "";
try {
fixtureSeasonId = String((typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : {}).seasonId || "").trim();
} catch (_eFxSeasonP) {}
const _pSeasonSet = new Set(list.map(g => g.seasonId).filter(Boolean));
let target = String(seasonId || "").trim();
let resolution = "unknown";
if (target && _pSeasonSet.has(target)) {
resolution = fixtureSeasonId === target ? "fixture_meta_season_id" : "league_calendar";
} else {
target = fixtureSeasonId && _pSeasonSet.has(fixtureSeasonId) ? fixtureSeasonId : "";
if (target) {
resolution = "fixture_meta_season_id";
} else {
let newest = null, newestMs = -Infinity;
list.forEach(g => {
if (g.ts > newestMs) { newestMs = g.ts; newest = g; }
});
const active = newest && !seasonKnown ? newest.seasonId : "";
if (seasonKnown) {
target = String(seasonId || "").trim();
resolution = "season_opener_no_games_yet";
}
/* Design: A season opener has no current-season games, so it is NO PLAY instead of using last season's form. */
const BB_PROVIDER_ACTIVE_SEASON_MAX_AGE_DAYS = 45;
if (active && Date.now() - newestMs <= BB_PROVIDER_ACTIVE_SEASON_MAX_AGE_DAYS * 864e5) {
target = active;
resolution = fixtureSeasonId ? "provider_active_season_fixture_id_not_in_provider_space" : "provider_active_season";
} else if (active) {
resolution = "provider_active_season_stale";
}
}
}
return { strict: bbStrictL5Window(list, target), seasonResolution: resolution };
}
