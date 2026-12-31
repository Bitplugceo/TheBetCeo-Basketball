/* Split part 2 of 2 of tools/games-core.mjs (maximum-split pilot; behaviour unchanged). */
import { T, ESPN_SLUGS, HOUR, KEEP_GAMES_MS, POSTPONED_VOID_MS, RESULT_AFTER_MS, WOMEN, num, sourceOf } from "./games-core-01.mjs";
/* the score as text, the same way for both sources: total, then the periods */
export function scoreText(source, p) {
  if (!p) return ""; if (source === "espn") { const c = p.competitors || [], s = (x) => c.find((y) => y.homeAway === x) || {}, l = (x) => (s(x).linescores || []).map((v) => Number(v && typeof v === "object" ? v.value ?? v.displayValue : v)), h = l("home"), a = l("away"); return Number(s("home").score) + "-" + Number(s("away").score) + "|" + h.slice(0, 4).map((v, i) => v + "-" + a[i]).join(","); }
  const r = p.result || {}; return Number(r.home) + "-" + Number(r.away) + "|" + ["p1", "p2", "p3", "p4"].filter((k) => p.periods && p.periods[k]).map((k) => Number(p.periods[k].home) + "-" + Number(p.periods[k].away)).join(",");
}
/* another score than before? Where one of the two has no periods, or the source is another one, only the total counts */
export const corrected = (was, now_) => { const [a, x] = String(was).split("|"), [b, y] = String(now_).split("|"); return a !== b || !!x && !!y && x !== y; };
/* one entry for each game: the records of one game share its result file */
export function waiting(recs, now) {
  const out = new Map(); for (const r of Object.values(recs)) if (!r[5] && r[2] <= now - RESULT_AFTER_MS && r[2] > now - KEEP_GAMES_MS && !out.has(r[0])) out.set(r[0], { id: r[0], league: r[1], t: r[2], h: r[3], a: r[4] }); return [...out.values()].sort((x, y) => x.t - y.t);
}
/* the numbers to try for one game, best first: [source, number] */
export function numbersFor(g, state, lists, uts) {
  const src = sourceOf(g.league), own = /^\d+$/.test(g.id), n = num(g.id), known = state.games[n] || {}, out = [], add = (s, id) => { if (id && !out.some((x) => x[0] === s && x[1] === String(id))) out.push([s, String(id)]); }, e = { t: g.t, h: g.h, a: g.a };
  if (src === "espn") {
    if (own) add("espn", n); else add("espn", known.e);
    const f = T.findGame([...lists.es.values()].filter((x) => x.slug === ESPN_SLUGS[g.league]), e, { sameLeague: true }); if (f) add("espn", f.g.id);
  } else { if (own && src === "sportradar") add("sportradar", n); if (!own) add("sportradar", known.s); }
  const sr = [...lists.sr.values()], inside = uts && uts.length ? T.findGame(sr.filter((x) => uts.includes(x.ut)), e, { sameLeague: true }) : null, world = inside || T.findGame(sr, Object.assign({ w: WOMEN.test(g.league) }, e), {}); if (world) add("sportradar", world.g.id);
  /* a number with "sr:match:" in front can be an older one or already Sportradar's own */
  if (!own && src !== "espn") add("sportradar", n);
  return out;
}
/* the words of the page (bbNotPlayedKind in index.html): never played, or perhaps later */
export const NEVER = /cancel|abandon|walkover|forfeit|\bvoid|no[ _-]?contest|not[ _-]?played|retired|disqualif/i, LATER = /postpon|suspend|delay|interrupt/i;
export const whole = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0;
/* the answer of the source: { ok, payload } when it is final (or will never be played), else why not; the teams and the start must be those of the saved game */
export function readSportradar(doc, g, now) {
  const d = doc && doc.data, m = d && (d.match || d), s = m && m.teams; if (!s || !s.home || !s.away) return { why: "not at the source" };
  const names = (x) => [x.mediumname, x.name].filter(Boolean), t = Number(m._dt && m._dt.uts) * 1000, side = T.sides(g.h, g.a, g.t, names(s.home), names(s.away), t); if (!side || !(Math.abs(t - g.t) < 36 * HOUR)) return { why: "another game", other: true };
  const name = String((m.status && m.status.name) || ""), id = Number(m.status && m.status._id), r = m.result || {}, off = !!(m.cancelled || m.canceled || m.abandoned || m.walkover) || NEVER.test(name), late = !!m.postponed || LATER.test(name);
  if (off || (late && now - g.t > POSTPONED_VOID_MS)) return { ok: true, off: true, payload: m }; if (late) return { why: /postpon/i.test(name) || m.postponed ? "postponed" : "stopped" };
  if (!(String(m.matchstatus) === "result" || [100, 110, 120].includes(id))) return { why: "not final" }; if (!whole(r.home) || !whole(r.away)) return { why: "final without a score", part: m };
  const noPeriods = !["p1", "p2"].every((p) => m.periods && m.periods[p] && whole(m.periods[p].home) && whole(m.periods[p].away)); return { ok: true, payload: m, noPeriods, part: noPeriods ? m : null };
}
/* small leagues: the game's own page says "ended" without a score or without quarters, while the list of its season has them */
export const seasonOf = (m) => String((m && (m._seasonid || m.seasonid)) || "");
export function withSeason(m, rows) {
  const x = rows.find((y) => y && String(y._id) === String(m._id)), r = (x && x.result) || {}; if (!whole(r.home) || !whole(r.away)) return null;
  return Object.assign({}, m, { result: Object.assign({}, m.result, r), periods: x.periods && Object.keys(x.periods).length ? x.periods : m.periods });
}
export function readEspn(json, g, now) {
  const q = json && json.header && json.header.competitions && json.header.competitions[0], cs = (q && q.competitors) || [], side = (x) => cs.find((c) => c.homeAway === x) || {}, h = side("home"), a = side("away"); if (!h.team || !a.team) return { why: "not at the source" };
  const t = Date.parse(q.date), names = (x) => [x.team.displayName, x.team.shortDisplayName].filter(Boolean), same = T.sides(g.h, g.a, g.t, names(h), names(a), t); if (!same || !(Math.abs(t - g.t) < 36 * HOUR)) return { why: "another game", other: true };
  const st = (q.status && q.status.type) || {}, text = [st.name, st.description].join(" "), off = NEVER.test(text), late = LATER.test(text);
  if (off || (late && now - g.t > POSTPONED_VOID_MS)) return { ok: true, off: true, payload: q }; if (late) return { why: /postpon/i.test(text) ? "postponed" : "stopped" };
  if (!(st.completed || st.state === "post")) return { why: "not final" }; if (!whole(h.score) || !whole(a.score)) return { why: "final without a score" };
  return { ok: true, payload: q };
}
