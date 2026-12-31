/* PART of index.html. */
function bbLast5BoxNums(id) {
var e = typeof document !== "undefined" ? document.getElementById(id) : null;
return e ? bbLast5Parse(e.value) : [];
}
function bbLast5BoxPair(idX, idY, op) {
var x = bbLast5BoxNums(idX), y = bbLast5BoxNums(idY);
if (!x.length || x.length !== y.length) return null;
return x.map(function(v, i) {
var w = y[i];
if (!(Number.isFinite(v) && v >= 0 && Number.isFinite(w) && w >= 0)) return NaN;
return op === "diff" ? v - w : v + w;
});
}
function bbLast5BoxFallback(mk) {
var out = {
A: null,
B: null
};
[ [ "A", "a" ], [ "B", "b" ] ].forEach(function(t) {
var p = t[1], v = null, qm = /^q([1-4])$/.exec(mk), qtm = /^q(1)_team_([ab])$/.exec(mk);
if (mk === "ft") v = bbLast5BoxPair(p + "FTScored", p + "FTAllowed"); else if (mk === "h1") v = bbLast5BoxPair(p + "1HScored", p + "1HAllowed"); else if (mk === "team_a") v = p === "a" ? bbLast5BoxNums("aFTScored") : bbLast5BoxNums("bFTAllowed"); else if (mk === "team_b") v = p === "a" ? bbLast5BoxNums("aFTAllowed") : bbLast5BoxNums("bFTScored"); else if (mk === "h1_team_a") v = p === "a" ? bbLast5BoxNums("a1HScored") : bbLast5BoxNums("b1HAllowed"); else if (mk === "h1_team_b") v = p === "a" ? bbLast5BoxNums("a1HAllowed") : bbLast5BoxNums("b1HScored"); else if (mk === "h2") v = bbLast5BoxPair(p + "2HScored", p + "2HAllowed"); else if (qtm) {
if (qtm[2] === "a") v = p === "a" ? bbLast5BoxNums("aQ" + qtm[1] + "Scored") : bbLast5BoxNums("bQ" + qtm[1] + "Allowed"); else v = p === "a" ? bbLast5BoxNums("aQ" + qtm[1] + "Allowed") : bbLast5BoxNums("bQ" + qtm[1] + "Scored");
} else if (qm) v = bbLast5BoxPair(p + "Q" + qm[1] + "Scored", p + "Q" + qm[1] + "Allowed"); else if (mk === "hq" || mk === "lq") {
var cols = [];
for (var q = 1; q <= 4; q++) {
var s1 = bbLast5BoxNums(p + "Q" + q + "Scored"), a1 = bbLast5BoxNums(p + "Q" + q + "Allowed");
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
