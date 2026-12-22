/* Design: Team ratings. Every team carries two numbers for each competition: how many points its games have more or fewer than an average game of the
   league (total), and how many points it is better or worse than an average team (margin). After every game both teams move toward what the game
   showed: far when little is known about them, little when much is known, and measured against the opponent they had. A number fades slowly toward
   the average with time and by a larger step between two seasons. The league's level, its home court and how far its teams lie apart are learnt from
   its own games. Nothing is taken from a game before it has ended. */
export const TOTAL = 0, MARGIN = 1;
/* spread: how far teams lie apart against the luck of one game (variance ratio, only the first guess); fade: days until a number has lost two thirds;
   keep: share kept over a new season; level/levelNew: how fast the league's level (or home court) moves per day and over a new season */
export const RATING = [
  { spread: 0.12, fade: 600, keep: 0.9, level: 5e-5, levelNew: 0.02 },
  { spread: 0.35, fade: 1600, keep: 0.85, level: 0, levelNew: 0 },
];
const DAY = 86400, add = (v) => v.reduce((x, y) => x + y, 0);

/* the games of one competition as plain numbers. part: which periods count, by default all of regular time */
export function prepare(file, part) {
  const team = new Map(), season = new Map(), no = (m, k) => (m.has(k) ? m.get(k) : (m.set(k, m.size), m.size - 1)), rows = file.games.map((g) => {
    const four = g[4].length === 4, take = part ? part(four) : null, h = take ? take.reduce((x, i) => x + g[4][i], 0) : add(g[4]), a = take ? take.reduce((x, i) => x + g[5][i], 0) : add(g[5]);
    return { id: g[0], t: g[1], a: no(team, g[2]), b: no(team, g[3]), y: [h + a, h - a], neutral: g[8] & 1, season: no(season, g[9]) };
  });
  return { rows, teams: team.size, uid: [...team.keys()], wait: rows.filter((g) => g.t % DAY === 0).length > 0.6 * rows.length ? DAY : 3.5 * 3600 };
}

/* one of the two numbers for all teams of a competition */
export function track(P, stat, cfg = RATING[stat]) {
  const n = P.teams, m = new Float64Array(n), v = new Float64Array(n), at = new Float64Array(n), sid = new Int32Array(n).fill(-1), seen = new Int32Array(n), sign = stat === MARGIN ? -1 : 1;
  const S = { base: 0, baseV: 0, baseAt: 0, baseSeason: -1, spread: cfg.spread, spreadN: 60, luck: 0, luckN: 0, games: 0, m, v, at, sid, seen };
  const kept = (i, t, s) => (sid[i] < 0 ? 0 : Math.exp(-Math.max(0, t - at[i]) / DAY / cfg.fade) * (sid[i] === s ? 1 : cfg.keep));
  const look = (i, t, s) => { const k = kept(i, t, s); return { m: k * m[i], v: k * k * v[i] + S.spread * (1 - k * k) }; };
  /* the number before a game */
  S.before = (g) => { const A = look(g.a, g.t, g.season), B = look(g.b, g.t, g.season), base = stat === MARGIN && g.neutral ? 0 : S.base; return { y: base + A.m + sign * B.m, A, B, base }; };
  S.learn = (g) => {
    const y = g.y[stat];
    if (!S.games) { S.base = stat === MARGIN ? 0.02 * g.y[TOTAL] : y; S.baseV = stat === MARGIN ? 0.03 : 4; S.luck = (stat === MARGIN ? 0.085 : 0.105) ** 2 * g.y[TOTAL] ** 2; S.luckN = 30; S.baseAt = g.t; S.baseSeason = g.season; }
    S.baseV += Math.max(0, g.t - S.baseAt) / DAY * cfg.level + (g.season !== S.baseSeason ? cfg.levelNew : 0); S.baseAt = g.t; S.baseSeason = g.season;
    const x = S.before(g), known = stat === MARGIN && g.neutral ? 0 : S.baseV, all = 1 + x.A.v + x.B.v + known, sd = Math.sqrt(S.luck * all), e = Math.max(-3 * sd, Math.min(3 * sd, y - x.y)), kA = x.A.v / all, kB = x.B.v / all;
    S.base += known / all * e; if (known) S.baseV -= known * known / all;
    m[g.a] = x.A.m + kA * e; v[g.a] = x.A.v * (1 - kA); m[g.b] = x.B.m + sign * kB * e; v[g.b] = x.B.v * (1 - kB);
    for (const i of [g.a, g.b]) { at[i] = Math.max(at[i], g.t); sid[i] = g.season; seen[i]++; }
    S.luckN++; S.luck += (e * e / all - S.luck) / Math.min(S.luckN, 1500); S.games++;
    /* how far the teams of this league really lie apart */
    S.spreadN += 1; S.spread += ((m[g.a] ** 2 + m[g.b] ** 2) / 2 / S.luck + (v[g.a] + v[g.b]) / 2 - S.spread) / Math.min(S.spreadN, 1500);
  };
  return S;
}

