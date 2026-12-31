/* PART of index.html. Inside canonicalize, piece 2 of 2. */
}).length,
policy: "estimated_rows_are_conservative_proxies_not_settlement_proof"
},
inputIntegrity: {
ok: rows.length === 5,
overallAligned: true,
completeOverall: rows.length,
completeH1: halfRows.length,
completeH2: halfRows.length,
completeQuarters: quarterRows.length,
completeHome: homeRows.length,
completeAway: awayRows.length,
eventIds: pick("eventId"),
overallGameRows: rows,
overallGameRows5: rows,
h1GameRows5: halfRows,
h2GameRows5: halfRows,
qGameRows5: periods === 4 ? quarterRows : [],
sameEventSample: true,
periods: periods,
reason: rows.length === 5 ? (periods === 4 ? quarterRows.length : halfRows.length) === 5 ? "all markets share the same 5 verified event IDs" : "full-game sample verified; period series cover " + (periods === 4 ? quarterRows.length : halfRows.length) + "/5 verified games" : "only " + rows.length + " complete same-event regulation records available"
},
canonicalSampleEventIds: pick("eventId"),
lastGameDate: rows[0] && rows[0].date || ""
});
return output;
}
