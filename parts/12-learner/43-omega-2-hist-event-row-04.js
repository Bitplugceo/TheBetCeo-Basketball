/* PART of index.html. Inside installBBOmega, piece 2 of 19. */
const row = {
t: Math.floor(Number(ev.eventDateMs) / 1e3),
ut: ev.league,
h: homeId,
a: awayId,
hr: h,
ar: aw,
eventId: String(ev.eventId),
competitionId: c.id == null ? null : String(c.id),
competitionName: c.name || null,
seasonId: c.seasonId == null ? null : String(c.seasonId),
sourceProvenance: "verified-pregame-ledger",
sourceBatches: (ev.sourceBatchIds || []).slice(-20),
roleA: roleA || "unknown",
homeKnown: homeKnown,
h1h: h1.h,
h1a: h1.a,
h2h: h2.h,
h2a: h2.a,
q1h: q[0].h,
q1a: q[0].a,
q2h: q[1].h,
q2a: q[1].a,
q3h: q[2].h,
q3a: q[2].a,
q4h: q[3].h,
q4a: q[3].a,
teamScores: {
[teamAId]: {
ft: [ scoreA, scoreB ],
h1: h1A == null ? null : [ h1A, h1B ],
h2: h2A == null ? null : [ h2A, h2B ],
q1: qA[0] == null ? null : [ qA[0], qB[0] ],
q2: qA[1] == null ? null : [ qA[1], qB[1] ],
q3: qA[2] == null ? null : [ qA[2], qB[2] ],
q4: qA[3] == null ? null : [ qA[3], qB[3] ]
},
[teamBId]: {
ft: [ scoreB, scoreA ],
h1: h1A == null ? null : [ h1B, h1A ],
h2: h2A == null ? null : [ h2B, h2A ],
q1: qA[0] == null ? null : [ qB[0], qA[0] ],
q2: qA[1] == null ? null : [ qB[1], qA[1] ],
q3: qA[2] == null ? null : [ qB[2], qA[2] ],
q4: qA[3] == null ? null : [ qB[3], qA[3] ]
}
},
hp: (aIsHome ? fp.a : fp.b).slice(),
ap: (aIsHome ? fp.b : fp.a).slice(),
rp: rp,
fr: false,
ot: fp.a.length > need,
src: scoreSource,
eventIdentityVerified: true,
finalScoreVerified: true,
periodDataStatus: [ h1.h != null ? "H1" : "H1_MISSING", h2.h != null ? "H2" : "H2_MISSING" ].concat(q.map((x, i) => x.h != null ? "Q" + (i + 1) : "Q" + (i + 1) + "_MISSING"))
};
if (!Number.isFinite(row.t) || row.t <= 0) return {
row: null,
reason: "INVALID_EVENT_DATE"
};
return {
row: row,
reason: null
};
}
