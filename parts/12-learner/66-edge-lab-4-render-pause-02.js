/* PART of index.html. Inside bbEdgeLabModule, piece 4 of 5. */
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
h += '<p class="el-p">You can release any paused league or market yourself with its Release button below; it reopens at once, starts fresh, shadow learning continues, and auto-pause can pause it again on new evidence. When a league and market (or a market across all leagues) is clearly losing, the engine turns its picks into NO PLAY by itself and keeps scoring what they would have done. When that hidden record clearly recovers (the last ' + CFG.resumeMin + " shadow picks clear the bar and a sequential test favours recovery 19 to 1), it reopens by itself. After " + CFG.cooldownDays + " days it gets one quiet fresh trial only if it has too few shadow picks to judge, and that trial cannot lock back instantly: it is judged only after " + CFG.resumeMin + " new decided picks. With enough shadow picks only a recovery reopens it.</p>";
h += '<p class="el-p">Pause rules: league + market needs ' + CFG.lm.min + "+ settled picks, market-wide needs " + CFG.gm.min + "+. It pauses if the win rate is statistically below the minimum win rate (" + pct(CFG.minWin, 0) + "), or if only " + Math.round(CFG.lm.recentMax * 100) + "% of the last " + CFG.lm.recent + " won.</p>";
h += '<div class="el-grid"><div><span>Paused now</span><b class="' + (paused.length ? "el-neg" : "") + '">' + paused.length + "</b></div><div><span>Tracked scopes</span><b>" + list.length + "</b></div></div>";
h += "</div>";
if (paused.length) {
h += '<div class="el-card"><div class="el-k">On hold</div>' + table([ "Scope", "Why", "Since", "Recovery", "Owner" ], paused.map(function(s) {
var sh = s.shadowStats;
return "<tr><td>" + esc(s.label) + "</td><td>" + esc(s.reason) + "</td><td>" + new Date(s.pausedAt).toLocaleDateString() + "</td><td>" + sh.dec + "/" + CFG.resumeMin + " tracked" + (sh.dec ? ", " + pct(sh.wr, 0) + " won" : "") + '</td><td><button type="button" class="el-release" data-release="' + esc(s.key) + '">Release</button></td></tr>';
})) + "</div>";
} else h += '<div class="el-card"><div class="el-k">On hold</div><p class="el-p">Nothing is paused right now on this device. When a league or market is paused, it stands here with its Release button.</p></div>';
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
h += '<div class="el-card"><div class="el-k">League trust</div><p class="el-p">Every league is also judged as a whole, all its markets together. With ' + CFG.lg.min + "+ settled picks it pauses when it wins statistically below the minimum win rate or only " + Math.round(CFG.lg.recentMax * 100) + "% of its last " + CFG.lg.recent + ". While paused it keeps being predicted in the background and comes back by itself once " + CFG.resumeMin + ' background picks recover. Consistent = 60%+ of its 10-pick blocks at or above the minimum win rate.</p>' + (lgRows.length ? table([ "League", "State", "Record", "Win% vs needs", "Consistency", "Owner" ], lgRows.map(function(x) {
return "<tr><td>" + esc(x.s.label.replace(" (whole league)", "")) + "</td><td>" + x.state + "</td><td>" + x.t.w + "-" + x.t.l + "</td><td>" + pct(x.t.wr, 0) + " vs " + pct(x.be, 0) + "</td><td>" + esc(x.cons) + (x.blocks ? " (" + Math.round((x.share || 0) * 100) + "% of " + x.blocks + " blocks)" : "") + "</td><td>" + (x.s.status === "PAUSED" ? '<button type="button" class="el-release" data-release="' + esc(x.s.key) + '">Release</button>' : "") + "</td></tr>";
})) : '<p class="el-p">No settled picks yet.</p>') + "</div>";
} catch (_lgE) {}
if (watch.length) {
h += '<div class="el-card"><div class="el-k">Watching</div><p class="el-p">Weak so far but not enough evidence to pause.</p>' + table([ "Scope", "Record", "Win%" ], watch.map(function(s) {
return "<tr><td>" + esc(s.label) + "</td><td>" + s.stats.w + "-" + s.stats.l + "</td><td>" + pct(s.stats.wr, 0) + "</td></tr>";
})) + "</div>";
}
return h;
}
