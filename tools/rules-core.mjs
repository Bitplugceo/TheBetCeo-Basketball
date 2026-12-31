/* Design (owner's order of 31 December 2026: "Backtest everything 100%. Every market, every rule, every decision ... Report real numbers"): the rules that choose a pick, played on past games with the lines
   and prices of their day. The numbers come out of tools/backtest-core.mjs (the live formula, only from games that had ended before) and the ratings; here every game and market becomes a row, and
   every rule is a question to that row, all of them fixed before the first look. Nothing here changes a pick.
     row: { g, t (s), lg, k market, m moment ("first" | "last" | "even"), b bookmaker, L the number that has to be passed, N our number, a: 1 first side (over, team A) | -1, o price or null, x price of the other side,
            p chance out of our number alone, h honest chance (how much of our difference from the line really counted in games before), won 1|0|null, form, met "PASS"|"FAIL"|"", need points that play today, q the last price's view of our side } */
import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js"); require("../shared/one-rule.js"); import { replay, LIVE, MARKETS } from "./backtest-core.mjs"; import { prepare, follow } from "./ratings-core.mjs"; import { fairOf } from "./ev-lab.mjs"; import { phi } from "./early-core.mjs"; const Mix = require("../shared/slip-mix.js");
const R = globalThis.engineRule, ok = Number.isFinite, add = (v) => v.reduce((a, b) => a + b, 0), r = (x, d = 1) => (ok(x) ? Math.round(x * 10 ** d) / 10 ** d : null);
/* every market: the quarters it is about, and whose points: both, one team, or the difference. id: its number in the recorder's day files */
const M = (from, to, of, id, need) => ({ from, to, of, id, need });
export const ASK = { ft: M(0, 4, "both", "225", "ft"), team_a: M(0, 4, "A", "227", "team"), team_b: M(0, 4, "B", "228", "team"), h1: M(0, 2, "both", "68", "h1"), h1_team_a: M(0, 2, "A", "69", "h1t"), h1_team_b: M(0, 2, "B", "70", "h1t"), h2: M(2, 4, "both", "90", "h2"),
  q1: M(0, 1, "both", "236.1", "q"), q2: M(1, 2, "both", "236.2", "q"), q3: M(2, 3, "both", "236.3", "q"), q4: M(3, 4, "both", "236.4", "q"), q1_team_a: M(0, 1, "A", "", "q1t"), q1_team_b: M(0, 1, "B", "", "q1t"), handicap: M(0, 4, "diff", "223", "hcp"),
  h1_hcp: M(0, 2, "diff", "66", ""), h2_hcp: M(2, 4, "diff", "88", ""), q1_hcp: M(0, 1, "diff", "303.1", ""), q2_hcp: M(1, 2, "diff", "303.2", ""), q3_hcp: M(2, 3, "diff", "303.3", ""), q4_hcp: M(3, 4, "diff", "303.4", "") };
