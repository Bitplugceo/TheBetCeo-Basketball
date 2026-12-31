/* PART of index.html. Inside , piece 2 of 15. */
function candFromPick(p, s, meta) {
var ln = usedLine(p);
return {
market: marketName(p),
marketKey: canonicalParlayMarketKey(p),
pick: pickText(p, meta),
line: isFinite(ln) && (String(p.marketKey || "").toLowerCase() === "handicap" || MoreMarkets.has(p.marketKey) || ln > 0) ? ln : null,
sel: MoreMarkets.words(p) || (String(p.marketKey || "").toLowerCase() === "w_ou" ? bbWouWords(p) : "") || undefined,
paid: PriceRule.price(p.paid),
grade: bbCanonicalPredictionGrade(p),
reach: engineRule.hard() ? p.reach || null : undefined,
dq: DataQuality.pack(p),
win: s,
honest: p.bbCentreOn === true || undefined, /* a chance that was learnt from finished games already is not corrected a second time */
push: bbStrictFinite(p.pushProbability) ? Number(p.pushProbability) : null,
edge: fin(p.edge) ? Number(p.edge) : null,
lock: !!p.isLock,
providerLine: fin(p.providerHandicapLine) ? Number(p.providerHandicapLine) : null,
providerSide: String(p.providerHandicapSide || ""),
side: function() {
var mk = String(p.marketKey || "").toLowerCase();
return (mk === "handicap" || mk === "winner") && typeof bbPickSide === "function" ? bbPickSide(p) : "";
}(),
projection: fin(p.proj) ? Number(p.proj) : fin(p.projection) ? Number(p.projection) : fin(p.projectedTotal) ? Number(p.projectedTotal) : null,
reason: String(p.noPlayReason || p.whyPick || p.note || ""),
lineNote: String(p.lineNote || ""),
lineNoteLong: String(p.lineNoteLong || ""),
h2hStatus: function() {
try {
var _st = p && p.lastFive, _hh = _st && _st.h2h;
var _s = String(_st && _st.rule === "MEETINGS_AND_FORM" && _st.status || _hh && _hh.status || _st && _st.status || "").toUpperCase();
return _s === "PASS" || _s === "FAIL" || _s === "UNAVAILABLE" ? _s : "";
} catch (_h2hStatusErr) {
return "";
}
}(),
book: p.sportyBook && p.sportyBook.eventId && p.sportyBook.marketId && p.sportyBook.outcomeId ? {
eventId: p.sportyBook.eventId,
marketId: p.sportyBook.marketId,
specifier: p.sportyBook.specifier,
outcomeId: p.sportyBook.outcomeId,
providerLine: fin(p.providerHandicapLine) ? Number(p.providerHandicapLine) : null,
providerSide: String(p.providerHandicapSide || "")
} : null
};
}
function apAttachSportyBook(picks, meta, g) {
var stash = window.__bbLineStash, map = { ft: "ftMarket", h1: "h1Market", h2: "h2Market", team_a: "teamAMarket", team_b: "teamBMarket", h1_team_a: "h1TeamAMarket", h1_team_b: "h1TeamBMarket", q1: "q1Market", q2: "q2Market", q3: "q3Market", q4: "q4Market", q1_team_a: "teamAQ1Market", q1_team_b: "teamBQ1Market", hq: "hqMarket", lq: "lqMarket" };
if (!stash || !map || !Array.isArray(picks)) return 0;
var norm = function(v) {
var t = String(v == null ? "" : v).trim().replace(/^sr:match:/i, "");
return /^\d{1,12}$/.test(t) ? t : "";
};
var tn = function(v) {
return String(v == null ? "" : v).toLowerCase().replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
};
var fixIds = [ meta && meta.eventId, g && g.value, g && g.eventId ].map(function(v) {
return String(v == null ? "" : v).trim();
}).filter(Boolean);
var evIds = fixIds.map(norm).filter(Boolean);
var homeN = tn(meta && (meta.homeTeam || meta.homeTeamName) || g && g.home), awayN = tn(meta && (meta.awayTeam || meta.awayTeamName) || g && g.away);
var lg = String(g && g.league || "").toLowerCase();
var entry = null, rank = 0, turned = new Map;
Object.keys(stash).forEach(function(k) {
var e = stash[k];
if (!e || !e.lines) return;
var r = e.fixture && fixIds.indexOf(String(e.fixture)) >= 0 ? 3 : evIds.indexOf(norm(e.eventId)) >= 0 ? 2 : 0;
if (!r && homeN && awayN && e.teamA && e.teamB && (!lg || !e.league || String(e.league).toLowerCase() === lg)) {
var a = tn(e.teamA), b = tn(e.teamB);
if (a === homeN && b === awayN || a === awayN && b === homeN) r = 1;
}
if (r) turned.set(e, !!homeN && !!awayN && tn(e.teamA) === awayN && tn(e.teamB) === homeN && homeN !== awayN);
if (r && (r > rank || r === rank && Number(e.at) > Number(entry.at))) {
entry = e;
rank = r;
}
});
if (!entry) return 0; /* the three bookmakers use one number for a game, so its lines can be booked as they stand */
var evId = norm(entry.sbEventId || entry.eventId);
if (!evId) return 0;
var n = 0;
picks.forEach(function(p) {
if (!p || typeof p !== "object" || p.sportyBook) return;
var mk = String(p.marketKey || "").toLowerCase();
if (turned.get(entry)) mk = mk.replace(/team_([ab])$/, function(_m, t) { return t === "a" ? "team_b" : "team_a"; });
var id = map[mk], rec = id ? entry.lines[id] : null;
if (!rec || !rec.marketId || !rec.specifier) return;
var ln = usedLine(p);
if (!isFinite(ln) || Math.abs(Number(rec.line) - ln) > 1e-6) return;
var up = String(p.displayPick || p.pick || "").toUpperCase();
var side = /\bOVER\b/.test(up) ? "12" : /\bUNDER\b/.test(up) ? "13" : "";
if (!side) return;
p.sportyBook = { eventId: "sr:match:" + evId, marketId: String(rec.marketId), specifier: String(rec.specifier), outcomeId: side };
n++;
});
return n;
}
