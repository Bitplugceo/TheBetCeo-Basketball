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
for (var j = 0; j < outcomes.length; j++) if (outcomes[j] && String(outcomes[j].id) === String(k.outcomeId)) {
outcome = outcomes[j];
break;
}
var outcomeExplicitlyActive = !!outcome && (outcome.status != null && Number(outcome.status) === 0 || outcome.isActive === true || outcome.isActive === 1 || outcome.active === true || outcome.active === 1);
if (!outcome || !outcomeExplicitlyActive || outcome.isActive === false || outcome.isActive === 0 || outcome.active === false || outcome.active === 0 || outcome.status != null && Number(outcome.status) !== 0) return {
ok: false,
reason: "live outcome status is missing or unavailable"
};
if (isHcpLeg) {
var providerSide = bbSportyOutcomeSide(outcome, liveHome, liveAway), wantSide = String(b.side || "");
if (!providerSide || !wantSide) return {
ok: false,
reason: "live handicap side does not match the slip"
};
var engineSide = directFixture ? providerSide : providerSide === "home" ? "away" : providerSide === "away" ? "home" : "";
if (engineSide !== wantSide) return {
ok: false,
reason: "live handicap side does not match the slip"
};
return {
ok: true
};
}
var label = String(outcome.desc || outcome.description || outcome.name || outcome.label || "").toLowerCase();
var actualSide = /\bover\b/.test(label) ? "OVER" : /\bunder\b/.test(label) ? "UNDER" : String(k.outcomeId) === "12" ? "OVER" : String(k.outcomeId) === "13" ? "UNDER" : "";
var pickText = String(b.pick || "").toUpperCase(), expectedSide = /\bOVER\b/.test(pickText) ? "OVER" : /\bUNDER\b/.test(pickText) ? "UNDER" : "";
if (!actualSide || !expectedSide || actualSide !== expectedSide) return {
ok: false,
reason: "live outcome identity does not match the slip"
};
return {
ok: true
};
}
/* END LOCKED INPUT */
/* the last look at a leg. Winner & Total stands in the list of the other markets (292), so it is looked up there: the same game, the same total and the same two sides, with a price now */
function liveCheck(g, data) {
var b = g && g.best || {}; if (String(b.marketKey || "").toLowerCase() !== "w_ou") return bbSportyValidateLiveSelection(g, data);
var k = b.book || {}, id = function(v) { return String(v || "").replace(/^sr:match:/, ""); }, no = function(t) { return { ok: false, reason: t }; };
if (!data || !k.eventId || !k.marketId || !k.specifier || !k.outcomeId) return no("incomplete saved SportyBet identity");
if (id(data.eventId || data.id) && id(data.eventId || data.id) !== id(k.eventId) && id(data.sbEventId) !== id(k.eventId)) return no("live event ID changed");
var sides = bbGameSides(g.home, g.away, Date.parse(String(g.eventDate || "")), String(data.homeTeamName || data.homeName || "").trim(), String(data.awayTeamName || data.awayName || "").trim(), data.estimateStartTime);
if (sides !== "direct" && sides !== "reverse") return no("live fixture teams are ambiguous or do not match the slip");
var now = bbWouBook(data, sides === "reverse", b.line, bbWouWords(b));
return now && now.specifier === String(k.specifier) && now.outcomeId === String(k.outcomeId) && now.marketId === String(k.marketId) ? { ok: true } : no("winner and total is not offered at " + b.line + " any more");
}
function bookBaseUrl() {
return bbWorkerBase();
}
function legName(g) {
return (g && g.home) + " vs " + (g && g.away);
}
/* used in a random code: under the number of SportyBet, or under its own while that is not known yet */
function usedAlready(g) { return !!(g && (RND.used[bookIdOf(g)] || RND.used[g.key])); }
function bookIdOf(g) {
var k = g && g.best && g.best.book;
return String(k && k.eventId || g && g.key || "");
}
function skipHtmlOf(skipped) {
return skipped.length ? '<div class="apMuted" style="padding:6px 0">Not booked (skipped): ' + skipped.map(esc).join(" · ") + "</div>" : "";
}
function movedHtmlOf(moved) {
return moved && moved.length ? '<div class="apMuted" style="padding:6px 0">Booked on the line of now: ' + moved.map(esc).join(" · ") + "</div>" : "";
}
/* a match that stands twice in the slip is booked once: SportyBet refuses a slip with two legs of one match */
function onceEach(list, skipped) {
  var seen = Object.create(null); return list.filter(function (g) {
    var k = g && g.best && g.best.book, id = String(k && k.eventId || g && g.value || "").trim().replace(/^sr:match:/i, ""); if (!/\d$/.test(id)) return true;
    if (seen[id]) { skipped.push(legName(g) + " (stands twice in the slip)"); return false; } seen[id] = 1; return true;
  });
}
function preflightLegs(snapshot) {
var candidates = [], skipped = [];
snapshot.forEach(function(g) {
var b = g && g.best, k = b && b.book, name = legName(g);
var kickoffCheck = kickoffGate(g);
var marketKey = String(b && b.marketKey || "").toLowerCase();
var _identP = b ? resolveMarketIdentity(b) : null;
var _rejP = b ? candidateRejectReason(b, g, {
requireBookIdentity: true
}, Date.now()) : "invalid";
var allowed = typeof getAllowedMarketsForLeague === "function" ? getAllowedMarketsForLeague(g && g.league) : null;
var marketEligibility = typeof getLeagueMarketEligibility === "function" && marketKey ? getLeagueMarketEligibility(g.league, marketKey) : null;
if (!b || !_identP || !_identP.ok || _identP.key !== marketKey) skipped.push(name + " (market label and stored key are inconsistent)"); else if (_rejP && _rejP !== "incomplete_book") skipped.push(name + " (candidate is not bookable: " + _rejP + ")"); else if (!marketKey || allowed && !allowed.has(marketKey) || typeof getLeagueMarketEligibility === "function" && (!marketEligibility || !marketEligibility.playable)) skipped.push(name + " (market is not eligible for this league/format)"); else if (!k || !k.eventId || !k.marketId || !k.specifier && !MoreMarkets.noLine(marketKey) || !k.outcomeId) skipped.push(name + " (" + (g.noBook || "no complete SportyBet selection") + ")"); else if (!kickoffCheck.ok) skipped.push(name + " (" + kickoffCheck.reason + ")"); else candidates.push(g);
});
return {
candidates: onceEach(candidates, skipped),
skipped: skipped
};
}
async function poolMap(items, limit, fn) {
var res = new Array(items.length), next = 0;
async function worker() {
while (next < items.length) {
var i = next++;
res[i] = await fn(items[i], i);
}
}
var ws = [];
for (var w = 0; w < Math.min(limit, items.length); w++) ws.push(worker());
await Promise.all(ws);
return res;
}
/* Design: all games of a slip are read in one question (15 games each), once. Before, every game was asked on its own and once more before the code, and one slow answer stopped the
   whole slip. A game the one question does not bring is asked for on its own; what still does not answer is left out, and the others are booked. */
