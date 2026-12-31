/* PART of index.html. Inside bbEdgeLabModule, piece 4 of 5. */
function registerTab(id, title, fn, after) {
extraTabs = extraTabs.filter(function(t) {
return t.id !== id;
});
extraTabs.push({
id: id,
title: title,
fn: fn,
after: after
});
var el = $("bbEdgeLab");
if (el) buildTabs();
}
function buildTabs() {
var host = $("elTabs");
if (!host) return;
var base = [ [ "clv", "CLV" ], [ "rec", "Records" ], [ "cal", "Calibration" ], [ "pause", "Auto-Pause" ] ].concat(extraTabs.map(function(t) {
return [ t.id, t.title ];
}));
host.innerHTML = base.map(function(t) {
return '<button type="button" data-t="' + t[0] + '">' + esc(t[1]) + "</button>";
}).join("");
}
function table(head, rows) {
return '<div class="el-wrap"><table class="el-tbl"><thead><tr>' + head.map(function(h) {
return "<th>" + esc(h) + "</th>";
}).join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
}
function cls(x) {
return x == null ? "" : x > 0 ? " el-pos" : x < 0 ? " el-neg" : "";
}
function renderClv() {
var d = clvData(), a = d.all, h = "";
h += '<div class="el-card"><div class="el-k">Closing line value</div>';
h += '<p class="el-p">Closing line = the last line the market showed before tip-off. If you took Over 72.5 and it closed at 74.5, you beat the close by +2.0 even if the game lost. Consistently beating it is the most reliable sign of real edge.</p>';
h += '<p class="el-p"><b>Auto-capture is on.</b> While the app is open in the 90 minutes before a game starts, it re-reads the bookmaker line every few minutes and keeps the last one. ' + d.awaiting + " pending pick" + (d.awaiting === 1 ? "" : "s") + " waiting. Last run: " + (capLast.at ? new Date(capLast.at).toLocaleTimeString() + " (" + capLast.captured + " captured)" : "not yet") + ".</p>";
h += '<button type="button" class="el-btn" id="elCapNow">Capture now</button></div>';
if (!a.n) {
h += '<div class="el-card"><p class="el-p">No line-based closing records captured yet.</p></div>';
return h;
}
h += '<div class="el-card"><div class="el-grid">' + '<div><span>Average CLV</span><b class="' + cls(a.avg).trim() + '">' + sgn(a.avg) + " pts</b></div>" + "<div><span>Beat the close</span><b>" + pct(a.beat, 0) + "</b></div>" + "<div><span>Captured (≤45 min)</span><b>" + d.fresh + "</b></div>" + "<div><span>Positive / flat / negative</span><b>" + a.pos + " / " + a.zero + " / " + a.neg + "</b></div></div>";
h += '<p class="el-p">Win rate when you beat the close: <b>' + pct(a.posRec.wr) + "</b> (" + a.posRec.w + "/" + a.posRec.n + "). When the line moved against you: <b>" + pct(a.negRec.wr) + "</b> (" + a.negRec.w + "/" + a.negRec.n + ").</p></div>";
h += '<div class="el-card"><div class="el-k">By market</div>' + table([ "Market", "N", "Avg CLV", "Beat close" ], d.markets.map(function(m) {
return "<tr><td>" + esc(label(m.market)) + "</td><td>" + m.n + '</td><td class="' + cls(m.avg).trim() + '">' + sgn(m.avg) + "</td><td>" + pct(m.beat, 0) + "</td></tr>";
})) + "</div>";
return h;
}
function recRow(name, t) {
return "<tr><td>" + esc(name) + "</td><td>" + t.n + "</td><td>" + t.w + "-" + t.l + "-" + t.p + "</td><td>" + pct(t.wr) + "</td></tr>";
}
/* the biggest groups; what does not fit stands together in the last row */
function topGroups(rows, keyFn, sortFn, n, draw) { var all = groupBy(rows, keyFn, sortFn), rest = all.slice(n), own = Object.create(null); rest.forEach(function (g) { own[g.k] = 1; }); return all.slice(0, n).map(draw).concat(rest.length ? [recRow("and " + rest.length + " more", tally(rows.filter(function (r) { return own[keyFn(r)] === 1; })))] : []); }
function groupBy(rows, keyFn, sortFn) {
var m = Object.create(null);
rows.forEach(function(r) {
var k = keyFn(r);
(m[k] = m[k] || []).push(r);
});
return Object.keys(m).map(function(k) {
return {
k: k,
t: tally(m[k])
};
}).sort(sortFn || function(a, b) {
return b.t.n - a.t.n;
});
}
function renderRecords() {
var rows = ledgerRows(alState()).filter(function(r) {
return r.play;
}), all = tally(rows), h = "", head = [ "Group", "N", "W-L-P", "Win%" ];
h += '<div class="el-card"><div class="el-k">Records</div><div class="el-grid"><div><span>Settled picks</span><b>' + all.n + "</b></div><div><span>W-L-P</span><b>" + all.w + "-" + all.l + "-" + all.p + "</b></div><div><span>Win rate</span><b>" + pct(all.wr) + "</b></div></div></div>";
if (!rows.length) return h + '<div class="el-card"><p class="el-p">No settled picks in the ledger yet.</p></div>';
h += '<div class="el-card"><div class="el-k">By market</div>' + table(head, groupBy(rows, function(r) {
return r.market;
}, function(a, b) {
return b.t.n - a.t.n;
}).map(function(g) {
return recRow(label(g.k), g.t);
})) + "</div>";
h += '<div class="el-card"><div class="el-k">By league</div>' + table(head, topGroups(rows, function(r) {
return r.league;
}, function(a, b) {
return b.t.n - a.t.n;
}, 18, function(g) {
return recRow(g.k.toUpperCase().replace(/_/g, " "), g.t);
})) + "</div>";
h += '<div class="el-card"><div class="el-k">By grade</div>' + table(head, groupBy(rows, function(r) {
return r.grade;
}, function(a, b) {
return a.k < b.k ? -1 : 1;
}).map(function(g) {
return recRow("Grade " + g.k, g.t);
})) + "</div>";
return h;
}
