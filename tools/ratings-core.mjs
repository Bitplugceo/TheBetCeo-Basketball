/* Design: Team ratings. Every team carries two numbers for each competition: how many points its games have more or fewer than an average game of the
   league (total), and how many points it is better or worse than an average team (margin). After every game both teams move toward what the game
   showed: far when little is known about them, little when much is known, and measured against the opponent they had. A number fades slowly toward
   the average with time and by a larger step between two seasons. The league's level, its home court and how far its teams lie apart are learnt from
   its own games. Nothing is taken from a game before it has ended. The markets' numbers come from ratedNumbers in shared/bb-evidence-engine.js. */
import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js");
export const TOTAL = 0, MARGIN = 1;
/* spread: how far teams lie apart against the luck of one game (variance ratio, only the first guess); fade: days until a number has lost two thirds;
   keep: share kept over a new season; level/levelNew: how fast the league's level (or home court) moves per day and over a new season;
   known: games both teams must have played before the home court learns from them. In many leagues strong clubs invite weak ones at the start, and
   while nobody is known their wins look like home court (it was 2.6 points too much for American colleges).
   Chosen on the seasons before July 2025; they held on the games since. Each number has several memories, see blend. */
const LEVEL = { level: 5e-5, levelNew: 0.02, known: 0 }, COURT = { level: 0, levelNew: 0, known: 10 }, memories = (list, x) => list.map(([spread, fade, keep]) => Object.assign({ spread, fade, keep }, x));
export const RATING = [memories([[0.2, 600, 0.9], [0.2, 300, 0.95], [0.2, 1200, 0.8], [0.12, 600, 0.9], [0.12, 2400, 0.95]], LEVEL), memories([[0.35, 1600, 0.85], [0.5, 800, 0.8], [0.7, 2400, 0.95], [0.7, 4000, 0.95], [1, 4000, 0.95]], COURT)];
const DAY = 86400, add = (v) => v.reduce((x, y) => x + y, 0);

/* Design (owner, 31 Dec 2026): a team that played the day before scores less, and its opponent scores more. Both amounts are learnt for each competition from the games in which only one team was tired; they
   start at what the NBA showed (1.1 less, 1.0 more) and need about 150 such games to be mostly their own. The ratings learn from every game without them, so that a tired evening makes no team weaker. */
export const REST = Object.freeze({ hours: 30, own: -1.1, other: 1, prior: 150, cut: 30 });
export const isTired = (last, t) => last > 0 && t > last && t - last <= REST.hours * 3600;
export function trackRest() {
  const S = { n: 0, own: REST.own, other: REST.other };
  /* what both teams' points are moved by: [first team, second team] */
  S.move = (tired) => { const [a, b] = tired || []; return [(a ? S.own : 0) + (b ? S.other : 0), (b ? S.own : 0) + (a ? S.other : 0)]; };
  /* miss: how many points more than the ratings said, [first team, second team] */
  S.learn = (tired, miss) => { if (!tired || tired[0] === tired[1]) return; const i = tired[0] ? 0 : 1, c = (v) => Math.max(-REST.cut, Math.min(REST.cut, v)), k = 1 / (REST.prior + ++S.n); S.own += k * (c(miss[i]) - S.own); S.other += k * (c(miss[1 - i]) - S.other); };
  return S;
}

/* the games of one competition as plain numbers: rows for the whole of regular time, first for its first half */
export function prepare(file) {
  const seen = [], team = new Map(), season = new Map(), no = (m, k) => (m.has(k) ? m.get(k) : (m.set(k, m.size), m.size - 1)), rows = [], first = [];
  for (const g of file.games) {
    const n = g[4].length, h = add(g[4]), a = add(g[5]), h1 = add(g[4].slice(0, n / 2)), a1 = add(g[5].slice(0, n / 2)), x = { id: g[0], t: g[1], a: no(team, g[2]), b: no(team, g[3]), neutral: g[8] & 1, season: no(season, g[9]) };
    x.tired = [x.a, x.b].map((i) => isTired(seen[i], x.t)); seen[x.a] = Math.max(seen[x.a] || 0, x.t); seen[x.b] = Math.max(seen[x.b] || 0, x.t);
    rows.push(Object.assign({ y: [h + a, h - a], half: h1 + a1, quarters: n === 4 ? g[4].map((v, i) => v + g[5][i]) : null }, x)); first.push(Object.assign({ y: [h1 + a1, h1 - a1] }, x));
  }
  /* a list that gives only the day of a game says midnight for all of them; then a game counts from the next day on */
  return { keys: file.keys, rows, first, team, season, wait: rows.filter((g) => g.t % DAY === 0).length > 0.6 * rows.length ? DAY : 3.5 * 3600 };
}

