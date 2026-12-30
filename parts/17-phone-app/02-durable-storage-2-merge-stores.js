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
/* the full copy of the screen stands in its own large storage; here only its fields stay */
function shrinkScreenCopy() {
try {
var k = COPIES[0], raw = origGet.call(ls, k);
if (!raw || raw.length <= SCREEN_CHARS) return;
origRem.call(ls, k);
var s = JSON.parse(raw);
s.results = null;
s.runtime = null;
var small = JSON.stringify(s);
if (small.length <= SCREEN_CHARS) origSet.call(ls, k, small);
} catch (_e) {}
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
shrinkScreenCopy();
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
var r = origClear.apply(this, arguments);
if (Object.keys(tb).length) setTombs(tb);
keys = keys.concat(Object.keys(overflow));
overflow = {};
Object.keys(BIG).forEach(deleteBig);
keys.forEach(function(k) {
if (k) note(k);
});
return r;
};
}
function parse(s) {
try {
var o = JSON.parse(s);
return o && typeof o === "object" ? o : null;
} catch (_e) {
return null;
}
}
function mergeStores(list) {
var out = {
games: {},
teams: {}
};
list.forEach(function(o) {
if (!o) return;
Object.keys(o).forEach(function(k) {
if (k === "quarantinedGames" && o[k] && typeof o[k] === "object") out[k] = Object.assign({}, out[k], o[k]); else if (k !== "games" && k !== "teams") out[k] = o[k];
});
if (o.games) Object.keys(o.games).forEach(function(id) {
out.games[id] = o.games[id];
});
if (o.teams) Object.keys(o.teams).forEach(function(id) {
out.teams[id] = o.teams[id];
});
});
var quarantined = out.quarantinedGames;
if (quarantined && typeof quarantined === "object") Object.keys(quarantined).forEach(function(id) {
delete out.games[id];
});
var cap = Number(out.maxGames);
if (Number.isFinite(cap) && cap > 0) {
var ids = Object.keys(out.games);
if (ids.length > cap) {
ids.sort(function(a, b) {
return (Number(out.games[a] && out.games[a].t) || 0) - (Number(out.games[b] && out.games[b].t) || 0);
});
ids.slice(0, ids.length - cap).forEach(function(id) {
delete out.games[id];
});
}
}
return out;
}
function trimmedCopy(str) {
var o = parse(str);
if (!o || !o.games) return str;
var ids = Object.keys(o.games);
if (ids.length <= TRIM_GAMES) return str;
ids.sort(function(a, b) {
return (o.games[b] && o.games[b].t || 0) - (o.games[a] && o.games[a].t || 0);
});
var keep = {}, used = {};
ids.slice(0, TRIM_GAMES).forEach(function(id) {
keep[id] = o.games[id];
var g = o.games[id];
if (g) {
used[g.h] = 1;
used[g.a] = 1;
}
});
var teams = {};
if (o.teams) Object.keys(o.teams).forEach(function(id) {
if (used[id]) teams[id] = o.teams[id];
});
o.games = keep;
o.teams = teams;
return JSON.stringify(o);
}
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
function setBig(k, str) {
if (!BIG[k]) return false;
str = String(str);
bigMem[k] = str;
qxInv(k);
try {
if (k === "BB_TEAM_RESULTS_V1") {
if (!st.bigGames && str.length > 50) st.bigGames = 1;
} else if (k === "BB_QX_STORE_V1") {
if (!st.bigQuarterGames && str.length > 50) st.bigQuarterGames = 1;
}
if (!bigCountT[k]) bigCountT[k] = setTimeout(function() {
bigCountT[k] = null;
try {
var s2 = bigMem[k];
var p2 = s2 ? parse(s2) : null, n2 = p2 && p2.games ? Object.keys(p2.games).length : 0;
if (k === "BB_TEAM_RESULTS_V1") st.bigGames = n2; else if (k === "BB_QX_STORE_V1") st.bigQuarterGames = n2;
} catch (_e2) {}
}, 2e4);
} catch (_e) {}
if (!st.hydrated) {
bigPending[k] = str;
} else {
scheduleBigWrites(k);
}
return true;
}
