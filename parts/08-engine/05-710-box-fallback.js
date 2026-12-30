/* PART of index.html. */
function bb710BoxNums(id) {
var e = typeof document !== "undefined" ? document.getElementById(id) : null;
return e ? bb710Parse(e.value) : [];
}
function bb710BoxPair(idX, idY, op) {
var x = bb710BoxNums(idX), y = bb710BoxNums(idY);
if (!x.length || x.length !== y.length) return null;
return x.map(function(v, i) {
var w = y[i];
if (!(Number.isFinite(v) && v >= 0 && Number.isFinite(w) && w >= 0)) return NaN;
return op === "diff" ? v - w : v + w;
});
}
function bb710BoxFallback(mk) {
var out = {
A: null,
B: null
};
[ [ "A", "a" ], [ "B", "b" ] ].forEach(function(t) {
var p = t[1], v = null, qm = /^q([1-4])$/.exec(mk), qtm = /^q(1)_team_([ab])$/.exec(mk);
if (mk === "ft") v = bb710BoxPair(p + "FTScored", p + "FTAllowed"); else if (mk === "h1") v = bb710BoxPair(p + "1HScored", p + "1HAllowed"); else if (mk === "team_a") v = p === "a" ? bb710BoxNums("aFTScored") : bb710BoxNums("bFTAllowed"); else if (mk === "team_b") v = p === "a" ? bb710BoxNums("aFTAllowed") : bb710BoxNums("bFTScored"); else if (mk === "h1_team_a") v = p === "a" ? bb710BoxNums("a1HScored") : bb710BoxNums("b1HAllowed"); else if (mk === "h1_team_b") v = p === "a" ? bb710BoxNums("a1HAllowed") : bb710BoxNums("b1HScored"); else if (mk === "h2") v = bb710BoxPair(p + "2HScored", p + "2HAllowed"); else if (qtm) {
if (qtm[2] === "a") v = p === "a" ? bb710BoxNums("aQ" + qtm[1] + "Scored") : bb710BoxNums("bQ" + qtm[1] + "Allowed"); else v = p === "a" ? bb710BoxNums("aQ" + qtm[1] + "Allowed") : bb710BoxNums("bQ" + qtm[1] + "Scored");
} else if (qm) v = bb710BoxPair(p + "Q" + qm[1] + "Scored", p + "Q" + qm[1] + "Allowed"); else if (mk === "hq" || mk === "lq") {
var cols = [];
for (var q = 1; q <= 4; q++) {
var s1 = bb710BoxNums(p + "Q" + q + "Scored"), a1 = bb710BoxNums(p + "Q" + q + "Allowed");
if (!s1.length || s1.length !== a1.length) {
cols = null;
break;
}
cols.push(s1.map(function(x, i) {
return x + a1[i];
}));
}
if (cols && cols.every(function(c) {
return c.length === cols[0].length;
})) v = cols[0].map(function(_x, i) {
var tt = cols.map(function(c) {
return c[i];
});
return tt.every(Number.isFinite) ? mk === "hq" ? Math.max.apply(null, tt) : Math.min.apply(null, tt) : NaN;
});
}
out[t[0]] = v;
});
return out;
}
