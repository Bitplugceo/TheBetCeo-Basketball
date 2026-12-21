/* The honest win chance of the learner, on made-up seasons where the true answer is known. Nothing leaves this machine.
   Run: node tests/bb-honest.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const E = require("../shared/bb-evidence-engine.js");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const DAY = 864e5, H = 36e5, T0 = Date.UTC(2026, 9, 1), near = (a, b, t) => Math.abs(a - b) <= t;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* one season: every result = main line + trust x the engine's edge + luck of the market's real size */
function season(o) {
  const r = rng(o.seed), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), out = [], n = o.n || 700, days = o.days || 60;
  for (let i = 0; i < n; i++) {
    const ev = (o.t0 || T0) + Math.floor(i / n * days) * DAY + Math.floor(12 + r() * 11) * H, lg = "l" + Math.floor(r() * 12), same = g(), game = g(), markets = [];
    ["ft", "h1", "h2", "q1", "q2", "q3", "q4", "team_a", "team_b", "h1_team_a", "h1_team_b", "handicap"].forEach((mk) => {
      const sd = E.HONEST_SPREAD[mk], hcp = mk === "handicap", t = typeof o.trust === "function" ? o.trust(mk) : o.trust;
      const real = sd * 0.5 * (0.6 * same + 0.8 * g()), edge = Math.round((real + (o.lean && o.lean[mk] || 0)) * 100) / 100; if (!edge) return;
      const main = Math.round(100 + (r() - 0.5) * 30) + (r() < 0.3 ? 0 : 0.5), over = edge > 0, play = Math.abs(edge) > 0.3 * sd, steps = play && !hcp && (o.steps || r() < 0.3) ? 1 + Math.floor(r() * 3) : 0;
      const actual = Math.round(main + t * real + sd * (0.35 * game + 0.937 * g())), l0 = hcp ? -main : main, line = l0 + (over ? -1 : 1) * steps, d = hcp ? actual + line : actual - line;
      const win = Math.abs(d) < 1e-9 ? "PUSH" : (d > 0) === over ? "WIN" : "LOSS", old = Math.min(0.97, 0.5 + 0.38 * (Math.abs(edge) + steps) / sd);
      markets.push({ marketKey: mk, line, projection: main + edge, edge: edge + (over ? 1 : -1) * steps, side: hcp ? (over ? "TEAM_A" : "TEAM_B") : over ? "OVER" : "UNDER", pick: !play ? "NO PLAY" : hcp ? (over ? "TEAM A" : "TEAM B") : over ? "OVER" : "UNDER", decision: play ? "PLAY" : "NO PLAY",
        gateClass: play ? "PLAY" : "THRESHOLD_BLOCK", winProbability: old, result: play ? win : "OBSERVED", actualValue: actual, features: hcp ? {} : { bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: steps, bbBufMidLine: steps ? l0 : null, bbBufMidEdge: steps ? edge : null } });
    });
    out.push({ id: "b" + i, league: lg, eventId: "e" + i, eventIdVerified: true, eventIdentityVerified: true, competitionId: "c", eventDateMs: ev, capturedAtMs: ev - (3 + r() * 20) * H, teamAName: "A" + i, teamBName: "B" + i, roleA: "home", markets });
  }
  return out;
}
const END = T0 + 75 * DAY, rowsOf = (b) => E.honestRows(E.flatten(b)), walk = (b, x) => E.honestWalk(rowsOf(b), Object.assign({ nowMs: END }, x));

