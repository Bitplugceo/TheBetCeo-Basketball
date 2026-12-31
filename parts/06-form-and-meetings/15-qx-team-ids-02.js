/* PART of index.html. */
var allNS = idx.__allNS;
if (!allNS) {
var _o = {};
Object.keys(teams).forEach(function(id) {
var cut = id.indexOf("::");
if (cut > 0) _o[id.slice(0, cut)] = 1;
});
allNS = idx.__allNS = Object.keys(_o);
}
function scanAll(loose) {
looseMode = loose;
var hits = [];
try {
allNS.forEach(function(ns) {
var a = checkedRawId(rawA, nameA, ns), b = checkedRawId(rawB, nameB, ns);
if (!(a && b)) {
a = findName(nameA, ns);
b = findName(nameB, ns);
}
if (a && b && a !== b) hits.push({
ns: ns,
A: a,
B: b
});
});
} finally {
looseMode = false;
}
return hits;
}
function chooseHit(hits) {
if (!hits.length) return null;
if (hits.length === 1) return hits[0];
var scoped = hits.filter(function(h) {
return (leagueCounts[h.ns] || 0) > 0;
});
if (scoped.length === 1) return scoped[0];
var pool = (scoped.length ? scoped : hits).slice().sort(function(x, y) {
return (leagueCounts[y.ns] || 0) - (leagueCounts[x.ns] || 0);
});
if ((leagueCounts[pool[0].ns] || 0) > (leagueCounts[pool[1].ns] || 0)) return pool[0];
return null;
}
if (nameA && nameB) {
var _hit = chooseHit(scanAll(false)) || chooseHit(scanAll(true));
if (_hit) return {
A: _hit.A,
B: _hit.B,
via: "cross-namespace same-provider fallback in " + _hit.ns
};
}
return {
A: "",
B: "",
via: "no unambiguous shared provider/competition namespace for current league"
};
}
