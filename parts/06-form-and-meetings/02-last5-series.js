/* PART of index.html. */
function bbLast5TeamTotalSeries(mk, limit) {
try {
const cut = bbLast5CutoffMs();
if (!Number.isFinite(cut)) return {
A: [],
B: [],
reason: bbLast5PrerequisiteReason(mk) || "FIXTURE_SERIES_UNAVAILABLE"
};
const ar = bbLast5RegulationRows(null, "A", cut, limit, true), br = bbLast5RegulationRows(null, "B", cut, limit, true);
const rows = function(rr, field) {
return rr.map(function(x) {
return {
fixtureId: x.fixtureId,
timestamp: x.timestamp,
value: x[field]
};
});
};
if (mk === "team_a") return {
A: rows(ar, "own"),
B: rows(br, "opp")
};
return {
A: rows(ar, "opp"),
B: rows(br, "own")
};
} catch (_teamTotalSeriesError) {
return {
A: [],
B: [],
reason: "FIXTURE_SERIES_UNAVAILABLE"
};
}
}
function bbLast5Series(mk, limit) {
if (mk === "ft") {
const S = bbLast5FtSeries(limit);
if (!S.A || !S.B) S.reason = bbLast5PrerequisiteReason(mk) || "FIXTURE_SERIES_UNAVAILABLE";
return S;
}
if (mk === "team_a" || mk === "team_b") {
const S = bbLast5TeamTotalSeries(mk, limit);
if (!S.A || !S.B) S.reason = bbLast5PrerequisiteReason(mk) || "FIXTURE_SERIES_UNAVAILABLE";
return S;
}
if (mk === "h1" || mk === "h2" || mk === "h1_team_a" || mk === "h1_team_b" || /^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk) || mk === "hq" || mk === "lq") {
const S = bbLast5FixtureSeries(mk, limit);
if (S && S.A && S.B && (mk === "h1_team_a" || mk === "h1_team_b")) {
const cut = bbLast5CutoffMs();
if (Number.isFinite(cut)) {
const teamA = bbLast5LastOwnHalfRows("A", cut, limit), teamB = bbLast5LastOwnHalfRows("B", cut, limit);
if (teamA && teamB) {
S.A = mk === "h1_team_a" ? teamA.own : teamA.allowed;
S.B = mk === "h1_team_a" ? teamB.allowed : teamB.own;
}
}
}
if (!S.A || !S.B) S.reason = bbLast5PrerequisiteReason(mk) || "FIXTURE_SERIES_UNAVAILABLE";
return S;
}
return null;
}
