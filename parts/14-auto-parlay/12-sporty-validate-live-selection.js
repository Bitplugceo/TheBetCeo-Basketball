/* PART of index.html. Inside , piece 11 of 15. */
function slipStats(sel) {
var combined = 1, raw = 1;
sel.forEach(function(g) {
var c = g.cal || {
p: g.best.win,
raw: g.best.win
};
combined *= c.p;
raw *= c.raw;
});
return {
combined: combined,
raw: raw
};
}
function parlayText(sel, dk) {
var st = slipStats(sel), lines = [];
lines.push("AUTO PARLAY · " + (S && S.cfg && S.cfg.day === 1 ? "Tomorrow" : "Today") + " · " + sel.length + " leg" + (sel.length === 1 ? "" : "s"));
sel.forEach(function(g, i) {
var b = g.best, cal = g.cal;
lines.push(i + 1 + ". " + fmtTime(g) + " · " + (g.leagueLabel || g.league) + " · " + g.home + " vs " + g.away);
lines.push("   " + marketLabel(b, g) + ": " + pickLabel(b, g) + " · " + (b.grade ? "grade " + b.grade + " · " : "") + (fin(b.win) ? Math.round(Number(b.win) * 100) + "%" : "NaN"));
if (cal && cal.backup) lines.push("   backup: " + marketLabel(cal.backup.c, g) + " " + pickLabel(cal.backup.c, g) + " · " + Math.round(Number(cal.backup.c.win) * 100) + "%");
});
lines.push("Conditional all-legs win probability (pushes excluded) ≈ " + fmtPct(st.combined) + " (independence assumed; raw " + fmtPct(st.raw) + ")");
return lines.join("\n");
}
/* LOCKED INPUT bbSportyValidateLiveSelection: owner order, do not change. */
function bbSportyValidateLiveSelection(g, data) {
if (!g || !g.best || !g.best.book || !data || typeof data !== "object") return {
ok: false,
reason: "missing live fixture data"
};
var b = g.best, k = b.book, eventId = String(k.eventId || "").replace(/^sr:match:/, "");
if (!eventId || !k.marketId || !k.specifier && !MoreMarkets.noLine(b.marketKey) || !k.outcomeId) return {
ok: false,
reason: "incomplete saved SportyBet identity"
};
var returnedId = String(data.eventId || data.id || "").replace(/^sr:match:/, "");
if (returnedId && returnedId !== eventId) return {
ok: false,
reason: "live event ID changed"
};
var liveHome = String(data.homeTeamName || data.homeName || "").trim(), liveAway = String(data.awayTeamName || data.awayName || "").trim();
if (!liveHome || !liveAway) return {
ok: false,
reason: "live fixture teams are missing"
};
var fixtureSides = bbGameSides(g.home, g.away, Date.parse(String(g.eventDate || "")), liveHome, liveAway, data.estimateStartTime);
var directFixture = fixtureSides === "direct", reverseFixture = fixtureSides === "reverse";
if (directFixture === reverseFixture) return {
ok: false,
reason: "live fixture teams are ambiguous or do not match the slip"
};
/* the markets without a box of their own stand in a list of their own */
if (MoreMarkets.has(b.marketKey)) return MoreMarkets.lines(b.marketKey, data.more, reverseFixture).some(function(r) { return r.spec === String(k.specifier || "") && r.out[b.sel] === String(k.outcomeId); }) ? { ok: true } : { ok: false, reason: "live market or line is no longer offered" };
var isHcpLeg = String(b.marketKey || "").toLowerCase() === "handicap";
var specifierText = String(k.specifier || "");
var specLine = isHcpLeg ? bbSportyParseHandicapSpecifier(specifierText) : function() {
var m = /(?:^|[|,;&\s])total=(-?\d+(?:\.\d+)?)(?=$|[|,;&\s])/i.exec(specifierText);
return m ? {
ok: true,
line: Number(m[1])
} : {
ok: false,
line: NaN
};
}();
var expectedLine = isHcpLeg && Number.isFinite(Number(b.providerLine)) ? Number(b.providerLine) : Number(b.line);
if (!specLine || !specLine.ok || !Number.isFinite(expectedLine) || Math.abs(Number(specLine.line) - expectedLine) > 1e-9) return {
ok: false,
reason: isHcpLeg ? "live Handicap specifier is malformed, ambiguous or has a different provider line" : "live market line does not match the slip"
};
var markets = data.markets || data.marketList || data.marketListVO;
if (!Array.isArray(markets)) return {
ok: false,
reason: "live market list is missing"
};
var market = null;
for (var i = 0; i < markets.length; i++) {
var m = markets[i];
if (m && String(m.id) === String(k.marketId) && String(m.specifier || "") === String(k.specifier)) {
market = m;
break;
}
}
if (!market) return {
ok: false,
reason: "live market or line is no longer offered"
};
if (market.status == null || Number(market.status) !== 0) return {
ok: false,
reason: "live market status is missing or suspended"
};
var outcomes = market.outcomes || market.outcomeList || market.selections;
if (!Array.isArray(outcomes)) return {
ok: false,
reason: "live outcomes are missing"
};
var outcome = null;
