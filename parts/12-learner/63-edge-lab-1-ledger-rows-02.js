/* PART of index.html. Inside bbEdgeLabModule, piece 1 of 5. */
function label(key) {
var map = {
ft: "FT Total",
h1: "1H Total",
h2: "2H Total",
team_a: "Team A Total",
team_b: "Team B Total",
h1_team_a: "Team A 1H",
h1_team_b: "Team B 1H",
q1: "Q1 Total",
q2: "Q2 Total",
q3: "Q3 Total",
q4: "Q4 Total",
q1_team_a: "Team A Q1",
q1_team_b: "Team B Q1",
hq: "Highest Qtr",
lq: "Lowest Qtr",
winner: "Winner",
handicap: "Handicap",
w_ou: "Winner & Total"
};
return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : String(key || "?");
}
function wilson(w, n, z) {
if (!n) return {
lo: 0,
hi: 1
};
var p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
return {
lo: (c - s) / d,
hi: (c + s) / d
};
}
function tally(rows) {
var t = {
n: rows.length,
w: 0,
l: 0,
p: 0,
pSum: 0,
pN: 0
};
rows.forEach(function(r) {
if (r.result === "WIN") t.w++; else if (r.result === "LOSS") t.l++; else t.p++;
if (r.p != null && r.result !== "PUSH") {
t.pSum += r.p;
t.pN++;
}
});
t.dec = t.w + t.l;
t.wr = t.dec ? t.w / t.dec : null;
t.avgP = t.pN ? t.pSum / t.pN : null;
return t;
}
function alState() {
try {
return window.bbALGetState ? window.bbALGetState() : null;
} catch (e) {
return null;
}
}
function pregameOk(b) {
return !!(b && num(b.eventDateMs) && num(b.capturedAtMs) && num(b.capturedAtMs) < num(b.eventDateMs) && b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning && b.eventId);
}
function settledOk(m) {
return !!(m && m.settledAt && isFinite(Date.parse(m.settledAt)) && num(m.actualValue) != null && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")));
}
function normGrade(g) {
var s = String(g == null ? "" : g).toUpperCase().trim();
return /^[ABC]/.test(s) ? s.charAt(0) : "NaN";
}
/* the result of a record, worked out from side, line and score; Winner & Total has two parts and keeps its stored one */
function judged(m, mk) {
var side = String(m.side || "").toUpperCase(), line = num(m.line), v = num(m.actualValue), was = String(m.result).toUpperCase();
if (mk === "w_ou") return was;
if (v == null || (mk !== "winner" && line == null)) return null;
if (side === "OVER" || side === "UNDER") return Math.abs(v - line) < 1e-9 ? "PUSH" : (v > line) === (side === "OVER") ? "WIN" : "LOSS";
if ((side === "TEAM_A" || side === "TEAM_B") && (mk === "winner" || mk === "handicap")) { v += mk === "handicap" ? line : 0; return Math.abs(v) < 1e-9 ? "PUSH" : (v > 0) === (side === "TEAM_A") ? "WIN" : "LOSS"; }
return null;
}
function ledgerRows(state) {
var bs = state && Array.isArray(state.batches) ? state.batches : [], map = new Map;
for (var i = 0; i < bs.length; i++) {
var b = bs[i];
if (!pregameOk(b)) continue;
var ms = b.markets || [];
for (var j = 0; j < ms.length; j++) {
var m = ms[j];
if (!settledOk(m)) continue;
var play = String(m.decision || "").toUpperCase() === "PLAY";
var shadow = String(m.gateClass || "") === "AUTO_PAUSE";
if (!play && !shadow) continue;
if (!String(m.side || "")) continue;
var mk = lc(m.marketKey);
if (!mk) continue;
var key = (b.eventKey || b.eventId) + "|" + mk, cap = num(b.capturedAtMs) || 0, old = map.get(key);
if (old && old.cap >= cap) continue;
