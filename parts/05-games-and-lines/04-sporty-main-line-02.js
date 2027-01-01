/* PART of index.html. */
/* canonical specifier everywhere: part order, separator and numeric spelling
   (quarternr=01, total=55.50) never change a line's identity */
function bbCanonSpec(spec) { return String(spec == null ? "" : spec).split(/[|&]/).map(function(x) { var i = x.indexOf("="); if (i < 0) return x.trim().toLowerCase(); var k = x.slice(0, i).trim().toLowerCase(), v = x.slice(i + 1).trim(), n = Number(v); return k + "=" + (v !== "" && Number.isFinite(n) ? String(n + 0 || 0) : v); }).filter(Boolean).sort(function(a, b) { var rank = function(x) { return x.indexOf("quarternr=") === 0 ? 0 : x.indexOf("total=") === 0 ? 1 : x.indexOf("hcp=") === 0 ? 2 : 3; }; return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0); }).join("|"); }
/* LOCKED INPUT bbSportySidePrices: owner order, do not change. */
function bbSportySidePrices(m, home, away) {
var out = {
home: null,
away: null,
hid: null,
aid: null
}, seen = {
home: 0,
away: 0
};
try {
if (!m || m.status == null || Number(m.status) !== 0) return out;
var arr = m.outcomes || m.outcomeList || m.selections;
if (!Array.isArray(arr)) return out;
arr.forEach(function(o) {
if (!o || typeof o !== "object" || o.id == null || o.isActive === 0 || o.isActive === false || o.active === 0 || o.active === false || o.status != null && Number(o.status) !== 0) return;
var explicitActive = o.status != null && Number(o.status) === 0 || o.isActive === true || o.isActive === 1 || o.active === true || o.active === 1;
if (!explicitActive) return;
var side = bbSportyOutcomeSide(o, home, away);
if (!side) return;
seen[side]++;
out[side === "home" ? "hid" : "aid"] = String(o.id);
var raw = o.odds != null ? o.odds : o.odd != null ? o.odd : o.price != null ? o.price : o.decimalOdds;
var v = bbStrictFinite(raw) ? Number(raw) : NaN;
if (Number.isFinite(v) && v > 1 && v < 100) out[side] = v;
});
if (seen.home !== 1) {
out.home = null;
out.hid = null;
}
if (seen.away !== 1) {
out.away = null;
out.aid = null;
}
} catch (_e) {}
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyIsEstimatedMarket: owner order, do not change. */
function bbSportyIsEstimatedMarket(m) {
if (!m || typeof m !== "object") return false;
if (m.derived === true) return true;
return /\(est\)\s*$/i.test(String(m.desc || m.name || m.description || ""));
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyMainLine: owner order, do not change. */
function bbSportyMainLine(list, ladder) {
var canonSpec = function(spec) { return String(spec == null ? "" : spec).split(/[|&]/).map(function(x) { var i = x.indexOf("="); if (i < 0) return x.trim().toLowerCase(); var k = x.slice(0, i).trim().toLowerCase(), v = x.slice(i + 1).trim(), n = Number(v); return k + "=" + (v !== "" && Number.isFinite(n) ? String(n + 0 || 0) : v); }).filter(Boolean).sort(function(a, b) { var rank = function(x) { return x.indexOf("quarternr=") === 0 ? 0 : x.indexOf("total=") === 0 ? 1 : x.indexOf("hcp=") === 0 ? 2 : 3; }; return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0); }).join("|"); };
var lines = Array.from(new Set(list.map(function(x) { return x.line; }))).filter(Number.isFinite).sort(function(a, b) { return a - b; });
if (!lines.length) return null;
/* Design: the main line is where OVER and UNDER are closest to 50/50. SportyBet marks it itself; elsewhere it is found from the two prices, the way SportyBet finds its own. The middle between the
   lowest and the highest listed line is NOT the main line: when a bookmaker lists more lines above it than below, that middle is too high (87.5 instead of 85.5). It is only used without any price. */
var mid = (lines[0] + lines[lines.length - 1]) / 2, whole = function(v) { return Math.abs(v - Math.round(v)) < 1e-9; };
var rows = list.map(function(x) {
var pr = bbSportyOutcomePrices(x.m), two = Number(pr.over) > 1 && Number(pr.under) > 1;
return { x: x, line: x.line, own: Number(x.m.favourite) === 1, main: x.m.cbMain === true, two: two, gap: two ? Math.abs(1 / pr.over - 1 / pr.under) : Infinity };
});
var best = function(a) {
return a.slice().sort(function(p, q) {
if (p.gap !== q.gap && Math.abs(p.gap - q.gap) > 1e-9) return p.gap - q.gap;
return Number(q.main) - Number(p.main) || Math.abs(p.line - mid) - Math.abs(q.line - mid) || p.line - q.line;
})[0] || null;
};
var favRows = rows.filter(function(r) { return r.own; });
var top = (favRows.length === 1 ? favRows[0] : best(favRows)) || best(rows.filter(function(r) { return r.two; })) || best(rows.filter(function(r) { return r.main; })), main;
if (top) {
main = top.line;
/* a whole number can end level: step to a listed .5 line beside it only when the
   bookmaker lists one; never fabricate a .5 line nobody offers (owner, 1 Jan 2027) */
if (whole(main) && favRows.length !== 1) { var side = best(rows.filter(function(r) { return Math.abs(Math.abs(r.line - main) - .5) < 1e-9 && (r.two || !top.two); })); if (side) main = side.line; }
} else main = lines.slice().sort(function(a, b) { return Math.abs(a - mid) - Math.abs(b - mid) || b - a; })[0]; /* a listed line only */
var at = rows.filter(function(r) { return Math.abs(r.line - main) < 1e-9; });
var hit = best(at), pick = hit && hit.x;
var base = pick || list.reduce(function(b, x) { return !b || Math.abs(x.line - main) < Math.abs(b.line - main) ? x : b; }, null);
var pr = pick ? bbSportyOutcomePrices(pick.m) : { over: null, under: null };
return {
line: main,
specifier: canonSpec(pick ? pick.specifier : base.specifier),
over: pick && pick.m.suspended !== true ? pr.over : null,
under: pick && pick.m.suspended !== true ? pr.under : null,
mid: String(base.m._rid != null ? base.m._rid : base.m.id),
oids: pick ? bbSportyOutcomeIds(pick.m) : null,
ladder: ladder,
desc: String(base.m.desc || base.m.name || base.m.description || ""),
estimated: false,
suspended: base.m.suspended === true,
rangeLow: lines[0],
rangeHigh: lines[lines.length - 1]
};
}
/* END LOCKED INPUT */