{ /* the chance of one pick, by hand */
  const par = { trust: { "*": 0, ft: 0.2, "ft|nba": 0.4, handicap: 0.2 }, lean: { ft: 0 }, spread: { ft: 16.5, handicap: 11.7 }, cap: 0 }, q = (x) => E.honestChance(par, Object.assign({ league: "x", market: "ft", side: 1, main: 200.5, line: 200.5, edge: 10 }, x));
  ok(near(q({ edge: 0 }).chance, 0.5, 1e-6), "no edge on the main line is a coin flip");
  ok(near(q({}).chance, E.normCdf(2 / 16.5), 1e-9), "10 points of edge with trust 0.2 count as 2 points");
  ok(near(q({ side: -1, edge: -10 }).chance, q({}).chance, 1e-9), "Under is the mirror of Over");
  ok(near(q({ line: 197.5 }).chance, E.normCdf(5 / 16.5), 1e-9), "a line moved 3 points to the safe side adds 3 full points");
  ok(near(q({ side: -1, edge: -10, line: 203.5 }).chance, E.normCdf(5 / 16.5), 1e-9), "the same for Under");
  ok(near(q({ league: "nba" }).chance, E.normCdf(4 / 16.5), 1e-9) && q({ league: "nba" }).trust === 0.4, "a league with its own trust uses it");
  const w = q({ main: 200, line: 200, edge: 0 }); ok(w.push > 0.02 && near(w.win + w.push + w.loss, 1, 1e-9) && near(w.chance, 0.5, 1e-6), "a whole line has a push and still is a coin flip");
  const a = q({ market: "handicap", main: -5.5, line: -5.5, edge: 6 }), b = q({ market: "handicap", main: -5.5, line: -5.5, edge: -6, side: -1 });
  ok(near(a.chance, E.normCdf(1.2 / 11.7), 1e-9) && near(b.chance, a.chance, 1e-9), "handicap: an edge above 0 is Team A, below 0 Team B");
  ok(q({ market: "winner" }) === null && q({ edge: NaN }) === null && q({ side: 0 }) === null && E.honestChance(null, {}) === null, "no line, no number or no side: no chance");
  const pair = (x) => E.honestPair(par, Object.assign({ league: "x", over: 1, line: 200.5, edge: 10, teamA: 1, hcpLine: -5.5, hcpEdge: 6 }, x)), one = pair({}), wA = E.normCdf(6.7 / 11.7);
  ok(near(one.winner, wA, 0.01) && near(one.total, q({}).chance, 1e-12) && near(one.chance, one.winner * one.total, 1e-12) && near(one.win + one.push + one.loss, 1, 1e-12), "Winner & Total: the winner starts from the handicap, the total from its line: " + JSON.stringify(one));
  ok(near(pair({ teamA: -1 }).winner, 1 - one.winner, 1e-9) && near(pair({ over: -1 }).total, 1 - one.total, 1e-9) && pair({ line: 200 }).push > 0.01 && pair({ hcpLine: NaN }) === null && pair({ teamA: 0 }) === null, "Winner & Total: both sides mirror, a whole line has a push, no handicap line means no chance");
  const mv = q({ line: 197.5 }); ok(near(mv.fair, E.normCdf(3 / 16.5), 1e-9) && near(mv.main, E.normCdf(2 / 16.5), 1e-9) && near(q({}).fair, 0.5, 1e-9) && near(q({}).main, q({}).chance, 1e-12), "the bookmaker's own chance of a moved line, and the honest chance on the main line");
}
{ /* it finds the share of the edge that is real, and nothing where nothing is */
  const a = walk(season({ seed: 1, trust: 0.3 })), b = walk(season({ seed: 2, trust: 0 })), c = walk(season({ seed: 3, trust: 0, lean: { ft: 7, team_a: -4 } })), m = walk(season({ seed: 4, trust: (k) => k === "q1" ? 0.5 : k === "ft" ? 0 : 0.25 }));
  ok(near(a.params.trust["*"], 0.3, 0.07), "true trust 0.3 is found: " + a.params.trust["*"]);
  ok(near(b.params.trust["*"], 0, 0.07) && Math.abs(E.honestScore(b.judged).vsFair) < 0.002, "with nothing to find it stays a coin flip: " + b.params.trust["*"]);
  ok(near(c.params.trust.ft, 0, 0.12) && c.params.lean.ft > 4 && Math.abs(E.honestScore(c.judged).vsFair) < 0.002, "a formula that always says Over earns no trust: " + JSON.stringify([c.params.trust.ft, c.params.lean.ft]));
  ok(m.params.trust.q1 > m.params.trust.ft + 0.12, "markets get their own trust: " + JSON.stringify([m.params.trust.q1, m.params.trust.ft]));
  ok(["ft", "h1", "q1", "team_a", "handicap"].every((k) => near(a.params.spread[k] / E.HONEST_SPREAD[k], 1, 0.12)), "the spread stays at its true size");
  const s = E.honestScore(a.judged); ok(Math.abs(s.gap) < 0.02 && s.vsFair < 0 && s.vsOld < -0.01 && near(s.fairScore + s.vsFair, s.score, 1e-4), "called and won agree, better than the bookmaker's own chance and than the old chance: " + JSON.stringify(s).slice(0, 200));
}
{ /* no look into the future, no order, same answer twice */
  const b = season({ seed: 5, trust: 0.3 }), cut = T0 + 40 * DAY, flip = b.map((x) => x.eventDateMs < cut ? x : Object.assign({}, x, { markets: x.markets.map((m) => Object.assign({}, m, { actualValue: m.actualValue + 25, result: m.result === "OBSERVED" ? "OBSERVED" : "WIN" })) }));
  const p = (w) => Object.fromEntries(w.judged.filter((x) => x.row.from < cut).map((x) => [x.row.key, x.p])), one = walk(b), r = rng(9), mixed = b.map((x) => [r(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const was = p(one), now = p(walk(flip)), both = Object.keys(was).filter((k) => k in now), late = one.judged.filter((x) => x.row.from >= cut + 3 * DAY), lateNow = Object.fromEntries(walk(flip).judged.map((x) => [x.row.key, x.p]));
  ok(both.length > 2000 && both.every((k) => was[k] === now[k]), "later results never change an earlier chance (" + both.length + " picks)");
  ok(late.some((x) => lateNow[x.row.key] !== undefined && lateNow[x.row.key] !== x.p), "and they do change the later ones");
  ok(JSON.stringify(walk(mixed).params) === JSON.stringify(one.params), "the order of the records does not matter");
  ok(JSON.stringify(E.honestReport(E.flatten(b), null, END)) === JSON.stringify(E.honestReport(E.flatten(b), null, END)), "same games, same answer");
  const q = one.judged[0].row; ok(one.judged.every((x) => x.row.known <= END) && q.known > q.at, "a game counts only after it ended");
  ok(walk(b, { nowMs: T0 + 30 * DAY }).games < one.games, "games after the cut are not read");
}
{ /* it goes live by itself only after 300 good new games, and back when it is proved wrong */
  const first = season({ seed: 6, trust: 0.35, n: 500, days: 40 }), more = season({ seed: 7, trust: 0.35, n: 500, days: 40, t0: T0 + 41 * DAY }).map((x) => Object.assign(x, { id: "n" + x.id, eventId: "n" + x.eventId }));
  const t1 = T0 + 40.99 * DAY, a = E.honestReport(E.flatten(first), null, t1);
  ok(a.state === "TESTING" && a.sinceMs === t1 && a.test.n === 0 && a.before.n > 1000 && a.changed.to === "TESTING" && /^0 of 300/.test(a.needs[0]), "the first run starts the test: " + JSON.stringify([a.state, a.needs]));
  const few = E.honestReport(E.flatten(first.concat(more.slice(0, 120))), a, T0 + 53 * DAY);
  ok(few.state === "TESTING" && few.sinceMs === t1 && few.test.games >= 100 && few.test.games <= 125 && few.changed === null && few.history.length === 1, "too few new games: still testing: " + JSON.stringify([few.state, few.test.games]));
  const all = first.concat(more), live = E.honestReport(E.flatten(all), few, T0 + 83 * DAY);
  ok(live.state === "LIVE" && live.liveSinceMs === T0 + 83 * DAY && live.changed.to === "LIVE" && !live.needs.length && live.test.games >= 300, "300 good new games: live: " + JSON.stringify([live.state, live.needs, live.test]).slice(0, 300));
  const again = E.honestReport(E.flatten(all), live, T0 + 83.3 * DAY); ok(again.state === "LIVE" && again.liveSinceMs === live.liveSinceMs && again.changed === null, "it stays live");
  const bad = season({ seed: 8, trust: -0.9, n: 400, days: 30, t0: T0 + 84 * DAY }).map((x) => Object.assign(x, { id: "x" + x.id, eventId: "x" + x.eventId }));
  let st = live, back = null; for (let d = 86; d <= 115 && !back; d += 1) { const seen = bad.filter((x) => x.eventDateMs < T0 + d * DAY); st = E.honestReport(E.flatten(all.concat(seen)), st, T0 + d * DAY); if (st.state === "TESTING") back = d; }
  ok(back && back < 105 && /too high/.test(st.history.slice(-1)[0].why) && st.sinceMs === T0 + back * DAY && st.liveSinceMs === null, "a chance that turned wrong goes back by itself: day " + back + " " + JSON.stringify(st.history.slice(-1)));
  const zero = E.honestReport(E.flatten(season({ seed: 10, trust: -0.6, n: 500, days: 40 }).concat(season({ seed: 11, trust: 0.6, n: 500, days: 12, t0: T0 + 41 * DAY }).map((x) => Object.assign(x, { id: "z" + x.id, eventId: "z" + x.eventId })))), { v: E.HONEST_VERSION, state: "TESTING", sinceMs: T0 + 41 * DAY - H }, T0 + 54 * DAY);
  ok(zero.state === "TESTING" && zero.needs.length > 0, "enough games but a wrong chance: not live: " + JSON.stringify(zero.needs));
  /* moved lines win more often by themselves: that alone must not pass */
  const nothing = first.concat(season({ seed: 14, trust: 0, n: 500, days: 40, t0: T0 + 41 * DAY, steps: 1 }).map((x) => Object.assign(x, { id: "m" + x.id, eventId: "m" + x.eventId }))), mv = E.honestScore(walk(nothing, { nowMs: T0 + 83 * DAY }).judged.filter((x) => x.row.play && x.row.from >= T0 + 41 * DAY));
  ok(mv.score < 0.245 && mv.vsFair > 0 && mv.won > 0.55, "moved lines alone win often and score below 0.250, yet they do not beat the bookmaker's own chance: " + JSON.stringify([mv.won, mv.score, mv.vsFair]));
  const bar = Object.fromEntries(live.bars.map((b) => [b.bar, b])); ok(bar[0.5].n > bar[0.54].n && bar[0.54].n > 100 && bar[0.54].won > bar[0.5].won && near(bar[0.54].won, bar[0.54].called, 0.06), "a higher bar gives fewer and better picks on the main line: " + JSON.stringify(live.bars));
  ok(E.honestReport(E.flatten(all), Object.assign({}, live, { v: "BB-HONEST-V0" }), T0 + 83 * DAY).state === "TESTING", "a new version starts its own test");
}
{ /* the learner's run: saved with the live settings, only by the server */
  const b = season({ seed: 12, trust: 0.3, n: 200, days: 20 }), now = T0 + 25 * DAY, one = E.runAll(b, { nowMs: now, promotions: null, currentThreshold: {} }), h = one.promotions.honest;
  ok(h && h.state === "TESTING" && h.sinceMs === now && h.params.trust.ft != null && one.promotionChanges.some((c) => c.key === "honest:chance"), "the run saves the test beside the live settings");
  const two = E.runAll(b, { nowMs: now + 6 * H, promotions: JSON.parse(JSON.stringify(one.promotions)), currentThreshold: {} });
  ok(two.promotions.honest.sinceMs === now && !two.promotionChanges.some((c) => c.key === "honest:chance") && E.validateRegistry(two.promotions).ok !== false, "the next run goes on with the same test");
  const dev = E.runAll(b, { nowMs: now, promotions: one.promotions, currentThreshold: {}, advancePromotions: false }); ok(dev.promotions === null && dev.honest.sinceMs === now, "a phone only reads it");
  ok(JSON.stringify(h).length < 30000, "it stays small: " + JSON.stringify(h).length + " bytes");
  ok(!/odds|price|stake|roi/i.test(JSON.stringify(Object.keys(h.params).concat(Object.keys(h), Object.keys(h.test)))), "no price field");
}
{ /* the small record keeps what the honest chance needs */
  const b = season({ seed: 13, trust: 0.3, n: 3 })[0]; Object.assign(b.markets[0].features, { bbEvHonest: 0.5312, bbEvHonestV: "BB-HONEST-V1", bbEvOldWin: 0.71, fullMarketSimulation: { big: 1 } });
  const s = E.slimBatch(b), s2 = E.slimBatch(JSON.parse(JSON.stringify(s))), f = s.markets[0].features;
  ok(s.roleA === "home" && f.bbEvHonest === 0.5312 && f.bbEvHonestV === "BB-HONEST-V1" && f.bbEvOldWin === 0.71 && !f.fullMarketSimulation && JSON.stringify(s) === JSON.stringify(s2), "kept, and kept again when made small twice");
  const row = E.honestRow(E.flatten([s])[0]) || E.honestRow(E.flatten([s]).find((x) => x.oldChance !== null)); ok(row && E.flatten([s]).filter((x) => x.oldChance === 0.71).map(E.honestRow).every((x) => x.old === 0.71 && x.oldNoPush), "after going live the old chance is still the old one");
}
console.log("bb honest chance tests: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
