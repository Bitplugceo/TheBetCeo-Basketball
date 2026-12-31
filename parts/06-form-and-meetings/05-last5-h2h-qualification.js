/* PART of index.html. */
function bbLast5H2HQualification(series, line, direction) {
const rows = Array.isArray(series) ? series : [];
const values = rows.map(bbLast5Value).filter(function(v) {
return Number.isFinite(v) && v >= 0;
}).slice(0, BB_LAST5.h2hWindow);
const n = values.length;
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
const c = bbLast5Count(values, Number(line), values.length);
const hits = direction === "OVER" ? c.over : c.under;
const decided = c.over + c.under;
if (decided < 2) return {
status: "UNAVAILABLE",
eligible: rows.length,
used: n,
hits: hits,
requiredHits: null,
pushes: c.push,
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
pushes: c.push,
decided: decided,
supportShare: hits / decided,
vetoApplied: true,
reason: "VERIFIED_SAME_MARKET_MEETINGS_" + n
};
}
