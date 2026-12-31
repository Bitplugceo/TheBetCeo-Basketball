/* PART of index.html. */
async function bbPersistProviderL5Window(providerName, leagueKey, teamId, stats) {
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
result.error = "no eligible provider rows for strict L5 selection";
return result;
}
let _provSeason = "";
try {
if (typeof bbProviderSeasonId === "function") _provSeason = String(bbProviderSeasonId(providerName, leagueKey) || "");
} catch (_eProvSeasonP) {}
const _fxSource = String((typeof getCurrentFixtureMeta === "function" && getCurrentFixtureMeta() || {}).sourceProvider || "").toLowerCase();
const sel = bbStrictL5FromProviderRows(stats.strictPool, _provSeason, !!_provSeason && (providerName !== "sportradar" || _fxSource === "sportradar"));
result.strict = sel.strict;
result.seasonResolution = sel.seasonResolution;
const winIds = sel.strict.window.map(g => String(g.eventId));
const rowById = new Map(stats.strictPool.map(r => [ String(r.id), r ]));
const winRows = winIds.map(id => rowById.get(id)).filter(Boolean);
result.ftCount = winRows.filter(r => r.regulationVerified === true).length;
result.h1Count = winRows.filter(r => Number.isInteger(r.h1m) && Number.isInteger(r.h1o) && Number.isInteger(r.h2m) && Number.isInteger(r.h2o)).length;
result.qCount = winRows.filter(r => Array.isArray(r.qm) && r.qm.length === 4 && Array.isArray(r.qo) && r.qo.length === 4 && r.qm.every(Number.isInteger) && r.qo.every(Number.isInteger)).length;
stats.strictL5 = {
status: sel.strict.status,
seasonId: sel.strict.seasonId,
seasonResolution: sel.seasonResolution,
windowEventIds: winIds,
ftVerified: result.ftCount,
h1Verified: result.h1Count,
qVerified: result.qCount
};
if (sel.strict.status !== "CURRENT_SEASON_ONLY") {
result.error = "strict L5 window not current-season-only (" + sel.strict.status + ")";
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
result.error = "strict L5 window incomplete required period data: " + _periodGaps.join(", ");
return result;
}
const storeResult = await bbPersistL5WindowESPN(leagueKey, teamId, stats, providerName);
result.attempted = storeResult.attempted === true;
result.ok = storeResult.ok === true;
result.store = storeResult;
if (!result.ok) result.error = storeResult.error || "BBLast5 persistence failed";
} catch (e) {
result.error = String(e && e.message || e);
}
return result;
}
