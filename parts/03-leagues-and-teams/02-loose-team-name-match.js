/* PART of index.html. */
function bbLooseTeamNameMatch(a, b) {
try {
var STOP = {
bc: 1,
bk: 1,
kk: 1,
cb: 1,
sk: 1,
fc: 1,
sc: 1,
bbc: 1,
bsc: 1,
club: 1,
basketball: 1,
basket: 1,
baskets: 1,
basketbol: 1,
basquet: 1,
basquetbol: 1,
de: 1,
del: 1,
la: 1,
le: 1,
el: 1,
los: 1,
the: 1,
of: 1
};
var QUAL = /^(women|womens|woman|w|fem|femenino|feminin|feminine|ladies|u[1-3][0-9]|ii|iii|b|castilla|filial|reserve|reserves|youth|junior|juniors|academy)$/;
var tok = function(x) {
return bbQxNorm(x).split(" ").filter(Boolean);
};
var A = tok(a), B = tok(b);
if (!A.length || !B.length) return false;
var q = function(arr) {
return arr.filter(function(w) {
return QUAL.test(w);
}).sort().join(",");
};
if (q(A) !== q(B)) return false;
var other = function(arr) {
return arr.filter(function(w, i) {
return i > 0 && w === "st" || /^(state|tech|n|s|e|w|north|northern|south|southern|east|eastern|west|western|middle|central|ohio|[2-9])$/.test(w);
}).map(function(w) {
return w === "st" ? "state" : w;
}).sort().join();
};
if (other(A) !== other(B)) return false;
var core = function(arr) {
return arr.filter(function(w) {
return !STOP[w] && !QUAL.test(w) && w.length > 1;
});
};
var cA = core(A), cB = core(B);
if (!cA.length || !cB.length) return false;
if (cA.join("") === cB.join("")) return true;
var small = cA.length <= cB.length ? cA : cB, big = cA.length <= cB.length ? cB : cA;
if (!small.every(function(w) {
return big.indexOf(w) >= 0;
})) return false;
if (small.length === 1 && small[0].length < 5) return false;
return small.length >= 2 || big.length <= 2;
} catch (_looseNameErr) {
return false;
}
}
