/* PART of index.html. Inside , piece 11 of 15. */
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
