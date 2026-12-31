/* PART of index.html. */
/* LOCKED INPUT bbSportyHandicapLadder: owner order, do not change. */
function bbSportyHandicapLadder(markets, home, away) {
var out = [];
(markets || []).forEach(function(m) {
if (!m || m.status == null || Number(m.status) !== 0) return;
if (bbSportyIsEstimatedMarket(m)) return;
var d = String(m.desc || m.name || m.description || "").toLowerCase().replace(/[–—]/g, "-");
if (!bbSportyIsExplicitFtHandicapLabel(d)) return;
var spec = String(m.specifier || ""), periodValues = spec.split(/[|&;,\s]+/).filter(function(part) {
return /^period=/i.test(part);
}).map(function(part) {
return part.slice(part.indexOf("=") + 1);
});
if (periodValues.some(function(value) {
return !/^(?:0|ft|full[-_ ]?time|match|game)$/i.test(value);
}) || new Set(periodValues).size > 1) return;
var parsedSpecifier = bbSportyParseHandicapSpecifier(spec);
if (!parsedSpecifier.ok) return;
var line = parsedSpecifier.line;
var sp = bbSportySidePrices(m, home, away);
var ho = sp.home, ao = sp.away;
var score = Number.isFinite(ho) && Number.isFinite(ao) && ho > 1 && ao > 1 ? Math.abs(Math.log(ho / ao)) : Infinity;
out.push({
line: line,
score: score,
cbMain: m.cbMain === true,
suspended: m.suspended === true,
specifier: spec,
mid: String(m.id),
homePrice: ho,
awayPrice: ao,
hids: {
home: sp.hid,
away: sp.aid
}
});
});
return out;
}
/* END LOCKED INPUT */
/* Design: The engine never uses a whole-number line. Before a side is chosen it becomes the .5 line above it (225 -> 225.5, handicap -4 -> -3.5); an
   OVER pick on it gets the half point in its own favour (OVER 155 -> OVER 154.5). A line typed by hand follows the same rule. */
function bbHalfLine(line) {
var n = Number(line);
return Number.isInteger(n) ? n + .5 : n;
}
/* Design: a whole-number handicap is a .5 line in the field before the side is known (-4 -> -3.5). The whole number is found again when the pick is made, so the pick can take the
   half point on its own side: Team A -3.5, but Team B +4.5 and not +3.5. It is found in the bookmaker's list of the same game (the list holds the whole number but not the .5 line)
   or it was typed by hand. All lines here are seen from Team A, the bookmaker's list from the home side: the two may be turned round. */
function bbHcpFixture() { var f = document.getElementById("fixtureSelect"); return String(f && f.value || ""); }
function bbHcpWholeNote(whole, used) { try { window.__bbHcpNote = { whole: Number(whole), used: Number(used), fixture: bbHcpFixture() }; } catch (_e) {} }
/* a line of a part of the game; period=0 (or ft, match, game) is the whole game */
function bbSportyPartSpecifier(spec) {
return String(spec || "").split(/[|&;,\s]+/).some(function(x) { return /^(?:quarternr|halfnr)=/i.test(x) || /^period=/i.test(x) && !/^period=(?:0|ft|full[-_ ]?time|match|game)$/i.test(x); });
}
function bbHcpListNote(markets) {
try {
var list = [];
(markets || []).forEach(function(m) {
if (!m || String(m.id) !== "223" && String(m.id) !== "16" || bbSportyIsEstimatedMarket(m) || bbSportyPartSpecifier(m.specifier)) return;
var x = bbSportyParseHandicapSpecifier(String(m.specifier || ""));
if (x.ok && list.indexOf(x.line) < 0) list.push(x.line);
});
window.__bbHcpNote = { list: list, fixture: bbHcpFixture() };
} catch (_e) {}
}
function bbHcpOwnLine(line, side) {
try {
var w = window.__bbHcpNote, L = Number(line), whole = null;
if (!w || w.fixture !== bbHcpFixture() || !Number.isFinite(L) || Number.isInteger(L) || side !== "home" && side !== "away") return null;
if (w.list) {
var made = [ 1, -1 ].filter(function(t) { return Number.isInteger(t * L - .5) && w.list.indexOf(t * L - .5) >= 0 && w.list.indexOf(t * L) < 0; });
if (made.length === 1) whole = L - made[0] * .5;
} else if (Number.isInteger(w.whole) && Math.abs(L - w.used) < 1e-6) whole = w.whole;
if (whole === null) return null;
var to = whole + (side === "home" ? .5 : -.5);
return Math.abs(to - L) > 1e-6 ? to : null;
} catch (_e) { return null; }
}
