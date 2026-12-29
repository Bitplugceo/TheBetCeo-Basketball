/* Design: The three stand-alone markets (owner's order of 24 Dec 2026): in which group the winning margin of a game falls, whether one team wins all four quarters (only Yes is
   ever said), and whether the longest run of unanswered points passes Cloudbet's line. This file only thinks; tools/specials-job.mjs reads and writes.
   A game's expected margin comes from the ratings (tools/ratings-core.mjs); how far games and quarters fall from it is learnt in each league from its own games. The longest run is
   nearly pure luck: on over 7,000 past games neither the teams' last ten, nor their meetings, nor the strength of the two told anything about the next one, so its chance is how often the
   league's last games went over that line. Every number is made only from games that had ended before the game began.
   A pick needs all of it: 60% or more by the model (the run: RUN_P, for no game of the NBA is surer than about 60% there), and the engine's own 60% rule (shared/one-rule.js) in the last ten
   games of both teams and in their meetings. Never a lock, never a leg of a slip, never in Tracked Picks or the learners. */
import { createRequire } from "module"; import { prepare, follow } from "./ratings-core.mjs"; createRequire(import.meta.url)("../shared/one-rule.js");
const RULE = globalThis.engineRule; export const SPECIALS_ID = "specials-1", MIN_P = 0.6, RUN_P = 0.55, SWEEP_TRUST = 0.93, GROUPS = [[1, 5], [6, 10], [11, 15], [16, 20], [21, 25], [26, 30], [31, Infinity]], groupName = (i) => (GROUPS[i][1] === Infinity ? "31+" : GROUPS[i].join("-"));
export const groupOf = (m) => GROUPS.findIndex((g) => Math.abs(m) >= g[0] && Math.abs(m) <= g[1]);
/* 1: the home team won every quarter, -1: the away team did, 0: nobody; a drawn quarter is won by nobody. Overtime is no quarter */
export const sweep = (h, a) => (h.length !== 4 || a.length !== 4 ? NaN : h.every((x, i) => x > a[i]) ? 1 : h.every((x, i) => x < a[i]) ? -1 : 0);
export function bell(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z >= 0 ? 1 - p : p; }
/* the chance of every group from the expected margin and the usual miss; a draw goes on into overtime and ends close */
export function groupChances(d, sd) { const at = (x) => bell((x - d) / sd), one = GROUPS.map(([lo, hi]) => (hi === Infinity ? 1 - at(lo - 0.5) + at(-lo + 0.5) : at(hi + 0.5) - at(lo - 0.5) + at(-lo + 0.5) - at(-hi - 0.5))), draw = at(0.5) - at(-0.5); one[0] += 0.6 * draw; one[1] += 0.3 * draw; one[2] += 0.1 * draw; return one; }
/* the chance that the one or the other side wins all four quarters */
export const sweepChance = (d, sq) => [Math.pow(1 - bell((0.5 - d / 4) / sq), 4), Math.pow(bell((-0.5 - d / 4) / sq), 4)];
/* does the past stand behind it? lists of yes/no, newest first: 60% of the last ten of both teams, and of the meetings when there are two or more */
export function backed(A, B, M) { const c = (l) => { const x = l.slice(0, 10); return [x.filter(Boolean).length, x.length]; }, a = c(A), b = c(B), m = c(M), ok = (x) => x[0] >= RULE.need(x[1]); return { ok: a[1] >= RULE.MIN && b[1] >= RULE.MIN && ok(a) && ok(b) && (m[1] < 2 || ok(m)), A: a, B: b, M: m }; }
/* the longest run of unanswered points of each side, in the whole game with overtime. plays: ESPN's list of plays with the score after each */
/* LOCKED NOTE #2310: fixed for good, do not review or change. See LOCKED-NOTES.md. */
export function runsOf(plays) { let h = 0, a = 0, side = 0, run = 0, H = 0, A = 0; for (const p of plays || []) { const no = (q) => q === null || q === undefined || (typeof q === "string" && !q.trim()), ok = (q) => (typeof q === "number" && Number.isInteger(q) && q >= 0) || (typeof q === "string" && /^\d+$/.test(q.trim())), r = [p && p.homeScore, p && p.awayScore]; if (no(r[0]) && no(r[1])) continue; const x = Number(r[0]), y = Number(r[1]); if (!ok(r[0]) || !ok(r[1]) || x < h || y < a) return [NaN, NaN, NaN, NaN]; const u = x - h, v = y - a; if (u > 0 && v > 0) { side = 0; run = 0; H = Math.max(H, u); A = Math.max(A, v); } else if (u > 0) { run = side === 1 ? run + u : u; side = 1; H = Math.max(H, run); } else if (v > 0) { run = side === -1 ? run + v : v; side = -1; A = Math.max(A, run); } h = x; a = y; } return [H, A, h, a]; }
/* every game of a competition with what was known before it, and the same for the games to come: [game, start, home, away, .., .., neutral, season]; runs: game -> longest run */
export function walk(file, each, coming = [], runs = null, extra = null) {
  const P = prepare(file), K = follow(P), teams = new Map(), pairs = new Map(), luck = { d: 144, q: 38, n: 60 }, long = [], list = (m, k) => m.get(k) || (m.set(k, []), m.get(k)), pair = (a, b) => Math.min(a, b) + "/" + Math.max(a, b), no = (m, k, none) => (m.has(k) ? m.get(k) : none); let known = 0;
  const upTo = (t) => { while (known < file.games.length && P.rows[known].t + P.wait <= t) { const g = file.games[known], p = P.rows[known]; if (K.until(p.t)) { const d = K.rate(p).d; luck.n++; const w = 1 / Math.min(luck.n, 1500); luck.d += ((p.y[1] - d) ** 2 - luck.d) * w; if (g[4].length === 4) luck.q += (g[4].reduce((s, x, i) => s + (x - g[5][i] - d / 4) ** 2, 0) / 4 - luck.q) * w; } if (runs && runs.has(g[0])) { long.push(runs.get(g[0])); if (long.length > 1500) long.shift(); } list(teams, g[2]).unshift(g); list(teams, g[3]).unshift(g); list(pairs, pair(g[2], g[3])).unshift(g); known++; } return K.until(t); };
  const tell = (p, id, h, a, g) => { if (!upTo(p.t)) return; const r = K.rate(p); each({ id, g, t: p.t, d: r.d + ((extra && extra.get(id)) || 0), sd: Math.sqrt(luck.d), sq: Math.sqrt(luck.q), four: p.quarters, long, runs, A: list(teams, h).slice(0, 10), B: list(teams, a).slice(0, 10), M: list(pairs, pair(h, a)).slice(0, 10), h, a }); };
  P.rows.forEach((p, i) => { const g = file.games[i]; tell(Object.assign({}, p, { quarters: g[4].length === 4 }), g[0], g[2], g[3], g); }); const four = file.games.length > 0 && file.games[file.games.length - 1][4].length === 4;
  for (const c of coming.slice().sort((x, y) => x[1] - y[1])) tell({ t: c[1], a: no(P.team, c[2], -1), b: no(P.team, c[3], -1), neutral: c[6], season: no(P.season, c[7], P.season.size), quarters: four }, c[0], c[2], c[3], null);
}
const r3 = (x) => Math.round(x * 1000) / 1000, margin = (g) => Math.abs(g[6] - g[7]);
/* the picks of one game. line: { line, over, under } from Cloudbet, only for the longest run */
export function picksOf(x, line = null) {
  const out = []; if (x.A.length < 10 || x.B.length < 10) return out;
  const ch = groupChances(x.d, x.sd), top = ch.indexOf(Math.max(...ch)), near = GROUPS[top][1] <= 10, fits = (g) => margin(g) <= 10 === near;
  /* a single group is rarely met twice; what carries it is that the teams' games end close (1-10) or clear (11 and more), as this group does */
  if (ch[top] >= MIN_P) { const b = backed(x.A.map(fits), x.B.map(fits), x.M.map(fits)); if (b.ok) out.push({ k: "margin", say: groupName(top), p: r3(ch[top]), proj: Math.round(Math.abs(x.d)), A: b.A, B: b.B, M: b.M }); }
  /* one team wins every quarter: the favourite won three of four or more, the other team one of four or fewer, each in 60% of its last ten, and the favourite so in the meetings */
  if (x.four) { /* SWEEP_TRUST: on 641 past picks the raw chance said 76% and 72% came */ const [u, v] = sweepChance(x.d, x.sq), p = SWEEP_TRUST * (u + v), fav = u > v ? x.h : x.a, home = u > v, won = (g, t) => g[4].filter((q, i) => (g[2] === t ? q > g[5][i] : q < g[5][i])).length, FA = home ? x.A : x.B, FB = home ? x.B : x.A, other = home ? x.a : x.h;
    if (p >= MIN_P) { const b = backed(FA.map((g) => won(g, fav) >= 3), FB.map((g) => won(g, other) <= 1), x.M.map((g) => won(g, fav) >= 3)); if (b.ok) out.push({ k: "sweep", say: "YES", p: r3(p), proj: Math.round(Math.abs(x.d)), A: home ? b.A : b.B, B: home ? b.B : b.A, M: b.M }); } }
  if (line && x.runs && x.long.length >= 300) { const over = x.long.filter((v) => v > line.line).length / x.long.length, up = over >= 0.5, p = up ? over : 1 - over, hit = (g) => (x.runs.has(g[0]) ? x.runs.get(g[0]) > line.line === up : null), l = (a) => a.map(hit).filter((v) => v !== null); if (p >= RUN_P) { const b = backed(l(x.A), l(x.B), l(x.M)); if (b.ok) out.push({ k: "run", say: up ? "OVER" : "UNDER", line: line.line, price: (up ? line.over : line.under) || null, p: r3(p), proj: Math.round(x.long.reduce((s, v) => s + v, 0) / x.long.length * 10) / 10, A: b.A, B: b.B, M: b.M }); } }
  return out;
}
/* did it win? g: the stored game, run: its longest run; null while that is not known */
/* LOCKED NOTE #2309: fixed for good, do not review or change. See LOCKED-NOTES.md. */
export function settle(p, g, run) { if (p.k === "margin") { const m = Math.abs(g[6] - g[7]); return m >= 1 ? groupName(groupOf(m)) === p.say : null; } if (p.k === "sweep") { const s = sweep(g[4], g[5]); return Number.isNaN(s) ? null : s !== 0; } return run === undefined || run === p.line ? null : run > p.line === (p.say === "OVER"); }
/* Cloudbet's line for the longest run: of several the one nearest to even, on both sides. events: the answer of its list */
/* LOCKED NOTE #2308: fixed for good, do not review or change. See LOCKED-NOTES.md. */
export function runLines(js) {
  const out = []; for (const c of (js && js.competitions) || []) for (const e of c.events || []) { const by = {}; for (const [mk, m] of Object.entries(e.markets || {})) if (/(^|\.)any_team_total_maximum_consecutive_points$/.test(mk)) for (const [, s] of Object.entries(m.submarkets || {})) for (const y of s.selections || []) { const l = Number((/total=([\d.]+)/.exec(String(y.params)) || [])[1]), price = Number(y.price); if (!(l % 1 === 0.5) || !/^(over|under)$/.test(y.outcome) || !(price > 1) || y.status && y.status !== "SELECTION_ENABLED") continue; (by[l] = by[l] || {})[y.outcome] = price; }
    const l = Object.keys(by).filter((k) => by[k].over && by[k].under).sort((x, y) => Math.abs(by[x].over - by[x].under) - Math.abs(by[y].over - by[y].under))[0]; if (l) out.push({ c: String(c.key || ""), start: Date.parse(e.cutoffTime || e.startTime) / 1000, h: String((e.home && e.home.name) || ""), a: String((e.away && e.away.name) || ""), line: Number(l), over: by[l].over, under: by[l].under }); } return out;
}
const words = (s) => new Set(String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length > 2 && !["the", "team", "club"].includes(x)));
const alike = (x, y) => { const a = words(x), b = words(y); return [...a].some((v) => b.has(v)); };
/* the line of a coming game: the same start within 40 minutes and both names alike; two that fit: none */
export function lineOf(g, lines) { const f = lines.filter((l) => Math.abs(l.start - g[1]) <= 2400 && (alike(g[4], l.h) && alike(g[5], l.a) || alike(g[4], l.a) && alike(g[5], l.h))); return f.length === 1 ? f[0] : null; }
