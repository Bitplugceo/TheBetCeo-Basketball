/* PART of index.html. */
function bbProviderL5SideState(persistResult, pool) {
if (!persistResult || !persistResult.strict) {
return {
ids: [],
status: "PROVIDER_STRICT_L5_UNAVAILABLE",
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
function bbWriteProviderL5VerifiedState(providerName, league, fetchGen, teamAId, teamBId, resA, resB, poolA, poolB) {
try {
if (typeof window === "undefined" || !window) return;
const _fxMetaL5p = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {};
window.__bbL5Verified = {
at: Date.now(),
matchGen: fetchGen,
league: String(league || ""),
provider: String(providerName || ""),
fixtureEventId: String(_fxMetaL5p.eventId || ""),
teamIds: {
A: String(teamAId),
B: String(teamBId)
},
A: bbProviderL5SideState(resA, poolA),
B: bbProviderL5SideState(resB, poolB)
};
window.__bbL5StoreState = window.__bbL5StoreState || {};
window.__bbL5StoreState.A = Object.assign({
teamId: String(teamAId),
leagueKey: String(league || "")
}, resA && resA.store || { attempted: false, ok: false, error: resA && resA.error || "provider strict L5 unavailable" });
window.__bbL5StoreState.B = Object.assign({
teamId: String(teamBId),
leagueKey: String(league || "")
}, resB && resB.store || { attempted: false, ok: false, error: resB && resB.error || "provider strict L5 unavailable" });
} catch (_eL5p) {}
}
