/* PART of index.html. */
function bbQuarterH1(side) {
const q = side && (side.quarters || side.partials) || null;
if (!q) return null;
const n = bbPeriodPoints;
if (q.q1 != null && q.partials1 != null && n(q.q1) !== n(q.partials1) || q.q2 != null && q.partials2 != null && n(q.q2) !== n(q.partials2)) return null;
const a = n(q.q1 ?? q.partials1), b = n(q.q2 ?? q.partials2);
if (side.regPeriods === 2) return Number.isFinite(a) && a > 0 ? a : null;
return Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0 && a + b > 0 ? a + b : null;
}
/* LOCKED INPUT euroleagueQuartersToLinescores: owner order, do not change. */
function euroleagueQuartersToLinescores(side) {
const q = side && (side.quarters || side.partials) || {};
const vals = [ q.q1 ?? q.partials1, q.q2 ?? q.partials2, q.q3 ?? q.partials3, q.q4 ?? q.partials4 ];
const out = [];
for (let i = 0; i < vals.length; i++) {
const n = bbPeriodPoints(vals[i]), twin = q["partials" + (i + 1)];
if (q["q" + (i + 1)] != null && twin != null && bbPeriodPoints(twin) !== n) break;
if (!Number.isFinite(n)) break;
out.push({
value: n
});
}
if (out.length === 4) for (let i = 1; i <= 5; i++) {
const ot = q["ot" + i] ?? q["extraPeriod" + i];
if (ot == null) break;
const n = bbPeriodPoints(ot);
if (!Number.isFinite(n)) break;
out.push({
value: n
});
}
return out;
}
/* END LOCKED INPUT */
/* Design: The European and Korean feeds send a number for quarters that are not played yet. The quarter in play is the last one with points, never the
   number of entries: a quarter is over when a later one has points. A clock at zero or a half-time word proves nothing before both quarters have points. */
function bbLiveQuarter(home, away) {
let last = 1;
[ home, away ].forEach(s => euroleagueQuartersToLinescores(s).forEach((x, i) => {
if (Number(x.value) > 0 && i + 1 > last) last = i + 1;
}));
return last;
}
function bbLiveFeedClock(clock, quarter) {
const t = String(clock || "").trim();
if (/^0*(?:[:.]0*)*$/.test(t)) return "";
return quarter !== 2 && /\bHT\b|HALF|END|BREAK|INTERMISSION/i.test(t) ? "" : t;
}
/* Design: a status word nobody knows is a final only when all four quarters have points and the game began long enough ago. */
function bbFeedGameOver(g, home, away) {
if (g.played === true || /^(result|played|closed|final)$/.test(String(g.status || "").toLowerCase())) return true;
const start = Date.parse(String(g.date || g.utcDate || "")), full = [ home, away ].every(s => {
const q = euroleagueQuartersToLinescores(s);
return q.length >= 4 && q.slice(0, 4).every(x => x.value > 0);
});
return full && Number.isFinite(start) && Date.now() - start >= 100 * 6e4;
}
