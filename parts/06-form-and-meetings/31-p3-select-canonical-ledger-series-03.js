/* PART of index.html. */
function bbP3HistoryProviderAllowed(provider, inputSource) {
const p = String(provider || "").trim().toLowerCase();
const source = String(inputSource || "").trim().toLowerCase();
if (p === "sofascore") return source === "sofascore";
return [ "espn", "sportradar", "kbl", "euroleague", "ncaa-api" ].includes(p);
}
/* LOCKED INPUT getFetchedSeries: owner order, do not change. */
function getFetchedSeries(side, scope, marketKey, metric, contextData = null, limit = 5) {
const root = contextData || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const ctx = root?.[side]?.[scope];
if (!ctx) return [];
const suffix = metric === "allowed" ? "Allowed" : "Scored";
const candidates = [ "5" ];
let arr = null, dates = null;
for (const horizon of candidates) {
const candidate = ctx?.[marketKey + suffix + horizon];
const candidateDates = ctx?.[marketKey + suffix + "Dates" + horizon] || (metric === "allowed" ? ctx?.[marketKey + "ScoredDates" + horizon] : null);
if (Array.isArray(candidate) && candidate.length && Array.isArray(candidateDates) && candidateDates.length === candidate.length) {
arr = candidate;
dates = candidateDates;
break;
}
}
if (!Array.isArray(arr)) arr = metric === "allowed" ? ctx?.[marketKey + "Allowed"] : ctx?.[marketKey + "Scored"] || ctx?.scored5 || ctx?.scored;
if (!Array.isArray(dates)) dates = ctx?.[marketKey + (metric === "allowed" ? "AllowedDates" : "ScoredDates")] || (metric === "scored" ? ctx?.scoredDates : null);
if (!Array.isArray(arr) || !arr.length || !Array.isArray(dates) || dates.length !== arr.length) {
const fallback = bbP3SelectCanonicalLedgerSeries(side, ctx, root, marketKey, metric, 10);
return fallback.length ? fallback : [];
}
const values = arr.slice(0, 5), dateValues = dates.slice(0, 5), tags = bbTagsForSeries(ctx, values, dateValues, marketKey);
let out = bbP3SelectValidatedHistory(values, dateValues, tags, root, 5, marketKey, bbP3ResolveTeamId(root, side), bbP3ResolveCompetitionId(root, side));
if (!out.length) {
const ledger = bbP3SelectCanonicalLedgerSeries(side, ctx, root, marketKey, metric, 10);
if (ledger.length) out = ledger;
}
if (!out.length && typeof engineDebug === "function") engineDebug("P3 fetched history refused: L5 cutoff, exact competition, completed-event identity or aligned source metadata missing", {
side: side,
scope: scope,
marketKey: marketKey,
metric: metric,
values: values.length,
dates: dateValues.length
});
return out;
}
/* END LOCKED INPUT */
function getManualSeries(side, marketKey, parsed, contextRoot = null, _league = null, limit = 5) {
return getManualSeries_RAW(side, marketKey, parsed, contextRoot, limit);
}
function getManualAllowedSeries(side, marketKey, parsed, contextRoot = null, _league = null, limit = 5) {
return getManualAllowedSeries_RAW(side, marketKey, parsed, contextRoot, limit);
}
function bbCleanManualSeries(a) {
const v = (Array.isArray(a) ? a : []).slice(0, 5);
return v.every(x => bbStrictFinite(x) && Number.isInteger(Number(x)) && Number(x) >= 0 && Number(x) <= 300) ? v.map(Number) : [];
}
function getManualSeries_RAW(side, marketKey, parsed, contextRoot = null, limit = 5) {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
if (isFetchedAuthoritative(side, root, marketKey)) return getFetchedSeries(side, "overall", marketKey, "scored", root, 5);
const prefix = side === "A" ? "a" : "b", marketIds = {
ft: "FT",
h1: "1H",
h2: "2H",
q1: "Q1",
q2: "Q2",
q3: "Q3",
q4: "Q4"
};
const key = prefix + (marketIds[String(marketKey || "ft").toLowerCase()] || "FT") + "Scored";
const manual = Array.isArray(parsed?.[key]) ? parsed[key] : null;
if (manual) {
const out = bbCleanManualSeries(manual);
out.__bbManualSource = true;
return out;
}
const ctx = root?.[side] || {};
if (marketKey === "ft") return (ctx.manualFTScored || ctx.overall?.ftScored5 || []).filter(bbStrictFinite).slice(0, 5).map(Number);
if (marketKey === "h1") return (ctx.h1Scored || ctx.overall?.h1Scored5 || []).filter(bbStrictFinite).slice(0, 5).map(Number);
return [];
}
