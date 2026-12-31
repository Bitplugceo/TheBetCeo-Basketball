/* PART of index.html. */
function getConfidenceModelProvenance(league, marketKey = "ft") {
const model = bbSignalModelParams(league, marketKey);
const fittedN = bbStrictFinite(model?.n) ? Number(model.n) : 0;
const e = getMarketECE(league, marketKey);
const eceN = e && bbStrictFinite(e.n) ? Number(e.n) : 0;
const ece = e && bbStrictFinite(e.ece) ? Number(e.ece) : NaN;
const calibrated = eceN >= 30 && Number.isFinite(ece) && ece >= 0 && ece <= 1;
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "global").toLowerCase();
return {
modelType: "bb_signal_probability",
fallbackReason: calibrated ? null : "market_ece_calibration_not_validated",
settledResults: fittedN,
requiredResults: 30,
parameterFitMinimum: BB_SIGNAL_MIN_FIT_EVENTS,
calibrationSettledResults: eceN,
calibrationECE: Number.isFinite(ece) ? ece : null,
calibrationStatus: !calibrated ? "PROVISIONAL" : ece >= .15 ? "POOR" : ece >= .1 ? "WARNING" : "VALIDATED",
resolvedScope: (lk || "global") + "|" + bbSignalBucket(marketKey),
probabilitySource: model?.source || "league-scaled default",
modelVersion: typeof getCurrentModelVersion === "function" ? getCurrentModelVersion() : null,
calibrationVersion: null
};
}
function bbClearServedConfidence(params) {
try {
const mk = params && params.marketKey ? String(params.marketKey).trim().toLowerCase() : "";
if (mk && typeof window !== "undefined" && window.__BB_CONFIDENCE_SERVING) delete window.__BB_CONFIDENCE_SERVING[mk];
} catch (_e) {}
}
function getConfidenceGrade(params) {
return _bbGetConfidenceGradeRaw(params);
}
function _bbGetConfidenceGradeRaw(params) {
bbClearServedConfidence(params);
const {pick: pick, line: line, edge: edge, volatility: volatility, volLimit: volLimit, league: league = ""} = params || {};
const _mkForProbability = String(params?.marketKey || "ft").toLowerCase();
const _isMarginMarket = /^(winner|handicap)$/.test(_mkForProbability);
if (!pick || pick === "NO PLAY" || !_isMarginMarket && (!bbStrictFinite(line) || line <= 0) || !bbStrictFinite(edge)) {
return "NaN";
}
const edgePct = _isMarginMarket ? Math.abs(Number(edge)) : Math.abs(edge / line);
const volRatio = bbStrictFinite(volatility) && bbStrictFinite(volLimit) && Number(volLimit) > 0 ? Number(volatility) / Number(volLimit) : null;
const _pickSide = typeof getPickSideFromText === "function" ? getPickSideFromText(pick) : "";
if (!(_isMarginMarket ? [ "home", "away" ] : [ "over", "under" ]).includes(_pickSide)) return "NaN";
const _selectedEdge = selectedSideEdgeForProbability(edge, _pickSide);
const _outcome = bbSignalOutcomeProbabilities(_selectedEdge, league, _mkForProbability, _isMarginMarket && _mkForProbability !== "handicap" ? null : line, _pickSide);
