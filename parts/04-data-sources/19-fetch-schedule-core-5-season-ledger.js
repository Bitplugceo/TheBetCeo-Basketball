/* PART of index.html. Inside fetchScheduleCore, piece 5 of 6. */
const _seasonLedger = function() {
const out = {
complete: false,
activeSeasonId: null,
rows: [],
reason: "",
completedEvents: 0,
rowCount: 0
};
try {
if (_bbSeasonScope != null) {
out.reason = "season_type_scoped_pool";
return out;
}
if (qSummaryErrors !== 0 || _seasonBackfill.errors !== 0) {
out.reason = "summary_errors_present";
return out;
}
if (_seasonBackfill.skipped === "aborted" || _seasonBackfill.skipped === "backfill_error") {
out.reason = "backfill_" + _seasonBackfill.skipped;
return out;
}
if (Number(_diag.failed) > 0) {
out.reason = "schedule_fetch_failed";
return out;
}
if (Number(_diag.unverifiedCompetition) > 0) {
out.reason = "unverified_competition_events_excluded";
return out;
}
if (!Array.isArray(chosen) || !chosen.length) {
out.reason = "no_completed_events";
return out;
}
if (chosen.some(function(g) {
return !g || !String(g.seasonId || "").trim();
})) {
out.reason = "events_without_season_id";
return out;
}
let newest = null, newestMs = -Infinity;
chosen.forEach(function(g) {
const t = Date.parse(String(g.date || ""));
if (Number.isFinite(t) && t > newestMs) {
newestMs = t;
newest = g;
}
});
const sid = newest ? String(newest.seasonId).trim() : "";
if (!sid) {
out.reason = "active_season_unknown";
return out;
}
out.activeSeasonId = sid;
const seasonRefs = chosen.filter(function(g) {
return String(g.seasonId).trim() === sid;
});
out.completedEvents = seasonRefs.length;
const examined = new Set(_summaryDiagnostics.map(function(e) {
return String(e.eventId || "");
}));
_seasonBackfill.extra.forEach(function(x) {
examined.add(String(x.ref.id));
});
if (seasonRefs.some(function(g) {
return !examined.has(String(g.id));
})) {
out.reason = "season_events_not_all_examined";
return out;
}
const byEvent = new Map;
_allSummaries.concat(_seasonBackfill.extra.map(function(x) {
return x.game;
})).forEach(function(g) {
if (g && _isCompleteGame(g) && String(g.seasonId || "").trim() === sid) byEvent.set(String(g.eventId || ""), g);
});
if (seasonRefs.some(function(g) {
return !byEvent.has(String(g.id));
})) {
out.reason = "season_events_without_valid_row";
return out;
}
const rows = seasonRefs.map(function(ref) {
const g = byEvent.get(String(ref.id));
return {
eventId: String(g.eventId || ""),
date: g.date || null,
competitionId: g.competitionId || null,
competitionName: g.competitionName || "",
seasonId: sid,
seasonScopeVerified: true,
teamId: String(g.teamId || ""),
opponentId: String(g.opponentId || ""),
completed: g.completed === true,
provider: g.provider || "",
paceAudit: g.paceAudit || null,
myFT: g.ms,
oppFT: g.os
};
});
out.rowCount = rows.length;
if (out.rowCount !== out.completedEvents || out.rowCount === 0) {
out.reason = "row_count_does_not_match_completed_event_count";
return out;
}
out.rows = rows;
out.complete = true;
out.reason = "complete";
} catch (_eSeasonLedger) {
out.complete = false;
out.rows = [];
out.reason = "season_ledger_error";
}
return out;
}();
