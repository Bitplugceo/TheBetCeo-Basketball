/* PART of index.html. Inside bbDurableInstall, piece 3 of 6. */
function syncLedger(api) {
return hydrate().then(function() {
var pend = Object.keys(pendingDeletes());
return pend.length ? deleteBatches(pend) : true;
}).then(function() {
return openDb();
}).then(function(db) {
if (!db) return null;
return tx([ "ledger" ], "readonly", function(t) {
return reqP(t.objectStore("ledger").count());
});
}).then(function(cnt) {
var mirrorN = Number(cnt) || 0, local = api.getBatches() || [], pendNow = pendingDeletes();
st.ledgerMirror = mirrorN;
if (mirrorN > 0) {
return tx([ "ledger", "meta" ], "readonly", function(t) {
var out = { keys: [], meta: null }, kr = t.objectStore("ledger").getAllKeys(), mr = t.objectStore("meta").get("ledgerMeta");
kr.onsuccess = function() { out.keys = kr.result || []; };
mr.onsuccess = function() { out.meta = mr.result || null; };
return out;
}).then(function(out) {
if (!out) return;
var have = new Set(local.map(function(b) { return b && b.id; }).filter(Boolean)), wasEmpty = local.length === 0, added = 0;
var mirrorIds = new Set(out.keys), wanted = out.keys.filter(function(id) { return id && !have.has(id) && !hasOwn.call(pendNow, String(id)) && !deletedThisSession[String(id)]; });
var missing = local.filter(function(b) { return b && b.id && !mirrorIds.has(b.id); });
var pull = function() {
if (!wanted.length) return Promise.resolve();
var part = wanted.splice(0, 50);
return tx([ "ledger" ], "readonly", function(t) {
var rows = [], s = t.objectStore("ledger");
part.forEach(function(id) { var g = s.get(id); g.onsuccess = function() { if (g.result && g.result.id) rows.push(g.result); }; });
return rows;
}).then(function(rows) { (rows || []).forEach(function(b) { if (have.has(b.id)) return; have.add(b.id); api.add(b); added++; }); return pull(); });
};
var push = function() {
if (!missing.length) return Promise.resolve();
var part = missing.splice(0, 150);
return tx([ "ledger" ], "readwrite", function(t) { var s2 = t.objectStore("ledger"); part.forEach(function(b) { s2.put(b); }); }).then(written).then(push);
};
return pull().then(function() {
if (added && wasEmpty && out.meta) { try { api.mergeMeta(out.meta); } catch (_e) {} }
st.ledgerRecovered = (st.ledgerRecovered || 0) + added;
if (added) { try { api.finish(added); } catch (_e) {} }
return push();
}).then(countLedger);
});
}
if (local.length > mirrorN) {
var i = 0, chunk = 150;
var step = function() {
if (i >= local.length) return Promise.resolve();
var part = local.slice(i, i + chunk);
i += chunk;
return tx([ "ledger" ], "readwrite", function(t) {
var s = t.objectStore("ledger");
part.forEach(function(b) {
if (b && b.id) s.put(b);
});
}).then(written).then(step);
};
return step().then(countLedger);
}
}).catch(function(e) {
st.error = String(e && e.message || e);
});
}
/* Design: the backup file holds the tracked picks too, and never the unlock or a cloud key: a file that is sent around must open nothing. A restore puts the
   picks of the file together with those on this phone; a pick deleted here stays deleted. */
var NEVER_IN_FILE = /^(engineUnlock|engineLockFails|BB_LOCK_TOKEN|BB_CLOUD_TOKEN|IH_LOCK_TOKEN|IH_CLOUD_TOKEN)/;
NEVER_IN_FILE = new RegExp(NEVER_IN_FILE.source + "|^(?:bb|ih)_engine_tracker_(?:user_key$|state_)");
/* Design: all engines stand at one web address and share the phone's small storage. The file of this engine holds nothing of another one: not its unlock, and a restore never puts an
   old copy over its picks. */
var OTHER_ENGINE = /^(IH|AF|TN|BZ|FB|BKARCH)_|^BB_PHONE_ROOM_V1$/;
