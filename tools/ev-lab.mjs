/* Design: the higher value levels, only measured (owner, 31 December 2026: "EV levels shadow; UNDER add-on 0"; "promotion stricter real-profit rule adopted; minimum price formula binding;
   staking amounts null"). Every finished prediction with a chance of its own, played or not, gets both prices of its line, the ones that stood when it was made. From these: the value (EV) at
   the real price, how far the engine stands from the bookmaker's own view without his cut, and what 100 on each brought back, level by level. Nothing here changes a pick, no price is guessed,
   and nothing is switched on by itself. The same file stands in five engines; football, with
   its three-way markets, measures the same in its own price report (tools/value-core.mjs).
   A bet: { g game, k market, side 1 over/home/first or -1, line, at (ms), t start (ms), won 1|0|null: the FIRST side won, push, play, c: chance of the picked side when the stake does not come back, or p: chance of the first side } */
export const LEVELS = [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.07, 0.1], UNDER_ADD = [0, 0.005, 0.01, 0.02], TOO_GOOD = { ev: 0.12, pp: 0.08 }, NEED = 300, SUM_MAX = 1.35, FAR_MS = 26 * 36e5;
const BOOK_MARKS = ["sb", "bb", "sp", "cb"], number = (id) => (/(\d+)$/.exec(String(id == null ? "" : id)) || [])[1] || "", ok = (v) => Number.isFinite(v), near = (a, b) => Math.abs(a - b) < 1e-6;
/* the least price a pick may have: its chance times that price leaves e above the stake. win and lose: of the pick as it is, a push gives the stake back */
export const leastPrice = (win, lose, e) => (ok(win) && ok(lose) && ok(e) && win > 0 && lose >= 0 && win + lose <= 1 + 1e-9 && e >= 0 ? 1 + (lose + e) / win : null);
/* amounts are the owner's alone: as long as she has given none there is no stake */
export const STAKE = Object.freeze({ bankroll: null, currency: null, unit: null, most: null, dayLoss: null, weekLoss: null });
export const stakeOf = (fraction, S = STAKE) => (S.bankroll === null || !ok(S.bankroll) || !ok(fraction) ? null : S.bankroll * fraction);
/* the bookmaker's own view of a side without his cut, from both prices of one bookmaker at one line: three ways to take the cut out, and the least friendly one counts */
export function fairOf(paid, other) {
  if (!(paid > 1 && other > 1)) return null; const a = 1 / paid, b = 1 / other, sum = a + b; if (!(sum > 1 && sum <= SUM_MAX)) return null;
  let lo = 0.5, hi = 20; for (let i = 0; i < 60; i++) { const k = (lo + hi) / 2; if (a ** k + b ** k > 1) lo = k; else hi = k; }
  return Math.max(a / sum, a - (sum - 1) / 2, a ** lo);
}
const pair = (o, u, side) => { const a = Number(o) / 100, b = Number(u) / 100; return a > 1 && b > 1 ? (side > 0 ? [a, b] : [b, a]) : null; };
const rowOf = (rows, line, side) => { const r = (Array.isArray(rows) ? rows : []).find((v) => Array.isArray(v) && near(v[0], line) && v.length > 4 && !(v[2] & 6)); return r ? pair(r[3], r[4], side) : null; };
/* both prices of one bookmaker at this line: the ones that stood when the prediction was made, and the last ones before the start */
export function bothPrices(g, market, side, line, at, start) {
  if (!(at > 0)) return null;
  for (const src of BOOK_MARKS) {
    const x = g && g[src] && g[src].m && g[src].m[market]; if (!x) continue; const mv = (Array.isArray(x.mv) ? x.mv : []).filter((v) => Array.isArray(v) && v[0] <= at).pop();
    let now = mv && mv[4] === 0 && near(mv[1], line) ? pair(mv[5], mv[6], side) : null;
    if (!now) for (const [t, rows] of [x.o, x.c].filter(Array.isArray).sort((p, q) => Math.abs(p[0] - at) - Math.abs(q[0] - at))) if (Math.abs(t - at) <= FAR_MS) { now = rowOf(rows, line, side); if (now) break; }
    if (!now) continue;
    /* the close: the same bookmaker, the same line, after the prediction and before the start; else there is none */
    const last = Array.isArray(x.c) && x.c[0] > at && (!start || x.c[0] <= start) ? rowOf(x.c[1], line, side) : null; return { book: src, paid: now[0], other: now[1], close: last };
  }
  return null;
}
/* one prediction with its numbers; why: what is missing */
export function measure(b, games, idOf) {
  if (!(b.side === 1 || b.side === -1) || !ok(b.line)) return { why: "side" }; const c = b.c !== undefined ? b.c : ok(b.p) ? (b.side > 0 ? b.p : 1 - b.p) : null; if (!(c > 0 && c < 1)) return { why: "chance" }; if (!(b.won === 0 || b.won === 1 || b.push === true)) return { why: "result" };
  const P = bothPrices(games[number(b.g)], idOf(b), b.side, b.line, b.at, b.t); if (!P) return { why: "price" }; const fair = fairOf(P.paid, P.other); if (fair === null) return { why: "cut" };
  const fairEnd = P.close ? fairOf(P.close[0], P.close[1]) : null, net = b.push ? 0 : (b.won === 1) === (b.side > 0) ? P.paid - 1 : -1;
  return { g: b.g, t: b.t, k: b.k, under: b.side < 0 && !/hcp|handicap|^[gsf]h$/i.test(b.k), play: b.play === true, c, paid: P.paid, fair, ev: c * P.paid - 1, pp: c - fair, net, hit: b.push ? null : net > 0 ? 1 : 0, clv: fairEnd === null ? null : P.paid * fairEnd - 1 };
}
const r = (x, d = 4) => (ok(x) ? Math.round(x * 10 ** d) / 10 ** d : null);
/* what 100 on each brought back; the picks of one game win and lose together, so the luck is counted by game */
export function sum(list) {
  const n = list.length; if (!n) return { n: 0, games: 0, back: null, se: null, hit: null, need: null, clv: null, closes: 0 }; const mean = list.reduce((s, x) => s + x.net, 0) / n, by = new Map(), sure = list.filter((x) => x.hit !== null), end = list.filter((x) => x.clv !== null);
  for (const x of list) by.set(x.g, (by.get(x.g) || 0) + x.net - mean); const se = by.size > 1 ? Math.sqrt([...by.values()].reduce((s, v) => s + v * v, 0)) / n : null;
  return { n, games: by.size, back: r(100 * (1 + mean), 1), se: se === null ? null : r(100 * se, 1), hit: sure.length ? r(100 * sure.reduce((s, x) => s + x.hit, 0) / sure.length, 1) : null, need: r(100 * list.reduce((s, x) => s + 1 / x.paid, 0) / n, 1), clv: end.length ? r(100 * end.reduce((s, x) => s + x.clv, 0) / end.length, 2) : null, closes: end.length };
}
const good = (x) => !(x.ev >= TOO_GOOD.ev || x.pp >= TOO_GOOD.pp);
/* the levels, set beforehand. early/late: a level is chosen on the first half of the time and judged on the second */
export function lab(bets, games, idOf) {
  const all = [], miss = {}; for (const b of bets) { const x = measure(b, games, idOf); if (x.why) miss[x.why] = (miss[x.why] || 0) + 1; else all.push(x); } all.sort((a, b) => a.t - b.t);
  const cut = all.length ? all[Math.floor(all.length / 2)].t : 0, level = (l, min) => sum(l.filter((x) => good(x) && x.ev >= min && x.ev > 0)), out = { bets: bets.length, n: all.length, miss, all: sum(all), played: sum(all.filter((x) => x.play)), below: sum(all.filter((x) => x.ev <= 0)), odd: sum(all.filter((x) => !good(x))) };
  out.levels = LEVELS.map((min) => [min, level(all, min)]); out.over = LEVELS.map((min) => [min, level(all.filter((x) => !x.under), min)]); const U = all.filter((x) => x.under); out.under = UNDER_ADD.map((add) => [add, level(U, 0.03 + add)]); out.over3 = level(all.filter((x) => !x.under), 0.03);
  const early = all.filter((x) => x.t < cut), late = all.filter((x) => x.t >= cut), can = LEVELS.map((min) => [min, level(early, min)]).filter(([, s]) => s.n >= NEED).sort((a, b) => b[1].back - a[1].back)[0]; out.chosen = can ? { min: can[0], early: can[1], late: level(late, can[0]) } : null;
  /* how much of the engine's own opinion counts beside the bookmaker's: the mix with the smallest miss */
  const sure = all.filter((x) => x.hit !== null); out.mix = [0, 0.2, 0.3, 0.5, 1].map((w) => [w, sure.length ? r(sure.reduce((s, x) => s + (w * x.c + (1 - w) * x.fair - x.hit) ** 2, 0) / sure.length, 5) : null]);
  const c = out.chosen, L = c && c.late; out.proven = !!L && c.min > 0 && L.n >= NEED && L.back - 100 > 1.645 * L.se && L.closes >= 0.5 * L.n && L.clv > 0; return out;
}
const line = (s) => (s.n ? s.n + " predictions, " + s.hit + "% won (" + s.need + "% needed at their prices), 100 on each brought back " + s.back + (s.se === null ? "" : " +-" + s.se) + (s.closes ? ", against the last price " + (s.clv > 0 ? "+" : "") + s.clv + "% on " + s.closes : "") : "none"), pct = (x) => r(100 * x, 1) + "%";
export function tellLab(R) {
  if (!R.n) return ["Value levels, only measured: no finished prediction with a chance and both prices of its line yet (left out: " + JSON.stringify(R.miss) + ")."];
  const few = R.n < NEED ? " Too few to say anything (" + NEED + " needed)." : "";
  return ["Value levels, only measured, no pick is changed: " + R.n + " finished predictions, played or not, with both prices of their line; left out " + JSON.stringify(R.miss) + "." + few, "  all: " + line(R.all), "  the picks that were played: " + line(R.played) /* against the last price: of the same bookmaker at the same line, or not counted */, "  no value (EV 0 or less): " + line(R.below), "  too good to be true (EV " + pct(TOO_GOOD.ev) + " or more, or " + pct(TOO_GOOD.pp) + " above the bookmaker's own view): " + line(R.odd),
    ...R.levels.map(([m, s]) => "  EV " + (m ? "from " + pct(m) : "above 0") + ": " + line(s)), "  Overs and sides from 3%: " + line(R.over3), ...R.under.map(([a, s]) => "  Unders from 3% + " + pct(a) + ": " + line(s)),
    "  average miss when the engine's own opinion counts for 0, 20, 30, 50, 100 percent beside the bookmaker's: " + R.mix.map((x) => x[1]).join(", "),
    "  " + (R.chosen ? "best level on the first half: " + (R.chosen.min ? pct(R.chosen.min) : "0") + "; on the second half: " + line(R.chosen.late) + ". " + (R.proven ? "It may be shown to the owner, who decides." : "Not proven.") : "no level has " + NEED + " predictions in the first half yet: nothing is chosen.")];
}
