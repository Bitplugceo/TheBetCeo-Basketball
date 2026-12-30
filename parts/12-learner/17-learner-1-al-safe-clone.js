/* PART of index.html. Inside installBBAutonomousLearner, piece 1 of 26. */
(function installBBAutonomousLearner() {
"use strict";
if (window.__bbAutonomousLearnerInstalled) return;
window.__bbAutonomousLearnerInstalled = true;
let BB_AL_HARDCODED_DEFAULTS = {
thresholdMultipliers: {},
projectionModels: {}
};
const BB_AL_DB_NAME = "BB_AUTONOMOUS_LEARNER_DB_V1";
/* no number = the one the phone already has; it goes up only to make a missing list */
let BB_AL_DB_VERSION;
function bbALStores(db) {
if (!db.objectStoreNames.contains("batches")) {
const store = db.createObjectStore("batches", {
keyPath: "id"
});
store.createIndex("eventId", "eventId", {
unique: false
});
store.createIndex("capturedAtMs", "capturedAtMs", {
unique: false
});
}
if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", {
keyPath: "key"
});
}
const BB_AL_SCHEMA_VERSION = 1;
const BB_AL_MAX_VISIBLE_ROWS = 40;
const BB_AL_MAX_CHANGE_LOG = 300;
const BB_AL_MIN_NEW_SETTLED = 12;
const BB_AL_MIN_THRESHOLD_EVENTS = 120;
const BB_AL_THRESHOLD_MULT_MIN = .8;
const BB_AL_THRESHOLD_MULT_MAX = 1.2;
const BB_AL_MARKETS = new Set([ "ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b", "hq", "lq", "winner", "handicap" ]);
const BB_AL_TOTAL_MARKETS = new Set([ "ft", "h1", "h2", "hq", "lq", "q1", "q2", "q3", "q4" ]);
const BB_AL_TEAM_MARKETS = new Set([ "team_a", "team_b", "h1_team_a", "h1_team_b", "q1_team_a", "q1_team_b" ]);
const BB_AL_SETTLE_ONLY_MARKETS = new Set([ "w_ou" ].concat(MoreMarkets.LIST.map(d => d.k)));
let bbALDB = null;
let bbALInitPromise = null;
let bbALInitGen = 0;
let bbALPendingWrites = [];
let bbALLastTrainingTimer = null;
let bbALTrainingBusy = false;
let bbALTrainingRerunRequested = false, bbALTrainingRerunForce = false, bbALTrainingNextForce = false;
let bbALWriteChain = Promise.resolve();
let bbALPutQueue = [], bbALPutScheduled = false;
let bbALFallbackBatchWriteTimer = null;
let bbALFallbackWriteRetries = 0;
let bbALFallbackBatchWriteQueue = new Map;
let bbALFallbackBatchWriteResolvers = [];
let bbALMarketRowsCache = null;
let bbALSettledGateIndexCache = null;
let bbALForecastErrorRowsCache = new Map;
let bbALForecastErrorProfileCache = new Map;
let bbALTrainingRowsCache = new Map;
let bbALThresholdEventsCache = new Map;
let bbALInsightsCache = null;
let bbALSizeEstimateDirty = true;
let bbALApproxBytesById = new Map;
const g_bbAL = {
schemaVersion: BB_AL_SCHEMA_VERSION,
mode: "GUARD",
dbStatus: "opening",
researchOverrides: {},
fallbackWarning: "",
thresholdMultipliers: Object.assign({}, BB_AL_HARDCODED_DEFAULTS.thresholdMultipliers || {}),
models: Object.assign({}, BB_AL_HARDCODED_DEFAULTS.projectionModels || {}),
changes: [],
canaries: [],
lastTrainingAt: null,
lastTrainingBatchCount: 0,
lastTrainingSettledKeys: 0,
lastTrainingSummary: {},
lastNotice: "Booting autonomous ledger",
batches: [],
storageBytesEstimate: 0,
legacyTrackerImported: 0,
legacyShadowImported: 0,
legacyMigrationStatus: "NOT STARTED",
legacyTrackerScanned: false,
legacyShadowScanned: false
};
try {
window.__bbALState = g_bbAL;
} catch (_eALState) {}
function bbALNowIso() {
return (new Date).toISOString();
}
function bbALYieldToBrowser() {
return new Promise(resolve => setTimeout(resolve, 12));
}
function bbALInvalidateCaches(includeRows) {
if (includeRows !== false) {
bbALMarketRowsCache = null;
bbALSettledGateIndexCache = null;
bbALForecastErrorRowsCache.clear();
bbALForecastErrorProfileCache.clear();
bbALTrainingRowsCache.clear();
bbALThresholdEventsCache.clear();
}
bbALInsightsCache = null;
}
function bbALMarkSizeEstimateDirty() {
bbALSizeEstimateDirty = true;
}
function bbALNum(v) {
return typeof v === "number" ? (Number.isFinite(v) ? v : null) : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null;
}
function bbALDateMs(v) {
    if (v == null || v === "" || typeof v === "boolean") return null;
    if (typeof v === "string" && /^\d{9,13}(\.\d+)?$/.test(v.trim())) v = Number(v); /* a time that was stored as text */
if (typeof v === "number" && Number.isFinite(v)) return v < 1e12 ? v * 1e3 : v;
const n = Date.parse(String(v));
return Number.isFinite(n) ? n : null;
}
function bbALNormalizeName(v) {
let s = String(v || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u00f8/g, "o").replace(/\u00e6/g, "ae").replace(/\u0142/g, "l").replace(/\u0111/g, "d").replace(/\u00df/g, "ss");
try {
if (typeof normalizeTeamName === "function") s = String(normalizeTeamName(s) || s).toLowerCase();
} catch (_e) {}
return s.replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
}
function bbALEscape(v) {
return String(v == null ? "" : v).replace(/[&<>"']/g, function(c) {
return {
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;",
"'": "&#39;"
}[c];
});
}
function bbALSafeClone(value, depth, limits) {
const d = depth == null ? 0 : depth;
const cap = limits || {
nodes: 0,
maxNodes: 1500
};
cap.nodes++;
if (cap.nodes > cap.maxNodes || d > 5) return "[truncated]";
if (value == null || typeof value === "boolean") return value;
if (typeof value === "number") return Number.isFinite(value) ? value : null;
if (typeof value === "string") return value.length > 500 ? value.slice(0, 500) + "…" : value;
if (typeof value === "function" || typeof value === "undefined") return undefined;
if (Array.isArray(value)) return value.slice(0, 60).map(x => bbALSafeClone(x, d + 1, cap));
if (typeof value === "object") {
const out = {};
let count = 0;
for (const k of Object.keys(value)) {
if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
if (++count > 160) {
out.__truncatedKeys = true;
break;
}
const cloned = bbALSafeClone(value[k], d + 1, cap);
if (cloned !== undefined) out[k] = cloned;
}
return out;
}
return String(value);
}
function bbALCanonicalJson(obj) {
const open = new Set, walk = v => {
if (v && typeof v.toJSON === "function") v = v.toJSON();
if (v == null || typeof v !== "object") return typeof v === "bigint" ? JSON.stringify(String(v)) : JSON.stringify(v);
if (open.has(v)) return '"[circle]"';
open.add(v);
const out = Array.isArray(v) ? "[" + v.map(x => walk(x) ?? "null").join(",") + "]" : "{" + Object.keys(v).sort().map(k => [ k, walk(v[k]) ]).filter(p => p[1] !== undefined).map(p => JSON.stringify(p[0]) + ":" + p[1]).join(",") + "}";
open.delete(v);
return out;
};
return walk(obj);
}
function bbALHash(s) {
let h = 2166136261;
const t = String(s || "");
for (let i = 0; i < t.length; i++) {
h ^= t.charCodeAt(i);
h = Math.imul(h, 16777619);
}
return (h >>> 0).toString(36);
}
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
