/* PART of index.html. */
function bbTrackedEvidence(p) {
const src = String(p && p.settlementSource || "").toLowerCase();
const score = String(p && p.actualScore == null ? "" : p.actualScore).trim();
const scoreLike = /^\d+(?:\.\d+)?\s*[-–:]\s*\d+(?:\.\d+)?$/.test(score) ? 1 : 0;
return [ src === "auto-backfill" ? 0 : 1, score ? 1 : 0, scoreLike, safeParseDate(p && p.settledAt) || 0, src === "api" ? 1 : 0, Number(p && p.closingAt) || 0 ];
}
function bbCompareEvidenceArrays(a, b) {
for (let i = 0; i < Math.max(a.length, b.length); i++) {
const x = Number(a[i]) || 0, y = Number(b[i]) || 0;
if (x !== y) return x > y ? 1 : -1;
}
return 0;
}
function bbTrackedFixtureConflict(a, b) {
const ea = String(a && a.eventId || "").trim(), eb = String(b && b.eventId || "").trim();
if (ea && eb && ea !== eb) return true;
const kick = function(p) {
const t = String(p && p.eventDate || "").trim();
if (!(/^(?:19|20)\d{2}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(t) || /^\d{10,13}$/.test(t))) return 0;
return typeof bbParseEventTimeMs === "function" ? Number(bbParseEventTimeMs(t)) || 0 : Date.parse(t) || 0;
};
const ka = kick(a), kb = kick(b);
return ka > 0 && kb > 0 && ka !== kb;
}
function bbTrackedPickCanonical(p) {
return bbStableStringify(p);
}
/* the same content, field by field */
function bbSameContent(a, b) {
if (a === b) return true;
if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return a !== a && b !== b && typeof a === "number" && typeof b === "number";
const ks = Object.keys(a);
if (ks.length !== Object.keys(b).length) return false;
for (let i = 0; i < ks.length; i++) if (!Object.prototype.hasOwnProperty.call(b, ks[i]) || !bbSameContent(a[ks[i]], b[ks[i]])) return false;
return true;
}
function bbTrackedPickBase(a, b) {
if (bbSameContent(a, b)) return a;
return bbTrackedPickCanonical(a) >= bbTrackedPickCanonical(b) ? a : b;
}
function bbTrackedConflictOf(p) {
const c = p && p.settlementConflict;
return c && c.reviewRequired === true && Array.isArray(c.results) && !bbTrackedResultOf(p) ? c : null;
}
function bbTrackedMakeConflict(a, b, results, reason, evidence) {
const base = bbTrackedPickBase(a, b);
return ensureTrackedPickKeys(Object.assign({}, base, {
resultStatus: "pending",
settledAt: null,
settlementSource: null,
settledVersion: null,
actualScore: "",
settlementConflict: {
reviewRequired: true,
reason: reason,
results: Array.from(new Set(results)).sort(),
evidence: evidence || []
}
}));
}
/* Design: A pick that was ever an auto pick stays an auto pick, even when the same prediction is made by hand. */
/* ready: both picks come straight from ensureTrackedPickKeys and are not prepared a second time */
const bbResolveReady = (a, b) => resolveTrackedPick(a, b, true);
function resolveTrackedPick(localPick, serverPick, ready) {
const r = window.bbOnePick ? window.bbOnePick.newer(_bbResolveTrackedPickCore(localPick, serverPick, ready), localPick, serverPick) : _bbResolveTrackedPickCore(localPick, serverPick, ready);
const auto = localPick && localPick.autoPick === true ? localPick : serverPick && serverPick.autoPick === true ? serverPick : null;
if (!auto || !r || typeof r !== "object" || r.autoPick === true) return r;
return Object.assign({}, r, { autoPick: true, autoRunId: r.autoRunId || auto.autoRunId || null, autoCapturedAt: r.autoCapturedAt || auto.autoCapturedAt || null });
}
