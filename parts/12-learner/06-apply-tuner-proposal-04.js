/* PART of index.html. */
function initLeagueOverridesFromDefaults() {
const seedIfAbsent = (leagueKey, paramKey, value) => {
if (!bbStrictFinite(value)) return;
if (!g_tunableParamLeagueOverrides[leagueKey]) g_tunableParamLeagueOverrides[leagueKey] = {};
if (!Object.prototype.hasOwnProperty.call(g_tunableParamLeagueOverrides[leagueKey], paramKey)) {
g_tunableParamLeagueOverrides[leagueKey][paramKey] = {
value: Number(value),
lastVerifiedAt: null
};
}
};
const edgeRegistryDefaults = {
ft: Number(TUNABLE_PARAM_REGISTRY.edgeFTPointThreshold?.value),
h1: Number(TUNABLE_PARAM_REGISTRY.edgeH1PointThreshold?.value),
team: Number(TUNABLE_PARAM_REGISTRY.edgeTeamPointThreshold?.value)
};
const defaultEdgeRow = LEAGUE_EDGE_POINT_THRESHOLDS.default || LEAGUE_EDGE_POINT_THRESHOLDS.unknown || {};
const edgeParamByField = {
ft: "edgeFTPointThreshold",
h1: "edgeH1PointThreshold",
team: "edgeTeamPointThreshold"
};
Object.entries(LEAGUE_EDGE_POINT_THRESHOLDS).forEach(([l, th]) => {
const lk = l.toLowerCase();
Object.entries(edgeParamByField).forEach(([field, paramKey]) => {
const value = bbStrictFinite(th?.[field]) ? Number(th[field]) : bbStrictFinite(defaultEdgeRow?.[field]) ? Number(defaultEdgeRow[field]) : edgeRegistryDefaults[field];
seedIfAbsent(lk, paramKey, value);
});
});
}
