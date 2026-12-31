/* Design (owner's order of 31 December 2026: "advanced stats NBA/WNBA first ... referees/travel measure only"): does anything in tools/facts-core.mjs say more than our ratings and the bookmaker's line
   already say? The list of questions below was fixed before the first look, and nothing may be added after one. Every number of a game is made only from games that had ended before it. A question passes
   when it holds on the games before July 2025 and since, after allowing for the number of questions asked, and when the checks that must find nothing find nothing. Even then it changes no pick: that is
   the owner's word. Basketball only: the box scores and the ratings of basketball stand behind it. */
import { F, game, trip, CITIES } from "./facts-core.mjs"; import { phi } from "./early-core.mjs";
/* sign: the direction the question expects; on: what it is measured on */
export const ASK = [
  { k: "adv_total", part: 10, sign: 1, on: "total", say: "Pace and points per 100 possessions tell more about the total than our rating" }, { k: "adv_margin", part: 10, sign: 1, on: "margin", say: "Points per 100 possessions tell more about the winner's margin than our rating" },
  { k: "ref_1", part: 16, sign: 1, on: "fouls", say: "A referee crew that whistled more before whistles more again" }, { k: "ref_2", part: 16, sign: 1, on: "fta", say: "Such a crew means more free throws" }, { k: "ref_3", part: 16, sign: 1, on: "total", say: "Such a crew means more points" },
  { k: "travel_1", part: 16, sign: -1, on: "margin", say: "A trip of two time zones west before an evening game costs points" }, { k: "travel_2", part: 16, sign: 1, on: "margin", say: "A trip of two time zones east does not cost points" }, { k: "travel_3", part: 16, sign: 0, on: "margin", say: "Distance alone (should show nothing)" }, { k: "travel_4", part: 16, sign: 0, on: "margin", say: "The hour the traveller's body feels" },
  { k: "env_1", part: 16, sign: 1, on: "margin", say: "Some arenas are worth more to the home team than others" }, { k: "env_2a", part: 16, sign: 1, on: "margin", say: "Height above the sea, with the step at 3,000 feet" }, { k: "env_2b", part: 16, sign: 1, on: "margin", say: "Height above the sea, without a step" },
];
/* they must find nothing; if one does, the results of its family do not count */
export const CONTROL = [{ k: "next_crew", family: "ref", on: "fouls", say: "the crew of the home team's NEXT game" }, { k: "other_arena", family: "env", on: "margin", say: "arenas mixed up" }];
export const NOT_ASKED = { ref_4: "a star's early fouls: the box score does not say when a foul was whistled", env_3: "empty halls: no such game since 2022", env_4: "height on neutral ground: a handful of games" };
export const FDR = 0.1, KEEP = { ref: 30, arena: 50 }, SEEN = { ref: 0.8, city: 0.95 }, WAIT = 3.5 * 3600;
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, moving = (cap, x0 = null) => { let n = 0, m = x0; return { learn(x) { n++; m = m === null ? x : m + (x - m) / Math.min(n + (x0 === null ? 0 : 20), cap); }, get v() { return m; }, get n() { return n; } }; };
/* a season ends where the league rests for more than 45 days */
export function seasons(list) { const out = new Map(); let s = 0, last = null; for (const g of list) { if (last !== null && g[1] - last > 45 * 86400) s++; last = g[1]; out.set(g[0], s); } return out; }
/* points per 100 possessions and pace, each team against its opponents, pulled toward the league while little is known. cfg: k possessions, keep: share kept over a summer */
export function advanced(whole, cfg = { k: 800, keep: 0.5 }) {
  const T = new Map(), O = moving(1500), P = moving(1500), H = moving(3000, 1.5), get = (t, s) => { let x = T.get(t); if (!x) T.set(t, (x = { s, o: 0, d: 0, p: 0, n: 0 })); if (x.s !== s) { for (const k of ["o", "d", "p", "n"]) x[k] *= cfg.keep; x.s = s; } return x; }, now = (x, k) => x[k] / (x.n + cfg.k);
  const ask = (h, a, s, neutral) => { const A = get(h, s), B = get(a, s); if (O.n < 50 || A.n < 400 || B.n < 400) return null; const e = neutral ? 0 : H.v, x = O.v + now(A, "o") + now(B, "d") + e, y = O.v + now(B, "o") + now(A, "d") - e, pace = P.v + now(A, "p") + now(B, "p"); return { total: pace * (x + y) / 100, margin: pace * (x - y) / 100, pace, x, y }; };
  return { ask, learn(h, a, s, neutral, g) {
    const A = get(h, s), B = get(a, s), n = g.poss, first = O.n === 0; O.learn((g.home.rtg + g.away.rtg) / 2); P.learn(g.pace); if (first) return; const e = neutral ? 0 : H.v, was = [now(A, "o"), now(A, "d"), now(A, "p"), now(B, "o"), now(B, "d"), now(B, "p")];
    if (!neutral && O.n > 50) H.learn((g.home.rtg - g.away.rtg - (was[0] + was[4] - was[3] - was[1])) / 2);
    A.o += n * (g.home.rtg - O.v - e - was[4]); A.d += n * (g.away.rtg - O.v + e - was[3]); B.o += n * (g.away.rtg - O.v + e - was[1]); B.d += n * (g.home.rtg - O.v - e - was[0]); A.p += n * (g.pace - P.v - was[5]); B.p += n * (g.pace - P.v - was[2]); A.n += n; B.n += n;
  } };
}
/* fouls a game should have by its two teams, and what every referee's games had above that */
export function whistles() {
  const base = moving(600), teams = new Map(), who = new Map(), T = (t) => teams.get(t) || (teams.set(t, { n: 0, s: 0 }), teams.get(t)), R = (x, s) => { let o = who.get(x); if (!o) who.set(x, (o = { n: 0, s: 0, y: s })); if (o.y !== s) { const f = 0.5 ** (s - o.y); o.n *= f; o.s *= f; o.y = s; } return o; }, team = (t) => { const x = T(t); return x.s / (x.n + 10); };
  const crew = (refs, s) => { if (!refs || refs.length < 2) return null; return mean(refs.map((x) => { const o = R(x, s); return o.s / (o.n + KEEP.ref); })); };
  return { crew, ask: (h, a) => (base.n < 50 ? null : base.v + team(h) + team(a)), learn(h, a, refs, s, v) { const e = base.v === null ? 0 : v - (base.v + team(h) + team(a)); base.learn(v); for (const [x, y] of [[h, a], [a, h]]) { const o = T(x); o.n = o.n * 0.98 + 1; o.s = o.s * 0.98 + (v - base.v - team(y)); } if (base.n > 50) for (const x of refs || []) { const o = R(x, s); o.n++; o.s += e; } } };
}
/* one row for every game with a rating: its questions (x) and what came out (y). list: the games in order of time; own: game -> our { total, margin }, line: game -> the last { total, margin } */
export function walk(list, facts, own, line, whole, cfg) {
  const S = seasons(list), A = advanced(whole, cfg), W = whistles(), N = whistles(), last = new Map(), home = new Map(), arena = new Map(), fake = new Map(), off = { total: moving(1500, 0), margin: moving(1500, 0) }, rows = [], open = [], next = new Map(); let done = 0;
  const names = [...new Set(list.map((g) => g[2]))].sort((a, b) => a - b), other = new Map(names.map((t, i) => [t, names[(i * 7 + 3) % names.length]])), ahead_ = new Map(); for (let i = list.length - 1; i >= 0; i--) { const g = list[i], f = facts[g[0]]; next.set(g[0], ahead_.get(g[2]) || null); if (f) { ahead_.set(g[2], f[3]); ahead_.set(g[3], f[3]); } }
  const held = (m, k) => { const o = m.get(k); return o ? o.s / (o.n + KEEP.arena) : null; }, put = (m, k, v) => { const o = m.get(k) || (m.set(k, { n: 0, s: 0 }), m.get(k)); o.n++; o.s += v; };
  const learn = (q) => { const { g, f, d, x, s } = q; if (!f || !d) return; A.learn(g[2], g[3], s, f[5], d); W.learn(g[2], g[3], f[3], s, d.fouls); N.learn(g[2], g[3], f[3], s, d.fta); if (x) off.total.learn(g[4] + g[5] - x.total), off.margin.learn(g[4] - g[5] - x.margin); const o = own.get(g[0]); if (o && !f[5] && f[4]) { put(arena, g[2] + f[4], g[4] - g[5] - o.margin); put(fake, other.get(g[2]), g[4] - g[5] - o.margin); } };
  for (const g of list) {
    for (; done < open.length && open[done].g[1] + WAIT <= g[1]; done++) learn(open[done]); const f = facts[g[0]] || null, s = S.get(g[0]), d = f ? game(f, whole) : null, neutral = f ? f[5] : 0, a = A.ask(g[2], g[3], s, neutral); open.push({ g, f, d, x: a, s });
    const o = own.get(g[0]), l = line.get(g[0]) || {}, city = f && f[4], way = city ? [trip(last.get(g[2]), city, g[1]), trip(last.get(g[3]), city, g[1])] : [null, null], base = home.get(g[3]);
    if (o) {
      const y = { total: g[4] + g[5] - o.total, margin: g[4] - g[5] - o.margin }, yl = { total: Number.isFinite(l.total) ? g[4] + g[5] - l.total : null, margin: Number.isFinite(l.margin) ? g[4] - g[5] - l.margin : null }, x = {}, ef = W.ask(g[2], g[3]), et = N.ask(g[2], g[3]); if (d && ef !== null) { y.fouls = d.fouls - ef; y.fta = d.fta - et; }
      if (a) { x.adv_total = a.total + off.total.v - o.total; x.adv_margin = a.margin + off.margin.v - o.margin; } const crew = f ? W.crew(f[3], s) : null; if (crew !== null && ef !== null) { x.ref_1 = x.ref_2 = x.ref_3 = crew; const n = W.crew(next.get(g[0]), s); if (n !== null) x.next_crew = n; }
      const cov = way[0] && way[1] ? (way[0].back ? 1 : 0) - (way[1].back ? 1 : 0) : null;
      if (cov !== null) { const w = (q) => (q.z <= -2 && q.night ? 1 : 0), e = (q) => (q.z >= 2 && q.night ? 1 : 0); x.travel_1 = w(way[0]) - w(way[1]); x.travel_2 = e(way[0]) - e(way[1]); x.travel_3 = (way[0].km - way[1].km) / 1000; x.travel_4 = way[0].body - way[1].body; }
      if (city && !neutral) { const v = held(arena, g[2] + city), u = held(fake, g[2]); if (v !== null) x.env_1 = v; if (u !== null) x.other_arena = u; const to = CITIES[city], from = base && CITIES[base]; if (to && from) { const gain = (to[3] - from[3]) / 0.3048, clamp = (z) => Math.min(1.7, Math.max(0, z)); x.env_2a = gain > 3000 ? clamp(0.32 * gain / 1000) : 0; x.env_2b = clamp(0.32 * (gain - 1500) / 1000); } }
      rows.push({ id: g[0], t: g[1], x, y, yl, cov, has: !!f, refs: !!(f && f[3].length >= 2), city: !!(city && CITIES[city]) });
    }
    if (city) { last.set(g[2], { t: g[1], city }); last.set(g[3], { t: g[1], city }); if (!neutral) home.set(g[2], city); } else { last.delete(g[2]); last.delete(g[3]); }
  }
  return rows;
}
/* a straight line through the games: how much of x comes out in y, with the other column held still. Games of one day count together */
export function slope(rows, x, y, cov = null) {
  const l = rows.map((q) => ({ d: Math.floor((q.t - 5 * 3600) / 86400), x: x(q), y: y(q), c: cov ? cov(q) : 0 })).filter((q) => [q.x, q.y, q.c].every((v) => v !== null && v !== undefined && Number.isFinite(v))), n = l.length; if (n < 30) return { n, b: null, se: null, t: null };
  const X = l.map((q) => (cov ? [1, q.x, q.c] : [1, q.x])), k = X[0].length, M = Array.from({ length: k }, (_a, i) => Array.from({ length: k }, (_b, j) => X.reduce((s, v) => s + v[i] * v[j], 0))), inv = invert(M); if (!inv) return { n, b: null, se: null, t: null };
  const v = Array.from({ length: k }, (_a, i) => X.reduce((s, r, j) => s + r[i] * l[j].y, 0)), B = inv.map((r) => r.reduce((s, a, i) => s + a * v[i], 0)), day = new Map(); l.forEach((q, j) => { const e = q.y - X[j].reduce((s, a, i) => s + a * B[i], 0), u = day.get(q.d) || (day.set(q.d, new Array(k).fill(0)), day.get(q.d)); X[j].forEach((a, i) => { u[i] += a * e; }); });
  let V = 0; for (const u of day.values()) { const z = inv[1].reduce((s, a, i) => s + a * u[i], 0); V += z * z; } const se = Math.sqrt(V * day.size / Math.max(1, day.size - 1)); return { n, b: B[1], se, t: se > 0 ? B[1] / se : null };
}
function invert(M) { const n = M.length, A = M.map((r, i) => [...r, ...r.map((_x, j) => (i === j ? 1 : 0))]); for (let i = 0; i < n; i++) { let p = i; for (let j = i; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; if (Math.abs(A[p][i]) < 1e-9) return null; [A[i], A[p]] = [A[p], A[i]]; const d = A[i][i]; A[i] = A[i].map((x) => x / d); for (let j = 0; j < n; j++) if (j !== i) { const f = A[j][i]; A[j] = A[j].map((x, q) => x - f * A[i][q]); } } return A.map((r) => r.slice(n)); }
/* how much nearer a number comes when that part of x is added which the games before had shown: average square miss without and with it */
export function nearer(rows, x, y) { let xx = 0, xy = 0, n = 0, a = 0, b = 0; const open = []; let done = 0; for (const q of rows) { for (; done < open.length && open[done][2] + WAIT <= q.t; done++) { const [u, v] = open[done]; xx += u * u; xy += u * v; } const u = x(q), v = y(q); if (!Number.isFinite(u) || !Number.isFinite(v) || v === null) continue; if (done >= 300) { n++; a += v * v; b += (v - xy / (xx + 1) * u) ** 2; } open.push([u, v, q.t]); } return n ? { n, without: a / n, with: b / n } : { n: 0, without: null, with: null }; }
const r = (v, d = 3) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null), chance = (t) => (t === null ? 1 : 2 * (1 - phi(Math.abs(t))));
/* all questions of one league. from: the day that parts the time (s) */
export function verdicts(rows, from) {
  const early = rows.filter((q) => q.t < from), late = rows.filter((q) => q.t >= from), cov = (k) => (/^travel/.test(k) ? (q) => q.cov : null), seen = { ref: rows.length ? rows.filter((q) => q.refs).length / rows.length : 0, city: rows.length ? rows.filter((q) => q.city).length / rows.length : 0, box: rows.length ? rows.filter((q) => q.has).length / rows.length : 0 };
  const take = (k, on) => { const X = (q) => q.x[k], Y = (q) => q.y[on]; return { all: slope(rows, X, Y, cov(k)), early: slope(early, X, Y, cov(k)), late: slope(late, X, Y, cov(k)), line: on === "total" || on === "margin" ? slope(rows, X, (q) => q.yl[on], cov(k)) : null, near: nearer(rows, X, Y) }; };
  const broken = {}, control = CONTROL.map((c) => { const s = take(c.k, c.on), bad = s.all.t !== null && Math.abs(s.all.t) > 3; if (bad) broken[c.family] = c.k; return { k: c.k, say: c.say, n: s.all.n, b: r(s.all.b), se: r(s.all.se), ok: s.all.t === null ? null : !bad }; });
  const got = ASK.map((a) => ({ a, s: take(a.k, a.on) })), sure = got.map((g) => chance(g.s.all.t)), order = sure.map((p, i) => [p, i]).sort((x, y) => x[0] - y[0]); let cut = -1; order.forEach(([p], i) => { if (p <= FDR * (i + 1) / order.length) cut = i; }); const pass = new Set(order.slice(0, cut + 1).map((x) => x[1]));
  return { games: rows.length, seen: { box: r(100 * seen.box, 1), referees: r(100 * seen.ref, 1), city: r(100 * seen.city, 1) }, control, asked: got.map(({ a, s }, i) => {
    const fam = /^ref/.test(a.k) ? "ref" : /^env/.test(a.k) ? "env" : /^travel/.test(a.k) ? "travel" : "adv", thin = fam === "ref" ? seen.ref < SEEN.ref : fam === "env" || fam === "travel" ? seen.city < SEEN.city : seen.box < 0.8, want = (t) => t !== null && (a.sign === 0 || t * a.sign > 0), both = want(s.early.t) && want(s.late.t) && s.early.b * s.late.b > 0;
    const verdict = s.all.t === null || thin ? "too few games" : broken[fam] ? "does not count, a check failed" : pass.has(i) && want(s.all.t) && both ? (s.line && s.line.t !== null && s.line.t * s.all.t > 0 && Math.abs(s.line.t) > 2 ? "real, and not all in the line" : "real, but the line knows it") : "nothing found";
    return { k: a.k, say: a.say, on: a.on, n: s.all.n, b: r(s.all.b), se: r(s.all.se), early: r(s.early.b), late: r(s.late.b), line: s.line ? r(s.line.b) : null, lineSe: s.line ? r(s.line.se) : null, nearer: s.near.n ? r(100 * (1 - s.near.with / s.near.without), 2) : null, verdict };
  }) };
}
