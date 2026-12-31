/* PART of index.html. */
function getTunableParam(key, league, market) {
const entry = TUNABLE_PARAM_REGISTRY[key];
if (!entry) {
engineDebug("getTunableParam: unknown key '" + key + "' — check TUNABLE_PARAM_REGISTRY", {
key: key,
league: league
});
return null;
}
/* Design: There is no recency override here; bbResolveRecencyWeights alone decides the recency weights. */ 
const rawMarket = market != null && market !== "" ? String(market) : "";
const marketKey = String(rawMarket || "").trim().toLowerCase();
let overrideValue = entry.value, ofLeague = false;
const resolveMarketOverride = source => {
if (!source || typeof source !== "object" || !marketKey) return null;
const mo = source.marketOverrides;
const item = mo && typeof mo === "object" ? mo[marketKey] : null;
return item && Object.prototype.hasOwnProperty.call(item, "value") ? item : null;
};
if (league && entry.scope === "global") {
const leagueKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league).trim().toLowerCase();
const leagueEntry = g_tunableParamLeagueOverrides?.[leagueKey]?.[key];
const marketEntry = resolveMarketOverride(leagueEntry);
if (marketEntry) {
overrideValue = marketEntry.value;
ofLeague = true;
} else if (leagueEntry && "value" in leagueEntry) {
overrideValue = leagueEntry.value;
ofLeague = true;
}
}
if (marketKey && !ofLeague) {
const marketEntry = resolveMarketOverride(entry);
if (marketEntry) {
overrideValue = marketEntry.value;
}
}
return bbClampRegistryValue(key, overrideValue);
}
function setTunableParam(key, newValue, scopeLeague, verifiedAt, market) {
var _frzG17 = window.BB_ENGINE_OVERHAUL_FREEZE;
if (!((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})())) {
if (_frzG17 && _frzG17.blocked) _frzG17.blocked("TUNER", "setTunableParam " + key);
if (typeof engineDebug === "function") {
engineDebug("Overhaul freeze: setTunableParam blocked for " + key);
}
return false;
}
const entry = TUNABLE_PARAM_REGISTRY[key];
if (!entry) {
engineDebug("setTunableParam: unknown key '" + key + "'", {
key: key,
newValue: newValue,
scopeLeague: scopeLeague
});
return false;
}
if (entry.type === "scalar" && !bbStrictFinite(newValue)) {
engineDebug("setTunableParam: rejected missing or non-finite scalar value", {
key: key,
newValue: newValue,
scopeLeague: scopeLeague
});
return false;
}
let clampedValue = bbClampRegistryValue(key, newValue);
const stamp = verifiedAt || (new Date).toISOString();
const marketKey = market != null && market !== "" ? String(market).trim().toLowerCase() : "";
const validMarkets = new Set([ "ft", "team_a", "team_b", "h1", "h2", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4" ]);
if (marketKey && !validMarkets.has(marketKey)) {
engineDebug("setTunableParam: invalid market override", {
key: key,
market: marketKey
});
return false;
}
const before = JSON.stringify([ g_tunableParamLeagueOverrides, entry.value === undefined ? null : entry.value, entry.lastVerifiedAt || null, entry.marketOverrides || null ]);
const put = function() {
if (scopeLeague) {
if (entry.scope !== "global") {
engineDebug("setTunableParam: key '" + key + "' does not allow league-level overrides", {
key: key,
scopeLeague: scopeLeague
});
return false;
}
