/* PART of index.html. */
var BB_QX_INPUT_TEAMS = [ "a", "b" ];
window.__bbQxManual = window.__bbQxManual || {
A: false,
B: false
};
function bbQxAllInputIds() {
const ids = [];
BB_QX_INPUT_TEAMS.forEach(prefix => {
for (let q = 1; q <= 4; q++) [ "Scored", "Allowed" ].forEach(metric => ids.push(prefix + "Q" + q + metric));
});
return ids;
}
function bbQxEveryInputId(prefix) {
const ids = [];
for (let q = 1; q <= 4; q++) [ "Scored", "Allowed" ].forEach(metric => ids.push(prefix + "Q" + q + metric));
return ids;
}
function bbQxClearQuarterInputs(side) {
var p = side === "A" ? "a" : "b";
bbQxEveryInputId(p).forEach(function(id) {
var el = document.getElementById(id);
if (el) {
el.value = "";
el.style.borderColor = "";
}
});
window.__bbQxManual[side] = false;
try {
if (window.__bbQxDirect) window.__bbQxDirect[side] = null;
} catch (_dc) {}
}
function bbQxParseBox(id) {
var el = document.getElementById(id);
var raw = el ? String(el.value || "").trim() : "";
if (!raw) return null;
var parts = raw.split(/[,;\s]+/).filter(Boolean);
if (parts.length > 10) return {
err: "max 10 values (newest first)"
};
var out = [];
for (var i = 0; i < parts.length; i++) {
if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(parts[i])) return {
err: '"' + parts[i] + '" is not a number'
};
var v = Number(parts[i]);
if (!isFinite(v) || v < 0 || v > 100) return {
err: "value " + parts[i] + " is out of range for one quarter"
};
out.push(v);
}
return out;
}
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
function bbQxFillQuarterInputs() {
try {
const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data;
/* the boxes were filled from the saved statistics: only a late run of the game before can ask here */
if (window.bbFastRepredict && window.bbFastRepredict.holds && window.bbFastRepredict.holds(root)) return true;
const league = root && (root.league || root.leagueKey) || document.getElementById("leagueSelect")?.value || "";
const periods = getLeagueRegulationPeriods(league);
[ "A", "B" ].forEach(side => {
const prefix = side.toLowerCase(), rows = root?.[side]?.overall?.overallGameRows5 || [];
for (let q = 1; q <= 4; q++) {
const own = periods === 4 ? rows.map(r => r["q" + q]) : [];
const allowed = periods === 4 ? rows.map(r => r["oppQ" + q]) : [];
const valid = arr => arr.length > 0 && arr.length <= 10 && arr.every(v => Number.isSafeInteger(v) && v >= 0);
const a = document.getElementById(prefix + "Q" + q + "Scored"), b = document.getElementById(prefix + "Q" + q + "Allowed");
if (a) a.value = valid(own) ? own.join(",") : "";
if (b) b.value = valid(allowed) ? allowed.join(",") : "";
}
if (window.__bbQxManual) window.__bbQxManual[side] = false;
});
try {
if (typeof bbPrefillSecondHalfInputs === "function") bbPrefillSecondHalfInputs(league, root);
} catch (_e) {}
return true;
} catch (e) {
try {
if (typeof logDebug === "function") logDebug("bbQxFillQuarterInputs canonical-ledger failure", e);
} catch (_l) {}
return false;
}
}
(function bindQxInputs() {
if (window.__bbQxInputsBound) return;
window.__bbQxInputsBound = true;
BB_QX_INPUT_TEAMS.forEach(function(p) {
var side = p.toUpperCase();
var overallIds = [];
for (var q = 1; q <= 4; q++) {
overallIds.push(p + "Q" + q + "Scored");
overallIds.push(p + "Q" + q + "Allowed");
}
overallIds.forEach(function(id) {
var el = document.getElementById(id);
if (!el) return;
[ "input", "change", "paste" ].forEach(function(evt) {
el.addEventListener(evt, function() {
window.__bbQxManual[side] = true;
});
});
});
});
})();
