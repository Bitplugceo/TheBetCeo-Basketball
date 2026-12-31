/* PART of index.html. */
/* LOCKED INPUT bbSportyPickLine: owner order, do not change. */
function bbSportyPickLine(markets, id, wantLine, anchor) {
var list = (markets || []).filter(function(m) {
return !bbSportyIsEstimatedMarket(m) && String(m.id) === String(id) && m.status != null && Number(m.status) === 0 && /total=-?[\d.]+/.test(String(m.specifier || ""));
}).map(function(m) {
var mt = /total=(-?[\d.]+)/.exec(String(m.specifier || ""));
return mt ? {
line: Number(mt[1]),
specifier: String(m.specifier || ""),
m: m
} : null;
}).filter(function(x) {
return !!x && Number.isFinite(x.line);
});
if (!list.length) return null;
var _enabledOnly = list.filter(function(x) {
return x.m.suspended !== true;
});
if (_enabledOnly.length) list = _enabledOnly;
var _ladder = [];
list.forEach(function(x) {
var pr = bbSportyOutcomePrices(x.m);
if (Number.isFinite(pr.over) && pr.over > 1 && Number.isFinite(pr.under) && pr.under > 1 && _ladder.indexOf(x.line) < 0) _ladder.push(x.line);
});
_ladder.sort(function(a, b) {
return a - b;
});
if (!Number.isFinite(wantLine)) return bbSportyMainLine(list, _ladder);
list = list.filter(function(x) {
return x.line === wantLine;
});
if (list.length !== 1) return null;
var _pr = bbSportyOutcomePrices(list[0].m);
return {
line: list[0].line,
specifier: list[0].specifier,
over: _pr.over,
under: _pr.under,
mid: String(list[0].m._rid != null ? list[0].m._rid : list[0].m.id),
oids: bbSportyOutcomeIds(list[0].m),
ladder: _ladder,
desc: String(list[0].m.desc || list[0].m.name || list[0].m.description || ""),
estimated: bbSportyIsEstimatedMarket(list[0].m),
suspended: list[0].m.suspended === true
};
}
/* END LOCKED INPUT */
function bbPickSide(p) {
var t = String(p && p.pick || "").trim().toUpperCase();
if (/^(TEAM\s*A|HOME)\b/.test(t)) return "home";
if (/^(TEAM\s*B|AWAY)\b/.test(t)) return "away";
return "";
}
/* LOCKED INPUT bbSportyFieldAllowedForLeague: owner order, do not change. */
function bbSportyFieldAllowedForLeague(fieldId, league) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
if (key !== "ncaa") return true;
return [ "ftMarket", "hcpMarket", "h1Market", "h2Market", "teamAMarket", "teamBMarket" ].includes(String(fieldId || ""));
}
/* END LOCKED INPUT */
var BB_SPORTY_FIELDS = [ [ "225", "ftMarket", "FT total" ], [ "68", "h1Market", "1H total" ], [ "__qx_h2", "h2Market", "2H total" ], [ "227", "teamAMarket", "Team A total" ], [ "228", "teamBMarket", "Team B total" ], [ "69", "h1TeamAMarket", "1H Team A" ], [ "70", "h1TeamBMarket", "1H Team B" ], [ "__qx_q1", "q1Market", "Q1 total" ], [ "__qx_q1a", "teamAQ1Market", "Team A Q1" ], [ "__qx_q1b", "teamBQ1Market", "Team B Q1" ], [ "__qx_q2", "q2Market", "Q2 total" ], [ "__qx_q3", "q3Market", "Q3 total" ], [ "__qx_q4", "q4Market", "Q4 total" ], [ "__qx_hq", "hqMarket", "Highest Qtr" ], [ "__qx_lq", "lqMarket", "Lowest Qtr" ] ];
var BB_LINE_FIELD_HINTS = {
ftMarket: "e.g. 218.5",
hcpMarket: "e.g. -5.5",
h1Market: "e.g. 108.5",
h2Market: "e.g. 110.5",
teamAMarket: "e.g. 109.5",
teamBMarket: "e.g. 108.5",
h1TeamAMarket: "e.g. 54.5",
h1TeamBMarket: "e.g. 53.5",
q1Market: "e.g. 44.5",
teamAQ1Market: "e.g. 22.5",
teamBQ1Market: "e.g. 21.5",
q2Market: "e.g. 44.5",
q3Market: "e.g. 44.5",
q4Market: "e.g. 44.5",
hqMarket: "e.g. 51.5",
lqMarket: "e.g. 36.5"
};
