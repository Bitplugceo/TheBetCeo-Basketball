/* PART of index.html. */
/* Design (owner's order of 30 Dec 2026): the markets without a box of their own (shared/more-markets.js) as normal predictions. Every one stands on a line and a price a bookmaker shows now; without
   one there is no pick. The points come out of the same played-through games as all other markets, so they never contradict them; the winning margin and all quarters keep the rule of the server's own
   test on past games (tools/specials-core.mjs), the longest run, assists, free throws and 2-pointers its numbers from the box scores. A pick needs its chance, the engine's 60% rule in the last five
   games of both teams and in the meetings, and a price at which it pays. */
var BB_MORE_NONE = "None of the three bookmakers shows a line with a price for this market now.", BB_MORE_NOBODY = "None of the three bookmakers has this market.";
/* the kept lines of the game that is open */
function bbLineStashNow(league) {
var stash = window.__bbLineStash, v = window.__bbSportyVerifiedEvent, fs = document.getElementById("fixtureSelect"), fv = String(fs && fs.value || ""), e = null;
if (!stash || !v || !fv || String(v.fixture) !== fv || String(v.league) !== String(league || "")) return { why: "NO_VERIFIED_LINE_STASH", e: null };
Object.keys(stash).forEach(function(k) { var x = stash[k]; if (x && x.lines && String(x.eventId) === String(v.eventId) && String(x.fixture) === fv && (!e || Number(x.at) > Number(e.at))) e = x; });
return { why: e ? "" : "EVENT_NOT_IN_LINE_STASH", e: e };
}
/* the last five games of both teams and the meetings, the points of Team A first */
function bbMoreGames() {
var root = typeof AppState !== "undefined" && AppState.context && AppState.context.data || {}, cut = bbLast5CutoffMs();
var whole = function(l) { return l.every(Number.isSafeInteger); }, make = function(own, opp, turn) { var two = function(a, b) { return whole([ a, b ]) ? turn ? [ b, a ] : [ a, b ] : null; }; return { ft: two(own.ft, opp.ft), h1: two(own.h1, opp.h1), h2: two(own.h2, opp.h2), q: whole(own.q.concat(opp.q)) && own.q.length === 4 && opp.q.length === 4 ? own.q.map(function(x, i) { return two(x, opp.q[i]); }) : null }; };
var last = function(side) { var rows = root[side] && root[side].overall && root[side].overall.overallGameRows5 || []; return rows.filter(function(r) { var ms = r ? bbParseEventTimeMs(r.date) : NaN; return Number.isFinite(ms) && ms < cut; }).slice(0, 5).map(function(r) { return make({ ft: r.myFT, h1: r.h1, h2: r.h2, q: [ r.q1, r.q2, r.q3, r.q4 ] }, { ft: r.oppFT, h1: r.oh1, h2: r.oh2, q: [ r.oppQ1, r.oppQ2, r.oppQ3, r.oppQ4 ] }, side === "B"); }); };
var met = (typeof bbH2HFinalMeetings === "function" ? bbH2HFinalMeetings(true) : null) || [];
return { A: last("A"), B: last("B"), M: met.map(function(x) { var r = x.row, n = function(v) { return v == null || v === "" ? NaN : Number(v); }; return make({ ft: n(r.aFT), h1: n(r.aH1), h2: n(r.aH2), q: (r.aQ || []).map(n) }, { ft: n(r.bFT), h1: n(r.bH1), h2: n(r.bH2), q: (r.bQ || []).map(n) }, false); }) };
}
/* the games the engine has played through for this run */
function bbMoreSamples() {
var s = window.__bbUnifiedMarketSimulation && window.__bbUnifiedMarketSimulation.marketSamples, out = []; if (!s || !Array.isArray(s.team_a) || !Array.isArray(s.team_b)) return out;
var n = Math.min(s.team_a.length, s.team_b.length), half = Array.isArray(s.h1_team_a) && s.h1_team_a.length >= n && Array.isArray(s.h1_team_b) && s.h1_team_b.length >= n, quarters = [ 1, 2, 3, 4 ].every(function(q) { return Array.isArray(s["q" + q + "_team_a"]) && s["q" + q + "_team_a"].length >= n && Array.isArray(s["q" + q + "_team_b"]) && s["q" + q + "_team_b"].length >= n; });
for (var i = 0; i < n; i++) {
var a = s.team_a[i], b = s.team_b[i], q = quarters ? [ [ s.q1_team_a[i], s.q1_team_b[i] ], [ s.q2_team_a[i], s.q2_team_b[i] ], [ s.q3_team_a[i], s.q3_team_b[i] ], [ s.q4_team_a[i], s.q4_team_b[i] ] ] : null, h = q ? [ q[0][0] + q[1][0], q[0][1] + q[1][1] ] : half ? [ s.h1_team_a[i], s.h1_team_b[i] ] : null;
out.push({ ft: [ a, b ], h1: h, h2: h ? [ Math.max(0, a - h[0]), Math.max(0, b - h[1]) ] : null, q: q });
}
return out;
}
/* does the past stand behind it? the same rule as for every other market */
function bbMoreBacked(k, sel, games) {
var form = engineRule.form({ A: MoreMarkets.past(k, sel, games.A), B: MoreMarkets.past(k, sel, games.B) }, .5, "OVER"), c = engineRule.count(MoreMarkets.past(k, sel, games.M), .5, "OVER", engineRule.MEETINGS);
var met = bbLast5H2HGap() ? { status: "GAP" } : { status: c.decided < 2 ? "UNAVAILABLE" : c.hits >= c.required ? "PASS" : "FAIL", used: c.used, hits: c.hits, decided: c.decided, requiredHits: c.required, pushes: c.pushes }; return { form: form, h2h: met, why: engineRule.agree(met, form) };
}
function bbMoreMean(list) { var n = 0, s = 0; list.forEach(function(v) { if (typeof v === "number" && isFinite(v)) { n++; s += v; } }); return n ? s / n : NaN; }
function bbMoreBell(z) { return .5 * (1 + (z < 0 ? -1 : 1) * Math.sqrt(1 - Math.exp(-2 * z * z / Math.PI))); }
/* one market of one game. c: { league, base, e: the kept lines, games, samples, stats: the server's numbers of this game, picks: the server's picks of this game } */
function bbMorePick(d, c) {
var p = bbMmBase(d.name, d.k, c.league, c.base), shown = c.e ? MoreMarkets.lines(d.k, c.e.more, c.e.swapped) : [], st = d.stat ? c.stats && c.stats[d.stat] : null, pct = function(x) { return Math.round(100 * x) + "%"; }; p._idx = 100 + MoreMarkets.LIST.indexOf(d); p.line = null; p.lockRestricted = true; p.isMore = true;
p.proj = d.stat ? st && typeof st.p === "number" ? st.p : NaN : bbMoreMean(c.samples.map(function(g) { var v = MoreMarkets.value(d.k, g); return d.kind === "group" ? Math.abs(v) : v; })); if (d.kind === "yes") p.proj = NaN; if (d.kind === "hcp") p.marginProjection = p.proj;
if (!d.id) return bbMmNoPlay(p, BB_MORE_NOBODY); var row = shown[0]; if (!row) return bbMmNoPlay(p, BB_MORE_NONE);
p.line = Number.isFinite(row.line) ? row.line : null; p.edge = d.kind === "hcp" ? p.proj + row.line : d.kind === "ou" ? p.proj - row.line : NaN; p.decisionLine = p.trackerLine = p.displayLineUsed = p.line; p.displayEdge = p.rawEdge = p.edge;
var sure = null, best = "", chance = NaN, need = MoreMarkets.MIN_P, said = null, share = bbMorePull(c.league, d.k), pulled = function(w, x) { var f = bbMoreFair(row, w); return Number.isFinite(f) ? f + share * (x - f) : NaN; }, top = NaN;
if (d.kind === "group" || d.kind === "yes") {
/* the rule of the server's own past test decides, and only its picks */
said = (c.picks || []).filter(function(x) { return x && x.k === d.k; })[0]; if (!said) return bbMmNoPlay(p, d.kind === "yes" ? "It is not at least 60% sure that one team wins all four quarters, or the last games do not back it." : "No group of the winning margin is at least 60% sure and backed by the last games.");
best = MoreMarkets.text(d.k, { say: said.say }); chance = Number(said.p); need = .6; if (share !== null) { p.bbEvOldWin = chance; chance = pulled(best, chance); need = 0; }
} else Object.keys(row.prices).forEach(function(w) {
var sel = MoreMarkets.parse(d.k, w), x = d.kind !== "ou" ? MoreMarkets.chance(d.k, sel, c.samples) : !st ? NaN : Array.isArray(st.h) ? bbMoreShare(st.h, sel) : bbMoreBell((sel.dir === "OVER" ? 1 : -1) * (st.p - sel.total) / st.s); if (share !== null && Number.isFinite(x)) { var y = pulled(w, x), v = y * PriceRule.price(row.prices[w]); if (Number.isFinite(v) && !(top >= v)) { top = v; chance = y; best = w; p.bbEvOldWin = x; } return; }
if (Number.isFinite(x) && !(chance >= x)) { chance = x; best = w; }
});
if (share !== null && !said) need = 0;
if (!best || !Number.isFinite(chance)) return bbMmNoPlay(p, d.stat ? "There are not enough box scores of these teams yet." : "The engine has no numbers for this part of the game.");
var sel = MoreMarkets.parse(d.k, best), paid = PriceRule.price(row.prices[best]), side = sel.team ? sel.team === "A" ? "home" : "away" : sel.dir ? sel.dir.toLowerCase() : "", other = Object.keys(row.prices).filter(function(w) { return w !== best; });
p.paid = paid; p.priceReceipt = bbMakePriceReceipt({ book: bbReceiptBook(row.book), marketKey: d.k, marketId: d.id, specifier: row.spec, outcomeId: row.out[best] || null, side: side || best, line: p.line, price: paid, oppositePrice: d.kind === "hcp" || d.kind === "ou" ? PriceRule.price(row.prices[other[0]]) : null, mainLine: true, quoteAt: row.at || null, sourceRoute: String(c.e.provider || "line-stash") });
var off = function(why) { p.blockedPick = best; return bbMmNoPlay(p, why); }; if (paid === null) return off(BB_MORE_NONE); if (chance < need) return off("The chance of " + best + " is " + pct(chance) + ", below the " + pct(need) + " a pick needs.");
if (!said) { var past = d.stat ? st : null, games = past ? { A: past.A, B: past.B, M: past.M } : null; if (games) Object.keys(games).forEach(function(s) { games[s] = (games[s] || []).map(function(v) { var o = {}; o[d.stat] = v; return { stat: o }; }); });
sure = bbMoreBacked(d.k, sel, games || c.games); p.lastFive = { ok: !sure.why || !engineRule.hard(), status: sure.why ? "FAIL" : "PASS", rule: "MEETINGS_AND_FORM", market: d.k, form: sure.form, h2h: sure.h2h };
if (sure.why && engineRule.hard()) return off(sure.why === "meetings" ? sure.h2h.status === "GAP" ? "The meetings of the two teams could not be read." : "The meetings do not back " + best + ": " + sure.h2h.hits + " of " + sure.h2h.decided + "." : "The last five games do not back " + best + ": " + sure.form.text + "."); }
var stop = typeof bbValueStops === "function" ? bbValueStops(chance, paid) : PriceRule.stops(chance, paid); /* LOCKED #102 softened value door, all paths */ if (stop) return off(stop);
if (share !== null) { p.bbCentre = chance; p.bbCentreOn = true; p.bbCentreV = window.BBEvidence.CENTRE_VERSION + "/prices"; } p.pick = best; p.side = side; p.winProbability = chance; p.pushProbability = 0; p.lossProbability = 1 - chance; p.probabilitySource = said ? "the server's rule, tested on past games" : d.stat ? "box scores" : "the engine's own played-through games";
p.sportyBook = MoreMarkets.book(d.k, row, best, c.e.sbEventId || c.e.eventId) || undefined;
p.whyPick = "Chance " + pct(chance) + (sure ? ". Last five games: " + sure.form.text + "." : said ? ". Behind it: " + said.A.join(" of ") + " and " + said.B.join(" of ") + " of the last games." : "."); bbMmFinish(p);
/* LOCKED NOTE #38: chosen by the owner, see LOCKED-NOTES.md. */
bbSetFinalConfidenceGrade(p, resolveConfidenceGradeFromWinProbability(chance, c.league, d.k, {})); bbValueLetter(p, chance); bbApplyGradeGate(p); try { if (typeof window.bbApplyAutoPauseGate === "function") window.bbApplyAutoPauseGate(p, c.league); } catch (_e) { bbGateFailed(p, "auto-pause"); }
return p;
}
/* Design (owner, 31 Dec 2026): these markets are said round the bookmaker too. Its own chance is what its prices say without its margin; ours moves it only by the share that finished games proved for the
   main markets. What is left is the price: the best of chance times price is looked at, and it has to pay (the price rule). Gives null while the switch is off. */
