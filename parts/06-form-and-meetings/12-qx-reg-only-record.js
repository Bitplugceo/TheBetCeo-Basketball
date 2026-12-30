/* PART of index.html. */
function bbQxSeasonOf(ms, league) {
var d = new Date(ms);
if (!bbStrictFinite(d.getTime())) return "0";
if (typeof getSeasonYearForDateAndLeague === "function") {
var seasonYear = getSeasonYearForDateAndLeague(d, league);
if (bbStrictFinite(seasonYear)) return String(seasonYear);
}
return String(d.getUTCFullYear());
}
function bbQxQ4(side) {
if (!side) return null;
if (side.regPeriods === 2) return null;
var q = side.quarters || side.partials || null, v;
if (Array.isArray(q)) v = q.slice(0, 4).map(function(x) {
return x && typeof x === "object" ? x.value != null ? x.value : x.displayValue : x;
}); else if (q) v = [ q.q1 != null ? q.q1 : q.partials1, q.q2 != null ? q.q2 : q.partials2, q.q3 != null ? q.q3 : q.partials3, q.q4 != null ? q.q4 : q.partials4 ]; else if (Array.isArray(side.linescores)) v = side.linescores.slice(0, 4).map(function(x) {
return x && typeof x === "object" ? x.value != null ? x.value : x.displayValue : x;
}); else return null;
if (!v || v.length < 4) return null;
var out = [];
for (var i = 0; i < 4; i++) {
if (v[i] == null || typeof v[i] === "boolean" || String(v[i]).trim() === "") return null;
var n = Number(v[i]);
if (!Number.isSafeInteger(n) || n < 0) return null;
out.push(n);
}
return out;
}
function bbQxRegOnlyRecord(raw, fallbackLeague) {
try {
if (!raw || typeof raw !== "object") return null;
var league = String(raw.utn || raw.league || raw.leagueKey || fallbackLeague || raw.ut || "");
var rp = Number(raw.rp || raw.regPeriods || 0);
if (rp !== 2 && rp !== 4) {
var inferred = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(league)) : NaN;
if (inferred === 2 || inferred === 4) rp = inferred; else if (Array.isArray(raw.hp) && raw.hp.length === 2 && Array.isArray(raw.ap) && raw.ap.length === 2) rp = 2; else if (Array.isArray(raw.hp) && raw.hp.length >= 4 && Array.isArray(raw.ap) && raw.ap.length >= 4) rp = 4; else return null;
}
var hpAll = Array.isArray(raw.hp) ? raw.hp.slice() : null;
var apAll = Array.isArray(raw.ap) ? raw.ap.slice() : null;
if (!hpAll || !apAll || hpAll.length < rp || apAll.length < rp) return null;
var valid = function(v) {
return v != null && typeof v !== "boolean" && String(v).trim() !== "" && Number.isInteger(Number(v)) && Number(v) >= 0;
};
var hp = hpAll.slice(0, rp), ap = apAll.slice(0, rp);
if (!hp.every(valid) || !ap.every(valid)) return null;
var regH = hp.reduce(function(a, b) {
return a + Number(b);
}, 0);
var regA = ap.reduce(function(a, b) {
return a + Number(b);
}, 0);
if (!(regH > 0 && regA > 0)) return null;
var finalHRaw = raw.fh != null ? raw.fh : raw.hr;
var finalARaw = raw.fa != null ? raw.fa : raw.ar;
if (!valid(finalHRaw) || !valid(finalARaw)) return null;
var finalH = Number(finalHRaw), finalA = Number(finalARaw);
var gapH = finalH - regH, gapA = finalA - regA;
if (gapH < 0 || gapA < 0) return null;
var extraVerified = false;
var hasExtraRows = hpAll.length > rp || apAll.length > rp;
if (hasExtraRows) {
if (hpAll.length <= rp || apAll.length <= rp || hpAll.length !== apAll.length) return null;
var extraH = hpAll.slice(rp), extraA = apAll.slice(rp);
if (!extraH.length || !extraH.every(valid) || !extraA.every(valid)) return null;
var extraSumH = extraH.reduce(function(a, b) {
return a + Number(b);
}, 0);
var extraSumA = extraA.reduce(function(a, b) {
return a + Number(b);
}, 0);
extraVerified = Math.abs(extraSumH - gapH) < .5 && Math.abs(extraSumA - gapA) < .5 && (gapH > 0 || gapA > 0);
if (!extraVerified) return null;
}
var statusObj = raw.status && typeof raw.status === "object" ? raw.status : null;
var statusText = [ typeof raw.status === "string" ? raw.status : "", statusObj && statusObj.type, statusObj && statusObj.name, statusObj && statusObj.description, raw.statusType, raw.gameStatus ].filter(Boolean).join(" ");
var explicitOT = raw.ot === true || raw.overtime === true || raw.isOvertime === true || raw.afterExtraTime === true || /afterExtraTime|after extra time|overtime|\bAOT\b/i.test(statusText);
var noOT = gapH === 0 && gapA === 0;
if (explicitOT && noOT && raw.rv !== true) return null;
if (!noOT && !explicitOT && !extraVerified) return null;
var out = Object.assign({}, raw, {
rp: rp,
hr: regH,
ar: regA,
fh: regH,
fa: regA,
hp: hp.map(Number),
ap: ap.map(Number),
ot: false,
rv: true
});
return out;
} catch (_regOnlyErr) {
return null;
}
}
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
