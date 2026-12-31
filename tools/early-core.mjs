/* Design (owner's order of 31 December 2026, "Early totals and ratings, in shadow"): is a bookmaker's first line beatable with the team ratings? For every game and bookmaker one row is written from
   the first line he showed with both prices, before the game starts, and never changed after that; only the close and the result are added later. The number that is judged is the line pulled a part of
   the way toward our rating:  centre = line + w x (rating - line) + b,  spread s. w, b and s come only from games of the same league that were over when the line was seen, 300 at least; before that
   the row says so and counts for nothing. Value is judged at the real price. Over and Under, and every bookmaker, are cells of their own. Nothing here changes a pick and nothing is switched on by
   itself. Basketball only: the ratings and the recorded first lines of basketball stand behind it.
     row: { g, ut, lg, t start, b bookmaker, k "total" | "handicap", at seen, line, o: [price 1, price 2], pre: written before the start, r our rating, n games known, w, b, s, fit, c centre,
            p: [chance 1, chance 2, chance the stake comes back], ev: [,], pe: [,], no: [reasons], end: { why } | { at, o, clv: [,] }, res: { x, won: 1|0|null } }   side 1: over, home */
import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js"); import { fairOf } from "./ev-lab.mjs"; import { RATING_ID } from "./ratings-core.mjs";
export const RULE = Object.freeze({ fit: 300, known: 5, capture: 0, claim: 0.02 /* the smallest value of a pick, decision 6 of 31 December 2026; at 5% not one claim had come in */, close: 45 * 60e3, sum: 1.15, odd: { ev: 0.12, pe: 0.08, points: 10 }, need: 1146, clv: 0.01, primary: "nba|total" }), MARKETS = { total: "225", handicap: "223" }, BOOKS = { sb: "SportyBet", bb: "Bangbet", sp: "Superbet" };
export const phi = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = Math.exp(-x * x / 2) / 2.5066282746, p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - p : p; };
const ok = Number.isFinite, r = (x, d = 4) => (ok(x) ? Math.round(x * 10 ** d) / 10 ** d : null);
/* w, b and s of one league, from the games that are over. gap: rating - line, miss: result - line. The part of our difference that counts starts at nothing and is never under 0 or over 1 */
export function fitter() {
  let n = 0, gg = 0, gm = 0, g1 = 0, m1 = 0, mm = 0;
  return { learn(gap, miss) { if (!ok(gap) || !ok(miss)) return; n++; gg += gap * gap; gm += gap * miss; g1 += gap; m1 += miss; mm += miss * miss; }, get n() { return n; },
    now() { if (n < RULE.fit) return null; const w = Math.min(1, Math.max(0, gm / (gg + 25 * 100))), b = (m1 - w * g1) / (n + 300), v = (mm + w * w * gg + n * b * b - 2 * w * gm - 2 * b * m1 + 2 * w * b * g1) / n; return v > 0 ? { w: r(w), b: r(b), s: r(Math.sqrt(v), 3), n } : null; } };
}
/* the chances of both sides, and that the stake comes back. L: the number that has to be passed (a handicap turned into a margin) */
export function chances(centre, L, s) { if (!(ok(centre) && ok(L) && s > 0)) return null; if (Number.isInteger(L)) { const a = phi((L - 0.5 - centre) / s), b = phi((L + 0.5 - centre) / s); return [1 - b, a, b - a]; } const u = phi((L - centre) / s); return [1 - u, u, 0]; }
/* the first list of lines with both prices: [time, line, price 1, price 2], or the reason there is none */
export function firstOf(x) {
  if (!x || !Array.isArray(x.o) || !Array.isArray(x.o[1]) || !x.o[1].length) return { why: "UNPRICED" }; const rows = x.o[1].filter((v) => !(v[2] & 6)); if (!rows.length) return { why: "SUSPENDED" };
  const off = (v) => (v[1] === null ? 5000 : Math.abs(v[1] - 5000)), m = rows.find((v) => v[2] & 1) || rows.reduce((a, b) => (off(b) < off(a) ? b : a)), p = [Number(m[3]) / 100, Number(m[4]) / 100]; if (!(p[0] > 1) && !(p[1] > 1)) return { why: "UNPRICED" }; if (!(p[0] > 1 && p[1] > 1)) return { why: "ONE_SIDED" };
  const sum = 1 / p[0] + 1 / p[1]; if (!(sum > 1 && sum <= RULE.sum)) return { why: "CUT_OUT_OF_RANGE", at: x.o[0], line: m[0], o: p }; return { at: x.o[0], line: m[0], o: p };
}
/* one row. g: { g, ut, lg, t (ms) }, rate: { x: our number, n: games of the team with fewer }, fit: fitter().now() as it stood when the line was seen */
export function rowOf(g, book, k, first, rate, fit, now) {
  const no = [], out = { g: g.g, ut: g.ut, lg: g.lg, t: g.t, b: book, k, at: first.at || null, line: ok(first.line) ? first.line : null, o: first.o || null, pre: now < g.t, r: rate && ok(rate.x) ? r(rate.x, 2) : null, n: rate ? rate.n : null, w: null, b0: null, s: null, fit: null, c: null, p: null, ev: null, pe: null };
  if (first.why) no.push(first.why); if (first.at && !(first.at < g.t)) no.push("AFTER_START"); if (!rate || !ok(rate.x)) no.push("IDENTITY_UNMAPPED"); else if (!(rate.n >= RULE.known)) no.push("PRIOR_HEAVY"); if (!fit) no.push("FIT_SAMPLE_THIN");
  if (!no.length) {
    const L = k === "handicap" ? 0 - first.line : first.line, c = L + fit.w * (rate.x - L) + fit.b, p = chances(c, L, fit.s), q = [fairOf(first.o[0], first.o[1]), fairOf(first.o[1], first.o[0])]; Object.assign(out, { w: fit.w, b0: fit.b, s: fit.s, fit: fit.n, c: r(c, 2), p: p.map((x) => r(x)) });
    out.ev = [0, 1].map((i) => r(p[i] * first.o[i] - (1 - p[2]))); out.pe = q[0] === null || q[1] === null ? null : [0, 1].map((i) => r(p[i] / (1 - p[2]) - q[i])); if (!out.pe) no.push("CUT_OUT_OF_RANGE");
    if (Math.max(...out.ev) >= RULE.odd.ev || out.pe && Math.max(...out.pe) >= RULE.odd.pe || Math.abs(c - L) >= RULE.odd.points) no.push("DISAGREEMENT_QUARANTINE");
  }
  out.no = no; return out;
}
export const keyOf = (x) => x.g + "|" + x.b + "|" + x.k;
/* the same bookmaker's last prices at the same line, 45 minutes before the start at the earliest */
export function closeOf(row, x) {
  if (!row.o) return { why: "UNPRICED" }; if (!x || !Array.isArray(x.c) || !(x.c[0] > row.at)) return { why: "no later look" }; if (x.c[0] > row.t || row.t - x.c[0] > RULE.close) return { why: "last look too early" };
  const q = (Array.isArray(x.c[1]) ? x.c[1] : []).find((v) => Array.isArray(v) && Math.abs(v[0] - row.line) < 1e-6 && !(v[2] & 6)), o = q ? [Number(q[3]) / 100, Number(q[4]) / 100] : null; if (!o || !(o[0] > 1 && o[1] > 1)) return { why: "line no longer offered" };
  const f = [fairOf(o[0], o[1]), fairOf(o[1], o[0])]; return f[0] === null || f[1] === null ? { why: "cut out of range" } : { at: x.c[0], o, clv: [0, 1].map((i) => r(row.o[i] * f[i] - 1)) };
}
/* what came out: x is the total or the home side's margin, overtime counted, as the bookmakers count it */
export function settle(row, home, away, x) { if (row.res || !ok(home) || !ok(away) || row.line === null) return row; const v = row.k === "total" ? home + away : home - away, L = row.k === "handicap" ? 0 - row.line : row.line; row.end = closeOf(row, x); row.res = { x: v, won: Math.abs(v - L) < 1e-9 ? null : v > L ? 1 : 0 }; return row; }
/* a row that stands is never written again: the first one counts */
export function keepRows(old, rows) { let added = 0; for (const x of rows) { const k = keyOf(x); if (!old[k]) { old[k] = x; added++; } } return added; }
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
/* the mean and its uncertainty; games of one day count together */
const spread = (l, f) => { if (!l.length) return [null, null]; const m = mean(l.map(f)), by = new Map(); for (const x of l) { const d = Math.floor(x.t / 864e5); by.set(d, (by.get(d) || 0) + f(x) - m); } return [m, by.size > 1 ? Math.sqrt([...by.values()].reduce((s, v) => s + v * v, 0)) / l.length : null]; };
/* the count of every cell: league, market, side, bookmaker. Only rows written before the start count toward the proof; the others are told apart */
export function cells(rows) {
  const by = new Map(); for (const x of rows) for (const i of [0, 1]) { const k = [x.lg, x.k, x.k === "total" ? ["over", "under"][i] : ["home", "away"][i], x.b].join("|"); let c = by.get(k); if (!c) by.set(k, (c = { rows: 0, priced: 0, flags: 0, list: [], back: 0, wait: 0 })); c.rows++; if (x.o && !x.no.includes("CUT_OUT_OF_RANGE")) c.priced++; if (x.no.length || !(x.ev && x.ev[i] >= RULE.claim) || !(x.pe && x.pe[i] > 0)) continue; if (x.pre) c.flags++; else c.back++; if (!x.res) { if (x.pre) c.wait++; continue; } if (x.pre) c.list.push({ t: x.t, i, x }); }
  return Object.fromEntries([...by].map(([k, c]) => {
    const l = c.list.map(({ t, i, x }) => ({ t, net: x.res.won === null ? 0 : (x.res.won === 1) === (i === 0) ? x.o[i] - 1 : -1, clv: x.end && x.end.clv ? x.end.clv[i] : null })).sort((a, b) => a.t - b.t), v = l.filter((y) => y.clv !== null), [cm, cs] = spread(v, (y) => y.clv), [nm, ns] = spread(l, (y) => y.net), half = [v.slice(0, v.length >> 1), v.slice(v.length >> 1)].map((h) => (h.length ? mean(h.map((y) => y.clv)) : null));
    const proven = v.length >= RULE.need && cm >= RULE.clv && cs !== null && cm - 1.96 * cs > 0 && half.every((h) => h > 0) && l.length >= RULE.need && ns !== null && nm > 1.645 * ns /* real money won, by more than luck: the close alone proves nothing */; return [k, { rows: c.rows, priced: c.priced, flags: c.flags, replay: c.back, open: c.wait, done: l.length, closes: v.length, clv: r(cm), clvSe: r(cs), back: nm === null ? null : r(100 * (1 + nm), 1), backSe: ns === null ? null : r(100 * ns, 1), halves: half.map((h) => r(h)), need: RULE.need, proven }];
  }));
}
/* do the chances come true? [said, came true, sides] in steps of five from 50 */
export function truth(rows) { const o = {}; for (const x of rows) if (x.p && x.res && x.res.won !== null && x.no.every((n) => n === "DISAGREEMENT_QUARANTINE")) { const i = x.p[0] >= x.p[1] ? 0 : 1, q = x.p[i] / (1 - x.p[2]), k = Math.min(70, 50 + 5 * Math.floor((q - 0.5) * 20)), c = o[k] || (o[k] = [0, 0, 0]); c[0] += q; c[1] += (x.res.won === 1) === (i === 0) ? 1 : 0; c[2]++; } return Object.fromEntries(Object.entries(o).map(([k, c]) => [k, [r(100 * c[0] / c[2], 1), r(100 * c[1] / c[2], 1), c[2]]])); }
/* our number comes out of the ratings: when their rule changes, a new count starts too */
export const EARLY_ID = E.codeId([RATING_ID, RULE, MARKETS, fitter, chances, firstOf, rowOf, closeOf, settle, cells]);
