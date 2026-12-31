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