/* one of the two numbers for all teams of a competition, with one memory */
export function track(teams, stat, cfg = RATING[stat][0]) {
  const m = new Float64Array(teams), v = new Float64Array(teams), at = new Float64Array(teams), sid = new Int32Array(teams).fill(-1), played = new Int32Array(teams), sign = stat === MARGIN ? -1 : 1;
  const S = { base: 0, baseV: 0, baseAt: 0, baseSeason: -1, spread: cfg.spread, spreadN: 60, luck: 0, luckN: 0, games: 0 };
  const look = (i, t, s) => { const k = sid[i] < 0 ? 0 : Math.exp(-Math.max(0, t - at[i]) / DAY / cfg.fade) * (sid[i] === s ? 1 : cfg.keep); return { m: k * m[i], v: k * k * v[i] + S.spread * (1 - k * k) }; }, fresh = { m: 0, v: 0 };
  /* the number before a game; a team without a number of its own (-1) counts as average */
  S.before = (g) => { const A = g.a < 0 ? fresh : look(g.a, g.t, g.season), B = g.b < 0 ? fresh : look(g.b, g.t, g.season), base = stat === MARGIN && g.neutral ? 0 : S.base; return { y: base + A.m + sign * B.m, A, B, base }; };
  S.learn = (g) => {
    const y = g.y[stat];
    if (!S.games) { S.base = stat === MARGIN ? 0.02 * g.y[TOTAL] : y; S.baseV = stat === MARGIN ? 0.03 : 4; S.luck = (stat === MARGIN ? 0.085 : 0.105) ** 2 * g.y[TOTAL] ** 2; S.luckN = 30; S.baseAt = g.t; S.baseSeason = g.season; }
    S.baseV += Math.max(0, g.t - S.baseAt) / DAY * cfg.level + (g.season !== S.baseSeason ? cfg.levelNew : 0); S.baseAt = g.t; S.baseSeason = g.season;
    const x = S.before(g), known = stat === MARGIN && g.neutral || Math.min(played[g.a], played[g.b]) < cfg.known ? 0 : S.baseV, all = 1 + x.A.v + x.B.v + known, sd = Math.sqrt(S.luck * all), e = Math.max(-3 * sd, Math.min(3 * sd, y - x.y)), kA = x.A.v / all, kB = x.B.v / all;
    S.base += known / all * e; if (known) S.baseV -= known * known / all;
    m[g.a] = x.A.m + kA * e; v[g.a] = x.A.v * (1 - kA); m[g.b] = x.B.m + sign * kB * e; v[g.b] = x.B.v * (1 - kB);
    for (const i of [g.a, g.b]) { at[i] = Math.max(at[i], g.t); sid[i] = g.season; played[i]++; }
    S.luckN++; S.luck += (e * e / all - S.luck) / Math.min(S.luckN, 1500); S.games++;
    /* how far the teams of this league really lie apart */
    S.spreadN += 1; S.spread += ((m[g.a] ** 2 + m[g.b] ** 2) / 2 / S.luck + (v[g.a] + v[g.b]) / 2 - S.spread) / Math.min(S.spreadN, 1500);
  };
  return S;
}

/* Design: How long a team's strength lasts differs: a college keeps it for years, an NBA team does not. So every competition runs several memories side
   by side, and each counts by how near it was in this competition so far. On the past seasons this beats every single memory in every group of leagues. */
