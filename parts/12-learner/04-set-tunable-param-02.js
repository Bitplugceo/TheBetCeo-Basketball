/* PART of index.html. */
function loadTunableParamLeagueOverrides() {
try {
const raw = localStorage.getItem(TUNABLE_PARAM_LEAGUE_OVERRIDES_KEY);
const parsed = raw ? JSON.parse(raw) || {} : {};
const normalized = {};
Object.keys(parsed).forEach(leagueKey => {
const originalOverrides = parsed[leagueKey];
if (!originalOverrides || typeof originalOverrides !== "object") return;
const lk = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : String(leagueKey || "").trim().toLowerCase()) || "unknown";
if (!normalized[lk]) normalized[lk] = {};
Object.keys(originalOverrides).forEach(paramKey => {
const original = originalOverrides[paramKey];
if (!original || typeof original !== "object") return;
const override = {
...original
};
if (Object.prototype.hasOwnProperty.call(override, "value")) override.value = bbClampRegistryValue(paramKey, override.value);
if (override.marketOverrides && typeof override.marketOverrides === "object") {
const marketOverrides = {
...normalized[lk][paramKey]?.marketOverrides || {}
};
Object.keys(override.marketOverrides).forEach(marketName => {
const mk = String(marketName).trim().toLowerCase();
const item = override.marketOverrides[marketName];
marketOverrides[mk] = item && typeof item === "object" && Object.prototype.hasOwnProperty.call(item, "value") ? {
...item,
value: bbClampRegistryValue(paramKey, item.value)
} : item;
});
override.marketOverrides = marketOverrides;
}
normalized[lk][paramKey] = {
...normalized[lk][paramKey] || {},
...override
};
});
});
g_tunableParamLeagueOverrides = normalized;
} catch (e) {
engineDebug("loadTunableParamLeagueOverrides failed: " + (e?.message || String(e)), {
error: e
});
g_tunableParamLeagueOverrides = {};
}
}
function saveTunableParamLeagueOverrides() {
try {
localStorage.setItem(TUNABLE_PARAM_LEAGUE_OVERRIDES_KEY, JSON.stringify(g_tunableParamLeagueOverrides));
return true;
} catch (e) {
engineDebug("saveTunableParamLeagueOverrides failed to persist: " + (e?.message || String(e)), {
error: e
});
return false;
}
}
function bbStaticSeedVolLimit(lk) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(lk) : String(lk || "").toLowerCase();
const v = Number(LEAGUE_VOL_LIMITS[key]);
return Number.isFinite(v) ? v : NaN;
}
function pruneUnverifiedLeagueOverrideDrift() {
const PRUNABLE_STATIC_SOURCES = {
volatilityLimit: lk => bbStaticSeedVolLimit(lk),
edgeFTPointThreshold: lk => LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.ft,
edgeH1PointThreshold: lk => LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.h1,
edgeTeamPointThreshold: lk => LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.team
};
let prunedCount = 0;
const prunedDetail = [];
Object.keys(g_tunableParamLeagueOverrides).forEach(leagueKey => {
const leagueOverrides = g_tunableParamLeagueOverrides[leagueKey];
if (!leagueOverrides || typeof leagueOverrides !== "object") return;
Object.keys(PRUNABLE_STATIC_SOURCES).forEach(paramKey => {
const entry = leagueOverrides[paramKey];
if (!entry || entry.lastVerifiedAt) return;
const expectedStaticValue = PRUNABLE_STATIC_SOURCES[paramKey](leagueKey);
if (!bbStrictFinite(expectedStaticValue)) return;
if (Number(entry.value) !== Number(expectedStaticValue)) {
prunedDetail.push({
league: leagueKey,
param: paramKey,
staleValue: entry.value,
expectedStaticValue: expectedStaticValue
});
delete leagueOverrides[paramKey];
prunedCount++;
}
});
});
if (prunedCount > 0) {
saveTunableParamLeagueOverrides();
engineDebug("pruneUnverifiedLeagueOverrideDrift removed " + prunedCount + " unstamped, unexplained league override(s)", {
pruned: prunedDetail
});
}
}
