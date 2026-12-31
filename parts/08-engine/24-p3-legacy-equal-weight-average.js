/* PART of index.html. */
function bbP3LegacyEqualWeightAverage(series, side, marketKey, contextData, league, recencyWeights = null, scope = "overall", metric = null) {
const raw = Array.isArray(series) ? series.slice(0, 20).map(v => bbStrictFinite(v) ? Number(v) : NaN) : [];
const _rw = typeof bbResolveRecencyWeights === "function" ? bbResolveRecencyWeights(recencyWeights, league, marketKey) : null;
const _wmean = (vals, ws) => typeof bbRecencyWeightedMean === "function" ? bbRecencyWeightedMean(vals, ws || _rw) : bbArithmeticMean(vals);
const root = contextData || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const _blendEligible = (!Array.isArray(_rw) || _rw.every(w => Number(w) === 1));
const _finalMean = vals => _blendEligible && typeof bbL5RecencyBlendMean === "function" ? bbL5RecencyBlendMean(vals.slice(0, 5), league, marketKey) : _wmean(vals);
const sourceIsFetched = isFetchedAuthoritative(side, root, marketKey);
if (sourceIsFetched && series?.__bbP3Eligible !== true) {
if (typeof engineDebug === "function") engineDebug("P3 fetched-series mean refused: series lacks strict cutoff/competition/identity validation", {
side: side,
marketKey: marketKey,
scope: scope,
metric: metric
});
return NaN;
}
let dates = Array.isArray(series?.__bbDates) ? series.__bbDates.slice(0, 20) : null;
if (!dates) {
const sideObj = root?.[side] || {};
const scoped = sideObj?.overall || {};
const mk = String(marketKey || "ft");
const fit = function() {
for (let i = 0; i < arguments.length; i++) {
const d = arguments[i];
if (Array.isArray(d) && d.length === raw.length) return d;
}
return null;
};
const suffix = "5";
const ownBaseDates = scoped[mk + "ScoredDates"], ownAllowedBaseDates = scoped[mk + "AllowedDates"];
const own = [ scoped[mk + "ScoredDates" + suffix], Array.isArray(ownBaseDates) && ownBaseDates.length === raw.length ? ownBaseDates : null ];
const ownAllowed = [ scoped[mk + "AllowedDates" + suffix], Array.isArray(ownAllowedBaseDates) && ownAllowedBaseDates.length === raw.length ? ownAllowedBaseDates : null ];
const ftFallback = scope === "overall" ? sideObj.overall?.ftScoredDates5 : null;
if (String(metric || "").toLowerCase() === "allowed") dates = fit(...ownAllowed, ...own, ftFallback); else dates = fit(...own, ...ownAllowed, ftFallback);
}
if (!dates || !dates.length) dates = getStashedSeriesDates(side, marketKey, metric);
if ((!dates || dates.length !== raw.length) && String(metric || "").toLowerCase() === "allowed") {
const _sd = getStashedSeriesDates(side, marketKey, "scored");
if (Array.isArray(_sd) && _sd.length === raw.length) dates = _sd;
}
let asOf = null;
try {
asOf = typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(null, root) || null : null;
if (!asOf && typeof getCurrentFixtureMeta === "function") {
const m = getCurrentFixtureMeta();
asOf = m && (m.eventDate || m.predictionDate || m.asOf || m.date) || null;
}
} catch (_eAs) {}
const cutoff = asOf ? typeof normalizeAsOfCutoff === "function" ? normalizeAsOfCutoff(asOf) : bbParseEventTimeMs(asOf) : NaN;
if (!sourceIsFetched) {
return _finalMean(raw);
}
if (sourceIsFetched && (!Array.isArray(dates) || dates.length !== raw.length)) {
if (typeof engineDebug === "function") engineDebug("[WARN] date lineage unavailable for " + side + " " + marketKey + " " + scope + (metric ? " " + metric : "") + ": equal per-game arithmetic mean used", {
side: side,
marketKey: marketKey,
scope: scope,
metric: metric,
seriesLen: raw.length,
datesLen: Array.isArray(dates) ? dates.length : 0
});
return _finalMean(raw);
}
if (asOf) {
if (!Number.isFinite(cutoff) || !Array.isArray(dates) || dates.length !== raw.length) return NaN;
const eligible = [], placed = raw.map(() => NaN);
for (let i = 0; i < raw.length; i++) {
const value = raw[i], date = dates[i];
if (!Number.isFinite(value) || !Number.isFinite(bbParseEventTimeMs(date))) continue;
if (bbEventStrictlyBeforeCutoff(date, cutoff)) {
eligible.push(value);
placed[i] = value;
}
}
return _blendEligible ? _finalMean(eligible) : _wmean(placed.slice(0, _rw.length));
}
return _wmean(raw);
}
function getDateAwareOrFallbackAverage(series, side, marketKey, contextData, league, recencyWeights = null, scope = "overall", metric = null) {
const base = bbP3LegacyEqualWeightAverage(series, side, marketKey, contextData, league, recencyWeights, scope, metric);
return base;
}
function stdDev(arr) {
const clean = cleanSeries(arr).slice(0, 20).map(x => x.value);
if (clean.length < 2) return NaN;
const mean = clean.reduce((a, b) => a + b, 0) / clean.length;
const variance = clean.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / (clean.length - 1);
return Math.sqrt(variance);
}
function safeArr(a) {
return a && !a.err ? a : null;
}
function displayLine(val) {
if (val === null || val === undefined || isNaN(val) || !bbStrictFinite(val)) return "NaN";
return Number(Number(val).toFixed(2)).toString();
}
