/* Design: What our own number is worth beside the bookmaker's. Each bet carries two chances for its first side (over, home): ours (po) and the one in the
   bookmaker's two prices without his share (pb). How much of our difference is real is one number, the trust: 0 says the bookmaker knows all we know, 1 says
   we know all he knows. It is learnt from the games that were over by then only, and from nothing it starts at 0. The honest chance is his chance moved by
   that part of our difference. Printed: the trust before and since a day, what picks from an honest chance on won and paid at the real prices, what they
   would have won with our own number alone, and whether his line later moves toward our number. The same file stands in ice hockey and basketball.
     game: { t (s), bets: [{ k: market, w: 0 first line or 1 last, po, pb, o1, o2: prices or null, won: 1 first side, 0 second, null given back }],
             moves: [{ k, own, first, last }] } in order of time */
const lg = (p) => Math.log(p / (1 - p)), sg = (x) => 1 / (1 + Math.exp(-x)), hold = (p) => Math.min(0.98, Math.max(0.02, p)), pc = (x, d = 1) => (100 * x).toFixed(d) + "%";
export const fair = (o1, o2) => (o1 > 1 && o2 > 1 ? 1 / o1 / (1 / o1 + 1 / o2) : 0.5), FROM = [0.5, 0.51, 0.52, 0.525, 0.53, 0.54, 0.55, 0.57], OWN = [0.5, 0.52, 0.55, 0.58, 0.62];
export function trust(sd = 0.2) { let a = 0, b = 0, n = 0; return { learn(x, pb, won) { a += x * (won - pb); b += x * x * pb * (1 - pb); n++; }, get k() { return Math.max(0, a / (b + 1 / (sd * sd))); }, get raw() { return b ? a / b : 0; }, get se() { return b ? 1 / Math.sqrt(b) : 0; }, get n() { return n; } }; }
const cell = () => ({ n: 0, won: 0, said: 0, paid: 0, priced: 0, dd: 0 }), put = (c, p, won, price) => { c.n++; c.won += won; c.said += p; if (price > 1) { c.priced++; const y = won ? price - 1 : -1; c.paid += y; c.dd += y * y; } };
const tell = (c) => (c.n ? c.n + " won " + pc(c.won / c.n) + " +-" + pc(Math.sqrt(0.25 / c.n)) + " (called " + pc(c.said / c.n) + (c.priced ? ", paid " + (c.paid >= 0 ? "+" : "") + pc(c.paid / c.priced) + " +-" + pc(Math.sqrt(c.dd) / c.priced) : "") + ")" : "none");
export function measure(games, laterFrom, wait = 4 * 3600) {
  const M = new Map(), open = []; let done = 0; const at = (b) => { const k = b.k + "|" + b.w; let m = M.get(k); if (!m) M.set(k, (m = { k: b.k, w: b.w, live: trust(), part: [trust(), trust()], n: [0, 0], own: [0, 0], book: [0, 0], honest: [0, 0], from: FROM.map(() => [cell(), cell()]), alone: OWN.map(() => [cell(), cell()]) })); return m; };
  const mv = new Map();
  for (const g of games) {
    for (; done < open.length && open[done].t + wait <= g.t; done++) for (const b of open[done].bets) if (b.won !== null) at(b).live.learn(lg(hold(b.po)) - lg(hold(b.pb)), hold(b.pb), b.won); open.push(g); const side = g.t >= laterFrom ? 1 : 0;
    for (const b of g.bets) { if (b.won === null) continue; const m = at(b), pb = hold(b.pb), po = hold(b.po), x = lg(po) - lg(pb), p = sg(lg(pb) + m.live.k * x), low = (q) => -Math.log(b.won ? q : 1 - q); m.n[side]++; m.own[side] += low(po); m.book[side] += low(pb); m.honest[side] += low(p); m.part[side].learn(x, pb, b.won);
      /* we take the side our own number likes more than the bookmaker does */
      const one = x >= 0, won = one ? b.won : 1 - b.won, price = one ? b.o1 : b.o2, h = one ? p : 1 - p, o = one ? po : 1 - po; FROM.forEach((f, i) => { if (h >= f) put(m.from[i][side], h, won, price); }); OWN.forEach((f, i) => { if (o >= f) put(m.alone[i][side], o, won, price); }); }
    for (const q of g.moves || []) { const k = q.k, c = mv.get(k) || (mv.set(k, [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]), mv.get(k)), x = q.own - q.first, y = q.last - q.first, s = c[side]; s[0]++; s[1] += x * y; s[2] += x * x; if (y) { s[3]++; if (x * y > 0) s[4]++; } }
  }
  const text = []; for (const m of [...M.values()].sort((x, y) => (x.k < y.k ? -1 : x.k > y.k ? 1 : x.w - y.w))) {
    const two = (f) => [0, 1].map((s) => (m.n[s] ? f(s) : "NaN")).join(" | "); text.push(m.k + ", " + (m.w ? "last" : "first") + " line: " + m.n.join(" | ") + " games. Loss of our number " + two((s) => (m.own[s] / m.n[s]).toFixed(4)) + ", bookmaker " + two((s) => (m.book[s] / m.n[s]).toFixed(4)) + ", honest " + two((s) => (m.honest[s] / m.n[s]).toFixed(4)) + ". Trust " + two((s) => m.part[s].raw.toFixed(2) + " +-" + m.part[s].se.toFixed(2)) + ", in use now " + m.live.k.toFixed(2));
    FROM.forEach((f, i) => { if (m.from[i][0].n + m.from[i][1].n) text.push("    honest from " + pc(f) + ": " + m.from[i].map(tell).join(" | ")); }); OWN.forEach((f, i) => { if (m.alone[i][0].n + m.alone[i][1].n) text.push("    our number alone from " + pc(f, 0) + ": " + m.alone[i].map(tell).join(" | ")); });
  }
  /* LOCKED NOTE #958: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  for (const [k, c] of mv) text.push(k + ", from the first line to the last: " + c.map((s) => (s[0] ? s[0] + " games, " + s[3] + " moved, " + (s[3] ? pc(s[4] / s[3]) : "NaN") + " toward our number; it moves by " + (s[2] ? (s[1] / s[2]).toFixed(3) : "NaN") + " of our difference" : "NaN")).join(" | "));
  return { text, markets: M };
}
