/* PART of index.html. */
(function() {
"use strict";
function esc(s) {
return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#39;");
}
function readArr() {
try {
var a = JSON.parse(localStorage.getItem("BB_SHADOW_BLOCKED") || "[]");
return Array.isArray(a) ? a.filter(function(e) { return e && typeof e === "object" && !Array.isArray(e); }) : [];
} catch (e) {
return [];
}
}
function agg(list) {
var settled = list.filter(function(e) {
return e && (e.result === "WOULD_WIN" || e.result === "WOULD_LOSE");
});
var w = settled.filter(function(e) {
return e.result === "WOULD_WIN";
}).length;
var push = list.filter(function(e) {
return e && e.result === "PUSH";
}).length;
var voided = list.filter(function(e) {
return e && (e.result === "VOID" || e.result === "CANCELLED");
}).length;
return {
total: list.length,
void: voided,
settled: settled.length,
wouldWin: w,
wouldLose: settled.length - w,
push: push,
pending: list.length - settled.length - push - voided,
wouldWinRate: settled.length ? w / settled.length : null
};
}
function stats() {
var arr = readArr();
var h2h = arr.filter(function(e) {
return e && e.origin === "BB_LAST5_H2H_VETO";
});
var byMarket = {};
h2h.forEach(function(e) {
var k = String(e.marketKey || "?").toUpperCase();
byMarket[k] = byMarket[k] || {
n: 0,
w: 0,
l: 0,
p: 0
};
var b = byMarket[k];
b.n++;
if (e.result === "WOULD_WIN") b.w++; else if (e.result === "WOULD_LOSE") b.l++; else if (e.result === "PUSH") b.p++;
});
return {
all: agg(arr),
h2hVeto: agg(h2h),
byMarket: byMarket
};
}
window.bbShadow = {
stats: stats,
list: readArr
};
function table(head, rows) {
return '<div class="el-wrap"><table class="el-tbl"><thead><tr>' + head.map(function(h) {
return "<th>" + esc(h) + "</th>";
}).join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
}
function renderTab() {
var st = stats();
var pct = function(x) {
return x == null || !isFinite(x) ? "NaN" : Math.round(x * 1e3) / 10 + "%";
};
var h = '<div class="el-card"><div class="el-k">Shadow ledger — vetoed picks, settled for real</div>';
h += '<p class="el-p">Every pick the rule on the meetings turned into NO PLAY is logged here and settled against the real result. "Would-win rate" is how often the veto threw away a pick that would have won — if it stays high, the veto is costing good picks. Trap-gate blocks are logged in the same ledger.</p>';
var g = function(label, a) {
return '<div class="el-grid"><div><span>' + label + " logged</span><b>" + a.total + "</b></div><div><span>Settled</span><b>" + a.settled + "</b></div><div><span>Would win</span><b>" + a.wouldWin + "</b></div><div><span>Would lose</span><b>" + a.wouldLose + "</b></div><div><span>Push</span><b>" + a.push + "</b></div><div><span>Pending</span><b>" + a.pending + "</b></div><div><span>Would-win rate</span><b>" + pct(a.wouldWinRate) + "</b></div></div>";
};
h += g("H2H-vetoed", st.h2hVeto);
h += g("All shadow", st.all);
var keys = Object.keys(st.byMarket);
if (keys.length) {
h += table([ "Market", "N", "Would W-L-P" ], keys.map(function(k) {
var b = st.byMarket[k];
return "<tr><td>" + esc(k) + "</td><td>" + b.n + "</td><td>" + b.w + "-" + b.l + "-" + b.p + "</td></tr>";
}));
} else h += '<p class="el-p">No H2H-vetoed picks logged yet — it fills in as the rule on the meetings stops picks.</p>';
var rows = readArr().slice(-40).reverse();
if (rows.length) {
h += table([ "When", "Origin", "Market", "Pick", "Support", "Result" ], rows.map(function(e) {
var known = function(v) { return v != null && v !== "" && Number.isFinite(Number(v)); }, of = e.h2h && (known(e.h2h.decided) && Number(e.h2h.decided) > 0 ? e.h2h.decided : known(e.h2h.used) && Number(e.h2h.used) > 0 ? e.h2h.used : null);
var sup = e.h2h && known(e.h2h.hits) && of != null ? e.h2h.hits + "/" + of + (known(e.h2h.requiredHits) ? " (need " + e.h2h.requiredHits + ")" : "") : "NaN";
return "<tr><td>" + esc(new Date(e.ts || 0).toLocaleString([], { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })) + "</td><td>" + esc(e.origin === "BB_LAST5_H2H_VETO" ? "H2H veto" : !e.origin || e.origin === "BB_TRAP_GATE" ? "Trap gate" : "Other") + "</td><td>" + esc(String(e.marketKey || "").toUpperCase()) + "</td><td>" + esc((e.side || "") + " " + (Number.isFinite(Number(e.line)) ? e.line : "")) + "</td><td>" + esc(sup) + "</td><td>" + esc(e.result || "pending") + "</td></tr>";
}));
}
h += "</div>";
return h;
}
try {
if (window.bbEdgeLab && typeof window.bbEdgeLab.registerTab === "function") window.bbEdgeLab.registerTab("shadow", "Shadow", renderTab);
} catch (e) {}
})();
