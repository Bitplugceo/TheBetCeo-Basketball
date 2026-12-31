/* PART of index.html. Inside , piece 4 of 15. */
function selectParlayEx(games, legs, opts) {
opts = opts || {};
var gameOf = function(g, i) { return g.key != null && g.key !== "" ? "k:" + g.key : "i:" + i; };
var n = Math.max(1, parseInt(legs, 10) || 1);
var now = isFinite(Number(opts.now)) && opts.now != null ? Number(opts.now) : Date.now();
var out = {
sel: [],
pool: 0,
games: 0
};
var need = opts.minGrade && opts.minGrade !== "ANY" ? gradeRank(opts.minGrade) : gradeRank("C");
var T = opts.track || null;
var pool = [], admittedByGame = {}, low = {};
(games || []).forEach(function(g, gi) {
if (!g || g.status !== "play" || !kickoffGate(g, null, now).ok) return;
var st = startMs(g);
var alts = Array.isArray(g.alts) && g.alts.length ? g.alts : g.best ? [ g.best ] : [];
var tier = leagueTier(g.league);
alts.forEach(function(rawCandidate, idx) {
if (!rawCandidate || typeof rawCandidate !== "object") return;
var _rej0 = candidateRejectReason(rawCandidate, g, {}, now);
if (_rej0 && _rej0 !== "incomplete_book" && _rej0 !== "line_mismatch") return;
if (bbH2HHides(rawCandidate)) return;
var _ident = resolveMarketIdentity(rawCandidate);
if (!_ident.ok) return;
var c = Object.assign({}, rawCandidate, {
marketKey: _ident.key,
marketIdentity: {
key: _ident.key,
labelKey: _ident.labelKey,
storedKey: _ident.storedKey,
verified: true
}
});
var mkCandidate = c.marketKey;
if (mkCandidate === "other" || mkCandidate === "winner") return;
if (!fin(c.line) && !MoreMarkets.noLine(mkCandidate)) return;
var allowed = typeof getAllowedMarketsForLeague === "function" ? getAllowedMarketsForLeague(g.league) : null;
if (allowed && !allowed.has(mkCandidate)) return;
if (typeof getLeagueMarketEligibility === "function") {
var eligibility = getLeagueMarketEligibility(g.league, mkCandidate);
if (!eligibility || !eligibility.playable) return;
}
if (opts.requireBookIdentity && candidateRejectReason(c, g, {
requireBookIdentity: true
}, now)) return;
if (gradeRank(c.grade) < need) return;
var dir = dirOfCand(c), cal = c.honest === true ? { p: Number(c.win), adj: 0, pen: 0, n: 0 } : calibrate(T, g.league, c.marketKey, dir, Number(c.win), tier);
var pushProb = bbResolveKnownPushProbability(c);
if (!Number.isFinite(pushProb)) return;
var slipPart = { game: gameOf(g, gi), league: String(g.league || ""), market: String(c.marketKey || "").toLowerCase(), p: cal.p, price: Number(c.paid), push: pushProb };
if (!SlipMix.allows(slipPart)) { low[slipPart.game] = 1; return; }
(admittedByGame[gameOf(g, gi)] = admittedByGame[gameOf(g, gi)] || []).push(c);
pool.push({
mix: slipPart,
g: g,
gi: gi,
c: c,
idx: idx,
ck: candKey(c),
p: cal.p,
raw: Number(c.win),
cal: cal,
mk: String(c.marketKey || c.market || "").toLowerCase(),
dir: dir,
tier: tier,
lg: String(g.league || ""),
push: pushProb,
kickoff: st
});
});
});
out.pool = pool.length;
out.games = Object.keys(admittedByGame).length;
out.low = Object.keys(low).filter(function(k) { return !admittedByGame[k]; }).length; /* games whose picks do not pay at their price; a game left out for another reason is not one of them */
if (!pool.length) return out;
function rank(x) {
if (String(opts.rankBy || "WIN").toUpperCase() === "TIME") return -x.kickoff;
return x.p * 100;
}
function better(a, b) {
var d = rank(a) - rank(b);
if (Math.abs(d) > CAL.TIE * 100) return d > 0;
if (a.tier !== b.tier) return a.tier > b.tier;
if (a.cal.n !== b.cal.n) return a.cal.n > b.cal.n;
if (d !== 0) return d > 0;
return (startMs(a.g) || 9e15) <= (startMs(b.g) || 9e15);
}
pool.sort(function(a, b) {
/* the picks of one game: the likeliest, then the lock, then the better grade, whichever way the games are ordered */
return rank(b) - rank(a) || (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15) || a.gi - b.gi || b.p - a.p || Number(!!b.c.lock) - Number(!!a.c.lock) || gradeRank(b.c.grade) - gradeRank(a.c.grade) || a.idx - b.idx;
});
function backupFor(x) {
var bk = null;
pool.forEach(function(y) {
if (gameOf(y.g, y.gi) !== gameOf(x.g, x.gi) || y.ck === x.ck) return;
