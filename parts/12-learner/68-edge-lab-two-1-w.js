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
