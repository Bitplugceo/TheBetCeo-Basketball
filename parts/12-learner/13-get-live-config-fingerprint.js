/* PART of index.html. */
function normalizeModelVersion(version) {
return String(version || "legacy").trim() || "legacy";
}
function getCurrentModelVersion() {
return normalizeModelVersion(ENGINE_MODEL_VERSION);
}
function getCurrentPipelineCompatId() {
return ENGINE_PIPELINE_COMPAT_ID;
}
function bbPipelineCompatIdOf(record) {
const stamped = String(record && record.pipelineCompatId || "").trim();
if (stamped) return stamped;
return BB_PIPELINE_COMPAT_BY_MODEL_VERSION[normalizeModelVersion(record && (record.modelVersion || record.engineVersion))] || "";
}
function getLiveConfigFingerprint(league, marketKey = "ft") {
try {
const normalizedLeague = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase().trim();
const mk = String(marketKey || "ft").toLowerCase().trim();
const keys = Object.keys(TUNABLE_PARAM_REGISTRY || {}).sort();
const parts = keys.map(key => {
const value = !(TUNABLE_PARAM_REGISTRY && TUNABLE_PARAM_REGISTRY[key]) ? null : typeof getParam === "function" ? getParam(key, normalizedLeague, mk) : TUNABLE_PARAM_REGISTRY?.[key]?.value;
return key + ":" + (Array.isArray(value) ? value.map(item => String(item)).join(",") : String(value));
});
const gateVol = Number(getMarketVolLimit(normalizedLeague, mk));
parts.push("volatilityLimit:" + (Number.isFinite(gateVol) && gateVol > 0 ? Number(gateVol.toFixed(6)) : "unknown"));
return djb2Hash("league:" + normalizedLeague + "|market:" + mk + "|" + parts.join("|"));
} catch (_e) {
return "unknown";
}
}
function djb2Hash(str) {
let hash = 5381;
const s = String(str == null ? "" : str);
for (let i = 0; i < s.length; i++) {
hash = (hash << 5) + hash + s.charCodeAt(i) >>> 0;
}
return hash.toString(16);
}
function bbCanonicalJson(value) {
if (value === null) return "null";
if (typeof value !== "object") {
const encoded = JSON.stringify(value);
return encoded === undefined ? "null" : encoded;
}
if (Array.isArray(value)) return "[" + value.map(v => v === undefined ? "null" : bbCanonicalJson(v)).join(",") + "]";
return "{" + Object.keys(value).filter(k => value[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + bbCanonicalJson(value[k])).join(",") + "}";
}
function bbCyrb53(str, seed = 0) {
const text = String(str == null ? "" : str);
let h1 = 3735928559 ^ seed, h2 = 1103547991 ^ seed;
for (let i = 0, ch; i < text.length; i++) {
ch = text.charCodeAt(i);
h1 = Math.imul(h1 ^ ch, 2654435761);
h2 = Math.imul(h2 ^ ch, 1597334677);
}
h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
function getFeatureSchemaHash() {
try {
const sampleFeatures = typeof buildConfidenceFeatures === "function" ? buildConfidenceFeatures({}) : {};
const keys = Object.keys(sampleFeatures).sort();
return djb2Hash(keys.join(","));
} catch (e) {
return "unknown";
}
}