async function legData(base, ids) {
var out = {}, dig = function(v) { return (/(\d{1,12})$/.exec(String(v || "")) || [])[1] || ""; }, want = ids.map(dig).filter(function(v, i, all) { return v && all.indexOf(v) === i; }), parts = [];
for (var i = 0; i < want.length; i += 15) parts.push(want.slice(i, i + 15));
await Promise.all(parts.map(async function(part) {
try {
var r = await bbFetchT(base + "/sporty/events?ids=" + part.join(","), { headers: { Accept: "application/json" }, cache: "no-store" }, 12e3), js = await r.json(), E = js && js.events || {};
Object.keys(E).forEach(function(k) { var x = E[k], d = x && (x.data || x); if (d && Array.isArray(d.markets)) { out[dig(k)] = d; } });
} catch (_one) {}
}));
var get = function(id) { return out[dig(id)] || null; };
/* SportyBet's own list shows exactly this line, whichever of the three bookmakers was read last */
get.own = function(id, marketId, specifier) { var d = out[dig(id)], bare = function(v) { return String(v || "").toLowerCase().split(/[|&,;]/).filter(Boolean).sort().join("|"); }; return !!d && d.markets.concat(d.own || []).some(function(m) { return m && m.sporty === true && String(m.id) === String(marketId) && bare(m.specifier) === bare(specifier); }); };
return get;
}
/* Design: a pick without a SportyBet selection is looked up once more when Book is tapped, so a game whose lines came late, or whose first question failed, is not left out. */
async function fillBooks(snapshot, say) {
var n = snapshot.filter(function(g) { return g && g.best && !apCompleteBook(g.best); }).length;
if (!n) return snapshot;
if (say) say.innerHTML = '<div class="apMuted">Finding ' + n + " game" + (n === 1 ? "" : "s") + " on SportyBet…</div>";
return poolMap(snapshot, 4, async function(g) {
if (!g || !g.best || apCompleteBook(g.best)) return g;
var b = g.best, live = S.games && S.games[g.key], why = { follow: true }, p = { marketKey: b.marketKey, sel: b.sel, pick: b.pick, displayPick: b.pick, line: b.line, side: b.side };
try {
await apResolveSportyBookAsync([ p ], { homeTeam: g.home, awayTeam: g.away, eventId: g.value, homeAwayReversedWarning: !!(live && live.sidesTurned) }, g, why);
} catch (_e) {}
if (p.sportyBook && p.movedLine != null) {
var to = root.SlipBook.shift(g, { line: p.movedLine, from: Number(b.line), book: p.sportyBook });
return to || Object.assign({}, g, { noBook: "the line is " + p.movedLine + " now, and the pick does not hold on that line" });
}
return Object.assign({}, g, p.sportyBook ? { best: Object.assign({}, b, { book: p.sportyBook }, fin(p.providerHandicapLine) ? { providerLine: p.providerHandicapLine } : {}) } : { noBook: why.text || "" });
});
}
/* the slip on the screen is still the one that was tapped; a selection that was only found in the meantime is no change */
function sameSlip(tapped, now) {
if (tapped === now) return true;
var a = JSON.parse(tapped), b = JSON.parse(now);
return a.length === b.length && a.every(function(x, i) { return x.every(function(v, k) { return v === b[i][k] || k > 8 && !x[9]; }); });
}
async function validateLegs(candidates, skipped) {
Object.keys(_bbSpLiveCheckCache).forEach(function(k) {
if (!bbYounger(_bbSpLiveCheckCache[k] && _bbSpLiveCheckCache[k].at, BB_SP_LIVE_CHECK_TTL)) delete _bbSpLiveCheckCache[k];
});
var base = bookBaseUrl();
var listed = await legData(base, candidates.map(function(g) { return g.best.book.eventId; }));
var results = await poolMap(candidates, 8, async function(g) {
var k = g.best.book, name = legName(g);
try {
var liveData = listed(k.eventId);
if (!liveData) {
var response = await bbSportyLiveCheckEvent(base, k.eventId, {
tries: 1,
timeout: 15e3,
callSite: "validateLegs"
});
liveData = response && response.data;
}
var providerKickoffCheck = kickoffGate(g, liveData);
if (!providerKickoffCheck.ok) return {
ok: false,
reason: name + " (" + providerKickoffCheck.reason + ")"
};
var check = liveCheck(g, liveData), sure = listed.own(k.eventId, k.marketId, k.specifier), prices = PriceRule.list([].concat(liveData && liveData.own || [], liveData && (liveData.markets || liveData.marketList || liveData.marketListVO) || [], liveData && liveData.more || [])), leg = function(x, r) { return { ok: true, game: x, prices: prices, sure: sure, validatedAt: Date.now(), providerKickoff: providerKickoffCheck.providerKickoff, book: Object.assign({}, r.book) }; };
/* Design (owner's order of 23 Dec 2026): a line that has moved is no reason to leave the game out. The leg goes to the bookmaker's line of now, and is named under the code. */
var own = liveData && Array.isArray(liveData.own) ? liveData.own : [], from = function(l, d, was) { return root.SlipBook.others(g, l, leg).filter(function(v) { return bbSportyValidateLiveSelection(v.game, d).ok && !was.some(function(x) { return x.book.specifier === v.book.specifier; }); }); };
/* the lines of SportyBet's own list come first: SportyBet takes those, the lines of the other two it may not have */
var others = function() { var a = own.length ? from(own, Object.assign({}, liveData, { markets: own }), []) : []; a.forEach(function(v) { v.sure = true; }); return a.concat(from(liveData && (liveData.markets || liveData.marketList || liveData.marketListVO), liveData, a)); };
if (!check.ok && others().length) {
g = others()[0].game;
k = g.best.book;
check = { ok: true };
}
if (!check.ok) return {
ok: false,
reason: name + " (" + check.reason + ")"
};
if (!Number.isFinite(bbResolveKnownPushProbability(g.best))) return {
ok: false,
reason: name + " (push probability unavailable for this exact market line; re-select)"
};
return {
ok: true,
game: g,
prices: prices,
sure: sure,
others: others,
validatedAt: Date.now(),
providerKickoff: providerKickoffCheck.providerKickoff,
book: {
eventId: k.eventId,
marketId: k.marketId,
specifier: k.specifier,
outcomeId: k.outcomeId
}
};
} catch (e) {
return {
ok: false,
reason: name + " (live validation failed: " + String(e && e.message || e) + ")"
};
}
});
var accepted = [];
results.forEach(function(v) {
if (!v.ok) skipped.push(v.reason); else {
var kickoffStatus = kickoffGate(v.game);
if (!kickoffStatus.ok) skipped.push(legName(v.game) + " (" + kickoffStatus.reason + ")"); else accepted.push(v);
}
});
return root.SlipBook.paying(accepted, function(v) { return PriceRule.of(v.prices, v.book.marketId, v.book.specifier, v.book.outcomeId); }, function (v, why) { skipped.push(legName(v.game) + " (" + why + ")"); });
}
