/* Split part 1 of 2 of tools/signals-job.mjs (maximum-split pilot; behaviour unchanged). */
import { CITIES } from "./facts-core.mjs"; export const CITY = new Set(Object.keys(CITIES));
import { SS_PREFIX } from "./season-store.mjs";
import { SITE, joinGames, flipped } from "./past-lines.mjs";
import { factsOf } from "./facts-core.mjs";
import { prepare, follow } from "./ratings-core.mjs";
import { clean } from "./past-lines-job.mjs";
import { fitter, firstOf, rowOf, keepRows, keyOf, settle, cells, truth, MARKETS, BOOKS, RULE, EARLY_ID } from "./early-core.mjs";
import { safely, groups, CONFIG, detect } from "./mismatch-core.mjs";
/* Design (owner's order of 31 December 2026): the shadow tests of basketball, once a day before the ratings. It asks no bookmaker anything: the lines come from the recorder, the box scores, referees and
   cities of the NBA and the WNBA from ESPN, once for each game, and the college conferences once a week. It has no way to a pick; what it finds is shown on the Learning page as counts.
     bb-seasons/v1/facts-<league>.json.gz   { v, games: { "<ESPN game>": see tools/facts-core.mjs, or 0 } }
     bb-seasons/v1/college.json.gz          { v, at, seasons: { "<year a season ends>": { "<ESPN team>": conference } } }
     bb-shadow/v1/early-<month>.json.gz     { v, id, rows: { "<game>|<bookmaker>|<market>": see tools/early-core.mjs } }   month of the game; a row is never written twice
     bb-shadow/v1/mismatch.json.gz          { v, rows: { "<game>": { t, at, b, in, out, res } } }
     bb-shadow/v1/summary.json.gz           what the ratings file takes along for the page
   CF_TOKEN=... CF_ACC=... node tools/signals-job.mjs [--write] [--max=games to read per league] */
