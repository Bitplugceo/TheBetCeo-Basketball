/* PART of index.html. */
function getMarketECE(league, marketKey) {
const _cutMs = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, typeof AppState !== "undefined" ? AppState.context?.data : null) : NaN;
const _asOfActive = Number.isFinite(_cutMs) && _cutMs < Date.now();
try {
const raw = localStorage.getItem("BB_MARKET_ECE");
if (!raw) return null;
const map = JSON.parse(raw);
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
const mk = String(marketKey || "ft").toLowerCase().trim();
const modelVersion = typeof getCurrentModelVersion === "function" ? String(getCurrentModelVersion() || "legacy") : "legacy";
const entry = map[modelVersion + "|" + lk + ":" + mk] || null;
if (entry && _asOfActive) {
const _ts = bbParseEventTimeMs(entry.ts);
if (!Number.isFinite(_ts) || _ts >= _cutMs) return null;
}
if (entry && String(entry.modelVersion || "") === modelVersion && bbStrictFinite(entry.ece)) {
return {
ece: Number(entry.ece),
n: Number(entry.n) || 0
};
}
} catch (_eECE) {}
return null;
}
/* Design: the grade is the model's own win chance for the pick: A from 65%, B from 58%, C below that. A market whose
   calibration is unproven or poor can hold an A at B; it never pushes a pick down to C. */
function applyD13EceGradeCap(grade, league, marketKey, outMeta = null) {
const e = getMarketECE(league, marketKey);
const meta = outMeta && typeof outMeta === "object" ? outMeta : null;
const eceN = e && bbStrictFinite(e.n) ? Number(e.n) : 0;
const ece = e && bbStrictFinite(e.ece) ? Number(e.ece) : NaN;
const eceValid = !!(e && eceN >= 30 && Number.isFinite(ece) && ece >= 0 && ece <= 1);
const calibrated = eceValid;
const original = String(grade || "").toUpperCase();
let result = original, cap = null;
if (!calibrated) {
cap = "B";
} else if (ece >= .1) {
cap = "B";
}
if (cap === "B" && result === "A") result = "B";
if (meta) {
meta._d13Capped = result !== original;
meta._d13Cap = result !== original ? cap : null;
meta._d13Ece = eceValid ? ece : null;
meta._d13N = eceValid ? eceN : 0;
meta.calibrationStatus = !calibrated ? "PROVISIONAL" : ece >= .15 ? "POOR" : ece >= .1 ? "WARNING" : "VALIDATED";
}
return result;
}
function resolveConfidenceGradeFromWinProbability(winProb, league = "", marketKey = "", outMeta = null) {
if (!Number.isFinite(winProb) || winProb < 0 || winProb > 1) return "NaN";
const meta = outMeta && typeof outMeta === "object" ? outMeta : {};
const model = bbSignalModelParams(league, marketKey);
const fittedN = bbStrictFinite(meta.probabilityFittedN) ? Number(meta.probabilityFittedN) : bbStrictFinite(meta.fittedN) ? Number(meta.fittedN) : Number(model?.n || 0);
meta.probabilityFittedN = fittedN;
const registryValue = (key, fallback) => {
let value = NaN;
try {
value = Number(getParam(key, league, marketKey));
} catch (_paramError) {}
if (!Number.isFinite(value) || value < 0 || value > 1) {
const entry = typeof TUNABLE_PARAM_REGISTRY !== "undefined" ? TUNABLE_PARAM_REGISTRY[key] : null;
const base = entry && entry.value != null ? Number(entry.value) : fallback;
value = Number.isFinite(base) && base >= 0 && base <= 1 ? base : fallback;
}
return value;
};
const threshB = registryValue("gradeCutB", .58);
const threshA = Math.max(threshB, registryValue("gradeCutA", .65));
meta.gradeCutoffs = {
A: threshA,
B: threshB,
C: 0
};
const rawGrade = winProb >= threshA ? "A" : winProb >= threshB ? "B" : "C";
return applyD13EceGradeCap(rawGrade, league, marketKey, meta);
}
