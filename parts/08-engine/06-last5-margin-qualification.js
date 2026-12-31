/* PART of index.html. */
function bbLast5MarginQualification(series, line, team, h2h) {
const rows = Array.isArray(series) ? series : [];
const margins = rows.map(function(r) {
return r && typeof r === "object" ? Number(r.m) : Number(r);
}).filter(function(m) {
return Number.isFinite(m);
}).slice(0, BB_LAST5.h2hWindow);
const n = margins.length;
if (n < BB_LAST5.h2hMinMeetings) return {
status: "UNAVAILABLE",
eligible: rows.length,
used: n,
hits: null,
requiredHits: null,
pushes: null,
decided: null,
vetoApplied: false,
reason: "FEWER_THAN_2_VALID_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED"
};
let hits = 0, pushes = 0;
margins.forEach(function(m) {
const v = m + Number(line);
if (v === 0) pushes++; else if (team === "A" ? v > 0 : v < 0) hits++;
});
const decided = n - pushes;
if (decided < 2) return {
status: "UNAVAILABLE",
eligible: rows.length,
used: n,
hits: hits,
requiredHits: null,
pushes: pushes,
decided: decided,
vetoApplied: false,
reason: "FEWER_THAN_2_DECIDED_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED"
};
const requiredHits = bbLast5H2HRequiredHits(decided);
return {
status: hits >= requiredHits ? "PASS" : "FAIL",
eligible: rows.length,
used: n,
hits: hits,
requiredHits: requiredHits,
pushes: pushes,
decided: decided,
supportShare: hits / decided,
vetoApplied: true,
reason: "VERIFIED_SAME_MARKET_MEETINGS_" + n
};
}
