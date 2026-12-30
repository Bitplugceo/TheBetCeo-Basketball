/* PART of index.html. Inside bbDurableInstall, piece 3 of 6. */
function hydrate() {
if (hydrateP) return hydrateP;
hydrateP = openDb().then(function(db) {
if (!db) {
st.hydrated = true;
if (window.indexedDB) setTimeout(lateHydrateBig, 3e3);
return;
}
return tx([ "ls" ], "readonly", function(t) {
var s = t.objectStore("ls"), out = {
keys: [],
vals: []
};
var c = s.openCursor();
c.onsuccess = function() {
var cur = c.result;
if (cur) {
out.keys.push(cur.key);
out.vals.push(cur.value);
cur.continue();
}
};
return out;
}).then(function(all) {
var restored = [], stale = [], gone = tombs(), newest = parse(lsGet(LARGE_KEY)) || [];
if (!all && window.indexedDB) setTimeout(lateHydrateBig, 3e3); /* the read broke off: read again, before a small list is written over the full one */
if (all) {
var big = {};
all.keys.forEach(function(k, i) {
var rec = all.vals[i];
if (!rec || typeof rec.v !== "string") return;
if (BIG[k]) {
big[k] = rec.v;
return;
}
if (COPIES.indexOf(k) >= 0) {
stale.push(k);
return;
}
if (NO_COPY.test(k) || gone[k]) { stale.push(k); return; }
if (skipKey(k) || !ls) return;
var cur = lsGet(k);
if (cur == null && early[k] && !hasOwn.call(overflow, k)) return;
if (cur === rec.v && !dirty[k]) held[k] = 1;
var want = cur == null || early[k] && cur.length < 2e3 && rec.v.length > 2e4 || newest.indexOf(k) >= 0 && (!early[k] || cur.length < rec.v.length);
if (want && !hasOwn.call(overflow, k)) {
try {
lsSet(k, rec.v);
} catch (_e) {
overflow[k] = rec.v;
}
restored.push(k);
}
});
st.lsKeysMirrored = all.keys.length;
newest.forEach(function(k) {
if (all && all.keys.indexOf(k) >= 0) settled[k] = 1;
});
if (newest.length) markLarge();
if (stale.length) tx([ "ls" ], "readwrite", function(t) {
stale.forEach(function(k) {
t.objectStore("ls").delete(k);
});
});
Object.keys(BIG).forEach(function(k) {
var merged = mergeStores([ parse(big[k]), parse(lsGet(k)), parse(bigPending[k]) ]);
var n = Object.keys(merged.games).length;
if (n || big[k] != null || lsGet(k) != null) {
bigMem[k] = JSON.stringify(merged);
qxInv(k);
if (k === "BB_TEAM_RESULTS_V1") st.bigGames = n; else if (k === "BB_QX_STORE_V1") st.bigQuarterGames = n;
st.hydrated = true;
if (st.idbOk) writeBigIdb(k); else writeBigLs(k);
}
});
}
st.hydrated = true;
st.restored = restored;
if (restored.length) {
try {
console.warn("[bbDurable] restored " + restored.length + " keys from durable copy; no automatic reload.");
} catch (_e) {}
}
askPersist();
});
}).catch(function(e) {
st.hydrated = true;
st.error = String(e && e.message || e);
});
return hydrateP;
}
var lateHydrateTries = 0;
function lateHydrateBig() {
openDb().then(function(db) {
return db ? tx([ "ls" ], "readonly", function(t) {
var s = t.objectStore("ls"), out = {};
Object.keys(BIG).forEach(function(k) {
var g = s.get(k);
g.onsuccess = function() {
if (g.result && typeof g.result.v === "string") out[k] = g.result.v;
};
});
return out;
}) : null;
}).then(function(found) {
if (!found) {
if (++lateHydrateTries < 5) setTimeout(lateHydrateBig, 3e3 * (lateHydrateTries + 1));
return;
}
Object.keys(found).forEach(function(k) {
var merged = mergeStores([ parse(found[k]), parse(lsGet(k)), parse(bigMem[k]) ]);
bigMem[k] = JSON.stringify(merged);
qxInv(k);
if (k === "BB_TEAM_RESULTS_V1") st.bigGames = Object.keys(merged.games).length; else if (k === "BB_QX_STORE_V1") st.bigQuarterGames = Object.keys(merged.games).length;
});
}).catch(function(e) {
st.error = String(e && e.message || e);
});
}
function askPersist() {
try {
if (navigator.storage && navigator.storage.persisted) {
navigator.storage.persisted().then(function(p) {
st.persisted = !!p;
if (!p && navigator.storage.persist) navigator.storage.persist().then(function(g) {
st.persisted = !!g;
}).catch(function() {});
}).catch(function() {});
}
} catch (_e) {}
}
try {
var once = function() {
askPersist();
document.removeEventListener("click", once, true);
document.removeEventListener("touchend", once, true);
};
document.addEventListener("click", once, true);
document.addEventListener("touchend", once, true);
} catch (_e) {}
function mirrorBatch(b) {
if (!b || !b.id) return;
ledgerQ[b.id] = b;
if (!ledgerTimer) ledgerTimer = setTimeout(flushLedger, 1500);
}
function mirrorMeta(meta) {
metaQ = meta;
if (!ledgerTimer) ledgerTimer = setTimeout(flushLedger, 1500);
}
function flushLedger() {
if (ledgerFlushP) return ledgerFlushP.then(function(ok) { return ok && (Object.keys(ledgerQ).length || metaQ) ? flushLedger() : ok; });
ledgerFlushP = flushLedgerNow();
ledgerFlushP.then(function() { ledgerFlushP = null; }, function() { ledgerFlushP = null; });
return ledgerFlushP;
}
function flushLedgerNow() {
ledgerTimer = null;
var q = ledgerQ, m = metaQ;
ledgerQ = {};
metaQ = null;
var ids = Object.keys(q);
if (!ids.length && !m) return Promise.resolve(true);
return tx([ "ledger", "meta" ], "readwrite", function(t) {
var s = t.objectStore("ledger");
ids.forEach(function(id) {
s.put(q[id]);
});
if (m) t.objectStore("meta").put(m, "ledgerMeta");
}).then(function(ok) {
if (!ok) {
ids.forEach(function(id) {
if (!ledgerQ[id] && !deletedThisSession[String(id)]) ledgerQ[id] = q[id];
});
if (m && !metaQ) metaQ = m;
if (!ledgerTimer) ledgerTimer = setTimeout(flushLedger, Math.min(3e4, 1500 * ++ledgerRetries) + Math.floor(Math.random() * 250));
} else {
st.lastFlushAt = now();
ledgerRetries = 0;
return countLedger().then(function() { return true; });
}
return false;
});
}
var PENDING_DELETES_KEY = "BB_DUR_PENDING_LEDGER_DELETES", deletedThisSession = {};
function pendingDeletes() {
var o = parse(lsGet(PENDING_DELETES_KEY));
return o && !Array.isArray(o) ? o : {};
}
function savePendingDeletes(o) {
try {
if (Object.keys(o).length) { try { lsSet(PENDING_DELETES_KEY, JSON.stringify(o)); } catch (_full) { makeRoom(PENDING_DELETES_KEY, 0); lsSet(PENDING_DELETES_KEY, JSON.stringify(o)); } } else if (ls && origRem) origRem.call(ls, PENDING_DELETES_KEY);
return true;
} catch (_e) { st.error = "pending_deletes_not_saved"; return false; }
}
function deleteBatches(ids) {
ids = (ids || []).filter(Boolean);
ids.forEach(function(id) {
delete ledgerQ[id];
deletedThisSession[String(id)] = 1;
});
if (!ids.length) return Promise.resolve(true);
var pend = pendingDeletes();
ids.forEach(function(id) {
pend[String(id)] = now();
});
savePendingDeletes(pend);
var step = function(from) {
if (from >= ids.length) return Promise.resolve(true);
var part = ids.slice(from, from + 200);
return tx([ "ledger" ], "readwrite", function(t) {
var s = t.objectStore("ledger");
part.forEach(function(id) {
s.delete(id);
});
}).then(function(ok) {
return ok ? step(from + 200) : false;
});
};
return step(0).then(function(ok) {
if (ok) {
var left = pendingDeletes();
ids.forEach(function(id) {
delete left[String(id)];
});
savePendingDeletes(left);
return countLedger().then(function() { return true; });
}
return false;
});
}
function countLedger() {
return tx([ "ledger" ], "readonly", function(t) { return reqP(t.objectStore("ledger").count()); }).then(function(n) { if (n != null) st.ledgerMirror = Number(n) || 0; });
}
function written(ok) { if (!ok) throw new Error("The second copy of the learner's runs could not be written."); }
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
