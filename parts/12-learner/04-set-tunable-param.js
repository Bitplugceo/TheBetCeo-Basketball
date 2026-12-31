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
