/* PART of index.html. */
/* LOCKED INPUT bbSportyResolveHandicapLine: owner order, do not change. */
function bbSportyResolveHandicapLine(markets, home, away, wantLine) {
var _allHcp = bbSportyHandicapLadder(markets, home, away).filter(function(c) {
return !(Number.isFinite(wantLine) && Math.abs(c.line - wantLine) > 1e-9);
});
/* a closed line only counts when no open one is there, as with the totals */
var _openHcp = _allHcp.filter(function(c) { return c.suspended !== true; });
if (_openHcp.length) _allHcp = _openHcp;
var candidates = _allHcp.filter(function(c) {
return Number(c.homePrice) > 1 && Number(c.awayPrice) > 1;
});
if (!candidates.length) {
var _m = _allHcp.filter(function(c) {
return c.cbMain === true;
});
/* Design: a handicap listed without prices uses the provider's main line, else the middle of the listed lines. */
if (_m.length !== 1) _m = _allHcp.length ? [ _allHcp.slice().sort(function(a, b) { return a.line - b.line; })[Math.floor((_allHcp.length - 1) / 2)] ] : [];
if (!_m.length) return null;
var _hw = bbSportyHcpWholeToHalf(_m[0], _allHcp);
if (_hw) return _hw;
return {
line: _m[0].line,
specifier: _m[0].specifier,
mid: _m[0].mid,
over: null,
under: null,
oids: null,
homePrice: null,
awayPrice: null,
hids: _m[0].hids,
suspended: _m[0].suspended === true
};
}
candidates.sort(function(a, b) {
if (Math.abs(a.score - b.score) > 1e-9 || !Number.isFinite(a.score) || !Number.isFinite(b.score)) {
if (a.score !== b.score) return a.score - b.score;
}
if ((a.cbMain === true) !== (b.cbMain === true)) return a.cbMain === true ? -1 : 1;
return Math.abs(a.line) - Math.abs(b.line) || a.line - b.line;
});
var c0 = candidates[0];
var _hw2 = bbSportyHcpWholeToHalf(c0, _allHcp);
if (_hw2) return _hw2;
return {
line: c0.line,
specifier: c0.specifier,
mid: c0.mid,
over: null,
under: null,
oids: null,
homePrice: c0.homePrice,
awayPrice: c0.awayPrice,
hids: c0.hids,
suspended: c0.suspended === true
};
}
/* END LOCKED INPUT */
 /* LOCKED INPUT bbSportyH2Plausible: owner order, do not change. */
 function bbSportyH2Plausible(line, ctx) {
var ft = ctx ? Number(ctx.ft) : NaN, h1 = ctx ? Number(ctx.h1) : NaN, v = Number(line);
if (!(ft > 0) || !Number.isFinite(v)) return true;
if (v < ft * .4 || v > ft * .58) return false;
if (h1 >= ft * .42 && h1 <= ft * .58) return Math.abs(v - (ft - h1)) <= Math.max(4, ft * .018);
return true;
}
 /* END LOCKED INPUT */
