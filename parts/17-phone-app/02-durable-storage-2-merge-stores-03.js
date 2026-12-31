/* PART of index.html. Inside bbDurableInstall, piece 2 of 6. */
function scheduleBigWrites(k) {
if (!st.hydrated) return;
bigDirty[k] = 1;
if (!bigIdbTimer) bigIdbTimer = setTimeout(function() {
bigIdbTimer = null;
var keys = Object.keys(bigDirty);
bigDirty = {};
keys.forEach(function(key) {
if (bigMem[key] == null) return;
var done = writeBigIdb(key);
if (done && typeof done.then === "function") done.then(function(ok) {
if (!ok) { bigDirty[key] = 1; setTimeout(function() { if (bigDirty[key]) scheduleBigWrites(key); }, 3e4); }
}); else { bigDirty[key] = 1; setTimeout(function() { if (bigDirty[key]) scheduleBigWrites(key); }, 3e4); }
});
}, 1200);
if (!st.idbOk && !bigLsTimer) bigLsTimer = setTimeout(function() {
bigLsTimer = null;
Object.keys(bigDirty).forEach(function(key) {
if (bigMem[key] != null) writeBigLs(key);
});
}, 2500);
}
function writeBigIdb(k) {
var v = bigMem[k];
if (v == null) return Promise.resolve(false);
return tx([ "ls" ], "readwrite", function(t) {
var s = t.objectStore("ls");
var g = s.get(k);
g.onsuccess = function() {
var stored = g.result && g.result.v;
if (stored === v) {
try {
if (ls && origRem) origRem.call(ls, k);
} catch (_se) {}
return;
}
var merged = v;
try {
merged = JSON.stringify(mergeStores([ parse(stored), parse(v) ]));
} catch (_me) {}
try {
s.put({
v: merged,
t: now()
}, k);
} catch (_pe) {}
};
}).then(function(ok) {
if (ok) {
st.lastFlushAt = now();
try {
if (ls && origRem) origRem.call(ls, k);
} catch (_e) {}
} else writeBigLs(k);
return !!ok;
});
}
function writeBigLs(k) {
var v = bigMem[k];
if (v == null || !ls) return false;
try {
if (origGet && origGet.call(ls, k) === v) return true;
} catch (_skE) {}
var c = trimmedCopy(v);
try {
lsSet(k, c);
return true;
} catch (_e) {
st.error = "ls_write_failed";
return false;
}
}
function flushBigStores() {
var jobs = [];
Object.keys(BIG).forEach(function(k) {
if (bigMem[k] != null) jobs.push(writeBigIdb(k));
});
return Promise.all(jobs).then(function(rs) {
return jobs.length > 0 && rs.every(function(r) {
return !!r;
});
});
}
function deleteBig(k) {
delete bigMem[k];
delete bigPending[k];
delete bigDirty[k];
delete overflow[k];
qxInv(k);
return tx([ "ls" ], "readwrite", function(t) { t.objectStore("ls").delete(k); });
}
function getBig(k) {
if (!BIG[k]) return null;
if (bigMem[k] != null) return bigMem[k];
return lsGet(k);
}
