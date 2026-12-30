/* PART of index.html. Inside bbEdgeLab2Module, piece 2 of 4. */
function renderQuality() {
var rows = pool().filter(function(p) {
return p && /^(win|loss|push)$/i.test(String(p.resultStatus || ""));
});
var groups = {
HIGH: [],
MEDIUM: [],
LOW: [],
UNKNOWN: []
};
rows.forEach(function(p) {
var d = dqOfPick(p);
groups[d ? d.level : "UNKNOWN"].push(p);
});
function rec(a) {
var w = a.filter(function(p) {
return /^win$/i.test(p.resultStatus);
}).length, l = a.filter(function(p) {
return /^loss$/i.test(p.resultStatus);
}).length;
return {
n: w + l,
w: w,
l: l,
p: a.length - w - l,
wr: w + l ? w / (w + l) : null
};
}
var h = '<div class="el-card"><div class="el-k">Data quality</div><p class="el-p">Every pick now carries a badge: <b>DQ H / M / L</b>. It reflects how many recent games backed it (5 or more for each team is full, fewer is too few), and whether a recent H2H existed. Tap-and-hold the badge for the reason. This table checks whether the badge predicts results.</p></div>';
h += '<div class="el-card">' + table([ "Quality", "Picks", "W-L-P", "Win%" ], [ "HIGH", "MEDIUM", "LOW", "UNKNOWN" ].map(function(k) {
var r = rec(groups[k]);
return "<tr><td>" + (k === "UNKNOWN" ? "Older picks (no data)" : k) + "</td><td>" + groups[k].length + "</td><td>" + r.w + "-" + r.l + "-" + r.p + "</td><td>" + pct(r.wr) + "</td></tr>";
})) + "</div>";
var hi = rec(groups.HIGH), lo = rec(groups.LOW);
var gapNoise = 1.645 * Math.sqrt(hi.wr * (1 - hi.wr) / Math.max(1, hi.n) + lo.wr * (1 - lo.wr) / Math.max(1, lo.n));
if (hi.n >= 20 && lo.n >= 20) h += '<div class="el-card"><p class="el-p"><b>' + (hi.wr - lo.wr > gapNoise ? "The badge is working: high-quality picks win more often than low-quality ones." : lo.wr - hi.wr > gapNoise ? "The badge is not helping yet: low-quality picks are not doing worse." : "No clear difference yet between high and low quality picks.") + "</b></p></div>"; else h += '<div class="el-card"><p class="el-p">Needs 20+ settled picks in both HIGH and LOW to judge. New picks are tagged automatically, so this fills in over time.</p></div>';
return h;
}
function notifPerm() {
return typeof Notification === "undefined" ? "unsupported" : Notification.permission;
}
async function notify(kind, title, body, tag) {
try {
if (kind === "settled" && window.__appPushOn) return false;
var s = loadS();
if (kind !== "test" && !(s.notify && s.notify[kind])) return false;
if (notifPerm() !== "granted") return false;
var reg = navigator.serviceWorker && navigator.serviceWorker.getRegistration ? await navigator.serviceWorker.getRegistration() : null;
if (reg && reg.showNotification) try {
await reg.showNotification(title, {
body: body,
tag: tag || kind
});
return true;
} catch (_sw) {}
new Notification(title, {
body: body,
tag: tag || kind
});
return true;
} catch (e) {
return false;
}
}
var statusSeen = null, owed = {};
/* a message that could not be shown (not allowed yet) is tried again for an hour */
function tell(k, title, body) { owed[k] = { at: Date.now(), title: title, body: body }; pay(k); }
function pay(k) { var o = owed[k]; if (!o || o.busy) return; if (Date.now() - o.at > 36e5 || window.__appPushOn) { delete owed[k]; return; } o.busy = true; notify("settled", o.title, o.body, "settled-" + k).then(function (ok) { o.busy = false; if (ok && owed[k] === o) delete owed[k]; }); }
function settledWatch() {
try {
Object.keys(owed).forEach(pay);
var cur = {}, first = statusSeen === null;
if (first) statusSeen = {};
active().forEach(function(p) {
var k = sigOf(p) || p.eventId + "|" + p.marketKey, st = String(p.resultStatus || "pending").toLowerCase();
cur[k] = st;
var was = statusSeen[k];
if (!first && was === "pending" && /^(win|loss|push)$/.test(st)) tell(k, (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), matchLabel(p));
else if (!first && /^(win|loss|push)$/.test(String(was)) && /^(win|loss|push)$/.test(st) && was !== st && !/manual|^$/i.test(String(p.settledBy || p.settlementSource || ""))) tell(k, "Corrected: " + (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), matchLabel(p) + " · the final score changed an early result");
});
statusSeen = cur;
} catch (e) {}
}
var MOVE_TH = {
ft: 2,
h1: 1.5,
h2: 1.5,
team_a: 1.5,
team_b: 1.5,
h1_team_a: 1,
h1_team_b: 1,
q1: 1,
q2: 1,
q3: 1,
q4: 1,
hq: 1,
lq: 1,
q1_team_a: .5,
q1_team_b: .5
};
var watch = new Map, evCache = new Map, lwBusy = false, lwLast = 0, alerted = function() {
try {
return new Set(JSON.parse(localStorage.getItem("BB_EL_ALERTED") || "[]"));
} catch (e) {
return new Set;
}
}();
function rememberAlert(k) {
alerted.add(k);
try {
localStorage.setItem("BB_EL_ALERTED", JSON.stringify(Array.from(alerted).slice(-300)));
} catch (e) {}
}
async function lineWatchTick(force) {
if (lwBusy || document.hidden || navigator.onLine === false) return;
if (typeof bbSportyFetchEvent !== "function") return;
lwBusy = true;
try {
var now = Date.now(), groups = new Map;
pending().forEach(function(p) {
var mk = lc(p.marketKey);
if (!H.clvField[mk] || !H.pickSide(p)) return;
var ko = koOf(p);
if (!ko) return;
var mins = (ko - now) / 6e4;
if (mins <= .5 || mins > 480) return;
var gk = String(p.sportyEventId || p.eventId || p.homeTeam + "|" + p.awayTeam) + "|" + ko;
if (!groups.has(gk)) groups.set(gk, {
ko: ko,
picks: []
});
groups.get(gk).picks.push(p);
});
var askedAt = function(k) {
var c = evCache.get(k);
return c ? c.at : 0;
};
/* the games checked longest ago first, so that every press goes on with the next three */
var list = Array.from(groups.entries()).sort(function(a, b) {
return askedAt(a[0]) - askedAt(b[0]) || a[1].ko - b[1].ko;
}), done = 0;
for (var i = 0; i < list.length && done < 3; i++) {
var gk2 = list[i][0], g = list[i][1], c = evCache.get(gk2);
if (!force && c && now - c.at < 8 * 6e4) continue;
var ev = null;
try {
ev = await H.loadEvent(g.picks[0], g.ko);
} catch (e) {
ev = null;
}
done++;
if (!ev) {
evCache.set(gk2, {
at: Date.now(),
parsed: null
});
continue;
}
var parsed = H.parseLines(ev.data, g.picks[0].league);
evCache.set(gk2, {
at: Date.now(),
parsed: parsed
});
g.picks.forEach(function(p) {
var mk = lc(p.marketKey), fid = H.clvField[mk];
if (ev.swapped && H.clvSwap[fid]) fid = H.clvSwap[fid];
var r = parsed[fid], lp = lineOf(p), side = H.pickSide(p);
if (!r || num(r.line) == null || lp == null) return;
var cur = Number(r.line), against = side === "OVER" ? cur - lp : lp - cur, proj = num(p.projection);
var edgeNow = proj == null ? null : side === "OVER" ? proj - cur : cur - proj, th = MOVE_TH[mk] || 1.5;
var level = edgeNow != null && edgeNow <= 0 ? "EDGE GONE" : against >= th ? "AGAINST" : -against >= th ? "IN FAVOR" : "STABLE";
var k = sigOf(p) || p.eventId + "|" + mk + "|" + lp;
watch.set(k, {
pick: p,
cur: cur,
lp: lp,
against: against,
edgeNow: edgeNow,
level: level,
at: Date.now()
});
if ((level === "EDGE GONE" || level === "AGAINST") && !alerted.has(k + "|" + level)) {
Promise.resolve(notify("alerts", level === "EDGE GONE" ? "⚠️ Too late for a new bet" : "📉 The line got harder", pickLabel(p) + " · was " + lp + ", now " + cur + " · " + matchLabel(p), "line-" + k)).then(function(ok) { if (ok) rememberAlert(k + "|" + level); });
}
});
await new Promise(function(res) {
setTimeout(res, 600);
});
}
lwLast = Date.now();
} catch (e) {} finally {
lwBusy = false;
}
}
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
