/* PART of index.html. */
function bbGetMarketCalibrationCorrection(league, marketKey, probability) {
const p = Number(probability);
if (!bbStrictFinite(p) || p <= 0 || p >= 1) return {
applied: false,
reason: "invalid_probability"
};
const strength = typeof getTunableParam === "function" ? Number(getTunableParam("marketCalibrationCorrection", league, marketKey)) : 0;
if (!bbStrictFinite(strength) || strength <= 0) return {
applied: false,
reason: "disabled"
};
const _cutMs = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, typeof AppState !== "undefined" ? AppState.context?.data : null) : NaN;
const _asOfActive = Number.isFinite(_cutMs) && _cutMs < Date.now();
try {
const raw = localStorage.getItem("BB_MARKET_CALIB_BINS");
if (!raw) return {
applied: false,
reason: "no_bins"
};
const map = JSON.parse(raw);
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
const mk = String(marketKey || "ft").toLowerCase().trim();
const modelVersion = typeof getCurrentModelVersion === "function" ? String(getCurrentModelVersion() || "legacy") : "legacy";
const entry = map[modelVersion + "|" + lk + ":" + mk] || null;
if (!entry || !Array.isArray(entry.bins) || entry.bins.length !== 10) return {
applied: false,
reason: "no_bins_entry"
};
if (_asOfActive) {
const _ts = bbParseEventTimeMs(entry.ts);
if (!Number.isFinite(_ts) || _ts >= _cutMs) return {
applied: false,
reason: "replay_cutoff"
};
}
if (String(entry.modelVersion || "") !== modelVersion) return {
applied: false,
reason: "model_version_mismatch"
};
const totalN = entry.bins.reduce((s, b) => s + (b && bbStrictFinite(b.n) ? Number(b.n) : 0), 0);
if (totalN < 30) return {
applied: false,
reason: "insufficient_sample"
};
const bi = Math.min(9, Math.max(0, Math.floor(p * 10)));
const b = entry.bins[bi];
if (!b || !bbStrictFinite(b.n) || Number(b.n) < 8 || !bbStrictFinite(b.sp) || !bbStrictFinite(b.so)) return {
applied: false,
reason: "bin_sample_below_floor"
};
const binN = Number(b.n), predicted = Number(b.sp) / binN, observed = Number(b.so) / binN;
const shrink = binN / (binN + 40);
const corrected = p + (observed - predicted) * shrink * strength;
return {
applied: true,
from: p,
to: Math.min(.99, Math.max(.01, corrected)),
binIndex: bi,
binN: binN,
predicted: predicted,
observed: observed,
totalN: totalN,
shrink: shrink
};
} catch (_eBin) {
return {
applied: false,
reason: "error"
};
}
}
function bbApplyMarketCalibrationBin(probability, league, marketKey) {
const c = typeof bbGetMarketCalibrationCorrection === "function" ? bbGetMarketCalibrationCorrection(league, marketKey, probability) : null;
return c && c.applied && bbStrictFinite(c.to) ? c.to : probability;
}
