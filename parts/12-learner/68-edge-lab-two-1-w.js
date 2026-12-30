/* PART of index.html. Inside bbEdgeLab2Module, piece 1 of 4. */
(function bbEdgeLab2Module() {
"use strict";
if (typeof window === "undefined" || window.bbWorker) return;
var EL = window.bbEdgeLab;
if (!EL || !EL.helpers) return;
var H = EL.helpers, P = EL._pure;
var num = H.num, lc = H.lc, esc = H.esc, pct = H.pct, fx = H.fx, sgn = H.sgn, table = H.table, label = H.label;
function ago(ms) {
if (!ms) return "never";
var s = Math.max(0, Math.round((Date.now() - ms) / 1e3));
if (s < 60) return s + "s ago";
if (s < 3600) return Math.round(s / 60) + " min ago";
if (s < 86400) return Math.round(s / 3600) + " h ago";
return Math.round(s / 86400) + " d ago";
}
var SKEY = "BB_EL_SETTINGS_V1";
var DEF = {
notify: {
alerts: true,
settled: true,
pause: true
}
};
function loadS() {
var o = {};
try {
o = JSON.parse(localStorage.getItem(SKEY) || "{}") || {};
} catch (e) {
o = {};
}
return {
notify: Object.assign({}, DEF.notify, o.notify || {})
};
}
function saveS(s) {
try {
localStorage.setItem(SKEY, JSON.stringify(s));
} catch (e) {}
}
var W = function() {
var worker = null, seq = 0, pend = new Map, broken = false, restUntil = 0, defs = {}, stats = {
jobs: 0,
fallbacks: 0
};
var SRC = 'var fns={};onmessage=function(e){var d=e.data;try{if(d.t==="def"){fns[d.n]=(0,eval)("("+d.s+")");postMessage({id:d.id,ok:true});return;}var r=fns[d.n].apply(null,d.a);postMessage({id:d.id,ok:true,r:r});}catch(err){postMessage({id:d.id,ok:false,e:String(err&&err.message||err)});}};';
function fail(slow) {
if (slow) restUntil = Date.now() + 6e4; else broken = true;
try {
if (worker) worker.terminate();
} catch (e) {}
worker = null;
pend.forEach(function(p) {
clearTimeout(p.to);
p.rej(new Error("worker failed"));
});
pend.clear();
}
function send(msg, timeout) {
return new Promise(function(res, rej) {
if (!worker) {
rej(new Error("no worker"));
return;
}
var id = ++seq;
msg.id = id;
var to = setTimeout(function() {
pend.delete(id);
rej(new Error("worker timeout"));
fail(true);
}, timeout || 2e4);
pend.set(id, {
res: res,
rej: rej,
to: to
});
try {
worker.postMessage(msg);
} catch (e) {
clearTimeout(to);
pend.delete(id);
rej(e);
}
});
}
function start() {
if (worker) return true;
if (broken || Date.now() < restUntil) return false;
try {
if (typeof Worker === "undefined" || typeof Blob === "undefined" || !window.URL || !URL.createObjectURL) {
broken = true;
return false;
}
worker = new Worker(URL.createObjectURL(new Blob([ SRC ], {
type: "application/javascript"
})));
worker.onmessage = function(ev) {
var d = ev.data || {}, p = pend.get(d.id);
if (!p) return;
pend.delete(d.id);
clearTimeout(p.to);
if (d.ok) p.res(d.r); else p.rej(new Error(d.e || "worker error"));
};
worker.onerror = function() {
fail();
};
Object.keys(defs).forEach(function(n) {
send({
t: "def",
n: n,
s: defs[n]
}, 8e3).catch(function() {});
});
return true;
} catch (e) {
broken = true;
worker = null;
return false;
}
}
return {
ok: function() {
return !broken && (!!worker || start());
},
define: function(name, fn) {
var src = typeof fn === "function" ? fn.toString() : String(fn);
if (defs[name] === src) return Promise.resolve();
defs[name] = src;
if (start()) return send({
t: "def",
n: name,
s: src
}, 8e3).catch(function() {});
return Promise.resolve();
},
call: function(name, args, timeout) {
stats.jobs++;
if (!start()) {
stats.fallbacks++;
return Promise.reject(new Error("worker unavailable"));
}
return send({
t: "run",
n: name,
a: args || []
}, timeout).catch(function(e) {
stats.fallbacks++;
throw e;
});
},
status: function() {
return {
running: !!worker,
broken: broken,
jobs: stats.jobs,
fallbacks: stats.fallbacks
};
}
};
}();
window.bbWorker = W;
var scopesJobDefined = false, refreshing = false;
function scopesSource() {
var fns = [ P.pct, P.label, H.wilson, P.tally, P.winReset, P.winPush, P.triggerFromState, P.recoverCheck, P.replayScope, P.computeScopes ];
return "function(rows,now,CFGv){var CFG=CFGv;var DAY=86400000;\n" + fns.map(function(f) {
return f.toString();
}).join("\n") + "\nreturn Array.from(computeScopes(rows,now).entries());}";
}
window.bbEdgeLab.scopesSource = scopesSource;
function onScopes(map) {
try {
var now = {}, key = "BB_EL_PAUSED_SEEN", prev = null;
map.forEach(function(st, k) {
if (st.status === "PAUSED") now[k] = st.label;
});
try {
prev = JSON.parse(localStorage.getItem(key) || "null");
} catch (e) {
prev = null;
}
if (prev && typeof prev === "object") {
Object.keys(now).forEach(function(k) {
if (!prev[k]) notify("pause", "⏸ Auto-paused", now[k] + " is on hold until it recovers.", "pause-" + k);
});
Object.keys(prev).forEach(function(k) {
if (!now[k]) notify("pause", "▶ Market reopened", prev[k] + (map.get(k) && map.get(k).note === "recovered" ? " recovered and is back in play." : " is back in play on trial. It has not shown a recovery yet."), "resume-" + k);
});
}
localStorage.setItem(key, JSON.stringify(now));
} catch (e) {}
}
function refreshScopes() {
if (refreshing) return;
refreshing = true;
var rows, sig, now = Date.now();
try {
sig = EL.scopeSig();
rows = P.ledgerRows(H.alState());
} catch (e) {
refreshing = false;
return;
}
var job;
if (W.ok()) {
if (!scopesJobDefined) {
scopesJobDefined = true;
W.define("edgeScopes", scopesSource());
}
job = W.call("edgeScopes", [ rows, now, EL.config ], 3e4).then(function(entries) {
return new Map(entries);
});
} else job = Promise.reject(new Error("no worker"));
job.catch(function() {
return P.computeScopes(rows, now);
}).then(function(map) {
EL.setScopeCache(map, sig);
onScopes(map);
}).catch(function() {}).then(function() {
refreshing = false;
});
}
EL.setAsyncRefresher(refreshScopes);
function pool() {
try {
return typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : [];
} catch (e) {
return [];
}
}
function active() {
try {
return (AppState.tracker.state.activePicks || []).filter(Boolean);
} catch (e) {
return [];
}
}
function pending() {
return active().filter(function(p) {
return String(p.resultStatus || "pending").toLowerCase() === "pending";
});
}
function koOf(p) {
return typeof safeParseDate === "function" ? safeParseDate(p.eventDate) : Date.parse(p.eventDate);
}
function sigOf(p) {
try {
return typeof makeTrackedSignature === "function" ? makeTrackedSignature(p) : p.signature || p.pickId || "";
} catch (e) {
return p.signature || "";
}
}
function gradeOf(p) {
var g = String(p.confidenceGrade || p.confidence || "").toUpperCase().trim();
return /^[ABC]/.test(g) ? g.charAt(0) : "NaN";
}
function pickLabel(p) {
return String(p.marketName || label(lc(p.marketKey))).split("<")[0].trim() + " " + String(p.pick || p.displayPick || "").trim();
}
function matchLabel(p) {
return (p.homeTeam && (p.homeTeam !== "—" && p.homeTeam !== "NaN") ? p.homeTeam : "A") + " vs " + (p.awayTeam && (p.awayTeam !== "—" && p.awayTeam !== "NaN") ? p.awayTeam : "B");
}
function lineOf(p) {
return num(p.lineAtPick != null ? p.lineAtPick : p.line);
}
function dq(info) {
info = info || {};
var tier = lc(info.sampleTier), score = 0;
if (tier === "full") score += 2; else if (tier === "thin") score += 1;
if (info.hasH2H) score += 1;
if (tier !== "full" && tier !== "thin" && tier !== "insufficient") return null;
var lvl = tier === "insufficient" ? "LOW" : score >= 3 ? "HIGH" : score === 2 ? "MEDIUM" : "LOW";
var why = "Recent games: " + (tier === "full" ? "5+ for each team" : tier === "thin" ? "small sample" : "too few") + " · H2H: " + (info.hasH2H ? "yes" : "none recent");
return {
level: lvl,
score: score,
tier: tier,
h2h: !!info.hasH2H,
why: why
};
}
function dqOfPick(p) {
if (p && p.dataQuality && /^(HIGH|MEDIUM|LOW)$/.test(p.dataQuality.level)) return p.dataQuality;
return dq({
sampleTier: p && p.sampleTier,
hasH2H: p && (p.hasH2H != null ? p.hasH2H : p.snapshot && p.snapshot.hasH2H)
});
}
window.bbDqChipHtml = function(p) {
try {
return DataQuality.html(p);
} catch (e) {
return "";
}
};
