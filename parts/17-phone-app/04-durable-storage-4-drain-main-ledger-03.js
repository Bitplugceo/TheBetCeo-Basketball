/* PART of index.html. Inside bbDurableInstall, piece 4 of 6. */
function drainMainLedger(maxMs) {
return new Promise(function(res0) {
var t0 = now(), ov = null;
try {
ov = document.createElement("div");
ov.setAttribute("style", "position:fixed;left:0;right:0;top:0;z-index:2147483600;background:#0f172a;color:#fff;padding:12px;font:14px -apple-system,system-ui,sans-serif;text-align:center;border-bottom:2px solid #38bdf8");
ov.textContent = "Saving restored runs… do not close this page";
document.body.appendChild(ov);
} catch (_e) {}
var res = function(v) {
try {
if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
} catch (_e) {}
res0(v);
};
var check = function() {
var g = null;
try {
g = window.bbALGetState && window.bbALGetState();
} catch (_e) {}
var want = g && g.batches ? g.batches.length : 0;
if (!window.indexedDB || !want) {
res(true);
return;
}
var rq;
try {
rq = indexedDB.open("BB_AUTONOMOUS_LEARNER_DB_V1");
} catch (_e) {
res(false);
return;
}
rq.onupgradeneeded = function() {
rq.transaction.abort();
};
rq.onerror = function() {
res(false);
};
rq.onsuccess = function() {
var db = rq.result, n = 0;
try {
var store = db.transaction([ "batches" ], "readonly").objectStore("batches");
var c = typeof store.getAllKeys === "function" ? store.getAllKeys() : store.count();
c.onsuccess = function() {
var exact = false;
if (Array.isArray(c.result)) {
var ids = new Set(c.result.map(String));
exact = (g.batches || []).every(function(b) {
return b && b.id && ids.has(String(b.id));
});
n = c.result.length;
} else {
n = c.result || 0;
exact = n >= want;
}
try {
db.close();
} catch (_e) {}
try {
if (ov) ov.textContent = "Saving restored runs… " + n + " / " + want + " — do not close this page";
} catch (_e) {}
if (exact) res(true); else if (maxMs && now() - t0 > maxMs) res(false); else setTimeout(check, 700);
};
c.onerror = function() {
try {
db.close();
} catch (_e) {}
res(false);
};
} catch (_e) {
try {
db.close();
} catch (_f) {}
res(false);
}
};
};
check();
});
}
/* what is broken in a backup file, in words; "" when it is whole. Old files have no part for the picks or the runs */
function brokenPart(d) {
var plain = function(o) { return !!o && typeof o === "object" && !Array.isArray(o); };
if (!plain(d.ls)) return "the saved items are missing";
if (d.big != null && (!plain(d.big) || Object.keys(d.big).some(function(k) { var o = null; try { o = JSON.parse(d.big[k]); } catch (_e) {} return !!BIG[k] && !(plain(o) && plain(o.games)); }))) return "the team memory can not be read";
if (d.ledger != null && (!plain(d.ledger) || d.ledger.batches != null && (!Array.isArray(d.ledger.batches) || d.ledger.batches.some(function(b) { return !plain(b) || !b.id || !Array.isArray(b.markets); })) || d.ledger.learner != null && !plain(d.ledger.learner))) return "the learner runs can not be read";
if (d.tracker != null && (!plain(d.tracker) || !Array.isArray(d.tracker.activePicks) || !Array.isArray(d.tracker.archivedPicks))) return "the picks can not be read";
return "";
}
