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
