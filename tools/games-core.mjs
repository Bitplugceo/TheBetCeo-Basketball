/* Design: Full names, real game numbers and final scores, for every league. Cloudbet writes some teams short and gives every game its own number; the final score stands
   at ESPN (NBA, WNBA, colleges) or Sportradar (all others) under another number. This file only thinks (tools/games-job.mjs reads and writes):
   it learns which Cloudbet team, game and competition is which one at the source, always with the engine's one rule (shared/bb-teams.js). */
import { createRequire } from "module"; const T = createRequire(import.meta.url)("../shared/bb-teams.js");
export const HOUR = 36e5, DAY = 864e5, KEEP_GAMES_MS = 10 * DAY, RESULT_AFTER_MS = 2 * HOUR, POSTPONED_VOID_MS = 48 * HOUR;
/* the leagues the app reads at ESPN, with ESPN's own league names; the leagues with a source of their own; every other league is read at Sportradar */
export const ESPN_SLUGS = { nba: "nba", usa_nba_preseason: "nba", wnba: "wnba", wnba_pre: "wnba", ncaa: "mens-college-basketball", ncaaw: "womens-college-basketball", nba_gl: "nba-development", nba_summer: "nba-summer-las-vegas" };
export const OWN_SOURCE = { euroleague: 1, eurocup: 1, korea_kbl: 1 };
export const sourceOf = (league) => (ESPN_SLUGS[league] ? "espn" : OWN_SOURCE[league] ? "own" : "sportradar");
export const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
/* ESPN counts its days in US Eastern time (4 or 5 hours behind) */
export const espnDays = (ms) => [...new Set([dayOf(ms - 4 * HOUR), dayOf(ms - 5 * HOUR)])];
const WOMEN = /women|femen|femin|damen|ladies|wnba|\bw\b/i, low = (v) => String(v || "").toLowerCase(), num = (v) => { const m = /(\d{1,14})$/.exec(String(v == null ? "" : v)); return m ? m[1] : ""; };

/* ---------- the three lists ---------- */
/* the games of the bookmakers (joinGames in worker/book-lines.js). They write Sportradar's own numbers for the game, the league and the teams, so the game at Sportradar is known at once */
export function bookGames(list, into = new Map()) {
  for (const g of list || []) if (g && g.id && g.home && g.away && g.t && g.at > 0) into.set(String(g.id), { id: String(g.id), sr: true, t: g.at, c: "sr:tournament:" + g.t, cn: String(g.tn || ""), hk: g.hi ? "sr:competitor:" + g.hi : "", ak: g.ai ? "sr:competitor:" + g.ai : "", h: String(g.home), a: String(g.away), ha: "", aa: "", w: WOMEN.test(g.cn + " " + g.tn) });
  return into;
}
export function cloudbetGames(body, into = new Map()) {
  for (const c of (body && body.competitions) || []) for (const e of c.events || []) {
    const h = e.home || {}, a = e.away || {}, t = Date.parse(e.startTime || e.cutoffTime); if (e.id == null || !h.name || !a.name || !(t > 0)) continue;
    into.set(String(e.id), { id: String(e.id), t, c: String(c.key || ""), cn: String(c.name || ""), hk: low(h.key), ak: low(a.key), h: T.fullName(h.name, h.key, h.abbreviation, c.key), a: T.fullName(a.name, a.key, a.abbreviation, c.key), ha: h.abbreviation || "", aa: a.abbreviation || "", w: WOMEN.test(c.key) });
  }
  return into;
}
export function sportradarGames(json, into = new Map()) {
  const d = (((json || {}).doc || [])[0] || json || {}).data || {};
  for (const c of (d.sport && d.sport.realcategories) || []) for (const t of ((c && c.tournaments) || []).filter(Boolean)) for (const m of (t.matches || []).filter(Boolean)) {
    const s = m && m.teams; if (!s || !s.home || !s.away || !m._id) continue; const names = (x) => [...new Set([x.mediumname, x.name].filter(Boolean))];
    into.set(String(m._id), { id: String(m._id), t: Number(m._dt && m._dt.uts) * 1000, ut: Number(t._utid) || 0, tn: String(t.name || ""), cn: String(c.name || ""), h: names(s.home), a: names(s.away), ha: s.home.abbr || "", aa: s.away.abbr || "", hi: String(s.home.uid || s.home._id || ""), ai: String(s.away.uid || s.away._id || ""), w: WOMEN.test(t.name) });
  }
  return into;
}
export function espnGames(json, slug, into = new Map()) {
  for (const ev of (json && json.events) || []) {
    const q = (ev.competitions || [])[0] || {}, side = (x) => ((q.competitors || []).find((k) => k.homeAway === x) || {}).team || {}, h = side("home"), a = side("away"); if (!ev.id || !h.displayName || !a.displayName) continue;
    into.set(String(ev.id), { id: String(ev.id), t: Date.parse(ev.date), slug, h: h.displayName, a: a.displayName, ha: h.abbreviation || "", aa: a.abbreviation || "", hi: String(h.id || ""), ai: String(a.id || ""), w: /^w/.test(slug) });
  }
  return into;
}

