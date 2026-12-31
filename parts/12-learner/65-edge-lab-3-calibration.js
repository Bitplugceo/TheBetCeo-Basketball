/* PART of index.html. Inside bbEdgeLabModule, piece 3 of 5. */
function calibration(rows) {
var excludedMissingPushProbability = 0;
var calibrated = rows.filter(function(r) {
return r.play && r.result !== "PUSH" && r.p != null && r.p > 0 && r.p < 1;
}).map(function(r) {
var push = r.pushProbability;
if (push == null || !Number.isFinite(Number(push)) || Number(push) < 0 || Number(push) >= 1) {
excludedMissingPushProbability++;
return null;
}
var decisive = Number(r.p) / (1 - Number(push));
if (!Number.isFinite(decisive) || decisive <= 0 || decisive >= 1) {
excludedMissingPushProbability++;
return null;
}
return Object.assign({}, r, {
p: decisive,
calibrationProbability: decisive
});
}).filter(Boolean);
var play = calibrated;
var recent = play.slice().sort(function(a, b) { return (b.settled || 0) - (a.settled || 0); }).slice(0, 1e3);
var edges = [ [ 0, .52 ], [ .52, .56 ], [ .56, .6 ], [ .6, .65 ], [ .65, 1.01 ] ];
var bucketsOf = function(list) { return edges.map(function(e) {
var rs = list.filter(function(r) {
return r.p >= e[0] && r.p < e[1];
}), t = tally(rs);
return {
lo: e[0],
hi: Math.min(e[1], 1),
n: t.dec,
avgP: t.avgP,
wr: t.wr,
gap: t.avgP != null && t.wr != null ? t.avgP - t.wr : null
};
}); };
var buckets = bucketsOf(play), recentBuckets = bucketsOf(recent), now = tally(recent), nowGap = now.avgP != null && now.wr != null ? now.avgP - now.wr : null;
/* more than luck: more than twice the uncertainty of that many picks */
var real = function(gap, p, n) { return gap != null && Math.abs(gap) > .03 && Math.abs(gap) > 2 * Math.sqrt(p * (1 - p) / n); };
var all = tally(play), grades = {};
[ "A", "B", "C" ].forEach(function(g) {
grades[g] = tally(calibrated.filter(function(r) {
return r.grade === g;
}));
});
var overallGap = all.avgP != null && all.wr != null ? all.avgP - all.wr : null, notes = [];
if (excludedMissingPushProbability) notes.push(excludedMissingPushProbability + " decisive outcomes excluded because their push probability was not stored; no unconditional probability was compared with decisive-only results.");
var span = play.length > recent.length ? "the last 1,000 picks" : "all " + recent.length + " picks";
if (now.dec >= 300 && real(nowGap, now.avgP, now.dec)) notes.push((nowGap > 0 ? "Overconfident in " : "Underconfident in ") + span + ": predicted " + pct(now.avgP) + ", won " + pct(now.wr) + "." + (nowGap > 0 ? " Treat edges as smaller than shown." : ""));
recentBuckets.forEach(function(b) {
if (b.n >= 100 && real(b.gap, b.avgP, b.n)) notes.push("Picks shown at " + Math.round(b.lo * 100) + " to " + Math.round(b.hi * 100) + "%: predicted " + pct(b.avgP) + ", won " + pct(b.wr) + " (" + b.n + " of " + span + ").");
});
if (all.dec >= 30 && overallGap != null) {
if (overallGap > .05) notes.push("Overconfident: predicted win chance runs about " + (overallGap * 100).toFixed(1) + " points above what actually wins. Treat edges as smaller than shown."); else if (overallGap < -.05) notes.push("Underconfident: picks win about " + (Math.abs(overallGap) * 100).toFixed(1) + " points more often than predicted."); else if (!notes.some(function(n) { return /confident in|Picks shown/.test(n); })) notes.push("Well calibrated: predicted and actual win rates are within 5 points.");
} else notes.push("Not enough probability-tagged settled picks yet (" + all.dec + "/30).");
if (grades.A.dec >= 20 && grades.B.dec >= 20) {
if (grades.A.wr <= grades.B.wr) notes.push("Grades are not separating yet: A (" + pct(grades.A.wr) + ") is not beating B (" + pct(grades.B.wr) + ")."); else notes.push("Grades separate: A (" + pct(grades.A.wr) + ") beats B (" + pct(grades.B.wr) + ").");
}
return {
buckets: buckets,
recentBuckets: recentBuckets,
recent: now,
recentGap: nowGap,
all: all,
grades: grades,
overallGap: overallGap,
notes: notes,
probabilitySpace: "DECISIVE_CONDITIONAL_P_WIN_GIVEN_NOT_PUSH",
excludedMissingPushProbability: excludedMissingPushProbability
};
}
function pickSide(p) {
var side = String(p.side || "").trim().toUpperCase();
if (side === "OVER" || side === "UNDER") return side;
var t = String(p.pick || p.displayPick || "").toUpperCase(), found = t.match(/\b(?:OVER|UNDER)(?=\s+-?\d)/g) || t.match(/\b(?:OVER|UNDER)\b/g);
return found ? found[found.length - 1] : "";
}
function sideDir(p) {
var s = typeof bbPickSide === "function" ? bbPickSide(p) : "";
if (s) return s;
var t = lc(p && p.side);
return t === "home" || t === "team_a" ? "home" : t === "away" || t === "team_b" ? "away" : "";
}
