/* PART of index.html. */
function bbQxLineSanity(mk, line, ftLineMkt, ftProj, league) {
line = Number(line);
if (!Number.isFinite(line)) return {
ok: false,
reason: "missing/invalid market line"
};
if (line < BB_QX.lineMin || line > BB_QX.lineMax) return {
ok: false,
reason: "line " + line + " outside " + BB_QX.lineMin + "-" + BB_QX.lineMax + " (not a combined-quarter total)"
};
var ot = Number(bbOtAllowance(league, "ft")) || 0;
var ft = Number(ftLineMkt) > 0 ? Number(ftLineMkt) - ot : Number(ftProj);
if (Number.isFinite(ft) && ft > 0) {
var avgQ = ft / 4;
if (/^q[1-4]$/i.test(String(mk)) && (line < avgQ * .6 || line > avgQ * 1.4)) return {
ok: false,
reason: String(mk).toUpperCase() + " line " + line + " is far from the average quarter (" + avgQ.toFixed(1) + ") - inconsistent with the FT line"
};
if (String(mk).toLowerCase() === "hq" && line <= avgQ) return {
ok: false,
reason: "Highest-quarter line " + line + " is not above the average quarter (" + avgQ.toFixed(1) + ") - inconsistent with the FT line"
};
if (String(mk).toLowerCase() === "lq" && line >= avgQ) return {
ok: false,
reason: "Lowest-quarter line " + line + " is not below the average quarter (" + avgQ.toFixed(1) + ") - inconsistent with the FT line"
};
}
return {
ok: true,
reason: ""
};
}
function bbQxThreshold(league) {
var _row = Number(bbLeagueEdgeTierValue(league, "hq", "play"));
if (Number.isFinite(_row) && _row > 0) return _row;
var base = Number(getLeagueEdgePointThreshold(league, "h1"));
if (!Number.isFinite(base) || base <= 0) base = 4;
return Math.max(BB_QX.thresholdFloor, Math.round(base * BB_QX.thresholdFactor * 10) / 10);
}
function bbSingleQuarterThreshold(league, marketKey) {
var _row = Number(bbLeagueEdgeTierValue(league, /^q1_team_[ab]$/i.test(String(marketKey || "")) ? "q1_team_a" : "q1", "play"));
if (Number.isFinite(_row) && _row > 0) return _row;
return Math.round(bbQxThreshold(league) * BB_QX.singleQuarterSpread * 10) / 10;
}
function bbQxActualFromQuarters(mk, qTotals) {
if (!Array.isArray(qTotals) || qTotals.length < 4) return NaN;
var raw = qTotals.slice(0, 4);
if (!raw.every(function(x) {
return bbStrictFinite(x);
})) return NaN;
var v = raw.map(Number);
if (!v.every(function(n) {
return Number.isFinite(n) && n >= 0;
})) return NaN;
var _mq = String(mk || "").toLowerCase();
if (/^q[1-4]$/.test(_mq)) return v[Number(_mq.charAt(1)) - 1];
if (_mq === "hq") return Math.max.apply(null, v);
if (_mq === "lq") return Math.min.apply(null, v);
return NaN;
}
function bbQxQuartersFromLinescores(lsH, lsA, getVal) {
var gv = typeof getVal === "function" ? getVal : function(v) {
if (v == null) return NaN;
var raw = typeof v === "object" ? v.value != null ? v.value : v.displayValue : v;
return bbStrictFinite(raw) ? Number(raw) : NaN;
};
if (!Array.isArray(lsH) || !Array.isArray(lsA) || lsH.length < 4 || lsA.length < 4) return null;
var out = [];
for (var i = 0; i < 4; i++) {
var rawH = gv(lsH[i]), rawA = gv(lsA[i]);
if (!bbStrictFinite(rawH) || !bbStrictFinite(rawA)) return null;
var h = Number(rawH), a = Number(rawA);
if (!Number.isFinite(h) || !Number.isFinite(a) || h < 0 || a < 0) return null;
out.push(h + a);
}
return out;
}
