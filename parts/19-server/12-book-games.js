/* PART of new-worker.js. */
/* Design (owner's orders of 30 Dec 2026): the games and their lines come from Bangbet, SportyBet and Superbet alone. The list of games is Bangbet's list and SportyBet's stored one put together, each
   game once: both use the same number for a game. The lines of a game are joined in worker/book-lines.js: for each box the copy that was read last counts, the others confirm it. */
var BB_GAMES_KEY = "bb-books/v1/list.json", BB_GAMES_TTL_MS = 4 * 60e3, BB_GAMES_MEM = null, BB_GAMES_PAGE = 100, BB_LINES_MAX_IDS = 15;
/* a game that is opened is asked for now; a copy of the last minute is good enough. Many games at once: a copy of the last five minutes */
var BB_LINES_YOUNG_MS = 60e3, BB_LINES_MANY_MS = 10 * 60e3;
function bbBookAsk() { return { fetch: function (u, o) { return fetch(u, Object.assign({ signal: AbortSignal.timeout(7000) }, o)); } }; }
/* the full name and the team number of the source this league is read at, as the hourly job has learnt them; else the bookmaker's own name, which is Sportradar's */
function bbNamedTeam(N, id, name, league) {
  /* the team number goes along only when it comes from the source the app reads this league at: "e" is ESPN, "s" is Sportradar */
  const known = N && N.teams["sr:competitor:" + id], comp = N && N.comps["sr:tournament:" + league], tag = comp && comp[1] ? "e" : "s";
  return { name: known && known[0] ? String(known[0]) : String(name || ""), id: comp && known && String(known[1] || "").charAt(0) === tag ? String(known[1]).slice(1) : "" };
}
async function bbGames(env) {
  const now = Date.now(), idx = await BBS.bbsIndex(env).catch(function () { return null; }), all = await BOOKS.booksMeta(env, now), N = await bbNamesLoad(env);
  const ver = [idx ? idx.newestAt || idx.at : 0, idx ? idx.n : 0, all.bangbet ? all.bangbet.listAt || 0 : 0, N.at].join(":");
  const fits = function (x) { return x && x.ver === ver && now - x.at >= 0 && now - x.at < BB_GAMES_TTL_MS; };
  if (fits(BB_GAMES_MEM)) return BB_GAMES_MEM;
  const kept = await bbReadJson(env.BRAIN_BUCKET, BB_GAMES_KEY).catch(function () { return null; });
  if (fits(kept)) return BB_GAMES_MEM = kept;
  let snap = null; try { const o = idx ? await env.BRAIN_BUCKET.get(BBS.BBS_PREFIX + "snap.json") : null; snap = o ? JSON.parse(await o.text()) : null; } catch (_e) { snap = null; }
  const games = LINES.joinGames(all, snap && snap.events, now).filter(function (g) { return !BBS.bbsBlocked(g.cn, g.tn); });
  const made = { ver: ver, at: now, sbAt: idx ? Number(idx.newestAt || idx.at) || 0 : 0, bbAt: all.bangbet ? Number(all.bangbet.listAt) || 0 : 0, games: games };
  if (games.length) { BB_GAMES_MEM = made; try { await env.BRAIN_BUCKET.put(BB_GAMES_KEY, JSON.stringify(made), { httpMetadata: { contentType: "application/json" } }); } catch (_p) {} }
  return made;
}
function bbGameEvent(g, N) {
  const h = bbNamedTeam(N, g.hi, g.home, g.t), a = bbNamedTeam(N, g.ai, g.away, g.t), id = "sr:match:" + g.id, real = bbRealIds(N, g.id);
  return { eventId: id, sbEventId: id, homeTeamName: h.name, awayTeamName: a.name, homeTeamId: g.hi ? "sr:competitor:" + g.hi : "", awayTeamId: g.ai ? "sr:competitor:" + g.ai : "", homeId: h.id, awayId: a.id, espnEventId: real && real.espn || "",
    estimateStartTime: g.at, startTime: new Date(g.at).toISOString(), status: "TRADING", provider: "three-books", sport: { id: "sr:sport:2", name: "Basketball" }, sportId: "sr:sport:2",
    category: { id: g.c ? "sr:category:" + g.c : "", name: g.cn }, tournament: { id: g.t ? "sr:tournament:" + g.t : g.tn, name: g.tn }, __tid: g.t ? "sr:tournament:" + g.t : g.tn, __tn: g.tn, __tcat: g.cn, __tsport: "Basketball", from: g.from };
}
async function bbGamesList(url, env) {
  const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1)), L = await bbGames(env), N = await bbNamesLoad(env), now = Date.now();
  const all = L.games.filter(function (g) { return g.at > now; }), some = all.slice((page - 1) * BB_GAMES_PAGE, page * BB_GAMES_PAGE), last = page * BB_GAMES_PAGE >= all.length, by = Object.create(null);
  if (!all.length) return bbSportyJson({ ok: false, error: "games_not_ready", detail: "Neither Bangbet's nor SportyBet's list of games is there yet.", provider: "three-books", retryable: true }, 503, BB_SPORTY_CORS);
  const events = some.map(function (g) {
    const e = bbGameEvent(g, N); /* the number of the league at the results source goes along: it decides which league of the app this is */
    (by[e.__tid] = by[e.__tid] || { id: e.__tid, name: g.tn, category: e.category, sport: e.sport, ut: Number(g.t) || 0, events: [] }).events.push(e); return e;
  });
  const ageMs = Math.max(0, now - Math.max(L.sbAt, L.bbAt));
  return bbSportyJson({ bizCode: 10000, ok: true, route: "/sporty/list", provider: "three-books", page: page, pageSize: BB_GAMES_PAGE, totalNum: all.length, eventCount: events.length, hasMore: !last, endOfData: last, partial: false, errors: [], cached: true,
    stale: ageMs > 90 * 60e3, staleAgeMs: ageMs > 90 * 60e3 ? ageMs : 0, readAt: { bangbet: L.bbAt || null, sportybet: L.sbAt || null }, data: { tournaments: Object.keys(by).map(function (k) { return by[k]; }) }, events: events, at: now }, 200, sbCacheHeaders("hit", ageMs, { "X-Sporty-Upstream": "three-books" }));
}
/* the number the three bookmakers use, for a number a game was saved under earlier (one from before 30 December 2026, or ESPN's) */
async function bbTrueNumber(env, n) {
  const N = await bbNamesLoad(env); if (N.games[n] && N.games[n][0]) return String(N.games[n][0]);
  if (/^40\d{7}$/.test(n)) { const k = Object.keys(N.games).find(function (x) { return String(N.games[x][1]) === n; }); return k ? String(N.games[k][0] || k) : ""; }
  const M = await sridMapLoad(env).catch(function () { return null; }), to = M && sridMapGet(M, n); return to ? bbIdNum(to) : "";
}
/* the lines of one game, or null when nobody knows it. live: a bookmaker may be asked now */
async function bbGameLines(env, n, maxAge, live) {
  const now = Date.now(), L = await bbGames(env); let id = n, g = L.games.find(function (x) { return x.id === id; });
  if (!g) { const to = await bbTrueNumber(env, n); if (to && to !== n) { id = to; g = L.games.find(function (x) { return x.id === id; }); } }
  if (g && !(g.at > now)) return null;
  const copies = live ? await BOOKS.booksNow(env, bbBookAsk(), id, now, maxAge) : await BOOKS.booksRead(env, id, now), snap = await BBS.bbsEventResponse(env, "sr:match:" + id).catch(function () { return null; }), own = snap && snap.status === 200 ? snap.body.data : null;
  if (own && Number(own.estimateStartTime) > now) copies.push(LINES.sportyCopy(own, now - snap.ageMs));
  if (!g && copies.length) { const c = copies[0], i = String(c.league || "").indexOf(" - "); g = { id: id, at: c.start, home: c.home, away: c.away, hi: "", ai: "", t: "", tn: i > 0 ? c.league.slice(i + 3) : String(c.league || ""), c: "", cn: i > 0 ? c.league.slice(0, i) : "", from: c.book }; }
  if (!g || !(g.at > now)) return null;
  const data = bbGameEvent(g, await bbNamesLoad(env)), J = LINES.joinLines(copies, { home: data.homeTeamName, away: data.awayTeamName }, Date.now()), at = J ? J.at : now;
  data.markets = J ? J.markets : [];
  /* the markets without a box of their own: lines and prices under a name of their own, for the engine alone */
  { const M = LINES.joinLines(copies, { home: data.homeTeamName, away: data.awayTeamName }, Date.now(), false, MORE); data.more = M ? M.markets : []; }
  /* the lines of SportyBet's own list, whichever bookmaker was read last: what a leg goes to first when SportyBet does not take it */
  { const mine = copies.filter(function (c) { return c.book === "sportybet"; }), M = mine.length ? LINES.joinLines(mine, { home: data.homeTeamName, away: data.awayTeamName }, Date.now(), false, undefined, { catalogueOnly: true }) : null; data.own = M ? M.markets.filter(function (m) { return m.sporty === true; }) : []; }
  return { bizCode: 10000, ok: true, route: "/sporty/event", provider: "three-books", data: data, markets: data.markets, sbEventId: data.sbEventId, requestedId: "sr:match:" + n, marketsUnavailable: false, stale: false, staleAgeMs: 0,
    quoteAgeMs: Math.max(0, Date.now() - at), quoteFetchedAt: at, lead: J ? J.leadName : "", books: J ? J.books : {}, confirm: J ? J.confirm : null, at: Date.now() };
}
async function bbLinesOne(url, env) {
  const raw = String(url.searchParams.get("id") || "").trim(), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(raw);
  if (!m) return bbSportyJson({ ok: false, error: "bad_id", hint: "id must be numeric or sr:match:12345" }, 400, BB_SPORTY_CORS);
  const body = await bbGameLines(env, m[1], url.searchParams.get("fresh") === "1" ? 15e3 : BB_LINES_YOUNG_MS, true);
  return body ? bbSportyJson(body, 200, BB_SPORTY_CORS) : bbSportyJson({ ok: false, error: "event_not_available", eventId: raw, retryable: true }, 404, BB_SPORTY_CORS);
}
async function bbLinesMany(url, env) {
  const asked = [], seen = {}, missing = [], events = {};
  String(url.searchParams.get("ids") || "").split(",").forEach(function (v) {
    const t = String(v || "").trim(), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(t); if (!t || m && seen[m[1]]) return;
    if (m && asked.length < BB_LINES_MAX_IDS) { seen[m[1]] = 1; asked.push(m[1]); } else { const k = m ? "sr:match:" + m[1] : t.slice(0, 40); if (missing.indexOf(k) < 0 && missing.length < 60) missing.push(k); } /* numbers that were not asked are told as missing */
  });
  if (!asked.length) return bbSportyJson({ ok: false, error: "bad_ids", hint: "ids=123,456 (numeric or sr:match:123), at most " + BB_LINES_MAX_IDS }, 400, BB_SPORTY_CORS);
  const left = asked.slice();
  await Promise.all([1, 2, 3, 4, 5].map(async function () { while (left.length) { const n = left.shift(), body = await bbGameLines(env, n, BB_LINES_MANY_MS, true).catch(function () { return null; }); if (body && body.markets.length) events["sr:match:" + n] = body; else missing.push("sr:match:" + n); } }));
  return bbSportyJson({ ok: true, route: "/sporty/events", provider: "three-books", events: events, missing: missing, count: Object.keys(events).length, at: Date.now() }, 200, BB_SPORTY_CORS);
}
