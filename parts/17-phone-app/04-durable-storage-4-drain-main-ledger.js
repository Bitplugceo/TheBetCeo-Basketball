/* PART of index.html. Inside bbDurableInstall, piece 4 of 6. */
function trackerNow() {
  var t = null; try { t = g_trackerState; } catch (_e) {}
  var n = function (x) { return x ? (x.activePicks || []).length + (x.archivedPicks || []).length : 0; }, w = window.__bbTrackerHydratedState;
  if (!n(t) && n(w)) t = w;
  return t && typeof t === "object" ? t : null;
}
function trackerWait() { var p = null; try { p = g_trackerHydratePromise; } catch (_e) {} return p ? Promise.race([ Promise.resolve(p).catch(function () {}), new Promise(function (r) { setTimeout(r, 4000); }) ]) : null; }
async function trackerBack(t) {
  if (!t || typeof t !== "object" || !Array.isArray(t.activePicks) && !Array.isArray(t.archivedPicks)) return;
  await trackerWait();
  g_trackerState = mergeTrackerStates(trackerNow() || {}, normalizeTrackerState(t));
  await saveTrackerStateToLocal();
}
function collectLs() {
var out = {};
if (!ls) return out;
for (var i = 0; i < ls.length; i++) {
var k = ls.key(i);
if (k == null || skipKey(k) || BIG[k] || NEVER_IN_FILE.test(k) || OTHER_ENGINE.test(k)) continue;
var v = lsGet(k);
if (v != null) out[k] = v;
}
Object.keys(overflow).forEach(function(k) {
if (!skipKey(k) && !BIG[k] && !NEVER_IN_FILE.test(k) && !OTHER_ENGINE.test(k)) out[k] = overflow[k];
});
return out;
}
function alHash36(s) {
var h = 2166136261;
var t = String(s || "");
for (var i = 0; i < t.length; i++) {
h ^= t.charCodeAt(i);
h = Math.imul(h, 16777619);
}
return (h >>> 0).toString(36);
}
function buildBackup() {
var big = {};
Object.keys(BIG).forEach(function(k) {
var v = getBig(k);
if (v != null) big[k] = v;
});
var led = {
batches: [],
learner: {}
};
try {
var g = window.bbALGetState && window.bbALGetState();
if (g) {
var reg = {}, rows = [];
(Array.isArray(g.batches) ? g.batches : []).forEach(function(b) {
var cs = b && b.configSnapshot;
if (cs && Array.isArray(cs.tunables) && cs.tunables.length) {
var j = JSON.stringify(cs.tunables);
var hk = alHash36(j) + "-" + j.length;
reg[hk] = cs.tunables;
rows.push(Object.assign({}, b, {
configSnapshot: Object.assign({}, cs, {
tunables: undefined,
tunablesHash: hk
})
}));
} else rows.push(b);
});
led.batches = rows;
led.tunableRegistry = reg;
led.runCount = rows.length;
led.learner = {
mode: g.mode,
thresholdMultipliers: g.thresholdMultipliers,
models: g.models,
changes: g.changes,
canaries: g.canaries,
lastTrainingAt: g.lastTrainingAt,
lastTrainingSettledKeys: g.lastTrainingSettledKeys,
lastTrainingSummary: g.lastTrainingSummary
};
}
} catch (_e) {}
return {
format: "BB_FULL_BACKUP_V1",
exportedAt: (new Date).toISOString(),
note: "Backup in one file: saved app data, tracked picks, team-results memory, learner settings, ALL learner runs, the Auto Parlay and the Omega store. Not in it: the unlock and the cloud key, caches, the copy of the screen and the ready predictions. Restore this single file on any device.",
ls: collectLs(),
tracker: trackerNow(),
big: big,
ledger: led
};
}
function setLastBackup() {
st.lastBackup = now();
try {
lsSet("BB_DUR_LAST_BACKUP", String(st.lastBackup));
} catch (_e) {}
tx([ "meta" ], "readwrite", function(t) {
t.objectStore("meta").put(st.lastBackup, "lastBackup");
});
}
function ledgerFollowUp() {
try {
alert("Backup saved. This one file holds the app data, tracked picks, team memory, learner settings, all learner runs, Auto Parlay and Omega. Not in it: the unlock and the cloud key, caches and the ready predictions. Keep it in Files/iCloud.");
} catch (_e) {}
}
function backupNow() {
const wait = trackerWait();
return wait ? wait.then(backupGo) : backupGo();
}
/* the two stores that live beside the saved app data: every value under its name */
var KV_FILES = [ "BB_AUTOPARLAY_DB", "BB_OMEGA_DB_V1" ];
function kvFile(name, values) {
return new Promise(function(res) {
var out = {}, end = function(v) { clearTimeout(clock); res(v); }, clock = setTimeout(function() { res(null); }, 4e3), rq;
try { rq = indexedDB.open(name); } catch (_e) { end(null); return; }
rq.onupgradeneeded = function() { try { rq.result.createObjectStore("kv"); } catch (_e) {} };
rq.onerror = rq.onblocked = function() { end(null); };
rq.onsuccess = function() {
var db = rq.result, close = function(v) { try { db.close(); } catch (_e) {} end(v); };
try {
var tx = db.transaction("kv", values ? "readwrite" : "readonly"), st = tx.objectStore("kv");
if (values) Object.keys(values).forEach(function(k) { st.put(values[k], k); });
else st.openCursor().onsuccess = function(e) { var c = e.target.result; if (c) { out[String(c.key)] = c.value; c.continue(); } };
tx.oncomplete = function() { close(values ? true : out); };
tx.onerror = tx.onabort = function() { close(null); };
} catch (_e) { close(null); }
};
});
}
async function exportIdbStores() {
var out = {};
for (var i = 0; i < KV_FILES.length; i++) { var v = await kvFile(KV_FILES[i]); if (v && Object.keys(v).length) out[KV_FILES[i]] = v; }
return out;
}
async function importIdbStores(all) {
for (var i = 0; i < KV_FILES.length; i++) { var v = all && all[KV_FILES[i]]; if (v && typeof v === "object" && !Array.isArray(v)) await kvFile(KV_FILES[i], v); }
}
async function backupGo() {
var stores = await exportIdbStores().catch(function() { return {}; });
return new Promise(function(res) {
var payload;
try {
payload = JSON.stringify(Object.assign(buildBackup(), { idb: stores }));
} catch (e) {
alert("Backup failed: " + String(e && e.message || e));
res(false);
return;
}
var name = "bb-full-backup-" + (new Date).toISOString().slice(0, 10) + ".json";
var file = null;
try {
file = new File([ payload ], name, {
type: "application/json"
});
} catch (_e) {}
function dl() {
try {
var blob = new Blob([ payload ], {
type: "application/json;charset=utf-8"
}), url = URL.createObjectURL(blob), a = document.createElement("a");
a.href = url;
a.download = name;
a.style.display = "none";
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(function() {
URL.revokeObjectURL(url);
}, 4e3);
setLastBackup();
ledgerFollowUp();
res(true);
} catch (e) {
alert("Backup failed: " + String(e && e.message || e));
res(false);
}
}
try {
if (file && navigator.canShare && navigator.canShare({
files: [ file ]
}) && navigator.share) {
navigator.share({
files: [ file ],
title: "Basketball engine backup"
}).then(function() {
setLastBackup();
ledgerFollowUp();
res(true);
}).catch(function(e) {
if (e && e.name === "AbortError") res(false); else dl();
});
return;
}
} catch (_e) {}
dl();
});
}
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
