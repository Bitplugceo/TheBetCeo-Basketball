/* PART of index.html. */
(function() {
if (typeof document === "undefined") return;
document.addEventListener("change", function(e) {
var el = e && e.target, m = el && /^(?:(hcp)|ft|h1|h2|team[AB](?:Q1)?|h1Team[AB]|hq|lq|q[1-4])Market$/.exec(String(el.id || ""));
if (!m) return;
if (!m[1] && window.__bbTypedWhole) delete window.__bbTypedWhole[el.id];
if (!/^\s*[+-]?\d{1,4}(?:[.,]0*)?\s*$/.test(String(el.value || ""))) return;
var n = Number(String(el.value).replace(",", "."));
if (!m[1] && !(n > 0)) return;
var half = bbHalfLine(n);
if (m[1]) bbHcpWholeNote(n, half); else if (Number.isInteger(n)) window.__bbTypedWhole = Object.assign({}, window.__bbTypedWhole, { [el.id]: { whole: n, used: half, fixture: bbHcpFixture() } });
el.value = (m[1] && half > 0 ? "+" : "") + half;
}, true);
})();
/* Design: A whole-number handicap line becomes the .5 line above it. */
/* LOCKED INPUT bbSportyHcpWholeToHalf: owner order, do not change. */
function bbSportyHcpWholeToHalf(c, all) {
if (!c || !Number.isInteger(c.line)) return null;
var hl = c.line + .5, xs = (all || []).filter(function(x) {
return x.line === hl;
});
var x = xs[0];
if (x) return {
line: x.line,
specifier: x.specifier,
mid: x.mid,
over: null,
under: null,
oids: null,
homePrice: Number(x.homePrice) > 1 ? x.homePrice : null,
awayPrice: Number(x.awayPrice) > 1 ? x.awayPrice : null,
hids: x.hids,
suspended: x.suspended === true
};
return {
line: hl,
specifier: String(c.specifier || "").replace(/((?:^|[|&;,\s])(?:hcp|handicap|spread)=)[+-]?(?:\d+(?:\.\d*)?|\.\d+)/i, "$1" + hl),
mid: c.mid,
over: null,
under: null,
oids: null,
homePrice: null,
awayPrice: null,
hids: c.hids,
suspended: c.suspended === true,
halfFromWhole: c.line
};
}
/* END LOCKED INPUT */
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
/* LOCKED INPUT bbSportyResolveField: owner order, do not change. */
function bbSportyResolveField(markets, f, home, away, want, ctx) {
var kind = BB_SPORTY_KINDS[f[0]], isQx = String(f[0]).indexOf("__qx_") === 0;
var desired = Number.isFinite(want) ? want : undefined, found = null;
var candidates = Array.isArray(markets) ? markets : [];
if (!kind) return null;
if (/^q[1-4]$/.test(kind)) {
var qn = kind.charAt(1);
var q236 = candidates.filter(function(m) {
if (!m || String(m.id) !== "236") return false;
var tag = /quarternr=(\d)/i.exec(String(m.specifier || ""));
if (tag ? tag[1] !== qn : !bbSportyDescMatch(m, kind, home, away)) return false;
return !bbSportyQxTeamish(m, home, away);
}).map(function(m) {
return Object.assign({}, m, {
id: "__q236_" + qn,
_rid: m.id
});
});
found = bbSportyPickLine(q236, "__q236_" + qn, desired);
}
var ids = isQx ? BB_SPORTY_QX_IDS[kind] || [] : [ String(f[0]) ];
if (!found) {
for (var i = 0; i < ids.length && !found; i++) found = bbSportyPickLine(candidates, String(ids[i]), desired);
}
var altIds = BB_SPORTY_ALT_IDS[String(f[0])] || [];
if (!found) {
for (var ai = 0; ai < altIds.length && !found; ai++) {
var alt = candidates.filter(function(m) {
if (!m || String(m.id) !== String(altIds[ai])) return false;
var desc = String(m.desc || m.name || "").trim();
return !desc || bbSportyDescMatch(m, kind, home, away);
});
found = bbSportyPickLine(alt, String(altIds[ai]), desired);
}
}
if (!found) {
var byDescription = candidates.filter(function(m) {
return !!(m && bbSportyDescMatch(m, kind, home, away));
}).map(function(m) {
return Object.assign({}, m, {
id: "__desc_" + String(f[0]),
_rid: m.id
});
});
found = bbSportyPickLine(byDescription, "__desc_" + String(f[0]), desired);
}
if (found && kind === "h2" && !bbSportyH2Plausible(found.line, ctx)) return null;
return found;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyParseEvent: owner order, do not change. */
function bbSportyParseEvent(data) {
var out = {};
var markets = data && data.markets || [];
var home = data && data.homeTeamName, away = data && data.awayTeamName;
var _ctx = {};
BB_SPORTY_FIELDS.forEach(function(f) {
var _leagueForSporty = document.getElementById("leagueSelect")?.value || "";
if (!bbSportyFieldAllowedForLeague(f[1], _leagueForSporty)) return;
var r = bbSportyResolveField(markets, f, home, away, NaN, _ctx);
if (r) {
out[f[2]] = {
field: f,
r: r
};
if (f[2] === "FT total") _ctx.ft = Number(r.line);
if (f[2] === "1H total") _ctx.h1 = Number(r.line);
}
});
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyQxSanity: owner order, do not change. */
function bbSportyQxSanity(parsed) {
var skipped = [], ft = parsed && parsed["FT total"] && Number(parsed["FT total"].r.line);
if (!(ft > 0)) return skipped;
var avg = ft / 4;
try {
var _h2e = parsed["2H total"], _h1e = parsed["1H total"];
if (_h2e && !bbSportyH2Plausible(_h2e.r.line, {
ft: ft,
h1: _h1e ? Number(_h1e.r.line) : NaN
})) {
skipped.push("2H total " + _h2e.r.line + " (does not fit FT " + ft + (_h1e ? " minus 1H " + _h1e.r.line : "") + ")");
delete parsed["2H total"];
}
} catch (_h2e2) {}
[ [ "Q1 total", .6, 1.4 ], [ "Q2 total", .6, 1.4 ], [ "Q3 total", .6, 1.4 ], [ "Q4 total", .6, 1.4 ], [ "Highest Qtr", .95, 1.6 ], [ "Lowest Qtr", .5, 1.05 ] ].forEach(function(c) {
var e = parsed[c[0]];
if (!e) return;
var ln = Number(e.r.line);
if (!(ln >= avg * c[1] && ln <= avg * c[2])) {
skipped.push(c[0] + " " + ln);
delete parsed[c[0]];
}
});
if (parsed["Highest Qtr"] && parsed["Lowest Qtr"] && Number(parsed["Highest Qtr"].r.line) <= Number(parsed["Lowest Qtr"].r.line)) {
skipped.push("Highest " + parsed["Highest Qtr"].r.line + " / Lowest " + parsed["Lowest Qtr"].r.line + " (highest must be above lowest)");
delete parsed["Highest Qtr"];
delete parsed["Lowest Qtr"];
}
return skipped;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyEngineSidesReversed: owner order, do not change. */
function bbSportyEngineSidesReversed(sportyHome, sportyAway, engineA, engineB, hint) {
var direct = bbStrictTeamNameMatch(engineA, sportyHome) && bbStrictTeamNameMatch(engineB, sportyAway);
var reverse = bbStrictTeamNameMatch(engineA, sportyAway) && bbStrictTeamNameMatch(engineB, sportyHome);
if (reverse && !direct) return true;
if (direct && !reverse) return false;
var sides = bbGameSides(engineA, engineB, 0, sportyHome, sportyAway, 0);
if (sides) return sides === "reverse";
var d1 = bbSportyNameScore2(engineA, sportyHome), d2 = bbSportyNameScore2(engineB, sportyAway);
var r1 = bbSportyNameScore2(engineA, sportyAway), r2 = bbSportyNameScore2(engineB, sportyHome);
var directScore = Math.min(d1, d2), reverseScore = Math.min(r1, r2);
if (reverseScore >= .7 && reverseScore > directScore + .03) return true;
if (directScore >= .7 && directScore > reverseScore + .03) return false;
return hint === true;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportySwapTeamField: owner order, do not change. */
function bbSportySwapTeamField(field) {
if (!field) return field;
var pairs = {
227: [ "228", "teamBMarket" ],
228: [ "227", "teamAMarket" ],
69: [ "70", "h1TeamBMarket" ],
70: [ "69", "h1TeamAMarket" ],
__qx_q1a: [ "__qx_q1b", "teamBQ1Market" ],
__qx_q1b: [ "__qx_q1a", "teamAQ1Market" ]
};
var pair = pairs[String(field[0])];
return pair ? [ pair[0], pair[1], field[2] ] : field;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportySwapParsedTeamFields: owner order, do not change. */
function bbSportySwapParsedTeamFields(parsed) {
Object.keys(parsed || {}).forEach(function(name) {
var item = parsed[name];
if (item && item.field) item.field = bbSportySwapTeamField(item.field);
});
return parsed;
}
/* END LOCKED INPUT */
(function() {
if (typeof document === "undefined") return;
document.addEventListener("input", function(e) {
if (e && e.target && e.isTrusted && e.target.dataset && e.target.dataset.bbAutoFill) {
try {
delete e.target.dataset.bbAutoFill;
} catch (_pe) {}
try {
var _pmStore = typeof window !== "undefined" ? window : globalThis;
if (_pmStore.__bbAutoFillMeta && e.target.id) delete _pmStore.__bbAutoFillMeta[e.target.id];
} catch (_pme) {}
}
}, true);
})();
