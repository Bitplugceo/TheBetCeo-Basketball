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
function renderCal() {
var c = calibration(ledgerRows(alState())), h = "";
h += '<div class="el-card"><div class="el-k">Do the numbers mean what they say?</div>';
h += '<p class="el-p">Predicted win chance vs what actually happened. If the engine says 60%, about 60 of 100 such picks should win.</p>';
c.notes.forEach(function(n) {
h += '<p class="el-p"><b>' + esc(n) + "</b></p>";
});
h += "</div>";
[ [ "last 1,000 picks", c.recentBuckets ] ].concat(c.all.dec > c.recent.dec ? [ [ "all picks", c.buckets ] ] : []).forEach(function(w) {
h += '<div class="el-card"><div class="el-k">By predicted probability \u00b7 ' + w[0] + '</div>';
w[1].forEach(function(b) {
if (!b.n) return;
h += '<div class="el-bar"><div class="el-bl">' + Math.round(b.lo * 100) + "NaN" + Math.round(b.hi * 100) + "% · n=" + b.n + "</div>" + '<div class="el-track"><div class="el-fill el-pred" style="width:' + Math.min(100, (b.avgP || 0) * 100) + '%"></div></div><div class="el-bv">predicted ' + pct(b.avgP) + "</div>" + '<div class="el-track"><div class="el-fill el-act" style="width:' + Math.min(100, (b.wr || 0) * 100) + '%"></div></div><div class="el-bv">actual ' + pct(b.wr) + "</div></div>";
});
h += "</div>";
});
h += '<div class="el-card"><div class="el-k">By grade</div>' + table([ "Grade", "N", "Predicted", "Actual" ], [ "A", "B", "C" ].map(function(g) {
var t = c.grades[g];
return "<tr><td>" + g + "</td><td>" + t.dec + "</td><td>" + pct(t.avgP) + "</td><td>" + pct(t.wr) + "</td></tr>";
})) + "</div>";
return h;
}
function renderPause() {
var map = scopes(true), list = Array.from(map.values()), h = "";
var paused = list.filter(function(s) {
return s.status === "PAUSED";
}).sort(function(a, b) {
return b.pausedAt - a.pausedAt;
});
var watch = list.filter(function(s) {
return s.status === "ACTIVE" && s.stats.dec >= 10 && s.stats.wr != null && s.stats.wr < .47;
}).sort(function(a, b) {
return a.stats.wr - b.stats.wr;
}).slice(0, 12);
h += '<div class="el-card"><div class="el-k">Automatic pause</div>';
h += '<p class="el-p">No buttons. When a league and market (or a market across all leagues) is clearly losing, the engine turns its picks into NO PLAY by itself and keeps scoring what they would have done. When that hidden record clearly recovers (the last ' + CFG.resumeMin + " shadow picks clear the bar and a sequential test favours recovery 19 to 1), it reopens by itself. After " + CFG.cooldownDays + " days it gets a fresh trial only if it has too few shadow picks to judge; with enough shadow picks only a recovery reopens it.</p>";
h += '<p class="el-p">Pause rules: league + market needs ' + CFG.lm.min + "+ settled picks, market-wide needs " + CFG.gm.min + "+. It pauses if the win rate is statistically below the minimum win rate (" + pct(CFG.minWin, 0) + "), or if only " + Math.round(CFG.lm.recentMax * 100) + "% of the last " + CFG.lm.recent + " won.</p>";
h += '<div class="el-grid"><div><span>Paused now</span><b class="' + (paused.length ? "el-neg" : "") + '">' + paused.length + "</b></div><div><span>Tracked scopes</span><b>" + list.length + "</b></div></div>";
h += "</div>";
if (paused.length) {
h += '<div class="el-card"><div class="el-k">On hold</div>' + table([ "Scope", "Why", "Since", "Recovery" ], paused.map(function(s) {
var sh = s.shadowStats;
return "<tr><td>" + esc(s.label) + "</td><td>" + esc(s.reason) + "</td><td>" + new Date(s.pausedAt).toLocaleDateString() + "</td><td>" + sh.dec + "/" + CFG.resumeMin + " tracked" + (sh.dec ? ", " + pct(sh.wr, 0) + " won" : "") + "</td></tr>";
})) + "</div>";
} else h += '<div class="el-card"><p class="el-p">Nothing is paused right now.</p></div>';
try {
var lgRows = list.filter(function(s) {
return s.type === "lg";
}).map(function(s) {
var rows = ledgerRows(alState()).filter(function(r) {
return r.play && r.league === s.league && r.result !== "PUSH";
}).sort(function(a, b) {
return a.settled - b.settled;
});
var be = CFG.minWin, blocks = [], i;
for (i = 0; i + 10 <= rows.length; i += 10) blocks.push(rows.slice(i, i + 10).filter(function(r) {
return r.result === "WIN";
}).length / 10);
var good = blocks.filter(function(x) {
return x >= be;
}).length, share = blocks.length ? good / blocks.length : null;
var mean = blocks.length ? blocks.reduce(function(a, x) {
return a + x;
}, 0) / blocks.length : 0, swing = blocks.length > 1 ? Math.sqrt(blocks.reduce(function(a, x) {
return a + (x - mean) * (x - mean);
}, 0) / blocks.length) : 0;
var cons = blocks.length < 2 ? "too early" : share >= .6 && swing <= .2 ? "consistent" : share < .4 || swing > .2 ? "inconsistent" : "mixed";
var t = tally(rows), state = s.status === "PAUSED" ? "⛔ PAUSED" : cons === "consistent" && t.dec >= CFG.lg.min && t.wr != null && t.wr >= be ? "🟢 TRUSTED" : t.dec < CFG.lg.min ? "NEW (learning)" : "OK";
return {
s: s,
t: t,
be: be,
cons: cons,
share: share,
blocks: blocks.length,
state: state
};
}).sort(function(a, b) {
return (a.s.status === "PAUSED" ? 0 : 1) - (b.s.status === "PAUSED" ? 0 : 1) || b.t.dec - a.t.dec;
});
h += '<div class="el-card"><div class="el-k">League trust</div><p class="el-p">Every league is also judged as a whole, all its markets together. With ' + CFG.lg.min + "+ settled picks it pauses when it wins statistically below the minimum win rate or only " + Math.round(CFG.lg.recentMax * 100) + "% of its last " + CFG.lg.recent + ". While paused it keeps being predicted in the background and comes back by itself once " + CFG.resumeMin + ' background picks recover. Consistent = 60%+ of its 10-pick blocks at or above the minimum win rate.</p>' + (lgRows.length ? table([ "League", "State", "Record", "Win% vs needs", "Consistency" ], lgRows.map(function(x) {
return "<tr><td>" + esc(x.s.label.replace(" (whole league)", "")) + "</td><td>" + x.state + "</td><td>" + x.t.w + "-" + x.t.l + "</td><td>" + pct(x.t.wr, 0) + " vs " + pct(x.be, 0) + "</td><td>" + esc(x.cons) + (x.blocks ? " (" + Math.round((x.share || 0) * 100) + "% of " + x.blocks + " blocks)" : "") + "</td></tr>";
})) : '<p class="el-p">No settled picks yet.</p>') + "</div>";
} catch (_lgE) {}
if (watch.length) {
h += '<div class="el-card"><div class="el-k">Watching</div><p class="el-p">Weak so far but not enough evidence to pause.</p>' + table([ "Scope", "Record", "Win%" ], watch.map(function(s) {
return "<tr><td>" + esc(s.label) + "</td><td>" + s.stats.w + "-" + s.stats.l + "</td><td>" + pct(s.stats.wr, 0) + "</td></tr>";
})) + "</div>";
}
return h;
}
function render() {
var body = $("elBody");
if (!body) return;
var tabs = $("elTabs");
if (tabs) Array.prototype.forEach.call(tabs.children, function(b) {
b.classList.toggle("on", b.getAttribute("data-t") === tab);
});
var html = "";
try {
var ext = extraTabs.filter(function(t) {
return t.id === tab;
})[0];
html = ext ? ext.fn() : tab === "clv" ? renderClv() : tab === "rec" ? renderRecords() : tab === "cal" ? renderCal() : renderPause();
} catch (e) {
html = '<div class="el-card"><p class="el-p">Could not build this view: ' + esc(e && e.message || e) + "</p></div>";
}
body.innerHTML = html;
try {
var ext2 = extraTabs.filter(function(t) {
return t.id === tab;
})[0];
if (ext2 && ext2.after) ext2.after(body);
} catch (_ea) {}
var cn = $("elCapNow");
if (cn) cn.onclick = async function() {
cn.disabled = true;
cn.textContent = "Capturing…";
try {
await captureClosing();
} catch (e) {}
render();
};
}
function ensureOverlay() {
var el = $("bbEdgeLab");
if (el) return el;
el = document.createElement("div");
el.id = "bbEdgeLab";
el.setAttribute("aria-hidden", "true");
el.innerHTML = '<div class="el-head"><span class="el-title">📈 Edge Lab</span><button type="button" class="el-x" id="elClose">✕</button></div>' + '<div class="el-tabs" id="elTabs"></div>' + '<div class="el-body" id="elBody"></div>';
document.body.appendChild(el);
buildTabs();
$("elClose").addEventListener("click", close);
$("elTabs").addEventListener("click", function(e) {
var t = e.target && e.target.getAttribute && e.target.getAttribute("data-t");
if (t) {
tab = t;
render();
var b = $("elBody");
if (b) b.scrollTop = 0;
}
});
return el;
}
function open(which) {
if (which) tab = [ "clv", "rec", "cal", "pause" ].includes(which) || extraTabs.some(function(t) { return t.id === which; }) ? which : "clv";
var el = ensureOverlay();
el.classList.add("open");
el.setAttribute("aria-hidden", "false");
var b = $("elBody");
if (b) b.innerHTML = '<div class="el-card"><p class="el-p">Loading…</p></div>';
setTimeout(render, 30);
}
function close() {
var el = $("bbEdgeLab");
if (el) {
el.classList.remove("open");
el.setAttribute("aria-hidden", "true");
}
}
