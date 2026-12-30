/* PART of new-worker.js. */
async function bbBookTranslate(request, env) {
  if (request.method !== "POST" || Number(request.headers.get("Content-Length") || 0) > 65536) return { request: request, dropped: [], changed: 0 };
  let body = null; const slip = await readSlip(request, 65536).catch(function () { return ""; });
  request = new Request(request.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: slip === null ? " ".repeat(65537) : slip });
  if (slip === null) return { request: request, dropped: [], changed: 0 };
  try { body = JSON.parse(slip); } catch (_e) { return { request: request, dropped: [], changed: 0 }; }
  if (!body || !Array.isArray(body.selections) || !body.selections.length || body.selections.length > MAX_BOOK_SELECTIONS) return { request: request, dropped: [], changed: 0 };
  const keep = [], dropped = [], cache = {}; let changed = 0;
  /* Design: a selection may carry the names and the start of its game. A number that is not SportyBet's own (Cloudbet's, ESPN's) is then found by them, and never sent to SportyBet as it is:
     SportyBet refuses the whole slip for one such number. */
  const byTeams = async function (sel, looked) {
    const start = Number(sel && sel.start), h = String(sel && sel.home || ""), a = String(sel && sel.away || ""); if (!h || !a || !(start > 0)) return null;
    const near = ((await bbSnapByName(env, Date.now()).catch(function () { return {}; }))[bbSnapNameKey(h, a)] || []).filter(function (e) { return Math.abs(e.estimateStartTime - start) <= 3 * 3600e3; });
    if (near.length === 1) return "sr:match:" + bbCbNum(near[0].eventId);
    return looked ? null : sridResolve(env, SRID_SPORT, h, a, start, 10 * 60e3).catch(function () { return null; });
  };
  for (const sel0 of body.selections) {
    const sel = Object.assign({}, sel0); delete sel.home; delete sel.away; delete sel.start;
    const m = /(\d{1,12})$/.exec(String(sel && sel.eventId || ""));
    if (!m) { keep.push(sel); continue; }
    const id = m[1];
    if (!(id in cache)) {
      let to = null;
      const snap = await BBS.bbsEventResponse(env, id).catch(function () { return { status: 0 }; });
      const known = snap.status === 200 ? undefined : sridMapGet(await sridMapLoad(env).catch(function () { return null; }), id);
      const isSb = snap.status === 200 || known !== undefined ? false : !!(await sridCloudbetIdFor(env, id).catch(function () { return ""; }));
      if (snap.status === 200 || isSb) to = "keep";
      else if (known) to = known;
      else {
        const cb = await cbFetch(env, "/events/" + id, cbCacheKey("event", id), CB_EVENT_FRESH_MS, CB_STALE_MS).catch(function () { return { error: "x" }; });
        const ev = cb && !cb.error && cb.body && cb.body.home ? cb.body : null;
        /* SportyBet's numbers have 8 digits; ESPN's start with 40 and have 9 */
        if (!ev) to = await byTeams(sel0) || (/^40\d{7}$/.test(id) || cb && cb.error && cb.error !== "missing_cloudbet_key" && Number(cb.status) !== 404 ? "drop" : "keep");
        else { const full = cbNamed(ev, ev.competition && ev.competition.key || "", await cbNamesLoad(env)); to = await sridResolveCached(env, id, full.home.name, full.away && full.away.name, Date.parse(ev.cutoffTime || ev.startTime || "")).catch(function () { return null; }) || await byTeams(sel0) || await sridResolve(env, SRID_SPORT, full.home.name, full.away && full.away.name, Date.parse(ev.cutoffTime || ev.startTime || ""), 10 * 60e3).catch(function () { return null; }) || "drop"; }
      }
      cache[id] = to;
    }
    if (cache[id] === "keep") keep.push(sel);
    else if (cache[id] === "drop") dropped.push({ eventId: String(sel.eventId), reason: "no SportyBet id found for this Cloudbet game" });
    else { keep.push(Object.assign({}, sel, { eventId: cache[id] })); changed++; }
  }
  if (!keep.length) return { request: null, dropped: dropped, changed: changed };
  return { request: new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(Object.assign({}, body, { selections: keep })) }), dropped: dropped, changed: changed };
}
async function bbSportyBookTranslated(request, env) {
  if (request.method !== "POST" || Number(request.headers.get("Content-Length") || 0) > 65536) return bbSportyBookRoute(request, env);
  const t = await bbBookTranslate(request, env);
  if (!t.request) return bbSportyJson({ ok: false, error: "no_sportybet_id", detail: "None of these games has a SportyBet id yet.", dropped: t.dropped }, 422, BB_SPORTY_CORS);
  const res = await bbSportyBookRoute(t.request, env);
  if (!t.dropped.length && !t.changed) return res;
  try { const js = await res.clone().json(); js.dropped = t.dropped; js.translatedIds = t.changed; const h = new Headers(res.headers); h.delete("Content-Length"); return new Response(JSON.stringify(js), { status: res.status, headers: h }); } catch (_e) { return res; }
}
/* LOCKED INPUT bbSnapNameKey: owner order, do not change. */
function bbSnapNameKey(h, a) { const n = function (x) { return String(x || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, ""); }; return n(h) + "|" + n(a); }
/* END LOCKED INPUT */
var BB_LIST_PAGE_TTL_MS = 4 * 60e3, BB_LIST_PAGE_PREFIX = "bb-cb-list/v3/", BB_LIST_MEM = {};
var SRID_MAP_KEY = "srid/v1/cbmap.json", SRID_MAP_MEM = null, SRID_MISS_RETRY_MS = 45 * 60e3, SRID_MAP_KEEP_MS = 5 * 86400e3;
var BB_SNAPNAME_MEM = null;
function bbCbNum(id) { const m = /^(?:[a-z]+:[a-z]+:)?0*(\d+)$/i.exec(String(id == null ? "" : id).trim()); return m && m[1].length <= 12 ? m[1] : ""; }
/* LOCKED INPUT sridMapLoad: owner order, do not change. */
async function sridMapLoad(env, maxAgeMs) {
  const now = Date.now();
  if (SRID_MAP_MEM && now - SRID_MAP_MEM.loadedAt < (maxAgeMs == null ? 60e3 : maxAgeMs)) return SRID_MAP_MEM;
  let map = {};
  let bad = false; try { const js = env && env.BRAIN_BUCKET ? await bbReadJson(env.BRAIN_BUCKET, SRID_MAP_KEY) : null; if (js && js.map && typeof js.map === "object") map = js.map; } catch (_e) { bad = true; }
  if (SRID_MAP_MEM && SRID_MAP_MEM.map) for (const k of Object.keys(SRID_MAP_MEM.map)) { const a = SRID_MAP_MEM.map[k], b = map[k]; if (!b || Number(a.at) > Number(b.at)) map[k] = a; }
  /* Design: the numbers the hourly job found with the engine's one name rule come first */
  const N = await cbNamesLoad(env); for (const k of Object.keys(N.games)) { const s = N.games[k] && N.games[k][0]; if (s) map[k] = { sb: "sr:match:" + s, at: now, job: 1 }; }
  SRID_MAP_MEM = { loadedAt: bad ? 0 : now, map: map, rev: null, bad: bad };
  return SRID_MAP_MEM;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapSave: owner order, do not change. */
async function sridMapSave(env, M) {
  if (M.bad) return; /* the stored list could not be read: nothing is written over it */
  try {
    const now = Date.now(), young = function (v) { return v && now - Number(v.at || 0) < SRID_MAP_KEEP_MS; }, keep = {};
    for (const k of Object.keys(M.map)) if (young(M.map[k])) keep[k] = M.map[k];
    M.map = keep; M.rev = null;
    /* another run may have saved in the meantime: its matches are put in too, and the file is only written over the one that was read */
    for (let i = 0; i < 4; i++) {
      const o = await env.BRAIN_BUCKET.get(SRID_MAP_KEY), old = o ? JSON.parse(await o.text()) : null, out = {};
      if (old && old.map && typeof old.map === "object") for (const k of Object.keys(old.map)) if (young(old.map[k])) out[k] = old.map[k];
      for (const k of Object.keys(keep)) { const v = keep[k]; if (!v.job && !(out[k] && Number(out[k].at) > Number(v.at))) out[k] = v; }
      const done = await env.BRAIN_BUCKET.put(SRID_MAP_KEY, JSON.stringify({ v: 1, at: now, map: out }), Object.assign({ httpMetadata: { contentType: "application/json" } }, o && o.etag ? { onlyIf: { etagMatches: o.etag } } : !o ? { onlyIf: { etagDoesNotMatch: "*" } } : {}));
      if (done !== null) return;
    }
  } catch (_e) {}
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapReverse: owner order, do not change. */
function sridMapReverse(M) {
  if (!M.rev) { M.rev = {}; for (const k of Object.keys(M.map)) { const sb = bbCbNum(M.map[k] && M.map[k].sb); if (sb) M.rev[sb] = k; } }
  return M.rev;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapGet: owner order, do not change. */
function sridMapGet(M, cbId) {
  const v = M && M.map[bbCbNum(cbId)];
  if (!v) return undefined;
  if (v.sb) return v.sb;
  return Date.now() - Number(v.at || 0) < SRID_MISS_RETRY_MS ? null : undefined;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridResolveCached: owner order, do not change. */
async function sridResolveCached(env, cbId, home, away, startMs) {
  const M = await sridMapLoad(env);
  const got = sridMapGet(M, cbId);
  if (got !== undefined) return got;
  const sb = await sridResolve(env, SRID_SPORT, home, away, startMs).catch(function () { return null; });
  M.map[bbCbNum(cbId)] = { sb: sb || null, at: Date.now() }; M.rev = null;
  await sridMapSave(env, M);
  return sb || null;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridCloudbetIdFor: owner order, do not change. */
async function sridCloudbetIdFor(env, sbId) {
  const n = bbCbNum(sbId); if (!n) return "";
  let M = await sridMapLoad(env);
  let cb = sridMapReverse(M)[n];
  if (!cb) { M = await sridMapLoad(env, 0); cb = sridMapReverse(M)[n]; }
  return cb || "";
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
/* LOCKED INPUT bbSnapSwapList: owner order, do not change. */
async function bbSnapSwapList(resp, env, jsIn) {
  try {
    const js = jsIn || await resp.clone().json(), now = Date.now();
    const byName = await bbSnapByName(env, now), M = await sridMapLoad(env), N = await cbNamesLoad(env);
    let matched = 0, mapChanged = false, cachedIds = 0, waiting = 0; const counted = {}, tagged = {}; /* a game stands twice in the answer and counts once */
    /* Design: ESPN's number goes with the game, because the NBA, the WNBA and the colleges find their final scores there */
    const espnOf = function (e) { const r = bbRealIds(N, bbCbNum(e && e.eventId)); if (r && r.espn) e.espnEventId = r.espn; };
    if (Array.isArray(js.events)) js.events.forEach(espnOf);
    ((js.data && js.data.tournaments) || []).forEach(function (t) { (t.events || []).forEach(espnOf); });
    const swap = function (e) {
      const c = byName[bbSnapNameKey(e && e.homeTeamName, e && e.awayTeamName)], t = Number(e && e.estimateStartTime) || 0;
      const hit = c && c.filter(function (x) { return Math.abs(x.estimateStartTime - t) <= 3 * 3600e3; });
      if (!hit || hit.length !== 1) return e;
      if (!counted[e.eventId]) { counted[e.eventId] = 1; matched++; }
      const sbEventId = String(hit[0].eventId || ""), cbId = bbCbNum(e && e.eventId), sbId = bbCbNum(sbEventId);
      if (cbId && sbId) { M.map[cbId] = { sb: "sr:match:" + sbId, at: now }; M.rev = null; mapChanged = true; }
      /* Cloudbet's own lines stay when it has some; SportyBet's stored game only gives its number then */
      if (Array.isArray(e.markets) && e.markets.length) return Object.assign({}, e, { cloudbetEventId: e.eventId, sbEventId: sbEventId });
      return Object.assign({}, hit[0], {
        __tn: e.__tn || hit[0].__tn, __tid: e.__tid || hit[0].__tid, __tcat: e.__tcat || hit[0].__tcat,
        cloudbetEventId: e.eventId, sbEventId: sbEventId, provider: "sportybet-snapshot",
        homeId: e.homeId || "", awayId: e.awayId || "", espnEventId: e.espnEventId || ""
      });
    };
    if (Array.isArray(js.events)) js.events = js.events.map(swap);
    ((js.data && js.data.tournaments) || []).forEach(function (t) { if (Array.isArray(t.events)) t.events = t.events.map(swap); });
    const tagId = function (e) {
      if (!e || e.provider === "sportybet-snapshot" || e.cloudbetEventId) return e;
      const sb = sridMapGet(M, e.eventId);
      if (sb) e.sbEventId = sb; if (!tagged[e.eventId]) { tagged[e.eventId] = 1; if (sb) cachedIds++; else waiting++; }
      return e;
    };
    if (Array.isArray(js.events)) js.events.forEach(tagId);
    ((js.data && js.data.tournaments) || []).forEach(function (t) { (t.events || []).forEach(tagId); });
    if (mapChanged) await sridMapSave(env, M);
    js.snapshotMatched = matched;
    js.sportyIdsFromSportradar = cachedIds;
    js.sportyIdsNewlyMatched = 0;
    js.sportyIdsWaiting = waiting;
    if (matched) js.provider = "cloudbet+sportybet-snapshot";
    const h = new Headers(resp.headers); h.delete("Content-Length");
    return new Response(JSON.stringify(js), { status: 200, headers: h });
  } catch (_e) { return resp; }
}
/* END LOCKED INPUT */
async function bbCbListPage(request, url, env, why, tag) {
  const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  const cacheable = !url.searchParams.get("comp") && url.searchParams.get("fresh") !== "1";
  const idx = await BBS.bbsIndex(env).catch(function () { return null; });
  const snapVer = idx ? String(idx.at || "") + ":" + String(idx.n || "") : "none", now = Date.now(), key = BB_LIST_PAGE_PREFIX + "p-" + page + ".json";
  const serve = function (text, builtAt, store) {
    const h = new Headers(BB_SPORTY_CORS); h.set("Content-Type", "application/json; charset=utf-8"); h.set("Cache-Control", "no-store");
    h.set("X-Line-Fallback", "cloudbet:" + why); h.set("X-List-Store", store); h.set("X-List-Built-Age", String(Math.max(0, Math.round((now - builtAt) / 1000))));
    h.set("X-Sporty-Upstream", "cloudbet"); h.set("X-Upstream-Provider", "cloudbet"); h.set("X-Fixture-Provider", "cloudbet");
    return new Response(text, { status: 200, headers: h });
  };
  if (cacheable) {
    const m = BB_LIST_MEM[page];
    if (m && m.snapVer === snapVer && now - m.builtAt < BB_LIST_PAGE_TTL_MS) return serve(m.text, m.builtAt, "memory");
    try {
      const o = await env.BRAIN_BUCKET.get(key);
      const md = o && o.customMetadata || {};
      if (o && md.snapVer === snapVer && now - Number(md.builtAt || 0) < BB_LIST_PAGE_TTL_MS) {
        const text = await o.text(); BB_LIST_MEM[page] = { snapVer: snapVer, builtAt: Number(md.builtAt), text: text };
        return serve(text, Number(md.builtAt), "r2");
      }
    } catch (_r) {}
  }
  const cbl = await cbListRoute(request, url, env).catch(function () { return null; });
  if (!cbl || cbl.status !== 200) return null;
  const built = await bbSnapSwapList(cbl, env);
  if (built.status !== 200) return tag(built, why);
  const text = await built.text();
  if (cacheable) {
    BB_LIST_MEM[page] = { snapVer: snapVer, builtAt: now, text: text };
    try { await env.BRAIN_BUCKET.put(key, text, { httpMetadata: { contentType: "application/json" }, customMetadata: { snapVer: snapVer, builtAt: String(now) } }); } catch (_p) {}
  }
  return serve(text, now, "built");
}
/* Design: a market Cloudbet does not list for a game (a quarter, a half) is taken from SportyBet's stored copy while that is at most 90 minutes old. A market of one side only when both write the
   teams in the same order. Cloudbet's own markets are never touched. */
function bbFillMarkets(body, snap) {
  const own = body && Array.isArray(body.markets) ? body.markets : [];
  if (!own.length || !snap || snap.status !== 200 || !(snap.ageMs <= BB_CB_FALLBACK_AGE_MS) || !body.data) return body;
  const key = function (m) { return String(m.id) + "|" + ((/quarternr=(\d)/.exec(String(m.specifier || "")) || [])[1] || ""); }, have = new Set(own.filter(function (m) { return m && m.suspended !== true; }).map(key));
  const names = function (d) { return bbSnapNameKey(d.homeTeamName, d.awayTeamName); }, sameOrder = names(body.data) === names(snap.body.data);
  const more = snap.body.markets.filter(function (m) { return m && m.suspended !== true && !have.has(key(m)) && (sameOrder || /^(225|68|90|236)$/.test(String(m.id))); });
  if (more.length) { const filled = new Set(more.map(key)); body.markets = body.data.markets = own.filter(function (m) { return !(m && m.suspended === true && filled.has(key(m))); }).concat(more); }
  return body;
}
