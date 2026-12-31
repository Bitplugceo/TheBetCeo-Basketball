/* Design (owner's yes of 31 December 2026 to the plan): two things a last score does not say. Shooting luck: a team that hit many more threes in its last five games than it does over the season should fall
   back. What is at stake: a team that can not reach the play-offs any more. Four questions, written down before the first look; nothing may be added after one. A question holds only when its effect is more
   than three times its uncertainty, has the direction that was written down, and shows in both halves of the time. Even then it changes no pick: that is the owner's word. Every number of a game is made only
   from games that had ended before it. A game list and box lines as in tools/facts-core.mjs. */
import { F } from "./facts-core.mjs"; import { slope, seasons, WAIT } from "./signals-core.mjs";
export const HARD = 3, RATE = 0.36, HOLD = 300, LAST = 5, NBA = { games: 82, places: 10, east: new Set([1, 2, 4, 5, 8, 11, 14, 15, 17, 18, 19, 20, 27, 28, 30]) };
export const QUESTIONS = [
  { k: "luck_total", on: "total", sign: -1, say: "After five games with lucky threes, on either side, fewer points come than our rating says" }, { k: "luck_margin", on: "margin", sign: -1, say: "A team with lucky threes in its last five falls back" },
  { k: "out_margin", on: "margin", sign: -1, say: "A team that can not reach the play-offs any more plays worse than its rating" }, { k: "out_total", on: "total", sign: 0, say: "With such a team the points differ from our rating" },
];
/* points a team won or lost by threes that fell more often than its own rate: made minus rate times tried, times three */
export function luck() {
  const T = new Map(), get = (t, s) => { let x = T.get(t); if (!x) T.set(t, (x = { s, made: 0, tried: 0, last: [] })); if (x.s !== s) { x.made *= 0.5; x.tried *= 0.5; x.last = []; x.s = s; } return x; };
  return { ask(t, s) { const x = get(t, s); return x.last.length < LAST ? null : x.last.reduce((a, b) => a + b[0], 0) / LAST; }, against(t, s) { const x = get(t, s); return x.last.length < LAST ? null : x.last.reduce((a, b) => a + b[1], 0) / LAST; },
    learn(h, a, s, f) { const X = [get(h, s), get(a, s)], u = [0, 1].map((i) => { const l = f[i], q = (X[i].made + RATE * HOLD) / (X[i].tried + HOLD); return 3 * (l[F.TPM] - q * l[F.TPA]); }); [0, 1].forEach((i) => { X[i].made += f[i][F.TPM]; X[i].tried += f[i][F.TPA]; X[i].last.push([u[i], u[1 - i]]); if (X[i].last.length > LAST) X[i].last.shift(); }); } };
}
/* who can not reach place ten of his conference any more, even if he wins every game that is left (NBA only) */
export function table() {
  let S = null, W = new Map(); const get = (t) => W.get(t) || (W.set(t, [0, 0]), W.get(t)), east = (t) => NBA.east.has(Number(t));
  return { learn(h, a, s, x, y) { if (s !== S) { S = s; W = new Map(); } const H = get(h), A = get(a); if (H[0] < NBA.games && A[0] < NBA.games) { H[0]++; A[0]++; (x > y ? H : A)[1]++; } },
    out(t, s) { if (s !== S || W.size < 30) return 0; const me = get(t); if (me[0] >= NBA.games || me[0] < 41) return 0; const others = [...W].filter(([k]) => east(k) === east(t)).map(([, v]) => v[1]).sort((p, q) => q - p); return me[1] + NBA.games - me[0] < others[NBA.places - 1] ? 1 : 0; } };
}
/* own: game -> our { total, margin }; line: game -> the last { total, margin } */
export function rowsOf(list, facts, own, line, nba) {
  const S = seasons(list), L = luck(), T = table(), rows = [], open = []; let done = 0; for (const g of list) {
    for (; done < open.length && open[done][1] + WAIT <= g[1]; done++) { const q = open[done], f = facts[q[0]], s = S.get(q[0]); if (f) L.learn(q[2], q[3], s, f); if (nba) T.learn(q[2], q[3], s, q[4], q[5]); } open.push(g); const o = own.get(g[0]), s = S.get(g[0]); if (!o) continue; const l = line.get(g[0]) || {}, x = {}, h = [L.ask(g[2], s), L.against(g[2], s)], a = [L.ask(g[3], s), L.against(g[3], s)];
    if (h[0] !== null && a[0] !== null) { x.luck_total = h[0] + h[1] + a[0] + a[1]; x.luck_margin = h[0] - h[1] - a[0] + a[1]; } if (nba) { const p = T.out(g[2], s), q = T.out(g[3], s); x.out_margin = p - q; x.out_total = p + q; }
    rows.push({ t: g[1], x, y: { total: g[4] + g[5] - o.total, margin: g[4] - g[5] - o.margin }, yl: { total: Number.isFinite(l.total) ? g[4] + g[5] - l.total : null, margin: Number.isFinite(l.margin) ? g[4] - g[5] - l.margin : null } }); } return rows;
}
/* Design: teams that are out hold their best players back, and the layer "who plays" knows a part of that already. So here only what is LEFT after that layer is measured (rows: [start, real margin less rating
   less who plays, out of the home side less out of the away side]). It counts when it is more than three times its uncertainty and shows in both halves of the time, and then with the careful end of its
   range only: size + 1.645 x uncertainty. Found on 31 December 2026 on 5,618 NBA games: 4.0 +-0.9 points worse than the rating before who plays was taken out. */
