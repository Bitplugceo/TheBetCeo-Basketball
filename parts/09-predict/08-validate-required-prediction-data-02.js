/* PART of index.html. */
function validateRequiredPredictionData(league, marketKey, parsed, contextData = null) {
const root = contextData || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const mk = String(marketKey || "ft").toLowerCase();
const minRequired = Number(BB_PROTECTED_EDGE_POLICY.recentForm.minValid);
const getSeries = (side, allowed) => {
try {
if (allowed) return getManualAllowedSeries(side, mk, parsed, root);
if (mk === "ft") return typeof resolveFtSeries === "function" ? resolveFtSeries(side, root, {
limit: 5,
manual: parsed?.[side === "A" ? "aFTScored" : "bFTScored"]
}) : getOverallSeries(side, 5, root, parsed?.[side === "A" ? "aFTScored" : "bFTScored"]);
return getManualSeries(side, mk, parsed, root);
} catch (_seriesErr) {
if (typeof engineDebug === "function") engineDebug("Required prediction input series resolution failed", {
league: league,
marketKey: mk,
side: side,
allowed: allowed,
error: String(_seriesErr && _seriesErr.message || _seriesErr)
});
return [];
}
};
const counts = {
aScored: finiteCount(getSeries("A", false)),
bScored: finiteCount(getSeries("B", false)),
aAllowed: finiteCount(getSeries("A", true)),
bAllowed: finiteCount(getSeries("B", true))
};
const ok = Object.values(counts).every(n => n >= minRequired);
const missing = [ [ "aScored", "Team A scored history" ], [ "aAllowed", "Team A allowed history" ], [ "bScored", "Team B scored history" ], [ "bAllowed", "Team B allowed history" ] ].filter(([k]) => !(counts[k] >= minRequired)).map(([k, name]) => name + " " + (counts[k] || 0) + " of " + minRequired);
return {
ok: ok,
missing: missing,
marketKey: mk,
minRequired: minRequired,
counts: counts,
reason: ok ? null : "required_full_statistics_unavailable: " + missing.join(", ")
};
}
function sanitizePredictionResult(result, marketKey = "ft", reason = "non_finite_prediction") {
if (!result || typeof result !== "object") return noPlayProjectionResult(marketKey, reason);
const projectionKeys = [ "projection", "proj", "ftProj", "projAFT", "projBFT", "h1Proj", "projA1H", "projB1H" ];
const lineDependentKeys = [ "edge", "ftEdge", "h1Edge", "aEdge", "bEdge", "h1aEdge", "h1bEdge", "marginEdge", "confidence", "winProbability" ];
const badProjection = projectionKeys.some(k => result[k] != null && result[k] !== "" && (!bbStrictFinite(result[k]) || Number(result[k]) < 0));
const badLineDependent = lineDependentKeys.some(k => typeof result[k] === "number" && !Number.isNaN(result[k]) && !Number.isFinite(result[k])) || bbStrictFinite(result.winProbability) && (Number(result.winProbability) < 0 || Number(result.winProbability) > 1);
const noPoints = projectionKeys.some(k => bbStrictFinite(result[k]) && Number(result[k]) === 0);
if (badProjection || badLineDependent || noPoints) return noPlayProjectionResult(marketKey, reason);
return result;
}
function noPlayProjectionResult(marketKey, reason = "required_full_statistics_unavailable") {
const mk = String(marketKey || "ft").toLowerCase();
const out = {
pick: "NO PLAY",
status: "NO PLAY",
noPlay: true,
noPlayReason: reason,
marketKey: mk,
confidence: null
};
[ "proj", "edge", "ftProj", "ftEdge", "projAFT", "projBFT", "h1Proj", "h1Edge", "projA1H", "projB1H" ].forEach(k => {
out[k] = null;
});
return out;
}
function validateAdvancedObservationAlignment(ctx, marketKey, sideLabel, contextRoot) {
const series = getPeriodAdvancedSeries(ctx, marketKey, contextRoot);
const eventKeys = Array.isArray(series.eventKeys) ? series.eventKeys : series.eventIds;
const n = Math.min(series.ortg.length, series.drtg.length, series.pace.length, series.eventIds.length, series.dates.length, eventKeys.length);
const sound = n >= 5 && series.eventIds.slice(0, n).every((_x, i) => [ series.ortg[i], series.drtg[i], series.pace[i] ].every(v => Number.isFinite(v) && v > 0) && Number.isFinite(Date.parse(series.dates[i])));
const aligned = sound && n >= 5 && series.ortg.length === series.drtg.length && series.drtg.length === series.pace.length && series.pace.length === series.eventIds.length && series.eventIds.length === series.dates.length && series.eventIds.length === eventKeys.length && new Set(eventKeys).size === eventKeys.length;
return {
ok: aligned,
reason: aligned ? "Verified pregame advanced observations are aligned." : series.reason || String(sideLabel || "Team") + ": fewer than five aligned advanced observations.",
datesChecked: sound,
series: series,
count: n
};
}
function bbPaceAuditPeriodDurationMinutes(league, marketKey) {
const mk = String(marketKey || "ft").toLowerCase();
const regulationMinutes = typeof getLeagueRegulationMinutes === "function" ? getLeagueRegulationMinutes(league) : NaN;
if (!Number.isFinite(regulationMinutes) || regulationMinutes <= 0) return NaN;
if (mk === "ft") return regulationMinutes;
const periods = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(league)) : NaN;
if (mk === "h1" || mk === "h2") return periods === 2 || periods === 4 ? regulationMinutes / 2 : NaN;
if (/^q[1-4]$/.test(mk)) return periods === 4 ? regulationMinutes / 4 : NaN;
return NaN;
}