/* the points of a stored game in this market, seen from one team; home: that team was at home */
export function pointsOf(g, k, home) {
  const q = ASK[k], n = g[4].length, cut = (v) => Math.round(v * n / 4); if (n !== 4 && (q.to - q.from) % 2) return NaN; const own = add(g[home ? 4 : 5].slice(cut(q.from), cut(q.to))), opp = add(g[home ? 5 : 4].slice(cut(q.from), cut(q.to)));
  return q.of === "both" ? own + opp : q.of === "A" ? own : q.of === "B" ? opp : own - opp;
}
/* our own number for a market. live: the formula's points, s: how the league splits a half into quarters */
export function numberOf(live, s, k) {
  if (MARKETS.includes(k)) return E.marketNumber(live, s, k); const n = (x) => E.marketNumber(live, s, x), full = n("winner"), half = n("h1_team_a") - n("h1_team_b");
  if (k === "handicap") return full; if (k === "h1_hcp") return half; if (k === "h2_hcp") return ok(live.a2) ? live.a2 - live.b2 : full - half; if (!s) return NaN; return k === "q1_hcp" ? half * s[0] : k === "q2_hcp" ? half * (1 - s[0]) : k === "q3_hcp" ? (full - half) * s[1] : (full - half) * (1 - s[1]);
}
/* the points a pick needs today, from the table of the page */
export function needOf(table, league, k) { const row = (table || {})[league] || {}, d = (table || {}).default || {}, v = (c) => (Number(row[c]) > 0 ? Number(row[c]) : Number(d[c]) > 0 ? Number(d[c]) : NaN), c = ASK[k].need; return !c ? 0 : c === "hcp" ? Math.ceil(v("ft") * 2.5) / 2 + 2 : v(c); }
/* learnt from the games before: how far the results fall around our number (page), and how much of our difference from the line counted (honest) */
const learner = () => { let n = 0, e = 0, ee = 0, c = 0, gg = 0, gm = 0, g1 = 0, m1 = 0, mm = 0; return {
  add(N, L, y) { n++; e += y - N; ee += (y - N) ** 2; if (ok(L)) { const a = N - L, b = y - L; c++; gg += a * a; gm += a * b; g1 += a; m1 += b; mm += b * b; } },
  get sd() { return Math.sqrt(Math.max(1, ee / n - (e / n) ** 2)); }, page(N, L) { return n < 100 ? NaN : phi((N - L) / this.sd); },
  honest(N, L) { if (c < 100) return NaN; const w = Math.min(1, Math.max(0, gm / (gg + 2500))), b = (m1 - w * g1) / (c + 300), v = (mm + w * w * gg + c * b * b - 2 * w * gm - 2 * b * m1 + 2 * w * b * g1) / c; return phi((w * (N - L) + b) / Math.sqrt(Math.max(1, v))); } }; };
const chosen = (rows) => { const l = (Array.isArray(rows) ? rows : []).filter((v) => Array.isArray(v) && !(v[2] & 6) && v[3] > 100 && v[4] > 100); if (!l.length) return null; const off = (v) => (v[1] === null ? 5000 : Math.abs(v[1] - 5000)); return l.find((v) => v[2] & 1) || l.reduce((a, b) => (off(b) < off(a) ? b : a)); };
/* what the bookmakers showed for one game: [{ k, m, b, L, o: [first side, second side], e: the last prices at the same line, or null }] in the order of time */
export function linesOf(day, start) {
  const out = []; for (const b of ["sb", "bb", "sp", "cb"]) { const x = day && day[b]; if (!x || !x.m) continue; for (const [k, a] of Object.entries(ASK)) { const v = a.id && x.m[a.id]; if (!v) continue; for (const [m, look] of [["first", v.o], ["last", v.c]]) { if (!Array.isArray(look) || !(look[0] < start * 1000)) continue; const c = chosen(look[1]); if (!c) continue; if (m === "last" && start * 1000 - look[0] > 3 * 36e5) continue;
    const e = m === "first" && Array.isArray(v.c) && v.c[0] > look[0] && start * 1000 - v.c[0] < 3 * 36e5 ? (v.c[1] || []).find((z) => Math.abs(z[0] - c[0]) < 1e-6 && !(z[2] & 6) && z[3] > 100 && z[4] > 100) : null; out.push({ k, m, b, L: a.of === "diff" ? 0 - c[0] : c[0], o: [c[3] / 100, c[4] / 100], e: e ? [e[3] / 100, e[4] / 100] : null }); } } } return out;
}
/* the markets that ask two things at once: right only when both come */
export const BOTH = { w_ou: ["handicap", "ft", true], hcp_total: ["handicap", "ft"], h1_hcp_total: ["h1_hcp", "h1"], q1_wou: ["q1_hcp", "q1", true] };
/* every row of one competition goes to take(). days: { game: the recorder's game }, past: game -> lines of the American source in the form of linesOf. Where no bookmaker's line of the past exists, the
   line is the number of our ratings ("even"): then a rule can only show how often it is right, not what it brings */
