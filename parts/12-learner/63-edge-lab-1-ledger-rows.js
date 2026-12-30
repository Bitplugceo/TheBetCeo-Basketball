/* PART of index.html. Inside bbEdgeLabModule, piece 1 of 5. */
(function bbEdgeLabModule() {
"use strict";
if (typeof window === "undefined" || window.bbEdgeLab) return;
var DAY = 864e5;
var CLV_WINDOW_MIN = 90, CLV_MIN_GAP_MS = 4 * 6e4, CLV_MAX_EVENTS = 4, CLV_FRESH_MIN = 45;
var CFG = {
z: 1.645,
minWin: window.BB_MIN_WIN_RATE,
lm: {
min: 20,
recent: 20,
recentMax: .35
},
gm: {
min: 40,
recent: 30,
recentMax: .37
},
lg: {
min: 30,
recent: 20,
recentMax: .35
},
resumeMin: 20,
resumeFloor: .55,
resumeMargin: .02,
cooldownDays: 28,
resumeUp: .005,
resumeDown: .095,
resumeH: Math.log(19)
};
var CLV_FIELD = {
ft: "225",
h1: "68",
h2: "__qx_h2",
team_a: "227",
team_b: "228",
h1_team_a: "69",
h1_team_b: "70",
q1: "__qx_q1",
q1_team_a: "__qx_q1a",
q1_team_b: "__qx_q1b",
q2: "__qx_q2",
q3: "__qx_q3",
q4: "__qx_q4",
hq: "__qx_hq",
lq: "__qx_lq"
};
var CLV_SWAP = {
227: "228",
228: "227",
69: "70",
70: "69",
__qx_q1a: "__qx_q1b",
__qx_q1b: "__qx_q1a"
};
function num(v) {
if (v === null || v === undefined || v === "") return null;
var n = Number(v);
return isFinite(n) ? n : null;
}
function lc(v) {
return String(v == null ? "" : v).toLowerCase().trim();
}
function esc(s) {
return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
return {
"'": "&#39;",
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;"
}[c];
});
}
function pct(x, d) {
return x == null || !isFinite(x) ? "NaN" : (x * 100).toFixed(d == null ? 1 : d) + "%";
}
function fx(x, d) {
return x == null || !isFinite(x) ? "NaN" : Number(x).toFixed(d == null ? 2 : d);
}
function sgn(x, d) {
return x == null || !isFinite(x) ? "NaN" : (x > 0 ? "+" : "") + Number(x).toFixed(d == null ? 2 : d);
}
function $(id) {
return document.getElementById(id);
}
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
var res = judged(m, mk);
if (!res) continue;
map.set(key, {
league: lc(b.league) || "unknown",
market: mk,
grade: normGrade(m.confidence),
result: res,
p: num(m.winProbability),
pushProbability: num(m.pushProbability),
edge: num(m.edge),
t: num(b.eventDateMs) || 0,
settled: Date.parse(m.settledAt),
cap: cap,
play: play,
shadow: shadow
});
}
}
var outRows = Array.from(map.values()), rel = releaseEpoch();
if (rel > 0) outRows = outRows.filter(function(r) {
return (r.settled || 0) >= rel;
});
var relScopes = relStore().scopes, relKeys = Object.keys(relScopes);
if (relKeys.length) outRows = outRows.filter(function(r) {
var lg = lc(r.league) || "unknown", mk = String(r.market || "");
var eLm = Number(relScopes["lm|" + lg + "|" + mk]);
if (eLm > 0 && (r.settled || 0) < eLm) return false;
var eGm = Number(relScopes["gm||" + mk]);
if (eGm > 0 && (r.settled || 0) < eGm) return false;
var eLg = Number(relScopes["lg|" + lg + "|"]);
if (eLg > 0 && (r.settled || 0) < eLg) return false;
return true;
});
return outRows;
}
function winReset(st) {
st.win = [];
st.wDec = [];
st.wW = 0;
}
function winPush(st, r) {
st.win.push(r);
if (r.result !== "PUSH") {
st.wDec.push(r);
if (r.result === "WIN") st.wW++;
}
}
function triggerFromState(st, cfg) {
var n = st.wDec.length;
if (n < cfg.min) return "";
var w = st.wW, ci = wilson(w, n, CFG.z);
if (ci.hi < CFG.minWin) return "won " + w + " of " + n + " (" + pct(w / n, 0) + "), statistically below the minimum win rate (" + pct(CFG.minWin, 0) + ")";
if (n >= cfg.recent) {
var last = st.wDec.slice(-cfg.recent), lw = 0;
for (var i = 0; i < last.length; i++) if (last[i].result === "WIN") lw++;
if (lw / cfg.recent <= cfg.recentMax) return "only " + lw + " of the last " + cfg.recent + " won";
}
return "";
}
function triggerCheck(win, cfg) {
var st = {
win: [],
wDec: [],
wW: 0
};
win.forEach(function(r) {
winPush(st, r);
});
return triggerFromState(st, cfg);
}
function recoverCheck(sh) {
var dec = sh.filter(function(r) {
return r.result !== "PUSH";
});
if (dec.length < CFG.resumeMin) return false;
var last = dec.slice(-CFG.resumeMin), w = last.filter(function(r) {
return r.result === "WIN";
}).length;
var be = CFG.minWin, need = Math.max(CFG.resumeFloor, be + CFG.resumeMargin);
if (!(w / last.length >= need)) return false;
var p0 = Math.min(.95, Math.max(CFG.resumeFloor, be + CFG.resumeMargin) + (CFG.resumeUp || 0)), p1 = Math.max(.05, be - (CFG.resumeDown || .095));
var lw = Math.log(p0 / p1), ll = Math.log((1 - p0) / (1 - p1)), s = 0, hit = false, H = CFG.resumeH || Math.log(19);
dec.slice(-200).forEach(function(r) {
s = Math.max(0, s + (r.result === "WIN" ? lw : ll));
if (s >= H) hit = true;
});
return hit && s >= H;
}
