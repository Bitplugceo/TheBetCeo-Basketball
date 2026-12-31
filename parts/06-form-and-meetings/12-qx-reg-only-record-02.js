/* PART of index.html. */
function bbQxPeriods(side) {
if (!side) return null;
var q = side.quarters || side.partials || null, v;
if (Array.isArray(q)) v = q.map(function(x) {
return x && typeof x === "object" ? x.value != null ? x.value : x.displayValue : x;
}); else if (q) {
var basePairs = [ [ q.q1, q.partials1 ], [ q.q2, q.partials2 ], [ q.q3, q.partials3 ], [ q.q4, q.partials4 ] ];
var twoHalves = Number(side.regPeriods) === 2;
if (twoHalves) basePairs = basePairs.slice(0, 2);
for (var bi = 0; bi < basePairs.length; bi++) if (basePairs[bi][0] != null && basePairs[bi][1] != null && (!bbStrictFinite(basePairs[bi][0]) || !bbStrictFinite(basePairs[bi][1]) || Number(basePairs[bi][0]) !== Number(basePairs[bi][1]))) return null;
v = basePairs.map(function(pair) {
return pair[0] != null ? pair[0] : pair[1];
});
if (Number(side.regPeriods) === 2) v = v.slice(0, 2);
var otValues = [];
for (var oi = 1; oi <= 4; oi++) {
var primary = q["ot" + oi], secondary = q["partials" + (4 + oi)];
if (twoHalves && secondary == null) secondary = q["partials" + (2 + oi)];
if (twoHalves && primary == null && oi < 3) primary = q["q" + (2 + oi)];
if (primary != null && secondary != null && (!bbStrictFinite(primary) || !bbStrictFinite(secondary) || Number(primary) !== Number(secondary))) return null;
var ov = primary != null ? primary : secondary;
if (ov == null || String(ov).trim() === "") {
var laterPresent = false;
for (var oj = oi + 1; oj <= 4; oj++) if (q["ot" + oj] != null && String(q["ot" + oj]).trim() !== "" || q["partials" + (4 + oj)] != null && String(q["partials" + (4 + oj)]).trim() !== "") laterPresent = true;
if (laterPresent) return null;
break;
}
otValues.push(ov);
}
v = v.concat(otValues);
while (v.length && (v[v.length - 1] == null || String(v[v.length - 1]).trim() === "")) v.pop();
} else if (Array.isArray(side.linescores)) v = side.linescores.map(function(x) {
return x && typeof x === "object" ? x.value != null ? x.value : x.displayValue : x;
}); else return null;
if (!v || v.length < 2) return null;
var out = [];
for (var i = 0; i < v.length; i++) {
if (v[i] == null || typeof v[i] === "boolean" || String(v[i]).trim() === "") return null;
var n = Number(v[i]);
if (!Number.isSafeInteger(n) || n < 0) return null;
out.push(n);
}
return out;
}