/* ---------- learning ---------- */
export const emptyState = () => ({ v: 1, at: 0, teams: {}, games: {}, comps: {}, recs: {}, recsAt: 0, final: {} });
const vote = (o, k, n) => { o[k] = (o[k] || 0) + n; }, best = (o) => Object.entries(o || {}).sort((x, y) => y[1] - x[1])[0];
/* the competitions of the source that belong to one competition of Cloudbet: seen in at least two games; one game is enough when it is the only one seen (not for ESPN, which has few leagues) */
export function accepted(votes, least = 1) { const b = best(votes); return b ? Object.entries(votes).filter(([, n]) => (n >= 2 && n * 10 >= b[1]) || (n >= least && Object.keys(votes).length === 1)).map(([k]) => k) : []; }
/* one more look at a team: the same name counts up, another name counts down and takes over at nothing left; a game counts once */
export function learnTeam(teams, key, name, id, weight, game, now) {
  if (!key || !name) return; const x = teams[key];
  if (x && (x.g || []).includes(game)) { x.at = now; return; }
  if (!x) { teams[key] = { n: name, i: id, c: weight, g: [game], at: now }; return; }
  x.g = [game, ...(x.g || [])].slice(0, 6); x.at = now;
  if (x.n === name) { x.c = Math.min(20, x.c + weight); x.i = id; return; }
  x.c -= weight; if (x.c <= 0) { x.n = name; x.i = id; x.c = weight; }
}
/* the same game at the source: first in the whole world with both teams, then inside the competitions known to be the same one */
export function learn(state, lists, now) {
  const list = [...lists.books.values()], sr = [...lists.sr.values()], es = [...lists.es.values()], first = new Map(), out = { games: list.length, sr: 0, espn: 0, open: [] };
  const seen = (e) => { const c = state.comps[e.c] || (state.comps[e.c] = { ut: {}, es: {}, g: [], n: e.cn }); c.at = now; return c; };
  for (const e of list) {
    const same = e.sr && lists.sr.get(e.id), s = same ? { g: same, how: "both", home: 1, away: 1, swapped: false } : e.sr ? null : T.findGame(sr, e, {}), q = T.findGame(es, e, {}); first.set(e.id, { s, q }); const c = seen(e); if (c.g.includes(e.id)) continue; let n = 0;
    const sure = (f, least) => f && f.how === "both" && Math.min(f.home, f.away) >= least;
    if (sure(s, 0.75)) { vote(c.ut, s.g.ut, 1); c.tn = s.g.tn; c.cn = s.g.cn; n++; } if (sure(q, 0.75)) { vote(c.es, q.g.slug, 1); n++; }
    /* a women's league whose name does not say so ("WCBA"): both names equal at the same minutes count half */
    if (!n && !e.sr) { const f = T.findGame(sr, e, { sameLeague: true }); if (sure(f, 0.9) && Math.abs(f.g.t - e.t) <= 15 * 60e3) { vote(c.ut, f.g.ut, 0.5); c.tn = f.g.tn; c.cn = f.g.cn; n++; } }
    if (n) c.g = [e.id, ...c.g].slice(0, 40);
  }
  for (const e of list) {
    const c = state.comps[e.c], uts = accepted(c.ut).map(Number), slugs = accepted(c.es, 2), pass = first.get(e.id), old = state.games[e.id] || {};
    const s = e.sr ? pass.s : (uts.length && T.findGame(sr.filter((g) => uts.includes(g.ut)), e, { sameLeague: true })) || pass.s, q = (slugs.length && T.findGame(es.filter((g) => slugs.includes(g.slug)), e, { sameLeague: true })) || (slugs.length ? null : pass.q);
    if (s) out.sr++; if (q) out.espn++;
    if (s || q || old.s || old.e || e.sr) state.games[e.id] = { s: e.sr ? e.id : s ? s.g.id : old.s || "", e: q ? q.g.id : old.e || "", t: e.t }; else out.open.push(e);
    /* the app reads the leagues of ESPN with ESPN's names and team numbers, all others with Sportradar's */
    const r = q || (slugs.length ? null : s); if (!r) continue;
    const g = r.g, own = (v) => [].concat(v)[0], home = r.swapped ? [own(g.a), g.ai] : [own(g.h), g.hi], away = r.swapped ? [own(g.h), g.hi] : [own(g.a), g.ai], tag = q ? "e" : "s", w = (score) => (score >= 0.75 ? 2 : 1);
    learnTeam(state.teams, e.hk, home[0], tag + home[1], w(r.home), e.id, now); learnTeam(state.teams, e.ak, away[0], tag + away[1], w(r.away), e.id, now);
  }
  for (const k of Object.keys(state.games)) if (!(now - state.games[k].t < KEEP_GAMES_MS)) delete state.games[k];
  for (const k of Object.keys(state.teams)) if (now - state.teams[k].at > 400 * DAY) delete state.teams[k];
  return out;
}
/* the small file the server reads: only names that are sure, and nothing about how they were learned */
export function publicNames(state, now) {
  const teams = {}, games = {}, comps = {};
  for (const [k, x] of Object.entries(state.teams)) if (x.c >= 2) teams[k] = [x.n, x.i];
  for (const [k, x] of Object.entries(state.games)) games[k] = [x.s || "", x.e || ""];
  for (const [k, x] of Object.entries(state.comps)) { const ut = accepted(x.ut), es = accepted(x.es, 2); if (ut.length || es.length) comps[k] = [ut.length ? Number(best(x.ut)[0]) : 0, es.length ? best(x.es)[0] : "", x.cn || "", x.tn || x.n || ""]; }
  return { v: 1, at: now, teams, games, comps };
}

