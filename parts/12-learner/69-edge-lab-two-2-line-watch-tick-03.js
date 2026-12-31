/* PART of index.html. Inside bbEdgeLab2Module, piece 2 of 4. */
function renderLines() {
var rows = Array.from(watch.values()).filter(function(w) {
return String(w.pick.resultStatus || "pending").toLowerCase() === "pending";
}).sort(function(a, b) {
var o = {
"EDGE GONE": 0,
AGAINST: 1,
STABLE: 2,
"IN FAVOR": 3
};
return o[a.level] - o[b.level] || koOf(a.pick) - koOf(b.pick);
});
var h = '<div class="el-card"><div class="el-k">Line-move alerts</div><p class="el-p">Press <b>Check lines now</b> to recheck the bookmaker line on your pending picks (up to 8 hours before tip-off). Each press checks 3 games, the ones checked longest ago first; there is no automatic background check. <b>Edge gone</b> means the line has moved so far that the engine\'s own projection no longer clears it. <b>Against</b> means the line moved the wrong way by more than a normal wobble.</p>';
h += '<p class="el-p">Last check: ' + ago(lwLast) + ". " + pending().length + " pending pick" + (pending().length === 1 ? "" : "s") + '.</p><button type="button" class="el-btn" id="elLineNow">Check lines now</button></div>';
if (!rows.length) return h + '<div class="el-card"><p class="el-p">No line data yet. Totals picks with a game starting in the next 8 hours show up here after the first check.</p></div>';
return h + '<div class="el-card">' + table([ "Pick", "Was", "Now", "Move", "Edge now", "Status" ], rows.map(function(w) {
var cl = w.level === "EDGE GONE" || w.level === "AGAINST" ? "el-neg" : w.level === "IN FAVOR" ? "el-pos" : "";
return "<tr><td>" + esc(pickLabel(w.pick)) + "<br><small>" + esc(matchLabel(w.pick)) + "</small></td><td>" + fx(w.lp, 1) + "</td><td>" + fx(w.cur, 1) + '</td><td class="' + (w.against > 0 ? "el-neg" : w.against < 0 ? "el-pos" : "") + '">' + sgn(-w.against, 1) + "</td><td>" + (w.edgeNow == null ? "NaN" : sgn(w.edgeNow, 1)) + '</td><td class="' + cl + '"><b>' + w.level + "</b></td></tr>";
})) + "</div>";
}
var sync = {
lastPull: 0,
lastPush: 0,
lastErr: ""
};
function wrap(name, fn) {
var orig = window[name];
if (typeof orig !== "function" || orig.__elw) return;
var w = async function() {
try {
var r = await orig.apply(this, arguments);
fn(r, null);
return r;
} catch (e) {
fn(null, e);
throw e;
}
};
w.__elw = true;
window[name] = w;
}
function fnv(str) {
var h = 2166136261;
for (var i = 0; i < str.length; i++) {
h ^= str.charCodeAt(i);
h = Math.imul(h, 16777619) >>> 0;
}
return h >>> 0;
}
function fingerprint() {
var pl = pool(), parts = [], c = { w: 0, l: 0, p: 0, v: 0, open: 0 };
pl.forEach(function(p) {
var st = String(p.resultStatus || "pending").toLowerCase();
if (TableView.isVoid(p)) c.v++; else if (st === "win") c.w++; else if (st === "loss") c.l++; else if (st === "push") c.p++; else c.open++;
parts.push([ sigOf(p), st, lineOf(p), p.finalScore, p.actualScore, p.actualValue, p.closingLine ].map(function(v) { return v == null || v !== v ? "" : String(v); }).join(":"));
parts[parts.length - 1] += ":" + [ p.league, p.marketKey, p.pick || p.displayPick, p.confidenceGrade || p.confidence, p.clv ].map(function(v) { return v == null || v !== v ? "" : String(v); }).join(":");
});
parts.sort();
return {
code: ("00000000" + fnv(parts.join("|")).toString(16).toUpperCase()).slice(-8),
n: pl.length,
c: c
};
}
function syncState() {
var fails = typeof g_trackerSaveFailureCount !== "undefined" ? g_trackerSaveFailureCount : 0, last = Math.max(sync.lastPull, sync.lastPush);
var level = fails > 0 || sync.lastErr ? "bad" : !last ? "wait" : Date.now() - last < 10 * 6e4 ? "ok" : "old";
return {
level: level,
last: last,
fails: fails
};
}
async function syncNow() {
try {
sync.lastErr = "";
if (typeof refreshTrackerInBackground === "function") await refreshTrackerInBackground(true);
const pushed = typeof flushTrackerSave === "function" ? await flushTrackerSave() : null;
if (!sync.lastErr && (pushed === false || pushed && pushed.ok === false)) sync.lastErr = "push rejected";
} catch (e) {
sync.lastErr = String(e && e.message || e).slice(0, 100);
}
try {
EL.refresh();
} catch (e) {}
}
function csvCell(v) {
var s = v == null ? "" : String(v);
if (/^[\s]*[=+\-@]/.test(s) && !/^\s*[+-]?\d+(\.\d+)?\s*$/.test(s)) s = "'" + s;
return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
