/* PART of index.html. */
function bbLast5BuildFormWindowDiagnostics(mk, line, dir, series) {
const dirWord = /^\s*(OVER|UNDER)\b/i.exec(String(dir || "")), isOver = !!dirWord && dirWord[1].toUpperCase() === "OVER";
const S = series || {};
const summarize = function(rows) {
const seen = new Set;
const valid = (Array.isArray(rows) ? rows : []).filter(function(r) {
const isRecord = r && typeof r === "object";
const value = bbLast5Value(r), id = isRecord ? String(r.fixtureId || "").trim() : "";
if (!Number.isFinite(value) || value < 0 || isRecord && !id || id && seen.has(id)) return false;
if (id) seen.add(id);
return true;
}).slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5));
const values = valid.map(bbLast5Value);
let support = 0, push = 0, against = 0;
values.forEach(function(v) {
if (v === Number(line)) push++; else if (isOver === v > Number(line)) support++; else against++;
});
return {
available: valid.length,
last5: {
requested: BB_LIVE_FORM_WINDOW,
used: values.length,
status: values.length === BB_LIVE_FORM_WINDOW ? "AVAILABLE" : values.length ? "PARTIAL" : "UNAVAILABLE",
support: support,
against: against,
push: push,
mean: values.length ? values.reduce((a, b) => a + b, 0) / values.length : null,
min: values.length ? Math.min.apply(null, values) : null,
max: values.length ? Math.max.apply(null, values) : null
}
};
};
return {
version: 3,
market: String(mk || ""),
direction: dirWord ? dirWord[1].toUpperCase() : String(dir || ""),
line: Number(line),
order: "newest-first",
A: summarize(S.A),
B: summarize(S.B),
source: S.source || {
A: "stored games",
B: "stored games"
},
gateApplied: true,
note: "Last five games of each team, all counted the same. A pick stays only when both teams' last five and the meetings agree with it."
};
}
