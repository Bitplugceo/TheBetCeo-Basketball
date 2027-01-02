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
if (String(title).indexOf("🏀") < 0) title = "🏀 Basketball · " + title;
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
function pay(k) { var o = owed[k]; if (!o || o.busy) return; if (Date.now() - o.at > 36e5 || window.__appPushOn) { delete owed[k]; return; } o.busy = true; notify("settled", o.title, o.body, "bb-settled-summary").then(function (ok) { o.busy = false; if (ok && owed[k] === o) delete owed[k]; }); }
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
