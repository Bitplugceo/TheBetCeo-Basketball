/* PART of index.html. */
/* LOCKED INPUT bbSportyResetFieldPlaceholders: owner order, do not change. */
function bbSportyResetFieldPlaceholders() {
BB_SPORTY_FIELDS.forEach(function(f) {
var el = document.getElementById(f[1]);
if (el && BB_LINE_FIELD_HINTS[f[1]]) el.placeholder = BB_LINE_FIELD_HINTS[f[1]];
});
}
/* END LOCKED INPUT */
var BB_SPORTY_QX_IDS = {
hq: [],
lq: [],
q1: [],
q1a: [],
q1b: [],
q2: [],
q3: [],
q4: []
};
var BB_SPORTY_KINDS = {
225: "ft",
68: "h1",
__qx_h2: "h2",
227: "a",
228: "b",
69: "h1a",
70: "h1b",
__qx_hq: "hq",
__qx_lq: "lq",
__qx_q1: "q1",
__qx_q1a: "q1a",
__qx_q1b: "q1b",
__qx_q2: "q2",
__qx_q3: "q3",
__qx_q4: "q4"
};
var BB_SPORTY_ALT_IDS = {
225: [ "18" ],
227: [ "19" ],
228: [ "20" ],
68: [ "60018", "1068" ],
69: [ "60019" ],
70: [ "60020" ]
};
/* LOCKED INPUT bbSportyNameIn: owner order, do not change. */
function bbSportyNameIn(d, name) {
var n = String(name || "").toLowerCase().replace(/\s+/g, " ").trim();
if (n.length < 3) return false;
var esc = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
return new RegExp("(^|[^a-z0-9])" + esc + "([^a-z0-9]|$)").test(String(d || "").toLowerCase());
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyQxTeamish: owner order, do not change. */
function bbSportyQxTeamish(m, home, away) {
var d = String(m && (m.desc || m.name) || "").toLowerCase();
return /\bhome\b|\baway\b|\bteam\b/.test(d) || bbSportyNameIn(d, home) || bbSportyNameIn(d, away);
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyDescMatch: owner order, do not change. */
function bbSportyDescMatch(m, kind, home, away) {
var d = String(m && (m.desc || m.name) || "").toLowerCase();
if ((/^q[1-4]$/.test(kind) || kind === "hq" || kind === "lq") && (bbSportyNameIn(d, home) || bbSportyNameIn(d, away))) return false;
if (kind === "q1a" || kind === "q1b") {
var dqTeam = d.replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim();
if (!/(?:1st|first) quarter|quarter\s*1|\bq1\b/.test(dqTeam) || !/(over\/under|total|o\/u)/.test(dqTeam) || /handicap|spread|odd|even|exact|race|margin|winner|highest|lowest|which|1x2/.test(dqTeam)) return false;
var hasHome = /\bhome\b|\bhome team\b/.test(dqTeam) || bbSportyNameIn(dqTeam, home);
var hasAway = /\baway\b|\baway team\b/.test(dqTeam) || bbSportyNameIn(dqTeam, away);
return kind === "q1a" ? hasHome && !hasAway : hasAway && !hasHome;
}
if (/^q[1-4]$/.test(kind)) {
var _dq = d.replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim();
var _mq = /^(?:(1st|first|2nd|second|3rd|third|4th|fourth)\s+quarter|quarter\s+([1-4])|q([1-4]))\s*[-:]?\s*(?:over\/under|total|o\/u|total points)$/.exec(_dq);
if (!_mq) return false;
var _ordMap = {
"1st": "1",
first: "1",
"2nd": "2",
second: "2",
"3rd": "3",
third: "3",
"4th": "4",
fourth: "4"
};
return (_ordMap[_mq[1]] || _mq[2] || _mq[3]) === kind.charAt(1);
}
if (kind === "h2") {
if (!d || !/(over\/under|total|o\/u)/.test(d) || /1st half|first half|\b1h\b|quarter|handicap|odd|even|exact|race|margin/.test(d)) return false;
return /2nd half|second half|\b2h\b/.test(d) && !/\bhome\b|\baway\b|\bteam\b/.test(d) && !bbSportyNameIn(d, home) && !bbSportyNameIn(d, away);
}
if (kind === "hq" || kind === "lq") {
if (!d || !/(over\/under|total|o\/u)/.test(d) || /odd|even|exact|race|margin|handicap|1x2|which|winner|half|\bhome\b|\baway\b|\bteam\b/.test(d)) return false;
return kind === "hq" ? /(highest|most)\s+scoring\s+quarter/.test(d) : /(lowest|least|fewest)\s+scoring\s+quarter/.test(d);
}
if (!d || !/(over\/under|total|o\/u)/.test(d) || /quarter|2nd half|second half|\b2h\b|handicap|odd|even|exact|race|margin/.test(d)) return false;
var h1 = /1st half|first half|\b1h\b/.test(d);
var hn = String(home || "").toLowerCase(), an = String(away || "").toLowerCase();
var isHome = /\bhome\b/.test(d) || hn && d.indexOf(hn) >= 0;
var isAway = /\baway\b/.test(d) || an && d.indexOf(an) >= 0;
if (kind === "ft") return !h1 && !isHome && !isAway;
if (kind === "h1") return h1 && !isHome && !isAway;
if (kind === "a") return !h1 && isHome && !isAway;
if (kind === "b") return !h1 && isAway && !isHome;
if (kind === "h1a") return h1 && isHome && !isAway;
if (kind === "h1b") return h1 && isAway && !isHome;
return false;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyIsExplicitFtHandicapLabel: owner order, do not change. */
function bbSportyIsExplicitFtHandicapLabel(value) {
var d = String(value || "").toLowerCase().replace(/[–—]/g, "-").replace(/[_/]+/g, " ").replace(/\s+/g, " ").trim();
if (!d || /\b(team|player|first|second|half|quarter|period|1h|2h|q[1-4])\b/.test(d)) return false;
return /\b(handicap|spread)\b/.test(d) && !/\b(?:set|map|inning)\b/.test(d);
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyParseHandicapSpecifier: owner order, do not change. */
function bbSportyParseHandicapSpecifier(specifier) {
const raw = String(specifier == null ? "" : specifier);
if (!raw.trim()) return {
ok: false,
line: NaN,
key: "",
original: raw,
reason: "missing_specifier"
};
const parts = raw.split(/[|&;,\s]+/).filter(Boolean);
const aliases = new Set([ "hcp", "handicap", "spread" ]);
const found = [];
let malformed = false;
for (const part of parts) {
const eq = part.indexOf("=");
if (eq < 0) {
const bare = part.toLowerCase();
if (aliases.has(bare)) malformed = true;
continue;
}
const key = part.slice(0, eq).trim().toLowerCase();
if (!aliases.has(key)) continue;
const valueText = part.slice(eq + 1).trim();
if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(valueText)) {
malformed = true;
continue;
}
const line = Number(valueText);
if (!Number.isFinite(line) || Math.abs(line) > 50) {
malformed = true;
continue;
}
found.push({
key: key,
line: line
});
}
if (malformed) return {
ok: false,
line: NaN,
key: "",
original: raw,
reason: "malformed_or_out_of_range_handicap_value"
};
if (!found.length) return {
ok: false,
line: NaN,
key: "",
original: raw,
reason: "handicap_line_not_in_specifier"
};
const distinct = Array.from(new Set(found.map(x => x.line)));
if (distinct.length !== 1) return {
ok: false,
line: NaN,
key: "",
original: raw,
reason: "conflicting_duplicate_handicap_values"
};
return {
ok: true,
line: distinct[0],
key: found[0].key,
aliases: found.map(x => x.key),
original: raw,
reason: ""
};
}
/* END LOCKED INPUT */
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
