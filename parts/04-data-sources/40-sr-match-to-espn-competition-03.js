/* PART of index.html. */
out.push({
value: raw
});
return;
}
return;
}
out.push({
value: raw
});
});
return out;
};
const side = k => {
const t = m.teams[k];
return {
homeAway: k,
id: String(t.uid || t._id || ""),
score: _srScore(k) != null ? String(_srScore(k)) : null,
team: {
id: String(t.uid || t._id || ""),
displayName: t.mediumname || t.name || "",
shortDisplayName: t.name || ""
},
linescores: ls(k)
};
};
return {
id: String(m._id),
status: {
displayClock: half ? "HALF" : clock,
period: ended ? Math.max(period, nper) : period,
type: {
completed: ended,
state: ended ? "post" : live ? "in" : "pre",
name: notPlayed ? _srCancelled ? "STATUS_CANCELED" : "STATUS_POSTPONED" : ended ? "STATUS_FINAL" : half ? "STATUS_HALFTIME" : live ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED",
description: notPlayed ? _srCancelled ? "Canceled" : "Postponed" : ended ? "Final" : half ? "Halftime" : live ? sname : "Scheduled",
shortDetail: sname
}
},
competitors: [ side("home"), side("away") ]
};
}
/* END LOCKED INPUT */
/* a finished game whose own page has the score but no quarters (seen on 27 December 2026 after an overtime): the match card has them. Only the same game with the same score counts */
const srHasPeriods = m => [ "p1", "p2" ].every(k => { const p = m && m.periods && m.periods[k]; return !!p && bbStrictFinite(p.home) && bbStrictFinite(p.away); });
