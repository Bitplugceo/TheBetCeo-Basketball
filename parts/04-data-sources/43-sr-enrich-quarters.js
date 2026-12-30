/* PART of index.html. */
/* LOCKED INPUT srEnrichQuarters: owner order, do not change. */
async function srEnrichQuarters(games, idA, idB, league) {
var stats = {
need: 0,
filled: 0,
cached: 0,
fetched: 0,
failed: 0,
none: 0
};
try {
if (typeof getLeagueRegulationPeriods === "function" && getLeagueRegulationPeriods(league) !== 4) return stats;
var A = String(idA || "") || null, B = String(idB || "") || null; /* an unknown team fits no game */
var played = (games || []).filter(function(g) {
return g && g.isEnded && g.home && g.away && (g.home.code === A || g.away.code === A || g.home.code === B || g.away.code === B);
}).sort(function(x, y) {
return Date.parse(y.date || 0) - Date.parse(x.date || 0);
});
var want = new Map, perTeam = {
A: 0,
B: 0
};
played.filter(function(g) {
return (g.home.code === A || g.away.code === A) && (g.home.code === B || g.away.code === B);
}).slice(0, 10).forEach(function(g) {
want.set(String(g.id), g);
});
played.forEach(function(g) {
var isA = g.home.code === A || g.away.code === A, isB = g.home.code === B || g.away.code === B;
var takeA = isA && perTeam.A < 18, takeB = isB && perTeam.B < 18;
if (takeA) perTeam.A++;
if (takeB) perTeam.B++;
if (takeA || takeB) want.set(String(g.id), g);
});
var cache = srPeriodsLoad(), todo = [], dirty = false, now = Date.now();
want.forEach(function(g) {
if (srGameRegulationPeriodsVerified(g)) return;
stats.need++;
var c = cache[String(g.id)];
if (c && c.h && c.a) {
/* quarters that do not fit the game are taken off again, and a wrong copy is thrown away */
var had = [ g.home.quarters, g.away.quarters ];
srSetQuarterDetail(g.home, c.h, c.hot || []);
srSetQuarterDetail(g.away, c.a, c.aot || []);
if (srGameRegulationPeriodsVerified(g)) {
stats.cached++;
stats.filled++;
return;
}
g.home.quarters = had[0] || null;
g.away.quarters = had[1] || null;
delete cache[String(g.id)];
c = null;
dirty = true;
}
if (srNegCacheActive(c, now)) {
stats.none++;
if (bbStillMissing("sr:" + g.id)) g.detailFailed = true;
return;
}
todo.push(g);
});
var idx = 0, deadline = now + 3e4;
async function worker() {
while (idx < todo.length && Date.now() < deadline) {
var g = todo[idx++];
try {
var d = await srGet("match_info/" + encodeURIComponent(String(g.id)), 6e5);
var m = d && (d.match || d), qs = srQuartersFromPeriods(m && m.periods);
stats.fetched++;
if (qs) {
var before = [ g.home.quarters, g.away.quarters ];
srSetQuarterDetail(g.home, qs.h, qs.hot || []);
srSetQuarterDetail(g.away, qs.a, qs.aot || []);
if (srGameRegulationPeriodsVerified(g)) {
cache[String(g.id)] = {
v: 2,
h: qs.h,
a: qs.a,
hot: qs.hot || [],
aot: qs.aot || [],
at: Date.now()
};
dirty = true;
stats.filled++;
} else {
g.home.quarters = before[0] || null;
g.away.quarters = before[1] || null;
cache[String(g.id)] = {
none: 1,
at: Date.now()
};
dirty = true;
stats.none++;
if (bbStillMissing("sr:" + g.id)) g.detailFailed = true;
}
} else {
cache[String(g.id)] = {
none: 1,
at: Date.now()
};
dirty = true;
stats.none++;
if (bbStillMissing("sr:" + g.id)) g.detailFailed = true;
}
} catch (_one) {
stats.failed++;
g.detailFailed = true;
}
}
}
await Promise.all([ worker(), worker(), worker(), worker(), worker(), worker() ]);
todo.slice(idx).forEach(function(g) { stats.failed++; g.detailFailed = true; });
if (dirty) srPeriodsSave(cache);
} catch (_e) {}
return stats;
}
/* END LOCKED INPUT */
