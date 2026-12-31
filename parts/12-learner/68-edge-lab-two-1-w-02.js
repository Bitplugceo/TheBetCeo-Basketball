/* PART of index.html. Inside bbEdgeLab2Module, piece 1 of 4. */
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
