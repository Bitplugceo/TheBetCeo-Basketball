/* PART of index.html. */
/* LOCKED INPUT bbSportyOutcomePrices: owner order, do not change. */
function bbSportyOutcomePrices(m) {
var out = {
over: null,
under: null,
ambiguous: false,
reason: null
};
try {
if (!m || m.status == null || Number(m.status) !== 0) return out;
var arr = m.outcomes || m.outcomeList || m.selections;
if (!Array.isArray(arr)) return out;
var candidates = {
over: [],
under: []
}, seen = {
over: 0,
under: 0
};
arr.forEach(function(o) {
if (!o || typeof o !== "object" || o.isActive === 0 || o.isActive === false || o.active === 0 || o.active === false || o.status != null && Number(o.status) !== 0) return;
var explicitActive = o.status != null && Number(o.status) === 0 || o.isActive === true || o.isActive === 1 || o.active === true || o.active === 1;
if (!explicitActive) return;
var label = String(o.desc || o.description || o.name || o.label || "").toLowerCase(), id = String(o.id == null ? "" : o.id);
var side = /\bover\b/.test(label) ? "over" : /\bunder\b/.test(label) ? "under" : id === "12" ? "over" : id === "13" ? "under" : "";
if (side) seen[side]++;
var raw = o.odds != null ? o.odds : o.odd != null ? o.odd : o.price != null ? o.price : o.decimalOdds;
var v = bbStrictFinite(raw) ? Number(raw) : NaN;
if (side && Number.isFinite(v) && v > 1 && v < 100) candidates[side].push(v);
});
[ "over", "under" ].forEach(function(side) {
if (seen[side] > 1) {
out.ambiguous = true;
out.reason = "duplicate_active_" + side + "_outcomes";
} else if (candidates[side].length === 1) out[side] = candidates[side][0];
});
if (out.ambiguous) {
out.over = null;
out.under = null;
}
} catch (_e) {
out.over = null;
out.under = null;
out.ambiguous = true;
out.reason = "outcome_parse_error";
}
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyOutcomeIds: owner order, do not change. */
function bbSportyOutcomeIds(m) {
var out = {
over: null,
under: null
}, seen = {
over: 0,
under: 0
};
try {
var arr = m && (m.outcomes || m.outcomeList || m.selections);
if (!Array.isArray(arr)) return out;
arr.forEach(function(o) {
if (!o || typeof o !== "object" || o.id == null || o.isActive === 0 || o.isActive === false || o.active === 0 || o.active === false || o.status != null && Number(o.status) !== 0) return;
var explicitActive = o.status != null && Number(o.status) === 0 || o.isActive === true || o.isActive === 1 || o.active === true || o.active === 1;
if (!explicitActive) return;
var label = String(o.desc || o.description || o.name || o.label || "").toLowerCase(), id = String(o.id);
var side = /\bover\b/.test(label) ? "over" : /\bunder\b/.test(label) ? "under" : id === "12" ? "over" : id === "13" ? "under" : "";
if (!side) return;
seen[side]++;
out[side] = id;
});
if (seen.over > 1) out.over = null;
if (seen.under > 1) out.under = null;
} catch (_e) {}
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyOutcomeSide: owner order, do not change. */
function bbSportyOutcomeSide(o, home, away) {
var label = String(o && (o.desc || o.description || o.name || o.label) || "").toLowerCase(), id = String(o && o.id != null ? o.id : "");
var hw = /\bhome\b|\bhost\b/.test(label), aw = /\baway\b|\bvisitor\b|\bguest\b/.test(label);
if (hw && !aw) return "home";
if (aw && !hw) return "away";
var nh = bbSportyNameIn(label, home), na = bbSportyNameIn(label, away);
if (nh && !na) return "home";
if (na && !nh) return "away";
if (id === "1714" || id === "4") return "home";
if (id === "1715" || id === "5") return "away";
return "";
}
/* END LOCKED INPUT */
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
var top = best(rows.filter(function(r) { return r.own; })) || best(rows.filter(function(r) { return r.two; })) || best(rows.filter(function(r) { return r.main; })), main;
if (top) {
main = top.line;
/* a whole number can end level: the .5 line beside it that is closest to 50/50, else the one above */
if (whole(main)) { var side = best(rows.filter(function(r) { return Math.abs(Math.abs(r.line - main) - .5) < 1e-9 && (r.two || !top.two); })); main = side ? side.line : main + .5; }
} else main = whole(mid * 2) && !whole(mid) ? mid : Math.floor(mid + 1e-9) + .5;
var at = rows.filter(function(r) { return Math.abs(r.line - main) < 1e-9; });
var hit = best(at), pick = hit && hit.x;
var base = pick || list.reduce(function(b, x) { return !b || Math.abs(x.line - main) < Math.abs(b.line - main) ? x : b; }, null);
var pr = pick ? bbSportyOutcomePrices(pick.m) : { over: null, under: null };
return {
line: main,
specifier: pick ? pick.specifier : base.specifier.replace(/total=-?[\d.]+/, "total=" + main),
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
/* LOCKED NOTE #41: chosen by the owner, see LOCKED-NOTES.md. */
var _regOnly = list.filter(function(x) {
return x.m.cbKey === "basketball.2nd_half_total";
});
if (_regOnly.length) list = _regOnly;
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
