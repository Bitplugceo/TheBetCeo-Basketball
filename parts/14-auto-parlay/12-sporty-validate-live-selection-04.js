/* PART of index.html. Inside , piece 11 of 15. */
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