export function rowsOf(file, rules, table, days, past, take, even = true) {
  const P = prepare(file), K = follow(P), at = new Map(P.rows.map((g, i) => [g.id, i])), league = String((file.keys || [])[0] || "unknown"), key = (id, t) => id + "|" + t, by = new Map(); for (const g of file.games) { by.set(key(g[2], g[1]), [g, true]); by.set(key(g[3], g[1]), [g, false]); }
  const L = {}, late = []; let fed = 0, ot = 0, on = 200; const who = (k, m) => L[k + m] || (L[k + m] = learner());
  replay(file, rules, (t) => {
    const g = t.g, p = P.rows[at.get(g[0])]; for (; fed < late.length && late[fed].end <= g[1]; fed++) late[fed].f(); const rated = K.until(p.t) ? E.ratedNumbers(K.rate(p)) : null, q = t.level.q, s = g[4].length === 4 && q[0] + q[1] > 0 && q[2] + q[3] > 0 ? [q[0] / (q[0] + q[1]), q[2] / (q[2] + q[3])] : null, four = s ? [s[0], s[1], s[0], s[1]] : null;
    /* the bookmakers count overtime in the whole game, our numbers do not: what it adds is learnt from the games before */
    const extra = g[6] + g[7] - add(g[4]) - add(g[5]); late.push({ end: g[1] + 3.5 * 3600, f: () => { on++; ot += (extra - ot) / Math.min(on, 2000); } });
    const mine = (list, id, k) => list.map((x) => by.get(key(id, x.t))).filter(Boolean).map(([y, home]) => pointsOf(y, k, home));
    const said = (days && days[String(g[0])] ? linesOf(days[String(g[0])], g[1]) : []).concat((past && past.get(g[0])) || []);
    const pair = {}, done = {};
    for (const k of Object.keys(ASK)) {
      const a = ASK[k], base = numberOf(t.live, four, k), y = pointsOf(g, k, true); if (!ok(base) || !ok(y)) continue; const whole = a.from === 0 && a.to === 4, plus = !whole ? 0 : a.of === "both" ? ot : a.of === "diff" ? 0 : ot / 2, N = base + plus, real = !whole ? y : a.of === "both" ? g[6] + g[7] : a.of === "A" ? g[6] : a.of === "B" ? g[7] : g[6] - g[7];
      const R0 = rated && (rated[k] !== undefined ? rated[k] : k === "handicap" ? rated.winner : k === "h1_hcp" ? rated.h1_team_a - rated.h1_team_b : NaN), list = said.filter((x) => x.k === k);
      if (even && ok(R0)) list.push({ k, m: "even", b: "our ratings", L: Math.floor(R0) + 0.5, o: null, e: null });
      for (const x of list) {
        const T = who(k, x.m), pageP = T.page(N, x.L), hon = T.honest(N, x.L); late.push({ end: g[1] + 3.5 * 3600, f: () => T.add(N, x.L, real) }); if (!ok(pageP) || N === x.L) continue; const side = N > x.L ? 1 : -1, hs = side > 0 ? hon : 1 - hon;
        const A = mine(t.A, g[2], k), B = mine(t.B, g[3], k).map((v) => (a.of === "diff" ? 0 - v : v)), one = a.of === "A" ? { A } : a.of === "B" ? { B: mine(t.B, g[3], k === "team_b" ? "team_a" : k === "h1_team_b" ? "h1_team_a" : k === "q1_team_b" ? "q1_team_a" : k) } : { A, B }, met = t.met.map((z) => by.get(key(g[2], z.t))).filter(Boolean).map(([w, home]) => pointsOf(w, k, home));
        const word = side > 0 ? "OVER" : "UNDER", c = R.count(met, x.L, word, R.MEETINGS), f = R.form(one, x.L, word), O = x.o ? (side > 0 ? x.o : [x.o[1], x.o[0]]) : null, e = x.e ? (side > 0 ? x.e : [x.e[1], x.e[0]]) : null, last = e && fairOf(e[0], e[1]);
        if (x.m === "even") pair[k] = { p: side > 0 ? pageP : 1 - pageP, N, sd: T.sd, real };
        const row = { g: g[0], t: g[1], lg: league, k, m: x.m, b: x.b, L: x.L, N: r(N, 2), a: side, o: O && O[0], x: O && O[1], p: r(side > 0 ? pageP : 1 - pageP, 4), h: ok(hs) ? r(hs, 4) : null, won: Math.abs(real - x.L) < 1e-9 ? null : (real > x.L) === (side > 0) ? 1 : 0, form: f.status, met: c.decided < 2 ? "" : c.hits >= c.required ? "PASS" : "FAIL", need: needOf(table, league, k), q: last || null }; if (x.m === "even") done[k] = row; take(row);
      }
    }
    if (even) for (const [k, [a, b, winner]] of Object.entries(BOTH)) { const u = pair[a], v = pair[b]; if (!u || !v) continue; const p1 = winner ? Math.max(phi(u.N / u.sd), phi(-u.N / u.sd)) : u.p, w = winner ? (u.real === 0 ? 0 : (u.real > 0) === (u.N > 0) ? 1 : 0) : null, F = done[a], G = done[b]; take({ g: g[0], t: g[1], lg: league, k, m: "even", b: "our ratings", L: 0, N: 0, a: 1, o: null, x: null, p: r(p1 * v.p, 4), h: null, won: (winner ? w : F.won) === 1 && G.won === 1 ? 1 : 0, form: F.form === "PASS" && G.form === "PASS" ? "PASS" : "FAIL", met: F.met === "FAIL" || G.met === "FAIL" ? "FAIL" : "", need: 0, q: null }); }
  }, [LIVE]);
}
/* the questions. x.o is the real price; rows without one can only say how often they were right */
const gap = (x) => Math.abs(x.N - x.L), ev = (x, c = "p") => (x.o && ok(x[c]) ? x[c] * x.o - 1 : NaN), pp = (x, c = "p") => (x.o && ok(x[c]) ? x[c] - 1 / x.o : NaN), last5 = (x) => x.form === "PASS" && x.met !== "FAIL", points = (x) => gap(x) + 0.05 >= Math.max(0.5, x.need), odd = (x) => { const f = x.o && x.x ? fairOf(x.o, x.x) : null; return ev(x) >= 0.12 || (f !== null && x.p - f >= 0.08); };
export const RULES = [
  ["every side our number takes", () => true], ["points alone (the table of the page)", points], ["last five and meetings alone", last5], ["last five alone", (x) => x.form === "PASS"], ["meetings alone (two or more that decide)", (x) => x.met === "PASS"], ["points + last five + meetings (before prices)", (x) => points(x) && last5(x)],
  ["TODAY: points + last five + meetings + value above 0", (x) => points(x) && last5(x) && ev(x) > 0], ["D1: value above 0 instead of points, + last five + meetings", (x) => last5(x) && ev(x) > 0], ["value above 0 alone", (x) => ev(x) > 0], ["value below 0", (x) => ev(x) <= 0],
  ...[0.02, 0.03, 0.05, 0.08, 0.1].map((e) => ["last five + meetings + value from " + 100 * e + "%", (x) => last5(x) && ev(x) >= e]), ...[0.02, 0.05, 0.08].map((e) => ["last five + meetings + chance " + 100 * e + " points above the price", (x) => last5(x) && pp(x) >= e]),
  ["too good to be true (value 12% or more, or 8 points above the bookmaker's view)", odd], ["D1 without the too good ones", (x) => last5(x) && ev(x) > 0 && !odd(x)], ["honest chance: value above 0", (x) => ev(x, "h") > 0], ["honest chance: value above 0 + last five + meetings", (x) => last5(x) && ev(x, "h") > 0], ["honest chance: value from 2%", (x) => ev(x, "h") >= 0.02],
  ["Overs and first sides of D1", (x) => last5(x) && ev(x) > 0 && x.a > 0], ["Unders and second sides of D1", (x) => last5(x) && ev(x) > 0 && x.a < 0], ...[0.005, 0.01, 0.02].map((d) => ["D1, Unders only from " + 100 * d + "% more", (x) => last5(x) && ev(x) > (x.a < 0 ? d : 0)]),
  ["grade A (chance 65% or more)", (x) => x.p >= 0.65], ["grade B (58 to 65%)", (x) => x.p >= 0.58 && x.p < 0.65], ["grade C (below 58%)", (x) => x.p < 0.58], ["the other side of TODAY's picks", null] ];