/* every game of a competition in order of time, with both numbers as they stood before it began */
export function walk(P, each, cfg = RATING) {
  const T = track(P, TOTAL, cfg[TOTAL]), D = track(P, MARGIN, cfg[MARGIN]); let known = 0;
  for (const g of P.rows) { while (known < P.rows.length && P.rows[known].t + P.wait <= g.t) { T.learn(P.rows[known]); D.learn(P.rows[known]); known++; } if (T.games >= 10) each(g, T.before(g).y, D.before(g).y, T, D); }
  return { T, D };
}

/* the same number with all teams worked out together: what is learnt about one team also moves its earlier opponents. Costs the square of the teams per game */
export function trackAll(P, stat, cfg = RATING[stat]) {
  const n = P.teams + 1, m = new Float64Array(n), C = new Float64Array(n * n), B = n - 1, sign = stat === MARGIN ? -1 : 1, S = { games: 0, luck: 0, luckN: 0, spread: cfg.spread, spreadN: 60, at: 0, season: -1 };
  const fade = (t, s) => { const days = Math.max(0, t - S.at) / DAY, k = Math.exp(-days / cfg.fade) * (s === S.season ? 1 : cfg.keep); if (k < 1) { for (let i = 0; i < B; i++) { m[i] *= k; for (let j = 0; j < n; j++) { C[i * n + j] *= k; C[j * n + i] *= k; } C[i * n + i] += S.spread * (1 - k * k); } } C[B * n + B] += days * cfg.level + (s === S.season ? 0 : cfg.levelNew); S.at = Math.max(S.at, t); S.season = s; };
  const parts = (g) => [[g.a, 1], [g.b, sign]].concat(stat === MARGIN && g.neutral ? [] : [[B, 1]]);
  S.before = (g) => ({ y: parts(g).reduce((x, [i, w]) => x + w * m[i], 0) });
  S.learn = (g) => {
    const y = g.y[stat]; if (!S.games) { for (let i = 0; i < B; i++) C[i * n + i] = S.spread; m[B] = stat === MARGIN ? 0.02 * g.y[TOTAL] : y; C[B * n + B] = stat === MARGIN ? 0.03 : 4; S.luck = (stat === MARGIN ? 0.085 : 0.105) ** 2 * g.y[TOTAL] ** 2; S.luckN = 30; S.at = g.t; S.season = g.season; }
    if (g.t - S.at > 12 * 3600 || g.season !== S.season) fade(g.t, g.season);
    const p = parts(g), row = new Float64Array(n); for (const [i, w] of p) for (let j = 0; j < n; j++) row[j] += w * C[i * n + j]; const all = 1 + p.reduce((x, [i, w]) => x + w * row[i], 0), sd = Math.sqrt(S.luck * all), e = Math.max(-3 * sd, Math.min(3 * sd, y - S.before(g).y));
    for (let i = 0; i < n; i++) { const k = row[i] / all; if (k) { m[i] += k * e; for (let j = 0; j < n; j++) C[i * n + j] -= k * row[j]; } }
    S.luckN++; S.luck += (e * e / all - S.luck) / Math.min(S.luckN, 1500); S.games++; S.spreadN++; S.spread += ((m[g.a] ** 2 + m[g.b] ** 2) / 2 / S.luck + (C[g.a * n + g.a] + C[g.b * n + g.b]) / 2 - S.spread) / Math.min(S.spreadN, 1500);
  };
  return S;
}
