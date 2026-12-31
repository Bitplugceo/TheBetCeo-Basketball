/* Design (owner's yes of 31 December 2026 to the plan): NBA, who plays tonight against who played the last five games. A player who is out and was there makes his team weaker, one who comes back makes it stronger.
   Player: the minutes he plays (his games among his team's last ten) times his game score a minute (the last 365 days; pulled to 70% of the league's average with 500 minutes). One point of that difference
   moves the margin by 0.091 points: measured on 8,518 NBA games from 2019 to 2026 with the league's own reports from before the start (+-0.009). The total does not move: nothing was found there (+0.009 +-0.009).
   Out means he misses. Day-To-Day counts as the league's word Questionable, of whom 40.6% missed; that the two words mean the same is ASSUMED. The layer watches itself: when it makes the margin of the past games
   worse, surely, it adds nothing. Its switch is "players": without it the numbers are only told. The logs name nobody. */
import { SITE, column, minutes, readBoxes } from "./players-read.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { NEAR_S } from "./players-core.mjs"; import { leftOut, standings } from "./stakes-core.mjs"; import { KEY as SWITCHES } from "./switches-sport.mjs"; import { createRequire } from "module"; const S = createRequire(import.meta.url)("../shared/switches.js");
export const VALUE = Object.freeze({ size: 0.091, last: 5, usual: 10, days: 365, share: 0.7, hold: 500, maybe: 0.406, need: 300, most: 6 }), VALUE_KEY = SS_PREFIX + "players-value-nba.json.gz";
/* one team's players: [player, 0, minutes, game score] */
export const readValue = (groups) => groups.flatMap((g) => {
  const at = (n) => column(g, n), I = Object.fromEntries(["MIN", "PTS", "FG", "FT", "OREB", "DREB", "STL", "AST", "BLK", "PF", "TO"].map((n) => [n, at(n)])); if (Object.values(I).some((i) => i < 0)) return [];
  return (g.athletes || []).map((a) => { const s = a.stats || [], n = (k) => Number(s[I[k]]) || 0, two = (k) => String(s[I[k]] || "").split("-").map((v) => Number(v) || 0), [fm, fa] = two("FG"), [tm, ta] = two("FT");
    return [Number(a.athlete && a.athlete.id), 0, minutes(s[I.MIN]), Math.round(10 * (n("PTS") + 0.4 * fm - 0.7 * (fa || 0) - 0.4 * ((ta || 0) - tm) + 0.7 * n("OREB") + 0.3 * n("DREB") + n("STL") + 0.7 * n("AST") + 0.7 * n("BLK") - 0.4 * n("PF") - n("TO"))) / 10]; }); });
