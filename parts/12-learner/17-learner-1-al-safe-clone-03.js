/* PART of index.html. Inside installBBAutonomousLearner, piece 1 of 26. */
function bbALBucketFamily(mk) {
const k = String(mk || "").toLowerCase();
if (/^team_/.test(k)) return "team";
if (/^h1_team_/.test(k)) return "h1team";
if (/^q[1-4]$/.test(k)) return "quarter";
if (/^q1_team_/.test(k)) return "qext";
if (k === "hq" || k === "lq") return "qext";
return BB_AL_MARKETS.has(k) ? k : null;
}
function bbALBucket(marketKey) {
return bbALBucketFamily(marketKey);
}
function bbALActiveMultiplier(bucket) {
let stored = bbALNum(g_bbAL.thresholdMultipliers && g_bbAL.thresholdMultipliers[bucket]);
if (stored == null) {
const legacy = [];
if (g_bbAL.thresholdMultipliers) Object.keys(g_bbAL.thresholdMultipliers).forEach(k => {
if (BB_AL_MARKETS.has(k) && bbALBucketFamily(k) === bucket) {
const v = bbALNum(g_bbAL.thresholdMultipliers[k]);
if (v != null) legacy.push(v);
}
});
if (legacy.length) stored = bbALMean(legacy);
}
const hard = bbALNum(BB_AL_HARDCODED_DEFAULTS.thresholdMultipliers && BB_AL_HARDCODED_DEFAULTS.thresholdMultipliers[bucket]);
const v = stored == null ? hard == null ? 1 : hard : stored;
return Math.max(BB_AL_THRESHOLD_MULT_MIN, Math.min(BB_AL_THRESHOLD_MULT_MAX, v));
}
function bbALConfigInventory() {
const out = [];
try {
const reg = typeof TUNABLE_PARAM_REGISTRY === "object" ? TUNABLE_PARAM_REGISTRY : {};
Object.keys(reg).sort().forEach(key => {
const entry = reg[key] || {};
let runtime = entry.value;
try {
if (typeof getTunableParam === "function") runtime = getTunableParam(key, null, null);
} catch (_e) {}
out.push({
key: key,
value: bbALSafeClone(entry.value),
runtime: bbALSafeClone(runtime),
min: entry.min ?? null,
max: entry.max ?? null,
scope: entry.scope || "unknown",
appliesTo: entry.appliesTo || [],
description: entry.description || ""
});
});
} catch (_e) {}
return out;
}
const BB_AL_VAULT_META_DEBOUNCE_MS = 2e4;
const BB_AL_VAULT_BATCH_FLUSH_MS = 45e3;
const BB_AL_VAULT_MAX_PUSH_ROWS = 100;
const BB_AL_VAULT_MAX_PUSH_BYTES = 12e5;
const BB_AL_VAULT_TIMEOUT_MS = 15e3;
const BB_AL_VAULT_SWEEP_MS = 6e5;
let bbALVaultMetaTimer = null;
let bbALVaultBatchTimer = null;
let bbALVaultDeleteTimer = null;
let bbALVaultMetaPending = null;
let bbALVaultBatchQueue = new Set();
let bbALVaultDeleteQueue = [];
let bbALVaultChain = Promise.resolve();
g_bbAL.vault = {
status: "idle",
lastPushAt: null,
lastRestoreAt: null,
lastError: "",
lastRestoredCount: 0
};
function bbALVaultUser() {
try {
if (typeof getTrackerUserKey !== "function") return "";
const u = String(getTrackerUserKey() || "");
return /^[a-zA-Z0-9_-]{8,120}$/.test(u) ? u : "";
} catch (_e) {}
return "";
}
function bbALVaultUrl(sub) {
let base = "";
try {
base = String(typeof BB_WORKER_BASE_URL !== "undefined" && BB_WORKER_BASE_URL || "");
} catch (_e) {}
return base.replace(/\/+$/, "") + "/learn-sync/v1/" + sub;
}
