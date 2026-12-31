/* PART of index.html. Inside bbDurableInstall, piece 1 of 6. */
function reqP(r) {
return new Promise(function(res) {
r.onsuccess = function() {
res(r.result);
};
r.onerror = function() {
res(null);
};
});
}
function note(k) {
if (skipKey(k) || BIG[k] || NO_COPY.test(k)) return;
dirty[k] = 1;
delete held[k];
if (!st.hydrated) early[k] = 1;
if (!dirtyTimer) dirtyTimer = setTimeout(function() {
dirtyTimer = null;
flushDirty();
}, 1500);
}
function currentVal(k) {
if (hasOwn.call(overflow, k)) return overflow[k];
return lsGet(k);
}
var dirtyFlushP = null, ledgerFlushP = null;
function flushDirty() {
if (dirtyFlushP) return dirtyFlushP.then(function(ok) { return ok && Object.keys(dirty).length ? flushDirty() : ok; });
dirtyFlushP = flushDirtyNow();
dirtyFlushP.then(function() { dirtyFlushP = null; }, function() { dirtyFlushP = null; });
return dirtyFlushP;
}
function flushDirtyNow() {
var keys = Object.keys(dirty);
if (!keys.length) return Promise.resolve(true);
dirty = {};
return tx([ "ls" ], "readwrite", function(t) {
var s = t.objectStore("ls");
keys.forEach(function(k) {
var v = currentVal(k);
if (v == null) s.delete(k); else s.put({
v: String(v),
t: now()
}, k);
});
}).then(function(ok) {
if (ok) {
st.lastFlushAt = now();
dirtyRetries = 0;
keys.forEach(function(k) {
if (!dirty[k]) held[k] = 1;
});
tellTabs(keys);
if (lsGet(TOMB_KEY)) { var tb = tombs(); keys.forEach(function(k) { if (!dirty[k]) delete tb[k]; }); setTombs(tb); }
if (!markLarge()) keys.some(function(k) {
if (!held[k] || !hasOwn.call(overflow, k)) return false;
try {
origRem.call(ls, k);
} catch (_e) {}
return markLarge();
});
} else {
keys.forEach(function(k) {
dirty[k] = 1;
delete held[k];
});
if (!dirtyTimer) dirtyTimer = setTimeout(function() {
dirtyTimer = null;
flushDirty();
}, Math.min(3e4, 1500 * ++dirtyRetries) + Math.floor(Math.random() * 250));
}
return !!ok;
});
}
/* the keys whose newest value stands in the large storage only: the next start takes it from there, not the older one here */
var settled = {};
/* another open tab wrote a newer value to the large storage: this tab goes on with that one, not with its own older copy */
var chan = null;
try {
if (typeof BroadcastChannel === "function") {
chan = new BroadcastChannel("bbDurable");
chan.onmessage = function(e) {
(e.data && Array.isArray(e.data.gone) ? e.data.gone : []).forEach(function(k) { if (hasOwn.call(overflow, k) && !dirty[k]) { delete overflow[k]; qxInv(k); } });
var ks = (e.data && Array.isArray(e.data.keys) ? e.data.keys : []).filter(function(k) { return !dirty[k] && !BIG[k] && !skipKey(k); });
if (!ks.length) return;
var got = {};
tx([ "ls" ], "readonly", function(t) {
var s = t.objectStore("ls");
ks.forEach(function(k) { var r = s.get(k); r.onsuccess = function() { if (r.result && typeof r.result.v === "string") got[k] = r.result.v; }; });
}).then(function() {
Object.keys(got).forEach(function(k) { if (dirty[k] || currentVal(k) === got[k]) return; overflow[k] = got[k]; qxInv(k); });
});
};
}
window.addEventListener("storage", function(e) { if (e.key && e.newValue != null && hasOwn.call(overflow, e.key) && !dirty[e.key]) { delete overflow[e.key]; qxInv(e.key); } });
} catch (_e) {}
