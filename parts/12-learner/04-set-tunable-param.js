/* PART of index.html. */
delete TUNABLE_PARAM_REGISTRY.injuryOppBoostFactor_NOTE;
const TUNABLE_PARAM_REGISTRY_STORAGE_KEY = "BB_TUNABLE_PARAM_REGISTRY_V1";
function bbClampRegistryValue(key, value) {
const entry = TUNABLE_PARAM_REGISTRY[key];
if (!entry || entry.type !== "scalar") return value;
const hasRange = bbStrictFinite(entry.min) && bbStrictFinite(entry.max);
const n = bbStrictFinite(value) ? Number(value) : NaN;
if (!Number.isFinite(n)) {
const fallback = bbStrictFinite(entry.value) ? Number(entry.value) : bbStrictFinite(entry.min) ? Number(entry.min) : NaN;
if (!Number.isFinite(fallback)) return NaN;
return hasRange ? Math.min(Number(entry.max), Math.max(Number(entry.min), fallback)) : fallback;
}
if (!hasRange) return n;
return Math.min(Number(entry.max), Math.max(Number(entry.min), n));
}
function loadTunableParamRegistryOverrides() {
try {
const raw = localStorage.getItem(TUNABLE_PARAM_REGISTRY_STORAGE_KEY);
if (!raw) return;
const stored = JSON.parse(raw);
if (!stored || typeof stored !== "object") return;
Object.keys(stored).forEach(key => { try {
const entry = TUNABLE_PARAM_REGISTRY[key];
if (entry && stored[key] && typeof stored[key] === "object" && "value" in stored[key]) {
let storedValue = bbClampRegistryValue(key, stored[key].value);
if (entry.type === "scalar" && stored[key].marketOverrides && typeof stored[key].marketOverrides === "object") {
const marketOverrides = {};
Object.keys(stored[key].marketOverrides).forEach(marketName => {
const mk = String(marketName).trim().toLowerCase();
const item = stored[key].marketOverrides[marketName];
if (!item || typeof item !== "object" || !item.lastVerifiedAt || !Object.prototype.hasOwnProperty.call(item, "value")) return;
marketOverrides[mk] = {
...item,
value: bbClampRegistryValue(key, item.value)
};
});
entry.marketOverrides = {
...entry.marketOverrides || {},
...marketOverrides
};
}
/* Design: only what the learner has confirmed is loaded; every other value comes from the page, so an update reaches every phone. */
if (stored[key].lastVerifiedAt) {
entry.value = storedValue;
entry.lastVerifiedAt = stored[key].lastVerifiedAt;
}
}
} catch (one) { console.warn("setting not loaded", key, one); }
});
} catch (e) {
engineDebug("loadTunableParamRegistryOverrides failed: " + (e?.message || String(e)), {
error: e
});
}
}
function saveTunableParamRegistryOverrides() {
try {
const out = {};
Object.keys(TUNABLE_PARAM_REGISTRY).forEach(key => {
out[key] = {
value: TUNABLE_PARAM_REGISTRY[key].value,
lastVerifiedAt: TUNABLE_PARAM_REGISTRY[key].lastVerifiedAt
};
if (TUNABLE_PARAM_REGISTRY[key].marketOverrides && typeof TUNABLE_PARAM_REGISTRY[key].marketOverrides === "object") out[key].marketOverrides = TUNABLE_PARAM_REGISTRY[key].marketOverrides;
});
localStorage.setItem(TUNABLE_PARAM_REGISTRY_STORAGE_KEY, JSON.stringify(out));
return true;
} catch (e) {
engineDebug("saveTunableParamRegistryOverrides failed to persist: " + (e?.message || String(e)), {
error: e
});
return false;
}
}
const TUNABLE_PARAM_LEAGUE_OVERRIDES_KEY = "BB_TUNABLE_PARAM_LEAGUE_OVERRIDES_V1";
let g_tunableParamLeagueOverrides = {};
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
const leagueKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(scopeLeague) : String(scopeLeague).trim().toLowerCase();
if (!g_tunableParamLeagueOverrides[leagueKey]) g_tunableParamLeagueOverrides[leagueKey] = {};
if (marketKey) {
const existing = g_tunableParamLeagueOverrides[leagueKey][key] || {};
if (!existing.marketOverrides) existing.marketOverrides = {};
existing.marketOverrides[marketKey] = {
value: clampedValue,
lastVerifiedAt: stamp
};
g_tunableParamLeagueOverrides[leagueKey][key] = existing;
} else {
g_tunableParamLeagueOverrides[leagueKey][key] = Object.assign({}, g_tunableParamLeagueOverrides[leagueKey][key], {
value: clampedValue,
lastVerifiedAt: stamp
});
}
if (saveTunableParamLeagueOverrides() === false) return false;
} else if (marketKey) {
if (!entry.marketOverrides) entry.marketOverrides = {};
entry.marketOverrides[marketKey] = {
value: clampedValue,
lastVerifiedAt: stamp
};
if (saveTunableParamRegistryOverrides() === false) return false;
} else {
entry.value = clampedValue;
entry.lastVerifiedAt = stamp;
if (saveTunableParamRegistryOverrides() === false) return false;
}
return true;
};
if (!put()) {
const was = JSON.parse(before);
Object.keys(g_tunableParamLeagueOverrides).forEach(k => { delete g_tunableParamLeagueOverrides[k]; });
Object.assign(g_tunableParamLeagueOverrides, was[0]);
entry.value = was[1];
entry.lastVerifiedAt = was[2];
if (was[3]) entry.marketOverrides = was[3]; else delete entry.marketOverrides;
return false;
}
engineDebug("setTunableParam persisted", {
key: key,
newValue: clampedValue,
scopeLeague: scopeLeague || "global",
verifiedAt: stamp
});
return true;
}