export const SHADOW = "bb-shadow/v1/", SUMMARY = SHADOW + "summary.json.gz", WAIT = 3.5 * 3600, LEAGUES = [{ key: "nba", ut: "132", name: "NBA", espn: "basketball/nba", minutes: 48 }, { key: "wnba", ut: "486", name: "WNBA", espn: "basketball/wnba", minutes: 40 }], COLLEGE = { key: "ncaa", ut: "648", name: "College men", espn: "basketball/mens-college-basketball" };
export const DAY = 864e5, monthOf = (ms) => new Date(ms).toISOString().slice(0, 7), key = (n) => SS_PREFIX + n + ".json.gz", ok = Number.isFinite;
/* how far the results lie from our numbers on average, from the games before; overtime counts, as it does in the bets */
export const drift = () => { let v = 0, n = 200; return { learn(e) { n++; v += (e - v) / Math.min(n, 2000); }, get v() { return v; } }; };
/* reads what is not stored yet, newest first */
export async function readFacts(ask, L, list, had, now, max) {
  const todo = list.filter((g) => had[g[0]] === undefined && g[1] * 1000 < now - 4 * 36e5).sort((x, y) => y[1] - x[1]).slice(0, max), out = { got: 0, none: 0, failed: 0, left: 0 }; let i = 0, stop = null;
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < todo.length && !stop) { const g = todo[i++]; let j = null; try { j = await ask(SITE + L.espn + "/summary?event=" + g[0]); } catch (e) { stop = e; break; } if (!j) { out.failed++; continue; } const f = factsOf(j, g); if (!f && g[1] * 1000 > now - 3 * DAY) { out.none++; continue; } had[g[0]] = f || 0; if (f) out.got++; else out.none++; } }));
  out.left = list.filter((g) => had[g[0]] === undefined).length; if (stop) out.stop = String(stop.message || stop); return out;
}
/* our ratings one after the other in time. asks: [{ at (s), g: a stored game's row index, or a game to come, f }] in any order; f gets { total, margin, n } or null */
export function rated(file, asks) {
  const P = prepare(file), K = follow(P), T = drift(), D = drift(), count = new Map(), own = P.rows.map(() => null), open = []; let known = 0, done = 0;
  const all = asks.concat(P.rows.map((p, i) => ({ at: p.t, i }))).sort((x, y) => x.at - y.at);
  const say = (p) => { const r = K.rate(p); return { total: r.t + T.v, margin: r.d + D.v, n: Math.min(count.get(p.a) || 0, count.get(p.b) || 0) }; };
  for (const q of all) {
    const go = K.until(q.at); for (; known < K.known; known++) for (const x of [P.rows[known].a, P.rows[known].b]) count.set(x, (count.get(x) || 0) + 1); for (; done < open.length && P.rows[open[done].i].t + P.wait <= q.at; done++) { const o = open[done], g = file.games[o.i]; T.learn(g[6] + g[7] - o.t); D.learn(g[6] - g[7] - o.d); }
    if (q.f) { const p = q.p(P); q.f(go && p && p.a >= 0 && p.b >= 0 ? say(p) : null, K, P); continue; } if (!go) continue; const p = P.rows[q.i], r = K.rate(p); own[q.i] = say(p); open.push({ i: q.i, t: r.t, d: r.d });
  }
  return { P, own };
}
export const no = (m, k, none) => (m.has(k) ? m.get(k) : none);
/* a game to come, or a stored one, as the ratings want it */
export const asRow = (g, coming) => (P) => ({ t: g[1], a: no(P.team, g[2], -1), b: no(P.team, g[3], -1), neutral: coming ? g[6] : g[8] & 1, season: no(P.season, coming ? g[7] : g[9], P.season.size), quarters: null });
/* the games of the American source with our number and its line, both seen from that source's home side */
export function beside(file, had, own) {
  const J = joinGames(had.list, file.games.map((g) => [g[0], g[1], g[2], g[3], g[6], g[7]])), O = new Map(), L = new Map(), F = new Map(), who = new Map(), by = new Map(had.list.map((g) => [g[0], g]));
  file.games.forEach((g, i) => { const j = J.joined.get(g[0]); if (!j) return; const [e, turned] = j, o = own[i], l = by.get(e); who.set(turned ? g[3] : g[2], l[2]); who.set(turned ? g[2] : g[3], l[3]); if (o && o.n >= 10) O.set(e, { total: o.total, margin: turned ? 0 - o.margin : o.margin }); const row = had.games[e]; if (!row) return; const v = row[1]; if (v) L.set(e, { total: v[1] > 50 ? v[1] : null, margin: v[0] === null ? null : 0 - v[0] }); const f = clean(row[2], row[1]), first = f && turned ? flipped(f) : f; if (first) F.set(g[0], { total: first[1] > 50 ? first[1] : null, margin: first[0] === null ? null : 0 - first[0] }); });
  return { joined: J.joined, own: O, line: L, first: F, who };
}
/* the early lines of one competition. days: { "<game>": the recorder's game }, train: game -> its first line in the American source */
export function earlyOf(file, days, now, train = null, prior = []) {
  const lg = String((file.keys || [])[0] || file.ut), games = new Map(file.games.map((g) => [String(g[0]), [g, false]])); for (const g of file.next || []) if (!games.has(String(g[0]))) games.set(String(g[0]), [g, true]);
  const mine = [...games].filter(([id]) => days[id]), fits = { total: fitter(), handicap: fitter() }, lessons = [], rows = [], before = prior.filter((x) => x.res && !days[x.g] && ok(x.r) && ok(x.line) && x.n >= RULE.known), since = mine.length ? Math.min(...mine.map(([, [g]]) => g[1]), ...before.map((x) => x.t / 1000)) : Infinity; let taught = 0; if (!mine.length) return rows;
  /* games of earlier days teach through the rows that were written then, each game once */
  const told = new Set(); for (const x of before) { const L = x.k === "total" ? x.line : 0 - x.line; if (told.has(x.g + x.k)) continue; told.add(x.g + x.k); lessons.push({ end: x.t / 1000 + WAIT, [x.k]: [x.r - L, x.res.x - L] }); }
  const asks = []; if (train) for (const g of file.games) { const f = train.get(g[0]); if (f && g[1] < since) asks.push({ at: g[1], p: asRow(g, false), f: (o) => { if (o && o.n >= RULE.known) lessons.push({ end: g[1] + WAIT, total: f.total === null ? null : [o.total - f.total, g[6] + g[7] - f.total], handicap: f.margin === null ? null : [o.margin - f.margin, g[6] - g[7] - f.margin] }); } }); }
  for (const [id, [g, coming]] of mine) for (const b of Object.keys(BOOKS)) { const x = days[id][b]; if (!x || !x.m) continue; for (const [k, m] of Object.entries(MARKETS)) { if (!x.m[m]) continue; const first = firstOf(x.m[m]), at = first.at || (x.m[m].o || [])[0] || x.first || null; if (!(at > 0) || at > now) continue; if (coming && !first.o && now < g[1] * 1000) continue; /* a price may still come; the row is written once */ asks.push({ at: at / 1000, id, g, coming, b, k, first, x: x.m[m], p: asRow(g, coming), f: null }); } }
  const seen = new Set(); for (const a of asks) if (!a.f) a.f = (o) => {
    lessons.sort((x, y) => x.end - y.end); for (; taught < lessons.length && lessons[taught].end <= a.at; taught++) for (const k of ["total", "handicap"]) if (lessons[taught][k]) fits[k].learn(...lessons[taught][k]);
    const row = rowOf({ g: a.id, ut: file.ut || null, lg, t: a.g[1] * 1000 }, a.b, a.k, a.first, o ? { x: a.k === "total" ? o.total : o.margin, n: o.n } : null, fits[a.k].now(), now); rows.push(row); if (!a.coming) settle(row, a.g[6], a.g[7], a.x);
    if (!a.coming && o && o.n >= RULE.known && ok(a.first.line) && !seen.has(a.id + a.k)) { seen.add(a.id + a.k); const L = a.k === "total" ? a.first.line : 0 - a.first.line, v = a.k === "total" ? a.g[6] + a.g[7] : a.g[6] - a.g[7]; lessons.push({ end: a.g[1] + WAIT, [a.k]: [(a.k === "total" ? o.total : o.margin) - L, v - L] }); }
  }; rated(file, asks); return rows;
}
/* conferences of one college season: team -> conference; the whole first division stands in it */
export function schools(body) { const out = {}, short = (n) => (/southwestern athletic|swac/i.test(n) ? "SWAC" : /mid-eastern|meac/i.test(n) ? "MEAC" : /northeast conf|^nec$/i.test(n) ? "NEC" : /ohio valley/i.test(n) ? "OVC" : /southland/i.test(n) ? "SLND" : String(n).slice(0, 40)); const go = (x, name) => { if (!x) return; const n = x.name || name; for (const e of (x.standings && x.standings.entries) || []) if (e && e.team && Number(e.team.id) > 0) out[Number(e.team.id)] = short(n || ""); for (const c of x.children || []) go(c, c.name || n); }; go(body, ""); return Object.keys(out).length >= 300 ? out : null; }
export const seasonYear = (t) => { const d = new Date(t * 1000); return d.getUTCFullYear() + (d.getUTCMonth() >= 7 ? 1 : 0); };
/* what is known before a college game. lines: { spread of the home side (points it gives), total } */
export function collegeFacts(file, C, who, live) {
  const team = new Map(), year = (t) => C[seasonYear(t)] || null, div = (t, id) => { const y = year(t), was = C[seasonYear(t) - 2], e = who.get(id); if (!y || e === undefined) return null; if (!y[e]) return "NON_D1"; return was && !was[e] ? "TRANSITIONING" : "D1"; }, first = (t, id) => { const d = div(t, id); return d === "D1" || d === "TRANSITIONING"; };
  const sched = new Map(); for (const g of file.games) { const y = seasonYear(g[1]); if (g[8] & 1 || new Date((g[1] - 6 * 3600) * 1000).getUTCMonth() < 7) continue; if (first(g[1], g[3])) sched.set(y + "|" + g[2], (sched.get(y + "|" + g[2]) || 0) + 1); }
  const get = (t, id) => { const k = seasonYear(t) + "|" + id; return team.get(k) || (team.set(k, { n: 0, road: 0, neutral: 0 }), team.get(k)); };
  return { add(g) { const n = g[8] & 1, h = get(g[1], g[2]), a = get(g[1], g[3]); h.n++; a.n++; if (n) { h.neutral++; a.neutral++; } else a.road++; },
    ask(g, neutral, line, rank, now) { const spread = line && ok(line.margin) ? line.margin : null, homeFav = spread === null || spread === 0 ? null : spread > 0, fav = homeFav === false ? g[3] : g[2], dog = homeFav === false ? g[2] : g[3], d = get(g[1], dog), y = year(g[1]), early = live && new Date(now).getUTCMonth() >= 7;
      return { competition: "NCAA_MEN_D1", date: new Date((g[1] - 6 * 3600) * 1000).toISOString().slice(0, 10), venue: homeFav === null ? null : neutral ? "NEUTRAL" : homeFav ? "HOME" : "AWAY", spread: homeFav === null ? null : Math.abs(spread), total: line && ok(line.total) ? line.total : null, favRank: homeFav === null ? null : rank(fav), dogRank: homeFav === null ? null : rank(dog), rankSystem: "our ratings", provisional: d.n < 5, dogGames: d.n, dogRoad: d.road, dogNeutral: d.neutral, dogHomeD1: early ? null : sched.get(seasonYear(g[1]) + "|" + dog) || 0, favDivision: div(g[1], fav), dogDivision: div(g[1], dog), dogConference: y ? y[who.get(dog)] || null : null, returnGame: null }; } };
}
/* the detector on every past college game with a line, and on the games to come. days: the recorder's games */
export function college(file, had, C, days, now) {
  const R0 = rated(file, []), B = beside(file, had, R0.own), CF = collegeFacts(file, C, B.who, false), CL = collegeFacts(file, C, B.who, true), list = [], live = {}, sens = {}, ranks = { day: -1, m: new Map() }, asks = []; let fed = 0, faults = 0;
  const feed = (t) => { for (; fed < file.games.length && file.games[fed][1] + WAIT <= t; fed++) { CF.add(file.games[fed]); CL.add(file.games[fed]); } };
  const rankAt = (t, K, P) => { const d = Math.floor(t / 86400); if (ranks.day !== d) { ranks.day = d; const y = C[seasonYear(t)], season = P.season.size ? P.rows[Math.max(0, K.known - 1)].season : 0; ranks.m = new Map(y ? [...P.team].filter(([id]) => y[B.who.get(id)]).map(([id, i]) => [id, K.D.before({ t, a: i, b: -1, neutral: 1, season }).y]).sort((a, b) => b[1] - a[1]).map(([id], i) => [id, i + 1]) : []); } return (id) => ranks.m.get(id) || null; };
  file.games.forEach((g, i) => { const j = B.joined.get(g[0]), l = j && B.line.get(j[0]); if (!l || l.margin === null) return; const line = { total: l.total, margin: j[1] ? 0 - l.margin : l.margin }; asks.push({ at: g[1], p: () => null, f: (_o, K, P) => {
    feed(g[1]); const x = CF.ask(g, g[8] & 1, line, rankAt(g[1], K, P), now), d = safely(x); if (d.outcome === "DETECTOR_ERROR") faults++; const s = line.margin >= 0 ? 1 : -1, own = R0.own[i], real = g[6] - g[7]; list.push({ t: g[1], outcome: d.outcome, severity: d.severity, near: d.near, m: s * (real - line.margin), t_: line.total, own: own && own.n >= 10 ? Math.abs(real - own.margin) : NaN, total: g[6] + g[7] });
    for (const q of [18, 22]) if (detect(x, Object.assign({}, CONFIG, { spread: q })).outcome === "CONFIRMED_MISMATCH") sens[q] = (sens[q] || 0) + 1; } }); });
  for (const g of file.next || []) { const day = days[String(g[0])]; if (!day || !(g[1] * 1000 > now)) continue; for (const b of Object.keys(BOOKS)) { const m = day[b] && day[b].m, h = m && firstOf(m[MARKETS.handicap]), t = m && firstOf(m[MARKETS.total]); if (!h || !ok(h.line)) continue; const near = t && ok(t.line) && Math.abs(t.at - h.at) < 6e4, line = { margin: 0 - h.line, total: near ? t.line : null }; asks.push({ at: Math.min(now / 1000, h.at / 1000 + 1e-3), p: () => null, f: (_o, K, P) => { feed(h.at / 1000); const x = CL.ask(g, g[6], line, rankAt(h.at / 1000, K, P), now), d = safely(x); if (d.outcome === "DETECTOR_ERROR") faults++; live[String(g[0])] = { t: g[1] * 1000, at: h.at, b, fav: line.margin >= 0 ? "home" : "away", in: x, out: d }; } }); break; } }
  rated(file, asks); const G = groups(list.map((x) => Object.assign({}, x, { t: x.t_ === null ? null : x.total - x.t_ }))), near = {}; for (const x of list) if (x.near) near[x.near] = (near[x.near] || 0) + 1; return { games: list.length, groups: G, near, sens, live, faults, first: B.first, own: R0.own };
}
/* the result of a college receipt stands beside it and never changes what was written before the game */
export function closeReceipts(old, live, file) { let added = 0; for (const [id, x] of Object.entries(live)) if (!old[id]) { old[id] = x; added++; } const by = new Map(file.games.map((g) => [String(g[0]), g])); for (const [id, x] of Object.entries(old)) { const g = by.get(id); if (g && !x.res) x.res = { h: g[6], a: g[7] }; } return added; }
export function liveGroups(rows) { return groups(Object.values(rows).filter((x) => x.res && ok(x.in.spread) && x.in.venue).map((x) => { const real = x.res.h - x.res.a; return { outcome: x.out.outcome, severity: x.out.severity, m: (x.fav === "away" ? -real : real) - x.in.spread, t: x.in.total === null ? null : x.res.h + x.res.a - x.in.total }; })); }
export const tellQ = (q) => "  " + q.k + " (" + q.say + "): " + (q.b === null ? "NaN" : q.n + " games, " + q.b + " +-" + q.se + "; before July 2025 " + q.early + ", since " + q.late + (q.line === null ? "" : "; beside the line " + q.line + " +-" + q.lineSe) + (q.nearer === null ? "" : "; miss " + (q.nearer > 0 ? "smaller" : "larger") + " by " + Math.abs(q.nearer) + "%")) + ". " + q.verdict.toUpperCase();
export function tellEarly(C) { const l = Object.entries(C), s = (f) => l.reduce((a, [, c]) => a + f(c), 0), main = l.filter(([k]) => k.startsWith(RULE.primary)); return ["Early lines, shadow only: " + s((c) => c.rows) / 2 + " rows, " + s((c) => c.priced) / 2 + " with both prices; claims (value from " + Math.round(100 * RULE.claim) + "%) written before the start " + s((c) => c.flags) + " (" + s((c) => c.open) + " still open), found afterwards " + s((c) => c.replay) + ".", ...main.map(([k, c]) => "  " + k + ": claims " + c.flags + " of " + c.need + ", with a last price " + c.closes + ", against it " + (c.clv === null ? "NaN" : 100 * c.clv + "%") + ", 100 brought back " + (c.back === null ? "NaN" : c.back) + ", " + (c.proven ? "PROVEN, the owner decides" : "not proven"))]; }
/* the newest learnt part of every league and market */
export function fitsOf(rows) { const o = {}; for (const x of rows) if (x.fit) { const k = x.lg + " " + x.k; if (!o[k] || x.at > o[k].at) o[k] = { at: x.at, w: x.w, b: x.b0, s: x.s, n: x.fit }; } return o; }
/* the few counts the Learning page shows */
export function pageOf(o) {
  const G = (o.college && o.college.groups) || {}, a = G.CONFIRMED_MISMATCH, b = G.NOT_MISMATCH, E = o.early || {}; return { at: o.at, need: RULE.need, early: { rows: E.rows || 0, claims: E.claims || 0, main: Object.entries(E.main || {}).map(([k, c]) => [k.split("|")[2], BOOKS[k.split("|")[3]], c.flags, c.closes, c.clv, c.proven]), proven: E.proven || [] },
    college: a && b ? { n: a.n, spread: a.marginSd, rest: b.marginSd, covers: a.favCovers, overs: a.overs, receipts: o.college.receipts } : null, leagues: Object.values(o.leagues || {}).map((l) => [l.name, l.games, l.asked.concat((l.stakes || []).filter((q) => q.b !== null)).map((q) => [q.say, q.verdict])]) };
}
