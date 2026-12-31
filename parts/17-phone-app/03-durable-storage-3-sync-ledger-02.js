/* PART of index.html. Inside bbDurableInstall, piece 3 of 6. */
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
