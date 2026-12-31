/* PART of index.html. */
const ENGINE_MODEL_VERSION = "engine_v4_full_market_period_ot_scope_20261122";
const ENGINE_PIPELINE_COMPAT_ID = "pipeline_v4_full_market_period_ot_scope";
const BB_PIPELINE_COMPAT_BY_MODEL_VERSION = Object.freeze({
engine_v4_full_market_period_ot_scope_20261122: ENGINE_PIPELINE_COMPAT_ID
});
const TRACKER_LEARNING_ENABLED = true;
const TRACKER_LEGACY_BUILD_KEYS = [ "tracker_cleanup_v11_soft_live", "tracker_cleanup_v9", "tracker_cleanup_v8", "tracker_cleanup_v7", "tracker_cleanup_v6", "tracker_cleanup_v5", "tracker_cleanup_v4" ];
const ENGINE_LINE_MEMORY_STORAGE = "bb_engine_line_memory_v1";
const ENGINE_LINE_MEMORY_TTL_MS = 14 * 24 * 60 * 60 * 1e3;
function purgeLineMemoryTTL(mem) {
const out = {};
const now = Date.now();
const srcMem = mem && typeof mem === "object" ? mem : {};
Object.keys(srcMem).forEach(function(k) {
const e = srcMem[k];
if (!e) return;
const ts = Number(e.updatedAt || e.ts || 0);
if (!(ts > 0) || now - ts > ENGINE_LINE_MEMORY_TTL_MS) return;
out[k] = e;
});
return out;
}
let g_engineLineMemory = function() {
try {
const stored = JSON.parse(localStorage.getItem(ENGINE_LINE_MEMORY_STORAGE) || "null");
const raw = stored && typeof stored === "object" ? stored : {};
return purgeLineMemoryTTL(raw);
} catch (_e) {
return {};
}
}();
function getTrackerUserKey() {
if (TRACKER_FIXED_USER_KEY && TRACKER_FIXED_USER_KEY.trim()) {
const pinned = TRACKER_FIXED_USER_KEY.trim();
try {
localStorage.setItem(TRACKER_USER_KEY_STORAGE, pinned);
} catch (err) {
engineDebug("TRACKER_USER_KEY_STORAGE save failed", {
error: err?.message || String(err)
});
}
return pinned;
}
return "";
}
function getTrackerLocalStateStableKey() {
const key = getTrackerUserKey();
return key ? TRACKER_LOCAL_STATE_PREFIX + key : null;
}
function getTrackerLocalStateBuildKey(buildKey = APP_BUILD_VERSION) {
const userKey = getTrackerUserKey();
if (!userKey) return null;
return TRACKER_LOCAL_STATE_PREFIX + String(buildKey || "") + "_" + userKey;
}
function getTrackerLocalStateCandidateKeys() {
const keys = [ getTrackerLocalStateStableKey(), getTrackerLocalStateBuildKey(APP_BUILD_VERSION) ];
TRACKER_LEGACY_BUILD_KEYS.forEach(buildKey => {
keys.push(getTrackerLocalStateBuildKey(buildKey));
});
return [ ...new Set(keys.filter(Boolean)) ];
}
