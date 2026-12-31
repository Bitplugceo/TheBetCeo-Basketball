/* PART of index.html. */
function filterEventsAsOf(events, predictionDate) {
if (!Array.isArray(events) || !events.length) return [];
if (predictionDate == null || predictionDate === "") return [];
const cutoff = normalizeAsOfCutoff(predictionDate);
if (!Number.isFinite(cutoff)) {
try {
if (typeof reportSoftFailure === "function") reportSoftFailure("asOf-invalid", String(predictionDate));
var ban = document.getElementById("bbAsOfBanner");
if (!ban) {
ban = document.createElement("div");
ban.id = "bbAsOfBanner";
ban.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99997;background:#8b1a1a;color:#fff;padding:8px 12px;font-weight:800;text-align:center";
ban.textContent = "⚠ Invalid asOf/predictionDate — temporal filter refused (fail closed)";
(document.body || document.documentElement).appendChild(ban);
window.__BB_ASOF_INVALID = true;
}
} catch (_b) {}
return [];
}
/* the date is right again: the warning goes */
if (window.__BB_ASOF_INVALID) { window.__BB_ASOF_INVALID = false; const old = document.getElementById("bbAsOfBanner"); if (old) old.remove(); }
let currentEventId = "";
try {
const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
currentEventId = String(fm && (fm.eventId || fm.id) || "");
} catch (_eCur) {}
return events.filter(function(ev) {
if (ev == null) return false;
if (currentEventId) {
const evId = String(ev.id || ev.eventId || "");
if (evId && evId === currentEventId) return false;
}
if (typeof ev === "number") return bbEventStrictlyBeforeCutoff(ev, cutoff);
const d = [ ev.startTimestamp, ev.eventDate, ev.date, ev.gameDate, ev.playedAt, ev.ts, ev.timestamp ].find(v => v != null && v !== "");
return bbEventStrictlyBeforeCutoff(d, cutoff);
});
}
function resolvePredictionAsOf(explicit, contextData) {
if (explicit != null && explicit !== "") return explicit;
try {
if (contextData) {
const fm = contextData.fixtureMeta || {};
const v = contextData.predictionDate || fm.predictionDate || contextData.asOf || fm.asOf || fm.startTime || fm.tipoff || fm.gameDateTime || fm.eventDate || contextData.eventDate || fm.date || null;
if (v) return v;
}
} catch (_e) {}
try {
if (typeof AppState !== "undefined") {
const m = AppState.meta || AppState.context && AppState.context.meta || {};
if (m.predictionDate || m.asOf || m.eventDate) return m.predictionDate || m.asOf || m.eventDate;
if (AppState.eventDate) return AppState.eventDate;
}
} catch (_e2) {}
return null;
}
function bbTagsForSeries(ctx, arr, dates, marketKey) {
if (!ctx || !Array.isArray(arr) || !arr.length || !Array.isArray(dates) || dates.length !== arr.length) return null;
const rows = bbP3RowsForSeries(ctx, marketKey || "ft");
const tags = rows.length ? rows : Array.isArray(ctx.competitionTags5) && ctx.competitionTags5.length ? ctx.competitionTags5 : ctx.competitionTags;
if (!Array.isArray(tags) || tags.length < arr.length) return null;
const league = (typeof AppState !== "undefined" ? AppState.context?.data?.league || AppState.context?.data?.leagueKey : "") || (typeof bbLast5LeagueKey === "function" ? bbLast5LeagueKey() : "");
const enrich = r => r ? {
eventId: String(r.eventId || r.id || ""),
date: r.date || null,
competitionId: String(r.competitionId || (typeof bbPaceAuditCompetitionIdentity === "function" ? bbPaceAuditCompetitionIdentity(r, league) : "") || ""),
completed: r.completed === true,
seasonId: r.seasonId || r.seasonYear || null,
provider: r.provider || null,
canonicalEventKey: r.canonicalEventKey || r.eventKey || null,
teamId: r.teamId == null ? null : String(r.teamId),
opponentId: r.opponentId == null ? null : String(r.opponentId)
} : null;
const aligned = tags.slice(0, arr.length).map(enrich);
return aligned.every((t, i) => t && t.eventId && t.competitionId && t.teamId && t.opponentId && t.teamId !== t.opponentId && t.completed === true && bbP3SameEventTime(t.date, dates[i])) ? aligned : null;
}