/* what 100 on each brought back, games counted together; without prices only how often it was right */
export function sum(list) {
  const n = list.length; if (!n) return null; let won = 0, lost = 0, net = 0, paid = 0, clv = 0, cn = 0, said = 0; const by = new Map(); for (const x of list) { if (x.won === 1) won++; else if (x.won === 0) lost++; said += x.p; const v = x.o ? (x.won === null ? 0 : x.won ? x.o - 1 : -1) : 0; if (x.o) { paid++; net += v; const z = by.get(x.g) || [0, 0]; z[0] += v; z[1]++; by.set(x.g, z); if (x.q) { clv += x.o * x.q - 1; cn++; } } }
  const mean = paid ? net / paid : 0, se = by.size > 1 ? Math.sqrt([...by.values()].reduce((s, [v, c]) => s + (v - mean * c) ** 2, 0)) / paid : null; return { n, hit: won + lost ? r(100 * won / (won + lost)) : null, hse: won + lost > 1 ? r(50 / Math.sqrt(won + lost)) : null, said: r(100 * said / n), back: paid ? r(100 * (1 + mean)) : null, se: paid && se !== null ? r(100 * se) : null, clv: cn ? r(100 * clv / cn, 2) : null, cn };
}
export const turned = (x) => ({ ...x, a: -x.a, o: x.x, x: x.o, p: 1 - x.p, h: x.h === null ? null : 1 - x.h, won: x.won === null ? null : 1 - x.won, q: x.q ? 1 - x.q : null });
export function judge(rows) { return RULES.map(([name, f]) => [name, sum(f ? rows.filter(f) : rows.filter((x) => points(x) && last5(x) && ev(x) > 0).map(turned))]); }
/* the slip of a day: the picks of all leagues of that day as Auto Parlay takes them, at most so many. price: of the whole slip */
export function slips(rows, legs, rule = (x) => last5(x) && ev(x) > 0, how = "mix") {
  const days = new Map(); for (const x of rows) { if (!x.o || !rule(x)) continue; const d = Math.floor(x.t / 86400); (days.get(d) || days.set(d, []).get(d)).push(x); } let n = 0, won = 0, back = 0, count = 0, left = 0; const nets = [];
  for (const list of days.values()) { const pool = list.map((x) => ({ game: x.g, league: x.lg, market: x.k, p: x.p, price: x.o, push: 0 })); let got; if (how === "mix") got = Mix.pick(pool, legs); else { const seen = new Set(); got = list.map((x, i) => i).sort((i, j) => (how === "time" ? list[i].t - list[j].t : list[j].p - list[i].p)).filter((i) => !seen.has(list[i].g) && seen.add(list[i].g)).slice(0, legs); } if (how !== "short" && got.length < Math.min(legs, 2)) { left++; continue; } const g = got.map((i) => list[i]), lost = g.some((x) => x.won === 0), price = g.reduce((s, x) => s * (x.won === null ? 1 : x.o), 1); n++; count += g.length; if (!lost) { won++; back += price; } nets.push(lost ? -1 : price - 1); }
  const m = n ? back / n - 1 : 0; return n ? { slips: n, legs: r(count / n), won: r(100 * won / n, 2), back: r(100 * back / n), se: n > 1 ? r(100 * Math.sqrt(nets.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1) / n)) : null, left } : null;
}
/* which way of opening a cell (league and market) serves better afterwards: 55% right on the last picks, or real profit at their prices. Both look at the first picks of a cell only, and are judged on the ones after */
export function promotion(rows, first = 30) {
  const by = new Map(); for (const x of rows.filter((v) => v.o && last5(v)).sort((a, b) => a.t - b.t)) (by.get(x.lg + "|" + x.k) || by.set(x.lg + "|" + x.k, []).get(x.lg + "|" + x.k)).push(x); const A = [], B = [], C = [], D = []; let cells = 0, a = 0, b = 0;
  for (const l of by.values()) { if (l.length < 2 * first) continue; cells++; const was = sum(l.slice(0, first)), next = l.slice(first); const f = was.hit >= 55, m = was.back > 100; if (f) { a++; A.push(...next); } else C.push(...next); if (m) { b++; B.push(...next); } else D.push(...next); } return { cells, first, hit: [a, sum(A)], money: [b, sum(B)], notHit: sum(C), notMoney: sum(D) };
}
/* does the chance come true? [said, came, picks] */
export function truth(rows, c = "p") { const o = {}; for (const x of rows) { if (x.won === null || !ok(x[c])) continue; const v = x[c] >= 0.5 ? x[c] : NaN; if (!ok(v)) continue; const k = Math.min(75, 50 + 5 * Math.floor((v - 0.5) * 20 + 1e-9)), z = o[k] || (o[k] = [0, 0, 0]); z[0] += v; z[1] += x.won; z[2]++; } return Object.entries(o).map(([k, z]) => [Number(k), r(100 * z[0] / z[2]), r(100 * z[1] / z[2]), z[2]]); }
/* the same questions without keeping the rows: for the millions of games without a price */
export function counter() { const o = {}; return { o, add(x) { const l = o[x.k] || (o[x.k] = { r: RULES.map(() => [0, 0, 0, 0]), t: {} }); RULES.forEach(([, f], i) => { if (!f || !f(x)) return; const c = l.r[i]; c[0]++; c[3] += x.p; if (x.won === 1) c[1]++; else if (x.won === 0) c[2]++; }); if (x.won !== null) { const k = Math.min(75, 5 * Math.floor(x.p * 20 + 1e-9)), z = l.t[k] || (l.t[k] = [0, 0, 0]); z[0] += x.p; z[1] += x.won; z[2]++; } } }; }
export function join(to, o) { for (const [k, l] of Object.entries(o)) { const t = to[k] || (to[k] = { r: RULES.map(() => [0, 0, 0, 0]), t: {} }); l.r.forEach((c, i) => c.forEach((v, j) => { t.r[i][j] += v; })); for (const [b, z] of Object.entries(l.t)) { const y = t.t[b] || (t.t[b] = [0, 0, 0]); z.forEach((v, j) => { y[j] += v; }); } } return to; }
export const sayEven = ([n, won, lost, said]) => (won + lost ? n + " picks, said " + r(100 * said / n) + "%, right " + r(100 * won / (won + lost)) + "% +-" + r(50 / Math.sqrt(won + lost), 2) : "none");
export const say = (s) => (!s ? "none" : s.n + " picks, said " + s.said + "%, right " + s.hit + "% +-" + s.hse + (s.back === null ? "" : ", 100 on each brought back " + s.back + " +-" + s.se) + (s.cn ? ", against the last price " + (s.clv > 0 ? "+" : "") + s.clv + "% on " + s.cn : ""));
