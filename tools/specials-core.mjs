/* Design: The three stand-alone markets (owner's order of 24 Dec 2026): in which group the winning margin of a game falls, whether one team wins all four quarters (only Yes is
   ever said), and whether the longest run of points without an answer passes the line. This file only thinks; tools/specials-job.mjs reads and writes.
   A game's expected margin comes from the ratings (tools/ratings-core.mjs), how far games and quarters fall from it is learnt in each league from its own games. Every number
   is made only from games that had ended before the game began. The 60% rule is the engine's own (shared/one-rule.js): the meetings and the last ten of both teams. */
import { prepare, follow } from "./ratings-core.mjs"; import { createRequire } from "module"; createRequire(import.meta.url)("../shared/one-rule.js");
export const RULE = globalThis.engineRule, GROUPS = [[1, 5], [6, 10], [11, 15], [16, 20], [21, 25], [26, 30], [31, Infinity]], groupName = (i) => (GROUPS[i][1] === Infinity ? "31+" : GROUPS[i].join("-"));
export const groupOf = (m) => GROUPS.findIndex((g) => Math.abs(m) >= g[0] && Math.abs(m) <= g[1]);
/* 1: the home team won every quarter, -1: the away team did, 0: nobody; a drawn quarter is won by nobody */
export const sweep = (h, a) => (h.length !== 4 ? NaN : h.every((x, i) => x > a[i]) ? 1 : h.every((x, i) => x < a[i]) ? -1 : 0);
export const wonQuarters = (h, a) => h.filter((x, i) => x > a[i]).length;
export function bell(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z >= 0 ? 1 - p : p; }
/* the chance of every group from the expected margin and the usual miss; a draw goes on into overtime and ends close */
export function groupChances(d, sd) { const at = (x) => bell((x - d) / sd), one = GROUPS.map(([lo, hi]) => (hi === Infinity ? 1 - at(lo - 0.5) + at(-lo + 0.5) : at(hi + 0.5) - at(lo - 0.5) + at(-lo + 0.5) - at(-hi - 0.5))), draw = at(0.5) - at(-0.5); one[0] += 0.6 * draw; one[1] += 0.3 * draw; one[2] += 0.1 * draw; return one; }
/* the raw chance that one side wins all four quarters */
export function sweepChance(d, sq) { const up = 1 - bell((0.5 - d / 4) / sq), down = bell((-0.5 - d / 4) / sq); return [Math.pow(up, 4), Math.pow(down, 4)]; }
/* does every list stand behind it? list of yes/no, newest first: at least 60% of the last ten of both teams, and of the meetings when there are two or more */
export function backed(A, B, M) { const c = (l) => { const n = Math.min(l.length, 10), k = l.slice(0, 10).filter(Boolean).length; return [k, n]; }, a = c(A), b = c(B), m = c(M), ok = (x) => x[0] >= RULE.need(x[1]); return { ok: a[1] >= RULE.MIN && b[1] >= RULE.MIN && ok(a) && ok(b) && (m[1] < 2 || ok(m)), A: a, B: b, M: m }; }
/* every game of a competition with what was known before it; coming: games still to come [game, start, home, away, .., .., neutral, season] get the same */
export function walk(file, each, coming = []) {
  const P = prepare(file), K = follow(P), teams = new Map(), pairs = new Map(), luck = { d: 12 * 12, q: 6.2 * 6.2, n: 60 }, list = (m, k) => m.get(k) || (m.set(k, []), m.get(k)), pair = (a, b) => Math.min(a, b) + "/" + Math.max(a, b); let known = 0;
  const upTo = (t) => { while (known < file.games.length && P.rows[known].t + P.wait <= t) { const g = file.games[known], p = P.rows[known]; if (K.until(p.t) && g[4].length === 4) { const d = K.rate(p).d; luck.n++; const w = 1 / Math.min(luck.n, 1500); luck.d += ((p.y[1] - d) ** 2 - luck.d) * w; const q = g[4].reduce((s, x, i) => s + (x - g[5][i] - d / 4) ** 2, 0) / 4; luck.q += (q - luck.q) * w; } list(teams, g[2]).unshift(g); list(teams, g[3]).unshift(g); list(pairs, pair(g[2], g[3])).unshift(g); known++; } return K.until(t); };
  const tell = (p, h, a, g) => { if (!upTo(p.t)) return; const r = K.rate(p); each({ g, t: p.t, d: r.d, T: r.t, sd: Math.sqrt(luck.d), sq: Math.sqrt(luck.q), h, a, A: list(teams, h).slice(0, 10), B: list(teams, a).slice(0, 10), M: list(pairs, pair(h, a)).slice(0, 10) }); };
  P.rows.forEach((p, i) => { const g = file.games[i]; if (g[4].length === 4) tell(p, g[2], g[3], g); });
  const no = (m, k) => (m.has(k) ? m.get(k) : -1); for (const c of coming) tell({ id: c[0], t: c[1], a: no(P.team, c[2]), b: no(P.team, c[3]), neutral: c[6], season: P.season.has(c[7]) ? P.season.get(c[7]) : P.season.size, quarters: true }, c[2], c[3], null);
}
