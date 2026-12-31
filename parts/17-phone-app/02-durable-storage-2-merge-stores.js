/* PART of index.html. Inside bbDurableInstall, piece 2 of 6. */
/* step 0: the copies go; step 1: the caches move, as soon as the large storage holds them word for word */
function makeRoom(key, step) {
var list = [];
try {
for (var i = 0; i < ls.length; i++) {
var k = ls.key(i);
if (k && k !== key) list.push([ k, (origGet.call(ls, k) || "").length ]);
}
if (!step) list = list.filter(function(x) {
return COPIES.indexOf(x[0]) >= 0 || skipKey(x[0]) && x[0].indexOf("BB_DUR_") !== 0 && x[0].indexOf("BB_OMEGA_KV_") !== 0;
}); else list = list.filter(function(x) {
return held[x[0]] === 1 && CACHES.test(x[0]);
});
list.forEach(function(x) {
if (step) overflow[x[0]] = origGet.call(ls, x[0]);
origRem.call(ls, x[0]);
});
if (step && list.length) markLarge();
} catch (_e) {
return false;
}
st.madeRoom = (st.madeRoom || 0) + list.length;
return list.length > 0;
}
/* what takes the space, longest first */
function spaceByKey(n) {
var list = [];
try {
for (var i = 0; i < ls.length; i++) {
var k = ls.key(i);
if (k) list.push([ k, k.length + (origGet.call(ls, k) || "").length ]);
}
} catch (_e) {}
return list.sort(function(a, b) {
return b[1] - a[1];
}).slice(0, n || 8);
}
if (ls && typeof Storage !== "undefined" && Storage.prototype) {
origSet = Storage.prototype.setItem;
origGet = Storage.prototype.getItem;
origRem = Storage.prototype.removeItem;
origClear = Storage.prototype.clear;
Storage.prototype.setItem = function(k, v) {
if (this !== ls) return origSet.apply(this, arguments);
var key = String(k), step = skipKey(key) ? 2 : 0;
for (;;) try {
var r = origSet.apply(this, arguments);
if (hasOwn.call(overflow, key) || !settled[key] && (parse(lsGet(LARGE_KEY)) || []).indexOf(key) >= 0) {
delete overflow[key];
settled[key] = 1;
markLarge();
}
if (lsGet(TOMB_KEY)) { var tb = tombs(); if (tb[key]) { delete tb[key]; setTombs(tb); } }
qxInv(key);
note(key);
return r;
} catch (e) {
var room = false;
while (step < 2 && !room) room = makeRoom(key, step++);
if (room) continue;
st.fullSaves = (st.fullSaves || 0) + 1;
if (skipKey(key) || BIG[key]) throw e;
overflow[key] = String(v);
note(key);
if (st.idbOk || !st.hydrated && window.indexedDB) return;
throw e;
}
};
Storage.prototype.getItem = function(k) {
if (this === ls && hasOwn.call(overflow, k)) return overflow[k];
return origGet.apply(this, arguments);
};
Storage.prototype.removeItem = function(k) {
if (this !== ls) return origRem.apply(this, arguments);
var key = String(k);
var r = origRem.apply(this, arguments);
if (BIG[key]) deleteBig(key); else if (!skipKey(key)) { var tb = tombs(); tb[key] = 1; setTombs(tb); }
delete overflow[key];
qxInv(key);
note(key);
return r;
};
Storage.prototype.clear = function() {
if (this !== ls) return origClear.apply(this, arguments);
var keys = [];
try {
for (var i = 0; i < ls.length; i++) keys.push(ls.key(i));
} catch (_e) {}
var tb = tombs();
keys.concat(Object.keys(overflow)).forEach(function(k) { if (k && k !== TOMB_KEY && !skipKey(k) && !BIG[k]) tb[k] = 1; });
