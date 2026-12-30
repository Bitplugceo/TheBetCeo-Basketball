/* Design (owner's order of 30 Dec 2026): total assists, total free throws and the 2-pointers of either team, out of ESPN's box scores of past games. This file only thinks; tools/specials-job.mjs reads
   and writes. What a team makes and what it allows, each over its last twenty games, stands against the usual of the league; how much of that carries over to the next game, and how far games fall from
   the number, is learnt game by game, only from games that had ended before. A box score counts only when its own numbers make the final score.
     a box: [assists home, away, free throws made home, away, 2-pointers made home, away] */
export const LASTS = 20, NEED = 5, STATS = ["assists", "fts", "fg2_home", "fg2_away"];
const made = (s) => { const m = /^(\d{1,3})(?:-\d{1,3})?$/.exec(String(s === null || s === undefined ? "" : s).trim()); return m ? Number(m[1]) : NaN; };
/* g: [id, start, home, away, points home, points away] */
export function boxOf(body, g) {
  const T = (body && body.boxscore && body.boxscore.teams) || [], out = [[], []]; if (T.length !== 2) return null;
  for (const t of T) {
    const i = t && t.homeAway === "home" ? 0 : t && t.homeAway === "away" ? 1 : -1; if (i < 0 || out[i].length) return null;
    const n = (name) => { const x = (t.statistics || []).find((s) => s && String(s.name || "").split("-")[0] === name); return made(x && x.displayValue); }, fg = n("fieldGoalsMade"), three = n("threePointFieldGoalsMade"), ft = n("freeThrowsMade"), as = n("assists");
    if (![fg, three, ft, as].every(Number.isInteger) || 2 * fg + three + ft !== g[4 + i]) return null; out[i] = [as, ft, fg - three];
  }
  return [0, 1, 2].flatMap((j) => [out[0][j], out[1][j]]);
}
/* the numbers a box tells for each market */
export const statsOf = (b) => ({ assists: b[0] + b[1], fts: b[2] + b[3], fg2_home: b[4], fg2_away: b[5] });
const avg = (l) => l.reduce((s, x) => s + x, 0) / l.length;
/* boxes: Map of our game -> its box, home side first. add(game): it has ended; ask(home, away): the numbers for their next game, or null */
export function boxes(all) {
  const teams = new Map(), get = (t) => teams.get(t) || (teams.set(t, { f: [], a: [] }), teams.get(t)), side = [0, 1, 2].map(() => [0, 0]), carry = [0, 1, 2].map(() => ({ xy: 40, xx: 80 })), miss = { assists: [0, 0], fts: [0, 0], fg2_home: [0, 0], fg2_away: [0, 0] }; let n = 0;
  const parts = (h, a) => { const H = teams.get(h), A = teams.get(a); if (n < 100 || !H || !A || H.f.length < NEED || A.f.length < NEED) return null; return [0, 1, 2].map((j) => { const u = (side[j][0] + side[j][1]) / 2, own = (x, y) => avg(x.f.map((v) => v[j])) - u + avg(y.a.map((v) => v[j])) - u, x = [own(H, A), own(A, H)], w = carry[j].xy / carry[j].xx; return { x, p: [side[j][0] + w * x[0], side[j][1] + w * x[1]] }; }); };
  const say = (P) => ({ assists: P[0].p[0] + P[0].p[1], fts: P[1].p[0] + P[1].p[1], fg2_home: P[2].p[0], fg2_away: P[2].p[1] });
  return {
    all, add(g) {
      const b = all.get(g[0]); if (!b) return; const P = parts(g[2], g[3]);
      if (P) { const s = say(P), r = statsOf(b); for (const k of STATS) { const m = miss[k]; m[1]++; m[0] += ((r[k] - s[k]) ** 2 - m[0]) / Math.min(m[1], 1500); } P.forEach((q, j) => [0, 1].forEach((i) => { const c = carry[j]; c.xy = 0.9995 * c.xy + q.x[i] * (b[2 * j + i] - side[j][i]); c.xx = 0.9995 * c.xx + q.x[i] ** 2; })); }
      n++; [0, 1, 2].forEach((j) => [0, 1].forEach((i) => { side[j][i] += (b[2 * j + i] - side[j][i]) / Math.min(n, 1000); }));
      const own = [0, 1].map((i) => [b[i], b[2 + i], b[4 + i]]); [[g[2], 0], [g[3], 1]].forEach(([t, i]) => { const T = get(t); T.f.push(own[i]); T.a.push(own[1 - i]); if (T.f.length > LASTS) { T.f.shift(); T.a.shift(); } });
    },
    usual: () => ({ assists: side[0][0] + side[0][1], fts: side[1][0] + side[1][1], fg2_home: side[2][0], fg2_away: side[2][1] }),
    ask(h, a) { const P = parts(h, a); if (!P) return null; const s = say(P), out = {}; for (const k of STATS) { if (miss[k][1] < 100) return null; out[k] = { p: s[k], s: Math.sqrt(miss[k][0]) }; } return out; },
  };
}
const r1 = (x) => Math.round(x * 10) / 10;
/* the past of both teams and of their meetings for each market, newest first: the total of each game; for a team's 2-pointers what it made itself and what the other team allowed */
function pastOf(x, k, all) {
  const own = (g, t, i) => { const b = all.get(g[0]); return b ? b[4 + (g[2] === t ? i : 1 - i)] : null; }, total = (g) => { const b = all.get(g[0]); return b ? statsOf(b)[k] : null; }, some = (l) => l.filter((v) => v !== null);
  if (k === "assists" || k === "fts") return { A: some(x.A.map(total)), B: some(x.B.map(total)), M: some(x.M.map(total)) };
  /* the 2-pointers of one team: its own games, and what the other team let through */
  const t = k === "fg2_home" ? x.h : x.a, o = k === "fg2_home" ? x.a : x.h, T = some((k === "fg2_home" ? x.A : x.B).map((g) => own(g, t, 0))), O = some((k === "fg2_home" ? x.B : x.A).map((g) => own(g, o, 1))), M = some(x.M.map((g) => own(g, t, 0)));
  return k === "fg2_home" ? { A: T, B: O, M } : { A: O, B: T, M };
}
/* everything the page needs of one coming game (x: tools/specials-core.mjs, walk), or null */
export function statRow(x) {
  const out = {}; if (x.runs && x.long.length >= 300) { const h = []; x.long.forEach((v) => { h[v] = (h[v] || 0) + 1; }); const l = (a) => a.map((g) => x.runs.get(g[0])).filter((v) => v !== undefined); out.run = { p: r1(avg(x.long)), h: Array.from(h, (v) => v || 0), A: l(x.A), B: l(x.B), M: l(x.M) }; }
  const s = x.box ? x.box.ask(x.h, x.a) : null; if (s) for (const k of STATS) out[k] = Object.assign({ p: r1(s[k].p), s: Math.round(s[k].s * 100) / 100 }, pastOf(x, k, x.box.all)); return Object.keys(out).length ? out : null;
}
/* how it would have done: on every past game against the usual number of the league as the line, with what was known before it. add(market, chance, won) */
export function statTest(x, chance, add) {
  const s = x.box && x.box.all.has(x.id) ? x.box.ask(x.h, x.a) : null; if (!s) return; const u = x.box.usual(), r = statsOf(x.box.all.get(x.id));
  for (const k of STATS) { const line = Math.floor(u[k]) + 0.5, over = chance((s[k].p - line) / s[k].s), p = Math.max(over, 1 - over); if (p >= 0.55) add(k, p, r[k] > line === over >= 0.5); }
}