export function blend(teams, stat, list = RATING[stat]) {
  const all = list.map((cfg) => ({ S: track(teams, stat, cfg), miss: 0, w: 1 })), played = new Int32Array(teams), mix = (f) => { let a = 0, b = 0; for (const x of all) { a += x.w * f(x.S); b += x.w; } return a / b; };
  return {
    get base() { return mix((S) => S.base); }, get games() { return all[0].S.games; }, weights: () => { const b = add(all.map((x) => x.w)); return all.map((x) => x.w / b); }, before: (g) => ({ y: mix((S) => S.before(g).y) }),
    learn: (g) => {
      if (Math.min(played[g.a], played[g.b]) >= 5) {
        for (const x of all) { const cut = 3 * Math.sqrt(x.S.luck), e = Math.max(-cut, Math.min(cut, g.y[stat] - x.S.before(g).y)); x.miss += e * e; }
        const low = Math.min(...all.map((x) => x.miss)), luck = all[0].S.luck; for (const x of all) x.w = Math.exp((low - x.miss) / 2 / luck);
      }
      for (const x of all) x.S.learn(g); played[g.a]++; played[g.b]++;
    },
  };
}

/* how a competition's points spread over the halves and quarters; a few games of an average league stand at the start */
export function trackParts() {
  const S = { all: 2400, half: 2400 * 0.494, four: 2400, q: [0.253, 0.249, 0.249, 0.249].map((x) => x * 2400) }, KEEP = 0.998;
  S.learn = (g) => { S.all = S.all * KEEP + g.y[TOTAL]; S.half = S.half * KEEP + g.half; if (g.quarters) { S.four = S.four * KEEP + g.y[TOTAL]; S.q = S.q.map((x, i) => x * KEEP + g.quarters[i]); } };
  S.now = () => ({ h: S.half / S.all, q: S.q.map((x) => x / S.four) }); return S;
}

/* the ratings of one competition moved on through time. until(t): takes in every game that had ended by then, true when there is enough to go by;
   rate(g, flip): the numbers of a game before it began, as ratedNumbers wants them; flip: the first team is the away side */
export function follow(P) {
  const n = P.team.size, T = blend(n, TOTAL), D = blend(n, MARGIN), F = blend(n, TOTAL), M = blend(n, MARGIN), S = trackParts(), W = trackRest(), r = (x, d) => Math.round(x * d) / d, K = { known: 0, T, D, W };
  const without = (g, half, m) => Object.assign({}, g, { y: [g.y[TOTAL] - half * (m[0] + m[1]), g.y[MARGIN] - half * (m[0] - m[1])] });
  K.until = (t) => { for (; K.known < P.rows.length && P.rows[K.known].t + P.wait <= t; K.known++) { const g = P.rows[K.known], half = P.first[K.known]; if (g.tired[0] || g.tired[1]) { const m = W.move(g.tired), t0 = g.y[TOTAL] - T.before(g).y, d0 = g.y[MARGIN] - D.before(g).y; if (T.games >= 30) W.learn(g.tired, [(t0 + d0) / 2, (t0 - d0) / 2]); T.learn(without(g, 1, m)); D.learn(without(g, 1, m)); F.learn(without(half, 0.5, m)); M.learn(without(half, 0.5, m)); } else { T.learn(g); D.learn(g); F.learn(half); M.learn(half); } S.learn(g); } return T.games >= 10; };
  K.rate = (g, flip, fresh) => { const side = flip ? -1 : 1, p = S.now(), [x, y] = fresh ? [0, 0] : W.move(g.tired), out = { t: r(T.before(g).y + x + y, 100), d: r(side * (D.before(g).y + x - y), 100), f: r(F.before(g).y + (x + y) / 2, 100), m: r(side * (M.before(g).y + (x - y) / 2), 100), h: r(p.h, 1e5) }; if (g.quarters) out.q = p.q.map((x) => r(x, 1e5)); return out; };
  return K;
}
export const RATING_ID = E.codeId([RATING, REST, isTired, trackRest, prepare, track, blend, trackParts, follow]);
