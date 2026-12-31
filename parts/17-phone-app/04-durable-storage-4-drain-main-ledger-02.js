/* PART of index.html. Inside bbDurableInstall, piece 4 of 6. */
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
