/* PART of index.html. */
function bbStrictL10Window(games, fixtureSeasonId) {
const REQUIRED = 10;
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
function bbStrictL10FromProviderRows(rows, seasonId, seasonKnown) {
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
return { strict: bbStrictL10Window(list, target), seasonResolution: resolution };
}
async function bbPersistProviderL10Window(providerName, leagueKey, teamId, stats) {
const result = {
attempted: false,
ok: false,
error: null,
strict: null,
seasonResolution: "unknown",
ftCount: 0,
h1Count: 0,
qCount: 0,
store: null
};
try {
if (!stats || !Array.isArray(stats.strictPool) || !stats.strictPool.length) {
result.error = "no eligible provider rows for strict L10 selection";
return result;
}
let _provSeason = "";
try {
if (typeof bbProviderSeasonId === "function") _provSeason = String(bbProviderSeasonId(providerName, leagueKey) || "");
} catch (_eProvSeasonP) {}
const _fxSource = String((typeof getCurrentFixtureMeta === "function" && getCurrentFixtureMeta() || {}).sourceProvider || "").toLowerCase();
const sel = bbStrictL10FromProviderRows(stats.strictPool, _provSeason, !!_provSeason && (providerName !== "sportradar" || _fxSource === "sportradar"));
result.strict = sel.strict;
result.seasonResolution = sel.seasonResolution;
const winIds = sel.strict.window.map(g => String(g.eventId));
const rowById = new Map(stats.strictPool.map(r => [ String(r.id), r ]));
const winRows = winIds.map(id => rowById.get(id)).filter(Boolean);
result.ftCount = winRows.filter(r => r.regulationVerified === true).length;
result.h1Count = winRows.filter(r => Number.isInteger(r.h1m) && Number.isInteger(r.h1o) && Number.isInteger(r.h2m) && Number.isInteger(r.h2o)).length;
result.qCount = winRows.filter(r => Array.isArray(r.qm) && r.qm.length === 4 && Array.isArray(r.qo) && r.qo.length === 4 && r.qm.every(Number.isInteger) && r.qo.every(Number.isInteger)).length;
stats.strictL10 = {
status: sel.strict.status,
seasonId: sel.strict.seasonId,
seasonResolution: sel.seasonResolution,
windowEventIds: winIds,
ftVerified: result.ftCount,
h1Verified: result.h1Count,
qVerified: result.qCount
};
if (sel.strict.status !== "CURRENT_SEASON_ONLY") {
result.error = "strict L10 window not current-season-only (" + sel.strict.status + ")";
return result;
}
const _winLen = winIds.length;
const _periodsP = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(String(leagueKey || "")) : null;
const _periodGaps = [];
if (_periodsP !== 2 && _periodsP !== 4) _periodGaps.push("regulation period format unknown (fail-closed)");
if (result.ftCount < _winLen) _periodGaps.push("FT " + result.ftCount + "/" + _winLen);
if (result.h1Count < _winLen) _periodGaps.push("1H/2H " + result.h1Count + "/" + _winLen);
if (_periodsP === 4 && result.qCount < _winLen) _periodGaps.push("Q1-Q4 " + result.qCount + "/" + _winLen);
result.whole = Math.min(result.ftCount, result.h1Count, _periodsP === 4 ? result.qCount : _winLen);
const _sumQ = arr => arr.reduce((x, y) => x + y, 0);
if (_periodsP === 4 && !winRows.every(r => !Array.isArray(r.qm) || !Array.isArray(r.qo) || r.regulationMs == null || (_sumQ(r.qm) === r.regulationMs && (r.regulationOs == null || _sumQ(r.qo) === r.regulationOs)))) _periodGaps.push("quarters do not sum to regulation");
if (_periodGaps.length) {
result.error = "strict L10 window incomplete required period data: " + _periodGaps.join(", ");
return result;
}
const storeResult = await bbPersistL10WindowESPN(leagueKey, teamId, stats, providerName);
result.attempted = storeResult.attempted === true;
result.ok = storeResult.ok === true;
result.store = storeResult;
if (!result.ok) result.error = storeResult.error || "BBLast10 persistence failed";
} catch (e) {
result.error = String(e && e.message || e);
}
return result;
}
function bbProviderL10SideState(persistResult, pool) {
if (!persistResult || !persistResult.strict) {
return {
ids: [],
status: "PROVIDER_STRICT_L10_UNAVAILABLE",
seasonId: "",
seasonResolution: persistResult && persistResult.seasonResolution || "unknown",
competitionIds: [],
ftCount: 0,
h1Count: 0,
qCount: 0,
storeOk: false,
storeSize: 0
};
}
const _rowById = new Map(((Array.isArray(pool) ? pool : [])).map(r => [ String(r.id), r ]));
const _compSet = [];
persistResult.strict.window.forEach(g => {
const row = _rowById.get(String(g.eventId));
/* Design: the EuroLeague and EuroCup feeds give no competition number; the feed itself holds one competition only, so its checked name counts. */
const c = row ? String(row.competitionId || row.feedScopeVerified === true && row.feedScopeKey || "") : "";
if (c && _compSet.indexOf(c) < 0) _compSet.push(c);
});
return {
ids: persistResult.strict.window.map(g => String(g.eventId)),
status: persistResult.strict.status,
season: persistResult.strict.currentSeasonGames,
whole: persistResult.whole == null ? null : persistResult.whole,
seasonId: persistResult.strict.seasonId || "",
seasonResolution: persistResult.seasonResolution || "unknown",
competitionIds: _compSet,
ftCount: persistResult.ftCount || 0,
h1Count: persistResult.h1Count || 0,
qCount: persistResult.qCount || 0,
storeOk: persistResult.ok === true,
error: persistResult.ok === true ? null : persistResult.error || null,
storeSize: persistResult.store ? Number(persistResult.store.size) || 0 : 0
};
}
function bbWriteProviderL10VerifiedState(providerName, league, fetchGen, teamAId, teamBId, resA, resB, poolA, poolB) {
try {
if (typeof window === "undefined" || !window) return;
const _fxMetaL10p = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {};
window.__bbL10Verified = {
at: Date.now(),
matchGen: fetchGen,
league: String(league || ""),
provider: String(providerName || ""),
fixtureEventId: String(_fxMetaL10p.eventId || ""),
teamIds: {
A: String(teamAId),
B: String(teamBId)
},
A: bbProviderL10SideState(resA, poolA),
B: bbProviderL10SideState(resB, poolB)
};
window.__bbL10StoreState = window.__bbL10StoreState || {};
window.__bbL10StoreState.A = Object.assign({
teamId: String(teamAId),
leagueKey: String(league || "")
}, resA && resA.store || { attempted: false, ok: false, error: resA && resA.error || "provider strict L10 unavailable" });
window.__bbL10StoreState.B = Object.assign({
teamId: String(teamBId),
leagueKey: String(league || "")
}, resB && resB.store || { attempted: false, ok: false, error: resB && resB.error || "provider strict L10 unavailable" });
} catch (_eL10p) {}
}
