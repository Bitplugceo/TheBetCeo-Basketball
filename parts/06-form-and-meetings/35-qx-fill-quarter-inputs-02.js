/* PART of index.html. */
function bbQxReadSide(p) {
var side = p.toUpperCase();
if (!window.__bbQxManual[side]) return null;
var lists = [], filled = 0, n = -1, label = "Team " + side, q, m, i, j;
for (q = 1; q <= 4; q++) {
for (m = 0; m < 2; m++) {
var metric = m === 0 ? "Scored" : "Allowed";
var r = bbQxParseBox(p + "Q" + q + metric);
if (r && r.err) return {
err: label + " Q" + q + " " + metric + ": " + r.err
};
if (r) filled++;
lists.push(r);
}
}
if (filled === 0) return null;
if (filled < 8) return {
err: label + ": fill all eight overall Q1-Q4 Scored/Allowed boxes (or clear them all)"
};
for (i = 0; i < 8; i++) {
if (n < 0) n = lists[i].length; else if (lists[i].length !== n) return {
err: label + ": Q boxes must all have the same number of games (" + lists[i].length + " vs " + n + ")"
};
}
if (n < 1) return {
err: label + ": no games"
};
var games = [];
for (j = 0; j < n; j++) {
var tot = [], G = 0;
for (q = 0; q < 4; q++) {
var t = lists[q * 2][j] + lists[q * 2 + 1][j];
tot.push(t);
G += t;
}
if (!(G > 0)) return {
err: label + ": game " + (j + 1) + " has zero points"
};
games.push({
tot: tot,
G: G,
t: 0,
own: [ lists[0][j], lists[2][j], lists[4][j], lists[6][j] ],
allowed: [ lists[1][j], lists[3][j], lists[5][j], lists[7][j] ]
});
}
return {
games: games
};
}
function bbQxManualQuarterGames() {
var a = bbQxReadSide("a"), b = bbQxReadSide("b");
if (!a && !b) return null;
return {
A: a,
B: b
};
}
function bbQxSnapshotSeries() {
var out = {};
try {
bbQxAllInputIds().forEach(function(id) {
var el = document.getElementById(id);
if (el && String(el.value || "").trim() && typeof readLooseSeries === "function") out[id] = readLooseSeries(id);
});
} catch (_s) {}
return out;
}
window.__bbQxDirect = window.__bbQxDirect || {
A: null,
B: null
};
function bbQxSetDirect(side, teamId, stats) {
window.__bbQxDirect = window.__bbQxDirect || {
A: null,
B: null
};
var pack = function(st) {
return st && Array.isArray(st.qScored) && Array.isArray(st.qAllowed) && (st.qGames > 0 || st.qHistoryAuthoritative === true) ? {
sc: st.qScored,
al: st.qAllowed,
n: Number(st.qGames) || 0,
ft: Number(st.ftGames) || 0,
authoritative: st.qHistoryAuthoritative === true,
failures: Number(st.qSummaryErrors) || 0
} : null;
};
var ov = pack(stats);
window.__bbQxDirect[side] = ov ? {
id: String(teamId || ""),
overall: ov
} : null;
}