export function leftOut(rows) {
  const l = rows.map(([t, e, x]) => ({ t, x: { o: x }, y: { m: e } })).sort((p, q) => p.t - q.t), X = (q) => q.x.o, Y = (q) => q.y.m, used = l.filter((q) => q.x.o).length, all = slope(l, X, Y), H = [l.slice(0, l.length >> 1), l.slice(l.length >> 1)].map((h) => slope(h, X, Y).b), sure = used >= 100 && all.t !== null && all.t < -HARD && H.every((b) => b !== null && b < 0);
  return { n: used, b: r(all.b), se: r(all.se), halves: H.map(r), size: sure ? r(all.b + 1.645 * all.se) : 0 };
}
/* the games of the list in order of time: out(game) says who was out before it; at the end the table stands as of now */
export function standings(list) { const S = seasons(list), T = table(), done = [], out = new Map(); let i = 0; for (const g of list) { for (; i < done.length && done[i][1] + WAIT <= g[1]; i++) { const q = done[i]; T.learn(q[2], q[3], S.get(q[0]), q[4], q[5]); } done.push(g); out.set(g[0], T.out(g[2], S.get(g[0])) - T.out(g[3], S.get(g[0]))); } for (; i < done.length; i++) { const q = done[i]; T.learn(q[2], q[3], S.get(q[0]), q[4], q[5]); } const s = list.length ? S.get(list[list.length - 1][0]) : 0; return { out, now: (t) => T.out(t, s) }; }
const r = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : null);
export function judge(rows) {
  const cut = rows.length ? rows[rows.length >> 1].t : 0, half = [rows.filter((q) => q.t < cut), rows.filter((q) => q.t >= cut)]; return QUESTIONS.map((a) => {
    const X = (q) => q.x[a.k], Y = (q) => q.y[a.on], all = slope(rows, X, Y), H = half.map((l) => slope(l, X, Y)), l = slope(rows, X, (q) => q.yl[a.on]), used = rows.filter((q) => Number.isFinite(q.x[a.k]) && q.x[a.k] !== 0).length, same = all.b !== null && H.every((h) => h.b !== null && h.b * all.b > 0), way = all.b !== null && (a.sign === 0 || all.b * a.sign > 0);
    return { k: a.k, say: a.say, n: all.n, used, b: r(all.b), se: r(all.se), halves: H.map((h) => r(h.b)), line: r(l.b), lineSe: r(l.se), verdict: all.t === null || used < 100 ? "too few games" : Math.abs(all.t) > HARD && same && way ? "holds" : "nothing found" }; });
}
export const tellStakes = (Q) => Q.map((q) => "  " + q.k + " (" + q.say + "): " + (q.b === null ? "NaN" : q.used + " games of " + q.n + ", " + q.b + " +-" + q.se + "; halves " + q.halves.join(" and ") + "; beside the line " + q.line + " +-" + q.lineSe) + ". " + q.verdict.toUpperCase());
