/* PART of index.html. */
const fieldMap = {
FTScored: {
rows: "overallGameRows5",
key: "myFT"
},
FTAllowed: {
rows: "overallGameRows5",
key: "oppFT"
},
"1HScored": {
rows: "h1GameRows5",
key: "h1"
},
"1HAllowed": {
rows: "h1GameRows5",
key: "oh1"
},
"2HScored": {
rows: "h2GameRows5",
fallback: "h1GameRows5",
key: "h2"
},
"2HAllowed": {
rows: "h2GameRows5",
fallback: "h1GameRows5",
key: "oh2"
},
Q1Scored: {
rows: "q1GameRows5",
key: "q1"
},
Q1Allowed: {
rows: "q1GameRows5",
key: "oppQ1"
},
Q2Scored: {
rows: "q2GameRows5",
key: "q2"
},
Q2Allowed: {
rows: "q2GameRows5",
key: "oppQ2"
},
Q3Scored: {
rows: "q3GameRows5",
key: "q3"
},
Q3Allowed: {
rows: "q3GameRows5",
key: "oppQ3"
},
Q4Scored: {
rows: "q4GameRows5",
key: "q4"
},
Q4Allowed: {
rows: "q4GameRows5",
key: "oppQ4"
}
};
const verifyRows = (side, metric, rows, teamId) => {
if (!Array.isArray(rows) || !rows.length) return null;
const latest = rows.slice(0, 5), ids = latest.map(r => String(r && (r.eventId || r.id) || "")), dates = latest.map(r => Date.parse(String(r && r.date || "")));
if (ids.some(x => !x) || new Set(ids).size !== latest.length) issues.push("⚠️ Team " + side + " " + metric + ": history contains missing or duplicate event IDs.");
if (dates.some(d => !Number.isFinite(d)) || dates.some((d, i) => i > 0 && d > dates[i - 1])) issues.push("⚠️ Team " + side + " " + metric + ": dates are missing, invalid or not newest first.");
if (latest.some(r => !r || r.regulationScoreVerified !== true)) issues.push("⚠️ Team " + side + " " + metric + ": history lacks verified regulation-score provenance.");
if (teamId && latest.some(r => String(r && r.teamId || "").trim() !== teamId)) issues.push("⚠️ Team " + side + " " + metric + ": history contains a different team ID.");
if (latest.some(r => !r || r.completed !== true || !String(r.provider || "").trim())) issues.push("⚠️ Team " + side + " " + metric + ": a game is not confirmed completed or has no provider identity.");
if (latest.some(r => !r || !Number.isInteger(r.myFT) || !Number.isInteger(r.oppFT) || r.myFT <= 0 || r.oppFT <= 0 || r.regulationScore !== r.myFT || r.opponentRegulationScore !== r.oppFT)) issues.push("⚠️ Team " + side + " " + metric + ": regulation totals do not reconcile to canonical scores.");
if (dates.some(d => Number.isFinite(d) && d > Date.now() + 36e5)) issues.push("⚠️ Team " + side + " " + metric + ": a finished game is dated in the future.");
const adds = (r, keys, total) => { const v = keys.map(k => r[k]); return !v.every(Number.isInteger) || v.reduce((x, y) => x + y, 0) === total; };
if (latest.some(r => r && !(adds(r, [ "q1", "q2", "q3", "q4" ], r.myFT) && adds(r, [ "oppQ1", "oppQ2", "oppQ3", "oppQ4" ], r.oppFT) && adds(r, [ "h1", "h2" ], r.myFT) && adds(r, [ "oh1", "oh2" ], r.oppFT)))) issues.push("⚠️ Team " + side + " " + metric + ": quarters or halves do not add up to the score.");
return latest;
};
[ "A", "B" ].forEach(side => {
const seenRows = new Map, verifyOnce = (metric, rows, teamId) => { if (!seenRows.has(rows)) { const v = verifyRows(side, metric, rows, teamId); seenRows.set(rows, v); seenRows.set(v, v); } return seenRows.get(rows); };
const sideNode = data && data[side], node = sideNode && sideNode.overall, teamId = String(sideNode && sideNode.teamId || "").trim();
const ftRows = node && (node.overallGameRows5 || node.gameRows5 || node.overallGameRows);
const latestFt = verifyOnce("FT", ftRows, teamId);
Object.keys(fieldMap).forEach(metric => {
const id = side.toLowerCase() + metric;
if (!req.ids.includes(id)) return;
const spec = fieldMap[metric];
let rows = node && node[spec.rows];
if ((!Array.isArray(rows) || !rows.length) && spec.fallback) rows = node && node[spec.fallback];
if (!Array.isArray(rows) || !rows.length) {
if (metric.startsWith("1H") || metric.startsWith("2H")) rows = node && (node.periodGameRows5 || node.h1GameRows5) || latestFt; else if (/^Q[1-4]/.test(metric)) rows = latestFt;
}
const latest = verifyOnce(metric, rows, teamId);
if (!latest) return;
const values = latest.map(r => r && r[spec.key]);
