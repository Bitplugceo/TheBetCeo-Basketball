/* PART of index.html. */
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