/* the list of tonight: "<team>": Map player -> chance that he misses */
export function readMaybe(body) {
  const out = {}; for (const t of (body && Array.isArray(body.injuries) ? body.injuries : [])) { const id = Number(t && (t.id || (t.team && t.team.id))); if (!(id > 0)) continue; const m = out[id] = out[id] || new Map();
    for (const x of Array.isArray(t.injuries) ? t.injuries : []) { const s = String(x && (x.status || (x.type && x.type.description)) || ""), a = (x && x.athlete) || {}, p = Number(a.id) || Number((/\/id\/(\d+)/.exec(JSON.stringify(a.links || [])) || [])[1]), c = /^(out|suspen|injured reserve|ir\b)/i.test(s) ? 1 : /^doubtful/i.test(s) ? 0.98 : /^(day|questionable|game.?time)/i.test(s) ? VALUE.maybe : null; if (p > 0 && c !== null) m.set(p, Math.max(c, m.get(p) || 0)); } } return out;
}
/* the line-ups in order of time. diff(team, t, miss): how much stronger (+) or weaker a team is tonight than in its last five; miss(player) -> chance that he misses, or null when nobody says anything of him */
export function lineups() {
  const teams = new Map(), own = new Map(), all = []; let sm = 0, sg = 0; const old = (l, t, f) => { while (l.length && t - l[0][0] > VALUE.days * 86400) { const x = l.shift(); if (f) f(x); } };
  return {
    add(t, team, list) { const L = teams.get(team) || teams.set(team, []).get(team); L.push(new Map(list.map((x) => [x[0], x[2]]))); if (L.length > VALUE.usual) L.shift(); for (const [p, , m, g] of list) { (own.get(p) || own.set(p, []).get(p)).push([t, m, g]); all.push([t, m, g]); sm += m; sg += g; } },
    diff(team, t, miss) {
      const L = teams.get(team); if (!L || L.length < VALUE.last) return null; old(all, t, (x) => { sm -= x[1]; sg -= x[2]; }); if (!(sm > 0)) return null; const start = VALUE.share * sg / sm, five = L.slice(-VALUE.last), seen = new Set(L.flatMap((g) => [...g.keys()])); let d = 0;
      for (const p of seen) { const ms = L.filter((g) => g.has(p)).map((g) => g.get(p)), here = five.filter((g) => g.has(p)).length / VALUE.last, c = miss(p); if (!here && c === null) continue; /* he left the team or the line-up */
        const l = own.get(p) || []; old(l, t); const v = (l.reduce((s, x) => s + x[2], 0) + VALUE.hold * start) / (l.reduce((s, x) => s + x[1], 0) + VALUE.hold); d += ms.reduce((s, x) => s + x, 0) / ms.length * v * (1 - (c || 0) - here); }
      return d;
    },
  };
}
export const points = (h, a) => (h === null || a === null ? 0 : Math.max(-VALUE.most, Math.min(VALUE.most, VALUE.size * (h - a))));
/* the past games: did the margin come nearer? rows: the ratings' misses by game; here it is known who really played, so it only watches and does not measure the size */
export function watch(list, boxes, rows) {
  const S = lineups(), at = new Map(rows.map((r) => [r.id, r])), d = [], left = []; for (const g of list.slice().sort((x, y) => x[1] - y[1])) { const b = boxes[g[0]], H = b && b[g[2]], A = b && b[g[3]]; if (!H || !A) continue; const who = (l) => { const s = new Set(l.map((x) => x[0])); return (p) => (s.has(p) ? 0 : 1); }, r = at.get(g[0]); if (r) { const h = S.diff(g[2], g[1], who(H)), a = S.diff(g[3], g[1], who(A)); if (h !== null && a !== null) { const v = points(h, a), e = r.e[1]; d.push([Math.abs(e), Math.abs(e - v), Math.abs(v)]); left.push([g[1], e - v, g[0]]); } } S.add(g[1], g[2], H); S.add(g[1], g[3], A); }
  const n = d.length, m = n ? d.reduce((s, x) => s + x[1] - x[0], 0) / n : 0, se = n > 1 ? Math.sqrt(d.reduce((s, x) => s + (x[1] - x[0] - m) ** 2, 0)) / n : null; return { S, left, n, m, se, big: d.filter((x) => x[2] >= 1).length, worse: n >= VALUE.need && m > 2 * se };
}
/* what the same would be worth in a league without a list of who is out (question fixed on 31 December 2026, before the look): all that is known there is who missed his team's last game. The chance that he misses
   again is counted from the games before, for those who missed the last one and for those who played it. It is worth a reader of box scores for other leagues only when the margin comes nearer by more than
   three times its uncertainty, in both halves of the time. */
