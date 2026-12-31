/* PART of index.html. */
function stashSeriesDates(side, marketKey, dates, metric) {
if (!Array.isArray(dates) || !dates.length) return;
const _k = typeof _seriesDateCacheKey === "function" ? _seriesDateCacheKey(side, marketKey, metric || "scored") : side + "_" + marketKey + "_" + (metric || "scored");
window.__seriesDateCache[_k] = dates;
}
function _seriesDateCacheKey(side, marketKey, metric) {
let league = "", team = "", eventId = "";
try {
const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
league = String(fm && fm.league || typeof AppState !== "undefined" && AppState.context && AppState.context.data && AppState.context.data.league || "");
eventId = String(fm && (fm.eventId || fm.id) || "");
team = String(side || "");
if (fm) team = String(side === "B" ? fm.teamBId || fm.awayId || "B" : fm.teamAId || fm.homeId || "A");
} catch (_e) {}
return [ league, team, eventId, marketKey, metric || "scored" ].join("|");
}
function getStashedSeriesDates(side, marketKey, metric) {
const _k = _seriesDateCacheKey(side, marketKey, metric);
return window.__seriesDateCache[_k] || null;
}
function ssSofaEventBody(input) {
let ev = input && typeof input === "object" ? input : null;
for (let i = 0; i < 5 && ev; i++) {
let next = null;
if (ev.event && typeof ev.event === "object") next = ev.event; else if (ev.data && ev.data.event && typeof ev.data.event === "object") next = ev.data.event; else if (ev.result && ev.result.event && typeof ev.result.event === "object") next = ev.result.event;
if (!next || next === ev) break;
ev = next;
}
return ev || {};
}
function ssSofaNormalizeTeam(input) {
if (!input || typeof input !== "object") return input || null;
return Object.assign({}, input, {
id: input.id ?? input.teamId ?? input.teamID ?? input.team_id ?? null,
name: input.name ?? input.teamName ?? input.team_name ?? input.full_name ?? input.shortName ?? input.short_name ?? "",
shortName: input.shortName ?? input.short_name ?? input.abbreviation ?? input.abbr ?? "",
slug: input.slug ?? input.teamSlug ?? input.team_slug ?? ""
});
}
function ssSofaNormalizeScore(input) {
if (input == null) return null;
if (typeof input !== "object") {
const n = Number(input);
return Number.isFinite(n) ? {
current: n,
display: n
} : null;
}
const out = Object.assign({}, input);
const aliases = {
current: [ "current", "score", "points", "total", "value" ],
display: [ "display", "displayScore", "display_score" ],
normaltime: [ "normaltime", "normalTime", "normal_time", "regulation", "regulation_score" ],
overtime: [ "overtime", "overTime", "over_time", "ot" ],
period1: [ "period1", "period_1", "period_1_score", "q1", "quarter1", "quarter_1", "firstHalfPeriod1" ],
period2: [ "period2", "period_2", "period_2_score", "q2", "quarter2", "quarter_2", "firstHalfPeriod2" ],
period3: [ "period3", "period_3", "period_3_score", "q3", "quarter3", "quarter_3" ],
period4: [ "period4", "period_4", "period_4_score", "q4", "quarter4", "quarter_4" ]
};
Object.keys(aliases).forEach(key => {
if (out[key] != null) return;
const found = aliases[key].find(name => input[name] != null);
if (found) out[key] = input[found];
});
return out;
}
