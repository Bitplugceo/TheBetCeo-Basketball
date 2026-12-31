/* PART of index.html. Inside fetchScheduleCore, piece 5 of 6. */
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
