/* Design: Who plays tonight, basketball: minutes and points from the box scores of the NBA and the WNBA. */
import { SS_PREFIX } from "./season-store.mjs"; import { prepare, follow } from "./ratings-core.mjs"; import { joinGames } from "./past-lines.mjs"; import { minutes, column } from "./players-read.mjs"; import { appRules, replay, LIVE } from "./backtest-core.mjs"; import fs from "fs"; import { valueLayer } from "./players-value.mjs";
/* a prediction is made once more when the absences moved its numbers by this many points */
export const STEP = 0.5;
export const LEAGUES = [{ key: "nba", name: "NBA", espn: "basketball/nba", file: SS_PREFIX + "ut/132.json.gz", list: SS_PREFIX + "lines-nba.json.gz", value: valueLayer }, { key: "wnba", name: "WNBA", espn: "basketball/wnba", file: SS_PREFIX + "ut/486.json.gz", list: SS_PREFIX + "lines-wnba.json.gz" }], KEY = (L) => SS_PREFIX + "players-" + L.key + ".json.gz", NOW = SS_PREFIX + "players-now.json.gz", PLAY = SS_PREFIX + "players-play.json.gz";
/* one team's players: [player, group, minutes, points] */
export const readTeam = (groups) => groups.flatMap((g) => { const m = column(g, "MIN"), p = column(g, "PTS"); return m < 0 ? [] : (g.athletes || []).map((a) => [Number(a.athlete && a.athlete.id), 0, minutes((a.stats || [])[m]), Number((a.stats || [])[p]) || 0]); });
/* the stored games beside our ratings: [{ id: the game in the box source, t, e: [real total - ours, real margin - ours] }], and the team of the box source -> ours */
export function misses(file, had) {
  const J = joinGames(had.list, file.games.map((g) => [g[0], g[1], g[2], g[3], g[6], g[7]])), P = prepare(file), K = follow(P), at = new Map(had.list.map((g) => [g[0], g])), rows = [], team = new Map(); let known = 0; const count = new Map();
  P.rows.forEach((p, i) => { const ok = K.until(p.t); for (; known < K.known; known++) for (const x of [P.rows[known].a, P.rows[known].b]) count.set(x, (count.get(x) || 0) + 1); const g = file.games[i], j = J.joined.get(p.id); if (!j) return; const l = at.get(j[0]); team.set(l[2], j[1] ? g[3] : g[2]); team.set(l[3], j[1] ? g[2] : g[3]); if (!ok || Math.min(count.get(p.a) || 0, count.get(p.b) || 0) < 10) return; const o = K.rate(p), s = j[1] ? -1 : 1; rows.push({ id: j[0], t: p.t, e: [p.y[0] - o.t, s * (p.y[1] - o.d)] }); }); return { rows, team };
}
/* the same beside the app's own numbers: the live formula plays every stored game again with what was known before it (tools/backtest-core.mjs) */
export function appRows(file, had) {
  const J = joinGames(had.list, file.games.map((g) => [g[0], g[1], g[2], g[3], g[6], g[7]])), rows = []; replay(file, appRules(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8")), ({ g, live, real }) => { const j = J.joined.get(g[0]); if (j) rows.push({ id: j[0], t: g[1], e: [real[0] - (live.A + live.B), (j[1] ? -1 : 1) * (real[3] - (live.A - live.B))] }); }, [LIVE]); return rows;
}