function bbMorePull(league, mk) {
var P = window.bbEvPromotions, C = P && P.state && P.state.registry && P.state.registry.centre, ev = window.BBEvidence, sw = window.engineSwitches; if (!sw || sw.get("centre", league, mk) !== "on" || !ev || !ev.centreParams || !P || P.resting()) return null;
var par = ev.centreParams(C, null, false); return par && bbStrictFinite(par.trust["*"]) ? Number(par.trust["*"]) : null;
}
function bbMoreFair(row, words) {
var sum = 0; Object.keys(row.prices).forEach(function(w) { var v = PriceRule.price(row.prices[w]); if (v !== null) sum += 1 / v; }); var own = PriceRule.price(row.prices[words]); return own === null ? NaN : 1 / own / Math.max(1.05, sum);
}
/* h: how many games of the league had a longest run of 0, 1, 2, .. points */
function bbMoreShare(h, sel) { var over = 0, under = 0; h.forEach(function(n, v) { if (v > sel.total) over += n; else if (v < sel.total) under += n; }); return over + under >= 300 ? (sel.dir === "OVER" ? over : under) / (over + under) : NaN; }
/* all of them for the open game, to stand under the other markets */
function bbMorePicks(league, base, meta) {
var allowed = getAllowedMarketsForLeague(league), S = window.bbSpecials, stats = S && S.statsFor ? S.statsFor(league, meta) : null, c = { league: league, base: base, e: bbLineStashNow(league).e, games: bbMoreGames(), samples: bbMoreSamples(), stats: stats, picks: S ? S.picksFor(league, meta) : [] };
return MoreMarkets.LIST.filter(function(d) { return allowed.has(d.k) && (!d.stat || stats && stats[d.stat] || c.e && MoreMarkets.lines(d.k, c.e.more, c.e.swapped).length); }).map(function(d) {
try { return bbMorePick(d, c); } catch (e) { return bbMmNoPlay(bbMmBase(d.name, d.k, league, base), "Market could not be computed: " + String(e && e.message || e)); }
});
}
/* a game that has ended, the points of Team A first. h, a: the points of each period of the home and the away team */
function bbMoreGameOf(h, a, H, A, turned, periods, eventId) {
var num = function(v) { return typeof v === "number" && Number.isInteger(v) && v >= 0; }, two = function(x, y) { return num(x) && num(y) ? turned ? [ y, x ] : [ x, y ] : null; }, sum = function(l, from, to) { return l.slice(from, to).reduce(function(s, v) { return s + v; }, 0); }, ok = h.length === a.length && h.length >= periods && h.slice(0, periods).every(num) && a.slice(0, periods).every(num), q4 = ok && periods === 4, cut = ok ? periods === 4 ? 2 : periods === 2 ? 1 : 0 : 0;
return { ft: two(H, A), h1: cut ? two(sum(h, 0, cut), sum(a, 0, cut)) : null, h2: cut ? two(sum(h, cut, periods), sum(a, cut, periods)) : null, q: q4 ? [ 0, 1, 2, 3 ].map(function(i) { return two(h[i], a[i]); }) : null, stat: window.bbSpecials && window.bbSpecials.ended ? window.bbSpecials.ended(eventId) : null };
}
/* what is shown as the result: the points of that part, or the number that was asked for */
function bbMoreScoreText(mk, game, num) {
var d = MoreMarkets.def(mk), q = /^q(\d)$/.exec(d.part || ""), x = q ? game.q && game.q[Number(q[1]) - 1] : game[d.part];
if (d.kind === "yes") return num === 1 ? "Yes" : "No"; return d.stat ? String(num) : x ? x[0] + "-" + x[1] : "NaN";
}
