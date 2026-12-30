/* PART of index.html. */
function bbFreeStorage(opts) {
var o = opts || {}, target = o.targetChars || 17e5, before = bbLsChars(), now = Date.now();
function done() {
return bbLsChars() <= target;
}
function readJ(k, d) {
try {
var v = JSON.parse(localStorage.getItem(k));
return v == null ? d : v;
} catch (_e) {
return d;
}
}
function writeJ(k, v) {
try {
localStorage.setItem(k, JSON.stringify(v));
} catch (_e) {}
}
function tailArr(k, n) {
var a = readJ(k, null);
if (Array.isArray(a) && a.length > n) writeJ(k, a.slice(-n));
}
function trimTeamStore(maxGames) {
if (o.skipTeamStore) return;
var big = window.bbDurable && window.bbDurable.getBig("BB_TEAM_RESULTS_V1"), s = big ? JSON.parse(big) : readJ("BB_TEAM_RESULTS_V1", null);
if (!s || !s.games) return;
var ids = Object.keys(s.games);
if (ids.length <= maxGames) return;
ids.sort(function(a, b) {
return (s.games[a] && s.games[a].t || 0) - (s.games[b] && s.games[b].t || 0);
});
ids.slice(0, ids.length - maxGames).forEach(function(id) {
delete s.games[id];
});
if (s.teams) {
var used = {};
Object.keys(s.games).forEach(function(id) {
var g = s.games[id];
if (g) {
used[g.h] = 1;
used[g.a] = 1;
}
});
Object.keys(s.teams).forEach(function(id) {
if (!used[id]) delete s.teams[id];
});
}
if (big) { window.bbDurable.setBig("BB_TEAM_RESULTS_V1", JSON.stringify(s)); if (localStorage.getItem("BB_TEAM_RESULTS_V1") != null) writeJ("BB_TEAM_RESULTS_V1", s); } else writeJ("BB_TEAM_RESULTS_V1", s);
try {
if (typeof bbQxIndexInvalidate === "function") bbQxIndexInvalidate();
} catch (_cacheTrimError) {}
}
try {
var keys = [];
for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
keys.forEach(function(k) {
if (k && (k === "engineVolCache_v1" || k.indexOf("snapshot_") === 0)) {
try {
localStorage.removeItem(k);
} catch (_e) {}
}
});
if (done()) return before - bbLsChars();
var sm = readJ("BB_SPORTY_MATCHES", null);
if (sm && typeof sm === "object" && !Array.isArray(sm)) {
var cut = now - 30 * 864e5, ch = false;
Object.keys(sm).forEach(function(k) {
if (sm[k] && Number(sm[k].at) && Number(sm[k].at) < cut) {
delete sm[k];
ch = true;
}
});
if (ch) writeJ("BB_SPORTY_MATCHES", sm);
}
if (done()) return before - bbLsChars();
tailArr("BB_SHADOW_BLOCKED", 150);
tailArr("bb_engine_accuracy_log", 800);
if (done()) return before - bbLsChars();
trimTeamStore(4500);
if (done()) return before - bbLsChars();
tailArr("bb_engine_accuracy_log", 400);
trimTeamStore(3e3);
if (done()) return before - bbLsChars();
tailArr("BB_SHADOW_BLOCKED", 80);
trimTeamStore(1800);
if (done()) return before - bbLsChars();
} catch (_e) {}
return before - bbLsChars();
}
window.bbFreeStorage = bbFreeStorage;
window.bbLsChars = bbLsChars;
var __bbQxIndexCache = null;
function bbQxIndexInvalidate() {
__bbQxIndexCache = null;
window.__bbQxVer = (Number(window.__bbQxVer) || 0) + 1;
}
