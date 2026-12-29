/* Design: Profit at real prices. The line recorder keeps the prices both bookmakers showed; here every finished pick that was played gets the price of its own line, the one seen
   nearest to the time of the pick (SportyBet's, else Cloudbet's). A pick without a recorded price only stays out of the sum of money. The price is never shown beside a pick and
   blocks none; whether it should is tested below. The same file stands in all five engines; what differs is the number a market has with the bookmaker.
   A bet: { g game, k market, side 1 over/home/first or -1, line, at (ms), t start (ms), won 1|0|null: the FIRST side won, play } */
export const MONEY_DAYS = 60;
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10), number = (id) => (/(\d+)$/.exec(String(id == null ? "" : id)) || [])[1] || "";
export function priceAt(g, market, side, line, at) {
  /* LOCKED NOTE #1056: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!(Number.isFinite(at) && at > 0)) return null; /* without the time of the pick there is no price of that time */
  for (const src of ["sb", "cb"]) {
    const x = g && g[src] && g[src].m && g[src].m[market]; if (!x) continue;
    /* the price that stood at this line when the pick was made */
    const mv = (Array.isArray(x.mv) ? x.mv : []).filter((v) => Array.isArray(v) && v[0] <= at).pop(), p = mv && mv[4] === 0 && Math.abs(mv[1] - line) < 1e-6 ? Number(mv[side > 0 ? 5 : 6]) / 100 : 0; if (p > 1) return p;
    /* LOCKED NOTE #861: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* LOCKED NOTE #1116: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    for (const [, rows] of [x.o, x.c].filter(Array.isArray).sort((p, q) => Math.abs(p[0] - at) - Math.abs(q[0] - at))) { const r = (Array.isArray(rows) ? rows : []).find((v) => Array.isArray(v) && Math.abs(v[0] - line) < 1e-6 && v.length > 4 && !(v[2] & 6)), o = r ? Number(r[side > 0 ? 3 : 4]) / 100 : 0; if (o > 1) return o; }
  }
  return null;
}
/* the price saved with the pick itself, else the one the recorder saw at its line */
const paidFor = (b, games, idOf) => (Number(b.paid) > 1 ? Number(b.paid) : priceAt(games[number(b.g)], idOf(b), b.side, b.line, b.at));
/* back: what 100 staked on each brought back, on average; se: its uncertainty, counted by game because the picks of one game win and lose together */
export function moneyOf(bets, games, idOf) {
  /* LOCKED NOTE #2306: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* push: true = it ended on the line and the stake came back */
  const list = bets.filter((b) => b.play && (b.won === 0 || b.won === 1 || b.push === true) && (b.side === 1 || b.side === -1) && Number.isFinite(b.line)), by = new Map(); let n = 0, won = 0, odds = 0, back = 0;
  for (const b of list) { const o = paidFor(b, games, idOf); if (!o) continue; const w = !b.push && (b.won === 1) === (b.side > 0) ? 1 : 0, ret = b.push ? 1 : w * o, net = ret - 1, x = by.get(b.g) || [0, 0]; n++; won += w; odds += o; back += ret; x[0]++; x[1] += net; by.set(b.g, x); }
  const mean = n ? back / n - 1 : 0; let v = 0; for (const x of by.values()) v += (x[1] - mean * x[0]) ** 2; const r = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
  /* LOCKED NOTE #1115: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return { picks: list.length, n, games: by.size, won, odds: n ? r(odds / n, 3) : null, back: n ? r(100 * back / n, 1) : null, se: by.size > 1 ? r(100 * Math.sqrt(v) / n, 1) : null /* one game says nothing about how sure it is */ };
}
/* Design: does the price know which picks to leave out? One rule, fixed beforehand: keep a pick when its own chance times its price is at least 1. c = the chance of the picked side.
   Proven: at least 300 games, the kept ones better than the dropped ones in both halves of the time, and by more than luck explains. A pick without a price is never dropped */
const chanceOf = (b) => (b.c !== undefined ? b.c : Number.isFinite(b.p) ? (b.side > 0 ? b.p : 1 - b.p) : null);
/* LOCKED NOTE #2461: fixed for good, do not review or change. See LOCKED-NOTES.md. */
export function priceRule(bets, games, idOf) {
  const l = bets.map((b) => Object.assign({}, b, { c: chanceOf(b) })).filter((b) => b.play && b.c > 0 && b.c < 1 && (b.won === 0 || b.won === 1 || b.push === true) && (b.side === 1 || b.side === -1) && Number.isFinite(b.line)).map((b) => { const o = paidFor(b, games, idOf); return o ? { g: b.g, t: b.t, keep: b.c * o >= 1, net: b.push ? 0 : (b.won === 1) === (b.side > 0) ? o - 1 : -1 } : null; }).filter(Boolean).sort((a, b) => a.t - b.t);
  const mean = (x) => (x.length ? x.reduce((s, y) => s + y.net, 0) / x.length : NaN), diff = (x) => mean(x.filter((y) => y.keep)) - mean(x.filter((y) => !y.keep)), se2 = (x) => { const m = mean(x), by = new Map(); for (const y of x) by.set(y.g, (by.get(y.g) || 0) + y.net - m); return [...by.values()].reduce((s, v) => s + v * v, 0) / x.length ** 2; };
  const kept = l.filter((y) => y.keep), out = l.filter((y) => !y.keep), games_ = new Set(l.map((y) => y.g)).size, half = l.length ? l[Math.floor(l.length / 2)].t : 0, d = diff(l), se = Math.sqrt(se2(kept) + se2(out));
  const proven = games_ >= 300 && diff(l.filter((y) => y.t < half)) > 0 && diff(l.filter((y) => y.t >= half)) > 0 && d > 1.645 * se, r = (x) => (Number.isFinite(x) ? Math.round(x * 1e4) / 1e4 : null);
  return { n: l.length, games: games_, kept: kept.length, back: r(1 + mean(kept)), rest: r(1 + mean(out)), d: r(d), se: r(se), proven };
}
export const tellRule = (R) => (!R.n ? "The price rule (chance times price at least 1): no played pick with a chance and a price yet." : "The price rule (chance times price at least 1): it keeps " + R.kept + " of " + R.n + " picks (" + R.games + " games)" + (R.back === null || R.rest === null ? "" : "; 100 on each kept one brought back " + (100 * R.back).toFixed(1) + ", on each other one " + (100 * R.rest).toFixed(1)) + ". " + (R.proven ? "PROVEN: it may be switched on." : R.games < 300 ? "Too few games to judge (300 needed); no pick is dropped for its price." : "Not proven; no pick is dropped for its price."));
/* the recorded days of the played games, the last two months */
export async function readDays(store, prefix, bets, now) {
  /* LOCKED NOTE #1084: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const days = [...new Set(bets.filter((b) => b.play && (b.won !== null || b.push === true) && b.t > now - MONEY_DAYS * 864e5 && b.t < now).flatMap((b) => [-1, 0, 1].map((d) => dayOf(b.t + d * 864e5))))].sort(), out = {}; /* a game that was moved over midnight stands in the day beside it */
  for (let i = 0; i < days.length; i += 4) for (const f of await Promise.all(days.slice(i, i + 4).map((d) => store.json(prefix + "days/" + d + ".json.gz")))) for (const [id, g] of Object.entries((f && f.games) || {})) { const o = out[id]; out[id] = o && g ? Object.assign({}, o, g, { sb: g.sb || o.sb, cb: g.cb || o.cb }) : g || o; } return out;
}
export const tellMoney = (M) => (M.n ? "At the prices really offered: 100 on each of " + M.n + " played picks (" + M.games + " games, average price " + M.odds.toFixed(2) + ") brought back " + M.back.toFixed(1) + (M.se === null ? "" : " +-" + M.se.toFixed(1)) + "; without a recorded price " + (M.picks - M.n) + "." : "No played pick with a recorded price yet.");
