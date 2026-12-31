/* PART of new-worker.js. */
async function bbBookTranslate(request, env) {
  if (request.method !== "POST" || Number(request.headers.get("Content-Length") || 0) > 65536) return { request: request, dropped: [], changed: 0 };
  let body = null; const slip = await readSlip(request, 65536).catch(function () { return ""; });
  request = new Request(request.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: slip === null ? " ".repeat(65537) : slip });
  if (slip === null) return { request: request, dropped: [], changed: 0 };
  try { body = JSON.parse(slip); } catch (_e) { return { request: request, dropped: [], changed: 0 }; }
  if (!body || !Array.isArray(body.selections) || !body.selections.length || body.selections.length > MAX_BOOK_SELECTIONS) return { request: request, dropped: [], changed: 0 };
  const keep = [], dropped = [], cache = {}; let changed = 0;
  /* Design: a selection may carry the names and the start of its game. A number that is not SportyBet's own (ESPN's, or one from before) is then found by them, and never sent to SportyBet as it is:
     SportyBet refuses the whole slip for one such number. */
  const byTeams = async function (sel, looked) {
    const start = Number(sel && sel.start), h = String(sel && sel.home || ""), a = String(sel && sel.away || ""); if (!h || !a || !(start > 0)) return null;
    const near = ((await bbSnapByName(env, Date.now()).catch(function () { return {}; }))[bbSnapNameKey(h, a)] || []).filter(function (e) { return Math.abs(e.estimateStartTime - start) <= 3 * 3600e3; });
    if (near.length === 1) return "sr:match:" + bbIdNum(near[0].eventId);
    return looked ? null : sridResolve(env, SRID_SPORT, h, a, start, 10 * 60e3).catch(function () { return null; });
  };
  for (const sel0 of body.selections) {
    const sel = Object.assign({}, sel0); delete sel.home; delete sel.away; delete sel.start; delete sel.own;
    const m = /(\d{1,12})$/.exec(String(sel && sel.eventId || ""));
    if (!m) { keep.push(sel); continue; }
    const id = m[1];
    if (!(id in cache)) {
      /* a number of the three bookmakers goes as it is; an older number of the same game is changed into it; else the game is found by its teams. ESPN's numbers start with 40 and have 9 digits,
         the ones a game was saved under before 30 December 2026 lie under 50 million: SportyBet does not know either, and refuses the whole slip for one of them */
      const known = (await bbGames(env).catch(function () { return { games: [] }; })).games.some(function (g) { return g.id === id; }), other = known ? "" : await bbTrueNumber(env, id).catch(function () { return ""; });
      const to = known ? "keep" : other ? (other === id ? "keep" : "sr:match:" + other) : await byTeams(sel0) || (/^40\d{7}$/.test(id) || Number(id) < 5e7 ? "drop" : "keep");
      cache[id] = to;
    }
    if (cache[id] === "keep") keep.push(sel);
    else if (cache[id] === "drop") dropped.push({ eventId: String(sel.eventId), reason: "no SportyBet number found for this game" });
    else { keep.push(Object.assign({}, sel, { eventId: cache[id] })); changed++; }
  }
  if (!keep.length) return { request: null, dropped: dropped, changed: changed };
  return { request: new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(Object.assign({}, body, { selections: keep })) }), dropped: dropped, changed: changed };
}
var BB_BOOK_LOG = "bb-books/v1/book-log.json";
async function bbSportyBookTranslated(request, env) {
  if (request.method !== "POST" || Number(request.headers.get("Content-Length") || 0) > 65536) return bbSportyBookRoute(request, env);
  let asked = null; try { asked = JSON.parse(await request.clone().text()).selections; } catch (_a) { asked = null; }
  const t = await bbBookTranslate(request, env);
  if (!t.request) return bbSportyJson({ ok: false, error: "no_sportybet_id", detail: "None of these games has a SportyBet id yet.", dropped: t.dropped }, 422, BB_SPORTY_CORS);
  const res = await bbSportyBookRoute(t.request, env);
  /* what SportyBet said is kept, so a refusal can be explained (worker/book-log.js); our own queue's no is not SportyBet's */
  try { const said = await res.clone().json(); if (said && (said.ok === true || said.bizCode != null)) await bookNote(env.BRAIN_BUCKET, BB_BOOK_LOG, asked, said); } catch (_n) {}
  if (!t.dropped.length && !t.changed) return res;
  try { const js = await res.clone().json(); js.dropped = t.dropped; js.translatedIds = t.changed; const h = new Headers(res.headers); h.delete("Content-Length"); return new Response(JSON.stringify(js), { status: res.status, headers: h }); } catch (_e) { return res; }
}
/* LOCKED INPUT bbSnapNameKey: owner order, do not change. */
function bbSnapNameKey(h, a) { const n = function (x) { return String(x || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, ""); }; return n(h) + "|" + n(a); }
/* END LOCKED INPUT */
var SRID_MAP_KEY = "srid/v1/cbmap.json", SRID_MAP_MEM = null, SRID_MISS_RETRY_MS = 45 * 60e3;
var BB_SNAPNAME_MEM = null;
function bbIdNum(id) { const m = /^(?:[a-z]+:[a-z]+:)?0*(\d+)$/i.exec(String(id == null ? "" : id).trim()); return m && m[1].length <= 12 ? m[1] : ""; }
/* LOCKED INPUT sridMapLoad: owner order, do not change. */
async function sridMapLoad(env, maxAgeMs) {
  const now = Date.now();
  if (SRID_MAP_MEM && now - SRID_MAP_MEM.loadedAt < (maxAgeMs == null ? 60e3 : maxAgeMs)) return SRID_MAP_MEM;
  let map = {};
  let bad = false; try { const js = env && env.BRAIN_BUCKET ? await bbReadJson(env.BRAIN_BUCKET, SRID_MAP_KEY) : null; if (js && js.map && typeof js.map === "object") map = js.map; } catch (_e) { bad = true; }
  if (SRID_MAP_MEM && SRID_MAP_MEM.map) for (const k of Object.keys(SRID_MAP_MEM.map)) { const a = SRID_MAP_MEM.map[k], b = map[k]; if (!b || Number(a.at) > Number(b.at)) map[k] = a; }
  /* Design: the numbers the hourly job found with the engine's one name rule come first */
  const N = await bbNamesLoad(env); for (const k of Object.keys(N.games)) { const s = N.games[k] && N.games[k][0]; if (s) map[k] = { sb: "sr:match:" + s, at: now, job: 1 }; }
  SRID_MAP_MEM = { loadedAt: bad ? 0 : now, map: map, bad: bad };
  return SRID_MAP_MEM;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapGet: owner order, do not change. */
function sridMapGet(M, cbId) {
  const v = M && M.map[bbIdNum(cbId)];
  if (!v) return undefined;
  if (v.sb) return v.sb;
  return Date.now() - Number(v.at || 0) < SRID_MISS_RETRY_MS ? null : undefined;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSnapByName: owner order, do not change. */
async function bbSnapByName(env, now) {
  const idx = await BBS.bbsIndex(env).catch(function () { return null; });
  const ver = idx ? String(idx.at || "") + ":" + String(idx.n || "") : "none";
  if (BB_SNAPNAME_MEM && BB_SNAPNAME_MEM.ver === ver && now - BB_SNAPNAME_MEM.loadedAt < 10 * 60e3) return BB_SNAPNAME_MEM.byName;
  let snap = null; try { const o = idx ? await env.BRAIN_BUCKET.get(BBS.BBS_PREFIX + "snap.json") : null; snap = o ? JSON.parse(await o.text()) : null; } catch (_e) { snap = null; }
  const byName = {};
  (snap && snap.events || []).forEach(function (e) { if (e.estimateStartTime > now) { const k = bbSnapNameKey(e.homeTeamName, e.awayTeamName); (byName[k] = byName[k] || []).push(e); } });
  BB_SNAPNAME_MEM = { ver: ver, loadedAt: now, byName: byName };
  return byName;
}
/* END LOCKED INPUT */