export function lastOnly(list, boxes, rows) {
  const S = lineups(), at = new Map(rows.map((r) => [r.id, r])), last = new Map(), c = [[1, 20], [14, 20]], d = []; for (const g of list.slice().sort((x, y) => x[1] - y[1])) {
    const b = boxes[g[0]], T = [g[2], g[3]], B = T.map((t) => b && b[t]); if (!B[0] || !B[1]) continue; const guess = (t) => (p) => { const L = last.get(t); if (!L || !L.seen.has(p)) return null; const x = c[L.now.has(p) ? 0 : 1]; return x[0] / x[1]; }, r = at.get(g[0]);
    if (r) { const v = T.map((t) => S.diff(t, g[1], guess(t))); if (!v.includes(null)) { const e = r.e[1], x = points(v[0], v[1]); d.push([Math.abs(e - x) - Math.abs(e), Math.abs(x)]); } }
    T.forEach((t, i) => { const now = new Set(B[i].filter((x) => x[2] > 0).map((x) => x[0])), L = last.get(t); if (L) for (const p of L.seen) { const x = c[L.now.has(p) ? 0 : 1]; x[1]++; if (!now.has(p)) x[0]++; } last.set(t, { now, seen: new Set([...(L ? L.keep.slice(-VALUE.last + 1).flatMap((s) => [...s]) : []), ...now]), keep: [...(L ? L.keep : []), now].slice(-VALUE.last) }); S.add(g[1], t, B[i]); }); }
  const tell = (l) => { const n = l.length, m = n ? l.reduce((s, x) => s + x[0], 0) / n : 0, se = n > 1 ? Math.sqrt(l.reduce((s, x) => s + (x[0] - m) ** 2, 0)) / n : null; return { n, m, se }; }, h = d.length >> 1, all = tell(d), H = [tell(d.slice(0, h)), tell(d.slice(h))]; return Object.assign(all, { halves: H.map((x) => x.m), again: c.map((x) => x[0] / x[1]), big: d.filter((x) => x[1] >= 1).length, worth: all.n >= VALUE.need && all.m < -3 * all.se && H.every((x) => x.m < 0) });
}
/* the hour's work: reads the boxes that are missing, then gives each coming game its margin. games: the rows of the app's file; team: number at the source of the boxes -> ours */
export async function valueLayer({ store, ask, L, list, body, M, games, next, now, WRITE, max }) {
  const t = now / 1000, use = list.filter((g) => t - g[1] < (VALUE.days + 30) * 86400), box = (await store.json(VALUE_KEY)) || { v: 1, at: 0, games: {} }, r = await readBoxes(ask, L.espn, use, box.games, readValue, max); if (WRITE && r.got + r.none) { box.at = now; await store.save(VALUE_KEY, box); }
  const W = watch(use, box.games, M.rows), O = readMaybe(body), listed = Object.values(O).reduce((s, m) => s + m.size, 0), ours = new Map([...M.team].map(([x, our]) => [String(our), x])), day = new Map(), D = standings(list.slice().sort((x, y) => x[1] - y[1])), Z = leftOut(W.left.map(([x, e, id]) => [x, e, D.out.get(id) || 0])); let n = 0, off = 0, none = 0;
  if (r.left > 0.02 * use.length + 15) console.log("  value of who plays: " + r.left + " box scores still to read, so it adds nothing yet."); else if (listed) for (const g of (next || []).filter((x) => x[1] > t && x[1] < t + NEAR_S)) {
    const d = [g[2], g[3]].map((x) => { const T = ours.get(String(x)), m = O[T] || new Map(); return T === undefined ? null : W.S.diff(T, t, (p) => (m.has(p) ? m.get(p) : null)); }); if (d.includes(null)) continue; const o = [g[2], g[3]].map((x) => D.now(ours.get(String(x)))), v = Math.round(1000 * (points(d[0], d[1]) + Z.size * (o[0] - o[1]))) / 1000; none += o[0] + o[1]; day.set(String(g[0]), v); n++; if (Math.abs(v) >= 0.5) off++;
  }
  console.log("  value of who plays: " + r.asked + " box scores read, " + r.left + " left; on " + W.n + " past games the ratings' miss of the margin moved by " + W.m.toFixed(3) + (W.se === null ? "" : " +-" + W.se.toFixed(3)) + " (" + W.big + " games moved by a point or more)" + (W.worse ? ": worse, so it adds nothing" : "") + "; tonight " + listed + " players listed, " + n + " games with a number, " + off + " moved by half a point or more.");
  console.log("  teams that can not reach the play-offs any more, what is left after who plays: " + Z.n + " past games, " + (Z.b === null ? "NaN" : Z.b + " +-" + Z.se + ", halves " + Z.halves.join(" and ")) + "; so " + (Z.size ? "their margin moves by " + Z.size : "nothing is added") + "; such teams among the coming games " + none + ".");
  { const Q = lastOnly(use, box.games, M.rows), f = (x) => (x === null ? "NaN" : x.toFixed(3)); console.log("  the same without a list, only from who missed the last game (all that other leagues could give): on " + Q.n + " games the miss moved by " + f(Q.m) + " +-" + f(Q.se) + ", halves " + Q.halves.map(f).join(" and ") + "; who missed the last one misses again " + (100 * Q.again[1]).toFixed(0) + "%, the others " + (100 * Q.again[0]).toFixed(0) + "%; " + Q.big + " games moved by a point or more: " + (Q.worth ? "WORTH a reader for other leagues" : "not worth one") + "."); }
  const word = S.of(S.sound(await store.json(SWITCHES), now), "players", L.key, "handicap"); console.log("  value of who plays: the switch is " + word + (word === "on" ? "." : ", so no prediction gets it."));
  if (!W.worse && word === "on") for (const x of games) if (day.has(String(x.id))) x.d = day.get(String(x.id)); return { games: n, moved: off, stop: r.stop, on: word === "on" && !W.worse && r.left <= 0.02 * use.length + 15 };
}