/* ---------- final scores ---------- */
/* what a saved record still waits for, or null: [game number, league, start, one team, other team] */
export function openRow(rec, now) {
  if (!rec || rec.eventId == null || !rec.league) return null; const t = Number(rec.eventDateMs), id = String(rec.eventId), h = rec.homeTeam || rec.teamAName, a = rec.awayTeam || rec.teamBName;
  if (!(t > now - KEEP_GAMES_MS) || !h || !a || /^manual-/i.test(id)) return null;
  const row = [id, low(rec.league).trim(), t, String(h), String(a)], ms = (rec.markets || []).filter(Boolean); if (ms.some((m) => !m.result)) return row;
  /* settled in the last 72 hours: the score is asked for again, because a source can correct it */
  const last = Math.max(0, ...ms.map((m) => Date.parse(m.settledAt) || 0)); return last > now - RECHECK_MS ? [...row, last] : null;
}
export const RECHECK_MS = 72 * HOUR, RECHECK_GAP_MS = 12 * HOUR;
/* the settled games of the last 72 hours that were not asked for in the last 12 */
export function again(recs, state, now) {
  const open = new Set(Object.values(recs).filter((r) => !r[5]).map((r) => r[0])), out = new Map(); for (const r of Object.values(recs)) if (r[5] > now - RECHECK_MS && !open.has(r[0]) && now - Math.max(r[5], ((state.final || {})[r[0]] || [])[2] || 0) >= RECHECK_GAP_MS) out.set(r[0], { id: r[0], league: r[1], t: r[2], h: r[3], a: r[4], again: true }); return [...out.values()];
}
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
  /* a number with "sr:match:" in front can be Cloudbet's or already Sportradar's own */
  if (!own && src !== "espn") add("sportradar", n);
  return out;
}
/* the words of the page (bbNotPlayedKind in index.html): never played, or perhaps later */
const NEVER = /cancel|abandon|walkover|forfeit|\bvoid|no[ _-]?contest|not[ _-]?played|retired|disqualif/i, LATER = /postpon|suspend|delay|interrupt/i;
const whole = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0;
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
