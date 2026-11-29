// =====================================================================================
// bb-fetch.js  -  ALL fetching / network code of the BB engine (split out of index.html)
//   1) BB-SECTION-0045  network transport + shared fetch helpers (SportyBet, proxy/worker,
//                       tracker server fetch/sync, live-score fetchers, league API bases)
//   2) BB-SECTION-0017-C..I  provider fetching (team search, NCAA, EuroLeague, KBL,
//                       Sportradar, ESPN, worker packs) + their dropdown/UI glue
// Classic script (NOT a module): every function is a global, exactly as before.
// Loaded once from index.html at the same point where the old provider block sat.
// Bump the ?v= in index.html AND the version in sw.js whenever this file changes.
// =====================================================================================
// BB-SECTION-0045 START | NAME=EXTERNAL FETCH CORE NETWORK TRANSPORT AND SHARED FETCH HELPERS | TYPE=JavaScript
// origin: BB-SECTION-0006-F
async function bbFetchSportyLines() {
  var requestToken = ++BB_SPORTY_LINE_REQUEST_SEQ;
  var base = (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : "https://thebetceo-engine.ridwantunde636.workers.dev";
  var home = String((document.getElementById("teamAName") || {}).value || "").trim(), away = String((document.getElementById("teamBName") || {}).value || "").trim();
  var fixtureOption = String((document.getElementById("fixtureSelect") || {}).value || "");
  var fixtureId = "";
  try { var initialMeta = getCurrentFixtureMeta(); fixtureId = String(initialMeta && (initialMeta.eventId || initialMeta.fixtureId || initialMeta.gameId) || ""); } catch (_e) {}
  function requestStillCurrent() {
    if (requestToken !== BB_SPORTY_LINE_REQUEST_SEQ) return false;
    if (String((document.getElementById("teamAName") || {}).value || "").trim() !== home || String((document.getElementById("teamBName") || {}).value || "").trim() !== away) return false;
    if (String((document.getElementById("fixtureSelect") || {}).value || "") !== fixtureOption) return false;
    try { var nowMeta = getCurrentFixtureMeta(); var nowId = String(nowMeta && (nowMeta.eventId || nowMeta.fixtureId || nowMeta.gameId) || ""); if (nowId !== fixtureId) return false; } catch (_e) { if (fixtureId) return false; }
    return true;
  }
  if (!home || !away) { bbSportyStatus("Enter Team A (home) and Team B (away) names first, then tap Fetch Market Lines.", true); return null; }
  var startMs = 0;
  try { var fm = getCurrentFixtureMeta(); var ed = fm && (fm.eventDate || fm.startTimestamp); if (ed) startMs = typeof ed === "number" ? (ed < 1e12 ? ed * 1000 : ed) : Date.parse(ed); if (!Number.isFinite(startMs)) startMs = 0; } catch (_e) {}
  bbSportyStatus("Fetching market-line list…");
  try {
    var match = null, total = 0;
    {
      var _lst2 = await bbSportyGetList(base, 5);
      if (!requestStillCurrent()) return null;
      total = _lst2.total;
      match = bbSportyMatchEvent(_lst2.events, home, away, startMs);
    }
    if (!requestStillCurrent()) return null;
    if (!match) { bbSportyStatus("Skipped, not listed on SportyBet", "note"); return null; }
    bbSportyStatus("Matched " + match.event.homeTeamName + " v " + match.event.awayTeamName + ". Fetching markets…");
    var j2, _spHit = _bbSpEventCache[String(match.event.eventId)];
    if (_spHit && Date.now() - _spHit.at < BB_SP_EVENT_TTL) j2 = _spHit.js;      /* already warmed for the whole slate */
    else {
      j2 = await bbSportyJson(base + "/sporty/event?id=" + encodeURIComponent(match.event.eventId), { tries: 3 });
      try { _bbSpEventCache[String(match.event.eventId)] = { at: Date.now(), js: j2 }; } catch (_spc) {}
    }
    if (!requestStillCurrent()) return null;
    var parsed = bbSportyParseEvent(j2.data);
    var _sideSwapped = bbSportyEngineSidesReversed(j2.data.homeTeamName || match.event.homeTeamName, j2.data.awayTeamName || match.event.awayTeamName, home, away, match.swapped);
    if (_sideSwapped) bbSportySwapParsedTeamFields(parsed);
    var _qSk = bbSportyQxSanity(parsed), filled = bbSportyFill(parsed, true), _qn2 = ""; try { _qn2 = bbSportyQxNote(j2.data.markets || [], parsed); } catch (_qne) {}
    try { var mem = JSON.parse(localStorage.getItem("BB_SPORTY_MATCHES") || "{}"); mem[match.memKey] = { home: match.event.homeTeamId, away: match.event.awayTeamId, eventId: match.event.eventId, at: Date.now() }; localStorage.setItem("BB_SPORTY_MATCHES", JSON.stringify(mem)); } catch (_e) {}
    bbSportyStatus("", false);
    return { match: match.event.eventId, filled: filled };
  } catch (e) {
    if (!requestStillCurrent()) return null;
    bbSportyStatus("SportyBet fetch failed (" + String(e && e.message || e) + ")", true);
    return null;
  }
}
// origin: BB-SECTION-0006-F
function bbFetchT(url, opts, ms) {
  var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  var t = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 15000) : null;
  var o = Object.assign({}, opts || {}); if (ctrl) o.signal = ctrl.signal;
  return fetch(url, o).catch(function (e) { if (e && e.name === "AbortError") { var te = new Error("SportyBet request timed out (" + Math.round((ms || 15000) / 1000) + "s) - check your connection"); te.bbExpectedNetwork = true; throw te; } throw e; })
    .finally(function () { if (t) clearTimeout(t); });
}
// origin: BB-SECTION-0006-F
async function bbSportyJson(url, opts) {
  opts = opts || {};
  var tries = Math.max(1, Number(opts.tries) || 3), lastErr = null, needData = opts.needData !== false;
  for (var i = 0; i < tries; i++) {
    try {
      var u = url + (url.indexOf("?") >= 0 ? "&" : "?") + "_=" + Date.now() + "x" + i;
      var res = await bbFetchT(u, { headers: { Accept: "application/json" }, cache: "no-store" }, Number(opts.timeout) || 20000);
      var js = await res.json().catch(function () { return null; });
      if (res.ok && js && js.bizCode === 10000 && (!needData || js.data)) return js;
      lastErr = new Error((js && (js.error || js.message)) || ("HTTP " + res.status));
      if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) break;  
    } catch (e) { lastErr = e; }
    if (i < tries - 1) await new Promise(function (r) { setTimeout(r, 700 * (i + 1) * (i + 1)); });
  }
  throw lastErr || new Error("SportyBet request failed");
}
// origin: BB-SECTION-0006-F
async function bbSportyGetList(base, maxPages, force) {
  maxPages = Math.max(1, Number(maxPages) || 8);
  if (force) _bbSpListCache = null;
  for (var guard = 0; guard < 3; guard++) {
    if (_bbSpListCache && Date.now() - _bbSpListCache.at < BB_SP_LIST_TTL && (_bbSpListCache.complete || _bbSpListCache.pages >= maxPages)) return _bbSpListCache;
    if (_bbSpListInflight) { try { await _bbSpListInflight; } catch (_wait) {} continue; }  
    break;
  }
  var _mine = (async function () {
    var all = [], total = 0, page, got = 0, complete = false;
    /* PERF: page 1 first (its failure still throws), then the remaining pages load 4 at a time instead of one by one.
       The ordered assembly loop below is unchanged, so completeness/contiguity rules stay identical. */
    var _pre = {};
    _pre[1] = await bbSportyJson(base + "/sporty/list?page=1", { needData: false, tries: 3 });
    try {
      var _t1 = Number(_pre[1] && _pre[1].data && _pre[1].data.totalNum), _l1 = bbSportyFlattenEvents(_pre[1]).length;
      if (Number.isFinite(_t1) && _t1 > 0 && _l1 > 0) {
        var _need = Math.min(maxPages, Math.ceil(_t1 / _l1)), _q = [], _qi = 0;
        for (var _p = 2; _p <= _need; _p++) _q.push(_p);
        var _wk = async function () { while (_qi < _q.length) { var _m = _q[_qi++]; try { _pre[_m] = await bbSportyJson(base + "/sporty/list?page=" + _m, { needData: false, tries: 2 }); } catch (_pe) {} } };
        var _ws = []; for (var _wi = 0; _wi < Math.min(4, _q.length); _wi++) _ws.push(_wk());
        await Promise.all(_ws);
      }
    } catch (_preErr) {}
    for (page = 1; page <= maxPages; page++) {
      var js;
      if (_pre[page]) js = _pre[page]; else try { js = await bbSportyJson(base + "/sporty/list?page=" + page, { needData: false, tries: page === 1 ? 3 : 2 }); }
      catch (e) { if (page === 1) throw e; break; }  
      var ev = bbSportyFlattenEvents(js);
      all = all.concat(ev); got++;
      var reportedTotal = Number(js && js.data && js.data.totalNum);
      if (Number.isFinite(reportedTotal) && reportedTotal > 0) total = reportedTotal;
      var uniqueCount = new Set(all.map(function (e) { return e && e.eventId != null ? String(e.eventId).trim() : ""; }).filter(Boolean)).size;
      if (!ev.length) { complete = true; break; }
      if (total > 0 && uniqueCount >= total) { complete = true; break; }
    }
    var _seenIds = new Set(), _dedupedEvents = [];
    all.forEach(function (e) {
      var id = e && e.eventId != null ? String(e.eventId).trim() : "";
      if (id && _seenIds.has(id)) return;
      if (id) _seenIds.add(id);
      _dedupedEvents.push(e);
    });
    _bbSpListCache = { at: Date.now(), events: _dedupedEvents, total: total, pages: got, complete: complete, totalPages: got };
    return _bbSpListCache;
  })();
  _bbSpListInflight = _mine;
  try { return await _mine; } finally { if (_bbSpListInflight === _mine) _bbSpListInflight = null; }
}
// origin: BB-SECTION-0006-F
async function bbSportyGetListFast(base, force) {
  if (!force && _bbSpListCache && (_bbSpListCache.complete || _bbSpListCache.capped) && Date.now() - _bbSpListCache.at < BB_SP_LIST_TTL) return _bbSpListCache;
  if (_bbSpFastInflight) return _bbSpFastInflight;  
  var _mine = (async function () {
    var t0 = Date.now(), MAXP = 8, CONC = 4, byPage = {}, failedPages = [], reachedEmpty = false;
    var url = function (n) { return base + "/sporty/list?page=" + n; };
    var flat = function (js) {
      var ev = bbSportyFlattenEvents(js), cat = {};
      try { ((js.data && js.data.tournaments) || []).forEach(function (t) { var c = t && (t.categoryName || (t.category && (t.category.name || (typeof t.category === "string" ? t.category : ""))) || t.country || ""); cat[String(t.id || "")] = String(c || ""); }); } catch (_c) {}
      ev.forEach(function (e) { if (e && e.__tcat == null) e.__tcat = cat[String(e.__tid || "")] || ""; });
      return ev;
    };
    var js1 = await bbSportyJson(url(1), { needData: false, tries: 3 });  
    byPage[1] = flat(js1);
    var total = Number(js1.data && js1.data.totalNum) || 0, ok = 1;
    if (!byPage[1].length) reachedEmpty = true;
    var count = function () { return Object.keys(byPage).reduce(function (a, k) { return a + byPage[k].length; }, 0); };
    var attempted = 1;
    if (!reachedEmpty && total > 0) {
      var need = Math.min(MAXP, Math.ceil(total / byPage[1].length)), queue = [], failedNow = [], qi = 0;
      for (var pg = 2; pg <= need; pg++) queue.push(pg);
      attempted = Math.max(1, need);
      var worker = async function () {
        while (qi < queue.length) {
          var mine = queue[qi++];
          try { byPage[mine] = flat(await bbSportyJson(url(mine), { needData: false, tries: 2 })); }
          catch (_e) { failedNow.push(mine); }
        }
      };
      var ws = []; for (var w = 0; w < Math.min(CONC, queue.length); w++) ws.push(worker());
      await Promise.allSettled(ws);
      failedNow.sort(function (a, b) { return a - b; });
      for (var fi = 0; fi < failedNow.length; fi++) {  
        try { byPage[failedNow[fi]] = flat(await bbSportyJson(url(failedNow[fi]), { needData: false, tries: 2 })); }
        catch (_e2) { failedPages.push(failedNow[fi]); }
      }
      var nextPg = need + 1;  
      while (count() < total && nextPg <= MAXP && failedPages.length === 0) {
        var jsN; try { jsN = await bbSportyJson(url(nextPg), { needData: false, tries: 2 }); } catch (_e3) { failedPages.push(nextPg); break; }
        var evN = flat(jsN); attempted = nextPg;
        if (!evN.length) { reachedEmpty = true; break; }
        byPage[nextPg] = evN; nextPg++;
      }
    }
    if (!reachedEmpty && !(total > 0)) {
      for (var up = 2; up <= MAXP && failedPages.length === 0; up++) {
        var jsU; try { jsU = await bbSportyJson(url(up), { needData: false, tries: 2 }); } catch (_eu) { failedPages.push(up); break; }
        var evU = flat(jsU); attempted = up;
        if (!evU.length) { reachedEmpty = true; break; }
        byPage[up] = evU;
      }
    }
    var seen = {}, events = [];
    Object.keys(byPage).map(Number).sort(function (a, b) { return a - b; }).forEach(function (k) {
      byPage[k].forEach(function (e) { var id = e && e.eventId != null ? String(e.eventId) : ""; if (id) { if (seen[id]) return; seen[id] = 1; } events.push(e); });
    });
    var raw = count(), pagesOk = Object.keys(byPage).length;
    var complete = failedPages.length === 0 && (total > 0 ? (raw >= total || reachedEmpty) : reachedEmpty);
    _bbSpListCache = { at: Date.now(), events: events, total: total, pages: pagesOk, complete: complete, totalPages: pagesOk, failedPages: failedPages, capped: failedPages.length === 0 && !complete && attempted >= MAXP, ms: Date.now() - t0 };
    return _bbSpListCache;
  })();
  _bbSpFastInflight = _mine;
  try { return await _mine; } finally { if (_bbSpFastInflight === _mine) _bbSpFastInflight = null; }
}
// origin: BB-SECTION-0006-F
async function bbSportyLookup(home, away, startMs, lookupOpts) {
  lookupOpts = lookupOpts || {};
  var base = (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : "https://thebetceo-engine.ridwantunde636.workers.dev";
  var total = 0, pairs = Array.isArray(home) ? home : [[home, away]], match = null;
  var _srId = ""; try { var _fs = document.getElementById("fixtureSelect"), _fo = _fs && _fs.options[_fs.selectedIndex]; _srId = (_fo && _fo.dataset && (_fo.dataset.srMatchId || _fo.dataset.sportyEventId || "")) || ""; } catch (_eId) {}
  if (lookupOpts.srMatchId != null) _srId = String(lookupOpts.srMatchId);  /* explicit hint (used by Auto Parley look-ahead) */
  var _force = !!lookupOpts.forceRefresh;
  var _cachedReusable = !_force && !!(_bbSpListCache && Date.now() - _bbSpListCache.at < BB_SP_LIST_TTL && (_bbSpListCache.complete || _bbSpListCache.pages >= BB_SP_LOOKUP_PAGES));
  var _passes = _cachedReusable ? 2 : 1;
  for (var _att = 0; _att < _passes; _att++) {
    match = null;
    var _lst = await bbSportyGetList(base, BB_SP_LOOKUP_PAGES, _force || _att > 0);
    var all = startMs ? _lst.events.slice() : _lst.events.filter(bbTodayTomorrow);
    total = _lst.total;
    var _selectedLeague = lookupOpts.league != null ? String(lookupOpts.league).toLowerCase().trim() : String(document.getElementById("leagueSelect")?.value || "").toLowerCase().trim();
    pairs.forEach(function (pr) { var m = bbSportyMatchEvent(all, pr[0], pr[1], startMs, { srMatchId: _srId, league: _selectedLeague }); if (m && (!match || m.score > match.score)) match = m; });
    if (_att === 0 && _cachedReusable && (!match || match.ambiguous)) { _force = true; continue; }
    break;
  }
  home = pairs[0][0]; away = pairs[0][1];
  if (!match && typeof _lst !== "undefined" && _lst && !_lst.complete) return { ok: false, reason: (_lst.pages >= BB_SP_LOOKUP_PAGES ? "SportyBet list is longer than " + BB_SP_LOOKUP_PAGES + " pages; this game cannot be verified" : "SportyBet list incomplete, tap Retry") };
  if (!match) return { ok: false, notListed: true, reason: "Skipped, not listed on SportyBet" };
  if (!match.ambiguous && !match.exactFixtureId && typeof _lst !== "undefined" && _lst && !_lst.complete) return { ok: false, reason: (_lst.pages >= BB_SP_LOOKUP_PAGES ? "SportyBet list is longer than " + BB_SP_LOOKUP_PAGES + " pages; this game cannot be verified" : "SportyBet list incomplete, tap Retry") };
  if (match.ambiguous) return { ok: false, ambiguous: match.top.map(function (x) { return x.event; }), memKey: match.memKey, reason: "several SportyBet games look alike - pick one" };
  var _res = await bbSportyFetchEvent(match.event, match.memKey);
  try {
    _res.matchedBy = match.how || "";
    _res.swapped = bbSportyEngineSidesReversed(_res.data?.homeTeamName || match.event.homeTeamName, _res.data?.awayTeamName || match.event.awayTeamName, pairs[0][0], pairs[0][1], match.swapped);
  } catch (_mb) { _res.swapped = !!match.swapped; }
  return _res;
}
// origin: BB-SECTION-0006-F
async function bbSportyFetchEvent(ev, memKey) {
  var base = (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : "https://thebetceo-engine.ridwantunde636.workers.dev";
  var _evKey = String(ev.eventId), _evHit = _bbSpEventCache[_evKey], j2, _actualFetchedAt;
  if (_evHit && Date.now() - _evHit.at < BB_SP_EVENT_TTL) { j2 = _evHit.js; _actualFetchedAt = Number(_evHit.at); }
  else {
    j2 = await bbSportyJson(base + "/sporty/event?id=" + encodeURIComponent(ev.eventId), { tries: 3 });
    _actualFetchedAt = Date.now();
    _bbSpEventCache[_evKey] = { at: _actualFetchedAt, js: j2 };
  }
  try { var mem = JSON.parse(localStorage.getItem("BB_SPORTY_MATCHES") || "{}"); mem[memKey] = { home: ev.homeTeamId, away: ev.awayTeamId, eventId: ev.eventId, at: Date.now() }; localStorage.setItem("BB_SPORTY_MATCHES", JSON.stringify(mem)); } catch (_e) {}
  var rawMarkets = Array.isArray(j2.data.markets) ? j2.data.markets : [];
  var lineData = {
    homeTeamName: j2.data.homeTeamName || ev.homeTeamName || "",
    awayTeamName: j2.data.awayTeamName || ev.awayTeamName || "",
    estimateStartTime: j2.data.estimateStartTime || ev.estimateStartTime || null,
    markets: rawMarkets.map(function (m) { return { id: m && m.id, specifier: m && m.specifier, status: m && m.status, desc: m && (m.desc || m.name || m.description) || "", outcomes: bbSportyCompactOutcomes(m) }; })
  };
  lineData._bbFetchedAt = _actualFetchedAt;
  return { ok: true, event: ev, data: lineData };
}
// origin: BB-SECTION-0014-D
function _proxyFetchCacheEvictIfNeeded() {
  const now = Date.now();
  for (const [k, v] of _proxyFetchCache) {
    const ttl = (() => {
      const s = String(k || "");
      if (/\/injuries/i.test(s)) return 3 * 60 * 1000;
    if (/\/scoreboard|\/summary\?event=/i.test(s)) return 10 * 1000;
      return 15 * 60 * 1000;
    })();
    if (!v || now - (v.timestamp || 0) >= ttl) _proxyFetchCache.delete(k);
  }
  if (_proxyFetchCache.size <= PROXY_FETCH_CACHE_MAX) return;
  const entries = Array.from(_proxyFetchCache.entries()).sort(
    (a, b) => (a[1].timestamp || 0) - (b[1].timestamp || 0),
  );
  const overflow = _proxyFetchCache.size - PROXY_FETCH_CACHE_MAX;
  for (let i = 0; i < overflow && i < entries.length; i++) {
    _proxyFetchCache.delete(entries[i][0]);
  }
}
// origin: BB-SECTION-0014-D
function proxyFetch(url, timeoutMs = 12000) {
  const key = String(url == null ? "" : url);
  try { const _pn = (typeof bbPackNetGet === "function") ? bbPackNetGet(url) : null; if (_pn) return Promise.resolve(_pn.d); } catch (_pn0) {}
  const hit = key && _bbRdInflight.get(key);
  if (hit && !(hit.__bbSig && hit.__bbSig.aborted)) return hit;
  const p = _bbRdProxyFetchNet(url, timeoutMs);
  if (!key) return p;
  try { p.__bbSig = window.__abortSignal || null; } catch (_e) {}
  _bbRdInflight.set(key, p);
  const clear = () => { if (_bbRdInflight.get(key) === p) _bbRdInflight.delete(key); };
  p.then(clear, clear);
  return p;
}
// origin: BB-SECTION-0014-D
function bbRdCacheable(url, data) {
  try {
    if (/\/teams\/[^/]+\/schedule\?/i.test(String(url))) {
      const n = ((data && data.events) || []).length + ((data && data.team && data.team.schedule && data.team.schedule.events) || []).length;
      if (!(n > 0)) return false;
    }
  } catch (_e) {}
  return true;
}
// origin: BB-SECTION-0014-D
function bbRdDirectBlocked(host) { const t = _bbRdDirectBlocked.get(host); if (!t) return false; if (Date.now() - t > 10 * 60 * 1000) { _bbRdDirectBlocked.delete(host); return false; } return true; }
// origin: BB-SECTION-0014-D
async function _bbRdProxyFetchNet(url, timeoutMs = 12000) {
  if (url == null || url === "" || String(url).includes("/undefined") || String(url).includes("/null/")) {
    const err = new Error("proxyFetch blocked — invalid URL (undefined/null path segment)");
    engineDebug("proxyFetch blocked invalid URL", { request: String(url) });
    throw err;
  }
  const fetchLabel = getEngineFetchLabel(url);
  const cacheKey = url;
  function proxyFetchCacheTtlMs(requestUrl) {
    const s = String(requestUrl || "");
    if (/\/injuries/i.test(s)) return 3 * 60 * 1000;
    if (/\/scoreboard|\/summary\?event=/i.test(s)) return 10 * 1000;
    if (/feeds\.incrowdsports\.com.*\/games/i.test(s)) return 10 * 1000;
    if (/api-live\.euroleague\.net.*\/games/i.test(s)) return 10 * 1000;
    if (/live\.euroleague\.net\/api\/Header/i.test(s)) return 8 * 1000;
    if (/api\.kbl\.or\.kr\/match\/list\/today/i.test(s)) return 10 * 1000;
    if (/api\.kbl\.or\.kr\/match\/[A-Za-z0-9]+$/i.test(s)) return 10 * 1000;
    if (/api\.kbl\.or\.kr\/match\/[A-Za-z0-9]+\/text-cast$/i.test(s)) return 8 * 1000;  
    return 15 * 60 * 1000;
  }
  if (_proxyFetchCache.has(cacheKey)) {
    const { data, timestamp } = _proxyFetchCache.get(cacheKey);
    if (Date.now() - timestamp < proxyFetchCacheTtlMs(url)) {
      engineDebug("fetch cache hit", { request: fetchLabel, ttlMs: proxyFetchCacheTtlMs(url) });
      return data;
    }   else {
      _proxyFetchCache.delete(cacheKey);
    }
  }
  _proxyFetchCacheEvictIfNeeded();
  engineDebug("fetch start", { request: fetchLabel, timeoutMs });
  function proxyFetchDirectLabel(requestUrl) {
    const u = String(requestUrl || "");
    if (/site\.api\.espn\.com|site\.web\.api\.espn\.com|sports\.core\.api\.espn\.com/i.test(u)) {
      return "DirectESPN";
    }
    if (/feeds\.incrowdsports\.com|api-live\.euroleague\.net|live\.euroleague\.net/i.test(u)) {
      if (/\/competitions\/U(?:\/|$|\?)/i.test(u) || /\/seasons\/U\d+/i.test(u) || /[?&]competition=U\b/i.test(u)) {
        return "DirectEurocup";
      }
      return "DirectEuroleague";
    }
    if (/api\.kbl\.or\.kr/i.test(u)) return "DirectKBL";
    return "Direct";
  }
  async function fetchJson(requestUrl, label, extraHeaders, callTimeoutMs) {
    const effectiveTimeout = bbStrictFinite(callTimeoutMs) ? Number(callTimeoutMs) : timeoutMs;
    const ctrl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      ctrl.abort();
    }, effectiveTimeout);
    let _proxyAbortHandler = null;
    if (window.__abortSignal && !window.__abortSignal.aborted) {
      _proxyAbortHandler = () => ctrl.abort();
      window.__abortSignal.addEventListener("abort", _proxyAbortHandler, { once: true });
    }
    if (window.__abortSignal && window.__abortSignal.aborted) {
      clearTimeout(timer);
      const _ae = new Error(label + " aborted");
      _ae.name = "AbortError";
      throw _ae;
    }
    try {
      const res = await fetch(requestUrl, {
        signal: ctrl.signal,
        cache: "no-store",
        headers: extraHeaders || undefined,
      });
      if (!res.ok) throw new Error(`${label} HTTP ${res.status}: ${res.statusText}`);
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error(`${label} bad JSON (Length: ${text.length})`);
      }
    } catch (e) {
      if (e?.name === "AbortError" && timedOut) {
        const timeoutError = new Error(`${label} Timeout after ${effectiveTimeout / 1000}s`);
        timeoutError.name = "TimeoutError";
        timeoutError.cause = e;
        throw timeoutError;
      }
      throw e;
    } finally {
      clearTimeout(timer);
      if (window.__abortSignal && _proxyAbortHandler) {
        window.__abortSignal.removeEventListener("abort", _proxyAbortHandler);
        _proxyAbortHandler = null;
      }
    }
  }
  try {
    const _uCheck = String(url || "").trim();
    if (!/^https:\/\//i.test(_uCheck) && !/^http:\/\//i.test(_uCheck)) {
      engineDebug("proxyFetch blocked non-absolute URL", { request: fetchLabel, url: _uCheck.slice(0, 120) });
      throw new Error("proxyFetch: URL must be absolute http(s)");
    }
    let _host = "";
    try {
      _host = new URL(_uCheck).hostname || "";
    } catch (_ue) {
      engineDebug("proxyFetch blocked unparseable URL", { request: fetchLabel });
      throw new Error("proxyFetch: URL unparseable");
    }
    const _allowedHost =
      /^(?:site\.api\.espn\.com|site\.web\.api\.espn\.com|sports\.core\.api\.espn\.com|feeds\.incrowdsports\.com|api-live\.euroleague\.net|live\.euroleague\.net|api\.kbl\.or\.kr|ncaa-api\.henrygd\.me)$/i.test(_host);
    if (!_allowedHost) {
      engineDebug("proxyFetch blocked non-allowlisted host", { request: fetchLabel, host: _host });
      throw new Error("proxyFetch: target host not allowlisted");
    }
    const _directLabel = proxyFetchDirectLabel(url);
    const _kblHeaders = /api\.kbl\.or\.kr/i.test(_host)
      ? {
          Channel: "WEB",
          TeamCode: "XX",
          lang: "ko",
          "X-Requested-With": "XMLHttpRequest",
        }
      : undefined;
    /* WORKER-FIRST: when /bb/health says caps.cache, ESPN reads are served by the Worker's edge cache first (1 cached hop
       instead of a live ESPN round trip). Any miss or error falls straight through to the original direct path below. */
    if (/^(?:site\.api\.espn\.com|site\.web\.api\.espn\.com|sports\.core\.api\.espn\.com)$/i.test(_host) && bbWorkerCacheOn()) {
      try {
        const _wc = await fetchJson(WORKER_BASE_URL + "/bb/c?url=" + encodeURIComponent(url), "WorkerCache", undefined, 1500);
        if (_wc && typeof _wc === "object") {
          __bbCacheFails = 0;
          if (bbRdCacheable(url, _wc)) _proxyFetchCache.set(cacheKey, { data: _wc, timestamp: Date.now() });
          _proxyFetchCacheEvictIfNeeded();
          return _wc;
        }
      } catch (_wcErr) {
        const _m = String(_wcErr && _wcErr.message || "");
        if (!/HTTP 424/.test(_m) && !(window.__abortSignal && window.__abortSignal.aborted)) {      // 424 = the Worker reached ESPN and ESPN failed: not the Worker's fault
          if (++__bbCacheFails >= 2) { __bbCacheDownUntil = Date.now() + 120000; __bbCacheFails = 0; }
        }
      }
    }
    try {
      if (bbRdDirectBlocked(_host)) { const _sk = new TypeError("direct skipped (CORS-blocked earlier this session)"); _sk.bbRdSkip = true; throw _sk; }
      const directData = await fetchJson(url, _directLabel, _kblHeaders);
      if (String(url).includes("/summary?event=")) {
        trackerDebug("summary fetch ok via direct", {
          event: String(url).split("event=")[1]?.split("&")[0] || "",
          source: "direct",
        });
      }
      if (bbRdCacheable(url, directData)) _proxyFetchCache.set(cacheKey, { data: directData, timestamp: Date.now() });
      _proxyFetchCacheEvictIfNeeded();
      return directData;
    } catch (directErr) {
      const _bigEuroFeed = /feeds\.incrowdsports\.com.*\/(games|clubs)/i.test(String(url));
      const workerTimeoutMs = Math.min(_bigEuroFeed ? 25000 : 4000, Math.max(1, Number(timeoutMs) || 4000));
      try {
        if (!window.__BB_WORKER_FALLBACK_NOTED__) {
          window.__BB_WORKER_FALLBACK_NOTED__ = true;
          engineDebug(
            "Direct path miss; using short Worker fallback for allowlisted hosts (normal fallback)",
            {
              sampleRequest: fetchLabel,
              note: "Further Worker misses this session are silent unless direct allowlisted hosts also fail",
              workerTimeoutMs,
            },
          );
        }
      } catch (_noteErr) { if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _noteErr); }
      try {
        const workerData = await fetchJson(
          WORKER_URL + "?url=" + encodeURIComponent(url),
          "Worker",
          undefined, 
          workerTimeoutMs,
        );
        try { if (directErr && directErr.name === "TypeError" && !directErr.bbRdSkip) _bbRdDirectBlocked.set(_host, Date.now()); } catch (_rd4) {}
        if (String(url).includes("/summary?event=")) {
          trackerDebug("summary fetch ok via worker", {
            event: String(url).split("event=")[1]?.split("&")[0] || "",
            source: "worker",
          });
        }
        if (bbRdCacheable(url, workerData)) _proxyFetchCache.set(cacheKey, { data: workerData, timestamp: Date.now() });
        _proxyFetchCacheEvictIfNeeded();
        return workerData;
      } catch (workerErr) {
        engineDebug("Direct allowlisted fetch failed — no unverified public proxy fallback", {
          request: fetchLabel,
          error: directErr?.message || String(directErr),
          workerError: workerErr?.message || String(workerErr),
        });
        throw directErr || workerErr;
      }
    }
  } catch (outerErr) {
    throw outerErr;
  }
}
// origin: BB-SECTION-0014-I
function withTrackerCacheBust(url) {
  try {
    const u = new URL(url, window.location.href);
    u.searchParams.set("_build", APP_BUILD_VERSION);
    u.searchParams.set("_ts", String(Date.now()));
    return u.toString();
  } catch (err) {
    const joiner = String(url).includes("?") ? "&" : "?";
    return (
      String(url) +
      joiner +
      "_build=" +
      encodeURIComponent(APP_BUILD_VERSION) +
      "&_ts=" +
      Date.now()
    );
  }
}
// origin: BB-SECTION-0014-I
async function fetchTrackerJson(url, options = {}, timeoutMs = TRACKER_NETWORK_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const method = String(options?.method || "GET").toUpperCase();
  const joiner = url.includes("?") ? "&" : "?";
  let finalUrl = url + `${joiner}user=${encodeURIComponent(getTrackerUserKey())}`;
  if (method === "GET") {
    finalUrl = withTrackerCacheBust(finalUrl);
  }
  try {
    let res;
    try {
      res = await fetch(finalUrl, {
        ...options,
        cache: "no-store",
        signal: ctrl.signal,
      });
    } catch (fetchErr) {
      if (fetchErr.name === "DataCloneError" || String(fetchErr).includes("clone")) {
        res = await fetch(finalUrl, {
          ...options,
          cache: "no-store",
        });
      }   else {
        throw fetchErr;
      }
    }
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (err) {
      if (res.ok) throw new Error("Tracker returned invalid JSON");
    }
    return { res, data };
  } finally {
    clearTimeout(timer);
  }
}
// origin: BB-SECTION-0014-I
async function bbTk3FetchChunks(ids, manifest) {
  const got = {};
  const bundles = bbTk3Budget(ids, (id) => (manifest.chunks[id] && manifest.chunks[id].b) || 1, BB_TK3_BUNDLE_BYTES);
  for (const b of bundles) {
    g_bbTk3Stats.chunkRequests++;
    const { res, data } = await fetchTrackerJson(BB_TK3_BASE + "/chunks?ids=" + encodeURIComponent(b.join(",")), { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", headers: getTrackerHeaders(false) });
    if (!res.ok || !data || !data.chunks) throw new Error("chunk download failed (HTTP " + res.status + ")");
    b.forEach((id) => { got[id] = Array.isArray(data.chunks[id]) ? data.chunks[id] : []; });
    g_bbTk3Stats.chunkIdsFetched += b.length;
  }
  return got;
}
// origin: BB-SECTION-0014-I
async function bbTk3FetchServerState(localState) {
  const manifest = await bbTk3GetManifest();
  if (!manifest) return null;
  const user = getTrackerUserKey();
  let cache = g_bbTk3Cache && g_bbTk3Cache.user === user ? g_bbTk3Cache : await bbTk3CacheRead();
  if (!cache) { cache = { user, manifestRev: 0, lmRev: 0, lm: {}, chunks: {} }; g_bbTk3Stats.fullDownloads++; }
  const ids = Object.keys(manifest.chunks || {});
  const need = ids.filter((id) => !cache.chunks[id] || cache.chunks[id].rev !== manifest.chunks[id].rev);
  const removed = Object.keys(cache.chunks).filter((id) => !manifest.chunks[id]);
  let changed = removed.length > 0;
  removed.forEach((id) => delete cache.chunks[id]);
  if (need.length) {
    const got = await bbTk3FetchChunks(need, manifest);
    need.forEach((id) => { cache.chunks[id] = { rev: manifest.chunks[id].rev, picks: got[id] }; });
    changed = true;
  }
  if ((manifest.lmRev || 0) !== (cache.lmRev || 0)) {
    try {
      const { res, data } = await fetchTrackerJson(BB_TK3_BASE + "/linememory", { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", headers: getTrackerHeaders(false) });
      if (res.ok && data && data.lineMemory && typeof data.lineMemory === "object") { cache.lm = data.lineMemory; cache.lmRev = manifest.lmRev || 0; changed = true; }
    } catch (_lm) {}
  }
  if (cache.manifestRev !== manifest.rev) { cache.manifestRev = manifest.rev; changed = true; }
  g_bbTk3Cache = cache;
  if (changed) await bbTk3CacheWrite(cache);
  const st = bbTk3CachedStateFrom(cache);
  const snapByKey = new Map();
  [localState, AppState.tracker.state].forEach((s) => {
    if (!s) return;
    [...(s.activePicks || []), ...(s.archivedPicks || [])].forEach((p) => { if (p && p.snapshot) snapByKey.set(bbTk3Key(p), p.snapshot); });
  });
  const withSnap = (p) => { const s = snapByKey.get(bbTk3Key(p)); return s ? { ...p, snapshot: s } : p; };
  const ms = manifest.stats || {};
  const serverState = {
    activePicks: st.activePicks.map(withSnap),
    archivedPicks: st.archivedPicks.map(withSnap),
    stats: { total: ms.total || 0, settled: ms.settled || 0, wins: ms.wins || 0, losses: ms.losses || 0, pushes: ms.pushes || 0 },
    updatedAt: manifest.updatedAt || null,
    lineMemory: cache.lm || {},
  };
  setTimeout(() => { bbTk3LoadMissingSnapshots().catch(() => {}); }, 0);
  try { bbSyncRetryIfNeeded(); } catch (_phR) {}
  return { res: { ok: true, status: 200 }, data: { ok: true, state: serverState } };
}
// origin: BB-SECTION-0014-I
async function bbTk3PushDelta(state, isExit) {
  if (g_bbTk3Mode !== "v3" || !g_bbTk3Cache || !g_bbTk3Manifest) return null;
  const cache = g_bbTk3Cache;
  const idx = bbTk3ServerIndex();
  const deletedList = Array.isArray(state.deletedSignatures) ? state.deletedSignatures : [];
  const items = [];
  [...(state.activePicks || []), ...(state.archivedPicks || [])].forEach((p) => {
    if (!p || bbIsPermaDeletedPick(p) || bbTk3IsTomb(p) || isPickDeleted(p, deletedList)) return;
    const key = bbTk3Key(p);
    if (!key) return;
    const lean = bbTk3LeanForUpload(p);
    const srv = idx.get(key);
    const hash = bbTk3PickHash(p);
    if (srv && srv.hash === hash) return;
    const sendSnap = !isExit && !!p.snapshot && !(srv && srv.hasSnap);
    const body = sendSnap ? { ...lean, snapshot: p.snapshot } : lean;
    let size = JSON.stringify(body).length;
    let payload = body;
    if (size > 140 * 1024) { payload = lean; size = JSON.stringify(lean).length; }
    items.push({ key, day: bbTk3Day(p), lean, payload, size, snap: payload !== lean });
  });
  const deletes = bbTk3ReadDeleteQueue().filter((d) => d && d.key && !BB_PERMA_DELETED_PICK_IDS.has(String(d.key)));
  if (!items.length && !deletes.length) return { ok: true, delta: 0 };
  items.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  const chunkBytes = (day) => ["a:" + day, "r:" + day].reduce((s, id) => s + ((g_bbTk3Manifest.chunks[id] && g_bbTk3Manifest.chunks[id].b) || 0), 0);
  const batches = [];
  let cur = null;
  const limit = isExit ? 58 * 1024 : BB_TK3_DELTA_BYTES;
  items.forEach((it) => {
    const newDay = cur && !cur.days.has(it.day);
    if (!cur || cur.picks.length >= BB_TK3_DELTA_MAX_PICKS || (cur.picks.length && cur.bytes + it.size > limit) ||
        (newDay && (cur.days.size >= BB_TK3_DELTA_MAX_DAYS || cur.cbytes + chunkBytes(it.day) > BB_TK3_DELTA_CHUNK_BYTES))) {
      cur = { picks: [], days: new Set(), bytes: 200, cbytes: 0 };
      batches.push(cur);
    }
    if (!cur.days.has(it.day)) { cur.days.add(it.day); cur.cbytes += chunkBytes(it.day); }
    cur.picks.push(it);
    cur.bytes += it.size + 1;
  });
  if (!batches.length) batches.push({ picks: [], days: new Set(), bytes: 0, cbytes: 0 });
  const delDays = new Set();
  const firstDeletes = deletes.map((d) => {
    if (d.day && (delDays.has(d.day) || delDays.size < BB_TK3_DELTA_MAX_DAYS - batches[0].days.size)) { delDays.add(d.day); return d; }
    return { key: d.key };
  });
  const runBatches = isExit ? batches.slice(0, 1) : batches;
  const refetch = new Set();
  let _rdLastPostAt = 0;
  for (let bi = 0; bi < runBatches.length; bi++) {
    const b = runBatches[bi];
    const body = { picks: b.picks.map((it) => it.payload) };
    if (bi === 0 && firstDeletes.length) body.deletes = firstDeletes;
    if (bi === 0 && !isExit && state.lineMemory && Object.keys(state.lineMemory).length &&
        bbTk3Stable(state.lineMemory) !== bbTk3Stable(cache.lm || {})) {
      if (JSON.stringify(state.lineMemory).length < 40 * 1024) body.lineMemory = state.lineMemory;
    }
    if (bi > 0) { const _rdGap = 1100 - (Date.now() - _rdLastPostAt); if (_rdGap > 0) await new Promise((r) => setTimeout(r, _rdGap)); }
    _rdLastPostAt = Date.now();
    g_bbTk3Stats.deltaPosts++;
    g_bbTk3Stats.picksPosted += body.picks.length;
    const { res, data } = await fetchTrackerJson(BB_TK3_BASE + "/delta", { method: "POST", body: JSON.stringify(body), headers: getTrackerHeaders(true), keepalive: !!isExit });
    if (res.status === 409 && data && data.error === "not_migrated") { g_bbTk3Mode = "legacy"; return null; }
    if (!res.ok || !data || !data.ok) {
      g_bbTk3Stats.lastError = "HTTP " + res.status + " " + ((data && data.error) || "");
      bbSetTrackerSyncError("server rejected the upload (HTTP " + res.status + ")");
      return { ok: false };
    }
    const keptSet = new Set(data.kept || []);
    const prevRevs = {};
    Object.keys(data.chunks || {}).forEach((id) => { prevRevs[id] = cache.chunks[id] ? cache.chunks[id].rev : 0; });
    b.picks.forEach((it) => { if (!keptSet.has(it.key)) bbTk3ApplyAccepted(cache, it.lean, it.snap || (idx.get(it.key) && idx.get(it.key).hasSnap)); });
    if (body.deletes) {
      const dk = new Set(body.deletes.map((d) => String(d.key)));
      for (const id in cache.chunks) cache.chunks[id].picks = cache.chunks[id].picks.filter((p) => !dk.has(String(p.pickId)) && !dk.has(String(p.signature)));
      bbTk3WriteDeleteQueue(bbTk3ReadDeleteQueue().filter((d) => !dk.has(String(d.key))));
    }
    Object.entries(data.chunks || {}).forEach(([id, rev]) => {
      if ((prevRevs[id] || 0) + 1 === rev) { if (cache.chunks[id]) cache.chunks[id].rev = rev; }
      else refetch.add(id);
    });
    keptSet.forEach((k) => { const s = idx.get(k); if (s) refetch.add(s.chunk); });
    for (const id in cache.chunks) if (!cache.chunks[id].picks.length && !(data.manifest && data.manifest.chunks && data.manifest.chunks[id])) delete cache.chunks[id];
    if (data.manifest && data.manifest.v === 3) {
      g_bbTk3Manifest = data.manifest;
      g_bbTk3ServerTomb = new Set((data.manifest.tomb || []).map(String));
      cache.manifestRev = data.manifest.rev;
      if (body.lineMemory) { cache.lm = { ...(cache.lm || {}), ...body.lineMemory }; cache.lmRev = data.manifest.lmRev || cache.lmRev; }
    }
  }
  const m = g_bbTk3Manifest;
  const ids = [...refetch].filter((id) => m.chunks[id]);
  [...refetch].filter((id) => !m.chunks[id]).forEach((id) => delete cache.chunks[id]);
  if (ids.length && !isExit) {
    try {
      const got = await bbTk3FetchChunks(ids, m);
      ids.forEach((id) => { cache.chunks[id] = { rev: m.chunks[id].rev, picks: got[id] }; });
    } catch (_rf) { ids.forEach((id) => { if (cache.chunks[id]) cache.chunks[id].rev = -1; }); }
  }   else if (ids.length) {
    ids.forEach((id) => { if (cache.chunks[id]) cache.chunks[id].rev = -1; });  
  }
  await bbTk3CacheWrite(cache);
  return { ok: true, delta: items.length };
}
// origin: BB-SECTION-0014-I
function bbLiveEspnDateKeys(league, eventIds) {
  const keys = new Set();
  const addTs = (ts) => {
    if (!ts || !isFinite(ts)) return;
    const d = new Date(ts);
    const utc = d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, "0") + String(d.getUTCDate()).padStart(2, "0");
    keys.add(utc);
    try {
      const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
      const g = (t) => (parts.find((x) => x.type === t) || {}).value || "";
      keys.add(g("year") + g("month") + g("day"));
    } catch (_e) {}
    keys.add(getDateKeyLocal(d));
  };
  const active = Array.isArray(g_trackerState && g_trackerState.activePicks) ? g_trackerState.activePicks : [];
  active.forEach((p) => {
    if (!p || !p.eventId || !eventIds.has(String(p.eventId))) return;
    if (normalizeLeagueKey(p.league || "") !== normalizeLeagueKey(league || "")) return;
    addTs(safeParseDate(p.eventDate));
  });
  addTs(Date.now());
  return [...keys].filter(Boolean).slice(0, 5);
}
// origin: BB-SECTION-0014-I
async function bbLiveFetchJson(url, signal, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 8000);
  if (signal) { try { signal.addEventListener("abort", () => ctrl.abort(), { once: true }); } catch (_e) {} }
  try {
    const res = await fetch(url + (url.includes("?") ? "&" : "?") + "_=" + Date.now(), { cache: "no-store", signal: ctrl.signal });
    if (res.ok) return await res.json();
  } catch (_e) {
    return await proxyFetch(url, 6000).catch(() => null);
  } finally {
    clearTimeout(timer);
  }
  return null;
}
// origin: BB-SECTION-0014-I
async function bbLiveFetchEspnEvents(base, league, eventIds, signal) {
  const found = new Map();
  const urls = [bbEspnScoreboardUrl(base, "", league)].concat(
    bbLiveEspnDateKeys(league, eventIds).map((k) => bbEspnScoreboardUrl(base, k, league))
  );
  const boards = await Promise.all(urls.map((u) => bbLiveFetchJson(u, signal, 8000).catch(() => null)));
  boards.forEach((data) => {
    ((data && data.events) || []).forEach((ev) => {
      const id = String((ev && ev.id) || "");
      if (id && eventIds.has(id) && !found.has(id)) found.set(id, ev);
    });
  });
  const missing = [...eventIds].filter((id) => /^\d+$/.test(String(id)) && !found.has(String(id)));
  await Promise.all(missing.map(async (id) => {
    const d = await bbLiveFetchJson(base + "/summary?event=" + encodeURIComponent(id), signal, 8000).catch(() => null);
    const comp = d && d.header && d.header.competitions && d.header.competitions[0];
    if (comp && comp.status) found.set(String(id), { id: String(id), competitions: [comp] });
  }));
  return [...found.values()];
}
// origin: BB-SECTION-0015-C
function getTrackedLeagueApiBase(league) {
  const l = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim());
  if (l === "euroleague" || l === "eurocup") return "";
  if (l === "korea_kbl") return "";
  const slug = getEspnLeagueSlug(l);
  return slug ? "https://site.api.espn.com/apis/site/v2/sports/basketball/" + slug : "";
}
// origin: BB-SECTION-0017-B
function getLeagueBase(league) {
  const slug = getEspnLeagueSlug(league);
  if (!slug) return "";
  return "https://site.api.espn.com/apis/site/v2/sports/basketball/" + slug;
}
// BB-SECTION-0045 END | NAME=EXTERNAL FETCH CORE NETWORK TRANSPORT AND SHARED FETCH HELPERS
// BB-SECTION-0017-C START | NAME=TEAM SEARCH SCHEDULE WORKER AND PRIMARY HISTORY FETCHING
/* BB-FUNCTION-INVENTORY START | OWNER=BB-SECTION-0017-C | COUNT=67 */
/* F1642 | fetchLeagueTeamCatalog | BB-SECTION-0017-C | lines 039975-040049 | function declaration | role=fetcher; async | inputs=(league) | output=7 value return(s); 7 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=normalizeLeagueKey, get, cacheSet, getLeagueBase */
/* F1643 | highlight | BB-SECTION-0017-C | lines 040050-040064 | function declaration | role=utility | inputs=(name, query) | output=3 value return(s); 3 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=safeText */
/* F1644 | closeDrop | BB-SECTION-0017-C | lines 040065-040072 | function declaration | role=utility | inputs=(dropId) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 15 static name-based call reference(s) | dependencies=none statically matched */
/* F1645 | cancelDropClose | BB-SECTION-0017-C | lines 040074-040086 | function declaration | role=utility | inputs=(dropId) | output=no value returned; 1 bare return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1646 | selectTeam | BB-SECTION-0017-C | lines 040087-040095 | function declaration | role=utility | inputs=(side, name, id) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 1 static name-based call reference(s) | dependencies=closeDrop, validateFetchSection */
/* F1647 | lookupTeamId | BB-SECTION-0017-C | lines 040096-040138 | function declaration | role=utility | inputs=(name, leagueHint) | output=8 value return(s); 8 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=normalizeTeamName, normalizeLeagueKey */
/* F1648 | onTeamInput | BB-SECTION-0017-C | lines 040139-040200 | function declaration | role=event handler; async | inputs=(side) | output=no value returned; 4 bare return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=normalizeTeamName, clearAutoFill, setStatusText, setFetchAuditIssues, resetResultsTable, validateFetchSection, closeDrop, plus 3 more */
/* F1649 | makeSectionsCollapsible | BB-SECTION-0017-C | lines 040233-040271 | function declaration | role=utility | inputs=(none) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1650 | validateTeamId | BB-SECTION-0017-C | lines 040272-040279 | function declaration | role=utility | inputs=(id, league) | output=5 value return(s); 5 return statement(s) | called=YES, 7 static name-based call reference(s) | dependencies=normalizeLeagueKey */
/* F1651 | searchTeamFromAPI | BB-SECTION-0017-C | lines 040280-040330 | function declaration | role=fetcher; async | inputs=(base, name, league) | output=7 value return(s); 7 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=normalizeTeamName, proxyFetch, get, set, values, validateTeamId, logDebug, plus 3 more */
/* F1652 | scoreName | BB-SECTION-0017-C | lines 040312-040319 | arrow function | role=calculation | inputs=(candidate) | output=5 value return(s); 5 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=normalizeTeamName, bbStrictTeamNameMatch, bbSportyNameScore2 */
/* F1653 | bbClassifyInjuryStatus | BB-SECTION-0017-C | lines 040331-040350 | function declaration | role=calculation | inputs=(inj) | output=4 value return(s); 4 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=push, norm, find */
/* F1654 | norm | BB-SECTION-0017-C | lines 065603-065603 | arrow function | role=utility | inputs=(s) | output=implicit expression value | called=YES, 49 static name-based call reference(s) | dependencies=none statically matched */
/* F1655 | fetchInjuryMeta | BB-SECTION-0017-C | lines 040351-040511 | function declaration | role=fetcher; async | inputs=(base, teamId, teamAvgScored, league) | output=3 value return(s); 3 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=proxyFetch, push, bbStrictFinite, bbClassifyInjuryStatus, clampNumber, getParam, normalizeLeagueKey, plus 1 more */
/* F1656 | stripOTFromScores | BB-SECTION-0017-C | lines 040512-040539 | function declaration | role=calculation | inputs=(scoreA, scoreB, linesA, linesB, regulationPeriods, context) | output=4 value return(s); 4 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=readVal, bbStrictFinite */
/* F1657 | fetchNbaSummerGameRefsViaScoreboard | BB-SECTION-0017-C | lines 040540-040610 | function declaration | role=fetcher; async | inputs=(base, teamId) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=_scanYear */
/* F1658 | _scanYear | BB-SECTION-0017-C | lines 040572-040630 | arrow function | role=utility; async | inputs=(year) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=push, getDateKeyLocal */
/* F1659 | ps | BB-SECTION-0017-C | lines 040614-040617 | arrow function | role=utility | inputs=(s) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=bbStrictFinite */
/* F1660 | isGameOnOrAfter2022 | BB-SECTION-0017-C | lines 040612-040615 | function declaration | role=utility | inputs=(dateLike) | output=1 value return(s); 1 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=bbParseEventTimeMs */
/* F1661 | bbSchedWhy | BB-SECTION-0017-C | lines 040616-040623 | function declaration | role=utility | inputs=(ids) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=join */
/* F1662 | bbPickCompleteLast5 | BB-SECTION-0017-C | lines 040624-040637 | function declaration | role=utility | inputs=(list, tests) | output=2 value return(s); 2 return statement(s) | called=NO direct name-based call found; may be callback/export/event/property | dependencies=unique */
/* F1663 | keyOf | BB-SECTION-0017-C | lines 040655-040655 | function expression | role=utility | inputs=(r) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1664 | unique | BB-SECTION-0017-C | lines 040656-040656 | function expression | role=utility | inputs=(rows) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1665 | bbSelectNcaaSeasonPool | BB-SECTION-0017-C | lines 040638-040655 | function declaration | role=utility | inputs=(events, leagueKey, seasonType) | output=4 value return(s); 4 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=normalizeLeagueKey, bbCoerceSeasonType */
/* F1666 | bbEspnCompetitionIdentity | BB-SECTION-0017-C | lines 040656-040668 | function declaration | role=utility | inputs=(ev, comp, leagueKey, scheduleMeta) | output=3 value return(s); 3 return statement(s) | called=YES, 5 static name-based call reference(s) | dependencies=getEspnLeagueSlug */
/* F1667 | bbPrimeFromWorker | BB-SECTION-0017-C | lines 040672-040770 | function declaration | role=orchestration; async | inputs=(espnBase, league, teamAId, teamBId) | output=8 value return(s); 8 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=resolvePredictionAsOf, normalizeLeagueKey, getLeagueFetchRulesForLeague, bbPackGet, bbPackFetchPair, fetch, getCurrentSeasonYear, plus 5 more */
/* F1668 | usableIds | BB-SECTION-0017-C | lines 040735-040738 | function expression | role=utility | inputs=(list) | output=1 value return(s); 1 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1669 | bbWorkerCaps | BB-SECTION-0017-C | lines 040777-040786 | function declaration | role=orchestration | inputs=(none) | output=2 value return(s); 2 return statement(s) | called=YES, 7 static name-based call reference(s) | dependencies=now, bbProbeWorker */
/* F1670 | bbProbeWorker | BB-SECTION-0017-C | lines 040787-040798 | function declaration | role=calculation; async | inputs=(none) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=fetch */
/* F1671 | bbWorkerReady | BB-SECTION-0017-C | lines 040799-040803 | function declaration | role=orchestration; async | inputs=(none) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbWorkerCaps */
/* F1672 | bbNetKey | BB-SECTION-0017-C | lines 040807-040811 | function declaration | role=utility | inputs=(u) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1673 | bbNetPut | BB-SECTION-0017-C | lines 040812-040818 | function declaration | role=utility | inputs=(u, d, expAt) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=bbNetKey, set, next */
/* F1674 | bbPackNetGet | BB-SECTION-0017-C | lines 040819-040829 | function declaration | role=utility | inputs=(url) | output=6 value return(s); 6 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbNetKey, get, now, resolvePredictionAsOf */
/* F1675 | bbPairKey | BB-SECTION-0017-C | lines 040832-040832 | function declaration | role=utility | inputs=(lk, a, b) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1676 | bbPackIngest | BB-SECTION-0017-C | lines 040833-040862 | function declaration | role=utility | inputs=(lk, j) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=now */
/* F1677 | hyd | BB-SECTION-0017-C | lines 040872-040872 | function expression | role=utility | inputs=(m) | output=no value returned; 1 bare return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1678 | bbPackGet | BB-SECTION-0017-C | lines 040863-040866 | function declaration | role=utility | inputs=(lk, a, b) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=get, bbPairKey, now */
/* F1679 | bbPackFetchPair | BB-SECTION-0017-C | lines 040867-040882 | function declaration | role=fetcher; async | inputs=(lk, a, b) | output=5 value return(s); 5 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbWorkerCaps, fetch, bbPackIngest, bbPackGet */
/* F1680 | bbSlateCollect | BB-SECTION-0017-C | lines 040884-040893 | function declaration | role=utility | inputs=(sel) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=call */
/* F1681 | bbSlateEligible | BB-SECTION-0017-C | lines 040894-040900 | function declaration | role=utility | inputs=(league) | output=4 value return(s); 4 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=normalizeLeagueKey, isEspnAutoFetchLeague, resolvePredictionAsOf */
/* F1682 | bbSlateFetch | BB-SECTION-0017-C | lines 040901-040929 | function declaration | role=fetcher; async | inputs=(lk, fx, single) | output=no value returned; 2 bare return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=fetch, bbPackIngest */
/* F1683 | bbPreloadSlate | BB-SECTION-0017-C | lines 040930-040943 | function declaration | role=utility; async | inputs=(league, sel) | output=no value returned; 4 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbSlateEligible, bbSlateCollect, bbWorkerReady, bbSlateFetch, bbSlateTimer */
/* F1684 | bbPackTouch | BB-SECTION-0017-C | lines 040944-040955 | function declaration | role=event handler | inputs=(opt) | output=no value returned; 3 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbSlateEligible, bbWorkerCaps, get, now, bbSlateFetch */
/* F1685 | bbSportyWarm | BB-SECTION-0017-C | lines 040957-040976 | function declaration | role=fetcher; async | inputs=(ids) | output=no value returned; 2 bare return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=all, run */
/* F1686 | run | BB-SECTION-0017-C | lines 040992-041002 | function expression | role=orchestration; async | inputs=(none) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 13 static name-based call reference(s) | dependencies=now, bbSportyJson */
/* F1687 | bbSlateSporty | BB-SECTION-0017-C | lines 040977-040987 | function declaration | role=fetcher | inputs=(league, sel) | output=no value returned; 1 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=normalizeLeagueKey, call, bbSportyWarm, bbSlateTimer */
/* F1688 | bbSlateTimer | BB-SECTION-0017-C | lines 040988-041001 | function declaration | role=utility | inputs=(none) | output=no value returned; 1 bare return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1689 | bbWorkerCacheOn | BB-SECTION-0017-C | lines 041003-041009 | function declaration | role=storage | inputs=(none) | output=3 value return(s); 3 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=now, bbWorkerCaps */
/* F1690 | window.bbWorkerStatus | BB-SECTION-0017-C | lines 041039-041041 | assigned function expression | role=calculation | inputs=(none) | output=1 value return(s); 1 return statement(s) | called=NO direct name-based call found; may be callback/export/event/property | dependencies=none statically matched */
/* F1691 | fetchScheduleCore | BB-SECTION-0017-C | lines 041013-041727 | function declaration | role=fetcher; async | inputs=(base, teamId, leagueKey, requiredVenue, allowFallback) | output=6 value return(s); 6 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=engineDebug, getLeagueFetchRulesForLeague, getLeagueRegulationPeriods, getCurrentSeasonYear, normalizeLeagueKey, fetchNbaSummerGameRefsViaScoreboard, now, plus 11 more */
/* F1692 | ps | BB-SECTION-0017-C | lines 041112-041115 | arrow function | role=utility | inputs=(s) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=bbStrictFinite */
/* F1693 | _validRequiredLines | BB-SECTION-0017-C | lines 041245-041254 | arrow function | role=utility | inputs=(c) | output=3 value return(s); 3 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1694 | _validFtGame | BB-SECTION-0017-C | lines 041451-041452 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=YES, 4 static name-based call reference(s) | dependencies=none statically matched */
/* F1695 | _hasH1Game | BB-SECTION-0017-C | lines 041453-041454 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=YES, 4 static name-based call reference(s) | dependencies=_validFtGame */
/* F1696 | _hasQGame | BB-SECTION-0017-C | lines 041455-041460 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=YES, 4 static name-based call reference(s) | dependencies=none statically matched */
/* F1697 | _isCompleteGame | BB-SECTION-0017-C | lines 041461-041461 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=YES, 2 static name-based call reference(s) | dependencies=_validFtGame */
/* F1698 | _historyTargetReached | BB-SECTION-0017-C | lines 041468-041469 | arrow function | role=fetcher | inputs=(none) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1699 | _inSeason | BB-SECTION-0017-C | lines 041524-041524 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1700 | bbPurgeH2HCaches | BB-SECTION-0017-C | lines 041729-041736 | function declaration | role=storage | inputs=(base, teamAId) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1701 | bbFetchH2HWithRetry | BB-SECTION-0017-C | lines 041739-041759 | function declaration | role=fetcher; async | inputs=(base, teamAId, teamBId, leagueKey) | output=4 value return(s); 4 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=fetchH2HCore, logDebug, bbPurgeH2HCaches */
/* F1702 | bbEnsureH2HLoaded | BB-SECTION-0017-C | lines 041762-041788 | function declaration | role=utility; async | inputs=(none) | output=10 value return(s); 10 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=val, normalizeLeagueKey, isIncrowdEuroAutoFetchLeague, isKblAutoFetchLeague, isSportradarAutoFetchLeague, getEspnLeagueSlug, bbPurgeH2HCaches, plus 3 more */
/* F1703 | val | BB-SECTION-0017-C | lines 041793-041793 | arrow function | role=utility | inputs=(id) | output=implicit expression value | called=YES, 9 static name-based call reference(s) | dependencies=none statically matched */
/* F1704 | isTeamA | BB-SECTION-0017-C | lines 041810-041810 | object function property | role=utility | inputs=(id) | output=implicit expression value | called=YES, 7 static name-based call reference(s) | dependencies=normalizeId */
/* F1705 | isStillValid | BB-SECTION-0017-C | lines 041811-041811 | object function property | role=utility | inputs=(none) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1706 | fetchH2HCore | BB-SECTION-0017-C | lines 041789-042023 | function declaration | role=fetcher; async | inputs=(base, teamAId, teamBId, leagueKey) | output=4 value return(s); 4 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=engineDebug, getLeagueFetchRulesForLeague, getLeagueRegulationPeriods, getCurrentSeasonYear, getParam, getCurrentCompetitionIdentity, now, plus 9 more */
/* F1707 | _h2hAbortedNow | BB-SECTION-0017-C | lines 041853-041853 | arrow function | role=utility | inputs=(none) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1708 | _h2hFlag | BB-SECTION-0017-C | lines 041854-041860 | arrow function | role=utility | inputs=(arr) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* BB-FUNCTION-INVENTORY END | OWNER=BB-SECTION-0017-C */
async function fetchLeagueTeamCatalog(league) {
  const lk = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim());
  if (lk === "korea_kbl" && typeof fetchKblTeams === "function") {
    if (_teamCatalogCache.has(league)) return _teamCatalogCache.get(league);
    const promise = (async () => {
      const clubs = await fetchKblTeams();
      return (clubs || [])
        .filter((c) => c && c.code && c.name)
        .map((c) => ({ id: String(c.code), name: String(c.name) }))
        .sort((a, b) => a.name.localeCompare(b.name));
    })().catch((err) => {
      _teamCatalogCache.delete(league);
      logDebug("fetchLeagueTeamCatalog kbl failed", err);
      return [];
    });
    cacheSet(_teamCatalogCache, league, promise);
    return promise;
  }
  if (
    (lk === "euroleague" || lk === "eurocup") &&
    typeof fetchEuroleagueClubs === "function"
  ) {
    if (_teamCatalogCache.has(league)) return _teamCatalogCache.get(league);
    const promise = (async () => {
      const seasons =
        typeof getEuroleagueSeasonCodes === "function"
          ? getEuroleagueSeasonCodes(lk)
          : {
              primary: (lk === "eurocup" ? "U" : "E") + new Date().getFullYear(),
              competition: lk === "eurocup" ? "U" : "E",
            };
      const clubs = await fetchEuroleagueClubs(seasons.primary, seasons.competition);
      return (clubs || [])
        .filter((c) => c && c.code && c.name)
        .map((c) => ({ id: String(c.code), name: String(c.name) }))
        .sort((a, b) => a.name.localeCompare(b.name));
    })().catch((err) => {
      _teamCatalogCache.delete(league);
      logDebug("fetchLeagueTeamCatalog incrowd-euro failed", err);
      return [];
    });
    cacheSet(_teamCatalogCache, league, promise);
    return promise;
  }
  const base = getLeagueBase(league);
  if (!base) return [];
  if (_teamCatalogCache.has(league)) return _teamCatalogCache.get(league);
  const promise = (async () => {
    const data = await proxyFetch(base + "/teams?limit=500");
    const leagues = data?.sports?.[0]?.leagues || [];
    let teams = [];
    for (const lg of leagues) teams = teams.concat(lg?.teams || []);
    if (!teams.length) teams = data?.teams || [];
    const seen = new Set();
    const out = [];
    for (const item of teams) {
      const t = item.team || item;
      const id = String(t?.id || "");
      const name = t?.displayName || t?.shortDisplayName || t?.name || "";
      if (!id || !name) continue;
      const key = id + "::" + normalizeTeamName(name);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ id, name });
    }
    out.sort((a, b) => a.name.localeCompare(b.name));
    return out;
  })().catch((err) => {
    _teamCatalogCache.delete(league);
    logDebug("fetchLeagueTeamCatalog failed", err);
    return [];
  });
  cacheSet(_teamCatalogCache, league, promise);
  return promise;
}
function highlight(name, query) {
  const rawQ = String(query || "").trim();
  if (!rawQ) return safeText(name);
  const originalLower = String(name || "").toLowerCase();
  const queryLower = rawQ.toLowerCase();
  const rawIndex = originalLower.indexOf(queryLower);
  if (rawIndex === -1) return safeText(name);
  return (
    safeText(name.slice(0, rawIndex)) +
    "<strong>" +
    safeText(name.slice(rawIndex, rawIndex + rawQ.length)) +
    "</strong>" +
    safeText(name.slice(rawIndex + rawQ.length))
  );
}
function closeDrop(dropId) {
  const drop = document.getElementById(dropId);
  if (drop) {
    drop.style.display = "none";
    drop.innerHTML = "";
  }
  if (activeDropTeam === (dropId === "dropA" ? "A" : "B")) activeDropTeam = null;
}
const _dropCloseTimers = { dropA: null, dropB: null };
function cancelDropClose(dropId = null) {
  if (dropId) {
    if (_dropCloseTimers.hasOwnProperty(dropId)) {
      clearTimeout(_dropCloseTimers[dropId]);
      _dropCloseTimers[dropId] = null;
    }
    return;
  }
  Object.keys(_dropCloseTimers).forEach((key) => {
    clearTimeout(_dropCloseTimers[key]);
    _dropCloseTimers[key] = null;
  });
}
function selectTeam(side, name, id) {
  const inputId = side === "A" ? "teamAName" : "teamBName";
  const dropId = side === "A" ? "dropA" : "dropB";
  document.getElementById(inputId).value = name;
  selectedTeamIds[side] = id || null;
  closeDrop(dropId);
  activeDropTeam = null;
  validateFetchSection();
}
function lookupTeamId(name, leagueHint) {
  const n = normalizeTeamName(name);
  if (leagueHint === "nba") {
    if (NBA_TEAM_MAP[n] !== undefined) return NBA_TEAM_MAP[n];
    let bestKey = null,
      bestLen = 0;
    for (const key of Object.keys(NBA_TEAM_MAP)) {
      if (n.includes(key) && key.length > bestLen) {
        bestKey = key;
        bestLen = key.length;
      }
    }
    if (bestKey) return NBA_TEAM_MAP[bestKey];
    if (n.length >= 3) {
      bestKey = null;
      bestLen = 0;
      for (const key of Object.keys(NBA_TEAM_MAP)) {
        if (key.includes(n) && key.length > bestLen) {
          bestKey = key;
          bestLen = key.length;
        }
      }
      if (bestKey) return NBA_TEAM_MAP[bestKey];
    }
  }
  if (leagueHint === "wnba" || leagueHint === "wnba_pre") {
    if (WNBA_TEAM_MAP[n] !== undefined) return WNBA_TEAM_MAP[n];
    let bestKey = null,
      bestLen = 0;
    for (const key of Object.keys(WNBA_TEAM_MAP)) {
      if (n.includes(key) && key.length > bestLen) {
        bestKey = key;
        bestLen = key.length;
      }
    }
    if (bestKey) return WNBA_TEAM_MAP[bestKey];
  }
  if (normalizeLeagueKey(leagueHint) === "ncaa") {
    if (NCAA_TEAM_MAP[n] !== undefined) return NCAA_TEAM_MAP[n];
    return null;
  }
  return null;
}
async function onTeamInput(side) {
  const inputId = side === "A" ? "teamAName" : "teamBName";
  const dropId = side === "A" ? "dropA" : "dropB";
  const input = document.getElementById(inputId);
  const drop = document.getElementById(dropId);
  const val = input.value.trim();
  const league = document.getElementById("leagueSelect").value;
  const normVal = normalizeTeamName(val);
  if (normVal !== g_lastFetchedTeams[side]) {
    if (g_lastFetchedTeams[side]) {
      clearAutoFill(side);
    }   else {
      setStatusText("", "");
      setFetchAuditIssues([]);
      resetResultsTable();
    }
  }
  selectedTeamIds[side] = null;
  validateFetchSection();
  if (!val) {
    closeDrop(dropId);
    return;
  }
  if (!(typeof isAutoFetchLeague === "function" ? isAutoFetchLeague(league) : isEspnAutoFetchLeague(league))) {
    closeDrop(dropId);
    return;
  }
  if (g_teamSearchControllers[side]) {
    g_teamSearchControllers[side].abort();
  }
  g_teamSearchControllers[side] = new AbortController();
  const currentSignal = g_teamSearchControllers[side].signal;
  try {
    const teams = await fetchLeagueTeamCatalog(league);
    if (currentSignal.aborted) return;
    const matches = teams.filter((t) => normalizeTeamName(t.name).includes(normVal)).slice(0, 20);
    if (!matches.length) {
      closeDrop(dropId);
      return;
    }
    drop.innerHTML = "";
    const group = document.createElement("div");
    group.className = "group-label";
    group.textContent = league.toUpperCase();
    drop.appendChild(group);
    matches.forEach((team) => {
      const div = document.createElement("div");
      div.dataset.id = team.id;
      div.dataset.name = team.name;
      div.innerHTML = highlight(team.name, val);
      div.addEventListener("mousedown", () => selectTeam(side, team.name, team.id));
      drop.appendChild(div);
    });
    drop.style.display = "block";
    activeDropTeam = side;
    validateFetchSection();
  } catch (err) {
    if (!currentSignal.aborted) {
      console.error("[BB Engine] Autocomplete fetch failed", err);
    }
  }
}
document.addEventListener("click", (e) => {
  if (!e.target.closest(".autocomplete-wrap")) {
    closeDrop("dropA");
    closeDrop("dropB");
  }
});
document.addEventListener("keydown", (e) => {
  if (!activeDropTeam) return;
  const dropId = activeDropTeam === "A" ? "dropA" : "dropB";
  const drop = document.getElementById(dropId);
  const items = [...drop.querySelectorAll("div:not(.group-label)")];
  if (!items.length) return;
  const current = drop.querySelector(".active");
  const idx = items.indexOf(current);
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (current) current.classList.remove("active");
    items[Math.min(idx + 1, items.length - 1)].classList.add("active");
  }   else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (current) current.classList.remove("active");
    items[Math.max(idx - 1, 0)].classList.add("active");
  }   else if (e.key === "Enter") {
    if (current) {
      e.preventDefault();
      current.dispatchEvent(new MouseEvent("mousedown"));
    }
  }   else if (e.key === "Escape") {
    closeDrop(dropId);
    activeDropTeam = null;
  }
});
function makeSectionsCollapsible() {
  document.querySelectorAll(".section").forEach((section) => {
    if (section.dataset.collapsibleReady === "1") return;
    const heading = section.querySelector("h3");
    if (!heading) return;
    section.dataset.collapsibleReady = "1";
    const titleHTML = heading.innerHTML;
    const body = document.createElement("div");
    body.className = "section-body";
    const children = [...section.childNodes];
    children.forEach((node) => {
      if (node !== heading) body.appendChild(node);
    });
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "section-toggle";
    const titleSpan = document.createElement("span");
    titleSpan.className = "toggle-title";
    titleSpan.innerHTML = titleHTML;
    const iconSpan = document.createElement("span");
    iconSpan.className = "toggle-icon";
    iconSpan.innerHTML = "&#9662;";
    btn.appendChild(titleSpan);
    btn.appendChild(iconSpan);
    btn.addEventListener("click", (ev) => {
      const ae = document.activeElement;
      if (ae && section.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) {
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      section.classList.toggle("collapsed");
    });
    section.innerHTML = "";
    section.appendChild(btn);
    section.appendChild(body);
    section.classList.add("collapsed");
  });
}
function validateTeamId(id, league) {
  if (!id) return false;
  const n = parseInt(id, 10);
  if (isNaN(n)) return false;
  if ((typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league).toLowerCase().trim()) === "nba") return n >= 1 && n <= 30;
  if ((typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league).toLowerCase().trim()) === "ncaa") return n >= 2;
  return n > 0;
}
async function searchTeamFromAPI(base, name, league) {
  const n = normalizeTeamName(name);
  if (!n || n === "undefined" || n === "null" || !base || String(base).includes("/undefined")) return null;
  const scoreName = (candidate) => {
    if (!candidate) return 0;
    const normalized = normalizeTeamName(candidate);
    if (!normalized) return 0;
    if (normalized === n) return 1;
    if (typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(name, candidate)) return Math.max(0.92, bbSportyNameScore2(name, candidate));
    return 0;  /* score-only similarity is never identity (Michigan vs Michigan State) */
  };
  try {
    const data = await proxyFetch(base + "/teams?limit=500");
    const leagues = data?.sports?.[0]?.leagues || [];
    let teams = [];
    for (const l of leagues) teams = teams.concat(l?.teams || []);
    if (!teams.length) teams = data?.teams || [];
    const byId = new Map();
    for (const t of teams) {
      const team = t.team || t; if (team.id == null) continue;
      const id = String(team.id);
      const item = byId.get(id) || { id, names: new Set() };
      [team.displayName, team.shortDisplayName, team.name, team.nickname, team.location].filter(Boolean).forEach((x) => item.names.add(String(x)));
      byId.set(id, item);
    }
    const exact = Array.from(byId.values()).filter((x) => Array.from(x.names).some((nm) => normalizeTeamName(nm) === n));
    if (exact.length === 1 && validateTeamId(exact[0].id, league)) return exact[0].id;
    if (exact.length > 1) return null;
    const ranked = Array.from(byId.values()).map((x) => ({ id: x.id, score: Math.max(0, ...Array.from(x.names).map(scoreName)) })).sort((a,b) => b.score-a.score);
    if (ranked.length && ranked[0].score >= 0.92 && (!ranked[1] || ranked[0].score - ranked[1].score >= 0.12) && validateTeamId(ranked[0].id, league)) return ranked[0].id;
  } catch (e) { logDebug("searchTeamFromAPI teams failed", e); }
  try {
    const catalog = await fetchLeagueTeamCatalog(league);
    const catalogMap = new Map((catalog || []).map((t) => [String(t.id), String(t.name || "")]));
    if (!catalogMap.size) return null;
    const data = await proxyFetch("https://site.api.espn.com/apis/common/v3/search?query=" + encodeURIComponent(name) + "&limit=10&type=team&sport=basketball");
    const ranked = [];
    for (const r of data?.items || data?.results || []) {
      const uid = r?.uid || r?.team?.uid || "";
      const mUid = String(uid).match(/t:(\d+)/);
      const id = mUid ? mUid[1] : (r?.id || r?.team?.id ? String(r?.id || r?.team?.id) : null);
      if (!id || !catalogMap.has(String(id))) continue;
      const resultName = r?.displayName || r?.team?.displayName || r?.name || "";
      const sc = Math.max(scoreName(resultName), scoreName(catalogMap.get(String(id))));
      ranked.push({ id: String(id), score: sc });
    }
    const byId = new Map(); ranked.forEach((x) => byId.set(x.id, Math.max(x.score, byId.get(x.id) || 0)));
    const sorted = Array.from(byId, ([id, score]) => ({id, score})).sort((a,b) => b.score-a.score);
    return sorted.length && sorted[0].score >= 0.92 && (!sorted[1] || sorted[0].score - sorted[1].score >= 0.12) && validateTeamId(sorted[0].id, league) ? sorted[0].id : null;
  } catch (e) { logDebug("searchTeamFromAPI common failed", e); return null; }
}
function bbClassifyInjuryStatus(inj) {
  const cands = [];
  if (inj && typeof inj.status === "string") cands.push(inj.status);
  else if (inj && inj.status && typeof inj.status === "object") cands.push(inj.status.name, inj.status.description, inj.status.type);
  if (inj && inj.type && typeof inj.type === "object") cands.push(inj.type.description, inj.type.name);
  else if (inj && typeof inj.type === "string") cands.push(inj.type);
  const norm = (s) => String(s == null ? "" : s).toLowerCase().replace(/^injury[_\s-]*status[_\s-]*/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  const OUT = new Set(["out", "out for season", "out indefinitely", "injured reserve", "ir", "suspension", "suspended",
    "not with team", "inactive", "pregnancy", "maternity", "maternity leave"]);
  const AWAY = new Set(["national team", "national team duty", "fiba", "world cup", "international duty"]);
  const DTD = new Set(["questionable", "doubtful", "day to day", "daytoday"]);
  for (const c of cands) {
    const s = norm(c);
    if (!s) continue;
    if (OUT.has(s)) return { isOut: true, isDTD: false, away: false, label: s };
    if (AWAY.has(s)) return { isOut: true, isDTD: false, away: true, label: s };
    if (DTD.has(s)) return { isOut: false, isDTD: true, away: false, label: s };
  }
  return { isOut: false, isDTD: false, away: false, label: norm(cands.find((c) => norm(c)) || "") };
}
async function fetchInjuryMeta(base, teamId, teamAvgScored, league) {
  const result = {
    scoringMult: 1,
    notes: [],
    outCount: 0,
    dtdCount: 0,
    unknownImpactCount: 0,
    hasUnknownImpact: false,
    highUncertainty: false,
    countsConfirmed: false,
  };
  try {
    const data = await proxyFetch(`${base}/teams/${teamId}/injuries`).catch(() => null);
    if (data == null) {
      result.scoringMult = 1;
      result.fetchFailed = true;
      result.highUncertainty = true;
      result.minutesUnknownDTD = true;
      result.countsConfirmed = false;
      result.notes.push({ type: "meta", text: "Injury fetch failed — availability unknown; no offense haircut applied; grade is not capped" });
      return result;
    }
    const items = data?.injuries || data?.items || [];
    if (!items.length) {
      result.scoringMult = 1;
      result.confirmedNone = true;
      result.emptyFeed = true;
      result.fetchFailed = false;
      result.highUncertainty = true;
      result.countsConfirmed = true;
      result.notes.push({
        type: "meta",
        text: "Injury feed empty — no absences listed; no offense haircut applied; grade is not capped, confirm roster",
      });
      return result;
    }
    const avgPPG = bbStrictFinite(teamAvgScored) && Number(teamAvgScored) > 0 ? Number(teamAvgScored) : NaN;
    let totalReduction = 0;
    for (const inj of items) {
      const _cls = bbClassifyInjuryStatus(inj);
      const isOut = _cls.isOut;
      const isDTD = _cls.isDTD;
      if (!isOut && !isDTD) continue;
      const athlete = inj?.athlete || inj?.person || {};
      const playerName = athlete?.displayName || athlete?.fullName || "Unknown";
      const tag = isOut ? "OUT" : "DTD";
      if (isOut) result.outCount++;
      if (isDTD) result.dtdCount++;
      let ppg = 0;
      for (const cat of athlete?.statistics?.splits?.categories || []) {
        for (const stat of cat.stats || []) {
          if (stat.name === "avgPoints" || stat.abbreviation === "PPG") {
            ppg = parseFloat(stat.value) || 0;
          }
        }
      }
      if (ppg <= 0 || !Number.isFinite(avgPPG)) {
        result.unknownImpactCount++;
        const _posAbbr = String(athlete?.position?.abbreviation || "").toUpperCase();
        const _posImpactMult =
          _posAbbr === "C"
            ? 1.3
            : _posAbbr === "PF" || _posAbbr === "F"
              ? 1.15
              : _posAbbr === "SF"
                ? 1.05
                : _posAbbr === "SG" || _posAbbr === "G"
                  ? 0.95
                  : _posAbbr === "PG"
                    ? 0.9
                    : 1.0;
        const unknownPenalty = (isOut ? 0.02 : 0.01) * _posImpactMult;
        totalReduction += unknownPenalty;
        if (isDTD) {
          result.minutesUnknownDTD = true;
          result.unknownMinutesNames = result.unknownMinutesNames || [];
          result.unknownMinutesNames.push(playerName);
        }
        result.notes.push({
          type: isOut ? "out" : "dtd",
          text: `${playerName} — ${tag} (impact unknown, ${_posAbbr || "pos?"}) → -${(unknownPenalty * 100).toFixed(1)}%`,
        });
        continue;
      }
      const share = ppg / avgPPG;
      let avgMinutes = 0;
      for (const cat of athlete?.statistics?.splits?.categories || []) {
        for (const stat of cat.stats || []) {
          if (
            stat.name === "avgMinutes" ||
            stat.name === "minutesPerGame" ||
            stat.abbreviation === "MPG"
          ) {
            avgMinutes = parseFloat(stat.value) || 0;
          }
        }
      }
      const minutesFactor = avgMinutes > 0 ? clampNumber(avgMinutes / 30, 0.5, 1.3) : 1.0;
      const _posAbbrKnown = String(athlete?.position?.abbreviation || "").toUpperCase();
      const _posKnownMult =
        _posAbbrKnown === "C"
          ? 1.2
          : _posAbbrKnown === "PF" || _posAbbrKnown === "F"
            ? 1.1
            : _posAbbrKnown === "SF"
              ? 1.05
              : _posAbbrKnown === "SG" || _posAbbrKnown === "G"
                ? 0.95
                : _posAbbrKnown === "PG"
                  ? 0.9
                  : 1.0;
      const impact = Math.min(
        (isOut ? share * 0.65 : share * 0.3) * minutesFactor * _posKnownMult,
        0.25,
      );
      totalReduction += impact;
      if (isDTD && !(avgMinutes > 0)) {
        result.minutesUnknownDTD = true;
        result.unknownMinutesNames = result.unknownMinutesNames || [];
        result.unknownMinutesNames.push(playerName);
      }
      result.notes.push({
        type: isOut ? "out" : "dtd",
        text: `${playerName} (${ppg.toFixed(1)} ppg, ${avgMinutes > 0 ? avgMinutes.toFixed(1) + " mpg" : "minutes unknown"}) — ${tag} → -${(impact * 100).toFixed(1)}% offense`,
      });
    }
    const _usageRedistributionBase = getParam("injuryUsageRedistribution", league, "ft") ?? 0.3;
    const _outPenalty = (result.outCount || 0) * 0.04;
    const _usageRedistribution = Math.max(0.05, _usageRedistributionBase - _outPenalty);
    const _netReduction = totalReduction * (1 - _usageRedistribution);
    const maxInjCap = normalizeLeagueKey(league) === "nba" ? 0.25 : 0.2;
    result.scoringMult = 1 - Math.min(_netReduction, maxInjCap);
    result.netReduction = Math.min(_netReduction, maxInjCap);
    result.hasUnknownImpact = result.unknownImpactCount > 0;
    result.countsConfirmed = true;
    result.scoringMult = Math.max(0.3, Math.min(1, result.scoringMult));
    result.highUncertainty =
      result.dtdCount >= 2 ||
      result.unknownImpactCount >= 2 ||
      (result.dtdCount >= 1 && result.hasUnknownImpact) ||
      result.outCount >= 3;
    if (result.hasUnknownImpact) {
      result.notes.push({
        type: "meta",
        text: "Injury caution: some player scoring data unavailable",
      });
    }
    if (result.highUncertainty) {
      result.notes.push({ type: "meta", text: "High injury uncertainty" });
    }
  } catch (e) {
    logDebug("fetchInjuryMeta failed", e);
    result.scoringMult = 1;
    result.fetchFailed = true;
    result.highUncertainty = true;
    result.minutesUnknownDTD = true;
    result.countsConfirmed = false;
    result.notes.push({ type: "meta", text: "Injury fetch error — availability unknown; no offense haircut applied; grade is not capped" });
  }
  return result;
}
function stripOTFromScores(scoreA, scoreB, linesA, linesB, regulationPeriods, context = {}) {
  if (context && context.purpose === "full_time") return { a: scoreA, b: scoreB, refused: true };
  let sA = scoreA,
    sB = scoreB;
  const la = Array.isArray(linesA) ? linesA : [];
  const lb = Array.isArray(linesB) ? linesB : [];
  const rp = Number(regulationPeriods);
  if (rp !== 2 && rp !== 4) return { a: scoreA, b: scoreB, refused: true };
  if (la.length > rp || lb.length > rp) {
    let regA = 0,
      regB = 0;
    let ok = true;
    for (let i = 0; i < rp; i++) {
      const va = i < la.length ? readVal(la[i]) : NaN;
      const vb = i < lb.length ? readVal(lb[i]) : NaN;
      if (!bbStrictFinite(va) || !bbStrictFinite(vb)) {
        ok = false;
        break;
      }
      regA += va;
      regB += vb;
    }
    if (ok && regA > 0 && regB > 0) {
      return { a: regA, b: regB, refused: false };
    }
  }
  return { a: sA, b: sB, refused: false };
}
async function fetchNbaSummerGameRefsViaScoreboard(base, teamId) {
  const tId = String(teamId);
  const _thisYear = new Date().getFullYear();
  const _scanYear = async (year) => {
  const startDate = new Date(year, 6, 1);
  const endDate = new Date(year, 6, 31);
  const dateKeys = [];
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    dateKeys.push(getDateKeyLocal(d));
  }
  const _summerBatchSize = 5;
  const payloads = [];
  for (let _sbi = 0; _sbi < dateKeys.length; _sbi += _summerBatchSize) {
    const _summerBatchKeys = dateKeys.slice(_sbi, _sbi + _summerBatchSize);
    const _summerBatchJobs = _summerBatchKeys.map((dateKey) => {
      const key = `${base}:sbscan:${dateKey}`;
      return _schedCache.has(key)
        ? _schedCache.get(key)
        : (() => {
            const p = proxyFetch(`${base}/scoreboard?dates=${dateKey}&limit=200`).catch((err) => {
              _schedCache.delete(key);
              return null;
            });
            cacheSet(_schedCache, key, p);
            return p;
          })();
    });
    const _summerBatchPayloads = await Promise.allSettled(_summerBatchJobs);
    payloads.push(..._summerBatchPayloads);
  }
  const refs = [];
  payloads.forEach((result) => {
    if (result.status !== "fulfilled" || !result.value) return;
    const events = result.value?.events || [];
    for (const ev of events) {
      if (!ev?.id) continue;
      const comp = ev?.competitions?.[0];
      if (!comp) continue;
      const done = !bbEspnNotPlayed(comp?.status) && !!(comp?.status?.type?.completed || comp?.status?.type?.name === "STATUS_FINAL" || comp?.status?.type?.state === "post");
      if (!done || (comp?.competitors || []).length < 2) continue;
      const competitors = comp.competitors;
      const mine = competitors.find((x) => matchesTeam(x, tId));
      const opp = mine ? competitors.find((x) => x !== mine) : null;
      if (!mine || !opp) continue;
      if (!bbEspnEventMatchesLeague(ev, comp, (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug("nba_summer") : "") || "")) continue;
      const ps = (s) => {
        const raw = s && typeof s === "object" ? (s.value ?? s.displayValue) : s;
        return bbStrictFinite(raw) && Number.isInteger(Number(raw)) ? Number(raw) : NaN;
      };
      refs.push({
        completed: true,  
        id: String(ev.id),
        date: ev.date || "",
        rawS: ps(mine?.score),
        rawA: ps(opp?.score),
        venue: mine?.homeAway || "",
        oppId: String(opp?.team?.id || ""),
      });
    }
  });
  return refs;
  };
  const allRefs = await _scanYear(_thisYear);
  if (new Set(allRefs.map((r) => r.id)).size < 5) {
    try {
      const _seenIds = new Set(allRefs.map((r) => r.id));
      (await _scanYear(_thisYear - 1)).forEach((r) => { if (!_seenIds.has(r.id)) { _seenIds.add(r.id); allRefs.push(r); } });
    } catch (_eSumPrev) {   }
  }
  return allRefs;
}
const BB_GAME_HISTORY_MIN_TS = new Date(2022, 0, 1).getTime();
function isGameOnOrAfter2022(dateLike) {
  const ts = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(dateLike) : NaN;
  return Number.isFinite(ts) && ts >= BB_GAME_HISTORY_MIN_TS;
}
function bbSchedWhy(ids){ var d=window.__bbSchedDiag||{}, parts=[];
  ids.forEach(function(id){ var x=d[String(id)]; if(!x) return;
    if(x.requests>0&&x.failed===x.requests) parts.push("team "+id+": all "+x.requests+" schedule request(s) failed ("+x.firstError+")");
    else if(x.failed>0) parts.push("team "+id+": "+x.failed+" of "+x.requests+" schedule request(s) failed ("+x.firstError+")");
    else if(x.eventsSeen===0) parts.push("team "+id+": ESPN returned an empty schedule");
    else if(x.notFinal===x.eventsSeen) parts.push("team "+id+": "+x.notFinal+" game(s) listed, none finished yet");
    else parts.push("team "+id+": "+x.eventsSeen+" game(s) listed, "+x.notFinal+" not finished"); });
  return parts.length?" ("+parts.join("; ")+")":""; }
function bbPickCompleteLast5(list, tests) {
  const src = Array.isArray(list) ? list : [];
  const keyOf = function (r) { if (!r || typeof r !== "object") return ""; const k = r.fixtureId != null ? r.fixtureId : (r.eventId != null ? r.eventId : r.id); return k == null ? "" : String(k).trim(); };
  const unique = function (rows) { const seen = new Set(), out = []; rows.forEach(function (r) { const k = keyOf(r); if (k) { if (seen.has(k)) return; seen.add(k); } out.push(r); }); return out; };
  const fns = Array.isArray(tests) && tests.length ? tests : [function () { return true; }];
  let best = [];
  for (let i = 0; i < fns.length; i++) {
    let c = [];
    try { c = unique(src.filter(fns[i])); } catch (_e) { c = []; }
    if (c.length >= 5) return c.slice(0, 5);
    if (c.length > best.length) best = c;
  }
  return best.slice(0, 5);
}
function bbSelectNcaaSeasonPool(events, leagueKey, seasonType) {
  const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : String(leagueKey || "").trim().toLowerCase();
  if (lk !== "ncaa" && lk !== "ncaaw") return { events: events, preferredCount: events.length, fallbackCount: 0, excludedPreseason: 0 };
  const scope = typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(seasonType) : (seasonType == null ? null : Number(seasonType));
  const compatible = (Array.isArray(events) ? events : []).filter((g) => {
    const st = typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(g && g.seasonType) : Number(g && g.seasonType);
    return st === 2 || st === 3;
  });
  const excludedPreseason = (Array.isArray(events) ? events : []).filter((g) => {
    const st = typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(g && g.seasonType) : Number(g && g.seasonType);
    return st === 1;
  }).length;
  if (scope === 1) return { events: [], preferredCount: 0, fallbackCount: 0, excludedPreseason };
  if (scope !== 2 && scope !== 3) return { events: compatible, preferredCount: compatible.length, fallbackCount: 0, excludedPreseason };
  const preferred = compatible.filter((g) => (typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(g.seasonType) : Number(g.seasonType)) === scope);
  const fallback = compatible.filter((g) => (typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(g.seasonType) : Number(g.seasonType)) !== scope);
  return { events: preferred.concat(fallback), preferredCount: preferred.length, fallbackCount: fallback.length, excludedPreseason };
}
function bbEspnCompetitionIdentity(ev, comp, leagueKey, scheduleMeta) {
  try {
    const slug = (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(leagueKey) : "") || String(leagueKey || "").toLowerCase().trim();
    if (!slug) return "";
    const leagueId = slug;  
    const seasonId = ev && ev.season && (ev.season.id || ev.season.year) || comp && comp.season && (comp.season.id || comp.season.year) || scheduleMeta && scheduleMeta.season || "";
    const stageRaw = ev && ev.seasonType && ev.seasonType.type != null ? ev.seasonType.type : ev && ev.season && ev.season.type != null ? ev.season.type : comp && comp.season && comp.season.type != null ? comp.season.type : scheduleMeta && scheduleMeta.stype;
    const stage = stageRaw == null || String(stageRaw).trim() === "" ? "unknown" : String(stageRaw).trim();
    const tournament = ev && (ev.tournament && (ev.tournament.id || ev.tournament.slug) || ev.competition && (ev.competition.id || ev.competition.slug));
    const tournamentPart = tournament != null && String(tournament).trim() !== "" ? "tournament:" + String(tournament) : "no-tournament";
    return "espn:" + String(leagueId) + ":competition:" + tournamentPart + ":stage:" + String(stage);
  } catch (_e) { return ""; }
}
/* BB-WORKER-CACHE (client): instant game history + H2H from the Worker (R2). Any problem -> returns false and the
   engine silently uses its normal live fetch. Team history primes only fetchScheduleCore (window.__bbPrimedSched);
   H2H primes only fetchH2HCore (window.__bbPrimedH2H). Per-game summaries are shared and always safe to prime. */
async function bbPrimeFromWorker(espnBase, league, teamAId, teamBId) {
  try {
    if (typeof WORKER_BASE_URL === "undefined" || !WORKER_BASE_URL) return false;
    try { if (typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null)) return false; } catch (_e0) {}
    const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
    const rules = typeof getLeagueFetchRulesForLeague === "function" ? getLeagueFetchRulesForLeague(lk) : null;
    if (!rules) return false;
    let j = null;
    /* PRELOADED PACK FIRST: the whole slate was pulled when the fixture list showed, so this is normally an in-memory hit
       (no network at all). Only if the pack is missing/expired does it ask for that one pair, then the old /bb/pair. */
    try {
      let _pk = (typeof bbPackGet === "function") ? bbPackGet(lk, teamAId, teamBId) : null;
      if (!_pk && typeof bbPackFetchPair === "function") _pk = await bbPackFetchPair(lk, teamAId, teamBId);
      if (_pk) j = _pk;
    } catch (_ePk) { j = null; }
    if (!j) {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 2000);
      try {
        const r = await fetch(WORKER_BASE_URL + "/bb/pair?league=" + encodeURIComponent(lk) + "&a=" + encodeURIComponent(teamAId) + "&b=" + encodeURIComponent(teamBId), { signal: ctrl.signal, cache: "no-store" });
        if (!r.ok) return false;
        j = await r.json();
      } finally { clearTimeout(tm); }
    }
    if (!j || !j.ok) return false;
    const season = getCurrentSeasonYear(lk), nSeasons = Math.max(2, Number(rules.recentSeasons) || 2);
    const types = (rules.scheduleTypes || []).map(String);
    const sums = [];
    let teamsOk = false, h2hOk = false;
    /* --- team history (last 5 overall + last 5 home + last 5 away) --- */
    if (j.fresh && j.a && j.b) {
      const map = {};
      let good = true;
      for (const b of [j.a, j.b]) {
        const usableIds = function (list) {
          return Array.from(new Set(Array.isArray(list) ? list.map(String) : []))
            .filter(function (id) { const g = b.games && b.games[id]; return !!(g && g.ev && g.sum); });
        };
        const historyCounts = { overall: usableIds(b.overall).length, home: usableIds(b.home).length, away: usableIds(b.away).length };
        if (historyCounts.overall < 5 || historyCounts.home < 5 || historyCounts.away < 5) {
          good = false;
          try { engineDebug("Worker schedule cache skipped: hidden five-game contract not met; using live schedule history", { teamId: b.teamId, historyCounts: historyCounts }); } catch (_workerDiag) {}
          break;
        }
        const ids = Array.from(new Set([].concat(b.overall || [], b.home || [], b.away || []).map(String)));
        const groups = {};
        let placed = 0;
        for (const id of ids) {
          const g = b.games && b.games[id];
          if (!g || !g.ev || !g.sum) { good = false; break; }
          (groups[g.s + ":" + g.t] = groups[g.s + ":" + g.t] || []).push(g.ev);
          sums.push([id, g.sum]);
        }
        if (!good) break;
        for (let i = 0; i < nSeasons; i++) for (const st of types) {
          const evs = groups[String(season - i) + ":" + st] || [];
          placed += evs.length;
          map[espnBase + ":sched:" + b.teamId + ":" + (season - i) + ":" + st] = { events: evs };
        }
        if (placed !== ids.length) { good = false; break; }   // season/type mismatch with the engine -> never serve partial history
      }
      if (good) { window.__bbPrimedSched = { exp: Date.now() + 30000, map: map }; teamsOk = true; }
    }
    /* --- head-to-head (last 5 meetings per season type since 2022) --- */
    try {
      const h = j.h2hReady && j.h2h;
      if (h && h.meetings && Number(h.curSeason) === Number(season)) {
        const ids = Object.keys(h.meetings), htypes = (h.types || []).map(String), first = Number(h.firstSeason) || 2022;
        const groups = {};
        let bad = false;
        ids.forEach(function (id) {
          const m = h.meetings[id];
          if (!m || !m.ev || !m.sum) { bad = true; return; }
          (groups[m.s + ":" + m.t] = groups[m.s + ":" + m.t] || []).push(m.ev);
          sums.push([id, m.sum]);
        });
        if (!bad) {
          let lookback = 4;
          try { const lb = getParam("h2hLookbackSeasons", lk, "ft"); if (lb != null && isFinite(lb)) lookback = Number(lb); } catch (_e2) {}
          const lowS = Math.min(season - lookback, first);
          const hmap = {};
          let placed = 0;
          [String(teamAId), String(teamBId)].forEach(function (tid, ti) {
            for (let s = season; s >= lowS; s--) for (const st of htypes) {
              const evs = s >= first ? (groups[s + ":" + st] || []) : [];
              if (ti === 0) placed += evs.length;
              hmap[espnBase + ":sched:" + tid + ":" + s + ":" + st] = { events: evs };
            }
          });
          if (placed === ids.length) { window.__bbPrimedH2H = { exp: Date.now() + 30000, map: hmap }; h2hOk = true; }
        }
      }
    } catch (_e3) {}
    if (!teamsOk && !h2hOk) return false;
    sums.forEach(function (p) { cacheSet(_summaryCache, espnBase + ":sum:" + p[0], Promise.resolve(p[1])); });
    try { engineDebug("Worker cache primed", { league: lk, teams: teamsOk, h2h: h2hOk }); } catch (_e1) {}
    return true;
  } catch (_e) { return false; }
}
/* BB-WORKER-PRELOAD (client) v1
   Worker "game packs": the whole data set for every listed game (team history, H2H, injuries, rosters, standings, team
   catalog) is pulled in ONE request as soon as the fixture list shows, so Predict finds it already in memory.
   Fail-open: unless GET {Worker}/bb/health answers {ok:true, caps:{packs|cache|learner:true}} nothing in this block
   does anything and the engine behaves exactly as before. Times from the Worker are RELATIVE (ttl seconds), never clock times. */
var __bbCaps = { at: 0, caps: null, p: null };
function bbWorkerCaps() {
  try {
    var c = __bbCaps, now = Date.now();
    if (!c.p && typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL && now - c.at > (c.caps ? 300000 : 60000)) {
      c.at = now;
      c.p = bbProbeWorker().then(function () { c.p = null; }, function () { c.p = null; });
    }
    return c.caps;
  } catch (_e) { return null; }
}
async function bbProbeWorker() {
  const ctrl = new AbortController();
  const tm = setTimeout(() => ctrl.abort(), 2500);
  try {
    const r = await fetch(WORKER_BASE_URL + "/bb/health", { signal: ctrl.signal, cache: "no-store" });
    if (!r.ok) { __bbCaps.caps = null; return null; }
    const j = await r.json();
    __bbCaps.caps = (j && j.ok && j.caps && typeof j.caps === "object") ? j.caps : null;
  } catch (_e) { __bbCaps.caps = null; }
  finally { clearTimeout(tm); }
  return __bbCaps.caps;
}
async function bbWorkerReady() {
  bbWorkerCaps();
  try { if (__bbCaps.p) await __bbCaps.p; } catch (_e) {}
  return __bbCaps.caps;
}
setTimeout(function () { try { bbWorkerCaps(); } catch (_e) {} }, 1500);
/* URL -> JSON cache filled from packs. proxyFetch() answers from here before doing anything else. */
var __bbPackNet = new Map();
function bbNetKey(u) {
  u = String(u == null ? "" : u);
  u = u.replace(/([?&])_=\d+(&|$)/, function (m, p, e) { return e === "&" ? p : ""; });   // standings uses a cache-buster
  return u.replace(/[?&]$/, "");
}
function bbNetPut(u, d, expAt) {
  if (!u || d == null) return null;
  const k = bbNetKey(u);
  __bbPackNet.set(k, { d: d, exp: expAt });
  if (__bbPackNet.size > 800) __bbPackNet.delete(__bbPackNet.keys().next().value);
  return k;
}
function bbPackNetGet(url) {
  if (!__bbPackNet.size) return null;
  // The worker's legacy schedule payload may still contain only five games. Never let that
  // cached response truncate the live provider's three-season history retrieval.
  if (/\/teams\/[^/?]+\/schedule(?:\?|$)/i.test(String(url || ""))) return null;
  const k = bbNetKey(url), e = __bbPackNet.get(k);
  if (!e) return null;
  if (e.exp <= Date.now()) { __bbPackNet.delete(k); return null; }
  try { if (typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null)) return null; } catch (_e) {}
  return e;
}
var __bbPacks = new Map();      // "league:eventId" -> pack
var __bbPackPair = new Map();   // "league:lowId:highId" -> pack
function bbPairKey(lk, a, b) { a = String(a); b = String(b); return lk + ":" + (a < b ? a + ":" + b : b + ":" + a); }
function bbPackIngest(lk, j) {
  const t0 = Date.now();
  let n = 0;
  if (!j || typeof j !== "object") return 0;
  const sums = j.sums || {};
  (Array.isArray(j.net) ? j.net : []).forEach(function (e) { if (e) bbNetPut(e.u, e.d, t0 + (Number(e.ttl) || 120) * 1000); });
  const packs = j.packs || {};
  Object.keys(packs).forEach(function (id) {
    const p = packs[id];
    if (!p || p.ok === false || Number(p.v) > 2 || p.homeId == null || p.awayId == null) return;
    const hyd = function (m) { if (!m) return; Object.keys(m).forEach(function (gid) { const g = m[gid]; if (g && !g.sum && sums[gid]) g.sum = sums[gid]; }); };
    hyd(p.a && p.a.games); hyd(p.b && p.b.games); hyd(p.h2h && p.h2h.meetings);
    p.ok = true;
    p.__exp = t0 + (Number(p.ttl) || 120) * 1000;
    p.__netKeys = [];
    (Array.isArray(p.net) ? p.net : []).forEach(function (e) { if (e) { const k = bbNetPut(e.u, e.d, t0 + (Number(e.ttl) || Number(p.ttl) || 120) * 1000); if (k) p.__netKeys.push(k); } });
    __bbPacks.set(lk + ":" + id, p);
    __bbPackPair.set(bbPairKey(lk, p.homeId, p.awayId), p);
    n++;
  });
  const un = j.unchanged || {};
  Object.keys(un).forEach(function (id) {
    const p = __bbPacks.get(lk + ":" + id);
    if (!p) return;
    const exp = t0 + (Number(un[id]) || 120) * 1000;
    p.__exp = exp;
    (p.__netKeys || []).forEach(function (k) { const e = __bbPackNet.get(k); if (e) e.exp = exp; });
  });
  return n;
}
function bbPackGet(lk, a, b) {
  const p = __bbPackPair.get(bbPairKey(lk, a, b));
  return (p && p.__exp > Date.now()) ? p : null;
}
async function bbPackFetchPair(lk, a, b) {
  try {
    const caps = bbWorkerCaps();
    if (!caps || !caps.packs) return null;
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 2000);
    try {
      const r = await fetch(WORKER_BASE_URL + "/bb/pack?league=" + encodeURIComponent(lk) + "&a=" + encodeURIComponent(a) + "&b=" + encodeURIComponent(b), { signal: ctrl.signal, cache: "no-store" });
      if (!r.ok) return null;
      const j = await r.json();
      if (!j || !j.ok) return null;
      bbPackIngest(lk, j);
    } finally { clearTimeout(tm); }
    return bbPackGet(lk, a, b);
  } catch (_e) { return null; }
}
var __bbSlate = { lk: "", fx: [], sporty: [], timer: null, busy: false };
function bbSlateCollect(sel) {
  const out = [];
  try {
    Array.prototype.forEach.call((sel && sel.options) || [], function (o) {
      if (!o || !o.value || !o.dataset || !o.dataset.homeId || !o.dataset.awayId) return;
      out.push({ id: String(o.value), homeId: String(o.dataset.homeId), awayId: String(o.dataset.awayId) });
    });
  } catch (_e) {}
  return out;
}
function bbSlateEligible(league) {
  const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
  if (!lk || lk === "ncaa" || lk === "ncaaw") return "";
  if (typeof isEspnAutoFetchLeague !== "function" || !isEspnAutoFetchLeague(league)) return "";
  try { if (typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null)) return ""; } catch (_e) {}
  return lk;
}
async function bbSlateFetch(lk, fx, single) {
  if (!fx || !fx.length) return;
  if (!single && __bbSlate.busy) return;
  if (!single) __bbSlate.busy = true;
  try {
    for (let i = 0; i < fx.length; i += 40) {
      const part = fx.slice(i, i + 40).map(function (f) {
        const have = __bbPacks.get(lk + ":" + f.id);
        return { id: f.id, a: f.homeId, b: f.awayId, builtAt: have && have.builtAt ? have.builtAt : 0 };
      });
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 9000);
      try {
        const r = await fetch(WORKER_BASE_URL + "/bb/packs", {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=UTF-8" },   // text/plain = no CORS preflight; the body is JSON
          body: JSON.stringify({ league: lk, events: part }),
          signal: ctrl.signal, cache: "no-store"
        });
        if (!r.ok) break;
        const j = await r.json();
        if (!j || !j.ok) break;
        bbPackIngest(lk, j);
      } finally { clearTimeout(tm); }
      await new Promise(function (res) { setTimeout(res, 0); });
    }
  } catch (_e) {}
  finally { if (!single) __bbSlate.busy = false; }
}
async function bbPreloadSlate(league, sel) {
  try {
    const lk = bbSlateEligible(league);
    if (!lk) return;
    const fx = bbSlateCollect(sel);                 // read the options NOW: the Sporty gate rebuilds the list right after
    __bbSlate.lk = lk; __bbSlate.fx = fx;
    if (!fx.length) return;
    const caps = await bbWorkerReady();
    if (!caps || !caps.packs) return;
    if (__bbSlate.lk !== lk || __bbSlate.fx !== fx) return;
    await bbSlateFetch(lk, fx, false);
    bbSlateTimer();
  } catch (_e) {}
}
function bbPackTouch(opt) {
  try {
    const league = (document.getElementById("leagueSelect") || {}).value || "";
    const lk = bbSlateEligible(league);
    if (!lk || !opt || !opt.value || !opt.dataset) return;
    const caps = bbWorkerCaps();
    if (!caps || !caps.packs) return;
    const id = String(opt.value), have = __bbPacks.get(lk + ":" + id);
    if (have && have.__exp - Date.now() > 45000) return;     // still comfortably fresh
    bbSlateFetch(lk, [{ id: id, homeId: String(opt.dataset.homeId || ""), awayId: String(opt.dataset.awayId || "") }], true);
  } catch (_e) {}
}
/* SportyBet lines for every verified game, warmed into the engine's own event cache (2-minute TTL is unchanged). */
async function bbSportyWarm(ids) {
  try {
    if (typeof bbSportyJson !== "function" || !ids || !ids.length) return;
    const base = (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : "";
    if (!base) return;
    let i = 0;
    const run = async function () {
      while (i < ids.length) {
        const id = String(ids[i++]);
        const hit = _bbSpEventCache[id];
        if (hit && Date.now() - hit.at < 60000) continue;
        try {
          const js = await bbSportyJson(base + "/sporty/event?id=" + encodeURIComponent(id), { tries: 2, timeout: 8000 });
          _bbSpEventCache[id] = { at: Date.now(), js: js };
        } catch (_e) {}
      }
    };
    await Promise.all([run(), run(), run()]);
  } catch (_e) {}
}
function bbSlateSporty(league, sel) {
  try {
    const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
    const ids = [];
    Array.prototype.forEach.call((sel && sel.options) || [], function (o) { if (o && o.value && o.dataset && o.dataset.sportyEventId) ids.push(String(o.dataset.sportyEventId)); });
    __bbSlate.lk = lk; __bbSlate.sporty = ids;
    if (!ids.length) return;
    bbSportyWarm(ids);
    bbSlateTimer();
  } catch (_e) {}
}
function bbSlateTimer() {
  if (__bbSlate.timer) return;
  __bbSlate.timer = setInterval(function () {
    try {
      const cur = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey((document.getElementById("leagueSelect") || {}).value || "") : "";
      if (cur !== __bbSlate.lk) { clearInterval(__bbSlate.timer); __bbSlate.timer = null; return; }
      if (document.hidden) return;
      if (typeof window.bbBgOk === "function" && !window.bbBgOk()) return;
      const caps = bbWorkerCaps();
      if (caps && caps.packs && __bbSlate.fx.length) bbSlateFetch(__bbSlate.lk, __bbSlate.fx, false);
      if (__bbSlate.sporty.length) bbSportyWarm(__bbSlate.sporty);
    } catch (_e) {}
  }, 90000);
}
var __bbCacheDownUntil = 0, __bbCacheFails = 0;
function bbWorkerCacheOn() {
  try {
    if (Date.now() < __bbCacheDownUntil) return false;
    const c = bbWorkerCaps();
    return !!(c && c.cache);
  } catch (_e) { return false; }
}
window.bbWorkerStatus = function () {
  return { caps: __bbCaps.caps, packs: __bbPacks.size, net: __bbPackNet.size, slate: { league: __bbSlate.lk, games: __bbSlate.fx.length, sporty: __bbSlate.sporty.length }, cacheDownUntil: __bbCacheDownUntil };
};
async function fetchScheduleCore(base, teamId, leagueKey, requiredVenue, allowFallback = true) {
  if (teamId == null || teamId === "" || String(teamId) === "undefined" || String(teamId) === "null") {
    engineDebug("fetchScheduleCore skipped — missing teamId", { teamId, leagueKey });
    return null;
  }
  if (!base || String(base).includes("/undefined")) {
    engineDebug("fetchScheduleCore skipped — invalid base URL", { base, teamId, leagueKey });
    return null;
  }
  const rules = getLeagueFetchRulesForLeague(leagueKey);
  if (!rules) return null;
  const _verifiedRegP = getLeagueRegulationPeriods(leagueKey);
  const tId = String(teamId);
  const _diag = { requests: 0, failed: 0, firstError: "", eventsSeen: 0, notFinal: 0 }; window.__bbSchedDiag = window.__bbSchedDiag || {}; window.__bbSchedDiag[tId] = _diag;
  const gameRefs = [];
  const currentSeason = getCurrentSeasonYear(leagueKey);
  if ((typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : String(leagueKey).toLowerCase().trim()) === "nba_summer") {
    const summerRefs = await fetchNbaSummerGameRefsViaScoreboard(base, teamId);
    summerRefs.forEach((r) => gameRefs.push(r));
  }   else {
    const _schedJobList = [];
    const _schedMeta = [];
    const _minSeasons = Math.max(3, Number(rules.recentSeasons) || 3);  
    for (let i = 0; i < _minSeasons; i++) {
      const season = String(currentSeason - i);
      for (const stype of rules.scheduleTypes) {
        const key = `${base}:sched:${teamId}:${season}:${stype}`;
        const _bbPs = (window.__bbPrimedSched && window.__bbPrimedSched.exp > Date.now()) ? window.__bbPrimedSched.map[key] : null;
        const req = _bbPs ? Promise.resolve(_bbPs) : _schedCache.has(key)
          ? _schedCache.get(key)
          : (() => {
              const p = proxyFetch(
                `${base}/teams/${teamId}/schedule?season=${season}&seasontype=${stype}`,
              ).catch((err) => {
                _schedCache.delete(key);
                throw err;
              });
              cacheSet(_schedCache, key, p);
              return p;
            })();
        _schedJobList.push(req);
        _schedMeta.push({ season, stype });
      }
    }
    const _schedPayloads = await Promise.allSettled(_schedJobList);
    _diag.requests = _schedJobList.length;
    _schedPayloads.forEach((result, _schedIdx) => {
      if (result.status !== "fulfilled") {
        const _schedFailMeta = _schedMeta[_schedIdx] || {};
        _diag.failed++; if (!_diag.firstError) _diag.firstError = String(result.reason?.message || result.reason).slice(0,160);
        engineDebug("fetchScheduleCore schedule fetch failed for teamId=" + teamId, {
          season: _schedFailMeta.season,
          seasontype: _schedFailMeta.stype,
          reason: result.reason?.message || String(result.reason),
        });
        return;
      }
      const r = result.value;
      const events = r?.events || r?.team?.schedule?.events || [];
      for (const ev of events) {
        if (!ev?.id) continue;
        const comp = ev?.competitions?.[0];
        if (!comp) continue;
        const done = !bbEspnNotPlayed(comp?.status) && !!(comp?.status?.type?.completed || comp?.status?.type?.name === "STATUS_FINAL" || comp?.status?.type?.state === "post");
        _diag.eventsSeen++; if (!done) _diag.notFinal++;
        if (!done || (comp?.competitors || []).length < 2) continue;
        const competitors = comp.competitors;
        const mine = competitors.find((x) => matchesTeam(x, tId));
        const opp = mine ? competitors.find((x) => x !== mine) : null;
        if (!mine || !opp) continue;
        const ps = (s) => {
          const raw = s && typeof s === "object" ? (s.value ?? s.displayValue) : s;
          return bbStrictFinite(raw) && Number.isInteger(Number(raw)) ? Number(raw) : NaN;
        };
        const _wantSlug = (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(leagueKey) : "") || "";
        if (!bbEspnEventMatchesLeague(ev, comp, _wantSlug)) {
          _diag.otherLeague = (_diag.otherLeague || 0) + 1;
          continue;  
        }
        const _exactCompetitionId = bbEspnCompetitionIdentity(ev, comp, leagueKey, _schedMeta[_schedIdx] || {});
        if (!_exactCompetitionId) {
          _diag.unverifiedCompetition = (_diag.unverifiedCompetition || 0) + 1;
          continue;  
        }
        gameRefs.push({
          completed: true,  
          id: String(ev.id),
          date: ev.date || "",
          rawS: ps(mine?.score),
          rawA: ps(opp?.score),
          venue: mine?.homeAway || "",
          competitionId: _exactCompetitionId,
          seasonId: String(ev?.season?.id || ev?.season?.year || comp?.season?.id || comp?.season?.year || _schedMeta[_schedIdx]?.season || ""),
          neutral: !!(comp?.neutralSite === true || ev?.neutralSite === true || comp?.neutralSite === 1 || String(comp?.neutralSite || "").toLowerCase() === "true" || comp?.venue?.neutralSite === true || comp?.venue?.neutral === true),
          oppId: String(opp?.team?.id || ""),
          seasonType: bbStrictFinite(ev?.seasonType?.type ?? ev?.season?.type ?? comp?.season?.type)
            ? Number(ev?.seasonType?.type ?? ev?.season?.type ?? comp?.season?.type)
            : (bbStrictFinite(_schedMeta[_schedIdx]?.stype) ? Number(_schedMeta[_schedIdx].stype) : null),
          competitionId: bbEspnCompetitionIdentity(ev, comp, leagueKey, _schedMeta[_schedIdx] || {}),
          seasonId: String(ev?.season?.id ?? ev?.season?.year ?? comp?.season?.id ?? comp?.season?.year ?? _schedMeta[_schedIdx]?.season ?? ""),
          competitionName: String(ev?.league?.name || ev?.league?.abbreviation || comp?.type?.text || ""),
        });
      }
    });
  }
  if (!gameRefs.length) return null;
  const seen = new Set();
  const uniqueAll = gameRefs
    .filter((g) => {
      if (seen.has(g.id)) return false;
      seen.add(g.id);
      return true;
    })
    .filter((g) =>
      typeof isGameOnOrAfter2022 === "function" ? isGameOnOrAfter2022(g.date) : true,
    )
    .sort((a, b) => {
      const da = a.date ? new Date(a.date).getTime() : 0;
      const db = b.date ? new Date(b.date).getTime() : 0;
      return db - da;
    });
  let unique = uniqueAll;
  try {
    let _schedAsOf =
      (typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null)) ||
      "";
    if (!_schedAsOf && typeof getCurrentFixtureMeta === "function") {
      const _fm = getCurrentFixtureMeta();
      _schedAsOf = (_fm && (_fm.eventDate || _fm.predictionDate || _fm.asOf || _fm.date)) || "";
    }
    if (_schedAsOf && typeof filterEventsAsOf === "function") {
      const cut = filterEventsAsOf(uniqueAll, _schedAsOf);
      unique = cut;
    }
  } catch (_eAsOfSched) {}
  const _bbSeasonScope = (["ncaa", "ncaaw"].indexOf(String(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : leagueKey)) >= 0)
    ? bbCoerceSeasonType(window.__bbResolvedSeasonType) : null;
  const _bbSeasonPool = bbSelectNcaaSeasonPool(unique, leagueKey, _bbSeasonScope);
  const _scoped = _bbSeasonPool.events;
  const strictFiltered = requiredVenue ? _scoped.filter((g) => !g.neutral && g.venue === requiredVenue) : _scoped;
  const venueReliable = strictFiltered.filter(g => g.neutral !== true).length >= 5;
  const chosen = requiredVenue ? strictFiltered : _scoped;
  if (chosen.length < (requiredVenue || _bbSeasonScope == null ? 2 : 1)) return null;
  const scored5 = [];
  const allowed5 = [];
  const scoredDates5 = [];
  const h1Scored5 = [];
  const h1Allowed5 = [];
  const qScored5 = [[], [], [], []];
  const qAllowed5 = [[], [], [], []];
  let qSummaryErrors = 0;
  const paintScoredArr = [];
  const paintAllowedArr = [];
  const fbScoredArr = [];
  const fbAllowedArr = [];
  const threePaArr = [];
  const threePctAllowedArr = [];
  const h1Allowed5Dates = [];
  const allowedDates5 = [];
  const overallGameRows = [];
  const _SUMMARY_POOL_CAP = 500;
  const _summaryPool = chosen.slice(0, Math.min(chosen.length, _SUMMARY_POOL_CAP));
  const _summarizeRef = (async (ref) => {
      let ms = ref.rawS;
      let os = ref.rawA;
      let h1m = 0,
        h1o = 0;
      let gotLS = false;
      let qMine = null;
      let qOpp = null;
      let advanced = null;
      let advancedAudit = null;
      let pacePlayerFallbackAttempted = false;
      let paceWentToOT = false;
      let boxMatchup = null;
      try {
        const key = `${base}:sum:${ref.id}`;
        const summaryUrl = `${base}/summary?event=${encodeURIComponent(ref.id)}`;
        let data = null;
        const _maxSummaryAttempts = 2;
        const _requiredLineCount = 0;
        for (let _attempt = 1; _attempt <= _maxSummaryAttempts; _attempt++) {
          try {
            const _summaryPromise = _summaryCache.has(key)
              ? _summaryCache.get(key)
              : (() => {
                  const _p = proxyFetch(summaryUrl, 12000).catch((err) => {
                    _summaryCache.delete(key);
                    throw err;
                  });
                  cacheSet(_summaryCache, key, _p);
                  return _p;
                })();
            data = await _summaryPromise;
            ref.summaryResponseReceived = !!data;
            const _probeComp = data?.header?.competitions?.[0];
            const _probeTeams = Array.isArray(_probeComp?.competitors) ? _probeComp.competitors : [];
            const _probeMine = _probeTeams.find((c) => matchesTeam(c, tId));
            const _probeOpp = _probeTeams.find((c) => c !== _probeMine);
            if (!_probeComp || !_probeMine || !_probeOpp) {
              throw new Error("summary response is missing the target team/opponent rows");
            }
            if (_requiredLineCount) {
              const _validRequiredLines = (c) => {
                const _ls = Array.isArray(c?.linescores) ? c.linescores : [];
                const _vals = _ls.map(readVal);
                if (_vals.length < _requiredLineCount || !_vals.slice(0, _requiredLineCount).every((v) => Number.isInteger(v) && v >= 0)) return false;
                if (_verifiedRegP === 4) {
                  const _final = Number(c?.score);
                  return Number.isInteger(_final) && _final > 0 && _vals.every((v) => Number.isInteger(v) && v >= 0) && _vals.reduce((a, v) => a + v, 0) === _final;
                }
                return _vals[0] > 0;
              };
              if (!_validRequiredLines(_probeMine) || !_validRequiredLines(_probeOpp)) {
                throw new Error(_verifiedRegP === 4
                  ? "summary response lacks complete Q1-Q4 linescores reconciling to the final score"
                  : "summary response lacks the first-half linescore");
              }
            }
            ref.summaryAttempts = _attempt;
            ref.summaryFetchOk = true;
            ref.summaryError = "";
            break;
          } catch (_summaryAttemptError) {
            ref.summaryAttempts = _attempt;
            ref.summaryError = String(_summaryAttemptError?.message || _summaryAttemptError || "summary request failed").slice(0, 240);
            _summaryCache.delete(key);
            try { if (typeof _proxyFetchCache !== "undefined") _proxyFetchCache.delete(summaryUrl); } catch (_proxyCacheDrop) {}
            if (_attempt >= _maxSummaryAttempts || (window.__abortSignal && window.__abortSignal.aborted)) throw _summaryAttemptError;
            engineDebug("fetchScheduleCore summary retry", {
              teamId: tId, eventId: String(ref.id), date: ref.date || null,
              attempt: _attempt, reason: ref.summaryError,
            });
            await new Promise((resolve) => setTimeout(resolve, 350 * _attempt));
          }
        }
        const hc = data?.header?.competitions?.[0];
        const boxscore = data?.boxscore;
        const venueAddr = hc?.venue?.address || data?.gameInfo?.venue?.address || null;
        ref.venueCity = venueAddr?.city || null;
        ref.venueState = venueAddr?.state || null;
        if (hc) {
          const competitors = hc?.competitors || [];
          const mine = competitors.find((c) => matchesTeam(c, tId));
          const opp = competitors.find((c) => !matchesTeam(c, tId));
          if (mine && opp) {
            try {  
              const _hh = competitors.find((c) => c.homeAway === "home") || mine, _aa = competitors.find((c) => c.homeAway === "away") || opp;
              bbQxIngestEspnGame({ id: ref.id, date: ref.date, league: leagueKey, completed: ref.completed === true, seasonType: (ref.seasonType != null ? ref.seasonType : (data?.header?.season?.type ?? null)), competitionId: ref.competitionId || null, seasonId: ref.seasonId || null, home: _hh, away: _aa });
            } catch (_qxE) {}
            if (bbStrictFinite(mine.score) && Number.isInteger(Number(mine.score))) ms = Number(mine.score);
            else { ref.summaryError = "summary contains a missing or invalid team FT score"; return null; }
            if (bbStrictFinite(opp.score) && Number.isInteger(Number(opp.score))) os = Number(opp.score);
            else { ref.summaryError = "summary contains a missing or invalid opponent FT score"; return null; }
            const lm = mine?.linescores || [];
            const lo = opp?.linescores || [];
            gotLS = lm.length >= 1 && lo.length >= 1;
            if (_verifiedRegP === 4) {
              const _allM = Array.isArray(lm) ? lm.map(readVal) : [];
              const _allO = Array.isArray(lo) ? lo.map(readVal) : [];
              const _finalM = Number(mine.score), _finalO = Number(opp.score);
              const _validLineM = _allM.length >= 4 && _allM.every((v) => Number.isFinite(v) && v >= 0) && Number.isFinite(_finalM) && _finalM > 0 && Math.abs(_allM.reduce((a, v) => a + v, 0) - _finalM) < 1e-6;
              const _validLineO = _allO.length >= 4 && _allO.every((v) => Number.isFinite(v) && v >= 0) && Number.isFinite(_finalO) && _finalO > 0 && Math.abs(_allO.reduce((a, v) => a + v, 0) - _finalO) < 1e-6;
              if (_validLineM && _validLineO) {
                const _qm = _allM.slice(0, 4), _qo = _allO.slice(0, 4);
                const _sumQm = _qm.reduce((a, v) => a + v, 0), _sumQo = _qo.reduce((a, v) => a + v, 0);
                if (_sumQm > 0 && _sumQo > 0) { qMine = _qm; qOpp = _qo; }
              }
            }
            const _hasExtraM = Array.isArray(lm) && lm.length > _verifiedRegP;
            const _hasExtraO = Array.isArray(lo) && lo.length > _verifiedRegP;
            const _wentToOT = (_verifiedRegP === 2 || _verifiedRegP === 4) && (_hasExtraM || _hasExtraO);
            paceWentToOT = _wentToOT;
            if (_wentToOT) {
              const _rp = _verifiedRegP;
              const _allM = lm.map(readVal), _allO = lo.map(readVal);
              const _finalM = Number(mine.score), _finalO = Number(opp.score);
              const _periodsReconcile = _allM.length > _rp && _allO.length > _rp &&
                _allM.every((v) => Number.isInteger(v) && v >= 0) && _allO.every((v) => Number.isInteger(v) && v >= 0) &&
                Number.isInteger(_finalM) && Number.isInteger(_finalO) &&
                _allM.reduce((x, y) => x + y, 0) === _finalM && _allO.reduce((x, y) => x + y, 0) === _finalO;
              if (!_periodsReconcile) return null;
              const _rm = _allM.slice(0, _rp), _ro = _allO.slice(0, _rp);
              ms = _rm.reduce((x, y) => x + y, 0); os = _ro.reduce((x, y) => x + y, 0);
            }
            if (lm.length >= 1 && lo.length >= 1) {
              if (_verifiedRegP === 4) {
                const _h1m0 = readVal(lm[0]), _h1m1 = readVal(lm[1]);
                const _h1o0 = readVal(lo[0]), _h1o1 = readVal(lo[1]);
                if (Number.isFinite(_h1m0) && Number.isFinite(_h1m1) && Number.isFinite(_h1o0) && Number.isFinite(_h1o1)) {
                  h1m = _h1m0 + _h1m1;
                  h1o = _h1o0 + _h1o1;
                }   else {
                  h1m = null;
                  h1o = null;
                }
              }   else if (_verifiedRegP === 2) {
                [h1m, h1o] = extractFirstHalf(lm, lo);
              }   else {
                h1m = null;
                h1o = null;
              }
            }
            if (boxscore && typeof boxscore === "object") {
              const safeTeams = Array.isArray(boxscore.teams) ? boxscore.teams : [];
              const myBox = safeTeams.find((t) => matchesTeam(t, tId));
              const oppBox = safeTeams.find((t) => !matchesTeam(t, tId));
              let sMapMine = _extractTeamBoxStatMap(myBox);
              let sMapOpp = _extractTeamBoxStatMap(oppBox);
              const _paceBeforeFallbackA = bbPaceAuditReadInputs(sMapMine);
              const _paceBeforeFallbackB = bbPaceAuditReadInputs(sMapOpp);
              const _paceAnyInputsMissing = !_paceBeforeFallbackA.complete || !_paceBeforeFallbackB.complete;
              const pacePlayerFallbackSkippedBecauseFgaPresent = false;
              let _playerFallbackMapsComplete = false;
              if (_paceAnyInputsMissing && Array.isArray(boxscore.players)) {
                pacePlayerFallbackAttempted = true;
                const oppIdForBox = opp?.team?.id || opp?.id || null;
                const _playerMine = _extractTeamBoxStatMapFromPlayers(boxscore.players, tId);
                const _playerOpp = oppIdForBox != null ? _extractTeamBoxStatMapFromPlayers(boxscore.players, oppIdForBox) : {};
                const _mergeMine = bbMergeMissingPaceComponents(sMapMine, _playerMine);
                const _mergeOpp = bbMergeMissingPaceComponents(sMapOpp, _playerOpp);
                sMapMine = _mergeMine.map;
                sMapOpp = _mergeOpp.map;
                _playerFallbackMapsComplete = _mergeMine.fallbackComplete && _mergeOpp.fallbackComplete;
              }
              const _regMins = getLeagueRegulationMinutes(leagueKey);
              const _possessionPolicy = bbPaceAuditConfiguredPolicy(ref.competitionId, ref.seasonId, "");
              const _periodPbp = bbEspnReconstructPeriodBoxscoresFromPlays(data, {
                teamId:tId, opponentId:String(opp?.team?.id || opp?.id || ref.oppId || ""),
                league:leagueKey, regulationPeriods:_verifiedRegP, regulationMinutes:_regMins,
                overtime:_wentToOT, teamStats:sMapMine, opponentStats:sMapOpp,
                teamLineScores:lm.map(readVal).slice(0,_verifiedRegP), opponentLineScores:lo.map(readVal).slice(0,_verifiedRegP),
                pointsFor:ms, pointsAgainst:os
              });
              if (_wentToOT) {
                advanced = null;
              } else {
                advanced = calculateAdvancedMetrics(sMapMine, sMapOpp, ms, os, _regMins, leagueKey, _possessionPolicy, ref.competitionId || "", ref.seasonId || "");
              }
              advancedAudit = bbBuildPaceAuditObservation({
                eventId: ref.id, date: ref.date || null, competitionId: ref.competitionId || null, seasonId:ref.seasonId || null,
                possessionConsistencyPolicy:_possessionPolicy,
                competitionName: ref.competitionName || "", league: leagueKey, teamId: tId,
                opponentId: ref.oppId || opp?.team?.id || opp?.id || "", provider: "espn",
                completed: ref.completed === true, overtime: _wentToOT,
                overtimeVerified: bbEspnOvertimePositivelyVerified(_verifiedRegP, lm, lo, ms, os, readVal),
                regulationMinutes: _regMins, pointsFor: ms, pointsAgainst: os,
                sMapMine, sMapOpp, advanced, playerFallbackAttempted: pacePlayerFallbackAttempted,
                playerFallbackSkippedBecauseFgaPresent: pacePlayerFallbackSkippedBecauseFgaPresent,
                periodBoxscores:_periodPbp.ok ? _periodPbp.periodBoxscores : null,
                periodDataEvidence:_periodPbp,
                boxscorePresent: !!boxscore, teamRowsPresent: (!!myBox && !!oppBox) || _playerFallbackMapsComplete,
              });
              if (typeof extractMatchupFromBoxMaps === "function") {
                boxMatchup = extractMatchupFromBoxMaps(sMapMine, sMapOpp);
              }
            }
          }
        }
      } catch (e) {
        qSummaryErrors++;
        ref.summaryError = String(e?.message || e || "summary processing failed").slice(0, 240);
        logDebug("fetchScheduleCore summary failed for event", {
          teamId: tId, eventId: String(ref.id), date: ref.date || null,
          attempts: Number(ref.summaryAttempts) || 0, reason: ref.summaryError,
        });
      }
      if (!advancedAudit) {
        advancedAudit = bbBuildPaceAuditObservation({
          eventId: ref.id, date: ref.date || null, competitionId: ref.competitionId || null,
          competitionName: ref.competitionName || "", league: leagueKey, teamId: tId,
          opponentId: ref.oppId || "", provider: "espn", completed: ref.completed === true,
          overtime: paceWentToOT, regulationMinutes: getLeagueRegulationMinutes(leagueKey),
          pointsFor: ms, pointsAgainst: os, boxscorePresent: false, teamRowsPresent: false,
        });
      }
      if (isNaN(ms) || isNaN(os) || ms <= 0 || os <= 0) return null;
      let advancedH1 = null;
      return {
        ms: Math.round(ms),
        os: Math.round(os),
        gotLS: !!gotLS,
        eventId: ref.id || null,
        qMine: qMine,
        qOpp: qOpp,
        venue: ref.venue || null,
        neutral: ref.neutral === true,
        h1m: gotLS && Number.isFinite(h1m) && h1m > 0 ? Math.round(h1m) : null,
        h1o: gotLS && Number.isFinite(h1o) && h1o > 0 ? Math.round(h1o) : null,
        advanced: advanced,
        paceAudit: advancedAudit,
        periodDataEvidence: advancedAudit && advancedAudit.periodDataEvidence || null,
        matchup: boxMatchup || null,
        advancedH1: advancedH1,
        date: ref.date || null,
        seasonType: ref.seasonType ?? null,
        competitionId: ref.competitionId || null,
        seasonId: ref.seasonId || null,
        competitionName: ref.competitionName || null,
        teamId: tId,
        opponentId: String(ref.oppId || ""),
        completed: ref.completed === true,
        provider: "espn",
        venueCity: ref.venueCity || null,
        venueState: ref.venueState || null,
      };
  });
  const _needH1Complete = _verifiedRegP === 4 || _verifiedRegP === 2;
  const _needQComplete = _verifiedRegP === 4;
  const _validFtGame = (g) => !!g && Number.isInteger(g.ms) && Number.isInteger(g.os) &&
    g.ms > 0 && g.os > 0 && g.ms <= 160 && g.os <= 160;
  const _hasH1Game = (g) => _validFtGame(g) && Number.isInteger(g.h1m) && Number.isInteger(g.h1o) &&
    g.h1m > 0 && g.h1o > 0 && g.h1m <= g.ms && g.h1o <= g.os;
  const _hasQGame = (g) => Array.isArray(g.qMine) && g.qMine.length === 4 &&
    Array.isArray(g.qOpp) && g.qOpp.length === 4 &&
    g.qMine.every((v) => Number.isInteger(v) && v >= 0) &&
    g.qOpp.every((v) => Number.isInteger(v) && v >= 0) &&
    g.qMine.reduce((a, v) => a + v, 0) === g.ms &&
    g.qOpp.reduce((a, v) => a + v, 0) === g.os;
  const _isCompleteGame = (g) => _validFtGame(g);
  const _allSummaries = [];
  const _summaryDiagnostics = [];
  let _poolCursor = 0;
  let _completeCount = 0;
  let _h1CompleteCount = 0;
  let _qCompleteCount = 0;
  const _historyTargetReached = () => {
    const _validRows = _allSummaries.filter(_isCompleteGame);
    const _homeRows = _validRows.filter(g => String(g.venue || "").toLowerCase() === "home" && g.neutral !== true);
    const _awayRows = _validRows.filter(g => String(g.venue || "").toLowerCase() === "away" && g.neutral !== true);
    const _advancedRows = _validRows.filter(g => g && g.advanced &&
      [g.advanced.ortg, g.advanced.drtg, g.advanced.pace].every(v => bbStrictFinite(v) && Number(v) > 0));
    const _venueTargetReached = requiredVenue
      ? (String(requiredVenue).toLowerCase() === "home" ? _homeRows.length >= 5 : _awayRows.length >= 5)
      : (_homeRows.length >= 5 && _awayRows.length >= 5);
    return _completeCount >= 5 && _venueTargetReached && _advancedRows.length >= 5 &&
      (!_needH1Complete || _h1CompleteCount >= 5) && (!_needQComplete || _qCompleteCount >= 5);
  };
  while (_poolCursor < _summaryPool.length && !_historyTargetReached()) {
    const _shortfall = Math.max(5 - _completeCount, _needH1Complete ? 5 - _h1CompleteCount : 0, _needQComplete ? 5 - _qCompleteCount : 0);
    const _batchSize = Math.max(1, Math.min(5, _shortfall));
    const _batch = _summaryPool.slice(_poolCursor, _poolCursor + _batchSize);
    _poolCursor += _batch.length;
    const _batchOut = await Promise.all(_batch.map(_summarizeRef));
    _batchOut.forEach((g, _batchIndex) => {
      const _ref = _batch[_batchIndex] || {};
      const _complete = _isCompleteGame(g);
      const _reasons = [];
      if (!g) _reasons.push(_ref.summaryError || "summary row returned no valid score record");
      else {
        if (!_validFtGame(g)) _reasons.push("invalid FT score pair");
        if (_needH1Complete && !_hasH1Game(g)) _reasons.push("missing or invalid 1H score pair");
        if (_needQComplete && !_hasQGame(g)) _reasons.push("missing or invalid Q1-Q4 score pair");
        if (_needQComplete && _hasQGame(g) && _hasH1Game(g) &&
            (g.h1m !== g.qMine[0] + g.qMine[1] || g.h1o !== g.qOpp[0] + g.qOpp[1])) {
          _reasons.push("1H does not reconcile to Q1+Q2 from the same game");
        }
      }
      const _entry = {
        eventId: String(_ref.id || g?.eventId || ""), date: _ref.date || g?.date || null,
        attempts: Number(_ref.summaryAttempts) || 0,
        summaryResponseReceived: _ref.summaryResponseReceived === true,
        periodLinesValidated: _ref.summaryFetchOk === true,
        hasFT: _validFtGame(g), hasH1: _hasH1Game(g), hasQ1Q4: _hasQGame(g),
        h1Required: _needH1Complete, quartersRequired: _needQComplete, complete: _complete,
        reason: _reasons.join("; "),
      };
      _summaryDiagnostics.push(_entry);
      if (!_complete) engineDebug("fetchScheduleCore skipped incomplete history event while backfilling", {
        teamId: tId, league: leagueKey, ..._entry,
      });
      _allSummaries.push(g);
      if (_complete) _completeCount++;
      if (_hasH1Game(g)) _h1CompleteCount++;
      if (_hasQGame(g)) _qCompleteCount++;
    });
  }
/* [AUDIT-LOCKED #036] CLOSED — season possession ledger (prior audit finding). Preserve seasonLedgerComplete, activeSeasonId, paceAuditRowsSeason and seasonScopeVerified being set only when the pass examined every completed event of the active season (no venue subset, no season-type pool, no schedule or summary error, no unverified-competition exclusion, season within the 100-event pool, every event turned into a valid row, row count equal to completed-event count). Preserve the season-only backfill beyond five games being kept apart from the Last-5 recent sample, counters, diagnostics and qSummaryErrors. Never mark the ledger complete on a partial season and never relabel recent Last-5 data as season data. */
  /*  the Last-5 input selection above stops at five complete games. To make the season ledger
     real, the remaining completed events of the ACTIVE season (never more than the 100-event summary pool) are
     summarised here. Results are kept apart from _allSummaries, the counters, the diagnostics and the Last-5
     selection, and their errors are tracked separately, so none of those outputs change. */
  const _seasonBackfill = { sid: null, extra: [], attempted: 0, errors: 0, skipped: "" };
  if (requiredVenue) _seasonBackfill.skipped = "venue_subset_pass";
  else if (_bbSeasonScope != null) _seasonBackfill.skipped = "season_type_scoped_pool";
  else if (qSummaryErrors !== 0 || Number(_diag.failed) > 0 || Number(_diag.unverifiedCompetition) > 0) _seasonBackfill.skipped = "earlier_errors_or_excluded_events";
  else {
    try {
      let _newestRef = null, _newestMs = -Infinity;
      chosen.forEach(function (g) { const t = Date.parse(String(g && g.date || "")); if (Number.isFinite(t) && t > _newestMs) { _newestMs = t; _newestRef = g; } });
      const _sid = _newestRef ? String(_newestRef.seasonId || "").trim() : "";
      _seasonBackfill.sid = _sid || null;
      const _inSeason = (g) => String(g && g.seasonId || "").trim() === _sid;
      if (!_sid) _seasonBackfill.skipped = "active_season_unknown";
      else if (chosen.filter(_inSeason).length !== _summaryPool.filter(_inSeason).length) _seasonBackfill.skipped = "season_exceeds_summary_pool";
      else {
        const _examinedIds = new Set(_summaryDiagnostics.map((e) => String(e.eventId || "")));
        const _pending = _summaryPool.filter((r) => _inSeason(r) && !_examinedIds.has(String(r.id)));
        const _errorsBefore = qSummaryErrors;
        for (let _bi = 0; _bi < _pending.length; _bi += 20) {
          if (window.__abortSignal && window.__abortSignal.aborted) { _seasonBackfill.skipped = "aborted"; break; }
          const _bBatch = _pending.slice(_bi, _bi + 20);
          const _bOut = await Promise.all(_bBatch.map(_summarizeRef));
          _bBatch.forEach((r, i) => { _seasonBackfill.attempted++; _seasonBackfill.extra.push({ ref: r, game: _bOut[i] || null }); });
        }
        _seasonBackfill.errors = qSummaryErrors - _errorsBefore;
        qSummaryErrors = _errorsBefore;
      }
    } catch (_eBackfill) { _seasonBackfill.skipped = "backfill_error"; _seasonBackfill.errors = Math.max(1, _seasonBackfill.errors); }
  }
  const _validSummaries = _allSummaries.filter(Boolean);
  const _newestFirst = (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime();
  const summaries = _validSummaries.filter(_isCompleteGame).sort(_newestFirst).slice(0, 5);
  // Advanced statistics use their own completeness-qualified five-game sample;
  // do not truncate the candidate pool to the five latest FT-only games first.
  const advancedSummaries = _validSummaries.filter(s => _isCompleteGame(s) && s.advanced &&
    [s.advanced.ortg, s.advanced.drtg, s.advanced.pace].every(v => bbStrictFinite(v) && Number(v) > 0))
    .sort(_newestFirst).slice(0, 5);
  const _historyDiagKey = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : String(leagueKey || "").toLowerCase().trim()) + "|" + tId;
  try {
    window.__bbSummaryFetchDiag = window.__bbSummaryFetchDiag || {};
    window.__bbSummaryFetchDiag[_historyDiagKey] = {
      teamId: tId, league: leagueKey, requiredCompleteGames: 5,
      completeFound: _completeCount, h1CompleteFound: _h1CompleteCount, quarterCompleteFound: _qCompleteCount, summariesExamined: _allSummaries.length,
      selectedEventIds: summaries.map((g) => String(g.eventId || "")),
      events: _summaryDiagnostics.slice(),
    };
    _diag.summariesExamined = _allSummaries.length;
    _diag.completeFound = _completeCount;
    _diag.selectedEventIds = summaries.map((g) => String(g.eventId || ""));
  } catch (_eDiagC) {}
  engineDebug("fetchScheduleCore complete-game sample", {
    teamId: tId, league: leagueKey, requiredCompleteGames: 5,
    completeFound: _completeCount, h1CompleteFound: _h1CompleteCount, quarterCompleteFound: _qCompleteCount, summariesExamined: _allSummaries.length,
    selectedEventIds: summaries.map((g) => String(g.eventId || "")),
  });
  const h1Scored5Dates = [];
  summaries.filter(Boolean).forEach((game) => {
    const _maxReg = 160;
    if (!(bbStrictFinite(game.ms) && bbStrictFinite(game.os) && Number.isInteger(game.ms) && Number.isInteger(game.os) && game.ms > 0 && game.os > 0 && game.ms <= _maxReg && game.os <= _maxReg)) return;
    scored5.push(game.ms);
    allowed5.push(game.os);
    overallGameRows.push({
      eventId: String(game.eventId || ""), date: game.date || null,
      competitionId: game.competitionId || null, competitionName: game.competitionName || "",
      teamId: String(game.teamId || ""), opponentId: String(game.opponentId || ""),
      completed: game.completed === true, provider: game.provider || "",
      paceAudit: game.paceAudit || null, venue: game.venue || null,
      myFT: game.ms, oppFT: game.os, regulationScore: game.ms, opponentRegulationScore: game.os,
      h1: Number.isInteger(game.h1m) && Number.isInteger(game.h1o) && game.h1m > 0 && game.h1o > 0 ? game.h1m : null,
      oh1: Number.isInteger(game.h1m) && Number.isInteger(game.h1o) && game.h1m > 0 && game.h1o > 0 ? game.h1o : null,
      h2: Number.isInteger(game.h1m) && game.h1m > 0 ? game.ms - game.h1m : null,
      oh2: Number.isInteger(game.h1o) && game.h1o > 0 ? game.os - game.h1o : null,
      q1: Array.isArray(game.qMine) && game.qMine.length === 4 ? game.qMine[0] : null,
      q2: Array.isArray(game.qMine) && game.qMine.length === 4 ? game.qMine[1] : null,
      q3: Array.isArray(game.qMine) && game.qMine.length === 4 ? game.qMine[2] : null,
      q4: Array.isArray(game.qMine) && game.qMine.length === 4 ? game.qMine[3] : null,
      oppQ1: Array.isArray(game.qOpp) && game.qOpp.length === 4 ? game.qOpp[0] : null,
      oppQ2: Array.isArray(game.qOpp) && game.qOpp.length === 4 ? game.qOpp[1] : null,
      oppQ3: Array.isArray(game.qOpp) && game.qOpp.length === 4 ? game.qOpp[2] : null,
      oppQ4: Array.isArray(game.qOpp) && game.qOpp.length === 4 ? game.qOpp[3] : null,
    });
    scoredDates5.push(game.date || null);
    allowedDates5.push(game.date || null);
    if (Array.isArray(game.qMine) && game.qMine.length === 4 && Array.isArray(game.qOpp) && game.qOpp.length === 4) {
      for (let _qi = 0; _qi < 4; _qi++) {
        qScored5[_qi].push(game.qMine[_qi]);
        qAllowed5[_qi].push(game.qOpp[_qi]);
      }
    }
    if (game.h1m !== null && game.h1o !== null) {
      h1Scored5.push(game.h1m);
      h1Allowed5.push(game.h1o);
      h1Scored5Dates.push(game.date || null);
      h1Allowed5Dates.push(game.date || null);
    }
    if (game.matchup) {
      if (Number.isFinite(game.matchup.paintScored)) paintScoredArr.push(game.matchup.paintScored);
      if (Number.isFinite(game.matchup.paintAllowed)) paintAllowedArr.push(game.matchup.paintAllowed);
      if (Number.isFinite(game.matchup.fbScored)) fbScoredArr.push(game.matchup.fbScored);
      if (Number.isFinite(game.matchup.fbAllowed)) fbAllowedArr.push(game.matchup.fbAllowed);
      if (Number.isFinite(game.matchup.tpa)) threePaArr.push(game.matchup.tpa);
      if (Number.isFinite(game.matchup.tpPctAllowed)) threePctAllowedArr.push(game.matchup.tpPctAllowed);
    }
  });
  const _h1Aligned = !_needH1Complete ||
    (h1Scored5.length === scored5.length && h1Allowed5.length === scored5.length);
  const _quartersAligned = !_needQComplete ||
    (qScored5.every((a) => a.length === scored5.length) && qAllowed5.every((a) => a.length === scored5.length));
  const _ftLedgerAligned = overallGameRows.length === scored5.length &&
    scored5.length === allowed5.length && overallGameRows.every((r, i) =>
      r.myFT === scored5[i] && r.oppFT === allowed5[i]);
  const _periodLedgerAligned = !_needH1Complete || overallGameRows.every((r, i) =>
    Number.isInteger(r.h1) && Number.isInteger(r.oh1) &&
    r.h1 === h1Scored5[i] && r.oh1 === h1Allowed5[i]);
  /*  season possession ledger. seasonLedgerComplete is set true only when this pass
     demonstrably covered EVERY completed event of the active season (no venue subset, no season-type pool,
     no schedule or summary failure, every season event examined and turned into a valid row, and
     row count === completed-event count). In every other case it stays false and no season rows are exposed. */
  const _seasonLedger = (function () {
    const out = { complete: false, activeSeasonId: null, rows: [], reason: "", completedEvents: 0, rowCount: 0 };
    try {
      if (requiredVenue) { out.reason = "venue_subset_pass"; return out; }
      if (_bbSeasonScope != null) { out.reason = "season_type_scoped_pool"; return out; }
      if (qSummaryErrors !== 0 || _seasonBackfill.errors !== 0) { out.reason = "summary_errors_present"; return out; }
      if (_seasonBackfill.skipped === "aborted" || _seasonBackfill.skipped === "backfill_error") { out.reason = "backfill_" + _seasonBackfill.skipped; return out; }
      if (Number(_diag.failed) > 0) { out.reason = "schedule_fetch_failed"; return out; }
      if (Number(_diag.unverifiedCompetition) > 0) { out.reason = "unverified_competition_events_excluded"; return out; }
      if (!Array.isArray(chosen) || !chosen.length) { out.reason = "no_completed_events"; return out; }
      if (chosen.some(function (g) { return !g || !String(g.seasonId || "").trim(); })) { out.reason = "events_without_season_id"; return out; }
      let newest = null, newestMs = -Infinity;
      chosen.forEach(function (g) { const t = Date.parse(String(g.date || "")); if (Number.isFinite(t) && t > newestMs) { newestMs = t; newest = g; } });
      const sid = newest ? String(newest.seasonId).trim() : "";
      if (!sid) { out.reason = "active_season_unknown"; return out; }
      out.activeSeasonId = sid;
      const seasonRefs = chosen.filter(function (g) { return String(g.seasonId).trim() === sid; });
      out.completedEvents = seasonRefs.length;
      const examined = new Set(_summaryDiagnostics.map(function (e) { return String(e.eventId || ""); }));
      _seasonBackfill.extra.forEach(function (x) { examined.add(String(x.ref.id)); });
      if (seasonRefs.some(function (g) { return !examined.has(String(g.id)); })) { out.reason = "season_events_not_all_examined"; return out; }
      const byEvent = new Map();
      _allSummaries.concat(_seasonBackfill.extra.map(function (x) { return x.game; })).forEach(function (g) {
        if (g && _isCompleteGame(g) && String(g.seasonId || "").trim() === sid) byEvent.set(String(g.eventId || ""), g);
      });
      if (seasonRefs.some(function (g) { return !byEvent.has(String(g.id)); })) { out.reason = "season_events_without_valid_row"; return out; }
      const rows = seasonRefs.map(function (ref) {
        const g = byEvent.get(String(ref.id));
        return {
          eventId: String(g.eventId || ""), date: g.date || null,
          competitionId: g.competitionId || null, competitionName: g.competitionName || "",
          seasonId: sid, seasonScopeVerified: true,
          teamId: String(g.teamId || ""), opponentId: String(g.opponentId || ""),
          completed: g.completed === true, provider: g.provider || "",
          paceAudit: g.paceAudit || null, myFT: g.ms, oppFT: g.os
        };
      });
      out.rowCount = rows.length;
      if (out.rowCount !== out.completedEvents || out.rowCount === 0) { out.reason = "row_count_does_not_match_completed_event_count"; return out; }
      out.rows = rows; out.complete = true; out.reason = "complete";
    } catch (_eSeasonLedger) { out.complete = false; out.rows = []; out.reason = "season_ledger_error"; }
    return out;
  })();
  return scored5.length >= 2
    ? {
        scored: scored5.slice(0, 5),
        allowed: allowed5.slice(0, 5),
        scored5: scored5.slice(0, 5), allowed5: allowed5.slice(0, 5),
        scoredDates5: scoredDates5.slice(0, 5), allowedDates5: allowedDates5.slice(0, 5),
        ftScoredDates5: scoredDates5.slice(0, 5), ftAllowedDates5: allowedDates5.slice(0, 5),
        eventIds5: overallGameRows.slice(0, 5).map((r) => r.eventId), overallGameRows5: overallGameRows.slice(0, 5),
        h1Scored: h1Scored5.slice(0, 5),
        h1Allowed: h1Allowed5.slice(0, 5),
        eventIds: overallGameRows.slice(0, 5).map((r) => r.eventId),
        ortg5: advancedSummaries.map((s) => s.advanced.ortg),
        drtg5: advancedSummaries.map((s) => s.advanced.drtg),
        pace5: advancedSummaries.map((s) => s.advanced.pace),
        advancedEventKeys5: advancedSummaries.map((s) => String(s.eventId || "")),
        ortgDates5: advancedSummaries.map((s) => s.date || null),
        drtgDates5: advancedSummaries.map((s) => s.date || null),
        paceDates5: advancedSummaries.map((s) => s.date || null),
        ortgDates5_h1: summaries.filter((s) => s && s.advancedH1 && !s.advancedH1.synthetic).slice(0, 5).map((s) => s.date || null),
        drtgDates5_h1: summaries.filter((s) => s && s.advancedH1 && !s.advancedH1.synthetic).slice(0, 5).map((s) => s.date || null),
        paceDates5_h1: summaries.filter((s) => s && s.advancedH1 && !s.advancedH1.synthetic).slice(0, 5).map((s) => s.date || null),
        ortg5_h1: summaries.filter((s) => s && s.advancedH1 && !s.advancedH1.synthetic).slice(0, 5).map((s) => s.advancedH1.ortg),
        drtg5_h1: summaries.filter((s) => s && s.advancedH1 && !s.advancedH1.synthetic).slice(0, 5).map((s) => s.advancedH1.drtg),
        pace5_h1: summaries.filter((s) => s && s.advancedH1 && !s.advancedH1.synthetic).slice(0, 5).map((s) => s.advancedH1.pace),
        scored5: scored5.slice(0, 5),
        allowed5: allowed5.slice(0, 5),
        qScored: qScored5.map((a) => a.slice(0, 5)),
        qAllowed: qAllowed5.map((a) => a.slice(0, 5)),
        qScored5: qScored5.map((a) => a.slice(0, 5)),
        qAllowed5: qAllowed5.map((a) => a.slice(0, 5)),
        qGames: qScored5[0].slice(0, 5).length,
        qGames5: qScored5[0].slice(0, 5).length,
        ftGames: scored5.length,
        qSummaryErrors: qSummaryErrors,
        activeSeasonId: _seasonLedger.activeSeasonId,
        seasonLedgerComplete: _seasonLedger.complete === true,
        paceAuditRowsSeason: _seasonLedger.complete === true ? _seasonLedger.rows : [],
        seasonLedgerDiagnostics: { complete: _seasonLedger.complete === true, reason: _seasonLedger.reason, activeSeasonId: _seasonLedger.activeSeasonId,
          completedEvents: _seasonLedger.completedEvents, rowCount: _seasonLedger.rowCount,
          backfillAttempted: _seasonBackfill.attempted, backfillErrors: _seasonBackfill.errors, backfillSkipped: _seasonBackfill.skipped || null },
        overallGameRows: overallGameRows.slice(0, 5),
        paceAuditRows: overallGameRows.slice(0, 5).map((r) => r.paceAudit).filter(Boolean),
        paceAuditRows5: overallGameRows.slice(0, 5).map((r) => r.paceAudit).filter(Boolean),
        inputIntegrity: {
          ok: _ftLedgerAligned && overallGameRows.length >= 5,
          overallAligned: _ftLedgerAligned,
          h1Aligned: _h1Aligned && _periodLedgerAligned,
          quartersAligned: _quartersAligned,
          completeOverall: Math.min(5, overallGameRows.length),
          completeOverall5: overallGameRows.length,
          overallGameRows: overallGameRows.slice(0, 5),
          overallGameRows5: overallGameRows.slice(0, 5),
        },
        summariesExamined: _allSummaries.length,
        completeGames: overallGameRows.length,
        selectedCompleteEventIds: overallGameRows.slice(0, 5).map((r) => r.eventId),
        summaryDiagnostics: _summaryDiagnostics.slice(),
        qHistoryAuthoritative: true,
        competitionTags: overallGameRows.slice(0, 5).map((g) => ({eventId:g.eventId,seasonType:g.seasonType??null,competitionId:g.competitionId||null,
          competitionName:g.competitionName||null,competitionClass:bbCompetitionClass(g),date:g.date||null,completed:g.completed===true,
          provider:g.provider||"espn",teamId:g.teamId||null,opponentId:g.opponentId||null})),
        competitionTags5: overallGameRows.slice(0, 5).map((g) => ({eventId:g.eventId,seasonType:g.seasonType??null,competitionId:g.competitionId||null,
          competitionName:g.competitionName||null,competitionClass:bbCompetitionClass(g),date:g.date||null,completed:g.completed===true,
          provider:g.provider||"espn",teamId:g.teamId||null,opponentId:g.opponentId||null})),
        paintScored: paintScoredArr.slice(0, 5),
        paintAllowed: paintAllowedArr.slice(0, 5),
        fbScored: fbScoredArr.slice(0, 5),
        fbAllowed: fbAllowedArr.slice(0, 5),
        threePa: threePaArr.slice(0, 5),
        threePctAllowed: threePctAllowedArr.slice(0, 5),
        scoredDates: scoredDates5.slice(0, 5),
        ftScoredDates: scoredDates5.slice(0, 5),
        allowedDates: allowedDates5.slice(0, 5),
        ftAllowedDates: allowedDates5.slice(0, 5),
        h1Scored: h1Scored5.slice(0, 5), h1Allowed: h1Allowed5.slice(0, 5),
        h1Scored5: h1Scored5.slice(0, 5), h1Allowed5: h1Allowed5.slice(0, 5),
        h1Scored5: h1Scored5.slice(0, 5), h1Allowed5: h1Allowed5.slice(0, 5),
        h1ScoredDates: h1Scored5Dates.slice(0, 5), h1AllowedDates: h1Allowed5Dates.slice(0, 5),
        h1ScoredDates5: h1Scored5Dates.slice(0, 5), h1AllowedDates5: h1Allowed5Dates.slice(0, 5),
        h1GameRows5: overallGameRows.filter((r) => Number.isInteger(r.h1) && Number.isInteger(r.oh1)).slice(0, 5),
        lastGameDate: summaries[0]?.date || null,
        lastGameCity: summaries.find(Boolean)?.venueCity || null,
        lastGameState: summaries.find(Boolean)?.venueState || null,
        venueReliable,
        sos: null,
      }
    : null;
}
/* Drops the cached team-A schedule responses used by the H2H scan so a retry really goes back to the network. */
function bbPurgeH2HCaches(base, teamAId) {
  const tA = String(teamAId);
  const schedPrefix = String(base) + ":sched:" + tA + ":";
  const urlPrefix = String(base) + "/teams/" + tA + "/schedule?";
  try { Array.from(_schedCache.keys()).forEach((k) => { if (String(k).indexOf(schedPrefix) === 0) _schedCache.delete(k); }); } catch (_e1) {}
  try { Array.from(_proxyFetchCache.keys()).forEach((k) => { if (String(k).indexOf(urlPrefix) === 0) _proxyFetchCache.delete(k); }); } catch (_e2) {}
  try { Array.from(_bbRdInflight.keys()).forEach((k) => { if (String(k).indexOf(urlPrefix) === 0) _bbRdInflight.delete(k); }); } catch (_e3) {}
}
/* H2H loader with retries. "Really no H2H" gets one clean retry (covers a stale/empty cached response);
   "some requests failed" gets up to two retries. Stops at once if the match was changed/aborted. */
async function bbFetchH2HWithRetry(base, teamAId, teamBId, leagueKey) {
  let games = [];
  for (let attempt = 0; attempt <= 2; attempt++) {
    try { games = await fetchH2HCore(base, teamAId, teamBId, leagueKey); }
    catch (e) {
      logDebug("H2H fetch attempt failed", e);
      games = [];
      try { Object.defineProperty(games, "bbIncomplete", { value: true, enumerable: false, configurable: true }); } catch (_eD) {}
    }
    if (!Array.isArray(games)) games = [];
    if (window.__abortSignal && window.__abortSignal.aborted) return games;
    const clean = !games.bbIncomplete;
    if (games.length >= 2 && clean) return games;
    if (clean && attempt >= 1) break;
    if (attempt >= 2) break;
    bbPurgeH2HCaches(base, teamAId);
    await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    if (window.__abortSignal && window.__abortSignal.aborted) return games;
  }
  return games;
}
/* Safety net used by Auto Parlay (and callable by anything else): if the H2H boxes are still empty after a fetch,
   load H2H once more for the selected match before the engine runs. ESPN-based leagues only. */
async function bbEnsureH2HLoaded() {
  try {
    const val = (id) => String((document.getElementById(id) || {}).value || "").trim();
    if (val("aFTH2H") && val("bFTH2H")) return true;
    const league = String((document.getElementById("leagueSelect") || {}).value || "");
    const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : league.toLowerCase();
    if (lk === "ncaa" || lk === "ncaaw") return false;
    if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league)) return false;
    if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) return false;
    if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) return false;
    const slug = typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(league) : "";
    const idA = selectedTeamIds && selectedTeamIds.A, idB = selectedTeamIds && selectedTeamIds.B;
    if (!slug || !idA || !idB) return false;
    const base = "https://site.api.espn.com/apis/site/v2/sports/basketball/" + slug;
    const gen = window.__bbMatchGen || 0;
    bbPurgeH2HCaches(base, idA);
    const games = await bbFetchH2HWithRetry(base, idA, idB, league);
    if ((window.__bbMatchGen || 0) !== gen) return false;
    const res = bbApplyAutoH2HToBoxes(games, idA, {
      isTeamA: (id) => normalizeId(id) === String(idA),
      isStillValid: () => (window.__bbMatchGen || 0) === gen
    });
    if (!res || !res.ok) return false;
    try { if (AppState.context && AppState.context.data) AppState.context.data.h2hGames = (res.sameGames || []).slice(0, 5); } catch (_eC) {}
    return true;
  } catch (e) { try { logDebug("bbEnsureH2HLoaded failed", e); } catch (_e) {} return false; }
}
async function fetchH2HCore(base, teamAId, teamBId, leagueKey) {
  if (
    teamAId == null ||
    teamBId == null ||
    String(teamAId) === "undefined" ||
    String(teamBId) === "undefined" ||
    !base ||
    String(base).includes("/undefined")
  ) {
    engineDebug("fetchH2HCore skipped — missing team ids or base", {
      teamAId,
      teamBId,
      leagueKey,
    });
    return [];
  }
  const rules = getLeagueFetchRulesForLeague(leagueKey);
  if (!rules) return [];
  const _verifiedRegP = getLeagueRegulationPeriods(leagueKey);
  const tA = String(teamAId);
  const tB = String(teamBId);
  const currentSeason = getCurrentSeasonYear(leagueKey);
  const lookbackYears = getParam("h2hLookbackSeasons", leagueKey, "ft") ?? 4;
  const HARD_MIN_TS =
    typeof BB_GAME_HISTORY_MIN_TS === "number"
      ? BB_GAME_HISTORY_MIN_TS
      : new Date(2022, 0, 1).getTime();
  const minSeason = Math.min(currentSeason - lookbackYears, 2022);
  const minDateTs = HARD_MIN_TS;
  const scheduleJobs = [];
  const scheduleJobTypes = [];
  /* H2H RELIABILITY: a request that fails (timeout / flaky mobile network) used to be swallowed and the pairing was then
     treated as "no H2H", which makes every pick NO PLAY (>= 2 valid H2H meetings are mandatory). Failures are now counted
     so the caller can tell "really no H2H" from "H2H failed to load" and retry. */
  const _h2hHealth = { scheduleFailed: 0, summaryFailed: 0, scheduleOk: 0 };
  const _h2hAbortedNow = () => !!(window.__abortSignal && window.__abortSignal.aborted);
  const _h2hFlag = (arr) => {
    try {
      Object.defineProperty(arr, "bbH2HHealth", { value: _h2hHealth, enumerable: false, configurable: true });
      Object.defineProperty(arr, "bbIncomplete", { value: _h2hHealth.scheduleFailed > 0 || _h2hHealth.summaryFailed > 0, enumerable: false, configurable: true });
    } catch (_eFlag) {}
    return arr;
  };
  const _bbCurST = (getCurrentCompetitionIdentity(leagueKey) || {}).seasonType;
  const _bbScanTypes = _bbCurST != null ? [String(_bbCurST)] : rules.h2hScheduleTypes.map(String);
  for (let season = currentSeason; season >= minSeason; season--) {
    for (const stype of _bbScanTypes) {
      const key = `${base}:sched:${tA}:${season}:${stype}`;
      const _bbPh = (window.__bbPrimedH2H && window.__bbPrimedH2H.exp > Date.now()) ? window.__bbPrimedH2H.map[key] : null;
      const req = _bbPh ? Promise.resolve(_bbPh) : _schedCache.has(key)
        ? _schedCache.get(key)
        : (() => {
            const p = proxyFetch(
              `${base}/teams/${teamAId}/schedule?season=${season}&seasontype=${stype}`,
            ).catch((err) => {
              _schedCache.delete(key);
              throw err;
            });
            cacheSet(_schedCache, key, p);
            return p;
          })();
      scheduleJobs.push(
        req.then((v) => { _h2hHealth.scheduleOk++; return v; }, (err) => {
          _h2hHealth.scheduleFailed++;
          logDebug("fetchH2HCore schedule scan failed", err);
          return null;
        }),
      );
      scheduleJobTypes.push(Number(stype));
    }
  }
  const schedulePayloads = await Promise.all(scheduleJobs);
  const candidateMap = new Map();
  schedulePayloads.forEach((r, _pIdx) => {
    if (!r) return;
    const _jobST = scheduleJobTypes[_pIdx];
    const events = [...(r?.events || []), ...(r?.team?.schedule?.events || [])];
    events.forEach((ev) => {
      const comp = ev?.competitions?.[0];
      if (!ev?.id || !comp) return;
      const done = !bbEspnNotPlayed(comp?.status) && !!(comp?.status?.type?.completed || comp?.status?.type?.name === "STATUS_FINAL" || comp?.status?.type?.state === "post");
      if (!done) return;
      const _bbStRaw = bbCoerceSeasonType(ev?.seasonType?.type ?? ev?.season?.type);
      const _bbSt = _bbStRaw != null ? _bbStRaw : bbCoerceSeasonType(_jobST);
      if (_bbCurST != null && _bbSt != null && _bbSt !== Number(_bbCurST)) return;
      const competitors = comp?.competitors || [];
      if (competitors.length < 2) return;
      const hasA = competitors.some((c) => matchesTeam(c, tA));
      const hasB = competitors.some((c) => matchesTeam(c, tB));
      if (!hasA || !hasB) return;
      const rawDate = ev?.date || comp?.date || "";
      const gameTs = rawDate ? Date.parse(rawDate) : NaN;
      if (bbStrictFinite(gameTs) && gameTs < minDateTs) return;
      candidateMap.set(String(ev.id), {
        id: String(ev.id),
        date: rawDate,
        seasonType: Number.isFinite(_bbSt) ? _bbSt : null,
        leagueId: ev?.league?.id || ev?.league?.slug || "",
        seasonId: ev?.season?.id || ev?.season?.year || "",
        tournamentId: ev?.tournament?.id || ev?.tournament?.slug || comp?.tournament?.id || comp?.tournament?.slug || "",
        payloadSeasonType: _bbStRaw,
      });
    });
  });
  if (!candidateMap.size) return _h2hFlag([]);
  let refs = [...candidateMap.values()]
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  try {
    let _h2hAsOf =
      (typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null)) ||
      "";
    if (!_h2hAsOf && typeof getCurrentFixtureMeta === "function") {
      const _fmH = getCurrentFixtureMeta();
      _h2hAsOf = (_fmH && (_fmH.eventDate || _fmH.predictionDate || _fmH.asOf || _fmH.date)) || "";
    }
    if (_h2hAsOf && typeof filterEventsAsOf === "function") {
      refs = filterEventsAsOf(refs, _h2hAsOf);
    }
  } catch (_eAsOfH2H) {}
  refs = refs.slice(0, 5);
  const summaries = await Promise.all(
    refs.map(async (ref) => {
      try {
        const key = `${base}:sum:${ref.id}`;
        let data = null;
        for (let _attempt = 0; _attempt < 3; _attempt++) {
          try {
            data = await (_summaryCache.has(key)
              ? _summaryCache.get(key)
              : (() => {
                  const p = proxyFetch(`${base}/summary?event=${ref.id}`).catch((err) => {
                    _summaryCache.delete(key);
                    throw err;
                  });
                  cacheSet(_summaryCache, key, p);
                  return p;
                })());
            break;
          } catch (_eSum) {
            if (_h2hAbortedNow() || _attempt >= 2) { _h2hHealth.summaryFailed++; throw _eSum; }
            try { _summaryCache.delete(key); } catch (_eDel) {}
            await new Promise((r) => setTimeout(r, 350 * (_attempt + 1)));
          }
        }
        const hc = data?.header?.competitions?.[0];
        if (!hc) return null;
        const done = !bbEspnNotPlayed(hc?.status) && !!(hc?.status?.type?.completed || hc?.status?.type?.name === "STATUS_FINAL" || hc?.status?.type?.state === "post");
        if (!done) return null;
        const gameDate = hc?.date || ref.date || "";
        const gameTs = gameDate ? Date.parse(gameDate) : NaN;
        if (bbStrictFinite(gameTs) && gameTs < minDateTs) return null;
        const competitors = hc?.competitors || [];
        const cA = competitors.find((c) => matchesTeam(c, tA));
        const cB = competitors.find((c) => matchesTeam(c, tB));
        if (!cA || !cB) return null;
        const lA = cA?.linescores || [];
        const lB = cB?.linescores || [];
        let sA = readVal(cA?.score);
        let sB = readVal(cB?.score);
        if ((!bbStrictFinite(sA) || sA <= 0) && lA.length) {
          sA = lA.reduce((t, p) => t + readVal(p), 0);
        }
        if ((!bbStrictFinite(sB) || sB <= 0) && lB.length) {
          sB = lB.reduce((t, p) => t + readVal(p), 0);
        }
        if (!bbStrictFinite(sA) || !bbStrictFinite(sB) || sA <= 0 || sB <= 0) return null;
        let regA = sA, regB = sB;
        if ((_verifiedRegP === 4 || _verifiedRegP === 2) && lA.length > _verifiedRegP && lB.length > _verifiedRegP) {
          const _totA = lA.reduce((t, p) => t + readVal(p), 0), _totB = lB.reduce((t, p) => t + readVal(p), 0);
          if (Number.isFinite(_totA) && Number.isFinite(_totB) && Math.abs(_totA - sA) < 0.5 && Math.abs(_totB - sB) < 0.5) {
            regA = lA.slice(0, _verifiedRegP).reduce((t, p) => t + readVal(p), 0);
            regB = lB.slice(0, _verifiedRegP).reduce((t, p) => t + readVal(p), 0);
            if (!(Number.isFinite(regA) && regA > 0 && Number.isFinite(regB) && regB > 0)) { regA = sA; regB = sB; }
          }
        }
        let h1A = NaN;
        let h1B = NaN;
        let h2A = NaN;
        let h2B = NaN;
        if (lA.length && lB.length) {
          if (_verifiedRegP === 4) {
            h1A = lA.length >= 2 ? readVal(lA[0]) + readVal(lA[1]) : NaN;
            h1B = lB.length >= 2 ? readVal(lB[0]) + readVal(lB[1]) : NaN;
          } else if (_verifiedRegP === 2) {
            [h1A, h1B] = extractFirstHalf(lA, lB);
            h2A = lA.length >= 2 ? readVal(lA[1]) : NaN;
            h2B = lB.length >= 2 ? readVal(lB[1]) : NaN;
            if (![h1A, h1B, h2A, h2B].every(function (v) { return bbStrictFinite(v) && Number(v) >= 0; }) ||
                Math.abs(Number(h1A) + Number(h2A) - Number(regA)) >= 0.5 ||
                Math.abs(Number(h1B) + Number(h2B) - Number(regB)) >= 0.5) { h2A = NaN; h2B = NaN; }
          }
        }
        const _h2hStage = bbCoerceSeasonType(ref.seasonType) ?? bbCoerceSeasonType(data?.header?.season?.type) ?? null;
        const _h2hSeason = data?.header?.season || {};
        /* The event's own identity needs the stage the provider actually reported for THIS event; the request's
           season-type query parameter is not evidence. Without it the event carries no competition id. */
        const _h2hPayloadStage = bbCoerceSeasonType(ref.payloadSeasonType) ?? bbCoerceSeasonType(data?.header?.season?.type) ?? null;
        const _h2hCompetitionId = _h2hPayloadStage == null ? "" : bbEspnCompetitionIdentity({
          league: { id: ref.leagueId || "", slug: (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(leagueKey) : "") || leagueKey },
          season: { id: ref.seasonId || _h2hSeason.id || _h2hSeason.year || "", year: _h2hSeason.year || ref.seasonId || "" },
          seasonType: _h2hPayloadStage,
          tournament: ref.tournamentId ? { id: ref.tournamentId } : undefined,
        }, { season: { id: ref.seasonId || _h2hSeason.id || _h2hSeason.year || "" } }, leagueKey,
        { season: ref.seasonId || _h2hSeason.id || _h2hSeason.year || "", stype: _h2hPayloadStage });
        const _h2hSelectedIds = bbH2HSelectedCompetitionIds(leagueKey, null, []);
        return {
          eventId: ref.id,
          teamAId: tA,
          teamBId: tB,
          scoreA: Math.round(regA),
          scoreB: Math.round(regB),
          h1A: Math.round(h1A),
          h1B: Math.round(h1B),
          h2A: bbStrictFinite(h2A) ? Math.round(h2A) : NaN,
          h2B: bbStrictFinite(h2B) ? Math.round(h2B) : NaN,
          qA: (_verifiedRegP === 4 && lA.length >= 4) ? bbQuartersFromArr([0, 1, 2, 3].map((i) => readVal(lA[i])), regA) : null,
          qB: (_verifiedRegP === 4 && lB.length >= 4) ? bbQuartersFromArr([0, 1, 2, 3].map((i) => readVal(lB[i])), regB) : null,
          date: gameDate,
          seasonType: _h2hStage,
          seasonId: ref.seasonId || _h2hSeason.id || _h2hSeason.year || null,
          competitionId: bbH2HCleanId(_h2hCompetitionId),
          competition: String(leagueKey || ""), competitionName: String(leagueKey || ""),
          competitionScoped: bbH2HVerifyEventCompetition(_h2hCompetitionId, _h2hSelectedIds).verified,
        };
      } catch (e) {
        logDebug("fetchH2HCore summary failed", e);
        return null;
      }
    }),
  );
  return _h2hFlag(summaries
    .filter(Boolean)
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
    .slice(0, 5));
}
const BB_NCAA_API_ROOT = "https://ncaa-api.henrygd.me";
const BB_NCAA_DIVISIONS = ["d1", "d2", "d3"];
const BB_NCAA_CACHE = window.__bbNcaaScheduleCache || (window.__bbNcaaScheduleCache = {});
let BB_NCAA_LAST_REQUEST_AT = 0;
let BB_NCAA_REQUEST_QUEUE = Promise.resolve();
// BB-SECTION-0017-C END | NAME=TEAM SEARCH SCHEDULE WORKER AND PRIMARY HISTORY FETCHING
// BB-SECTION-0017-D START | NAME=NCAA SCHEDULE TEAM HISTORY H2H AND BOXSCORE ENRICHMENT
/* BB-FUNCTION-INVENTORY START | OWNER=BB-SECTION-0017-D | COUNT=48 */
/* F1709 | bbNCAARequest | BB-SECTION-0017-D | lines 042081-042094 | function declaration | role=fetcher; async | inputs=(path) | output=1 value return(s); 1 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1710 | run | BB-SECTION-0017-D | lines 042111-042119 | arrow function | role=orchestration; async | inputs=(none) | output=1 value return(s); 1 return statement(s) | called=YES, 13 static name-based call reference(s) | dependencies=now, proxyFetch */
/* F1711 | bbNCAASeasonYears | BB-SECTION-0017-D | lines 042095-042102 | function declaration | role=utility | inputs=(asOfMs) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=now */
/* F1712 | bbNCAANormalizeName | BB-SECTION-0017-D | lines 042103-042108 | function declaration | role=utility | inputs=(value) | output=2 value return(s); 2 return statement(s) | called=YES, 11 static name-based call reference(s) | dependencies=normalizeTeamName */
/* F1713 | bbNCAATeamNames | BB-SECTION-0017-D | lines 042109-042115 | function declaration | role=utility | inputs=(team) | output=2 value return(s); 2 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=none statically matched */
/* F1714 | bbNCAAContestList | BB-SECTION-0017-D | lines 042116-042129 | function declaration | role=utility | inputs=(payload) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=walk */
/* F1715 | walk | BB-SECTION-0017-D | lines 042149-042156 | arrow function | role=utility | inputs=(v, depth) | output=no value returned; 2 bare return statement(s) | called=YES, 15 static name-based call reference(s) | dependencies=add, push */
/* F1716 | bbNCAAScore | BB-SECTION-0017-D | lines 042130-042133 | function declaration | role=calculation | inputs=(x) | output=1 value return(s); 1 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1717 | bbNCAACompleted | BB-SECTION-0017-D | lines 042134-042144 | function declaration | role=utility | inputs=(g, asOf) | output=5 value return(s); 5 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=parse, now */
/* F1718 | bbNCAAPeriodIndex | BB-SECTION-0017-D | lines 042145-042157 | function declaration | role=utility | inputs=(value, allowOrdinalHalfPeriods) | output=7 value return(s); 7 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1719 | bbNCAAExtractHalves | BB-SECTION-0017-D | lines 042158-042211 | function declaration | role=utility | inputs=(payload, mine, opp, includeSecondHalf, allowOrdinalHalfPeriods) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=read, get */
/* F1720 | teamOf | BB-SECTION-0017-D | lines 042191-042203 | arrow function | role=utility | inputs=(label, id, inherited) | output=5 value return(s); 5 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbNCAATokenScore */
/* F1721 | read | BB-SECTION-0017-D | lines 042204-042231 | arrow function | role=utility | inputs=(v, depth, inheritedTeam, inheritedPeriod) | output=no value returned; 2 bare return statement(s) | called=YES, 10 static name-based call reference(s) | dependencies=teamOf, bbNCAAPeriodIndex, bbNCAAScore, get, set */
/* F1722 | bbNCAAStatNumber | BB-SECTION-0017-D | lines 042215-042222 | function declaration | role=calculation | inputs=(value) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1723 | bbNCAAFlattenStatMap | BB-SECTION-0017-D | lines 042223-042248 | function declaration | role=calculation | inputs=(source) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=walk */
/* F1724 | walk | BB-SECTION-0017-D | lines 042254-042274 | arrow function | role=utility | inputs=(v, depth) | output=no value returned; 2 bare return statement(s) | called=YES, 15 static name-based call reference(s) | dependencies=none statically matched */
/* F1725 | bbNCAAStatsMapForTeam | BB-SECTION-0017-D | lines 042249-042290 | function declaration | role=calculation | inputs=(stats) | output=1 value return(s); 1 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=bbNCAAFlattenStatMap, getPair, get */
/* F1726 | norm | BB-SECTION-0017-D | lines 065603-065603 | arrow function | role=utility | inputs=(x) | output=implicit expression value | called=YES, 49 static name-based call reference(s) | dependencies=none statically matched */
/* F1727 | getRaw | BB-SECTION-0017-D | lines 042281-042285 | arrow function | role=utility | inputs=(aliases) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=find */
/* F1728 | get | BB-SECTION-0017-D | lines 042286-042286 | arrow function | role=utility | inputs=(aliases) | output=1 value return(s); 1 return statement(s) | called=YES, 256 static name-based call reference(s) | dependencies=getRaw, bbNCAAStatNumber */
/* F1729 | getPair | BB-SECTION-0017-D | lines 042287-042292 | arrow function | role=utility | inputs=(aliases) | output=2 value return(s); 2 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=getRaw */
/* F1730 | bbNCAAExtractTeamBoxscore | BB-SECTION-0017-D | lines 042291-042324 | function declaration | role=fetcher | inputs=(payload, mine, opp) | output=2 value return(s); 2 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=targetId, walk, find */
/* F1731 | targetId | BB-SECTION-0017-D | lines 042321-042321 | arrow function | role=utility | inputs=(team) | output=implicit expression value | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1732 | walk | BB-SECTION-0017-D | lines 042325-042348 | arrow function | role=utility | inputs=(v, depth) | output=no value returned; 2 bare return statement(s) | called=YES, 15 static name-based call reference(s) | dependencies=bbNCAAFlattenStatMap, add, push, bbNCAAStatsMapForTeam */
/* F1733 | bbNCAAOvertimeStatus | BB-SECTION-0017-D | lines 042325-042348 | function declaration | role=calculation | inputs=(game, boxscore, leagueKey) | output=7 value return(s); 7 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=addSignals, normalizeLeagueKey */
/* F1734 | addSignals | BB-SECTION-0017-D | lines 042356-042360 | arrow function | role=calculation | inputs=(obj) | output=no value returned; 1 bare return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1735 | bbNCAACanonicalTeamStats | BB-SECTION-0017-D | lines 042349-042356 | function declaration | role=calculation | inputs=(stats) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbPaceAuditReadInputs */
/* F1736 | bbNCAAMergeTeamStatsPayloads | BB-SECTION-0017-D | lines 042357-042389 | function declaration | role=calculation | inputs=(parsedSides) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=toMap */
/* F1737 | toMap | BB-SECTION-0017-D | lines 042401-042416 | arrow function | role=utility | inputs=(x) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1738 | bbNCAAGetTeamBoxscore | BB-SECTION-0017-D | lines 042390-042447 | function declaration | role=fetcher; async | inputs=(game, mine, opp, leagueKey) | output=7 value return(s); 7 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=now, markFailure, join, bbNCAAExtractTeamBoxscore, push, bbNCAAMergeTeamStatsPayloads, bbPaceAuditReadInputs, plus 1 more */
/* F1739 | markFailure | BB-SECTION-0017-D | lines 042425-042425 | arrow function | role=utility | inputs=(reason) | output=1 value return(s); 1 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=now */
/* F1740 | walk | BB-SECTION-0017-D | lines 042437-042442 | arrow function | role=utility | inputs=(v, depth) | output=no value returned; 2 bare return statement(s) | called=YES, 15 static name-based call reference(s) | dependencies=push */
/* F1741 | bbNCAAGetHalves | BB-SECTION-0017-D | lines 042448-042498 | function declaration | role=utility; async | inputs=(game, mine, opp, includeSecondHalf, league) | output=5 value return(s); 5 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbNCAANormalizeName, getLeagueRegulationPeriods, join, bbNCAAExtractHalves, bbNCAARequest, resolve */
/* F1742 | bbNCAAAsOfMs | BB-SECTION-0017-D | lines 042499-042510 | function declaration | role=utility | inputs=(none) | output=3 value return(s); 3 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=resolvePredictionAsOf, bbParseEventTimeMs, getCurrentFixtureMeta */
/* F1743 | bbNCAATokenScore | BB-SECTION-0017-D | lines 042511-042521 | function declaration | role=calculation | inputs=(target, candidate) | output=6 value return(s); 6 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=split, bbNCAANormalizeName, join */
/* F1744 | bbNCAASyntheticTeamId | BB-SECTION-0017-D | lines 042522-042532 | function declaration | role=utility | inputs=(sport, division, canonical) | output=2 value return(s); 2 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=bbNCAANormalizeName */
/* F1745 | bbNCAALoadBundle | BB-SECTION-0017-D | lines 042533-042571 | function declaration | role=storage; async | inputs=(sport, asOfMs, options) | output=2 value return(s); 2 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=bbNCAASeasonYears, join, now, bbNCAARequest, bbNCAAContestList, push */
/* F1746 | bbNCAAMatchDivision | BB-SECTION-0017-D | lines 042572-042602 | function declaration | role=utility | inputs=(teamName, bundle, asOfMs) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=bbStrictFinite */
/* F1747 | bbNCAAResolvePair | BB-SECTION-0017-D | lines 042603-042679 | function declaration | role=utility | inputs=(teamAName, teamBName, leagueKey) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=normalizeLeagueKey */
/* F1748 | bbNCAAGetTeamRosterNames | BB-SECTION-0017-D | lines 042680-042692 | function declaration | role=utility | inputs=(contests, asOfMs) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbStrictFinite */
/* F1749 | bbNCAAStartAdvancedEnrichment | BB-SECTION-0017-D | lines 042693-042754 | function declaration | role=orchestration | inputs=(stats, teamId, leagueKey) | output=3 value return(s); 3 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=resolve, all */
/* F1750 | bbNCAAFetchHistory | BB-SECTION-0017-D | lines 042755-042904 | function declaration | role=fetcher | inputs=(teamId, teamName, requiredVenue, leagueKey) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1751 | isTarget | BB-SECTION-0017-D | lines 042793-042793 | arrow function | role=utility | inputs=(t) | output=implicit expression value | called=NO direct name-based call found; may be callback/export/event/property | dependencies=bbNCAATeamNames */
/* F1752 | periodRows | BB-SECTION-0017-D | lines 042859-042862 | arrow function | role=renderer | inputs=(kind) | output=implicit expression value | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1753 | buildVenueHistory | BB-SECTION-0017-D | lines 042877-042902 | arrow function | role=fetcher | inputs=(venueKey) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1754 | makeRow | BB-SECTION-0017-D | lines 042881-042885 | arrow function | role=renderer | inputs=(g) | output=implicit expression value | called=NO direct name-based call found; may be callback/export/event/property | dependencies=none statically matched */
/* F1755 | fetchNcaaSchedule | BB-SECTION-0017-D | lines 042905-042907 | function declaration | role=fetcher; async | inputs=(base, teamId, requiredVenue, allowFallback, leagueKey, teamName) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=bbNCAAFetchHistory */
/* F1756 | fetchNcaaH2H | BB-SECTION-0017-D | lines 042908-042952 | function declaration | role=fetcher; async | inputs=(base, teamAId, teamBId, leagueKey, statsA, statsB) | output=4 value return(s); 4 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=getCurrentFixtureMeta, bbParseEventTimeMs, normalizeLeagueKey, bbModelCompetitionId */
/* BB-FUNCTION-INVENTORY END | OWNER=BB-SECTION-0017-D */
async function bbNCAARequest(path) {
  const run = async () => {
    const wait = Math.max(0, 430 - (Date.now() - BB_NCAA_LAST_REQUEST_AT));
    if (wait) await new Promise(resolve => setTimeout(resolve, wait));
    BB_NCAA_LAST_REQUEST_AT = Date.now();
    const url = BB_NCAA_API_ROOT + String(path || "");
    const data = await proxyFetch(url, 20000);
    if (!data || typeof data !== "object") throw new Error("NCAA source returned an invalid response.");
    return data;
  };
  const task = BB_NCAA_REQUEST_QUEUE.then(run, run);
  BB_NCAA_REQUEST_QUEUE = task.catch(() => null);
  return task;
}
function bbNCAASeasonYears(asOfMs) {
  const d = new Date(Number(asOfMs) || Date.now());
  const year = d.getUTCFullYear(), month = d.getUTCMonth();
  const current = month >= 7 ? year + 1 : year;
  // Include the current and two prior season years so five-game windows can be completed
  // from the same verified NCAA division when a team has a short current-season sample.
  return [current, current - 1, current - 2];
}
function bbNCAANormalizeName(value) {
  try {
    return String(typeof normalizeTeamName === "function" ? normalizeTeamName(value) : value || "")
      .toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
  } catch (_e) { return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
}
function bbNCAATeamNames(team) {
  if (!team || typeof team !== "object") return [];
  const n = team.names || {};
  return [...new Set([team.nameShort, team.name6Char, team.name, team.teamName, team.school,
    team.institution, team.institutionName, team.schoolName, team.fullName, team.longName, team.seoname, team.seoName,
    n.full, n.short, n.seo, team.description].map(bbNCAANormalizeName).filter(Boolean))];
}
function bbNCAAContestList(payload) {
  const direct = payload && (payload.data && payload.data.contests || payload.contests || payload.games);
  if (Array.isArray(direct)) return direct;
  const out = [], seen = new Set();
  const walk = (v, depth) => {
    if (!v || typeof v !== "object" || depth > 8) return;
    if (Array.isArray(v)) { v.forEach(x => walk(x, depth + 1)); return; }
    if (Array.isArray(v.teams) && v.teams.length >= 2 && (v.contestId != null || v.gameID != null || v.id != null)) {
      const k = String(v.contestId || v.gameID || v.id); if (!seen.has(k)) { seen.add(k); out.push(v); }
    }
    Object.keys(v).forEach(k => walk(v[k], depth + 1));
  };
  walk(payload, 0); return out;
}
function bbNCAAScore(x) {
  const v = x && typeof x === "object" ? (x.score ?? x.points ?? x.finalScore ?? x.value) : x;
  return v != null && /^\d{1,3}$/.test(String(v).trim()) ? Number(v) : NaN;
}
function bbNCAACompleted(g, asOf) {
  if (!g || typeof g !== "object") return false;
  const stateOf = v => v && typeof v === "object" ? [v.state,v.name,v.description,v.shortName,v.displayName,v.abbreviation,v.code,v.type && (typeof v.type === "object" ? (v.type.state || v.type.name || v.type.description) : v.type)].filter(x=>x!=null).join(" ") : String(v == null ? "" : v);
  const state = [g.gameState,g.status,g.statusText,g.gameStatus,g.state,g.statusDetail].map(stateOf).filter(Boolean).join(" ").toUpperCase();
  const finalFlag = g.completed === true || g.isFinal === true || g.isComplete === true || !!(g.status && typeof g.status === "object" && (g.status.completed === true || g.status.type && g.status.type.completed === true));
  if (!finalFlag && !/(?:^|[^A-Z0-9])(?:F|FINAL|COMPLETE|COMPLETED|STATUS_FINAL|FINISHED|POST)(?:$|[^A-Z0-9])/.test(state)) return false;
  const date = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(g.startDate || g.date || g.gameDate || g.startDateTime || g.dateTime || g.startTimestamp) : Date.parse(String(g.startDate || g.date || g.gameDate || ""));
  if (!Number.isFinite(date) || date >= Number(asOf || Date.now())) return false;
  const teams = Array.isArray(g.teams) ? g.teams : [];
  if (teams.length < 2) return false;
  const vals = teams.slice(0, 2).map(bbNCAAScore);
  return vals.every(v => Number.isInteger(v) && v > 0 && v <= 250);
}
function bbNCAAPeriodIndex(value, allowOrdinalHalfPeriods) {
  const s = String(value == null ? "" : value).toLowerCase().replace(/[_-]+/g, " ");
  if (/overtime|\bot\b|extra period/.test(s)) return null;
  if (/first half|1st half|half 1|\b1h\b|\bh1\b|^first$/.test(s)) return 1;
  if (/second half|2nd half|half 2|\b2h\b|\bh2\b|^second$/.test(s)) return 2;
  if (allowOrdinalHalfPeriods === true) {
    if (/period 1|period one|\b1st\b/.test(s)) return 1;
    if (/period 2|period two|\b2nd\b/.test(s)) return 2;
    const n = Number(s.trim());
    if (n === 1 || n === 2) return n;
  }
  return null;
}
function bbNCAAExtractHalves(payload, mine, opp, includeSecondHalf = true, allowOrdinalHalfPeriods = true) {
  const teamAliases = [mine, opp].map(t => new Set(bbNCAATeamNames(t)));
  const teamIds = [mine, opp].map(t => new Set([t && (t.id || t.teamId || t.teamID), t && t.team && (t.team.id || t.team.teamId)].filter(x => x != null).map(String)));
  const values = [new Map(), new Map()];
  const conflicted = [new Set(), new Set()];
  const teamOf = (label, id, inherited) => {
    if (id != null) {
      const key = String(id);
      if (teamIds[0].has(key)) return 0;
      if (teamIds[1].has(key)) return 1;
    }
    const names = [label, inherited].filter(x => x != null).map(bbNCAANormalizeName);
    for (const n of names) {
      if (teamAliases[0].has(n) || bbNCAATokenScore(mine && (mine.name || mine.school || mine.schoolName), n) >= 80) return 0;
      if (teamAliases[1].has(n) || bbNCAATokenScore(opp && (opp.name || opp.school || opp.schoolName), n) >= 80) return 1;
    }
    return null;
  };
  const putPeriod = (teamIdx, periodLabel, rawScore) => {
    if (teamIdx == null) return;
    const pi = bbNCAAPeriodIndex(periodLabel, allowOrdinalHalfPeriods);
    if (pi == null || (includeSecondHalf === false && pi === 2)) return;
    const score = bbNCAAScore(rawScore);
    if (!Number.isInteger(score) || score < 0 || score > 150 || conflicted[teamIdx].has(pi)) return;
    const prior = values[teamIdx].get(pi);
    if (prior == null || prior === score) values[teamIdx].set(pi, score);
    else { values[teamIdx].delete(pi); conflicted[teamIdx].add(pi); }
  };
  const periodArrayKeys = /^(?:periods?|linescores?|line.?scores|period.?scores?|scores.?by.?periods?|period.?points|scoring.?periods?|halves|half.?scores?|half.?points)$/i;
  const periodLabelOf = item => item && typeof item === "object"
    ? (item.periodName || item.periodLabel || item.periodDisplayName || item.periodNumber || item.periodIndex || item.period || item.half || item.halfNumber || item.segment || item.name || item.label || item.number)
    : null;
  const periodScoreOf = item => item && typeof item === "object"
    ? (item.score ?? item.points ?? item.pts ?? item.periodScore ?? item.totalPoints ?? item.value)
    : item;
  const read = (v, depth, inheritedTeam, inheritedPeriod) => {
    if (!v || typeof v !== "object" || depth > 11) return;
    if (Array.isArray(v)) { v.forEach(x => read(x, depth + 1, inheritedTeam, inheritedPeriod)); return; }
    const teamObj = v.team && typeof v.team === "object" ? v.team : null;
    const hasTeamPeriodShape = Array.isArray(v.periods) || Array.isArray(v.linescores) || Array.isArray(v.lineScores) ||
      Array.isArray(v.periodScores) || Array.isArray(v.scoringPeriods) || Array.isArray(v.teamStats);
    const label = v.teamName || v.teamDisplayName || v.displayName || v.schoolName || v.institutionName || v.school || v.institution ||
      (typeof v.team === "string" ? v.team : null) || (teamObj && (teamObj.name || teamObj.schoolName || teamObj.shortName)) ||
      (hasTeamPeriodShape ? v.name : null);
    const id = v.teamId || v.teamID || (teamObj && (teamObj.id || teamObj.teamId));
    const teamIdx = teamOf(label, id, inheritedTeam);
    const rawPeriod = v.periodName || v.periodLabel || v.periodDisplayName || v.periodNumber || v.periodIndex || v.period || v.half || v.halfNumber || v.segment || inheritedPeriod;
    const pLabel = rawPeriod && typeof rawPeriod === "object"
      ? (rawPeriod.name || rawPeriod.description || rawPeriod.displayName || rawPeriod.label || rawPeriod.number || rawPeriod.value || inheritedPeriod)
      : rawPeriod;
    const rawScore = v.score ?? v.points ?? v.pts ?? v.periodScore ?? v.totalPoints;
    if (teamIdx != null && pLabel != null) putPeriod(teamIdx, pLabel, rawScore);
    /* Many college feeds encode regulation halves as a bare ordered array, e.g.
       teams[n].linescores = [firstHalf, secondHalf]. Read those values by index,
       but only when this league's regulation format explicitly permits ordinal halves. */
    if (teamIdx != null) {
      Object.keys(v).forEach(k => {
        const child = v[k];
        if (!periodArrayKeys.test(k) || !Array.isArray(child)) return;
        child.forEach((item, index) => {
          const explicitLabel = periodLabelOf(item);
          const labelForItem = explicitLabel != null ? explicitLabel : (allowOrdinalHalfPeriods === true ? index + 1 : null);
          if (labelForItem != null) putPeriod(teamIdx, labelForItem, periodScoreOf(item));
        });
      });
    }
    const inherited = teamIdx != null ? (teamIdx === 0 ? (mine.school || mine.schoolName || mine.name || "mine") : (opp.school || opp.schoolName || opp.name || "opponent")) : inheritedTeam;
    Object.keys(v).forEach(k => {
      const child = v[k];
      const pInherited = /period|half|line.?score/i.test(k) && child && typeof child === "object" ? (child.period || child.periodNumber || child.name || inheritedPeriod) : inheritedPeriod;
      read(child, depth + 1, inherited, pInherited);
    });
  };
  read(payload, 0, null, null);
  const h1m = values[0].get(1), h1o = values[1].get(1), h2m = values[0].get(2), h2o = values[1].get(2);
  return {
    h1m: Number.isInteger(h1m) && Number.isInteger(h1o) ? h1m : null,
    h1o: Number.isInteger(h1m) && Number.isInteger(h1o) ? h1o : null,
    h2m: includeSecondHalf === false ? null : (Number.isInteger(h2m) && Number.isInteger(h2o) ? h2m : null),
    h2o: includeSecondHalf === false ? null : (Number.isInteger(h2m) && Number.isInteger(h2o) ? h2o : null)
  };
}
/* NCAA team boxscore adapter. It consumes only event-linked teamBoxscore data returned by
   the documented NCAA game boxscore route. Missing fields remain missing; no score-derived
   possession estimates are fabricated. */
function bbNCAAStatNumber(value) {
  if (value && typeof value === "object") value = value.displayValue ?? value.value ?? value.total ?? value.amount ?? value.statValue ?? null;
  if (value == null || value === "") return NaN;
  const s = String(value).trim().replace(/,/g, "");
  const pair = s.match(/^(\d+(?:\.\d+)?)\s*[-/]\s*(\d+(?:\.\d+)?)$/);
  const n = Number(pair ? pair[1] : s);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}
function bbNCAAFlattenStatMap(source) {
  const out = {};
  const walk = (v, depth) => {
    if (!v || typeof v !== "object" || depth > 8) return;
    if (Array.isArray(v)) {
      v.forEach(item => {
        if (!item || typeof item !== "object") return;
        const name = item.statName || item.name || item.label || item.abbreviation || item.key || item.type;
        const value = item.displayValue ?? item.value ?? item.total ?? item.amount ?? item.statValue;
        if (name && value != null) out[String(name)] = value;
        walk(item, depth + 1);
      });
      return;
    }
    Object.keys(v).forEach(k => {
      const value = v[k];
      if (value == null) return;
      if (typeof value !== "object") out[k] = value;
      else if (value && (value.displayValue != null || value.value != null || value.total != null || value.amount != null || value.statValue != null)) {
        out[k] = value.displayValue ?? value.value ?? value.total ?? value.amount ?? value.statValue;
      } else walk(value, depth + 1);
    });
  };
  walk(source, 0);
  return out;
}
function bbNCAAStatsMapForTeam(stats) {
  const flat = bbNCAAFlattenStatMap(stats || {});
  const norm = x => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const getRaw = aliases => {
    const keys = Object.keys(flat);
    for (const alias of aliases) { const key = keys.find(k => norm(k) === norm(alias)); if (key != null && flat[key] != null) return flat[key]; }
    return null;
  };
  const get = aliases => { const raw = getRaw(aliases); return raw == null ? NaN : bbNCAAStatNumber(raw); };
  const getPair = aliases => {
    const raw = getRaw(aliases); if (raw == null) return [NaN,NaN];
    const v = raw && typeof raw === "object" ? (raw.displayValue ?? raw.value ?? raw.total ?? raw.amount ?? raw.statValue ?? "") : raw;
    const m = String(v).trim().match(/^(\d+(?:\.\d+)?)\s*[-/]\s*(\d+(?:\.\d+)?)$/);
    return m ? [Number(m[1]),Number(m[2])] : [NaN,NaN];
  };
  const fgPair = getPair(["fieldGoals", "fieldGoal", "fg"]);
  const tpPair = getPair(["threePointers", "threePointFieldGoals", "threePoint", "3pt", "3p"]);
  const ftPair = getPair(["freeThrows", "freeThrow", "ft"]);
  const fgm0 = get(["fieldGoalsMade", "fgMade", "fgm"]), fga0 = get(["fieldGoalsAttempted", "fgAttempted", "fga"]);
  const tpm0 = get(["threePointFieldGoalsMade", "threePointersMade", "threePointMade", "3pm", "threePointFieldGoalMade"]), tpa0 = get(["threePointFieldGoalsAttempted", "threePointersAttempted", "threePointAttempts", "3pa", "threePointFieldGoalAttempted"]);
  const ftm0 = get(["freeThrowsMade", "ftMade", "ftm"]), fta0 = get(["freeThrowsAttempted", "ftAttempted", "fta"]);
  const fgm = Number.isFinite(fgm0) ? fgm0 : fgPair[0];
  const fga = Number.isFinite(fga0) ? fga0 : fgPair[1];
  const tpm = Number.isFinite(tpm0) ? tpm0 : tpPair[0];
  const tpa = Number.isFinite(tpa0) ? tpa0 : tpPair[1];
  const ftm = Number.isFinite(ftm0) ? ftm0 : ftPair[0];
  const fta = Number.isFinite(fta0) ? fta0 : ftPair[1];
  const oreb = get(["offensiveRebounds", "offensiveRebound", "oreb"]);
  const dreb = get(["defensiveRebounds", "defensiveRebound", "dreb"]);
  const tov = get(["turnovers", "totalTurnovers", "tov", "to"]);
  const out = Object.assign({}, flat);
  if (Number.isFinite(fgm) && Number.isFinite(fga)) out["fieldGoalsMade-fieldGoalsAttempted"] = fgm + "-" + fga;
  else if (Number.isFinite(fga)) out.fieldGoalsAttempted = fga;
  if (Number.isFinite(tpm) && Number.isFinite(tpa)) out["threePointFieldGoalsMade-threePointFieldGoalsAttempted"] = tpm + "-" + tpa;
  else if (Number.isFinite(tpa)) out.threePointFieldGoalsAttempted = tpa;
  if (Number.isFinite(ftm) && Number.isFinite(fta)) out["freeThrowsMade-freeThrowsAttempted"] = ftm + "-" + fta;
  else if (Number.isFinite(fta)) out.freeThrowsAttempted = fta;
  if (Number.isFinite(oreb)) out.offensiveRebounds = oreb;
  if (Number.isFinite(dreb)) out.defensiveRebounds = dreb;
  if (Number.isFinite(tov)) out.totalTurnovers = tov;
  return out;
}
function bbNCAAExtractTeamBoxscore(payload, mine, opp) {
  const targetId = team => String(team && (team.id || team.teamId || team.teamID || team.schoolId || team.institutionId) || "");
  const ids = [targetId(mine), targetId(opp)];
  const names = [mine, opp].map(team => new Set(bbNCAATeamNames(team)));
  const candidates = [], seen = new Set();
  const walk = (v, depth) => {
    if (!v || typeof v !== "object" || depth > 12) return;
    if (Array.isArray(v)) { v.forEach(x => walk(x, depth + 1)); return; }
    const stats = v.teamStats || v.stats || v.statistics || v.teamStatistics || null;
    if (stats && typeof stats === "object") {
      const teamObj = v.team && typeof v.team === "object" ? v.team :
        v.teamInfo || v.school || v.institution || v.participant || v.competitor || null;
      const id = String((teamObj && (teamObj.id || teamObj.teamId || teamObj.schoolId || teamObj.institutionId)) || v.teamId || v.teamID || "");
      const labels = [teamObj, v].filter(Boolean).flatMap(obj => typeof obj === "object" ? [obj.name, obj.school, obj.schoolName, obj.institutionName, obj.fullName, obj.displayName, obj.teamName, obj.nameShort, obj.abbreviation] : [obj]);
      const normalized = labels.map(bbNCAANormalizeName).filter(Boolean);
      let idx = null;
      if (id && ids[0] && id === ids[0]) idx = 0;
      else if (id && ids[1] && id === ids[1]) idx = 1;
      else {
        const hits = [0,1].map(i => normalized.some(n => names[i].has(n) || bbNCAATokenScore((mine && (mine.school || mine.name || mine.schoolName)) && (i === 0 ? mine.school || mine.name || mine.schoolName : opp.school || opp.name || opp.schoolName), n) >= 96));
        if (hits[0] !== hits[1]) idx = hits[0] ? 0 : 1;
      }
      if (idx != null) {
        const signature = idx + "|" + JSON.stringify(bbNCAAFlattenStatMap(stats));
        if (!seen.has(signature)) { seen.add(signature); candidates.push({ index:idx, stats:bbNCAAStatsMapForTeam(stats), rawTeamId:id, labels:normalized }); }
      }
    }
    Object.keys(v).forEach(k => { if (v[k] && typeof v[k] === "object") walk(v[k], depth + 1); });
  };
  walk(payload, 0);
  const mineRow = candidates.find(x => x.index === 0), oppRow = candidates.find(x => x.index === 1);
  if (!mineRow || !oppRow) return { ok:false, mine:null, opponent:null, reason:"Could not identify two distinct NCAA team-stat rows by canonical team ID/name." };
  return { ok:true, mine:mineRow.stats, opponent:oppRow.stats, reason:"Both NCAA team-stat rows matched the selected fixture teams." };
}
/* [AUDIT-LOCKED #048, EXTENDED] NCAA overtime evidence is read from both the schedule event
   and fetched detail payloads. A schedule team array without period detail must not hide a
   complete period array in scoring-summary/boxscore. Unknown or conflicting evidence stays
   unknown; verified no-overtime status is required before deriving 2H = final - 1H. */
function bbNCAAOvertimeStatus(game, boxscore, leagueKey) {
  const signals = [];
  const signalSeen = new Set();
  const addSignals = (obj, depth = 0) => {
    if (!obj || typeof obj !== "object" || depth > 6 || signalSeen.has(obj)) return;
    signalSeen.add(obj);
    if (Array.isArray(obj)) { obj.forEach(item => addSignals(item, depth + 1)); return; }
    ["isOvertime", "overtime", "wentToOvertime"].forEach(k => {
      const v = obj[k];
      if (typeof v === "boolean") signals.push(v);
      else if (typeof v === "string" && /^(true|false)$/i.test(v.trim())) signals.push(/^true$/i.test(v.trim()));
    });
    ["overtimePeriods", "overtimeCount", "otPeriods", "overtimePeriodCount"].forEach(k => {
      const v = obj[k];
      if (v == null || String(v).trim() === "") return;
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0) signals.push(n > 0);
    });
    ["status", "gameStatus", "eventStatus", "details", "metadata", "game", "contest", "event", "sources", "payloads", "responses"].forEach(k => {
      const v = obj[k];
      if (typeof v === "string" && /(?:\bOT\b|\bOVERTIME\b)/i.test(v)) signals.push(true);
      else if (v && typeof v === "object") addSignals(v, depth + 1);
    });
  };
  addSignals(game);
  addSignals(boxscore);
  const normalizedLeague = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : String(leagueKey || "").toLowerCase();
  const fmt = typeof getLeagueRegulationFormat === "function" ? getLeagueRegulationFormat(leagueKey) : null;
  const womenNcaa = /ncaaw|ncaa.?women|women.?ncaa/.test(normalizedLeague);
  const expected = fmt && Number(fmt.regulationPeriods || fmt.periods || fmt.quarters) > 0
    ? Number(fmt.regulationPeriods || fmt.periods || fmt.quarters)
    : (normalizedLeague === "ncaa" ? 2 : womenNcaa ? 4 : 4);
  const periodPairs = [];
  const walkPairs = (source, depth, seen) => {
    if (!source || typeof source !== "object" || depth > 8 || seen.has(source)) return;
    seen.add(source);
    if (Array.isArray(source)) {
      source.forEach(v => walkPairs(v, depth + 1, seen));
      return;
    }
    if (Array.isArray(source.teams) && source.teams.length >= 2) periodPairs.push(source.teams.slice(0, 2));
    else if (source.home && source.away && typeof source.home === "object" && typeof source.away === "object") periodPairs.push([source.home, source.away]);
    Object.keys(source).forEach(k => {
      const v = source[k];
      if (v && typeof v === "object") walkPairs(v, depth + 1, seen);
    });
  };
  const seenObjects = new Set();
  walkPairs(game, 0, seenObjects);
  walkPairs(boxscore, 0, seenObjects);
  let hasOvertimePeriodArray = false;
  let hasVerifiedRegulationPair = false;
  periodPairs.forEach(pair => {
    const parsed = pair.map(t => {
      const a = t && (t.linescores || t.lineScores || t.periodScores || t.scoringPeriods || t.periods);
      const values = Array.isArray(a) ? a.map(x => bbNCAAScore(x && typeof x === "object" ? (x.score ?? x.points ?? x.value ?? x.total) : x)) : [];
      const score = bbNCAAScore(t && (t.score ?? t.points ?? t.finalScore));
      return { values, score, ok: values.length > 0 && values.every(x => Number.isFinite(x) && x >= 0) && Number.isFinite(score) && score >= 0 };
    });
    if (parsed.some(x => x.ok && x.values.length > expected)) hasOvertimePeriodArray = true;
    if (parsed.length === 2 && parsed.every(x => x.ok && x.values.length === expected && Math.abs(x.values.reduce((a, b) => a + b, 0) - x.score) < 0.01)) {
      hasVerifiedRegulationPair = true;
    }
  });
  if (hasOvertimePeriodArray && signals.includes(false)) return null;
  if (hasOvertimePeriodArray) return true;
  if (signals.includes(true) && signals.includes(false)) return null;
  if (signals.includes(true)) return true;
  if (signals.includes(false)) return false;
  if (hasVerifiedRegulationPair) return false;
  return null;
}
function bbNCAADeriveVerifiedSecondHalf(game, boxscore, leagueKey, finalMine, finalOpp, firstMine, firstOpp, overtimeEvidence = null) {
  const overtime = typeof overtimeEvidence === "boolean" ? overtimeEvidence : bbNCAAOvertimeStatus(game, boxscore, leagueKey);
  if (overtime !== false) return { h2m: null, h2o: null, overtime, source: "not-derived-overtime-not-ruled-out" };
  const values = [finalMine, finalOpp, firstMine, firstOpp].map(Number);
  if (!values.every(Number.isSafeInteger) || values.some(v => v < 0 || v > 250)) {
    return { h2m: null, h2o: null, overtime, source: "not-derived-invalid-score-inputs" };
  }
  const h2m = values[0] - values[2], h2o = values[1] - values[3];
  if (!Number.isSafeInteger(h2m) || !Number.isSafeInteger(h2o) || h2m < 0 || h2o < 0 || h2m > 150 || h2o > 150) {
    return { h2m: null, h2o: null, overtime, source: "not-derived-score-reconciliation-failed" };
  }
  return { h2m, h2o, overtime, source: "verified-regulation-final-minus-first-half" };
}
function bbNCAACanonicalTeamStats(stats) {
  const parsed = bbPaceAuditReadInputs(stats || {});
  return {
    fga: parsed.fields.fga, fta: parsed.fields.fta, oreb: parsed.fields.oreb, tov: parsed.fields.tov,
    fgm: parsed.extras.fgm, tpm: parsed.extras.tpm, tpa: parsed.extras.tpa, ftm: parsed.extras.ftm,
    dreb: parsed.extras.dreb, ast: parsed.extras.ast, stl: parsed.extras.stl, blk: parsed.extras.blk, pf: parsed.extras.pf
  };
}
function bbNCAAMergeTeamStatsPayloads(parsedSides) {
  const keys = ["fga","fta","oreb","tov","fgm","tpm","tpa","ftm","dreb","ast","stl","blk","pf"];
  const merged = [{}, {}], conflicts = [];
  parsedSides.forEach((sides, sourceIndex) => {
    [sides.mine, sides.opponent].forEach((stats, sideIndex) => {
      const canonical = bbNCAACanonicalTeamStats(stats);
      keys.forEach(key => {
        const value = canonical[key];
        if (!Number.isFinite(value)) return;
        if (Number.isFinite(merged[sideIndex][key])) {
          if (Math.abs(merged[sideIndex][key] - value) > 1e-6) conflicts.push({ side:sideIndex === 0 ? "team" : "opponent", field:key, first:merged[sideIndex][key], next:value, sourceIndex });
        } else merged[sideIndex][key] = value;
      });
    });
  });
  const toMap = x => {
    const out = {};
    if (Number.isFinite(x.fga)) out.fieldGoalsAttempted = x.fga;
    if (Number.isFinite(x.fta)) out.freeThrowsAttempted = x.fta;
    if (Number.isFinite(x.oreb)) out.offensiveRebounds = x.oreb;
    if (Number.isFinite(x.tov)) out.totalTurnovers = x.tov;
    if (Number.isFinite(x.dreb)) out.defensiveRebounds = x.dreb;
    if (Number.isFinite(x.fgm) && Number.isFinite(x.fga)) out["fieldGoalsMade-fieldGoalsAttempted"] = x.fgm + "-" + x.fga;
    if (Number.isFinite(x.tpm) && Number.isFinite(x.tpa)) out["threePointFieldGoalsMade-threePointFieldGoalsAttempted"] = x.tpm + "-" + x.tpa;
    if (Number.isFinite(x.ftm) && Number.isFinite(x.fta)) out["freeThrowsMade-freeThrowsAttempted"] = x.ftm + "-" + x.fta;
    if (Number.isFinite(x.ast)) out.assists = x.ast;
    if (Number.isFinite(x.stl)) out.steals = x.stl;
    if (Number.isFinite(x.blk)) out.blocks = x.blk;
    if (Number.isFinite(x.pf)) out.personalFouls = x.pf;
    return out;
  };
  return { mine:toMap(merged[0]), opponent:toMap(merged[1]), conflicts };
}
/* [AUDIT-LOCKED #053] CLOSED — NCAA boxscore transient-failure cache. Preserve one shared in-flight Promise per event, but never retain a failed, missing, mismatched, incomplete or conflicting boxscore as a durable cache result: every such outcome must pass through markFailure, delete cache[id], and set only the bounded retry cooldown (30 seconds for rate limits, 5 seconds otherwise). Only complete, conflict-free two-team possession inputs may return ok:true. Regression: Pack 01 Issue 8 failure, retry and cache-eviction repros. */ async function bbNCAAGetTeamBoxscore(game, mine, opp, leagueKey) {
  const id = String(game && (game.contestId || game.gameID || game.id) || "");
  if (!id) return { ok:false, reason:"NCAA event ID missing." };
  const cache = window.__bbNcaaBoxscoreCache || (window.__bbNcaaBoxscoreCache = {});
  const retryAfter = window.__bbNcaaBoxscoreRetryAfter || (window.__bbNcaaBoxscoreRetryAfter = {});
  if (!cache[id] && Number(retryAfter[id]) > Date.now()) return { ok:false, reason:"NCAA boxscore retry cooldown is active." };
  const markFailure = reason => { delete cache[id]; const ms = /429|rate.?limit/i.test(String(reason||"")) ? 30000 : 5000; retryAfter[id] = Date.now() + ms; return { ok:false, reason:String(reason||"NCAA boxscore unavailable") }; };
  let pending = cache[id];
  if (!pending) {
    /* Cache raw provider payloads, not team-oriented parsed sides: this same game can be
       requested by the opposite team's history builder, which must reverse the mapping. */
    pending = (async () => {
      const payloads = [], errors = [];
      for (const endpoint of ["boxscore", "team-stats"]) {
        try {
          const payload = await bbNCAARequest("/game/" + encodeURIComponent(id) + "/" + endpoint);
          if (payload && typeof payload === "object") payloads.push({ endpoint, payload });
          const rawRows = [];
          const walk = (v, depth) => {
            if (!v || typeof v !== "object" || depth > 10) return;
            if (Array.isArray(v)) { v.forEach(x=>walk(x,depth+1)); return; }
            if (v.teamStats && typeof v.teamStats === "object") rawRows.push(v.teamStats);
            Object.keys(v).forEach(k=>{ if(v[k] && typeof v[k]==="object") walk(v[k],depth+1); });
          };
          walk(payload,0);
          if (rawRows.length >= 2 && rawRows.slice(0,2).every(row => bbPaceAuditReadInputs(bbNCAAStatsMapForTeam(row)).complete)) break;
        } catch (error) { errors.push(endpoint + ": " + String(error && error.message || error)); }
      }
      return { payloads, errors };
    })();
    cache[id] = pending;
  }
  const bundle = await pending;
  if (!bundle || !Array.isArray(bundle.payloads)) return markFailure((bundle && bundle.errors || []).join("; ") || "NCAA boxscore unavailable.");
  const parsedSources = [];
  for (const item of bundle.payloads) {
    const sides = bbNCAAExtractTeamBoxscore(item.payload, mine, opp);
    if (!sides.ok) continue;
    parsedSources.push({ ...sides, payload:item.payload, endpoint:item.endpoint });
    const mergedNow = bbNCAAMergeTeamStatsPayloads(parsedSources);
    const aNow = bbPaceAuditReadInputs(mergedNow.mine), bNow = bbPaceAuditReadInputs(mergedNow.opponent);
    if (!mergedNow.conflicts.length && aNow.complete && bNow.complete) {
      return { ok:true, mine:mergedNow.mine, opponent:mergedNow.opponent, payload:item.payload, payloads:bundle.payloads,
        endpoint:parsedSources.map(x=>x.endpoint).join("+"), completePossessionInputs:true, componentConflicts:[],
        overtime:bbNCAAOvertimeStatus(game, item.payload, leagueKey) };
    }
  }
  if (parsedSources.length) {
    const merged = bbNCAAMergeTeamStatsPayloads(parsedSources);
    const a = bbPaceAuditReadInputs(merged.mine), b = bbPaceAuditReadInputs(merged.opponent);
    const complete = !merged.conflicts.length && a.complete && b.complete;
    if (!complete) return markFailure(merged.conflicts.length ? "Conflicting duplicate NCAA boxscore fields across endpoints: " + merged.conflicts.map(x=>x.side+"."+x.field).join(", ") : "NCAA boxscore endpoints returned complementary but incomplete team statistics.");
    return { ok:true, mine:merged.mine, opponent:merged.opponent, payload:parsedSources[0].payload, payloads:bundle.payloads,
      endpoint:parsedSources.map(x=>x.endpoint).join("+"), completePossessionInputs:true, componentConflicts:[],
      overtime:bbNCAAOvertimeStatus(game, parsedSources[0].payload, leagueKey) };
  }
  return markFailure((bundle.errors || []).join("; ") || "NCAA boxscore did not contain two team rows matching the fixture.");
}
async function bbNCAAGetHalves(game, mine, opp, includeSecondHalf = true, league = "") {
  const id = String(game && (game.contestId || game.gameID || game.id) || "");
  const cache = window.__bbNcaaPeriodCache || (window.__bbNcaaPeriodCache = {});
  if (!id) return { h1m: null, h1o: null, h2m: null, h2o: null, overtime: null };
  const mineName = bbNCAANormalizeName(mine && (mine.school || mine.schoolName || mine.name));
  const oppName = bbNCAANormalizeName(opp && (opp.school || opp.schoolName || opp.name));
  const periodCount = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(league)) : NaN;
  const allowOrdinalHalfPeriods = periodCount === 2;
  const cacheKey = id + "|periods:" + (Number.isFinite(periodCount) ? periodCount : "unknown") + "|" + [mineName, oppName].sort().join("|");
  const cached = cache[cacheKey];
  if (cached && cached.out) {
    let cachedOut = cached.mineName === mineName && cached.oppName === oppName ? Object.assign({}, cached.out) :
      cached.mineName === oppName && cached.oppName === mineName
        ? { h1m: cached.out.h1o, h1o: cached.out.h1m, h2m: cached.out.h2o, h2o: cached.out.h2m, overtime: cached.out.overtime }
        : null;
    if (cachedOut) {
      const freshStatus = bbNCAAOvertimeStatus(game, null, league);
      if (freshStatus !== null) cachedOut.overtime = freshStatus;
      if (includeSecondHalf === false) return { h1m: cachedOut.h1m, h1o: cachedOut.h1o, h2m: null, h2o: null, overtime: cachedOut.overtime ?? null };
      if (cachedOut.h1m != null && cachedOut.h2m != null) return cachedOut;
    }
  }
  const detailPayloads = [];
  let out = Object.assign(bbNCAAExtractHalves(game, mine, opp, includeSecondHalf, allowOrdinalHalfPeriods), {
    overtime: bbNCAAOvertimeStatus(game, null, league)
  });
  if (out.h1m != null && (includeSecondHalf === false || out.h2m != null)) {
    cache[cacheKey] = { mineName, oppName, out };
    return out;
  }
  const boxscoreCache = window.__bbNcaaBoxscoreCache || (window.__bbNcaaBoxscoreCache = {});
  let hasCachedBoxscore = false;
  if (boxscoreCache[id]) {
    try {
      const cachedBundle = await boxscoreCache[id];
      for (const item of (cachedBundle && cachedBundle.payloads || [])) {
        if (!item || !item.payload) continue;
        detailPayloads.push(item.payload);
        hasCachedBoxscore = hasCachedBoxscore || item.endpoint === "boxscore";
        const parsed = bbNCAAExtractHalves(item.payload, mine, opp, includeSecondHalf, allowOrdinalHalfPeriods);
        out = { h1m: parsed.h1m != null ? parsed.h1m : out.h1m, h1o: parsed.h1o != null ? parsed.h1o : out.h1o,
          h2m: includeSecondHalf === false ? null : (parsed.h2m != null ? parsed.h2m : out.h2m),
          h2o: includeSecondHalf === false ? null : (parsed.h2o != null ? parsed.h2o : out.h2o),
          overtime: bbNCAAOvertimeStatus(game, { sources:detailPayloads }, league) };
      }
    } catch (_cachedBoxscoreErr) {}
  }
  if (out.h1m != null && (includeSecondHalf === false || out.h2m != null)) {
    cache[cacheKey] = { mineName, oppName, out };
    return out;
  }
  const endpoints = hasCachedBoxscore ? ["scoring-summary"] : ["boxscore", "scoring-summary"];
  for (const endpoint of endpoints) {
    try {
      const payload = await bbNCAARequest("/game/" + encodeURIComponent(id) + "/" + endpoint);
      if (payload && typeof payload === "object") detailPayloads.push(payload);
      if (endpoint === "boxscore" && !boxscoreCache[id]) boxscoreCache[id] = Promise.resolve({ payloads: [{ endpoint: "boxscore", payload }], errors: [] });
      const parsed = bbNCAAExtractHalves(payload, mine, opp, includeSecondHalf, allowOrdinalHalfPeriods);
      out = {
        h1m: parsed.h1m != null ? parsed.h1m : out.h1m,
        h1o: parsed.h1o != null ? parsed.h1o : out.h1o,
        h2m: includeSecondHalf === false ? null : (parsed.h2m != null ? parsed.h2m : out.h2m),
        h2o: includeSecondHalf === false ? null : (parsed.h2o != null ? parsed.h2o : out.h2o),
        overtime: bbNCAAOvertimeStatus(game, { sources:detailPayloads }, league)
      };
      if (out.h1m != null && (includeSecondHalf === false || out.h2m != null)) break;
    } catch (_ePeriod) {}
  }
  cache[cacheKey] = { mineName, oppName, out };
  return out;
}
function bbNCAAAsOfMs() {
  try {
    const v=typeof resolvePredictionAsOf==="function"?resolvePredictionAsOf(null,null):null;
    const ms=bbParseEventTimeMs(v); if(Number.isFinite(ms))return ms;
  } catch(_e){}
  try {
    const f=typeof getCurrentFixtureMeta==="function"?getCurrentFixtureMeta()||{}:{};
    const v=f.startTime||f.tipoff||f.gameDateTime||f.commenceTime||f.eventDate||f.predictionDate||f.asOf||f.date||"";
    const ms=bbParseEventTimeMs(v); if(Number.isFinite(ms))return ms;
  } catch(_e){}
  return NaN;
}
function bbNCAATokenScore(target, candidate) {
  const a = bbNCAANormalizeName(target).split(" ").filter(Boolean), b = bbNCAANormalizeName(candidate).split(" ").filter(Boolean);
  if (!a.length || !b.length) return 0;
  const A = new Set(a), B = new Set(b), overlap = [...A].filter(x => B.has(x)).length;
  if (a.join(" ") === b.join(" ")) return 100;
  const coverage = overlap / Math.min(A.size, B.size);
  if (overlap >= 2 && coverage >= 0.8) return 70 + coverage * 20;
  if (overlap === 1 && A.size === 1 && a[0].length >= 5) return 74;
  if (overlap === 1 && B.size === 1 && b[0].length >= 5) return 74;
  return 0;
}
function bbNCAASyntheticTeamId(sport, division, canonical) {
  const key = sport + "|" + division + "|" + bbNCAANormalizeName(canonical);
  window.__bbNcaaSyntheticIds = window.__bbNcaaSyntheticIds || {};
  const map = window.__bbNcaaSyntheticIds;
  if (map[key] && map[key].id) return map[key].id;
  let h = 2166136261; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  let id = 900000000 + ((h >>> 0) % 90000000);
  while (Object.keys(map).some(k => k !== key && map[k] && String(map[k].id) === String(id))) id = id >= 989999999 ? 900000000 : id + 1;
  map[key] = { id: String(id), sport, division, canonicalName: canonical, competitionId: "ncaa:" + sport + ":" + division };
  return String(id);
}
async function bbNCAALoadBundle(sport, asOfMs, options = {}) {
  const allYears = bbNCAASeasonYears(asOfMs);
  const requestedYears = Array.isArray(options.years)
    ? Array.from(new Set(options.years.map(Number).filter(y => allYears.includes(y))))
    : allYears.slice();
  const requestedDivisions = Array.isArray(options.divisions)
    ? Array.from(new Set(options.divisions.map(x => String(x).toLowerCase()).filter(d => BB_NCAA_DIVISIONS.includes(d))))
    : BB_NCAA_DIVISIONS.slice();
  if (!requestedYears.length || !requestedDivisions.length) throw new Error("NCAA schedule request requires at least one supported season and division.");
  const cacheKey = sport + "|years:" + requestedYears.join(",") + "|divisions:" + requestedDivisions.join(",");
  const cached = BB_NCAA_CACHE[cacheKey];
  if (cached && Date.now() - cached.at < 20 * 60 * 1000) return cached.value;
  const byDivision = {}, errors = [], requests = [];
  for (const div of requestedDivisions) {
    const contests = [];
    for (const year of requestedYears) {
      const path = "/schedule-alt/" + sport + "/" + div + "/" + year;
      try {
        const payload = await bbNCAARequest(path);
        const rows = bbNCAAContestList(payload).map(x => Object.assign({ __seasonYear: year, __sourceDivision: div }, x));
        contests.push(...rows);
        requests.push({ division: div, season: year, ok: true, games: rows.length });
      } catch (e) {
        errors.push({ division: div, season: year, error: String(e && e.message || e).slice(0, 240) });
        requests.push({ division: div, season: year, ok: false, games: 0 });
      }
    }
    byDivision[div] = contests;
  }
  const total = requestedDivisions.reduce((n, d) => n + (byDivision[d] || []).length, 0);
  if (!total && options.allowEmpty !== true) {
    const why = errors.map(x => x.division + "/" + x.season + ": " + x.error).join("; ");
    throw new Error("NCAA schedule source returned no usable " + requestedDivisions.map(d => d.toUpperCase()).join("/") + " schedules. " + (why || "No schedule rows were returned."));
  }
  const value = { sport, years:allYears, loadedYears:requestedYears, loadedDivisions:requestedDivisions,
    byDivision, errors, requests, availableDivisions: requestedDivisions.filter(d => (byDivision[d] || []).length > 0), at: Date.now() };
  BB_NCAA_CACHE[cacheKey] = { at: Date.now(), value };
  return value;
}
function bbNCAAMatchDivision(teamName, bundle, asOfMs) {
  const asOf=bbStrictFinite(asOfMs)?Number(asOfMs):NaN;
  if(!Number.isFinite(asOf))throw new Error("NCAA prediction cutoff unavailable; division history refused.");
  const hits = [];
  BB_NCAA_DIVISIONS.forEach(div => {
    const appearances = new Map();
    (bundle.byDivision[div] || []).forEach(g => {
      if (!bbNCAACompleted(g, asOf)) return;
      const event = String(g.contestId || g.gameID || g.id || "");
      if (!event) return;
      (g.teams || []).forEach(t => bbNCAATeamNames(t).forEach(n => {
        if (!appearances.has(n)) appearances.set(n, new Set());
        appearances.get(n).add(event);
      }));
    });
    let best = { score: 0, name: "", games: 0 };
    appearances.forEach((events, n) => {
      const score = bbNCAATokenScore(teamName, n);
      if (score > best.score || (score === best.score && events.size > best.games)) best = { score, name: n, games: events.size };
    });
    if (best.score >= 70 && best.games >= 5) hits.push({ division: div, score: best.score, canonicalName: best.name, appearances: best.games });
  });
  if (!hits.length) throw new Error('Could not verify the NCAA division for "' + teamName + '" from completed D1/D2/D3 schedules. The engine will not guess or cross divisions.');
  hits.sort((a,b) => (b.score-a.score) || (b.appearances-a.appearances));
  if (hits.length > 1) {
    const top=hits[0], second=hits[1];
    if (top.score < second.score || top.appearances < Math.max(5, second.appearances * 3))
      throw new Error('NCAA division for "' + teamName + '" is ambiguous across D1/D2/D3; no history was mixed.');
  }
  return hits[0];
}
function bbNCAAResolvePair(teamAName, teamBName, leagueKey) {
  const _womenKey = String(normalizeLeagueKey(leagueKey) || leagueKey || "").toLowerCase();
  const sport = /ncaaw|women|womens|ladies|female|wbb/.test(_womenKey) ? "basketball-women" : "basketball-men";
  return (async () => {
    const asOf=bbNCAAAsOfMs();
    if(!Number.isFinite(asOf))throw new Error("NCAA history unavailable: target fixture prediction cutoff is missing or invalid.");
    const allYears = bbNCAASeasonYears(asOf);
    let bundle = null, a = null, b = null, currentBundle = null;
    try {
      /* Fast path: load all divisions for the current season first. If both teams
         resolve unambiguously, retrieve the two prior seasons only for their division(s). */
      currentBundle = await bbNCAALoadBundle(sport, asOf, { years:[allYears[0]], divisions:BB_NCAA_DIVISIONS });
      a = bbNCAAMatchDivision(teamAName, currentBundle, asOf);
      b = bbNCAAMatchDivision(teamBName, currentBundle, asOf);
      const neededDivisions = Array.from(new Set([a.division, b.division]));
      const historyBundle = await bbNCAALoadBundle(sport, asOf, { years:allYears.slice(1), divisions:neededDivisions, allowEmpty:true });
      const mergedByDivision = {};
      BB_NCAA_DIVISIONS.forEach(div => {
        const nowRows = Array.isArray(currentBundle.byDivision[div]) ? currentBundle.byDivision[div] : [];
        const oldRows = Array.isArray(historyBundle.byDivision[div]) ? historyBundle.byDivision[div] : [];
        const seen = new Set();
        mergedByDivision[div] = nowRows.concat(oldRows).filter(row => {
          const id = String(row && (row.contestId || row.gameID || row.id) || "");
          const key = id ? div + "|" + id : "";
          if (!key || seen.has(key)) return false;
          seen.add(key); return true;
        });
      });
      bundle = { sport, years:allYears, byDivision:mergedByDivision,
        errors:(currentBundle.errors||[]).concat(historyBundle.errors||[]),
        requests:(currentBundle.requests||[]).concat(historyBundle.requests||[]),
        availableDivisions:BB_NCAA_DIVISIONS.filter(div => mergedByDivision[div].length>0),
        loadingStrategy:"current-season-first_then-target-division-history", at:Date.now() };
    } catch (fastPathError) {
      /* Early-season or ambiguous teams may not yet have five current-season appearances.
         Load previous seasons for all divisions, reusing the current-season response. */
      if (!currentBundle) currentBundle = await bbNCAALoadBundle(sport, asOf, { years:[allYears[0]], divisions:BB_NCAA_DIVISIONS });
      const oldBundle = await bbNCAALoadBundle(sport, asOf, { years:allYears.slice(1), divisions:BB_NCAA_DIVISIONS, allowEmpty:true });
      const mergedByDivision = {};
      BB_NCAA_DIVISIONS.forEach(div => {
        const nowRows = Array.isArray(currentBundle.byDivision[div]) ? currentBundle.byDivision[div] : [];
        const oldRows = Array.isArray(oldBundle.byDivision[div]) ? oldBundle.byDivision[div] : [];
        const seen = new Set();
        mergedByDivision[div] = nowRows.concat(oldRows).filter(row => {
          const id = String(row && (row.contestId || row.gameID || row.id) || "");
          const key = id ? div + "|" + id : "";
          if (!key || seen.has(key)) return false;
          seen.add(key); return true;
        });
      });
      bundle = { sport, years:allYears, byDivision:mergedByDivision,
        errors:(currentBundle.errors||[]).concat(oldBundle.errors||[]),
        requests:(currentBundle.requests||[]).concat(oldBundle.requests||[]),
        availableDivisions:BB_NCAA_DIVISIONS.filter(div => mergedByDivision[div].length>0),
        loadingStrategy:"all-division-history-fallback", fastPathReason:String(fastPathError && fastPathError.message || fastPathError), at:Date.now() };
      a = bbNCAAMatchDivision(teamAName, bundle, asOf);
      b = bbNCAAMatchDivision(teamBName, bundle, asOf);
    }
    const idA = bbNCAASyntheticTeamId(sport, a.division, a.canonicalName);
    const idB = bbNCAASyntheticTeamId(sport, b.division, b.canonicalName);
    if (idA === idB) throw new Error("NCAA team identity collision; fetch stopped safely.");
    const compA = "ncaa:" + sport + ":" + a.division, compB = "ncaa:" + sport + ":" + b.division;
    const sorted = [a.division, b.division].sort();
    const pairComp = a.division === b.division ? compA : "ncaa:" + sport + ":cross-division:" + sorted.join("-");
    /* FIX NOTE [NCAA-H2H-ID-BRIDGE]: Keep the exact requested names and resolved NCAA league
       beside the generated IDs. The final H2H gate compares these to the live form, selected IDs,
       division, and competition key so edits or a cross-division pair cannot reuse stale identity. */
    window.__bbNcaaCurrentTeams = {
      verified: true, sport, asOf, bundle, leagueKey: _womenKey, pairCompetitionId: pairComp,
      requestedNames: { A: String(teamAName || "").trim(), B: String(teamBName || "").trim() },
      A: Object.assign({}, a, { id: idA, competitionId: compA }),
      B: Object.assign({}, b, { id: idB, competitionId: compB })
    };
    window.__bbResolvedCompetitionId = pairComp;
    return { A: idA, B: idB, pairCompetitionId: pairComp, sport, divisions: [a.division, b.division] };
  })();
}
function bbNCAAGetTeamRosterNames(contests, asOfMs) {
  const counts = new Map(), asOf=bbStrictFinite(asOfMs)?Number(asOfMs):NaN;
  if(!Number.isFinite(asOf))return new Set();
  (contests || []).forEach(g => {
    if (!bbNCAACompleted(g, asOf)) return;
    const event=String(g.contestId || g.gameID || g.id || "");
    if (!event) return;
    (g.teams || []).forEach(t => bbNCAATeamNames(t).forEach(n => {
      if(!counts.has(n)) counts.set(n,new Set()); counts.get(n).add(event);
    }));
  });
  const set=new Set(); counts.forEach((events,n)=>{if(events.size>=5)set.add(n);}); return set;
}
function bbNCAAStartAdvancedEnrichment(stats, teamId, leagueKey) {
  if (!stats || !Array.isArray(stats.__bbNCAAEnrichmentGames) || !stats.__bbNCAAEnrichmentGames.length) return Promise.resolve({status:"NOT_REQUIRED",count:0});
  if (stats.__bbNCAAEnrichmentPromise) return stats.__bbNCAAEnrichmentPromise;
  const games = stats.__bbNCAAEnrichmentGames;
  const team = String(teamId || "");
  const batchSize = 6;
  const maxCandidates = Math.min(500, games.length);
  stats.advancedStatsEnrichmentStatus = "PENDING";
  stats.advancedCandidateRows = Array.isArray(stats.advancedCandidateRows) ? stats.advancedCandidateRows : [];
  const rowById = new Map(stats.advancedCandidateRows.map(r => [String(r.eventId || ""), r]));
  const isValidMetric = m => !!m && [m.ortg,m.drtg,m.pacePer48].every(v => bbStrictFinite(v) && Number(v) > 0);
  const countValid = market => games.reduce((n,g) => {
    const p = g.paceAudit && g.paceAudit.periods && g.paceAudit.periods[market];
    const m = market === "ft" ? (g.paceAudit && g.paceAudit.metrics) : (p && p.metrics);
    return n + (g.paceAudit && g.paceAudit.completed === true && g.paceAudit.overtimeVerified === true && g.paceAudit.overtime === false && isValidMetric(m) ? 1 : 0);
  }, 0);
  const promise = (async () => {
    let processed = 0;
    try {
      for (let offset=0; offset<maxCandidates; offset+=batchSize) {
        const batch=games.slice(offset,Math.min(offset+batchSize,maxCandidates));
        await Promise.all(batch.map(async game => {
          try {
            const box = await bbNCAAGetTeamBoxscore(game.raw, game.mine, game.opp, leagueKey);
            const overtimeVerified = box && typeof box.overtime === "boolean";
            const consistencyPolicy = bbPaceAuditConfiguredPolicy(game.competitionId, game.seasonYear, "");
            const advancedCalc = box && box.ok && box.completePossessionInputs && box.overtime === false
              ? calculateAdvancedMetrics(box.mine, box.opponent, game.myFT, game.oppFT, getLeagueRegulationMinutes(leagueKey), leagueKey, consistencyPolicy, game.competitionId, game.seasonYear || "") : null;
            game.paceAudit = bbBuildPaceAuditObservation({
              eventId:game.eventId, date:game.date, competitionId:game.competitionId, competitionName:game.competitionName, seasonId:game.seasonYear || null,
              league:leagueKey, teamId:team, opponentId:game.opponentId, provider:"ncaa-api",
              completed:true, overtime:!!(box && box.overtime === true), overtimeVerified,
              regulationMinutes:getLeagueRegulationMinutes(leagueKey), pointsFor:game.myFT, pointsAgainst:game.oppFT,
              sMapMine:box && box.mine || null, sMapOpp:box && box.opponent || null,
              boxscorePresent:!!(box && box.payload), teamRowsPresent:!!(box && box.ok), advanced:!!advancedCalc, possessionConsistencyPolicy:consistencyPolicy,
              playerFallbackAttempted:false, componentConflicts:box && box.componentConflicts || []
            });
            if (box && box.reason && !game.paceAudit.reason) game.paceAudit.reason = box.reason;
          } catch (boxError) {
            game.paceAudit = bbBuildPaceAuditObservation({
              eventId:game.eventId, date:game.date, competitionId:game.competitionId, competitionName:game.competitionName,
              league:leagueKey, teamId:team, opponentId:game.opponentId, provider:"ncaa-api",
              completed:true, overtime:false, overtimeVerified:false, regulationMinutes:getLeagueRegulationMinutes(leagueKey),
              pointsFor:game.myFT, pointsAgainst:game.oppFT, sMapMine:null, sMapOpp:null,
              boxscorePresent:false, teamRowsPresent:false, advanced:false
            });
            game.paceAudit.reason = "NCAA boxscore request failed: " + String(boxError && boxError.message || boxError);
          }
          const row=rowById.get(String(game.eventId)); if(row) row.paceAudit=game.paceAudit || null;
          processed++;
        }));
        /* Stop only when the independent FT, H1 and H2 feature pools each have five
           complete, same-event, regulation-only observations. Otherwise continue
           through the bounded candidate set; ordinary Last-5 score arrays are untouched. */
        if (countValid("ft") >= 5 && countValid("h1") >= 5 && countValid("h2") >= 5) break;
      }
      const byId = new Map(games.map(g => [String(g.eventId), g]));
      const rowArrays = [stats.overallGameRows5, stats.overallGameRows, stats.inputIntegrity && stats.inputIntegrity.overallGameRows,
        stats.inputIntegrity && stats.inputIntegrity.overallGameRows5,
        stats.venueHistories && stats.venueHistories.home && stats.venueHistories.home.overallGameRows5,
        stats.venueHistories && stats.venueHistories.away && stats.venueHistories.away.overallGameRows5].filter(Array.isArray);
      rowArrays.forEach(rows => rows.forEach(row => { const game=row && byId.get(String(row.eventId || "")); if(game)row.paceAudit=game.paceAudit||null; }));
      const audits=games.slice(0,processed).map(g=>g.paceAudit).filter(Boolean);
      if (Array.isArray(stats.paceAuditRows)) stats.paceAuditRows.splice(0,stats.paceAuditRows.length,...audits);
      stats.advancedStatsEnrichmentStatus = (countValid("ft")>=5 && countValid("h1")>=5 && countValid("h2")>=5) ? "COMPLETE_FIVE_VALID_PER_MARKET" : "COMPLETE_INSUFFICIENT_VALID_SAMPLES";
      stats.advancedStatsEnrichmentCount = audits.length;
      stats.advancedStatsValidCounts = {ft:countValid("ft"),h1:countValid("h1"),h2:countValid("h2")};
      stats.advancedStatsCandidateCount = maxCandidates;
      stats.advancedStatsProcessedCount = processed;
      try { if (typeof renderQualityPaceCard === "function") renderQualityPaceCard(); if (typeof engineDebug === "function") engineDebug("NCAA advanced-stat enrichment completed", {teamId:team,count:audits.length,valid:stats.advancedStatsValidCounts,candidates:maxCandidates,processed}); } catch (_renderEnrichment) {}
      return {status:stats.advancedStatsEnrichmentStatus,count:audits.length,valid:stats.advancedStatsValidCounts,candidates:maxCandidates,processed};
    } catch(error) {
      stats.advancedStatsEnrichmentStatus="FAILED"; stats.advancedStatsEnrichmentError=String(error&&error.message||error);
      try { if(typeof engineDebug==="function")engineDebug("NCAA advanced-stat background enrichment failed",stats.advancedStatsEnrichmentError); } catch(_logEnrichment) {}
      return {status:"FAILED",count:processed,reason:stats.advancedStatsEnrichmentError};
    }
  })();
  stats.__bbNCAAEnrichmentPromise = promise;
  return promise;
}
/* [AUDIT-LOCKED #052] CLOSED — NCAA score-history/enrichment separation. Preserve the score and available period-history return path without awaiting or issuing per-game advanced boxscore enrichment. Expose selected event records through the non-enumerable __bbNCAAEnrichmentGames handoff; start advanced enrichment only after both teams’ histories are committed, and keep score-based inputs usable when enrichment fails. Do not put boxscore requests back on the critical Fetch Stats/Run path. Regression: Pack 01 Issue 7 deferred-enrichment flow and caller-order inspection. */ function bbNCAAFetchHistory(teamId, teamName, requiredVenue, leagueKey) {
  return (async () => {
    const ctx = window.__bbNcaaCurrentTeams;
    if (!ctx || !ctx.bundle) throw new Error("NCAA division was not resolved for this fetch.");
    const side = String(teamId) === String(ctx.A.id) ? "A" : String(teamId) === String(ctx.B.id) ? "B" : "";
    if (!side) throw new Error("NCAA synthetic team identity is not part of the active fixture.");
    const resolved = ctx[side], division = resolved.division, rows0 = ctx.bundle.byDivision[division] || [];
    const targetNames = new Set([bbNCAANormalizeName(teamName), resolved.canonicalName]);
    const isTarget = t => bbNCAATeamNames(t).some(n => targetNames.has(n) || bbNCAATokenScore(resolved.canonicalName, n) >= 70 || bbNCAATokenScore(teamName, n) >= 70);
    const asOf=bbStrictFinite(ctx.asOf)?Number(ctx.asOf):NaN;
    if(!Number.isFinite(asOf))throw new Error("NCAA history refused: verified prediction cutoff missing.");
    const seen=new Map(), conflictingEventIds=new Set(), games=[];
    const verifiedDivisionTeams = bbNCAAGetTeamRosterNames(rows0, asOf);
    let examined = 0, unverifiedOpponentRosterCount = 0;
    for (const g of rows0) {
      examined++;
      const teams = Array.isArray(g.teams) ? g.teams : [];
      if (teams.length < 2 || !bbNCAACompleted(g, asOf)) continue;
      const mine = teams.find(isTarget), opp = teams.find(t => t !== mine);
      if (!mine || !opp) continue;
      const opponentNames = bbNCAATeamNames(opp);
      const opponentRosterVerified = opponentNames.some(n => verifiedDivisionTeams.has(n));
      if (!opponentRosterVerified) unverifiedOpponentRosterCount++;
      const id = String(g.contestId || g.gameID || g.id || "");
      const date = String(g.startDate || g.date || g.gameDate || "").trim(), ms = Date.parse(date);
      if (!id || !Number.isFinite(ms) || ms >= asOf) continue;
      const my = bbNCAAScore(mine), other = bbNCAAScore(opp);
      if (!Number.isInteger(my) || !Number.isInteger(other) || my < 1 || other < 1 || my > 250 || other > 250) continue;
      const _venueRaw = mine.isHome != null ? mine.isHome : mine.homeAway != null ? mine.homeAway : mine.homeAwayStatus != null ? mine.homeAwayStatus : mine.side != null ? mine.side : "", _venueText = _venueRaw && typeof _venueRaw === "object" ? String(_venueRaw.value ?? _venueRaw.name ?? _venueRaw.label ?? "").trim().toLowerCase() : String(_venueRaw).trim().toLowerCase();
      const venue = _venueRaw === true || _venueRaw === 1 || /^(?:true|1|home|h|host|local)$/.test(_venueText) ? "home" : _venueRaw === false || _venueRaw === 0 || /^(?:false|0|away|a|visitor|guest|road)$/.test(_venueText) ? "away" : "";
      if (requiredVenue && venue !== requiredVenue) continue;
      const identitySignature=[new Date(ms).toISOString(),String(mine.teamId||mine.teamID||mine.id||mine.schoolId||""),String(opp.teamId||opp.teamID||opp.id||opp.schoolId||""),String(my),String(other),String(resolved.competitionId)].join("|");
      if(seen.has(id)){if(seen.get(id)!==identitySignature)conflictingEventIds.add(id);continue;}
      seen.set(id,identitySignature);
      const opponentName = bbNCAANormalizeName(opp.school || opp.schoolName || opp.institution || opp.institutionName || opp.fullName || opp.name || opp.nameShort || "opponent");
      const opponentId = bbNCAASyntheticTeamId(ctx.sport, division, opponentName);
      /* Prefer period scores already present in the scheduled contest. This avoids
         an unnecessary per-event scoring-summary request when the provider has
         already included first/second-half detail in the schedule payload. */
      const _regPeriods = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(leagueKey)) : NaN;
      const _localHalves = bbNCAAExtractHalves(g, mine, opp, true, _regPeriods === 2);
      games.push({ raw: g, mine, opp, eventId: "ncaa:" + id, date: new Date(ms).toISOString(), ms, myFT: my, oppFT: other,
        h1:_localHalves.h1m, oh1:_localHalves.h1o, h2:_localHalves.h2m, oh2:_localHalves.h2o,
        venue, opponentId, opponentName, competitionId: resolved.competitionId, competitionName: "NCAA " + division.toUpperCase() + " " + ctx.sport,
        seasonYear: g.__seasonYear || null, seasonType: g.seasonType != null ? g.seasonType : (g.season && (g.season.type != null ? g.season.type : g.season.name)), opponentRosterVerified });
    }
    if(conflictingEventIds.size){for(let i=games.length-1;i>=0;i--)if(conflictingEventIds.has(String(games[i].eventId||"").replace(/^ncaa:/,"")))games.splice(i,1);}
    games.sort((a,b) => b.ms - a.ms);
    const selected5 = games.slice(0, 5);
    const selected = selected5.slice(0, 5);
    /* NCAA score and period histories are required for the user-facing inputs.
       Advanced boxscore/possession enrichment is deliberately deferred until the
       score histories for BOTH teams have loaded; it must not hold Fetch Stats. */
    const periodCandidates = games.slice(0, 500);
    /* NCAA Men's now exposes a native second regulation half. Search deeper only as needed;
       each final period calculation remains a five-observation sample. */
    const needsSecondHalfMarket = true;
    for (const game of periodCandidates) {
      const h1Count = periodCandidates.filter(g => Number.isInteger(g.h1) && Number.isInteger(g.oh1)).length, h2Count = periodCandidates.filter(g => Number.isInteger(g.h2) && Number.isInteger(g.oh2)).length, h1HomeCount = periodCandidates.filter(g => g.venue === "home" && Number.isInteger(g.h1) && Number.isInteger(g.oh1)).length, h1AwayCount = periodCandidates.filter(g => g.venue === "away" && Number.isInteger(g.h1) && Number.isInteger(g.oh1)).length, h2HomeCount = periodCandidates.filter(g => g.venue === "home" && Number.isInteger(g.h2) && Number.isInteger(g.oh2)).length, h2AwayCount = periodCandidates.filter(g => g.venue === "away" && Number.isInteger(g.h2) && Number.isInteger(g.oh2)).length;
      const h1VenueComplete = requiredVenue ? (requiredVenue === "home" ? h1HomeCount >= 5 : requiredVenue === "away" ? h1AwayCount >= 5 : true) : (h1HomeCount >= 5 && h1AwayCount >= 5);
      const h2VenueComplete = requiredVenue ? (requiredVenue === "home" ? h2HomeCount >= 5 : requiredVenue === "away" ? h2AwayCount >= 5 : true) : (h2HomeCount >= 5 && h2AwayCount >= 5);
      if (h1Count >= 5 && h2Count >= 5 && h1VenueComplete && h2VenueComplete) break;
      if (Number.isInteger(game.h1) && Number.isInteger(game.oh1) &&
          (!needsSecondHalfMarket || (Number.isInteger(game.h2) && Number.isInteger(game.oh2)))) continue;
      try {
        const p = await bbNCAAGetHalves(game.raw, game.mine, game.opp, needsSecondHalfMarket, leagueKey);
        game.h1 = p.h1m; game.oh1 = p.h1o;
        game.h2 = p.h2m;
        game.oh2 = p.h2o;
        game.h2Source = Number.isSafeInteger(p.h2m) && Number.isSafeInteger(p.h2o) ? "ncaa-provider-half-2" : "unavailable";
        if (!Number.isSafeInteger(game.h2) || !Number.isSafeInteger(game.oh2)) {
          const derived = bbNCAADeriveVerifiedSecondHalf(game.raw, null, leagueKey, game.myFT, game.oppFT, game.h1, game.oh1, p.overtime);
          if (Number.isSafeInteger(derived.h2m) && Number.isSafeInteger(derived.h2o)) {
            game.h2 = derived.h2m;
            game.oh2 = derived.h2o;
            game.h2Source = derived.source;
          }
        }
      } catch (_periodErr) {   }
    }
    const scored = selected.map(g => g.myFT), allowed = selected.map(g => g.oppFT), dates = selected.map(g => g.date);
    const scored5 = selected5.map(g => g.myFT), allowed5 = selected5.map(g => g.oppFT), dates5 = selected5.map(g => g.date);
    const canonical5 = selected5.map(g => ({ eventId:g.eventId, date:g.date, competitionId:g.competitionId,
      competitionName:g.competitionName, teamId:String(teamId), opponentId:g.opponentId, completed:true, provider:"ncaa-api", venue:g.venue || null,
      myFT:g.myFT, oppFT:g.oppFT, regulationScore:g.myFT, opponentRegulationScore:g.oppFT, paceAudit:g.paceAudit || null,
      h1:Number.isInteger(g.h1) && Number.isInteger(g.oh1) ? g.h1 : null, oh1:Number.isInteger(g.h1) && Number.isInteger(g.oh1) ? g.oh1 : null,
      h2:Number.isInteger(g.h2) && Number.isInteger(g.oh2) ? g.h2 : null, oh2:Number.isInteger(g.h2) && Number.isInteger(g.oh2) ? g.oh2 : null }));
    const periodRows = (kind) => periodCandidates.filter(g => Number.isInteger(g[kind]) && Number.isInteger(g["o" + kind]) && g[kind] >= 0 && g["o" + kind] >= 0)
      .slice(0, 5).map(g => ({ eventId:g.eventId, date:g.date, competitionId:g.competitionId, competitionName:g.competitionName,
        teamId:String(teamId), opponentId:g.opponentId, completed:true, provider:"ncaa-api", venue:g.venue || null, seasonYear:g.seasonYear || null,
        myFT:g.myFT, oppFT:g.oppFT, [kind]:g[kind], ["o" + kind]:g["o" + kind] }));
    const h1GameRows5 = periodRows("h1"), h2GameRows5 = periodRows("h2");
    const advancedCandidateRows = periodCandidates.map(g => ({ eventId:g.eventId, date:g.date, competitionId:g.competitionId,
      competitionName:g.competitionName, teamId:String(teamId), opponentId:g.opponentId, completed:true, provider:"ncaa-api",
      venue:g.venue || null, seasonId:g.seasonYear || null, seasonYear:g.seasonYear || null,
      myFT:g.myFT, oppFT:g.oppFT, paceAudit:g.paceAudit || null }));
    const h2hCandidateRows = periodCandidates.map(g => ({ eventId:g.eventId, date:g.date, competitionId:g.competitionId,
      competitionName:g.competitionName, teamId:String(teamId), opponentId:g.opponentId, completed:true, provider:"ncaa-api",
      venue:g.venue || null, seasonYear:g.seasonYear || null, seasonType:g.seasonType != null ? g.seasonType : null,
      myFT:g.myFT, oppFT:g.oppFT, h1:Number.isInteger(g.h1) && Number.isInteger(g.oh1) ? g.h1 : null,
      oh1:Number.isInteger(g.h1) && Number.isInteger(g.oh1) ? g.oh1 : null,
      h2:Number.isInteger(g.h2) && Number.isInteger(g.oh2) ? g.h2 : null,
      oh2:Number.isInteger(g.h2) && Number.isInteger(g.oh2) ? g.oh2 : null }));
    const h1GameRows = h1GameRows5.slice(0, 5);
    /* Retain bounded, event-linked H2 candidates so Home/Away can select five independently. */
    const h2GameRows = periodCandidates.filter(g => Number.isInteger(g.h2) && Number.isInteger(g.oh2) && g.h2 >= 0 && g.oh2 >= 0)
      .map(g => ({ eventId:g.eventId, date:g.date, competitionId:g.competitionId, competitionName:g.competitionName,
        teamId:String(teamId), opponentId:g.opponentId, completed:true, provider:"ncaa-api", venue:g.venue || null, seasonYear:g.seasonYear || null,
        myFT:g.myFT, oppFT:g.oppFT, h2:g.h2, oh2:g.oh2, h2Source:g.h2Source || "ncaa-provider-half-2" }));
    const canonical = selected.map(g => ({ eventId:g.eventId, date:g.date, competitionId:g.competitionId,
      competitionName:g.competitionName, teamId:String(teamId), opponentId:g.opponentId, completed:true, provider:"ncaa-api", venue:g.venue || null,
      myFT:g.myFT, oppFT:g.oppFT, regulationScore:g.myFT, opponentRegulationScore:g.oppFT,
      paceAudit:g.paceAudit || null,
      h1:Number.isInteger(g.h1) && Number.isInteger(g.oh1) ? g.h1 : null, oh1:Number.isInteger(g.h1) && Number.isInteger(g.oh1) ? g.oh1 : null,
      h2:Number.isInteger(g.h2) && Number.isInteger(g.oh2) ? g.h2 : null, oh2:Number.isInteger(g.h2) && Number.isInteger(g.oh2) ? g.oh2 : null }));
    const h1Rows = periodCandidates.filter(g => Number.isInteger(g.h1) && Number.isInteger(g.oh1)).slice(0, 5);
    const h2Rows = periodCandidates.filter(g => Number.isInteger(g.h2) && Number.isInteger(g.oh2)).slice(0, 5);
    const h1Scored = h1Rows.map(g => g.h1), h1Allowed = h1Rows.map(g => g.oh1);
    const h2Scored = h2Rows.map(g => g.h2), h2Allowed = h2Rows.map(g => g.oh2);
    const h1Dates = h1Rows.map(g => g.date), h2Dates = h2Rows.map(g => g.date);
    const exactAligned = canonical.length === scored.length && canonical.every((r,i) => r.myFT === scored[i] && r.oppFT === allowed[i]);
    const buildVenueHistory = (venueKey) => {
      const seasonOrder = (Array.isArray(ctx.bundle.years) ? ctx.bundle.years : []).map(Number), seasonRank = y => { const i = seasonOrder.indexOf(Number(y)); return i < 0 ? seasonOrder.length : i; }, prioritizeSeason = rows => rows.slice().sort((a,b) => seasonRank(a.seasonYear)-seasonRank(b.seasonYear) || (b.ms-a.ms));
      const venueGames = prioritizeSeason(games.filter(g => g.venue === venueKey)).slice(0, 5), venue5 = venueGames.slice(0, 5);
      const venueH1 = prioritizeSeason(periodCandidates.filter(g => g.venue === venueKey && Number.isInteger(g.h1) && Number.isInteger(g.oh1))).slice(0, 5), venueH2 = prioritizeSeason(periodCandidates.filter(g => g.venue === venueKey && Number.isInteger(g.h2) && Number.isInteger(g.oh2))).slice(0, 5);
      const makeRow = g => ({ eventId:g.eventId, date:g.date, venue:venueKey, competitionId:g.competitionId,
        competitionName:g.competitionName, teamId:String(teamId), opponentId:g.opponentId, completed:true, provider:"ncaa-api", seasonYear:g.seasonYear || null,
        myFT:g.myFT, oppFT:g.oppFT, regulationScore:g.myFT, opponentRegulationScore:g.oppFT,
        h1:Number.isInteger(g.h1) ? g.h1 : null, oh1:Number.isInteger(g.oh1) ? g.oh1 : null,
        h2:Number.isInteger(g.h2) ? g.h2 : null, oh2:Number.isInteger(g.oh2) ? g.oh2 : null, h2Source:g.h2Source || null, paceAudit:g.paceAudit || null });
      const vRows5 = venueGames.map(makeRow), vRows = vRows5.slice(0, 5), vH1Rows5 = venueH1.map(makeRow), vH1Rows = vH1Rows5.slice(0, 5),
        vH2Rows5 = venueH2.map(makeRow), vH2Rows = vH2Rows5.slice(0, 5);
      const vScored = venue5.map(g=>g.myFT), vAllowed = venue5.map(g=>g.oppFT), vDates = venue5.map(g=>g.date);
      const vH1Scored = vH1Rows.map(g=>g.h1), vH1Allowed = vH1Rows.map(g=>g.oh1), vH1Dates = vH1Rows.map(g=>g.date);
      const vH2Scored = vH2Rows.map(g => g.h2), vH2Allowed = vH2Rows.map(g => g.oh2), vH2Dates = vH2Rows.map(g => g.date);
      return { scored:vScored, allowed:vAllowed, scored5:vScored, allowed5:vAllowed,
        scored5:venueGames.map(g=>g.myFT), allowed5:venueGames.map(g=>g.oppFT), scoredDates:vDates, allowedDates:vDates,
        ftScoredDates:vDates, ftAllowedDates:vDates, scoredDates5:venueGames.map(g=>g.date), allowedDates5:venueGames.map(g=>g.date),
        ftScoredDates5:venueGames.map(g=>g.date), ftAllowedDates5:venueGames.map(g=>g.date),
        h1Scored:vH1Scored, h1Allowed:vH1Allowed, h1Scored5:vH1Scored.slice(0, 5), h1Allowed5:vH1Allowed.slice(0, 5),
        h1Scored5:vH1Rows5.map(g=>g.h1), h1Allowed5:vH1Rows5.map(g=>g.oh1), h1ScoredDates:vH1Dates, h1AllowedDates:vH1Dates,
        h1ScoredDates5:vH1Rows5.map(g=>g.date), h1AllowedDates5:vH1Rows5.map(g=>g.date),
        h1GameRows:vH1Rows, h1GameRows5:vH1Rows5, h2Scored:vH2Scored, h2Allowed:vH2Allowed,
        h2Scored5:vH2Rows5.map(g=>g.h2), h2Allowed5:vH2Rows5.map(g=>g.oh2), h2ScoredDates5:vH2Rows5.map(g=>g.date), h2AllowedDates5:vH2Rows5.map(g=>g.date),
        h2GameRows:vH2Rows, h2GameRows5:vH2Rows5, eventIds:venue5.map(g=>g.eventId), eventIds5:venueGames.map(g=>g.eventId),
        overallGameRows:vRows, overallGameRows5:vRows5, gameRows5:vRows, gameRows5:vRows5,
        competitionTags:vRows.map(g=>({eventId:g.eventId,date:g.date,competitionId:g.competitionId,completed:true,provider:g.provider,teamId:g.teamId,opponentId:g.opponentId})),
        competitionTags5:vRows5.map(g=>({eventId:g.eventId,date:g.date,competitionId:g.competitionId,completed:true,provider:g.provider,teamId:g.teamId,opponentId:g.opponentId})),
        inputIntegrity:{ok:vRows.length>=5,overallAligned:true,completeOverall:vRows.length,overallGameRows:vRows,h1GameRows:vH1Rows,h2GameRows:vH2Rows},
        venueReliable:venue5.length>=5, venueSelection:{seasonOrder:seasonOrder.slice(),sampleCount:venueGames.length,currentSeasonCount:venueGames.filter(g=>Number(g.seasonYear)===Number(seasonOrder[0])).length,previousSeasonCount:venueGames.filter(g=>Number(g.seasonYear)===Number(seasonOrder[1])).length,complete:venueGames.length>=5}, source:"ncaa-api" };
    };
    const venueHistories = requiredVenue ? null : { home:buildVenueHistory("home"), away:buildVenueHistory("away") };
    const result = { venueHistories, scored, allowed, scored5:scored, allowed5:allowed, scored5, allowed5, scoredDates:dates, allowedDates:dates,
      scoredDates5:dates5, allowedDates5:dates5, ftScoredDates:dates, ftAllowedDates:dates,
      ftScoredDates5:dates5, ftAllowedDates5:dates5, eventIds5:selected5.map(g=>g.eventId), overallGameRows5:canonical5,
      h1Scored:h1Scored.slice(0, 5), h1Allowed:h1Allowed.slice(0, 5), h1Scored5:h1Scored.slice(0, 5), h1Allowed5:h1Allowed.slice(0, 5),
      h1Scored5:h1Scored, h1Allowed5:h1Allowed, h1ScoredDates:h1Dates.slice(0, 5), h1AllowedDates:h1Dates.slice(0, 5),
      h1ScoredDates5:h1Dates, h1AllowedDates5:h1Dates, h1GameRows, h1GameRows5,
      h2Scored:h2Scored.slice(0, 5), h2Allowed:h2Allowed.slice(0, 5), h2Scored5:h2Scored.slice(0, 5), h2Allowed5:h2Allowed.slice(0, 5),
      h2Scored5:h2Scored, h2Allowed5:h2Allowed, h2ScoredDates5:h2Dates, h2AllowedDates5:h2Dates, h2GameRows, h2GameRows5,
      h2hCandidateRows,
      qScored:[[],[],[],[]], qAllowed:[[],[],[],[]], qGames:0,
      eventIds:selected.map(g=>g.eventId), overallGameRows:canonical,
      paceAuditRows:canonical.map(g=>g.paceAudit).filter(Boolean),
      inputIntegrity:{ok:selected.length>=5 && exactAligned,overallAligned:exactAligned,h1Aligned:h1Scored.length===h1Allowed.length,
        h2Aligned:h2Scored.length===h2Allowed.length,quartersAligned:false,
        completeOverall:Math.min(5, selected.length), completeOverall5:selected5.length,
        overallGameRows:canonical, overallGameRows5:canonical5, h1GameRows, h1GameRows5, h2GameRows, h2GameRows5},
      summariesExamined:examined, completeGames:selected.length, selectedCompleteEventIds:selected.map(g=>g.eventId),
      unverifiedOpponentRosterCount, periodCandidateGames:periodCandidates.length, periodSamples:{h1:h1Scored.length,h2:h2Scored.length}, h2Source:"ncaa_provider_regulation_half_2", h2CandidateCount:h2GameRows.length,
      summaryDiagnostics:[],
      competitionTags:canonical.map(g=>({eventId:g.eventId,competitionId:g.competitionId,competitionName:g.competitionName,date:g.date,seasonId:g.seasonId,completed:true,provider:"ncaa-api",teamId:g.teamId,opponentId:g.opponentId})),
      competitionTags5:canonical5.map(g=>({eventId:g.eventId,competitionId:g.competitionId,competitionName:g.competitionName,date:g.date,seasonId:g.seasonId,completed:true,provider:"ncaa-api",teamId:g.teamId,opponentId:g.opponentId})),
      paintScored:scored, paintAllowed:allowed, ortg5:[],drtg5:[],pace5:[],ortgDates5:[],drtgDates5:[],paceDates5:[],
      venueReliable:!requiredVenue || selected.length>0, source:"ncaa-api", seasonYears:ctx.bundle.years,
      scheduleRequests:ctx.bundle.requests || [], scheduleErrors:ctx.bundle.errors || [],
      missingPeriods: (h1Scored.length || h2Scored.length)
        ? (h1Scored.length + "/" + selected.length + " H1; " + h2Scored.length + "/" + selected.length + " H2 period rows verified")
        : "NCAA provider period details unavailable for this sample; FT history remains separate and valid." };
    result.advancedCandidateRows = advancedCandidateRows;
    result.advancedStatsCandidateCount = periodCandidates.length;
    Object.defineProperty(result, "__bbNCAAEnrichmentGames", { value:periodCandidates, enumerable:false, configurable:false });
    return result;
  })();
}
async function fetchNcaaSchedule(base, teamId, requiredVenue, allowFallback = true, leagueKey = "ncaa", teamName = "") {
  return bbNCAAFetchHistory(teamId, teamName, requiredVenue, leagueKey);
}
async function fetchNcaaH2H(base, teamAId, teamBId, leagueKey = "ncaa", statsA, statsB) {
  void base;
  const aId=String(teamAId||""), bId=String(teamBId||"");
  if(!aId||!bId||aId===bId||!statsA||!statsB)return [];
  const rowsA=Array.isArray(statsA.h2hCandidateRows)&&statsA.h2hCandidateRows.length?statsA.h2hCandidateRows:[...(Array.isArray(statsA.overallGameRows5)?statsA.overallGameRows5:[]),...(Array.isArray(statsA.overallGameRows)?statsA.overallGameRows:[])];
  const rowsB=Array.isArray(statsB.h2hCandidateRows)&&statsB.h2hCandidateRows.length?statsB.h2hCandidateRows:[...(Array.isArray(statsB.overallGameRows5)?statsB.overallGameRows5:[]),...(Array.isArray(statsB.overallGameRows)?statsB.overallGameRows:[])];
  const indexB=new Map();
  rowsB.forEach(r=>{if(!r||!r.eventId)return;const k=String(r.eventId);if(!indexB.has(k))indexB.set(k,[]);indexB.get(k).push(r);});
  const meta=typeof getCurrentFixtureMeta==="function"?getCurrentFixtureMeta():{};
  const fixtureMs=bbParseEventTimeMs(meta.eventDate||meta.startTimestamp||meta.eventTimestamp);
  const predictionCutoff=bb710CutoffMs(), fromMs=bbParseEventTimeMs(BB_H2H_FROM_ISO);
  if(!Number.isFinite(fixtureMs)||!Number.isFinite(predictionCutoff)||!Number.isFinite(fromMs))return [];
  const cutoff=Math.min(fixtureMs,predictionCutoff);
  const league=typeof normalizeLeagueKey==="function"?normalizeLeagueKey(leagueKey):String(leagueKey||"").toLowerCase();
  const currentComp=String((typeof bbModelCompetitionId==="function"?bbModelCompetitionId(AppState?.context?.data):"")||window.__bbResolvedCompetitionId||"");
  if(!currentComp)return [];
  const currentMeta=meta||{};
  const seasonTypeKey = value => {
    if (value == null || value === "") return "";
    if (typeof value === "object") return seasonTypeKey(value.type != null ? value.type : value.id != null ? value.id : value.name != null ? value.name : value.value);
    const numeric = Number(value);
    return Number.isFinite(numeric) ? "n:" + numeric : "s:" + String(value).trim().toLowerCase();
  };
  const targetSeasonType=seasonTypeKey(currentMeta.seasonType);
  const seen=new Set(), out=[];
  rowsA.forEach(ra=>{
    if(!ra||ra.completed!==true||String(ra.teamId||"")!==aId||String(ra.opponentId||"")!==bId)return;
    const id=String(ra.eventId||""), date=bbParseEventTimeMs(ra.date);
    const comp=String(ra.competitionId||"");
    if(!id||!Number.isFinite(date)||date<fromMs||date>=cutoff||!comp||comp!==currentComp||seen.has(id))return;
    if(targetSeasonType&&seasonTypeKey(ra.seasonType)!==targetSeasonType)return;
    const matches=indexB.get(id)||[];
    const rb=matches.find(r=>r&&r.completed===true&&String(r.teamId||"")===bId&&String(r.opponentId||"")===aId&&String(r.competitionId||"")===comp&&bbParseEventTimeMs(r.date)===date);
    if(!rb)return;
    if(targetSeasonType&&seasonTypeKey(rb.seasonType)!==targetSeasonType)return;
    const aFT=bbStrictFinite(ra.myFT)?Number(ra.myFT):NaN,bFT=bbStrictFinite(rb.myFT)?Number(rb.myFT):NaN;
    if(!Number.isFinite(aFT)||!Number.isFinite(bFT)||aFT<=0||bFT<=0)return;
    if(!bbStrictFinite(ra.oppFT)||!bbStrictFinite(rb.oppFT)||Number(ra.oppFT)!==bFT||Number(rb.oppFT)!==aFT)return;
    const h1Ok=[ra.h1,rb.h1,ra.oh1,rb.oh1].every(bbStrictFinite)&&Number(ra.h1)===Number(rb.oh1)&&Number(rb.h1)===Number(ra.oh1);
    const h2Ok=[ra.h2,rb.h2,ra.oh2,rb.oh2].every(bbStrictFinite)&&Number(ra.h2)===Number(rb.oh2)&&Number(rb.h2)===Number(ra.oh2);
    const row={id:id,eventId:id,date:new Date(date).toISOString(),status:"STATUS_FINAL",completed:true,
      scoreA:aFT,scoreB:bFT,teamAId:aId,teamBId:bId,competitionId:comp,competitionName:ra.competitionName||rb.competitionName||"",
      provider:"ncaa-api",__bbSourceProvider:"ncaa-api",__bbH2HScopeVerified:true,seasonType:ra.seasonType??rb.seasonType??null,
      h1A:h1Ok?Number(ra.h1):null,h1B:h1Ok?Number(rb.h1):null,
      h2A:h2Ok?Number(ra.h2):null,h2B:h2Ok?Number(rb.h2):null,
      hasH1:h1Ok};
    if(row.h1A!=null&&row.h1B!=null&&row.h2A!=null&&row.h2B!=null){row.aQ=null;row.bQ=null;}
    seen.add(id);out.push(row);
  });
  return out.sort((a,b)=>bbParseEventTimeMs(b.date)-bbParseEventTimeMs(a.date)).slice(0, 5); /* [AUDIT-LOCKED #101] CLOSED — NCAA automatic H2H rows require reciprocal completed event records, exact opponent/team identity, matching event date/competition/season type, pre-fixture and pre-prediction cutoff timestamps, the configured history floor, mirrored positive FT scores, and cross-matched H1/H2 fields; missing halves stay null. Regression: Pack 03 Issue 19. */
}
// BB-SECTION-0017-D END | NAME=NCAA SCHEDULE TEAM HISTORY H2H AND BOXSCORE ENRICHMENT
// BB-SECTION-0017-E START | NAME=EUROLEAGUE AND INCROWD FIXTURES LIVE DATA AND ADVANCED BOXSCORES
/* BB-FUNCTION-INVENTORY START | OWNER=BB-SECTION-0017-E | COUNT=84 */
/* F1757 | renderInjuryBox | BB-SECTION-0017-E | lines 043041-043073 | function declaration | role=renderer | inputs=(boxId, contentId, inj) | output=no value returned; 1 bare return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=push, join */
/* F1758 | getEuroleagueSeasonCodes | BB-SECTION-0017-E | lines 043077-043098 | function declaration | role=utility | inputs=(league) | output=1 value return(s); 1 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=getIncrowdEuroCompetition, push */
/* F1759 | euroleagueGamesUrl | BB-SECTION-0017-E | lines 043099-043112 | function declaration | role=utility | inputs=(seasonCode, competition) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1760 | euroleagueClubsUrl | BB-SECTION-0017-E | lines 043113-043126 | function declaration | role=utility | inputs=(seasonCode, competition) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1761 | euroleagueGameIsPlayed | BB-SECTION-0017-E | lines 043134-043156 | function declaration | role=utility | inputs=(g) | output=4 value return(s); 4 return statement(s) | called=YES, 11 static name-based call reference(s) | dependencies=none statically matched */
/* F1762 | euroleagueGameIsUpcoming | BB-SECTION-0017-E | lines 043157-043162 | function declaration | role=utility | inputs=(g) | output=3 value return(s); 3 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=euroleagueGameIsPlayed */
/* F1763 | euroleagueGameIsLive | BB-SECTION-0017-E | lines 043163-043173 | function declaration | role=utility | inputs=(g) | output=4 value return(s); 4 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=euroleagueGameIsPlayed */
/* F1764 | euroleagueDisplayClock | BB-SECTION-0017-E | lines 043174-043179 | function declaration | role=renderer | inputs=(g) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1765 | bbSideOtPoints | BB-SECTION-0017-E | lines 043180-043187 | function declaration | role=utility | inputs=(side) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1766 | n | BB-SECTION-0017-E | lines 069531-069531 | arrow function | role=utility | inputs=(v) | output=implicit expression value | called=YES, 31 static name-based call reference(s) | dependencies=none statically matched */
/* F1767 | bbRegCore | BB-SECTION-0017-E | lines 043191-043209 | function declaration | role=utility | inputs=(side, full) | output=6 value return(s); 6 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=n, bbSideOtPoints */
/* F1768 | n | BB-SECTION-0017-E | lines 069531-069531 | arrow function | role=utility | inputs=(v) | output=implicit expression value | called=YES, 31 static name-based call reference(s) | dependencies=none statically matched */
/* F1769 | bbRegFromQuarters | BB-SECTION-0017-E | lines 043210-043210 | function declaration | role=utility | inputs=(side, full) | output=1 value return(s); 1 return statement(s) | called=NO direct name-based call found; may be callback/export/event/property | dependencies=bbRegCore */
/* F1770 | bbH2HRegScore | BB-SECTION-0017-E | lines 043214-043225 | function declaration | role=calculation | inputs=(side, full) | output=3 value return(s); 3 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=bbRegCore */
/* F1771 | alt | BB-SECTION-0017-E | lines 043250-043250 | arrow function | role=utility | inputs=(k) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1772 | bbQuarterH1 | BB-SECTION-0017-E | lines 043226-043233 | function declaration | role=utility | inputs=(side) | output=3 value return(s); 3 return statement(s) | called=YES, 9 static name-based call reference(s) | dependencies=n */
/* F1773 | n | BB-SECTION-0017-E | lines 069531-069531 | arrow function | role=utility | inputs=(v) | output=implicit expression value | called=YES, 31 static name-based call reference(s) | dependencies=none statically matched */
/* F1774 | euroleagueQuartersToLinescores | BB-SECTION-0017-E | lines 043234-043252 | function declaration | role=calculation | inputs=(side) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=push */
/* F1775 | incrowdGameToEspnCompetition | BB-SECTION-0017-E | lines 043253-043304 | function declaration | role=renderer | inputs=(g) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=euroleagueGameIsPlayed, euroleagueGameIsLive, euroleagueDisplayClock, euroleagueQuartersToLinescores */
/* F1776 | matchIncrowdGameByEventId | BB-SECTION-0017-E | lines 043305-043316 | function declaration | role=event handler | inputs=(games, eventId) | output=2 value return(s); 2 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=find */
/* F1777 | normalizeApiLiveEuroGame | BB-SECTION-0017-E | lines 043317-043345 | function declaration | role=fetcher | inputs=(g) | output=2 value return(s); 2 return statement(s) | called=NO direct name-based call found; may be callback/export/event/property | dependencies=none statically matched */
/* F1778 | fetchApiLiveEuroSeasonGames | BB-SECTION-0017-E | lines 043346-043364 | function declaration | role=fetcher; async | inputs=(seasonCode, competition) | output=3 value return(s); 3 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=proxyFetch, logDebug */
/* F1779 | bbEuroStatNumber | BB-SECTION-0017-E | lines 043368-043373 | function declaration | role=calculation | inputs=(value) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1780 | bbEuroFlattenStats | BB-SECTION-0017-E | lines 043374-043398 | function declaration | role=calculation | inputs=(source) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=walk */
/* F1781 | walk | BB-SECTION-0017-E | lines 043405-043424 | arrow function | role=utility | inputs=(v, depth) | output=no value returned; 2 bare return statement(s) | called=YES, 15 static name-based call reference(s) | dependencies=none statically matched */
/* F1782 | bbEuroLeagueStatsMap | BB-SECTION-0017-E | lines 043399-043436 | function declaration | role=calculation | inputs=(side) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=bbEuroFlattenStats, get */
/* F1783 | norm | BB-SECTION-0017-E | lines 065603-065603 | arrow function | role=utility | inputs=(v) | output=implicit expression value | called=YES, 49 static name-based call reference(s) | dependencies=none statically matched */
/* F1784 | get | BB-SECTION-0017-E | lines 043432-043440 | arrow function | role=utility | inputs=(aliases) | output=2 value return(s); 2 return statement(s) | called=YES, 256 static name-based call reference(s) | dependencies=norm, find, bbEuroStatNumber */
/* F1785 | bbEuroSideCode | BB-SECTION-0017-E | lines 043437-043443 | function declaration | role=utility | inputs=(side) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=_euroSideIdentityNodes, find */
/* F1786 | bbEuroSideName | BB-SECTION-0017-E | lines 043444-043450 | function declaration | role=utility | inputs=(side) | output=3 value return(s); 3 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=_euroSideIdentityNodes */
/* F1787 | bbEuroExtractGameStats | BB-SECTION-0017-E | lines 043451-043484 | function declaration | role=calculation | inputs=(payload, game) | output=4 value return(s); 4 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=bbEuroGameSideCode, find, bbEuroSideCode, bbEuroSideName, nameMatch, bbEuroLeagueStatsMap */
/* F1788 | nameMatch | BB-SECTION-0017-E | lines 043504-043504 | arrow function | role=utility | inputs=(a, b) | output=implicit expression value | called=YES, 2 static name-based call reference(s) | dependencies=_euroNormName, bbStrictTeamNameMatch, bbEuroAliasMatch */
/* F1789 | bbEuroOvertimeStatus | BB-SECTION-0017-E | lines 043485-043501 | function declaration | role=calculation | inputs=(game, payload) | output=7 value return(s); 7 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=bbQxPeriods, values */
/* F1790 | bbEuroBoxscoreCacheKey | BB-SECTION-0017-E | lines 043502-043507 | function declaration | role=fetcher | inputs=(game, competition) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=split */
/* F1791 | bbEuroPersistentBoxscoreCache | BB-SECTION-0017-E | lines 043510-043520 | function declaration | role=fetcher | inputs=(none) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=getItem, parse */
/* F1792 | bbEuroReadCachedGameBoxscore | BB-SECTION-0017-E | lines 043521-043530 | function declaration | role=fetcher | inputs=(game, competition) | output=4 value return(s); 4 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=bbEuroBoxscoreCacheKey, get, bbEuroPersistentBoxscoreCache, set */
/* F1793 | bbEuroPersistGameBoxscore | BB-SECTION-0017-E | lines 043531-043542 | function declaration | role=fetcher | inputs=(key, record) | output=no value returned; 1 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbEuroPersistentBoxscoreCache, set, setItem, engineDebug */
/* F1794 | bbEuroFetchGameBoxscore | BB-SECTION-0017-E | lines 043543-043582 | function declaration | role=fetcher; async | inputs=(game, competition) | output=4 value return(s); 4 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=split, bbEuroReadCachedGameBoxscore, get, set */
/* F1795 | bbEuroApplyHistoryBoxscore | BB-SECTION-0017-E | lines 043583-043605 | function declaration | role=fetcher | inputs=(game, box, league) | output=3 value return(s); 3 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=bbEuroGameSideCode, bbPaceAuditReadInputs, getLeagueRegulationMinutes, bbH2HEventCompetitionId, bbH2HVerifyIncrowdEuroFeedScope, bbPaceAuditConfiguredPolicy, calculateAdvancedMetrics, plus 2 more */
/* F1796 | bbEuroRefreshCurrentAdvancedRows | BB-SECTION-0017-E | lines 043606-043630 | function declaration | role=renderer | inputs=(game, league) | output=no value returned; 2 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=now */
/* F1797 | bbEuroScheduleHistoryBoxscores | BB-SECTION-0017-E | lines 043631-043651 | function declaration | role=fetcher | inputs=(jobs) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=resolve */
/* F1798 | pump | BB-SECTION-0017-E | lines 043665-043677 | arrow function | role=utility; async | inputs=(none) | output=no value returned; 1 bare return statement(s) | called=NO direct name-based call found; may be callback/export/event/property | dependencies=now, bbEuroFetchGameBoxscore, bbEuroApplyHistoryBoxscore, set, engineDebug */
/* F1799 | bbEuroAttachHistoryBoxscores | BB-SECTION-0017-E | lines 043652-043665 | function declaration | role=fetcher; async | inputs=(allGames, teamCodes, league, asOfOverride, excludeGameId) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbResolvePredictionCutoffMs, euroleagueGameIsPlayed, bbParseEventTimeMs, bbEuroGameSideCode, set, values, bbEuroReadCachedGameBoxscore, plus 3 more */
/* F1800 | findIncrowdEuroGameByEventId | BB-SECTION-0017-E | lines 043666-043689 | function declaration | role=event handler; async | inputs=(league, eventId, opts) | output=5 value return(s); 5 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=bbStrictFinite, getEuroleagueSeasonCodes, all, engineDebug, matchIncrowdGameByEventId */
/* F1801 | enrichIncrowdGameWithLiveHeader | BB-SECTION-0017-E | lines 043690-043717 | function declaration | role=renderer; async | inputs=(g) | output=5 value return(s); 5 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=euroleagueGameIsPlayed, split, proxyFetch */
/* F1802 | pollIncrowdEuroLiveForLeague | BB-SECTION-0017-E | lines 043718-043806 | function declaration | role=renderer; async | inputs=(league, eventIds, signal) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=getEuroleagueSeasonCodes, fetchEuroleagueSeasonGames, matchIncrowdGameByEventId, findIncrowdEuroGameByEventId, euroleagueGameIsLive, euroleagueGameIsPlayed, enrichIncrowdGameWithLiveHeader, plus 8 more */
/* F1803 | fetchIncrowdEuroCompetitionForEvent | BB-SECTION-0017-E | lines 043807-043815 | function declaration | role=event handler; async | inputs=(league, eventId) | output=2 value return(s); 2 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=findIncrowdEuroGameByEventId, euroleagueGameIsLive, euroleagueGameIsPlayed, enrichIncrowdGameWithLiveHeader, incrowdGameToEspnCompetition */
/* F1804 | fetchEuroleagueSeasonGames | BB-SECTION-0017-E | lines 043816-043849 | function declaration | role=fetcher; async | inputs=(seasonCode, competition, opts) | output=3 value return(s); 3 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=bbStrictFinite, get, now, decorateIncrowdGames, euroleagueGamesUrl, proxyFetch, set, plus 1 more */
/* F1805 | decorateIncrowdGames | BB-SECTION-0017-E | lines 043854-043858 | arrow function | role=renderer | inputs=(items) | output=implicit expression value | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1806 | fetchEuroleagueClubs | BB-SECTION-0017-E | lines 043850-043881 | function declaration | role=fetcher; async | inputs=(seasonCode, competition) | output=3 value return(s); 3 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=get, now, proxyFetch, euroleagueClubsUrl, set, engineDebug, logDebug */
/* F1807 | loadEuroleagueGamesForStats | BB-SECTION-0017-E | lines 043882-043932 | function declaration | role=calculation; async | inputs=(league) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=getEuroleagueSeasonCodes, all */
/* F1808 | loadOne | BB-SECTION-0017-E | lines 043920-043943 | arrow function | role=utility; async | inputs=(code) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=fetchEuroleagueSeasonGames */
/* F1809 | buildEuroleagueTeamStats | BB-SECTION-0017-E | lines 043933-044206 | function declaration | role=calculation | inputs=(teamCode, allGames, requiredVenue, asOfOverride, excludeGameId, integrityCompetitionId, leagueKey) | output=3 value return(s); 3 return statement(s) | called=YES, 8 static name-based call reference(s) | dependencies=values, bbResolvePredictionCutoffMs, getIncrowdEuroCompetition */
/* F1810 | _h1Ok | BB-SECTION-0017-E | lines 044041-044043 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=YES, 6 static name-based call reference(s) | dependencies=none statically matched */
/* F1811 | _qOk | BB-SECTION-0017-E | lines 044044-044048 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=YES, 18 static name-based call reference(s) | dependencies=none statically matched */
/* F1812 | bbEuroGameSideCode | BB-SECTION-0017-E | lines 044207-044213 | function declaration | role=utility | inputs=(side) | output=2 value return(s); 2 return statement(s) | called=YES, 22 static name-based call reference(s) | dependencies=_euroSideIdentityNodes, find */
/* F1813 | bbEuroH2HSideCodeSelfTest | BB-SECTION-0017-E | lines 044214-044219 | function declaration | role=utility | inputs=(none) | output=1 value return(s); 1 return statement(s) | called=NO direct name-based call found; may be callback/export/event/property | dependencies=bbEuroGameSideCode */
/* F1814 | buildEuroleagueH2H | BB-SECTION-0017-E | lines 044221-044290 | function declaration | role=utility | inputs=(teamACode, teamBCode, allGames, league) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbH2HSelectedCompetitionIds, bbH2HAttachSelectedIds */
/* F1815 | _euroNormName | BB-SECTION-0017-E | lines 044291-044297 | function declaration | role=utility | inputs=(v) | output=1 value return(s); 1 return statement(s) | called=YES, 10 static name-based call reference(s) | dependencies=normalize */
/* F1816 | bbEuroNameTokens | BB-SECTION-0017-E | lines 044301-044305 | function declaration | role=utility | inputs=(v) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=split, normalize */
/* F1817 | bbEuroAliasMatch | BB-SECTION-0017-E | lines 044306-044319 | function declaration | role=utility | inputs=(a, b) | output=5 value return(s); 5 return statement(s) | called=YES, 9 static name-based call reference(s) | dependencies=bbEuroNameTokens */
/* F1818 | _euroSideIdentityNodes | BB-SECTION-0017-E | lines 044322-044334 | function declaration | role=utility | inputs=(side) | output=2 value return(s); 2 return statement(s) | called=YES, 5 static name-based call reference(s) | dependencies=add, push */
/* F1819 | _euroSideNames | BB-SECTION-0017-E | lines 044335-044349 | function declaration | role=utility | inputs=(side) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=_euroSideIdentityNodes */
/* F1820 | _euroCollectClubEntries | BB-SECTION-0017-E | lines 044350-044372 | function declaration | role=utility | inputs=(clubs, allGames) | output=1 value return(s); 1 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1821 | add | BB-SECTION-0017-E | lines 058128-058128 | arrow function | role=utility | inputs=(side) | output=no value returned; 2 bare return statement(s) | called=YES, 258 static name-based call reference(s) | dependencies=_euroSideIdentityNodes, find, set, get, _euroSideNames */
/* F1822 | bbEuroNestedTeamResolverSelfTest | BB-SECTION-0017-E | lines 044373-044386 | function declaration | role=utility | inputs=(none) | output=1 value return(s); 1 return statement(s) | called=NO direct name-based call found; may be callback/export/event/property | dependencies=resolveEuroleagueTeamCode, check */
/* F1823 | check | BB-SECTION-0017-E | lines 069419-069419 | arrow function | role=utility | inputs=(name, ok) | output=implicit expression value | called=YES, 236 static name-based call reference(s) | dependencies=push */
/* F1824 | euroleagueCodeMatchesName | BB-SECTION-0017-E | lines 044388-044403 | function declaration | role=utility | inputs=(code, name, clubs, allGames) | output=7 value return(s); 7 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=_euroNormName, _euroCollectClubEntries, get, bbEuroAliasMatch */
/* F1825 | resolveEuroleagueTeamCode | BB-SECTION-0017-E | lines 044404-044427 | function declaration | role=utility | inputs=(nameOrCode, clubs, allGames) | output=8 value return(s); 8 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=_euroNormName, _euroCollectClubEntries, push, bbEuroAliasMatch, bbStrictTeamNameMatch, bbSportyNameScore2 */
/* F1826 | loadFixturesEuroleague | BB-SECTION-0017-E | lines 044428-044506 | function declaration | role=fetcher; async | inputs=(league, offset, myToken, absoluteDateKey) | output=no value returned; 5 bare return statement(s) | called=NO direct name-based call found; may be callback/export/event/property | dependencies=getLocalDateKey, getIncrowdEuroCompetition, getEuroleagueSeasonCodes, fetchEuroleagueSeasonGames, logDebug */
/* F1827 | bbEuroBuildTargetFixtureMeta | BB-SECTION-0017-E | lines 044510-044535 | function declaration | role=fetcher | inputs=(league, selectedFixture) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbH2HVerifyIncrowdEuroFeedScope */
/* F1828 | fetchEuroleagueCore | BB-SECTION-0017-E | lines 044536-044972 | function declaration | role=fetcher; async | inputs=(league, teamAName, teamBName) | output=no value returned; 3 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=getIncrowdEuroCompetition, setStatusHTML, getEuroleagueSeasonCodes, all, loadEuroleagueGamesForStats, fetchEuroleagueClubs, join, plus 42 more */
/* F1829 | _stillValid | BB-SECTION-0017-E | lines 044571-044591 | function expression | role=utility | inputs=(idA, idB) | output=8 value return(s); 8 return statement(s) | called=YES, 9 static name-based call reference(s) | dependencies=none statically matched */
/* F1830 | _codeKnown | BB-SECTION-0017-E | lines 044626-044626 | arrow function | role=utility | inputs=(c) | output=implicit expression value | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1831 | _pickCode | BB-SECTION-0017-E | lines 044627-044636 | arrow function | role=utility | inputs=(name, selected, fxName, fxCode) | output=5 value return(s); 5 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=_euroNormName, _codeKnown, euroleagueCodeMatchesName, resolveEuroleagueTeamCode */
/* F1832 | _playedCount | BB-SECTION-0017-E | lines 044647-044653 | arrow function | role=utility | inputs=(code) | output=implicit expression value | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1833 | _noDataMsg | BB-SECTION-0017-E | lines 044654-044655 | arrow function | role=utility | inputs=(name, code) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=safeText, _playedCount */
/* F1834 | _fallbackVenueRole | BB-SECTION-0017-E | lines 044658-044661 | arrow function | role=utility | inputs=(side, fallback) | output=2 value return(s); 2 return statement(s) | called=YES, 8 static name-based call reference(s) | dependencies=getFixtureSideRole */
/* F1835 | _fillSide | BB-SECTION-0017-E | lines 044687-044729 | function declaration | role=utility | inputs=(prefix, stats, venueStats, venue, name) | output=no value returned; 1 bare return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=push, _noDataMsg, join, safeText */
/* F1836 | isTeamA | BB-SECTION-0017-E | lines 044781-044781 | object function property | role=utility | inputs=(id) | output=implicit expression value | called=YES, 7 static name-based call reference(s) | dependencies=none statically matched */
/* F1837 | isStillValid | BB-SECTION-0017-E | lines 044782-044782 | object function property | role=utility | inputs=(none) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=_stillValid */
/* F1838 | _bindEuroSide | BB-SECTION-0017-E | lines 044918-044933 | arrow function | role=utility | inputs=(side, teamCode) | output=no value returned; 1 bare return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1839 | _p3EuroVenuePack | BB-SECTION-0017-E | lines 044947-044952 | arrow function | role=utility | inputs=(v) | output=implicit expression value | called=YES, 4 static name-based call reference(s) | dependencies=none statically matched */
/* F3354 | bbH2HHasInvalidSettlementStatus | BB-SECTION-0017-E | lines 043127-043133 | function declaration | role=utility | inputs=(g) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=none statically matched */
/* BB-FUNCTION-INVENTORY END | OWNER=BB-SECTION-0017-E */
function renderInjuryBox(boxId, contentId, inj) {
  const box = document.getElementById(boxId);
  const content = document.getElementById(contentId);
  if (!box || !content) return;
  inj = inj || {};
  const notes = Array.isArray(inj.notes) ? inj.notes : [];
  const bits = [];
  if (inj.availabilityStatus === "NOT_FETCHED_NCAA_SOURCE") {
    bits.push('<div class="inj-dtd">NCAA player availability was not fetched by this source — status UNKNOWN. Do not assume a full-strength roster.</div>');
  } else if (inj.fetchFailed) {
    bits.push(
      '<div class="inj-dtd">Injury feed unavailable — player availability UNKNOWN. Do not treat this roster as full strength.</div>',
    );
  }   else if ((inj.confirmedNone || inj.emptyFeed) && !notes.length) {
    bits.push(
      '<div class="inj-dtd">Injury feed empty — grade is not capped. Do not treat roster as confirmed full strength.</div>',
    );
  }   else if (!notes.length) {
    bits.push('<div>No ESPN absences listed. Confirm stars yourself before sides.</div>');
  }
  notes.forEach(function (n) {
    const cls = n.type === "out" ? "inj-out" : n.type === "dtd" ? "inj-dtd" : "";
    bits.push('<div class="' + cls + '">' + safeText(n.text) + "</div>");
  });
  const mult = Number(inj.scoringMult);
  if (Number.isFinite(mult) && mult < 0.999) {
    bits.push(
      "<div>Offense scaled to " +
        Math.round(mult * 100) +
        "% of last-5 after absences.</div>",
    );
  }
  content.innerHTML = bits.join("");
  box.style.display = "none";
}
const EUROLEAGUE_FEEDS_BASE =
  "https://feeds.incrowdsports.com/provider/euroleague-feeds/v2";
const _euroleagueSeasonCache = new Map();
function getEuroleagueSeasonCodes(league) {
  const now = new Date();
  const y = now.getFullYear();
  const month = now.getMonth();
  const primaryYear = month >= 8 ? y : y - 1;
  const meta =
    typeof getIncrowdEuroCompetition === "function"
      ? getIncrowdEuroCompetition(league)
      : { competition: "E" };
  const prefix = String(meta.competition || "E").toUpperCase();
  const oldestSeasonYear = 2021;
  const seasons = [];
  for (let sy = primaryYear; sy >= oldestSeasonYear; sy--) {
    seasons.push(prefix + sy);
  }
  return {
    primary: prefix + primaryYear,
    previous: prefix + (primaryYear - 1),
    competition: prefix,
    seasons,
  };
}
function euroleagueGamesUrl(seasonCode, competition) {
  const code = String(seasonCode || "");
  const comp = String(
    competition || (code && code.charAt(0)) || "E",
  ).toUpperCase();
  return (
    EUROLEAGUE_FEEDS_BASE +
    "/competitions/" +
    encodeURIComponent(comp) +
    "/seasons/" +
    encodeURIComponent(code) +
    "/games?limit=500"
  );
}
function euroleagueClubsUrl(seasonCode, competition) {
  const code = String(seasonCode || "");
  const comp = String(
    competition || (code && code.charAt(0)) || "E",
  ).toUpperCase();
  return (
    EUROLEAGUE_FEEDS_BASE +
    "/competitions/" +
    encodeURIComponent(comp) +
    "/seasons/" +
    encodeURIComponent(code) +
    "/clubs"
  );
}
function bbH2HHasInvalidSettlementStatus(g) {
  const rawStatus = g && g.status && typeof g.status === "object"
    ? (g.status.type || g.status.name || g.status.description || g.status.shortName || "")
    : (g && (g.status || g.statusText || g.gameStatus || g.gameState) || "");
  const status = String(rawStatus).trim().toLowerCase().replace(/[ _-]+/g, " ");
  return /\b(abandoned|void|invalid|no contest|postponed|cancelled|canceled|suspended|forfeit|walkover)\b/.test(status); /* [AUDIT-LOCKED #102] CLOSED — EuroLeague and KBL H2H builders must reject abandoned, void, invalid, no-contest, postponed, cancelled, suspended, forfeit and walkover settlements through this shared guard before treating an event as played. Regression: Pack 03 Issue 20. */
}
function euroleagueGameIsPlayed(g) {
  if (!g || bbH2HHasInvalidSettlementStatus(g)) return false;
  const st = String(g?.status || "").toLowerCase();
  if (st === "result" || st === "played" || st === "closed" || st === "final") return true;
  if (st === "confirmed" || st === "scheduled" || st === "fixture") return false;
  if (
    st === "playing" ||
    st === "live" ||
    st === "inprogress" ||
    st === "in_progress" ||
    st === "in play" ||
    st === "running" ||
    st === "active" ||
    st === "postponed" ||
    st === "cancelled" ||
    st === "canceled" ||
    st === "suspended"
  )
    return false;
  const hs = Number(g?.home?.score);
  const as = Number(g?.away?.score);
  return Number.isFinite(hs) && Number.isFinite(as) && hs > 0 && as > 0;
}
function euroleagueGameIsUpcoming(g) {
  const st = String(g?.status || "").toLowerCase();
  if (st === "result" || st === "played" || st === "closed" || st === "final") return false;
  if (euroleagueGameIsPlayed(g)) return false;
  return st === "confirmed" || st === "scheduled" || st === "fixture" || !st;
}
function euroleagueGameIsLive(g) {
  if (!g || euroleagueGameIsPlayed(g)) return false;
  const st = String(g?.status || "").toLowerCase();
  if (["playing", "live", "inprogress", "in_progress", "in play", "running", "active"].includes(st)) return true;
  if (st === "confirmed" || st === "scheduled" || st === "fixture" || !st) {
    const hs = Number(g?.home?.score);
    const as = Number(g?.away?.score);
    if ((Number.isFinite(hs) && hs > 0) || (Number.isFinite(as) && as > 0)) return true;
  }
  return false;
}
function euroleagueDisplayClock(g) {
  const rem = g?.remainingTime != null ? String(g.remainingTime).trim() : "";
  if (rem) return rem;
  const min = g?.minute != null ? String(g.minute).trim() : "";
  return min || "";
}
function bbSideOtPoints(side) {
  const q = (side && (side.quarters || side.partials)) || null;
  if (!q) return 0;
  const n = (v) => (v == null || String(v).trim() === "" ? NaN : Number(v));
  let t = 0;
  [["ot1", "partials5"], ["ot2", "partials6"], ["ot3", "partials7"], ["ot4", "partials8"]].forEach((k) => { const v = n(q[k[0]] ?? q[k[1]]); if (Number.isFinite(v) && v > 0) t += v; });
  return t;
}
window.__bbRegFallbackCount = window.__bbRegFallbackCount || 0;
window.__bbRegImplausibleCount = window.__bbRegImplausibleCount || 0;
const BB_REG_MAX_OT_GAP = 30;  
function bbRegCore(side, full) {
  const F = Number(full);
  const q = (side && (side.quarters || side.partials)) || null;
  if (!q) { window.__bbRegFallbackCount++; return { v: F, ok: false }; }
  const n = (v) => (v == null || String(v).trim() === "" ? NaN : Number(v));
  const halves = !!side && side.regPeriods === 2;
  const v = halves ? [n(q.q1 ?? q.partials1), n(q.q2 ?? q.partials2)] : [n(q.q1 ?? q.partials1), n(q.q2 ?? q.partials2), n(q.q3 ?? q.partials3), n(q.q4 ?? q.partials4)];
  if (!v.every(x => Number.isFinite(x) && x >= 0)) {
    window.__bbRegFallbackCount++;
    return { v: NaN, ok: false };
  }
  const r = v.reduce((a, b) => a + b, 0);
  if (!(r > 0)) { window.__bbRegFallbackCount++; return { v: F, ok: false }; }
  if (!Number.isFinite(F)) return { v: r, ok: false };
  const gap = F - r;
  const otp = bbSideOtPoints(side);
  if (gap < 0 || gap > BB_REG_MAX_OT_GAP || (otp > 0 && Math.abs(gap - otp) >= 0.5)) { window.__bbRegImplausibleCount++; return { v: NaN, ok: false }; }  
  return { v: r, ok: true };
}
function bbRegFromQuarters(side, full) { const result = bbRegCore(side, full); return result.ok ? result.v : NaN; }
/* H2H score for one side. Uses the verified regulation score when the period numbers are complete and consistent.
   If the period numbers are simply missing/incomplete, the final score is used instead of throwing the meeting away
   (the meeting is real and recent). Only contradictory data (periods that cannot add up to the final) is rejected. */
function bbH2HRegScore(side, full) {
  const r = bbRegCore(side, full);
  if (r.ok) return { v: r.v, verified: true };
  const F = Number(full);
  const q = (side && (side.quarters || side.partials)) || null;
  const halves = !!side && side.regPeriods === 2;
  const keys = halves ? ["q1", "q2"] : ["q1", "q2", "q3", "q4"];
  const alt = (k) => (q ? (q[k] ?? q["partials" + k.slice(1)]) : null);
  const complete = !!q && keys.every((k) => { const v = alt(k); return v != null && String(v).trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0; });
  if (!complete && Number.isFinite(F) && F > 0) return { v: F, verified: false };
  return { v: NaN, verified: false, conflict: true };
}
function bbQuarterH1(side) {
  const q = (side && (side.quarters || side.partials)) || null;
  if (!q) return null;
  const n = (v) => (v == null || String(v).trim() === "" ? NaN : Number(v));
  const a = n(q.q1 ?? q.partials1), b = n(q.q2 ?? q.partials2);
  if (side.regPeriods === 2) return Number.isFinite(a) && a > 0 ? a : null;  
  return Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0 && a + b > 0 ? a + b : null;
}
function euroleagueQuartersToLinescores(side) {
  const q = (side && (side.quarters || side.partials)) || {};
  const vals = [q.q1 ?? q.partials1, q.q2 ?? q.partials2, q.q3 ?? q.partials3, q.q4 ?? q.partials4];
  const out = [];
  for (let i = 0; i < vals.length; i++) {
    if (vals[i] == null || String(vals[i]).trim() === "") break;
    const n = Number(vals[i]);
    if (!Number.isFinite(n)) break;
    out.push({ value: n });
  }
  for (let i = 1; i <= 5; i++) {
    const ot = q["ot" + i] ?? q["extraPeriod" + i];
    if (ot == null) break;
    const n = Number(ot);
    if (!Number.isFinite(n)) break;
    out.push({ value: n });
  }
  return out;
}
function incrowdGameToEspnCompetition(g) {
  if (!g) return null;
  const played = euroleagueGameIsPlayed(g);
  const live = !played && euroleagueGameIsLive(g);
  const clock = euroleagueDisplayClock(g);
  const home = g.home || g.local || {};
  const away = g.away || g.road || {};
  const homeClub = home.club || home;
  const awayClub = away.club || away;
  const homeScore = home.score != null ? home.score : home.standingsScore;
  const awayScore = away.score != null ? away.score : away.standingsScore;
  const homeLs = euroleagueQuartersToLinescores(home);
  const awayLs = euroleagueQuartersToLinescores(away);
  return {
    id: String(g.id || g.identifier || g.code || ""),
    status: {
      displayClock: clock,
      period: played ? Math.max(4, homeLs.length, awayLs.length) : (homeLs.length || 0),
      type: {
        completed: !!played,
        state: played ? "post" : live ? "in" : "pre",
        name: played ? "STATUS_FINAL" : live ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED",
        description: played ? "Final" : live ? "In Progress" : "Scheduled",
        shortDetail: played ? "FINAL" : live ? clock : "Sched",
      },
    },
    competitors: [
      {
        homeAway: "home",
        id: String(homeClub.code || home.code || home.id || ""),
        score: homeScore != null ? String(homeScore) : "0",
        team: {
          id: String(homeClub.code || home.code || ""),
          displayName: homeClub.name || home.name || "Home",
          shortDisplayName: homeClub.abbreviatedName || home.abbreviatedName || "",
        },
        linescores: homeLs,
      },
      {
        homeAway: "away",
        id: String(awayClub.code || away.code || away.id || ""),
        score: awayScore != null ? String(awayScore) : "0",
        team: {
          id: String(awayClub.code || away.code || ""),
          displayName: awayClub.name || away.name || "Away",
          shortDisplayName: awayClub.abbreviatedName || away.abbreviatedName || "",
        },
        linescores: awayLs,
      },
    ],
  };
}
function matchIncrowdGameByEventId(games, eventId) {
  const eid = String(eventId || "");
  if (!eid || !Array.isArray(games)) return null;
  return (
    games.find(
      (g) =>
        String(g?.id || "") === eid ||
        String(g?.identifier || "") === eid ||
        String(g?.code || "") === eid,
    ) || null
  );
}
function normalizeApiLiveEuroGame(g) {
  if (!g) return null;
  const played = g.played === true || String(g.gameStatus || "").toLowerCase() === "result";
  return {
    id: g.id,
    identifier: g.identifier,
    code: g.gameCode != null ? g.gameCode : g.code,
    status: played ? "result" : String(g.gameStatus || "confirmed").toLowerCase(),
    date: g.utcDate || g.date,
    minute: null,
    remainingTime: null,
    home: g.local
      ? {
          code: g.local?.club?.code,
          name: g.local?.club?.name,
          abbreviatedName: g.local?.club?.abbreviatedName,
          score: g.local?.score,
        }
      : g.home,
    away: g.road
      ? {
          code: g.road?.club?.code,
          name: g.road?.club?.name,
          abbreviatedName: g.road?.club?.abbreviatedName,
          score: g.road?.score,
        }
      : g.away,
  };
}
async function fetchApiLiveEuroSeasonGames(seasonCode, competition) {
  const code = String(seasonCode || "");
  const comp = String(competition || (code && code.charAt(0)) || "E").toUpperCase();
  if (!code) return [];
  const url =
    "https://api-live.euroleague.net/v2/competitions/" +
    encodeURIComponent(comp) +
    "/seasons/" +
    encodeURIComponent(code) +
    "/games";
  try {
    const data = await proxyFetch(url, 45000);
    const games = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
    return games.map(normalizeApiLiveEuroGame).filter(Boolean);
  } catch (e) {
    logDebug("fetchApiLiveEuroSeasonGames failed", e);
    return [];
  }
}
/* Official EuroLeague game-boxscore adapter. Uses the league's per-season gameCode (not its UUID)
   and preserves local/home + road/away identity. It only creates possession observations when all
   required team totals and regulation/overtime status are verifiable. */
function bbEuroStatNumber(value) {
  if (value && typeof value === "object") value = value.value ?? value.displayValue ?? value.total ?? value.amount ?? value.statValue ?? null;
  if (value == null || value === "") return NaN;
  const n = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}
function bbEuroFlattenStats(source) {
  const out = {};
  const walk = (v, depth) => {
    if (!v || typeof v !== "object" || depth > 9) return;
    if (Array.isArray(v)) {
      v.forEach(item => {
        if (!item || typeof item !== "object") return;
        const key = item.statName || item.name || item.label || item.abbreviation || item.key || item.type;
        const val = item.value ?? item.displayValue ?? item.total ?? item.amount ?? item.statValue;
        if (key && val != null) out[String(key)] = val;
        walk(item, depth + 1);
      });
      return;
    }
    Object.keys(v).forEach(k => {
      const val = v[k];
      if (val == null) return;
      if (typeof val !== "object") out[k] = val;
      else if (val.value != null || val.displayValue != null || val.total != null || val.amount != null || val.statValue != null) out[k] = val.value ?? val.displayValue ?? val.total ?? val.amount ?? val.statValue;
      else walk(val, depth + 1);
    });
  };
  walk(source, 0);
  return out;
}
function bbEuroLeagueStatsMap(side) {
  const src = side && (side.total || side.teamStats || side.stats || side.team || side);
  const flat = bbEuroFlattenStats(src || {});
  const norm = v => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const get = aliases => {
    const keys = Object.keys(flat);
    for (const a of aliases) {
      const target = norm(a);
      const key = keys.find(k => norm(k) === target);
      if (key != null) { const n = bbEuroStatNumber(flat[key]); if (Number.isFinite(n)) return n; }
    }
    return NaN;
  };
  const twoM = get(["fieldGoalsMade2","twoPointsMade","twoPointFieldGoalsMade","2PM","2P Made"]);
  const twoA = get(["fieldGoalsAttempted2","twoPointsAttempted","twoPointFieldGoalsAttempted","2PA","2P Attempted"]);
  const threeM = get(["fieldGoalsMade3","threePointersMade","threePointFieldGoalsMade","3PM","3P Made"]);
  const threeA = get(["fieldGoalsAttempted3","threePointersAttempted","threePointFieldGoalsAttempted","3PA","3P Attempted"]);
  const directFgm = get(["fieldGoalsMadeTotal","fieldGoalsMade","fgm","FGM"]);
  const directFga = get(["fieldGoalsAttemptedTotal","fieldGoalsAttempted","fga","FGA"]);
  const fgm = Number.isFinite(directFgm) ? directFgm : (Number.isFinite(twoM) && Number.isFinite(threeM) ? twoM + threeM : NaN);
  const fga = Number.isFinite(directFga) ? directFga : (Number.isFinite(twoA) && Number.isFinite(threeA) ? twoA + threeA : NaN);
  const ftm = get(["freeThrowsMade","freeThrowMade","ftm","FTM"]);
  const fta = get(["freeThrowsAttempted","freeThrowAttempted","fta","FTA"]);
  const oreb = get(["offensiveRebounds","offensiveRebound","reboundsOffensive","oreb","OR"]);
  const dreb = get(["defensiveRebounds","defensiveRebound","reboundsDefensive","dreb","DR"]);
  const tov = get(["turnovers","turnover","totalTurnovers","tov","TO"]);
  const out = Object.assign({}, flat);
  if (Number.isFinite(fgm) && Number.isFinite(fga)) out["fieldGoalsMade-fieldGoalsAttempted"] = fgm + "-" + fga;
  else { if (Number.isFinite(fgm)) out.fieldGoalsMade = fgm; if (Number.isFinite(fga)) out.fieldGoalsAttempted = fga; }
  if (Number.isFinite(threeM) && Number.isFinite(threeA)) out["threePointFieldGoalsMade-threePointFieldGoalsAttempted"] = threeM + "-" + threeA;
  else { if (Number.isFinite(threeM)) out.threePointFieldGoalsMade = threeM; if (Number.isFinite(threeA)) out.threePointFieldGoalsAttempted = threeA; }
  if (Number.isFinite(ftm) && Number.isFinite(fta)) out["freeThrowsMade-freeThrowsAttempted"] = ftm + "-" + fta;
  else { if (Number.isFinite(ftm)) out.freeThrowsMade = ftm; if (Number.isFinite(fta)) out.freeThrowsAttempted = fta; }
  if (Number.isFinite(oreb)) out.offensiveRebounds = oreb;
  if (Number.isFinite(dreb)) out.defensiveRebounds = dreb;
  if (Number.isFinite(tov)) out.totalTurnovers = tov;
  return out;
}
function bbEuroSideCode(side) {
  if (!side || typeof side !== "object") return "";
  const nodes = typeof _euroSideIdentityNodes === "function" ? _euroSideIdentityNodes(side) : [side];
  const raw = nodes.map(node => node && (node.code || node.teamCode || node.clubCode || node.tlaCode || node.abbreviation || node.shortCode))
    .find(value => value != null && String(value).trim() !== "");
  return raw == null ? "" : String(raw).trim().toUpperCase();
}
function bbEuroSideName(side) {
  if (!side || typeof side !== "object") return "";
  const nodes = typeof _euroSideIdentityNodes === "function" ? _euroSideIdentityNodes(side) : [side];
  const fields = ["name", "fullName", "displayName", "clubName", "clubPermanentName", "clubPermanentAlias", "editorialName", "shortName", "abbreviatedName", "sponsor"];
  for (const node of nodes) for (const field of fields) if (node && node[field] != null && String(node[field]).trim()) return String(node[field]).trim();
  return "";
}
function bbEuroExtractGameStats(payload, game) {
  if (!payload || !game) return { ok:false, reason:"EuroLeague game boxscore payload or fixture missing." };
  let local = payload.local || payload.Local || payload.home || null;
  let road = payload.road || payload.Road || payload.away || null;
  /* Legacy live.euroleague.net Boxscore shape: Stats.totr is paired with the player Team codes. */
  if ((!local || !road) && payload.Stats) {
    const stats = payload.Stats;
    const totals = stats.totr || stats.TeamTotals || stats.teamTotals || [];
    const players = Array.isArray(stats.PlayersStats) ? stats.PlayersStats : [];
    const codes = Array.from(new Set(players.map(x => String(x && (x.TeamCode || x.Team || x.teamCode) || "").toUpperCase()).filter(Boolean)));
    if (Array.isArray(totals) && totals.length >= 2 && codes.length >= 2) {
      const rows = totals.map((x,i) => Object.assign({ teamCode:codes[i] || "" }, x || {}));
      const expectedHomeLegacy = typeof bbEuroGameSideCode === "function" ? bbEuroGameSideCode(game.home || game.local) : String(game.home?.code || "").toUpperCase();
      const expectedAwayLegacy = typeof bbEuroGameSideCode === "function" ? bbEuroGameSideCode(game.away || game.road) : String(game.away?.code || "").toUpperCase();
      local = rows.find(x => String(x.teamCode).toUpperCase() === expectedHomeLegacy) || null;
      road = rows.find(x => String(x.teamCode).toUpperCase() === expectedAwayLegacy) || null;
    }
  }
  if (!local || !road) return { ok:false, reason:"EuroLeague boxscore did not contain distinct local/home and road/away team totals." };
  const gameHome = game.home || game.local, gameAway = game.away || game.road;
  const expectedHome = typeof bbEuroGameSideCode === "function" ? bbEuroGameSideCode(gameHome) : String(gameHome?.code || "").toUpperCase();
  const expectedAway = typeof bbEuroGameSideCode === "function" ? bbEuroGameSideCode(gameAway) : String(gameAway?.code || "").toUpperCase();
  const localCode = bbEuroSideCode(local), roadCode = bbEuroSideCode(road);
  const localName = bbEuroSideName(local), roadName = bbEuroSideName(road);
  const nameMatch = (a,b) => !!(a && b && (_euroNormName(a) === _euroNormName(b) || bbStrictTeamNameMatch(a,b) || (typeof bbEuroAliasMatch === "function" && bbEuroAliasMatch(a,b))));
  const homeName = bbEuroSideName(gameHome);
  const awayName = bbEuroSideName(gameAway);
  /* A present but conflicting provider club code is decisive; only use names when a code is absent. */
  const identityHome = localCode && expectedHome ? localCode === expectedHome : nameMatch(localName, homeName);
  const identityAway = roadCode && expectedAway ? roadCode === expectedAway : nameMatch(roadName, awayName);
  if (!identityHome || !identityAway || (localCode && roadCode && localCode === roadCode)) return { ok:false, reason:"EuroLeague boxscore home/away club identity did not match the source fixture." };
  const mapHome = bbEuroLeagueStatsMap(local), mapAway = bbEuroLeagueStatsMap(road);
  return { ok:true, home:mapHome, away:mapAway, homeCode:expectedHome, awayCode:expectedAway, payload };
}
/* [AUDIT-LOCKED #049] CLOSED — EuroLeague/EuroCup overtime evidence contract. Preserve null/blank numeric metadata as missing; extra periods establish overtime unless contradicted; conflicting signals or incomplete/unreconciled quarter evidence return null; and no-overtime from period data requires exactly four valid quarters for both teams with sums reconciling to both final scores within 0.01. Preserve the downstream true/false/null distinction. Regression: Pack 01 Issue 2 reconciled, extra-period, null-count and contradictory-signal cases. */ function bbEuroOvertimeStatus(game, payload) {
  const signals=[];
  [game,payload].forEach(obj=>{ if(!obj||typeof obj!=="object") return;
    ["hasOvertime","isOvertime","overtime","wentToOvertime"].forEach(k=>{const v=obj[k];if(typeof v==="boolean")signals.push(v);else if(typeof v==="string"&&/^(true|false)$/i.test(v.trim()))signals.push(/^true$/i.test(v.trim()));});
    ["overtimePeriods","overtimeCount","otPeriods","overtimePeriodCount"].forEach(k=>{const v=obj[k];if(v==null||String(v).trim()==="")return;const n=Number(v);if(Number.isFinite(n)&&n>=0)signals.push(n>0);});
  });
  const hp=bbQxPeriods(game&&game.home), ap=bbQxPeriods(game&&game.away), hs=Number(game&&game.home&&game.home.score), as=Number(game&&game.away&&game.away.score);
  const rows=payload&&(payload.ByQuarter||payload.byQuarter||payload.EndOfQuarter||payload.endOfQuarter), periods=Array.isArray(rows)?rows:rows&&typeof rows==="object"?Object.values(rows):[];
  const arrayOt=!!((hp&&hp.length>4)||(ap&&ap.length>4)||periods.length>4);
  if(arrayOt&&signals.includes(false))return null;
  if(arrayOt)return true;
  if(signals.includes(true)&&signals.includes(false))return null;
  if(signals.includes(true))return true;
  if(signals.includes(false))return false;
  if(hp&&ap&&hp.length===4&&ap.length===4&&Number.isFinite(hs)&&Number.isFinite(as)&&Math.abs(hp.reduce((a,b)=>a+b,0)-hs)<0.01&&Math.abs(ap.reduce((a,b)=>a+b,0)-as)<0.01)return false;
  return null;
}
function bbEuroBoxscoreCacheKey(game, competition) {
  const season = String(game && (game.__bbSeasonCode || game.seasonCode || game.season?.code || String(game.identifier || "").split("_")[0]) || "").toUpperCase();
  const gameCode = String(game && (game.gameCode ?? game.code ?? String(game.identifier || "").split("_")[1]) || "");
  const comp = String(competition || season.charAt(0) || "E").toUpperCase();
  return season && gameCode ? comp + "|" + season + "|" + gameCode : "";
}
const BB_EURO_BOXSCORE_CACHE_KEY = "BB_EURO_BOXSCORE_CACHE_V1";
const BB_EURO_BOXSCORE_CACHE_MAX = 300;
function bbEuroPersistentBoxscoreCache() {
  if (window.__bbEuroPersistentBoxscoreCache) return window.__bbEuroPersistentBoxscoreCache;
  const map = new Map();
  try {
    const raw = localStorage.getItem(BB_EURO_BOXSCORE_CACHE_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    Object.keys(obj || {}).forEach(k => { const v=obj[k]; if (v && v.ok === true && v.home && v.away && typeof v.overtimeVerified === "boolean") map.set(k,v); });
  } catch (_e) {}
  window.__bbEuroPersistentBoxscoreCache = map;
  return map;
}
function bbEuroReadCachedGameBoxscore(game, competition) {
  const key = bbEuroBoxscoreCacheKey(game, competition);
  if (!key) return null;
  const memory = window.__bbEuroGameBoxscoreCache || (window.__bbEuroGameBoxscoreCache = new Map());
  const direct = memory.get(key);
  if (direct && typeof direct.then !== "function" && direct.ok === true) return direct;
  const hit = bbEuroPersistentBoxscoreCache().get(key);
  if (hit) { memory.set(key,hit); return hit; }
  return null;
}
function bbEuroPersistGameBoxscore(key, record) {
  if (!key || !record || record.ok !== true) return;
  try {
    const map=bbEuroPersistentBoxscoreCache(); map.set(key,record);
    if (map.size > BB_EURO_BOXSCORE_CACHE_MAX) {
      const rows=Array.from(map.entries()).sort((a,b)=>(Number(a[1].cachedAt)||0)-(Number(b[1].cachedAt)||0));
      while(map.size > BB_EURO_BOXSCORE_CACHE_MAX && rows.length) map.delete(rows.shift()[0]);
    }
    const obj={}; map.forEach((v,k)=>{obj[k]=v;});
    localStorage.setItem(BB_EURO_BOXSCORE_CACHE_KEY,JSON.stringify(obj));
  } catch (e) { try { if (typeof engineDebug === "function") engineDebug("EuroLeague boxscore cache persistence skipped",String(e&&e.message||e)); } catch(_e){} }
}
async function bbEuroFetchGameBoxscore(game, competition) {
  const season = String(game && (game.__bbSeasonCode || game.seasonCode || game.season?.code || String(game.identifier || "").split("_")[0]) || "").toUpperCase();
  const gameCode = String(game && (game.gameCode ?? game.code ?? String(game.identifier || "").split("_")[1]) || "");
  if (!season || !gameCode) return { ok:false, reason:"EuroLeague seasonCode/gameCode missing; UUID is not a valid boxscore key." };
  const comp = String(competition || season.charAt(0) || "E").toUpperCase();
  const cache = window.__bbEuroGameBoxscoreCache || (window.__bbEuroGameBoxscoreCache = new Map());
  const key = comp + "|" + season + "|" + gameCode;
  const hit=bbEuroReadCachedGameBoxscore(game,comp); if(hit) return hit;
  const pending=cache.get(key); if(pending && typeof pending.then === "function") return pending;
  const promise = (async () => {
    const urls = [
      "https://api-live.euroleague.net/v2/competitions/" + encodeURIComponent(comp) + "/seasons/" + encodeURIComponent(season) + "/games/" + encodeURIComponent(gameCode) + "/stats",
      "https://live.euroleague.net/api/Boxscore?gamecode=" + encodeURIComponent(gameCode) + "&seasoncode=" + encodeURIComponent(season)
    ];
    const errors = [];
    for (const url of urls) {
      try {
        const payload = await proxyFetch(url, 12000);
        const parsed = bbEuroExtractGameStats(payload && (payload.data || payload), game);
        if (parsed.ok) {
          const overtime=bbEuroOvertimeStatus(game,payload&& (payload.data||payload));
          const record={...parsed, seasonCode:season, gameCode, cachedAt:Date.now(), overtimeValue:overtime, overtimeVerified:typeof overtime === "boolean", provider:url.indexOf("api-live.euroleague.net") >= 0 ? "euroleague-api-live-v2" : "euroleague-live-boxscore"};
          delete record.payload;
          bbEuroPersistGameBoxscore(key,record);
          return record;
        }
        errors.push(parsed.reason || "unrecognized team boxscore shape");
      } catch (error) {
        const message=String(error && error.message || error); errors.push(message);
        if (/\b429\b|too many requests|rate.?limit/i.test(message)) break; // do not hit the legacy endpoint again during upstream throttling
      }
    }
    return { ok:false, reason:errors.join("; ") || "EuroLeague game boxscore unavailable.", seasonCode:season, gameCode };
  })();
  cache.set(key, promise);
  const result = await promise;
  if (result && result.ok === true) cache.set(key, result);
  else cache.delete(key); // failed/429 responses are not treated as durable cache entries
  return result;
}
function bbEuroApplyHistoryBoxscore(game, box, league) {
  if (!game || !box || box.ok !== true) return false;
  const overtime=typeof box.overtimeValue === "boolean" ? box.overtimeValue : null;
  const homeCode=bbEuroGameSideCode(game.home || game.local), awayCode=bbEuroGameSideCode(game.away || game.road);
  if (!homeCode || !awayCode || homeCode===awayCode) return false;
  const hInputs=bbPaceAuditReadInputs(box.home), aInputs=bbPaceAuditReadInputs(box.away);
  const hm=Number(game.home?.score ?? game.local?.score), am=Number(game.away?.score ?? game.road?.score), regMinutes=getLeagueRegulationMinutes(league);
  const euroCompetitionId = bbH2HEventCompetitionId(game) || null;
  const euroFeedScope = bbH2HVerifyIncrowdEuroFeedScope(game, league);
  const euroPaceCompetitionId = euroCompetitionId || (euroFeedScope.verified ? "feed:" + euroFeedScope.key : "");
  const euroSeasonId = String(game.seasonId || game.__bbSeasonCode || game.seasonCode || "");
  const euroConsistencyPolicy = bbPaceAuditConfiguredPolicy(euroPaceCompetitionId, euroSeasonId, "");
  let advancedHome=null, advancedAway=null;
  if (hInputs.complete && aInputs.complete && overtime === false) {
    try { advancedHome=calculateAdvancedMetrics(box.home,box.away,hm,am,regMinutes,league,euroConsistencyPolicy,euroPaceCompetitionId,euroSeasonId); advancedAway=calculateAdvancedMetrics(box.away,box.home,am,hm,regMinutes,league,euroConsistencyPolicy,euroPaceCompetitionId,euroSeasonId); } catch(_calcEuro){}
  }
  game.__bbPaceAuditByClub=game.__bbPaceAuditByClub||{};
  const euroScopeArgs = euroFeedScope.verified ? { paceCompetitionId:euroPaceCompetitionId, feedScopeVerified:true, feedScopeProvider:"incrowd-euro:"+euroFeedScope.competitionCode, feedScopeKey:euroFeedScope.key, feedCompetitionCode:euroFeedScope.competitionCode, feedSeasonCode:euroFeedScope.seasonCode } : {};
  game.__bbPaceAuditByClub[homeCode]=bbBuildPaceAuditObservation(Object.assign({eventId:String(game.id||game.identifier||""),date:game.date,competitionId:euroCompetitionId,competitionName:game.competitionName||"EuroLeague / EuroCup",league,teamId:homeCode,opponentId:awayCode,provider:box.provider,completed:true,overtime:overtime===true,overtimeVerified:typeof overtime==="boolean",regulationMinutes:regMinutes,pointsFor:hm,pointsAgainst:am,sMapMine:box.home,sMapOpp:box.away,boxscorePresent:true,teamRowsPresent:true,advanced:!!advancedHome,seasonId:euroSeasonId,possessionConsistencyPolicy:euroConsistencyPolicy},euroScopeArgs));
  game.__bbPaceAuditByClub[awayCode]=bbBuildPaceAuditObservation(Object.assign({eventId:String(game.id||game.identifier||""),date:game.date,competitionId:euroCompetitionId,competitionName:game.competitionName||"EuroLeague / EuroCup",league,teamId:awayCode,opponentId:homeCode,provider:box.provider,completed:true,overtime:overtime===true,overtimeVerified:typeof overtime==="boolean",regulationMinutes:regMinutes,pointsFor:am,pointsAgainst:hm,sMapMine:box.away,sMapOpp:box.home,boxscorePresent:true,teamRowsPresent:true,advanced:!!advancedAway,seasonId:euroSeasonId,possessionConsistencyPolicy:euroConsistencyPolicy},euroScopeArgs));
  bbEuroRefreshCurrentAdvancedRows(game,league);
  return true;
}
function bbEuroRefreshCurrentAdvancedRows(game,league) {
  try {
    const root=typeof AppState!=="undefined"?AppState.context?.data:null;
    if(!root || String(root.league||root.leagueKey||"").toLowerCase()!==String(league||"").toLowerCase()) return;
    const id=String(game.id||game.identifier||""); if(!id) return;
    ["A","B"].forEach(side=>{
      const data=root[side], overall=data&&data.overall; if(!overall||!Array.isArray(overall.overallGameRows)) return;
      let changed=false;
      const targetPools=[overall.overallGameRows, overall.overallGameRows5].filter(Array.isArray);
      targetPools.forEach(pool=>pool.forEach(row=>{
        if(String(row.eventId||"")!==id) return;
        const code=String(row.teamId||"").toUpperCase(); const audit=game.__bbPaceAuditByClub&&game.__bbPaceAuditByClub[code];
        if(audit){row.paceAudit=audit; changed=true;}
      }));
      if(changed){
        const source5=Array.isArray(overall.overallGameRows5)&&overall.overallGameRows5.length?overall.overallGameRows5:overall.overallGameRows;
        overall.paceAuditRows=source5.map(r=>r.paceAudit).filter(Boolean);
        data.ortg5=overall.overallGameRows.filter(r=>r.paceAudit?.status==="available").map(r=>r.paceAudit.metrics.ortg).slice(0, 5);
        data.drtg5=overall.overallGameRows.filter(r=>r.paceAudit?.status==="available").map(r=>r.paceAudit.metrics.drtg).slice(0, 5);
        data.pace5=overall.overallGameRows.filter(r=>r.paceAudit?.status==="available").map(r=>r.paceAudit.metrics.pacePer48).slice(0, 5);
      }
    });
    window.__bbEuroAdvancedCacheUpdatedAt=Date.now();
  } catch(_e){}
}
function bbEuroScheduleHistoryBoxscores(jobs) {
  const state=window.__bbEuroBoxscoreQueue||(window.__bbEuroBoxscoreQueue={jobs:[],keys:new Set(),retryAfter:new Map(),running:false,lastRequestAt:0,requests:0,completed:0,failed:0});
  if (!state.retryAfter) state.retryAfter=new Map();
  (jobs||[]).forEach(job=>{const key=bbEuroBoxscoreCacheKey(job.game,job.competition);const retryAt=state.retryAfter.get(key)||0;if(!key||state.keys.has(key)||retryAt>Date.now()||bbEuroReadCachedGameBoxscore(job.game,job.competition))return;state.keys.add(key);state.jobs.push({...job,key});});
  if(state.running||!state.jobs.length)return state;
  const pump=async()=>{
    if(state.running)return; state.running=true;
    try{
      while(state.jobs.length){
        const job=state.jobs.shift();
        const wait=Math.max(0,6500-(Date.now()-state.lastRequestAt)); if(wait) await new Promise(resolve=>setTimeout(resolve,wait));
        const box=await bbEuroFetchGameBoxscore(job.game,job.competition); state.lastRequestAt=Date.now(); state.requests++;
        if(box.ok&&bbEuroApplyHistoryBoxscore(job.game,box,job.league)){state.completed++;state.retryAfter.delete(job.key);} else {state.failed++;state.retryAfter.set(job.key,Date.now()+30*60*1000);}
        state.keys.delete(job.key);
        try{if(typeof engineDebug==="function")engineDebug("EuroLeague background boxscore enrichment",{key:job.key,ok:!!box.ok,completed:state.completed,failed:state.failed,queued:state.jobs.length});}catch(_e){}
      }
    } finally {state.running=false;}
  };
  Promise.resolve().then(pump).catch(e=>{state.running=false;try{engineDebug("EuroLeague boxscore background queue failed",String(e&&e.message||e));}catch(_e){}});
  return state;
}
async function bbEuroAttachHistoryBoxscores(allGames, teamCodes, league, asOfOverride, excludeGameId) {
  const games=Array.isArray(allGames)?allGames:[], wanted=new Set((teamCodes||[]).map(x=>String(x||"").toUpperCase()).filter(Boolean));
  const root=typeof AppState!=="undefined"?AppState.context?.data:null;
  const cutoff=typeof bbResolvePredictionCutoffMs==="function"?bbResolvePredictionCutoffMs(asOfOverride,root):NaN;
  if(!wanted.size||!Number.isFinite(cutoff))return{requested:0,attached:0,failed:0,queued:0,reason:"verified_fixture_cutoff_or_team_identity_missing"};
  const byId=new Map();
  for(const g of games){if(!g||!euroleagueGameIsPlayed(g))continue;const id=String(g.id||g.identifier||"");if(!id||id===String(excludeGameId||""))continue;const dt=bbParseEventTimeMs(g.date);if(!Number.isFinite(dt)||dt<=0||dt>=cutoff)continue;const hc=bbEuroGameSideCode(g.home||g.local),ac=bbEuroGameSideCode(g.away||g.road);if(!wanted.has(hc)&&!wanted.has(ac))continue;byId.set(id,g);}
  const candidates=[];
  for(const code of wanted){const rows=Array.from(byId.values()).filter(g=>bbEuroGameSideCode(g.home||g.local)===code||bbEuroGameSideCode(g.away||g.road)===code).sort((a,b)=>bbParseEventTimeMs(b.date)-bbParseEventTimeMs(a.date)).slice(0,5);rows.forEach(g=>{if(!candidates.includes(g))candidates.push(g);});}
  const competition=String(league||"").toLowerCase().includes("cup")?"U":"E";let attached=0;const jobs=[];
  for(const game of candidates){const cached=bbEuroReadCachedGameBoxscore(game,competition);if(cached&&bbEuroApplyHistoryBoxscore(game,cached,league))attached++;else jobs.push({game,competition,league});}
  bbEuroScheduleHistoryBoxscores(jobs);
  return{requested:candidates.length,attached,failed:0,queued:jobs.length,source:"persistent cached verified EuroLeague per-game boxscores; uncached history enriched sequentially in background",doesNotDelayScoreFetch:true,cacheKey:"competition|seasonCode|gameCode",maxCacheEntries:BB_EURO_BOXSCORE_CACHE_MAX,minimumRequestIntervalMs:6500};
}
async function findIncrowdEuroGameByEventId(league, eventId, opts) {
  const eid = String(eventId || "");
  if (!eid) return null;
  if (/^manual[-_]/i.test(eid)) return null;
  const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 10000;
  const { primary, previous, competition } = getEuroleagueSeasonCodes(league);
  const _rdSeason = await Promise.all([primary, previous].map((code) =>
    fetchEuroleagueSeasonGames(code, competition, { maxAgeMs }).then((games) => ({ code, games }), (e) => ({ code, e }))));
  for (const r of _rdSeason) {
    if (r.e) {
      if (typeof engineDebug === "function") engineDebug("findIncrowdEuroGame ByEventId season failed", { code: r.code, error: String(r.e && r.e.message || r.e) });
      continue;
    }
    const hit = matchIncrowdGameByEventId(r.games, eid);
    if (hit) return hit;
  }
  const _rdLive = await Promise.all([primary, previous].map((code) =>
    fetchApiLiveEuroSeasonGames(code, competition).then((games) => games, () => null)));
  for (const games of _rdLive) {
    const hit = games && matchIncrowdGameByEventId(games, eid);
    if (hit) return hit;
  }
  return null;
}
async function enrichIncrowdGameWithLiveHeader(g) {
  if (!g || euroleagueGameIsPlayed(g)) return g;
  const seasonCode = g?.season?.code || String(g?.identifier || "").split("_")[0] || "";
  const gameCode = g?.code != null ? g.code : String(g?.identifier || "").split("_")[1];
  if (!seasonCode || gameCode == null || gameCode === "") return g;
  try {
    const url =
      "https://live.euroleague.net/api/Header?gamecode=" +
      encodeURIComponent(String(gameCode)) +
      "&seasoncode=" +
      encodeURIComponent(String(seasonCode));
    const hdr = await proxyFetch(url, 6000).catch(() => null);
    if (!hdr || typeof hdr !== "object") return g;
    const out = Object.assign({}, g);
    out.home = Object.assign({}, g.home || {});
    out.away = Object.assign({}, g.away || {});
    if (hdr.ScoreA != null) out.home.score = parseFloat(hdr.ScoreA) || out.home.score;
    if (hdr.ScoreB != null) out.away.score = parseFloat(hdr.ScoreB) || out.away.score;
    if (hdr.RemainingPartialTime != null) out.remainingTime = String(hdr.RemainingPartialTime).trim();
    if (hdr.GameTime != null && !out.minute) out.minute = String(hdr.GameTime).trim();
    if (hdr.Live === true && String(out.status || "").toLowerCase() === "confirmed") {
      out.status = "playing";
    }
    return out;
  } catch (_e) {
    return g;
  }
}
async function pollIncrowdEuroLiveForLeague(league, eventIds, signal) {
  if (!eventIds || !eventIds.size) return false;
  let didChange = false;
  const { primary, previous, competition } = getEuroleagueSeasonCodes(league);
  let games = [];
  try {
    games = await fetchEuroleagueSeasonGames(primary, competition, { maxAgeMs: 8000 });
  } catch (_e) {
    games = [];
  }
  if (!games.length) {
    try {
      games = await fetchEuroleagueSeasonGames(previous, competition, { maxAgeMs: 8000 });
    } catch (_e2) {
      games = [];
    }
  }
  for (const eid of eventIds) {
    if (signal && signal.aborted) break;
    let g = matchIncrowdGameByEventId(games, eid);
    if (!g) {
      g = await findIncrowdEuroGameByEventId(league, eid, { maxAgeMs: 8000 });
    }
    if (!g) continue;
    if (euroleagueGameIsLive(g) && !euroleagueGameIsPlayed(g)) {
      g = await enrichIncrowdGameWithLiveHeader(g);
    }
    const comp = incrowdGameToEspnCompetition(g);
    if (!comp) continue;
    const completed = !!comp.status?.type?.completed;
    if (completed) {
      g_liveGameStatus.delete(String(eid));
      didChange = true;
      if (typeof settlePendingPicksFromCompetition === "function") {
        if (settlePendingPicksFromCompetition(eid, comp, true)) didChange = true;
      }
      continue;
    }
    const _liveMeta = isEspnCompetitionLive(comp.status);
    bbLiveRemember(eid, comp);  
    if (_liveMeta.live) {
      const period = Number(comp.status?.period || 0);
      const clock = _liveMeta.half ? "HALF" : String(comp.status?.displayClock || "");
      const statusName = String(comp.status?.type?.name || "");
      const competitors = comp.competitors || [];
      const homeC = competitors.find((c) => c.homeAway === "home");
      const awayC = competitors.find((c) => c.homeAway === "away");
      const homeScore = homeC ? parseFloat(homeC.score) || 0 : null;
      const awayScore = awayC ? parseFloat(awayC.score) || 0 : null;
      const existing = g_liveGameStatus.get(String(eid));
      if (!existing || existing.period !== period || existing.clock !== clock) {
        g_liveGameStatus.set(String(eid), {
          period,
          clock,
          statusName,
          league,
          capturedAt: Date.now(),
          clockFrozen: false,
          homeScore,
          awayScore,
          _expiredAt: existing?._expiredAt ?? null,
        });
        didChange = true;
      }   else {
        if (homeScore !== null && (existing.homeScore !== homeScore || existing.awayScore !== awayScore)) {
          existing.homeScore = homeScore;
          existing.awayScore = awayScore;
          didChange = true;
        }
        if (!existing.clockFrozen && clock !== "HALF") {
          existing.clockFrozen = true;
          didChange = true;
        }
      }
      if (
        typeof settlePendingPicksFromCompetition === "function" &&
        (_liveMeta.half || Number(period || 0) >= 1)
      ) {
        if (settlePendingPicksFromCompetition(eid, comp, false)) didChange = true;
      }
    }   else if (String(comp.status?.type?.state || "") === "pre") {
      if (g_liveGameStatus.has(String(eid))) {
        g_liveGameStatus.delete(String(eid));
        didChange = true;
      }
    }
  }
  return didChange;
}
async function fetchIncrowdEuroCompetitionForEvent(league, eventId) {
  const g0 = await findIncrowdEuroGameByEventId(league, eventId, { maxAgeMs: 10000 });
  if (!g0) return null;
  let g = g0;
  if (euroleagueGameIsLive(g) && !euroleagueGameIsPlayed(g)) {
    g = await enrichIncrowdGameWithLiveHeader(g);
  }
  return incrowdGameToEspnCompetition(g);
}
async function fetchEuroleagueSeasonGames(seasonCode, competition, opts) {
  const code = String(seasonCode || "");
  if (!code) return [];
  const comp = String(
    competition || (code && code.charAt(0)) || "E",
  ).toUpperCase();
  const maxAgeMs =
    opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 15 * 60 * 1000;
  const cacheKey = "el:games:" + comp + ":" + code;
  const decorateIncrowdGames = (items) => (items || []).map((g) => Object.assign({}, g, {
    __bbSeasonCode: code,
    __bbSourceProvider: "incrowd-euro:" + comp,
    __bbFeedCompetitionCode: comp,
  }));
  if (_euroleagueSeasonCache.has(cacheKey)) {
    const hit = _euroleagueSeasonCache.get(cacheKey);
    if (hit && hit.games && hit.games.length && Date.now() - (hit.ts || 0) < maxAgeMs) return decorateIncrowdGames(hit.games);
  }
  const url = euroleagueGamesUrl(code, comp);
  const data = await proxyFetch(url, 45000);
  const games = Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data?.games)
      ? data.games
      : Array.isArray(data)
        ? data
        : null;
  if (!games) throw new Error(comp + " feed " + code + ": unexpected response shape");
  if (games.length) _euroleagueSeasonCache.set(cacheKey, { ts: Date.now(), games });
  try { bbQxIngestRows(games, "el_" + comp, "euroleague", { ut: "el_" + comp, se: code, keyPrefix: "el_" + comp + "_" + code }); } catch (_qx) {}
  /* Fixture lists and historical-stat lists must carry identical verified Incrowd
     provenance. The raw endpoint response omits these fields, so attach them here. */
  return decorateIncrowdGames(games);
}
async function fetchEuroleagueClubs(seasonCode, competition) {
  const code = String(seasonCode || "");
  const comp = String(
    competition || (code && code.charAt(0)) || "E",
  ).toUpperCase();
  const cacheKey = "el:clubs:" + comp + ":" + code;
  if (_euroleagueSeasonCache.has(cacheKey)) {
    const hit = _euroleagueSeasonCache.get(cacheKey);
    if (hit && Date.now() - (hit.ts || 0) < 60 * 60 * 1000) return hit.clubs || [];
  }
  try {
    const data = await proxyFetch(euroleagueClubsUrl(code, comp), 30000);
    const clubs = Array.isArray(data?.data) ? data.data : Array.isArray(data?.clubs) ? data.clubs : Array.isArray(data?.teams) ? data.teams : Array.isArray(data?.data?.clubs) ? data.data.clubs : [];
    _euroleagueSeasonCache.set(cacheKey, { ts: Date.now(), clubs });
    return clubs;
  } catch (e) {
    const _msg = e?.message || String(e);
    const _isSoftTimeout =
      e?.name === "TimeoutError" ||
      e?.name === "AbortError" ||
      /timeout/i.test(_msg) ||
      /abort/i.test(_msg);
    if (_isSoftTimeout) {
      if (typeof engineDebug === "function") {
        engineDebug("fetchEuroleagueClubs soft-fail", { error: _msg });
      }
    }   else {
      logDebug("fetchEuroleagueClubs failed", e);
    }
    return [];
  }
}
async function loadEuroleagueGamesForStats(league) {
  const meta = getEuroleagueSeasonCodes(league);
  const competition = meta.competition;
  const codes = (
    Array.isArray(meta.seasons) && meta.seasons.length
      ? meta.seasons
      : [meta.primary, meta.previous]
  ).filter(Boolean);
  const report = { loaded: {}, failed: {}, primary: meta.primary, previous: meta.previous, competition };
  const loadOne = async (code) => {
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const games = await fetchEuroleagueSeasonGames(
          code,
          competition,
          attempt > 0 ? { maxAgeMs: 0 } : undefined,
        );
        report.loaded[code] = (games || []).length;
        return (games || []).map((g) => Object.assign({}, g, {
          __bbSeasonCode: String(code),
          __bbSourceProvider: "incrowd-euro:" + String(competition).toUpperCase(),
          __bbFeedCompetitionCode: String(competition).toUpperCase(),
        }));
      } catch (e) {
        lastErr = e;
        if (window.__abortSignal && window.__abortSignal.aborted) break;
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
    report.failed[code] = String((lastErr && lastErr.message) || lastErr || "failed");
    return [];
  };
  const batches = await Promise.all(codes.map((code) => loadOne(code)));
  const seen = new Set();
  const merged = [];
  batches.forEach((games) => {
    (games || []).forEach((g) => {
      const id = String(g?.id || g?.identifier || "");
      if (!id || seen.has(id)) return;
      seen.add(id);
      merged.push(g);
    });
  });
  try {
    Object.defineProperty(merged, "__report", { value: report, enumerable: false });
    Object.defineProperty(merged, "__bbSourceProvider", { value: "incrowd-euro:" + String(competition).toUpperCase(), enumerable: false });
    Object.defineProperty(merged, "__bbFeedCompetitionCode", { value: String(competition).toUpperCase(), enumerable: false });
  } catch (_e) {}
  return merged;
}
function buildEuroleagueTeamStats(teamCode, allGames, requiredVenue, asOfOverride, excludeGameId, integrityCompetitionId, leagueKey) {
  const tCode = String(teamCode || "").toUpperCase();
  if (!tCode) return null;
  let _regUnverifiedCount = 0;
  const _allUnique = Array.from(new Map((allGames || []).filter((g) => g && (g.id || g.identifier)).map((g) => [String(g.id || g.identifier), g])).values());
  const played = _allUnique
    .filter((g) => euroleagueGameIsPlayed(g))
    .filter((g) => {
      const hc = bbEuroGameSideCode(g?.home || g?.local);
      const ac = bbEuroGameSideCode(g?.away || g?.road);
      return hc === tCode || ac === tCode;
    })
    .filter((g) =>
      typeof isGameOnOrAfter2022 === "function" ? isGameOnOrAfter2022(g?.date) : true,
    )
    .map((g) => {
      const homeSide = g?.home || g?.local, awaySide = g?.away || g?.road;
      const hc = bbEuroGameSideCode(homeSide);
      const isHome = hc === tCode;
      const me = isHome ? homeSide : awaySide;
      const opp = isHome ? awaySide : homeSide;
      const _msC = bbRegCore(me, me?.score), _osC = bbRegCore(opp, opp?.score);
      const ms = Number(me?.score), os = Number(opp?.score);
      const regulationVerified = _msC.ok === true && _osC.ok === true && Number.isInteger(_msC.v) && Number.isInteger(_osC.v);
      const regulationMs = regulationVerified ? _msC.v : null;
      const regulationOs = regulationVerified ? _osC.v : null;
      const h1m = bbQuarterH1(me), h1o = bbQuarterH1(opp);
      const h2m = regulationVerified && Number.isInteger(h1m) && h1m > 0 && h1m <= regulationMs ? regulationMs - h1m : null;
      const h2o = regulationVerified && Number.isInteger(h1o) && h1o > 0 && h1o <= regulationOs ? regulationOs - h1o : null;
      const venue = isHome ? "home" : "away";
      const _feedScope = bbH2HVerifyIncrowdEuroFeedScope(g, leagueKey || (typeof document !== "undefined" ? document.getElementById("leagueSelect")?.value : ""));
      return {
        id: String(g.id || g.identifier || ""),
        date: g.date || "",
        venue,
        teamId: tCode,
        opponentId: bbEuroGameSideCode(opp),
        completed: true,
        provider: "euroleague",
        competitionId: String(bbH2HEventCompetitionId(g) || ""),
        competitionName: String(g.competitionName || "EuroLeague competition (event identity unverified)"),
        seasonId: g.__bbSeasonCode || null,
        feedScopeProvider: String(g.__bbSourceProvider || ""),
        feedCompetitionCode: String(g.__bbFeedCompetitionCode || "").toUpperCase(),
        feedSeasonCode: String(g.__bbSeasonCode || "").toUpperCase(),
        feedScopeKey: String(_feedScope.key || ""),
        feedScopeVerified: _feedScope.verified === true,
        ms, os, regulationMs, regulationOs, regulationVerified,
        overtime: regulationVerified ? (ms > regulationMs || os > regulationOs) : null,
        regUnverified: !regulationVerified,
        paceAudit: g.__bbPaceAuditByClub && g.__bbPaceAuditByClub[tCode] ? g.__bbPaceAuditByClub[tCode] : null,
        h1m, h1o, h2m, h2o,
        qm: bbQxQ4(me),
        qo: bbQxQ4(opp),
        venueName: g?.venue?.name || null,
        venueCity: null,
        venueState: null,
      };
    })
    .filter((g) => {
      if (g.regUnverified) _regUnverifiedCount++;
      /* Final-score history is valid for full-game markets even when the provider omits
         quarter detail. Regulation/2H/quarter markets remain gated on verified periods. */
      return Number.isInteger(g.ms) && Number.isInteger(g.os) && g.ms > 0 && g.os > 0 && g.ms <= 250 && g.os <= 250;
    })
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  let unique = [];
  const cutoffMs = typeof bbResolvePredictionCutoffMs === "function"
    ? bbResolvePredictionCutoffMs(asOfOverride, typeof AppState !== "undefined" ? AppState.context?.data : null)
    : NaN;
  if (Number.isFinite(cutoffMs)) {
    unique = played.filter((g) => {
      if (excludeGameId && String(g.id) === String(excludeGameId)) return false;
      const t = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(g.date) : NaN;
      return Number.isFinite(t) && t > 0 && t < cutoffMs;
    });
  }
  const strictFiltered = requiredVenue ? unique.filter((g) => g.venue === requiredVenue) : unique;
  const venueReliable = strictFiltered.filter(g => g.neutral !== true).length >= 5;
  const _h1Ok = (g) => Number.isInteger(g.h1m) && Number.isInteger(g.h1o) &&
    g.h1m > 0 && g.h1o > 0 && g.h1m <= (g.regulationVerified ? g.regulationMs : g.ms) &&
    g.h1o <= (g.regulationVerified ? g.regulationOs : g.os);
  const _qOk = (g) => g.regulationVerified === true && Number.isInteger(g.regulationMs) && Number.isInteger(g.regulationOs) &&
    Array.isArray(g.qm) && g.qm.length === 4 && Array.isArray(g.qo) && g.qo.length === 4 &&
    g.qm.every((v) => Number.isInteger(v) && v >= 0) && g.qo.every((v) => Number.isInteger(v) && v >= 0) &&
    g.qm.reduce((a, v) => a + v, 0) === g.regulationMs &&
    g.qo.reduce((a, v) => a + v, 0) === g.regulationOs;
  const eligiblePool = requiredVenue ? strictFiltered : unique;
  const chosen5 = eligiblePool.filter((g) => Number.isInteger(g.ms) && Number.isInteger(g.os) && g.ms > 0 && g.os > 0).slice(0, 5);
  const h1Chosen5 = eligiblePool.filter(_h1Ok).slice(0, 5);
  const chosen = chosen5.slice(0, 5);
  const h1Chosen = h1Chosen5.slice(0, 5);
  const qChosen = eligiblePool.filter((g) => _qOk(g) && _h1Ok(g) &&
    g.h1m === g.qm[0] + g.qm[1] && g.h1o === g.qo[0] + g.qo[1]).slice(0, 5);
  if (chosen.length < 2) return null;
  const scored = [];
  const allowed = [];
  const scoredDates = [];
  const allowedDates = [];
  const h1Scored = [];
  const h1Allowed = [];
  const h1ScoredDates = [];
  const h1AllowedDates = [];
  const eventIds = [];
  const overallGameRows = [];
  const paceAuditRows = [];
  const _feedCompetitionCode = String(allGames && allGames.__bbFeedCompetitionCode || (typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(typeof document !== "undefined" ? document.getElementById("leagueSelect")?.value : "euroleague").competition : "E") || "E").toUpperCase();
  const _feedScopeKey = "incrowd-euro:" + _feedCompetitionCode;
  const _paceProvider = "incrowd-euro:" + _feedCompetitionCode;
  const qSc = [[], [], [], []], qAl = [[], [], [], []];
  let qGames = 0;
  chosen.forEach((g) => {
    scored.push(Math.round(g.ms));
    allowed.push(Math.round(g.os));
    scoredDates.push(g.date || null);
    allowedDates.push(g.date || null);
    eventIds.push(g.id || null);
    const _row = {
      eventId: String(g.id || ""), date: g.date || null, venue: g.venue || null,
      competitionId: g.competitionId || null, competitionName: g.competitionName || "", seasonId: g.seasonId || null,
      teamId: g.teamId || "", opponentId: g.opponentId || "", completed: g.completed === true, provider: g.provider || "euroleague",
      feedScopeProvider: g.feedScopeProvider || "", feedCompetitionCode: g.feedCompetitionCode || "",
      feedSeasonCode: g.feedSeasonCode || "", feedScopeKey: g.feedScopeKey || "", feedScopeVerified: g.feedScopeVerified === true,
      paceAudit: g.paceAudit || null,
      myFT: Math.round(g.ms), oppFT: Math.round(g.os),
      regulationScore: g.regulationVerified ? Math.round(g.regulationMs) : null,
      opponentRegulationScore: g.regulationVerified ? Math.round(g.regulationOs) : null,
      regulationScoreVerified: g.regulationVerified === true, overtime: typeof g.overtime === "boolean" ? g.overtime : null,
      h1: Number.isInteger(g.h1m) && Number.isInteger(g.h1o) && g.h1m > 0 && g.h1o > 0 ? g.h1m : null,
      oh1: Number.isInteger(g.h1m) && Number.isInteger(g.h1o) && g.h1m > 0 && g.h1o > 0 ? g.h1o : null,
      h2: Number.isInteger(g.h2m) ? g.h2m : null,
      oh2: Number.isInteger(g.h2o) ? g.h2o : null,
      q1: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[0] : null,
      q2: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[1] : null,
      q3: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[2] : null,
      q4: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[3] : null,
      oppQ1: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[0] : null,
      oppQ2: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[1] : null,
      oppQ3: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[2] : null,
      oppQ4: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[3] : null,
    };
    overallGameRows.push(_row);
    paceAuditRows.push(_row.paceAudit || {
      eventId: _row.eventId, date: _row.date, competitionId: _row.competitionId,
      competitionName: _row.competitionName || "EuroLeague / EuroCup competition feed", league: String(typeof document !== "undefined" ? document.getElementById("leagueSelect")?.value || "euroleague" : "euroleague"),
      teamId: _row.teamId, opponentId: _row.opponentId, provider: _paceProvider, completed: true,
      overtime: null, regulationMinutes: 40,
      feedScopeKey: _feedScopeKey, feedCompetitionCode: _feedCompetitionCode,
      feedScopeProvider: _paceProvider, feedSeasonCode: String(g.seasonId || ""), feedScopeVerified: g.feedScopeVerified === true,
      venue: _row.venue, q1: _row.q1, q2: _row.q2, q3: _row.q3, q4: _row.q4,
      oppQ1: _row.oppQ1, oppQ2: _row.oppQ2, oppQ3: _row.oppQ3, oppQ4: _row.oppQ4,
      team: { fga: null, fta: null, oreb: null, tov: null }, opponent: { fga: null, fta: null, oreb: null, tov: null },
      missingComponents: ["team.fga", "team.fta", "team.oreb", "team.tov", "opponent.fga", "opponent.fta", "opponent.oreb", "opponent.tov"],
      existingCalculatorAccepted: false, status: "provider_boxscore_components_unavailable",
      reason: String(g.__bbPaceAuditUnavailable || "No verified per-game boxscore totals were available for this historical event."), metrics: null,
    });
  });
  const h1GameRows = h1Chosen.length >= 5 ? h1Chosen.map((g) => ({
    eventId: String(g.id || ""), date: g.date || null, venue: g.venue || null, competitionId: g.competitionId || null,
    competitionName: g.competitionName || "", seasonId: g.seasonId || null,
    teamId: g.teamId || "", opponentId: g.opponentId || "", completed: g.completed === true, provider: g.provider || "",
    feedScopeProvider: g.feedScopeProvider || "", feedCompetitionCode: g.feedCompetitionCode || "",
    feedSeasonCode: g.feedSeasonCode || "", feedScopeKey: g.feedScopeKey || "", feedScopeVerified: g.feedScopeVerified === true,
    myFT: Math.round(g.ms), oppFT: Math.round(g.os),
    regulationScore: g.regulationVerified ? Math.round(g.regulationMs) : null,
    opponentRegulationScore: g.regulationVerified ? Math.round(g.regulationOs) : null,
    regulationScoreVerified: g.regulationVerified === true, overtime: typeof g.overtime === "boolean" ? g.overtime : null,
    h1: Math.round(g.h1m), oh1: Math.round(g.h1o), h2: Number.isInteger(g.h2m) ? g.h2m : null, oh2: Number.isInteger(g.h2o) ? g.h2o : null,
    q1: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[0] : null,
    q2: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[1] : null,
    q3: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[2] : null,
    q4: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[3] : null,
    oppQ1: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[0] : null,
    oppQ2: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[1] : null,
    oppQ3: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[2] : null,
    oppQ4: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[3] : null,
  })) : [];
  h1GameRows.forEach((g) => {
    h1Scored.push(g.h1); h1Allowed.push(g.oh1);
    h1ScoredDates.push(g.date || null); h1AllowedDates.push(g.date || null);
  });
  const scored5 = chosen5.map((g) => Math.round(g.ms));
  const allowed5 = chosen5.map((g) => Math.round(g.os));
  const scoredDates5 = chosen5.map((g) => g.date || null);
  const allowedDates5 = chosen5.map((g) => g.date || null);
  const eventIds5 = chosen5.map((g) => g.id || null);
  const overallGameRows5 = chosen5.map((g) => ({
    eventId:String(g.id || ""), date:g.date || null, venue:g.venue || null,
    competitionId:g.competitionId || null, competitionName:g.competitionName || "", seasonId:g.seasonId || null,
    teamId:g.teamId || "", opponentId:g.opponentId || "", completed:g.completed === true, provider:g.provider || "euroleague",
    feedScopeProvider:g.feedScopeProvider || "", feedCompetitionCode:g.feedCompetitionCode || "",
    feedSeasonCode:g.feedSeasonCode || "", feedScopeKey:g.feedScopeKey || "", feedScopeVerified:g.feedScopeVerified === true,
    paceAudit:g.paceAudit || null,
    myFT:Math.round(g.ms), oppFT:Math.round(g.os),
    regulationScore:g.regulationVerified ? Math.round(g.regulationMs) : null,
    opponentRegulationScore:g.regulationVerified ? Math.round(g.regulationOs) : null,
    regulationScoreVerified:g.regulationVerified === true, overtime:typeof g.overtime === "boolean" ? g.overtime : null,
    h1:Number.isInteger(g.h1m) && Number.isInteger(g.h1o) && g.h1m > 0 && g.h1o > 0 ? g.h1m : null,
    oh1:Number.isInteger(g.h1m) && Number.isInteger(g.h1o) && g.h1m > 0 && g.h1o > 0 ? g.h1o : null,
    h2:Number.isInteger(g.h2m) ? g.h2m : null, oh2:Number.isInteger(g.h2o) ? g.h2o : null,
    q1:Array.isArray(g.qm) && g.qm.length === 4 && g.regulationVerified ? g.qm[0] : null, q2:Array.isArray(g.qm) && g.qm.length === 4 && g.regulationVerified ? g.qm[1] : null,
    q3:Array.isArray(g.qm) && g.qm.length === 4 && g.regulationVerified ? g.qm[2] : null, q4:Array.isArray(g.qm) && g.qm.length === 4 && g.regulationVerified ? g.qm[3] : null,
    oppQ1:Array.isArray(g.qo) && g.qo.length === 4 && g.regulationVerified ? g.qo[0] : null, oppQ2:Array.isArray(g.qo) && g.qo.length === 4 && g.regulationVerified ? g.qo[1] : null,
    oppQ3:Array.isArray(g.qo) && g.qo.length === 4 && g.regulationVerified ? g.qo[2] : null, oppQ4:Array.isArray(g.qo) && g.qo.length === 4 && g.regulationVerified ? g.qo[3] : null
  }));
  const h1Scored5 = h1Chosen5.map((g) => Math.round(g.h1m));
  const h1Allowed5 = h1Chosen5.map((g) => Math.round(g.h1o));
  const h1ScoredDates5 = h1Chosen5.map((g) => g.date || null);
  const h1AllowedDates5 = h1Chosen5.map((g) => g.date || null);
  const h1GameRows5 = h1Chosen5.map((g) => ({ eventId:String(g.id || ""), date:g.date || null, venue:g.venue || null,
    competitionId:g.competitionId || null, competitionName:g.competitionName || "", seasonId:g.seasonId || null,
    teamId:g.teamId || "", opponentId:g.opponentId || "", completed:g.completed === true, provider:g.provider || "euroleague",
    feedScopeProvider:g.feedScopeProvider || "", feedCompetitionCode:g.feedCompetitionCode || "", feedSeasonCode:g.feedSeasonCode || "",
    feedScopeKey:g.feedScopeKey || "", feedScopeVerified:g.feedScopeVerified === true,
    myFT:Math.round(g.ms), oppFT:Math.round(g.os), h1:Math.round(g.h1m), oh1:Math.round(g.h1o),
    h2:Number.isInteger(g.h2m) ? g.h2m : null, oh2:Number.isInteger(g.h2o) ? g.h2o : null }));
  qChosen.forEach((g) => { for (let _qi = 0; _qi < 4; _qi++) { qSc[_qi].push(Math.round(g.qm[_qi])); qAl[_qi].push(Math.round(g.qo[_qi])); } qGames++; });
  return {
    scored: scored.slice(0, 5),
    allowed: allowed.slice(0, 5),
    scored5: scored.slice(0, 5),
    allowed5: allowed.slice(0, 5),
    scored5, allowed5, scoredDates5, allowedDates5, ftScoredDates5:scoredDates5, ftAllowedDates5:allowedDates5,
    eventIds5, overallGameRows5, h1Scored5, h1Allowed5, h1ScoredDates5, h1AllowedDates5, h1GameRows5,
    h1Scored: h1Scored.slice(0, 5),
    h1Allowed: h1Allowed.slice(0, 5),
    h1GameRows: h1GameRows,
    h1GamesFound: h1Chosen.length,
    eventIds: eventIds.slice(0, 5),
    overallGameRows: overallGameRows,
    paceAuditRows: paceAuditRows,
    source: _paceProvider,
    feedScopeKey: _feedScopeKey,
    inputIntegrity: {
      ok: overallGameRows.length === scored.length && scored.length === allowed.length && overallGameRows.length >= 5,
      overallAligned: overallGameRows.length === scored.length && scored.length === allowed.length,
      completeOverall: overallGameRows.length,
      overallGameRows: overallGameRows,
      h1Aligned: h1Scored.length === h1Allowed.length && (h1Scored.length === 0 || h1Scored.length === h1GameRows.length),
      h1GameRows: h1GameRows,
      h1GameRows5: h1GameRows5,
      completeH1: h1Chosen.length,
      completeQuarterGames: qGames,
    },
    scoredDates: scoredDates.slice(0, 5),
    ftScoredDates: scoredDates.slice(0, 5),
    allowedDates: allowedDates.slice(0, 5),
    ftAllowedDates: allowedDates.slice(0, 5),
    h1ScoredDates: h1ScoredDates.slice(0, 5),
    h1AllowedDates: h1AllowedDates.slice(0, 5),
    qScored: qSc.map((a) => a.slice(0, 5)),  
    qAllowed: qAl.map((a) => a.slice(0, 5)),
    qGames,
    ftGames: scored.length,
    regUnverified: _regUnverifiedCount,  
    ortg5: [],
    drtg5: [],
    pace5: [],
    ortg5_h1: [],
    drtg5_h1: [],
    pace5_h1: [],
    paintScored: [],
    paintAllowed: [],
    fbScored: [],
    fbAllowed: [],
    threePa: [],
    threePctAllowed: [],
    lastGameDate: unique[0]?.date || null,
    lastGameCity: unique[0]?.venueCity || null,
    lastGameState: unique[0]?.venueState || null,
    venueReliable,
    sos: null,
  };
}
function bbEuroGameSideCode(side) {
  if (!side || typeof side !== "object") return "";
  const nodes = typeof _euroSideIdentityNodes === "function" ? _euroSideIdentityNodes(side) : [side];
  const raw = nodes.map((node) => node && (node.code || node.teamCode || node.clubCode || node.tlaCode || node.abbreviation || node.shortCode))
    .find((value) => value != null && String(value).trim() !== "");
  return raw == null ? "" : String(raw).trim().toUpperCase();
}
function bbEuroH2HSideCodeSelfTest() {
  const nested = { score: 88, club: { code: "CZV", name: "Crvena zvezda" } };
  const flat = { code: "BAR", name: "Barcelona" };
  const passed = bbEuroGameSideCode(nested) === "CZV" && bbEuroGameSideCode(flat) === "BAR" && bbEuroGameSideCode(null) === "";
  return { passed: passed ? 3 : 0, failed: passed ? [] : ["nested/flat EuroLeague H2H team code extraction"] };
}
if (typeof window !== "undefined") window.bbEuroH2HSideCodeSelfTest = bbEuroH2HSideCodeSelfTest;
function buildEuroleagueH2H(teamACode, teamBCode, allGames, league) {
  const tA = String(teamACode || "").toUpperCase();
  const tB = String(teamBCode || "").toUpperCase();
  if (!tA || !tB) return [];
  const minTs =
    typeof BB_GAME_HISTORY_MIN_TS === "number"
      ? BB_GAME_HISTORY_MIN_TS
      : new Date(2022, 0, 1).getTime();
  /* Use the source's explicit E/U competition-season feed provenance. Never synthesize event competitionId. */
  let _euFeedIds = [];
  const _euSelectedIds = bbH2HSelectedCompetitionIds(league || "", null, _euFeedIds);
  const games = (allGames || [])
    .filter((g) => euroleagueGameIsPlayed(g))
    .filter((g) => {
      const codes = new Set([
        bbEuroGameSideCode(g?.home || g?.local),
        bbEuroGameSideCode(g?.away || g?.road),
      ]);
      return codes.has(tA) && codes.has(tB);
    })
    .map((g) => {
      const homeSide = g?.home || g?.local;
      const awaySide = g?.away || g?.road;
      const hc = bbEuroGameSideCode(homeSide);
      const homeIsA = hc === tA;
      const sideA = homeIsA ? homeSide : awaySide;
      const sideB = homeIsA ? awaySide : homeSide;
      const regulationA = bbH2HRegScore(sideA, Number(sideA?.score));
      const regulationB = bbH2HRegScore(sideB, Number(sideB?.score));
      /* H2H full-game totals must use the official final scoreboard (OT included).
         Keep regulation scores separately for 2H/period diagnostics. */
      const scoreA = Number(sideA?.score);
      const scoreB = Number(sideB?.score);
      const date = g.date || "";
      if (typeof isGameOnOrAfter2022 === "function" ? !isGameOnOrAfter2022(date) : (date && Date.parse(date) < minTs))
        return null;
      if (!Number.isFinite(scoreA) || !Number.isFinite(scoreB) || scoreA <= 0 || scoreB <= 0)
        return null;
      const _euActualId = bbH2HEventCompetitionId(g);
      const _euFeedScope = bbH2HVerifyIncrowdEuroFeedScope(g, league || "euroleague");
      if (!_euFeedScope.verified) return null;
      return {
        eventId: String(g.id || g.identifier || ""),
        competition: String(league || "euroleague"),
        competitionName: String(league || "euroleague"),
        competitionClass: "european",
        competitionId: _euActualId,
        competitionScoped: bbH2HVerifyEventCompetition(_euActualId, _euSelectedIds).verified,
        feedScopeVerified: true,
        feedScopeKey: _euFeedScope.key,
        feedScopeProvider: "incrowd-euro:" + _euFeedScope.competitionCode,
        feedCompetitionCode: _euFeedScope.competitionCode,
        feedSeasonCode: _euFeedScope.seasonCode,
        teamAId: tA,
        teamBId: tB,
        scoreA: Math.round(scoreA),
        scoreB: Math.round(scoreB),
        regulationScoreA: Number.isInteger(regulationA.v) ? regulationA.v : null,
        regulationScoreB: Number.isInteger(regulationB.v) ? regulationB.v : null,
        regulationScoreVerified: regulationA.verified === true && regulationB.verified === true,
        h1A: (bbQuarterH1(sideA) ?? NaN),  
        h1B: (bbQuarterH1(sideB) ?? NaN),
        qA: bbQuartersOf(sideA), qB: bbQuartersOf(sideB),
        date,
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  return bbH2HAttachSelectedIds(games.slice(0, 5), _euSelectedIds);
}
function _euroNormName(v) {
  return String(v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}
/* Cross-provider alias matching: remove only generic club descriptors, then
   allow a unique meaningful-token subset match (e.g. "KK Crvena zvezda
   Belgrade" <-> "Crvena zvezda"). Ambiguous matches are rejected. */
function bbEuroNameTokens(v) {
  const stop = new Set(["KK", "BC", "BK", "FC", "CB", "BASKETBALL", "CLUB", "TEAM", "THE"]);
  return String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toUpperCase().split(/[^A-Z0-9]+/).filter(x => x && !stop.has(x));
}
function bbEuroAliasMatch(a, b) {
  const aa = Array.from(new Set(bbEuroNameTokens(a))), bb = Array.from(new Set(bbEuroNameTokens(b)));
  if (!aa.length || !bb.length) return false;
  if (aa.length === bb.length && aa.every(x => bb.includes(x))) return true;
  const qualifiers = new Set(["B", "II", "III", "U16", "U17", "U18", "U19", "U20", "U21", "U22", "U23", "W", "WOMEN", "WOMENS", "WOMEN'S", "YOUTH", "RESERVES", "JUNIORS"]);
  /* Never erase age, gender, reserve or second-team qualifiers during cross-provider matching. */
  const unmatchedA = aa.filter(x => !bb.includes(x)), unmatchedB = bb.filter(x => !aa.includes(x));
  if (unmatchedA.concat(unmatchedB).some(x => qualifiers.has(x))) return false;
  const overlap = aa.filter(x => bb.includes(x) && x.length >= 5);
  if (overlap.length < 2) return false; // no bare prefix or single-location-token match
  const smaller = Math.min(aa.length, bb.length);
  const union = new Set(aa.concat(bb)).size;
  return overlap.length / smaller >= 2/3 && overlap.length / union >= 0.5;
}
/* AUDIT NOTE: alias matches must still be unique at team-code resolution;
   never choose the first fuzzy club when two codes share the same alias. */
function _euroSideIdentityNodes(side) {
  if (!side || typeof side !== "object") return [];
  const out = [], seen = new Set(), queue = [{ node:side, depth:0 }];
  const childKeys = ["club", "team", "teamInfo", "participant", "competitor", "entity", "organization"];
  while (queue.length) {
    const current = queue.shift(), node = current.node;
    if (!node || typeof node !== "object" || seen.has(node)) continue;
    seen.add(node); out.push(node);
    if (current.depth >= 3) continue;
    childKeys.forEach(key => { const child = node[key]; if (child && typeof child === "object" && !seen.has(child)) queue.push({ node:child, depth:current.depth+1 }); });
  }
  return out;
}
function _euroSideNames(side) {
  const fields = ["name", "fullName", "displayName", "abbreviatedName", "shortName", "editorialName", "clubPermanentName", "clubPermanentAlias", "sponsor", "tla", "tvCode", "nickname"];
  const names = [];
  _euroSideIdentityNodes(side).forEach((node) => {
    fields.forEach((field) => { if (node[field]) names.push(node[field]); });
  });
  const out = [];
  names.filter(Boolean).forEach((raw) => {
    const text = String(raw).trim();
    const norm = _euroNormName(text);
    if (text && out.indexOf(text) < 0) out.push(text);
    if (norm && out.indexOf(norm) < 0) out.push(norm);
  });
  return out;
}
function _euroCollectClubEntries(clubs, allGames) {
  const map = new Map();
  const add = (side) => {
    if (!side || typeof side !== "object") return;
    const nodes = _euroSideIdentityNodes(side);
    const codeValue = nodes.map((node) => node.code || node.teamCode || node.clubCode || node.tlaCode).find((v) => v != null && String(v).trim() !== "");
    const fallbackId = codeValue == null ? nodes.map((node) => node.teamId || node.clubId || node.id).find((v) => v != null && String(v).trim() !== "") : null;
    const code = String(codeValue != null ? codeValue : (fallbackId != null ? fallbackId : "")).trim().toUpperCase();
    if (!code) return;
    if (!map.has(code)) map.set(code, new Set());
    const set = map.get(code);
    _euroSideNames(side).forEach((n) => set.add(n));
    nodes.forEach((node) => {
      [node.tvCode, node.tla].forEach((x) => { if (x) set.add(_euroNormName(x)); });
    });
  };
  (clubs || []).forEach(add);
  (allGames || []).forEach((g) => {
    add(g && (g.home || g.local));
    add(g && (g.away || g.road));
  });
  return map;
}
function bbEuroNestedTeamResolverSelfTest() {
  const tests = [];
  const check = (name, ok) => tests.push({ name, pass: !!ok });
  const nestedGame = {
    home: { score: 88, club: { code: "BAR", name: "Barcelona", abbreviatedName: "FCB" } },
    away: { score: 82, club: { code: "CZV", name: "Crvena zvezda", abbreviatedName: "CZV", clubPermanentName: "Crvena Zvezda" } },
  };
  const resolved = resolveEuroleagueTeamCode("KK Crvena zvezda Belgrade", [], [nestedGame]);
  check("SportyBet KK Crvena zvezda Belgrade resolves to nested Incrowd CZV code", resolved === "CZV");
  check("Barcelona resolves from nested Incrowd club identity", resolveEuroleagueTeamCode("FC Barcelona", [], [nestedGame]) === "BAR");
  const ambiguous = [nestedGame, { home: { club: { code: "CZV2", name: "Crvena zvezda" } }, away: { club: { code: "OTH", name: "Other Club" } } }];
  check("Ambiguous duplicate alias is rejected", resolveEuroleagueTeamCode("KK Crvena zvezda Belgrade", [], ambiguous) === null);
  return { passed: tests.filter((x) => x.pass).length, failed: tests.filter((x) => !x.pass), tests };
}
if (typeof window !== "undefined") window.bbEuroNestedTeamResolverSelfTest = bbEuroNestedTeamResolverSelfTest;
function euroleagueCodeMatchesName(code, name, clubs, allGames) {
  const c = String(code || "").toUpperCase();
  const n = _euroNormName(name);
  if (!c || !n) return false;
  const entries = _euroCollectClubEntries(clubs, allGames);
  const names = entries.get(c);
  if (!names || !names.size) return false;
  if (n === c) return true;
  for (const x of names) {
    const xn = _euroNormName(x);
    if (xn === n) return true;
    if (xn.length >= 5 && n.length >= 5 && (xn.includes(n) || n.includes(xn))) return true;
    if (bbEuroAliasMatch(name, x)) return true;
  }
  return false;
}
function resolveEuroleagueTeamCode(nameOrCode, clubs, allGames) {
  const raw = String(nameOrCode || "").trim(); if (!raw) return null;
  const norm = _euroNormName(raw); if (!norm) return null;
  const entries = _euroCollectClubEntries(clubs, allGames); if (!entries.size) return null;
  const upper = raw.toUpperCase(); if (entries.has(upper)) return upper;
  const exactCodes = [];
  for (const [code, names] of entries) if (names.has(norm)) exactCodes.push(code);
  if (exactCodes.length === 1) return exactCodes[0];
  if (exactCodes.length > 1) return null;
  if (norm.length < 5) return null;
  const ranked = [];
  for (const [code, names] of entries) {
    let score = 0;
    for (const candidate of names) {
      if (candidate.length < 5) continue;
      const alias = bbEuroAliasMatch(raw, candidate) ? 0.96 : 0;
      const fuzzy = (typeof bbSportyNameScore2 === "function" && typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(raw, candidate)) ? bbSportyNameScore2(raw, candidate) : 0;
      if (Math.max(alias, fuzzy) > score) score = Math.max(alias, fuzzy);
    }
    ranked.push({ code, score });
  }
  ranked.sort((a,b) => b.score-a.score);
  return ranked.length && ranked[0].score >= 0.92 && (!ranked[1] || ranked[0].score-ranked[1].score >= 0.12) ? ranked[0].code : null;
}
async function loadFixturesEuroleague(league, offset, myToken, absoluteDateKey) {
  const sel = document.getElementById("fixtureSelect");
  const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
  const meta =
    typeof getIncrowdEuroCompetition === "function"
      ? getIncrowdEuroCompetition(league)
      : { competition: "E", source: "euroleague", label: "EuroLeague" };
  try {
    if (myToken !== _fixtureLoadToken) return;
    const { primary, previous, competition } = getEuroleagueSeasonCodes(league);
    let games = [];
    let _primaryErr = null;
    try {
      games = await fetchEuroleagueSeasonGames(primary, competition);
    } catch (e1) {
      _primaryErr = e1;
      games = [];
    }
    if (myToken !== _fixtureLoadToken) return;
    if (!games.length) {
      try {
        games = await fetchEuroleagueSeasonGames(previous, competition);
      } catch (e2) {
        if (_primaryErr) throw _primaryErr;
        throw e2;
      }
    }
    if (myToken !== _fixtureLoadToken) return;
    const events = (games || [])
      .filter((g) => {
        if (!g?.date || !bbIsFutureFixtureDate(g.date)) return false;
        if (!euroleagueGameIsUpcoming(g) || euroleagueGameIsLive(g)) return false;
        if (getLocalDateKeyFromISO(g.date) !== targetLocalKey) return false;
        return !!(g.home && g.away);
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    if (!events.length) {
      sel.innerHTML = '<option value="">No upcoming matches</option>';
      return;
    }
    sel.innerHTML = '<option value="">— Select match —</option>';
    events.forEach((g) => {
      const homeSide = g.home || g.local || {};
      const awaySide = g.away || g.road || {};
      const homeClub = homeSide.club || homeSide.team || homeSide.participant || homeSide;
      const awayClub = awaySide.club || awaySide.team || awaySide.participant || awaySide;
      const homeName = homeClub.name || homeClub.fullName || homeClub.abbreviatedName || homeSide.name || homeSide.abbreviatedName || "Home";
      const awayName = awayClub.name || awayClub.fullName || awayClub.abbreviatedName || awaySide.name || awaySide.abbreviatedName || "Away";
      const homeId = String(homeClub.code || homeClub.teamCode || homeClub.id || homeSide.code || homeSide.teamCode || homeSide.id || resolveEuroleagueTeamCode(homeName, [], games) || "").toUpperCase();
      const awayId = String(awayClub.code || awayClub.teamCode || awayClub.id || awaySide.code || awaySide.teamCode || awaySide.id || resolveEuroleagueTeamCode(awayName, [], games) || "").toUpperCase();
      const tipoff = formatFixtureTime(g.date);
      const opt = document.createElement("option");
      opt.value = String(g.id || g.identifier || "");
      opt.textContent = tipoff + " — " + homeName + " vs " + awayName;
      opt.dataset.home = homeName;
      opt.dataset.away = awayName;
      opt.dataset.homeId = homeId;
      opt.dataset.awayId = awayId;
      opt.dataset.eventDate = g.date || "";
      opt.dataset.eventTimestamp = "";
      opt.dataset.venueName = String(g.venue?.name || g.venueName || g.arena?.name || g.arena || "");
      opt.dataset.venueCity = String(g.venue?.city || g.venueCity || "");
      opt.dataset.venueState = String(g.venue?.state || g.venueState || "");
      opt.dataset.venueCountry = String(g.venue?.country || g.venueCountry || "");
      opt.dataset.source = meta.source || "euroleague";
      opt.dataset.teamIdentitySource = "incrowd-euro-club-record";
      /*  carry the upcoming fixture's own Incrowd feed provenance so the target
         competition identity can be verified exactly like the history rows (never a synthetic tournament ID). */
      opt.dataset.feedSeasonCode = String(g.__bbSeasonCode || g.seasonCode || "");
      opt.dataset.feedProvider = String(g.__bbSourceProvider || "");
      opt.dataset.feedCompetitionCode = String(g.__bbFeedCompetitionCode || "");
      sel.appendChild(opt);
    });
  } catch (e) {
    if (myToken !== _fixtureLoadToken) return;
    logDebug("loadFixturesEuroleague failed", e);
    sel.innerHTML = '<option value="">Unable to load matches</option>';
  }
}
/*  target-side fixture metadata for Incrowd EuroLeague / EuroCup fixtures.
   The feed-scope fields are attached only when the engine's own verifier (bbH2HVerifyIncrowdEuroFeedScope)
   accepts them; otherwise no identity is created and the pace series stays closed. */
function bbEuroBuildTargetFixtureMeta(league, selectedFixture) {
  const ds = (selectedFixture && selectedFixture.dataset) || {};
  const ev = (typeof window !== "undefined" && window.__autoFetchEventMeta) || {};
  const eventId = String((selectedFixture && selectedFixture.value) || ev.eventId || "");
  const meta = {
    eventId: eventId,
    homeTeam: String(ds.home || ""), awayTeam: String(ds.away || ""),
    competitionId: null, competitionName: String(ds.competitionName || ev.competitionName || ""),
    seasonId: String(ds.feedSeasonCode || ds.seasonId || ev.seasonId || "") || null,
    seasonType: null, tournamentId: null
  };
  try {
    const probe = { id: eventId, __bbSourceProvider: String(ds.feedProvider || ""), __bbFeedCompetitionCode: String(ds.feedCompetitionCode || ""), __bbSeasonCode: String(ds.feedSeasonCode || "") };
    const scope = typeof bbH2HVerifyIncrowdEuroFeedScope === "function" ? bbH2HVerifyIncrowdEuroFeedScope(probe, league) : { verified: false };
    if (scope && scope.verified === true) {
      meta.id = eventId;
      meta.feedScopeVerified = true;
      meta.feedScopeProvider = "incrowd-euro:" + scope.competitionCode;
      meta.feedScopeKey = scope.key;
      meta.feedCompetitionCode = scope.competitionCode;
      meta.feedSeasonCode = scope.seasonCode;
      meta.seasonId = scope.seasonCode;
    }
  } catch (_eEuroMeta) {}
  return meta;
}
async function fetchEuroleagueCore(league, teamAName, teamBName) {
  if (typeof window.__espnCoreFetchGen !== "number") window.__espnCoreFetchGen = 0;
  const _fetchGen = ++window.__espnCoreFetchGen;
  const _fetchLeague = String(league || "");
  const _nameA = String(teamAName || "").trim();
  const _nameB = String(teamBName || "").trim();
  const _stillValid = function (idA, idB) {
    if (window.__espnCoreFetchGen !== _fetchGen) return false;
    if (window.__abortSignal && window.__abortSignal.aborted) return false;
    const curLeague =
      (document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value) ||
      _fetchLeague;
    if (String(curLeague) !== _fetchLeague) return false;
    const curA = String(
      (document.getElementById("teamAName") && document.getElementById("teamAName").value) || "",
    ).trim();
    const curB = String(
      (document.getElementById("teamBName") && document.getElementById("teamBName").value) || "",
    ).trim();
    if (curA && _nameA && curA !== _nameA) return false;
    if (curB && _nameB && curB !== _nameB) return false;
    if (idA != null && selectedTeamIds && selectedTeamIds.A != null && String(selectedTeamIds.A) !== String(idA))
      return false;
    if (idB != null && selectedTeamIds && selectedTeamIds.B != null && String(selectedTeamIds.B) !== String(idB))
      return false;
    return true;
  };
  try {
    if (!_nameA || !_nameB) throw new Error("Enter both team names before fetching.");
    const _euroMeta =
      typeof getIncrowdEuroCompetition === "function"
        ? getIncrowdEuroCompetition(league)
        : { competition: "E", label: "EuroLeague", source: "euroleague" };
    const _euroLabel = _euroMeta.label || "EuroLeague";
    setStatusHTML(
      '<span class="spinner"></span>Loading ' + _euroLabel + " season feeds...",
      "loading",
    );
    const { primary, competition } = getEuroleagueSeasonCodes(league);
    const [allGames, clubs] = await Promise.all([
      loadEuroleagueGamesForStats(league),
      fetchEuroleagueClubs(primary, competition),
    ]);
    const _seasonReport = (allGames && allGames.__report) || { loaded: {}, failed: {} };
    const _failedSeasons = Object.keys(_seasonReport.failed || {});
    const _seasonWarn = _failedSeasons.length
      ? "⚠️ " + _euroLabel + " season feed(s) failed to load: " + _failedSeasons.join(", ") + " — stats/H2H may be incomplete. Tap Fetch Stats again."
      : "";
    if (!allGames.length) {
      throw new Error(
        "Could not load any " + _euroLabel + " games (" +
          (_failedSeasons.length ? _failedSeasons.map((k) => k + ": " + _seasonReport.failed[k]).join("; ") : "feeds returned no games") +
          "). Check connection and tap Fetch Stats again.",
      );
    }
    const _sfOpt = getSelectedFixtureOption();
    const _sfHomeName = _sfOpt ? _euroNormName(_sfOpt.dataset.home) : "";
    const _sfAwayName = _sfOpt ? _euroNormName(_sfOpt.dataset.away) : "";
    const _sfHomeCode = _sfOpt ? String(_sfOpt.dataset.homeId || "").toUpperCase() : "";
    const _sfAwayCode = _sfOpt ? String(_sfOpt.dataset.awayId || "").toUpperCase() : "";
    const _knownCodes = new Set(Array.from(_euroCollectClubEntries(clubs, allGames).keys()));
    const _codeKnown = (c) => !!c && _knownCodes.has(String(c).toUpperCase());
    const _pickCode = (name, selected, fxName, fxCode) => {
      const nn = _euroNormName(name);
      if (fxCode && nn && fxName && nn === fxName && _codeKnown(fxCode)) return fxCode;
      if (selected && _codeKnown(selected) && euroleagueCodeMatchesName(selected, name, clubs, allGames))
        return String(selected).toUpperCase();
      const r = resolveEuroleagueTeamCode(name, clubs, allGames);
      if (r) return r;
      if (fxCode && nn && fxName && nn === fxName) return fxCode;  
      return null;
    };
    let teamAId = _pickCode(_nameA, selectedTeamIds.A, _sfHomeName, _sfHomeCode);
    let teamBId = _pickCode(_nameB, selectedTeamIds.B, _sfAwayName, _sfAwayCode);
    teamAId = teamAId ? String(teamAId).toUpperCase() : null;
    teamBId = teamBId ? String(teamBId).toUpperCase() : null;
    if (!teamAId) throw new Error('Can\'t find "' + _nameA + '" in ' + _euroLabel + " clubs/games.");
    if (!teamBId) throw new Error('Can\'t find "' + _nameB + '" in ' + _euroLabel + " clubs/games.");
    if (String(teamAId) === String(teamBId))
      throw new Error("Team A and Team B cannot be the same team.");
    selectedTeamIds.A = String(teamAId);
    selectedTeamIds.B = String(teamBId);
    const _playedCount = (code) =>
      allGames.filter(
        (g) =>
          euroleagueGameIsPlayed(g) &&
          (String(g?.home?.code || "").toUpperCase() === code ||
            String(g?.away?.code || "").toUpperCase() === code),
      ).length;
    const _noDataMsg = (name, code) =>
      safeText(name) + " (" + safeText(code) + "): only " + _playedCount(code) + " played game(s) found ❌";
    setStatusHTML('<span class="spinner"></span>Building recent games for last-five form from Incrowd feeds...', "loading");
    const selectedFixture = getSelectedFixtureOption();
    const _fallbackVenueRole = (side, fallback) => {
      try { const role = typeof getFixtureSideRole === "function" ? getFixtureSideRole(side) : ""; if (role === "home" || role === "away") return role; } catch (_eVenueRole) {}
      return fallback;
    };
    const teamAVenue =
      selectedFixture && String(selectedFixture.dataset.homeId || "").toUpperCase() === String(teamAId)
        ? "home"
        : selectedFixture && String(selectedFixture.dataset.awayId || "").toUpperCase() === String(teamAId)
          ? "away"
          : _fallbackVenueRole("A", "home");
    const teamBVenue =
      selectedFixture && String(selectedFixture.dataset.homeId || "").toUpperCase() === String(teamBId)
        ? "home"
        : selectedFixture && String(selectedFixture.dataset.awayId || "").toUpperCase() === String(teamBId)
          ? "away"
          : _fallbackVenueRole("B", "away");
    const _asOfFixture = selectedFixture?.dataset?.eventDate || "";
    const _fixtureGameId = String(selectedFixture?.dataset?.sourceEventId || ((selectedFixture?.dataset?.source === "incrowd" || selectedFixture?.dataset?.source === "euroleague" || selectedFixture?.dataset?.source === "eurocup") ? selectedFixture?.value || "" : ""));
    const _ledgerCompetitionId = "euroleague:" + String(competition).toUpperCase();
    const _euroBoxscoreAudit = await bbEuroAttachHistoryBoxscores(allGames, [teamAId, teamBId], league, _asOfFixture, _fixtureGameId);
    if (typeof engineDebug === "function") engineDebug("EuroLeague historical boxscore advanced-stat coverage", _euroBoxscoreAudit);
    if (!_stillValid(teamAId, teamBId)) return;
    const aStats = buildEuroleagueTeamStats(teamAId, allGames, null, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
    const bStats = buildEuroleagueTeamStats(teamBId, allGames, null, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
    const aVenueStats = teamAVenue ? buildEuroleagueTeamStats(teamAId, allGames, teamAVenue, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league) : null;
    const bVenueStats = teamBVenue ? buildEuroleagueTeamStats(teamBId, allGames, teamBVenue, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league) : null;
    const aHomeVenueStats = teamAVenue === "home" ? aVenueStats : buildEuroleagueTeamStats(teamAId, allGames, "home", _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
    const aAwayVenueStats = teamAVenue === "away" ? aVenueStats : buildEuroleagueTeamStats(teamAId, allGames, "away", _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
    const bHomeVenueStats = teamBVenue === "home" ? bVenueStats : buildEuroleagueTeamStats(teamBId, allGames, "home", _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
    const bAwayVenueStats = teamBVenue === "away" ? bVenueStats : buildEuroleagueTeamStats(teamBId, allGames, "away", _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
    if (aStats?.scored?.length) updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
    if (bStats?.scored?.length) updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
    if (aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
    if (bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
    if (aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
    if (bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
    if (!aStats && !bStats)
      throw new Error(
        "No recent " + _euroLabel + " games found for " + _nameA + " (" + teamAId + ": " + _playedCount(teamAId) + " played) or " +
          _nameB + " (" + teamBId + ": " + _playedCount(teamBId) + " played)." +
          (_failedSeasons.length ? " Season feeds failed: " + _failedSeasons.join(", ") + "." : ""),
      );
    AppState.injuries.A = defaultInjuryMeta();
    AppState.injuries.B = defaultInjuryMeta();
    g_fetchMeta = defaultFetchMeta();
    hideInjuryBox("A");
    hideInjuryBox("B");
    clearSideFields("A");
    clearSideFields("B");
    clearH2HFields();
    const messages = [];
    if (!_stillValid(teamAId, teamBId)) {
      engineDebug("fetchEuroleagueCore: stale/aborted before DOM write — skipping", {
        gen: _fetchGen,
        current: window.__espnCoreFetchGen,
      });
      return;
    }
    function _fillSide(prefix, stats, venueStats, venue, name) {
      if (!(stats?.scored?.length > 0)) {
        messages.push(_noDataMsg(name, prefix === "a" ? teamAId : teamBId));
        return;
      }
      document.getElementById(prefix + "FTScored").value = stats.scored.slice(0, 5).join(",");
      if (stats.allowed?.length > 0)
        document.getElementById(prefix + "FTAllowed").value = stats.allowed.slice(0, 5).join(",");
      if (venueStats?.scored?.length > 0 && document.getElementById(prefix + "FTScoredHome")) {
        const venueSection = document.getElementById(prefix + "VenueSplitSection");
        if (venueSection) venueSection.style.display = "block";
        const showHome = prefix === "a";
        const showAway = prefix === "b";
        document.getElementById(prefix + "FTScoredHome").parentElement.style.display = showHome
          ? "block"
          : "none";
        document.getElementById(prefix + "FTAllowedHome").parentElement.style.display = showHome
          ? "block"
          : "none";
        document.getElementById(prefix + "FTScoredAway").parentElement.style.display = showAway
          ? "block"
          : "none";
        document.getElementById(prefix + "FTAllowedAway").parentElement.style.display = showAway
          ? "block"
          : "none";
        if (showHome) {
          document.getElementById(prefix + "FTScoredHome").value = venueStats.scored.slice(0, 5).join(",");
          if (venueStats.allowed?.length > 0)
            document.getElementById(prefix + "FTAllowedHome").value = venueStats.allowed.slice(0, 5).join(",");
        }   else if (showAway) {
          document.getElementById(prefix + "FTScoredAway").value = venueStats.scored.slice(0, 5).join(",");
          if (venueStats.allowed?.length > 0)
            document.getElementById(prefix + "FTAllowedAway").value = venueStats.allowed.slice(0, 5).join(",");
        }
      }
      if (stats.h1Scored?.length > 0)
        document.getElementById(prefix + "1HScored").value = stats.h1Scored.slice(0, 5).join(",");
      if (stats.h1Allowed?.length > 0)
        document.getElementById(prefix + "1HAllowed").value = stats.h1Allowed.slice(0, 5).join(",");
      const tag = document.getElementById(prefix === "a" ? "aAutoTag" : "bAutoTag");
      if (tag) tag.style.display = stats.scored.length >= 5 ? "inline" : "none";
      messages.push(safeText(name) + ": " + stats.scored.length + " games ✅");
    }
    _fillSide("a", aStats, aVenueStats, teamAVenue, teamAName);
    _fillSide("b", bStats, bVenueStats, teamBVenue, teamBName);
    fillVenueMarketInputs("a", aVenueStats, teamAVenue);
    fillVenueMarketInputs("b", bVenueStats, teamBVenue);
    g_fetchMeta.A = {
      ft: { source: _euroMeta.source || "euroleague", venueReliable: !!aVenueStats?.venueReliable },
      h1: { source: _euroMeta.source || "euroleague", venueReliable: !!aVenueStats?.venueReliable },
    };
    g_fetchMeta.B = {
      ft: { source: _euroMeta.source || "euroleague", venueReliable: !!bVenueStats?.venueReliable },
      h1: { source: _euroMeta.source || "euroleague", venueReliable: !!bVenueStats?.venueReliable },
    };
    setStatusHTML('<span class="spinner"></span>Scanning ' + _euroLabel + " H2H...", "loading");
    try { window.__bbAutoH2H = null; } catch (_rstH2) {}  
    let h2hGames = [];
    try {
      h2hGames = buildEuroleagueH2H(teamAId, teamBId, allGames, league);
    } catch (e) {
      logDebug(_euroLabel + " H2H failed", e);
    }
    {
      const _h2hRes = bbApplyAutoH2HToBoxes(h2hGames, teamAId, {
        isTeamA: (id) => String(id).toUpperCase() === String(teamAId),
        isStillValid: () => _stillValid(teamAId, teamBId)
      });
      if (_h2hRes.stale) return;
      messages.push(_h2hRes.message + (!_h2hRes.ok && _failedSeasons.length ? " (feed failed: " + _failedSeasons.join(", ") + ")" : ""));
      h2hGames = _h2hRes.sameGames;  
    }
    AppState.injuries.A = Object.assign(defaultInjuryMeta(), { emptyFeed: true, fetchFailed: true, highUncertainty: true });
    AppState.injuries.B = Object.assign(defaultInjuryMeta(), { emptyFeed: true, fetchFailed: true, highUncertainty: true });
    window.__bbInjuryFeedEmptyWarning = true;
    const _fixtureNeutralSite = !!(
      selectedFixture?.neutralSite === true ||
      selectedFixture?.venue?.neutral === true ||
      selectedFixture?.comp?.neutralSite === true ||
      selectedFixture?.competition?.neutralSite === true ||
      String(selectedFixture?.dataset?.neutralSite || "").toLowerCase() === "true" ||
      String(selectedFixture?.dataset?.neutral || "").toLowerCase() === "true"
    );
    AppState.context.data = {
      league,
      fixtureMeta: bbEuroBuildTargetFixtureMeta(league, selectedFixture),
      eventDate: String(selectedFixture?.dataset?.eventDate || ""),
      A: {
        inputIntegrity: aStats?.inputIntegrity || null,
        overall: aStats
          ? {
              ...aStats,
              ftScored5: aStats.scored5 || aStats.scored || [],
              ftAllowed5: aStats.allowed5 || aStats.allowed || [],
              ftScoredDates5: (aStats.scoredDates || aStats.ftScoredDates || []).slice(0, 5),
              ftAllowedDates5: (aStats.allowedDates || aStats.ftAllowedDates || []).slice(0, 5),
              ftScored5: aStats.scored5 || aStats.scored || [], ftAllowed5: aStats.allowed5 || aStats.allowed || [],
              ftScoredDates5: aStats.scoredDates5 || aStats.scoredDates || [], ftAllowedDates5: aStats.allowedDates5 || aStats.allowedDates || [],
              eventIds5: aStats.eventIds5 || aStats.eventIds || [], gameRows5: aStats.overallGameRows5 || aStats.overallGameRows || [],
              h1Scored5: aStats.h1Scored5 || aStats.h1Scored || [], h1Allowed5: aStats.h1Allowed5 || aStats.h1Allowed || [],
              h1ScoredDates5: aStats.h1ScoredDates5 || aStats.h1ScoredDates || [], h1AllowedDates5: aStats.h1AllowedDates5 || aStats.h1AllowedDates || [],
              h1Scored5: aStats.h1Scored5 || aStats.h1Scored || [],
              h1Allowed5: aStats.h1Allowed5 || aStats.h1Allowed || [],
              h1ScoredDates5: aStats.h1ScoredDates || [],
              h1AllowedDates5: aStats.h1AllowedDates || [],
              h2Scored5: aStats.h2Scored5 || aStats.h2Scored || [],
              h2Allowed5: aStats.h2Allowed5 || aStats.h2Allowed || [],
              h2ScoredDates5: aStats.h2ScoredDates || [],
              h2AllowedDates5: aStats.h2AllowedDates || [],
            }
          : null,
        roster: [],
        venue: aVenueStats
          ? {
              ...aVenueStats,
              ftScored5: aVenueStats.scored5 || [],
              ftAllowed5: aVenueStats.allowed5 || [],
              ftScoredDates5: (aVenueStats.scoredDates || aVenueStats.ftScoredDates || []).slice(0, 5),
              ftAllowedDates5: (aVenueStats.allowedDates || aVenueStats.ftAllowedDates || []).slice(0, 5),
              ftScored5: aVenueStats.scored5 || aVenueStats.scored || [], ftAllowed5: aVenueStats.allowed5 || aVenueStats.allowed || [],
              ftScoredDates5: aVenueStats.scoredDates5 || aVenueStats.scoredDates || [], ftAllowedDates5: aVenueStats.allowedDates5 || aVenueStats.allowedDates || [],
              h1Scored5: aVenueStats.h1Scored5 || aVenueStats.h1Scored || [], h1Allowed5: aVenueStats.h1Allowed5 || aVenueStats.h1Allowed || [],
              h1ScoredDates5: aVenueStats.h1ScoredDates5 || aVenueStats.h1ScoredDates || [], h1AllowedDates5: aVenueStats.h1AllowedDates5 || aVenueStats.h1AllowedDates || [],
              venueDataAvailable: !!aVenueStats,
            }
          : null,
        ortg5: [],
        drtg5: [],
        pace5: [],
        lastGameDate: aStats?.lastGameDate || "",
        lastGameCity: aStats?.lastGameCity || null,
        lastGameState: aStats?.lastGameState || null,
        restDays: (() => {
          const lastMs = Date.parse(aStats?.lastGameDate || "");
          const eventMs = Date.parse(String(selectedFixture?.dataset?.eventDate || ""));
          if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
          const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 86400000) - 1);
          return rawDays <= 14 ? rawDays : null;
        })(),
      },
      B: {
        inputIntegrity: bStats?.inputIntegrity || null,
        overall: bStats
          ? {
              ...bStats,
              ftScored5: bStats.scored5 || bStats.scored || [],
              ftAllowed5: bStats.allowed5 || bStats.allowed || [],
              ftScoredDates5: (bStats.scoredDates || bStats.ftScoredDates || []).slice(0, 5),
              ftAllowedDates5: (bStats.allowedDates || bStats.ftAllowedDates || []).slice(0, 5),
              ftScored5: bStats.scored5 || bStats.scored || [], ftAllowed5: bStats.allowed5 || bStats.allowed || [],
              ftScoredDates5: bStats.scoredDates5 || bStats.scoredDates || [], ftAllowedDates5: bStats.allowedDates5 || bStats.allowedDates || [],
              eventIds5: bStats.eventIds5 || bStats.eventIds || [], gameRows5: bStats.overallGameRows5 || bStats.overallGameRows || [],
              h1Scored5: bStats.h1Scored5 || bStats.h1Scored || [], h1Allowed5: bStats.h1Allowed5 || bStats.h1Allowed || [],
              h1ScoredDates5: bStats.h1ScoredDates5 || bStats.h1ScoredDates || [], h1AllowedDates5: bStats.h1AllowedDates5 || bStats.h1AllowedDates || [],
              h1Scored5: bStats.h1Scored5 || bStats.h1Scored || [],
              h1Allowed5: bStats.h1Allowed5 || bStats.h1Allowed || [],
              h1ScoredDates5: bStats.h1ScoredDates || [],
              h1AllowedDates5: bStats.h1AllowedDates || [],
              h2Scored5: bStats.h2Scored5 || bStats.h2Scored || [],
              h2Allowed5: bStats.h2Allowed5 || bStats.h2Allowed || [],
              h2ScoredDates5: bStats.h2ScoredDates || [],
              h2AllowedDates5: bStats.h2AllowedDates || [],
            }
          : null,
        roster: [],
        venue: bVenueStats
          ? {
              ...bVenueStats,
              ftScored5: bVenueStats.scored5 || [],
              ftAllowed5: bVenueStats.allowed5 || [],
              ftScoredDates5: (bVenueStats.scoredDates || bVenueStats.ftScoredDates || []).slice(0, 5),
              ftAllowedDates5: (bVenueStats.allowedDates || bVenueStats.ftAllowedDates || []).slice(0, 5),
              ftScored5: bVenueStats.scored5 || bVenueStats.scored || [], ftAllowed5: bVenueStats.allowed5 || bVenueStats.allowed || [],
              ftScoredDates5: bVenueStats.scoredDates5 || bVenueStats.scoredDates || [], ftAllowedDates5: bVenueStats.allowedDates5 || bVenueStats.allowedDates || [],
              h1Scored5: bVenueStats.h1Scored5 || bVenueStats.h1Scored || [], h1Allowed5: bVenueStats.h1Allowed5 || bVenueStats.h1Allowed || [],
              h1ScoredDates5: bVenueStats.h1ScoredDates5 || bVenueStats.h1ScoredDates || [], h1AllowedDates5: bVenueStats.h1AllowedDates5 || bVenueStats.h1AllowedDates || [],
              venueDataAvailable: !!bVenueStats,
            }
          : null,
        ortg5: [],
        drtg5: [],
        pace5: [],
        lastGameDate: bStats?.lastGameDate || "",
        lastGameCity: bStats?.lastGameCity || null,
        lastGameState: bStats?.lastGameState || null,
        restDays: (() => {
          const lastMs = Date.parse(bStats?.lastGameDate || "");
          const eventMs = Date.parse(String(selectedFixture?.dataset?.eventDate || ""));
          if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
          const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 86400000) - 1);
          return rawDays <= 14 ? rawDays : null;
        })(),
      },
      h2hGames: Array.isArray(h2hGames) ? h2hGames.slice(0, 5) : [],
    };
    /* Bind the verified target fixture and per-side source IDs explicitly for P3.
       The feed identity is a selected-scope key only; no synthetic ID is written
       into any historical event's competitionId field. */
    try {
      const _euroTargetMeta = AppState.context.data.fixtureMeta || {};
      const _euroTargetIdentity = bbPaceAuditCompetitionIdentity(_euroTargetMeta, league);
      const _euroTargetVerified = !!_euroTargetIdentity && _euroTargetIdentity.indexOf("feed:incrowd-euro:") === 0;
      const _bindEuroSide = (side, teamCode) => {
        const sideData = AppState.context.data[side];
        if (!sideData) return;
        sideData.teamId = String(teamCode || "");
        sideData.selectedTeamId = String(teamCode || "");
        sideData.teamCompetitionId = _euroTargetVerified ? _euroTargetIdentity : null;
        sideData.competitionIdentityAudit = {
          status: _euroTargetVerified ? "VERIFIED_SOURCE_COMPETITION" : "COMPETITION_ID_UNAVAILABLE",
          competitionId: _euroTargetVerified ? _euroTargetIdentity : null,
          feedScopeVerified: _euroTargetVerified,
          source: "incrowd-euro",
        };
        sideData.p3HistoryIdentityStatus = _euroTargetVerified ? "VERIFIED_SOURCE_COMPETITION" : "COMPETITION_ID_UNAVAILABLE";
        sideData.dataSource = "euroleague";
        sideData.dataSourceByMarket = Object.assign({}, sideData.dataSourceByMarket || {}, { ft:"euroleague", h1:"euroleague" });
      };
      _bindEuroSide("A", teamAId);
      _bindEuroSide("B", teamBId);
    } catch (_euroP3Bind) {
      try { engineDebug("EuroLeague P3 target identity binding failed", String(_euroP3Bind && _euroP3Bind.message || _euroP3Bind)); } catch (_euroP3Log) {}
    }
    if (_fixtureNeutralSite) {
      if (AppState.context.data.A) AppState.context.data.A.venue = null;
      if (AppState.context.data.B) AppState.context.data.B.venue = null;
    }
    try {
      window.__bbFixtureNeutral = !!_fixtureNeutralSite;
      if (_fixtureNeutralSite) { bbVenueSkipNotice("A", "Neutral site – venue splits skipped"); bbVenueSkipNotice("B", "Neutral site – venue splits skipped"); }
    } catch (_vsnE) {}
    const _p3EuroVenuePack = (v) => v ? {
      ftScored5: (v.scored5 || v.scored || []).slice(0, 5), ftAllowed5: (v.allowed5 || v.allowed || []).slice(0, 5),
      h1Scored5: (v.h1Scored5 || v.h1Scored || []).slice(0, 5), h1Allowed5: (v.h1Allowed5 || v.h1Allowed || []).slice(0, 5),
      eventIds5: (v.eventIds5 || v.eventIds || []).slice(0, 5), gameRows5: (v.overallGameRows5 || v.overallGameRows || []).slice(0, 5),
      completeOverall5: Math.min(5, (v.scored5 || v.scored || []).length)
    } : null;
    AppState.context.data.A.venue = Object.assign({}, AppState.context.data.A.venue || {}, { homeHistory5: _p3EuroVenuePack(aHomeVenueStats), awayHistory5: _p3EuroVenuePack(aAwayVenueStats) });
    AppState.context.data.B.venue = Object.assign({}, AppState.context.data.B.venue || {}, { homeHistory5: _p3EuroVenuePack(bHomeVenueStats), awayHistory5: _p3EuroVenuePack(bAwayVenueStats) });
    if (typeof updateCardExtraLabels === "function") updateCardExtraLabels();
    if (typeof applyAvailabilityLayer === "function") applyAvailabilityLayer();
    if (typeof renderQualityPaceCard === "function") renderQualityPaceCard();
    const fetchAuditIssues = buildFetchAuditIssues({
      league,
      teamAName,
      teamBName,
      aStats,
      bStats,
      h2hGames,
    });
    if (_seasonWarn) fetchAuditIssues.push(_seasonWarn);
    setFetchAuditIssues(fetchAuditIssues);
    const aGameCount = Math.min(aStats?.scored?.length || 0, aStats?.allowed?.length || 0);
    const bGameCount = Math.min(bStats?.scored?.length || 0, bStats?.allowed?.length || 0);
    const allGood = aGameCount >= 5 && bGameCount >= 5;
    if (allGood) {
      g_lastFetchedTeams.A = normalizeTeamName(teamAName);
      g_lastFetchedTeams.B = normalizeTeamName(teamBName);
      updateSectionLocks();
    }   else {
      const missingMsg = "⚠️ " + safeText(teamAName) + " " + aGameCount + " · " + safeText(teamBName) + " " + bGameCount + " games";  
      if (!fetchAuditIssues.includes(missingMsg)) fetchAuditIssues.push(missingMsg);
      setFetchAuditIssues(fetchAuditIssues);
      if (!messages.includes(missingMsg)) messages.push(missingMsg);
    }
    const compactFetchStatus = buildCompactFetchStatus(messages, fetchAuditIssues);
    const statusClass = bbFetchStatusClass(allGood, messages, fetchAuditIssues);
    setStatusHTML(
      compactFetchStatus ? '<div style="font-weight:bold;">' + compactFetchStatus + "</div>" : "",
      statusClass,
    );
    try { bbQxSetDirect("A", teamAId, aStats, aVenueStats, teamAVenue); bbQxSetDirect("B", teamBId, bStats, bVenueStats, teamBVenue); } catch (_qd) {}  
    try { if (typeof bbQxFillQuarterInputs === "function") bbQxFillQuarterInputs(); } catch (_qfe) {}
    const _last5Issues = applyLast5SeriesAlert();
    if (_last5Issues.length) {
      setStatusText("⚠ Last-5 input validation: " + _last5Issues.length + " field(s) exceed five values.", "err");
    }
  } catch (e) {
    logDebug("fetchEuroleagueCore failed", e);
    const _failLabel =
      typeof getIncrowdEuroCompetition === "function"
        ? getIncrowdEuroCompetition(league).label
        : "EuroLeague";
    setStatusText("❌ " + _failLabel + " fetch failed: " + (e?.message || String(e)), "err");
  }
}
const KBL_API_BASE = "https://api.kbl.or.kr";
const KBL_API_HEADERS = {
  Channel: "WEB",
  TeamCode: "XX",
  lang: "ko",
  "X-Requested-With": "XMLHttpRequest",
};
const _kblCache = new Map();
// BB-SECTION-0017-E END | NAME=EUROLEAGUE AND INCROWD FIXTURES LIVE DATA AND ADVANCED BOXSCORES
// BB-SECTION-0017-F START | NAME=KBL FIXTURES MATCH DETAILS TEAM HISTORY AND H2H
/* BB-FUNCTION-INVENTORY START | OWNER=BB-SECTION-0017-F | COUNT=41 */
/* F1840 | kblTruthy | BB-SECTION-0017-F | lines 045026-045028 | function declaration | role=utility | inputs=(v) | output=1 value return(s); 1 return statement(s) | called=YES, 11 static name-based call reference(s) | dependencies=none statically matched */
/* F1841 | kblYmd | BB-SECTION-0017-F | lines 045029-045036 | function declaration | role=utility | inputs=(d) | output=2 value return(s); 2 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=none statically matched */
/* F1842 | kblGameToIso | BB-SECTION-0017-F | lines 045037-045054 | function declaration | role=utility | inputs=(g) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1843 | kblGameIsPlayed | BB-SECTION-0017-F | lines 045055-045058 | function declaration | role=utility | inputs=(g) | output=1 value return(s); 1 return statement(s) | called=YES, 10 static name-based call reference(s) | dependencies=kblTruthy */
/* F1844 | kblGameIsLive | BB-SECTION-0017-F | lines 045059-045061 | function declaration | role=utility | inputs=(g) | output=1 value return(s); 1 return statement(s) | called=YES, 5 static name-based call reference(s) | dependencies=kblTruthy */
/* F1845 | kblGameIsUpcoming | BB-SECTION-0017-F | lines 045062-045064 | function declaration | role=utility | inputs=(g) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=kblTruthy */
/* F1846 | kblTeamDisplayName | BB-SECTION-0017-F | lines 045065-045085 | function declaration | role=renderer | inputs=(g, side, teamMap) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=get */
/* F1847 | kblNormalizeGame | BB-SECTION-0017-F | lines 045086-045122 | function declaration | role=utility | inputs=(raw, teamMap) | output=3 value return(s); 3 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=kblGameToIso, kblTeamDisplayName, kblGameIsPlayed, kblGameIsLive, kblTruthy */
/* F1848 | kblApplyDetailScoreStatus | BB-SECTION-0017-F | lines 045123-045152 | function declaration | role=fetcher | inputs=(norm, detail) | output=2 value return(s); 2 return statement(s) | called=YES, 5 static name-based call reference(s) | dependencies=total, sideQs, values, kblTruthy */
/* F1849 | total | BB-SECTION-0017-F | lines 045158-045161 | arrow function | role=calculation | inputs=(side) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1850 | sideQs | BB-SECTION-0017-F | lines 045164-045169 | arrow function | role=utility | inputs=(trSide) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1851 | kblGameToEspnCompetition | BB-SECTION-0017-F | lines 045153-045206 | function declaration | role=utility | inputs=(g) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=kblGameIsPlayed, kblGameIsLive, euroleagueQuartersToLinescores */
/* F1852 | kblProxyGet | BB-SECTION-0017-F | lines 045207-045212 | function declaration | role=utility; async | inputs=(pathAndQuery, timeoutMs) | output=1 value return(s); 1 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=proxyFetch */
/* F1853 | fetchKblTeams | BB-SECTION-0017-F | lines 045213-045244 | function declaration | role=fetcher; async | inputs=(none) | output=3 value return(s); 3 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=get, now, kblProxyGet, set, logDebug */
/* F1854 | fetchKblTeamMap | BB-SECTION-0017-F | lines 045245-045252 | function declaration | role=fetcher; async | inputs=(none) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=fetchKblTeams */
/* F1855 | fetchKblMatchList | BB-SECTION-0017-F | lines 045253-045278 | function declaration | role=fetcher; async | inputs=(fromDate, toDate, tcodeList, opts) | output=2 value return(s); 2 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=bbStrictFinite, get, now, kblProxyGet, set */
/* F1856 | fetchKblTodayList | BB-SECTION-0017-F | lines 045279-045291 | function declaration | role=fetcher; async | inputs=(opts) | output=2 value return(s); 2 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=bbStrictFinite, get, now, kblProxyGet, set */
/* F1857 | fetchKblMatchDetail | BB-SECTION-0017-F | lines 045292-045320 | function declaration | role=fetcher; async | inputs=(gmkey, opts) | output=4 value return(s); 4 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=bbStrictFinite, get, now, kblProxyGet, kblTruthy, logDebug, set */
/* F1858 | fetchKblTeamRecord | BB-SECTION-0017-F | lines 045321-045330 | function declaration | role=fetcher; async | inputs=(gmkey) | output=3 value return(s); 3 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=kblProxyGet, logDebug */
/* F1859 | kblIsDomesticRegular | BB-SECTION-0017-F | lines 045331-045336 | function declaration | role=utility | inputs=(g) | output=3 value return(s); 3 return statement(s) | called=YES, 5 static name-based call reference(s) | dependencies=none statically matched */
/* F1860 | loadKblGamesForStats | BB-SECTION-0017-F | lines 045337-045365 | function declaration | role=calculation; async | inputs=(none) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=fetchKblTeamMap, fetchKblMatchList, kblYmd */
/* F1861 | enrichKblGamesWithDetails | BB-SECTION-0017-F | lines 045366-045385 | function declaration | role=fetcher; async | inputs=(games, limit) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=all, push */
/* F1862 | buildKblTeamStats | BB-SECTION-0017-F | lines 045386-045588 | function declaration | role=calculation | inputs=(teamCode, allGames, requiredVenue) | output=3 value return(s); 3 return statement(s) | called=YES, 16 static name-based call reference(s) | dependencies=values, resolvePredictionAsOf, getCurrentFixtureMeta, filterEventsAsOf, getLeagueRegulationPeriods */
/* F1863 | _h1Ok | BB-SECTION-0017-F | lines 045488-045489 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=YES, 6 static name-based call reference(s) | dependencies=none statically matched */
/* F1864 | _qOk | BB-SECTION-0017-F | lines 045493-045496 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=YES, 18 static name-based call reference(s) | dependencies=none statically matched */
/* F1865 | buildKblH2H | BB-SECTION-0017-F | lines 045589-045643 | function declaration | role=utility | inputs=(teamACode, teamBCode, allGames, league) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbH2HSelectedCompetitionIds, bbH2HAttachSelectedIds */
/* F1866 | resolveKblTeamCode | BB-SECTION-0017-F | lines 045644-045666 | function declaration | role=utility | inputs=(nameOrCode, clubs, allGames) | output=5 value return(s); 5 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1867 | add | BB-SECTION-0017-F | lines 058128-058128 | arrow function | role=utility | inputs=(code, names) | output=no value returned; 1 bare return statement(s) | called=YES, 258 static name-based call reference(s) | dependencies=set */
/* F1868 | findKblGameByEventId | BB-SECTION-0017-F | lines 045667-045714 | function declaration | role=event handler; async | inputs=(eventId, opts) | output=5 value return(s); 5 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=bbStrictFinite, fetchKblTodayList, fetchKblTeamMap, find, kblNormalizeGame, kblGameIsLive, kblGameIsPlayed, plus 4 more */
/* F1869 | fetchKblCompetitionForEvent | BB-SECTION-0017-F | lines 045715-045718 | function declaration | role=event handler; async | inputs=(league, eventId) | output=1 value return(s); 1 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=findKblGameByEventId, kblGameToEspnCompetition */
/* F1870 | pollKblLiveForLeague | BB-SECTION-0017-F | lines 045719-045799 | function declaration | role=utility; async | inputs=(league, eventIds, signal) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=fetchKblTodayList, fetchKblTeamMap, get, kblNormalizeGame, findKblGameByEventId, kblGameIsLive, kblGameIsPlayed, plus 9 more */
/* F1871 | loadFixturesKbl | BB-SECTION-0017-F | lines 045800-045888 | function declaration | role=fetcher; async | inputs=(league, offset, myToken, absoluteDateKey) | output=no value returned; 5 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=getLocalDateKey, fetchKblTeamMap, fetchKblTodayList, fetchKblMatchList, kblYmd, logDebug */
/* F1872 | fetchKblCore | BB-SECTION-0017-F | lines 045889-046179 | function declaration | role=fetcher; async | inputs=(league, teamAName, teamBName) | output=no value returned; 3 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=setStatusHTML, all, loadKblGamesForStats, fetchKblTeams, bbQxIngestRows, resolveKblTeamCode, enrichKblGamesWithDetails, plus 35 more */
/* F1873 | _stillValid | BB-SECTION-0017-F | lines 045924-045944 | function expression | role=utility | inputs=(idA, idB) | output=8 value return(s); 8 return statement(s) | called=YES, 9 static name-based call reference(s) | dependencies=none statically matched */
/* F1874 | _fallbackVenueRole | BB-SECTION-0017-F | lines 045986-045989 | arrow function | role=utility | inputs=(side, fallback) | output=2 value return(s); 2 return statement(s) | called=YES, 8 static name-based call reference(s) | dependencies=getFixtureSideRole */
/* F1875 | _fillSide | BB-SECTION-0017-F | lines 046004-046046 | function declaration | role=utility | inputs=(prefix, stats, venueStats, venue, name) | output=no value returned; 1 bare return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=push, safeText, join */
/* F1876 | isTeamA | BB-SECTION-0017-F | lines 046098-046098 | object function property | role=utility | inputs=(id) | output=implicit expression value | called=YES, 7 static name-based call reference(s) | dependencies=none statically matched */
/* F1877 | isStillValid | BB-SECTION-0017-F | lines 046099-046099 | object function property | role=utility | inputs=(none) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=_stillValid */
/* F1878 | _kblRest | BB-SECTION-0017-F | lines 046107-046113 | arrow function | role=utility | inputs=(st) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=parse, bbStrictFinite */
/* F1879 | _kblVenuePack | BB-SECTION-0017-F | lines 046114-046117 | arrow function | role=utility | inputs=(vst) | output=implicit expression value | called=YES, 8 static name-based call reference(s) | dependencies=none statically matched */
/* F1880 | _kblSide | BB-SECTION-0017-F | lines 046118-046142 | arrow function | role=utility | inputs=(st, vst, homeVst, awayVst) | output=implicit expression value | called=YES, 4 static name-based call reference(s) | dependencies=_kblVenuePack, _kblRest */
/* BB-FUNCTION-INVENTORY END | OWNER=BB-SECTION-0017-F */
function kblTruthy(v) {
  return v === 1 || v === true || v === "1";
}
function kblYmd(d) {
  const x = d instanceof Date ? d : new Date(d);
  if (isNaN(x.getTime())) return "";
  const y = x.getFullYear();
  const m = String(x.getMonth() + 1).padStart(2, "0");
  const day = String(x.getDate()).padStart(2, "0");
  return y + m + day;
}
function kblGameToIso(g) {
  const d = String(g?.gameDate || g?.game_date || "").replace(/\D/g, "");
  const tRaw = String(g?.gameStart || g?.game_start || "0000").replace(/\D/g, "");
  const t = (tRaw || "0000").padStart(4, "0").slice(0, 4);
  if (!/^\d{8}$/.test(d)) return "";
  return (
    d.slice(0, 4) +
    "-" +
    d.slice(4, 6) +
    "-" +
    d.slice(6, 8) +
    "T" +
    t.slice(0, 2) +
    ":" +
    t.slice(2, 4) +
    ":00+09:00"
  );
}
function kblGameIsPlayed(g) {
  if (!g || bbH2HHasInvalidSettlementStatus(g)) return false;
  return kblTruthy(g?.isEnded);
}
function kblGameIsLive(g) {
  return kblTruthy(g?.isStarted) && !kblTruthy(g?.isEnded);
}
function kblGameIsUpcoming(g) {
  return !kblTruthy(g?.isStarted) && !kblTruthy(g?.isEnded);
}
function kblTeamDisplayName(g, side, teamMap) {
  const isHome = side === "home";
  const code = String(isHome ? g?.tcodeH : g?.tcodeA || "");
  const mapped = teamMap && code ? teamMap.get(code) : null;
  if (mapped) {
    return (
      mapped.nameFullEn ||
      mapped.nameEn ||
      mapped.nameFull ||
      mapped.name ||
      code
    );
  }
  return (
    (isHome
      ? g?.tnameFH || g?.tnameH
      : g?.tnameFA || g?.tnameA) ||
    code ||
    (isHome ? "Home" : "Away")
  );
}
function kblNormalizeGame(raw, teamMap) {
  if (!raw) return null;
  const gmkey = String(raw.gmkey || raw.gmKey || "");
  if (!gmkey) return null;
  const homeCode = String(raw.tcodeH || "");
  const awayCode = String(raw.tcodeA || "");
  const dateIso = kblGameToIso(raw);
  const homeName = kblTeamDisplayName(raw, "home", teamMap);
  const awayName = kblTeamDisplayName(raw, "away", teamMap);
  const hs = raw.scoreH != null && raw.scoreH !== "" ? Number(raw.scoreH) : null;
  const as = raw.scoreA != null && raw.scoreA !== "" ? Number(raw.scoreA) : null;
  return {
    id: gmkey,
    gmkey,
    date: dateIso,
    gameDate: String(raw.gameDate || ""),
    seasonCategory: String(raw.seasonCategory || ""),
    seasonGrade: raw.seasonGrade,
    status: kblGameIsPlayed(raw) ? "result" : kblGameIsLive(raw) ? "playing" : "confirmed",
    isStarted: kblTruthy(raw.isStarted),
    isEnded: kblTruthy(raw.isEnded),
    home: {
      code: homeCode,
      name: homeName,
      score: Number.isFinite(hs) ? hs : null,
    },
    away: {
      code: awayCode,
      name: awayName,
      score: Number.isFinite(as) ? as : null,
    },
    venue: {
      name: raw.stadiumnameEn || raw.stadiumnameF || raw.stadiumname || "",
    },
    _raw: raw,
  };
}
function kblApplyDetailScoreStatus(norm, detail) {
  if (!norm || !detail) return norm;
  const g = detail.game || {};
  const tr = detail.teamrecords || detail.teamRecords || {};
  const homeTr = tr.home || {};
  const awayTr = tr.away || {};
  const total = (side) => {
    const v = side.score != null ? Number(side.score) : NaN;
    return Number.isFinite(v) ? v : null;
  };
  if (norm.home.score == null) norm.home.score = total(homeTr);
  if (norm.away.score == null) norm.away.score = total(awayTr);
  const sideQs = (trSide) => {
    const out = {};
    ["1", "2", "3", "4"].forEach((k) => { const v = trSide["scoreq" + k]; const n = v == null || v === "" ? NaN : Number(v); if (Number.isFinite(n)) out["q" + k] = n; });
    (Array.isArray(trSide.scoreeq) ? trSide.scoreeq : []).forEach((v, i) => { const n = Number(v); if (Number.isFinite(n)) out["ot" + (i + 1)] = n; });
    return Object.keys(out).length ? out : null;
  };
  const _hq = sideQs(homeTr), _aq = sideQs(awayTr);
  if (_hq) norm.home.quarters = _hq;
  if (_aq) norm.away.quarters = _aq;
  if (norm.home.score == null && _hq && Number.isFinite(_hq.q1)) norm.home.score = Object.values(_hq).reduce((a, b) => a + b, 0);
  if (norm.away.score == null && _aq && Number.isFinite(_aq.q1)) norm.away.score = Object.values(_aq).reduce((a, b) => a + b, 0);
  if (g.isStarted != null) norm.isStarted = kblTruthy(g.isStarted);
  if (g.isEnded != null) norm.isEnded = kblTruthy(g.isEnded);
  if (norm.isEnded) norm.status = "result";
  else if (norm.isStarted) norm.status = "playing";
  norm.liveClock = detail.__bbLiveClock || null;
  return norm;
}
function kblGameToEspnCompetition(g) {
  if (!g) return null;
  const played = kblGameIsPlayed(g) || String(g.status || "").toLowerCase() === "result";
  const live = !played && (kblGameIsLive(g) || String(g.status || "").toLowerCase() === "playing");
  const _lc = live && g.liveClock ? g.liveClock : null;
  const _lcText = _lc ? Math.max(0, Math.floor(_lc.m)) + ":" + String(Math.max(0, Math.floor(_lc.s))).padStart(2, "0") : "";
  const clock = _lcText;
  const half = false;
  const period = 0;
  const home = g.home || {};
  const away = g.away || {};
  const homeScore = home.score;
  const awayScore = away.score;
  const homeLs = euroleagueQuartersToLinescores(home);
  const awayLs = euroleagueQuartersToLinescores(away);
  return {
    id: String(g.id || g.gmkey || ""),
    status: {
      displayClock: half ? "HALF" : clock,
      period: period || (played ? 4 : live ? Math.max(homeLs.length, awayLs.length) : 0),  
      type: {
        completed: !!played,
        state: played ? "post" : live ? "in" : "pre",
        name: played ? "STATUS_FINAL" : live ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED",
        description: played ? "Final" : live ? "In Progress" : "Scheduled",
        shortDetail: played ? "FINAL" : live ? clock : "Sched",
      },
    },
    competitors: [
      {
        homeAway: "home",
        id: String(home.code || ""),
        score: homeScore != null ? String(homeScore) : "0",
        team: {
          id: String(home.code || ""),
          displayName: home.name || "Home",
          shortDisplayName: home.name || "",
        },
        linescores: homeLs,
      },
      {
        homeAway: "away",
        id: String(away.code || ""),
        score: awayScore != null ? String(awayScore) : "0",
        team: {
          id: String(away.code || ""),
          displayName: away.name || "Away",
          shortDisplayName: away.name || "",
        },
        linescores: awayLs,
      },
    ],
  };
}
async function kblProxyGet(pathAndQuery, timeoutMs) {
  const url =
    KBL_API_BASE.replace(/\/+$/, "") +
    (String(pathAndQuery || "").startsWith("/") ? pathAndQuery : "/" + pathAndQuery);
  return proxyFetch(url, timeoutMs || 20000);
}
async function fetchKblTeams() {
  const cacheKey = "kbl:teams";
  if (_kblCache.has(cacheKey)) {
    const hit = _kblCache.get(cacheKey);
    if (hit && Date.now() - (hit.ts || 0) < 6 * 60 * 60 * 1000) return hit.teams || [];
  }
  try {
    const data = await kblProxyGet("/common/teamList", 20000);
    const rows = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
    const teams = rows
      .map((t) => {
        const code = String(t.teamCode || t.tcode || t.code || "");
        if (!code) return null;
        const nameEn = String(t.teamNameFullEn || t.teamNameEn || "").trim();
        const nameKo = String(t.teamNameFull || t.teamName || "").trim();
        return {
          code,
          name: nameEn || nameKo || code,
          nameEn: String(t.teamNameEn || "").trim(),
          nameFullEn: String(t.teamNameFullEn || "").trim(),
          nameFull: nameKo,
          nameKo: String(t.teamName || "").trim(),
        };
      })
      .filter(Boolean);
    _kblCache.set(cacheKey, { ts: Date.now(), teams });
    return teams;
  } catch (e) {
    logDebug("fetchKblTeams failed", e);
    return [];
  }
}
async function fetchKblTeamMap() {
  const teams = await fetchKblTeams();
  const map = new Map();
  (teams || []).forEach((t) => {
    if (t?.code) map.set(String(t.code), t);
  });
  return map;
}
async function fetchKblMatchList(fromDate, toDate, tcodeList, opts) {
  const from = String(fromDate || "").replace(/\D/g, "");
  const to = String(toDate || "").replace(/\D/g, "");
  const tcode = tcodeList == null || tcodeList === "" ? "all" : String(tcodeList);
  const grade = opts && opts.seasonGrade != null ? opts.seasonGrade : 1;
  const maxAgeMs =
    opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 15 * 60 * 1000;
  const cacheKey = "kbl:list:" + from + ":" + to + ":" + tcode + ":" + grade;
  if (_kblCache.has(cacheKey)) {
    const hit = _kblCache.get(cacheKey);
    if (hit && Date.now() - (hit.ts || 0) < maxAgeMs) return hit.games || [];
  }
  const qs =
    "/match/list?fromDate=" +
    encodeURIComponent(from) +
    "&toDate=" +
    encodeURIComponent(to) +
    "&tcodeList=" +
    encodeURIComponent(tcode) +
    "&seasonGrade=" +
    encodeURIComponent(String(grade));
  const data = await kblProxyGet(qs, 45000);
  const rows = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
  _kblCache.set(cacheKey, { ts: Date.now(), games: rows });
  return rows;
}
async function fetchKblTodayList(opts) {
  const maxAgeMs =
    opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 10000;
  const cacheKey = "kbl:today";
  if (_kblCache.has(cacheKey)) {
    const hit = _kblCache.get(cacheKey);
    if (hit && Date.now() - (hit.ts || 0) < maxAgeMs) return hit.games || [];
  }
  const data = await kblProxyGet("/match/list/today", 15000);
  const rows = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
  _kblCache.set(cacheKey, { ts: Date.now(), games: rows });
  return rows;
}
async function fetchKblMatchDetail(gmkey, opts) {
  const id = String(gmkey || "");
  if (!id) return null;
  const maxAgeMs =
    opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 60 * 1000;
  const cacheKey = "kbl:detail:" + id;
  if (_kblCache.has(cacheKey)) {
    const hit = _kblCache.get(cacheKey);
    if (hit && Date.now() - (hit.ts || 0) < maxAgeMs) return hit.detail || null;
  }
  try {
    const data = await kblProxyGet("/match/" + encodeURIComponent(id), 20000);
    try {
      const _g = (data && data.game) || {};
      if (kblTruthy(_g.isStarted) && !kblTruthy(_g.isEnded)) {
        const tc = await kblProxyGet("/match/" + encodeURIComponent(id) + "/text-cast", 8000);
        const rows = Array.isArray(tc) ? tc : Array.isArray(tc && tc.data) ? tc.data : [];
        let last = null;
        rows.forEach((r) => { if (r && bbStrictFinite(r.m) && bbStrictFinite(r.s) && (!last || Number(r.n) >= Number(last.n))) last = r; });
        if (last && data && typeof data === "object") data.__bbLiveClock = { m: Number(last.m), s: Number(last.s), n: Number(last.n) };
      }
    } catch (_tcErr) { logDebug("fetchKblMatchDetail text-cast failed", { gmkey: id, error: String(_tcErr && _tcErr.message || _tcErr) }); }
    _kblCache.set(cacheKey, { ts: Date.now(), detail: data });
    return data;
  } catch (e) {
    logDebug("fetchKblMatchDetail failed", { gmkey: id, error: String(e && e.message || e) });
    return null;
  }
}
async function fetchKblTeamRecord(gmkey) {
  const id = String(gmkey || "");
  if (!id) return null;
  try {
    return await kblProxyGet("/match/" + encodeURIComponent(id) + "/team-record", 20000);
  } catch (e) {
    logDebug("fetchKblTeamRecord failed", e);
    return null;
  }
}
function kblIsDomesticRegular(g) {
  const cat = String(g?.seasonCategory || "").toUpperCase();
  if (cat === "R" || cat === "P" || cat === "PO" || cat === "PS") return true;
  if (cat === "EA" || cat === "EASL" || cat === "OM" || cat === "AS") return false;
  return false;
}
async function loadKblGamesForStats() {
  const teamMap = await fetchKblTeamMap();
  const now = new Date();
  const from = new Date(now.getTime());
  // Search three KBL season-years so short or split venue samples can reach the hidden five-game target.
  from.setFullYear(from.getFullYear() - 3);
  const to = new Date(now.getTime());
  to.setDate(to.getDate() + 7);
  const rows = await fetchKblMatchList(kblYmd(from), kblYmd(to), "all", {
    seasonGrade: 1,
    maxAgeMs: 15 * 60 * 1000,
  });
  const seen = new Set();
  const out = [];
  (rows || []).forEach((raw) => {
    if (!kblIsDomesticRegular(raw)) return;
    const n = kblNormalizeGame(raw, teamMap);
    if (!n || !n.id || seen.has(n.id)) return;
    /* This list comes from the official KBL match-list endpoint and has already
       passed kblIsDomesticRegular; persist that provenance separately from event IDs. */
    n.feedScopeVerified = true;
    n.feedScopeProvider = "kbl-official-domestic-regular";
    n.feedScopeKey = "kbl:domestic-regular";
    n.provider = "kbl";
    seen.add(n.id);
    out.push(n);
  });
  return out;
}
async function enrichKblGamesWithDetails(games, limit) {
  const list = (games || []).slice(0, Math.max(0, Number(limit) || 12));
  const results = [];
  const batchSize = 8;
  for (let i = 0; i < list.length; i += batchSize) {
    if (window.__abortSignal && window.__abortSignal.aborted) break;
    const batch = list.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(async (g) => {
      const alreadyHasPeriods = Array.isArray(g?.qm) && g.qm.length === 4 &&
        Array.isArray(g?.qo) && g.qo.length === 4;
      if (alreadyHasPeriods) return g;
      const detail = await fetchKblMatchDetail(g.id, { maxAgeMs: 30 * 60 * 1000 });
      if (!detail) return g;
      return kblApplyDetailScoreStatus(Object.assign({}, g), detail);
    }));
    results.push(...batchResults);
  }
  const byId = new Map(results.map((g) => [String(g.id), g]));
  return (games || []).map((g) => byId.get(String(g.id)) || g);
}
function buildKblTeamStats(teamCode, allGames, requiredVenue) {
  const tCode = String(teamCode || "");
  if (!tCode) return null;
  let _regUnverifiedCount = 0;
  const _allUnique = Array.from(new Map((allGames || []).filter((g) => g && (g.id || g.gmkey)).map((g) => [String(g.id || g.gmkey), g])).values());
  const played = _allUnique
    .filter((g) => kblGameIsPlayed(g) || String(g?.status || "").toLowerCase() === "result")
    .filter((g) => {
      const hc = String(g?.home?.code || "");
      const ac = String(g?.away?.code || "");
      return hc === tCode || ac === tCode;
    })
    .filter((g) =>
      typeof isGameOnOrAfter2022 === "function" ? isGameOnOrAfter2022(g?.date || g?.gameDate) : true,
    )
    .map((g) => {
      const hc = String(g?.home?.code || "");
      const isHome = hc === tCode;
      const me = isHome ? g.home : g.away;
      const opp = isHome ? g.away : g.home;
      const _msC = bbRegCore(me, me?.score), _osC = bbRegCore(opp, opp?.score);
      const ms = Number(me?.score), os = Number(opp?.score);
      const regulationVerified = _msC.ok === true && _osC.ok === true && Number.isInteger(_msC.v) && Number.isInteger(_osC.v);
      const regulationMs = regulationVerified ? _msC.v : null;
      const regulationOs = regulationVerified ? _osC.v : null;
      const h1m = regulationVerified ? bbQuarterH1(me) : null;
      const h1o = regulationVerified ? bbQuarterH1(opp) : null;
      const h2m = regulationVerified && Number.isInteger(h1m) && h1m > 0 && h1m <= regulationMs ? regulationMs - h1m : null;
      const h2o = regulationVerified && Number.isInteger(h1o) && h1o > 0 && h1o <= regulationOs ? regulationOs - h1o : null;
      const provider = (g.utid != null || g.srMatchId) ? "sportradar" : "kbl";
      const isKblScope = provider === "kbl" && (g.feedScopeVerified === true || (typeof kblIsDomesticRegular === "function" && kblIsDomesticRegular(g)));
      return {
        id: String(g.id || g.gmkey || ""),
        date: g.date || g.gameDate || "",
        venue: isHome ? "home" : "away",
        teamId: tCode,
        opponentId: String(opp?.code || ""),
        completed: true,
        provider,
        competitionId: String(bbH2HEventCompetitionId(g) || ""),
        competitionName: (bbH2HEventCompetitionId(g) ? "Sportradar competition " + String(g.utid || "") : "KBL domestic regular season (verified feed scope)"),
        seasonId: g.seasonId == null ? null : String(g.seasonId),
        seasonCategory: String(g.seasonCategory || "").toUpperCase(),
        feedScopeVerified: isKblScope,
        feedScopeProvider: isKblScope ? "kbl-official-domestic-regular" : "",
        feedScopeKey: isKblScope ? "kbl:domestic-regular" : "",
        ms, os, regulationMs, regulationOs, regulationVerified,
        overtime: regulationVerified ? (ms > regulationMs || os > regulationOs) : null,
        regUnverified: !regulationVerified,
        h1m, h1o, h2m, h2o,
        qm: bbQxQ4(me),
        qo: bbQxQ4(opp),
        venueName: g?.venue?.name || null,
        venueCity: null,
        venueState: null,
      };
    })
    .filter((g) => { if (g.regUnverified) _regUnverifiedCount++; return Number.isInteger(g.ms) && Number.isInteger(g.os) && g.ms > 0 && g.os > 0 && g.ms <= 250 && g.os <= 250; })
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  let unique = played;
  try {
    let _asOf =
      (typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null)) || "";
    if (!_asOf && typeof getCurrentFixtureMeta === "function") {
      const _fm = getCurrentFixtureMeta();
      _asOf = (_fm && (_fm.eventDate || _fm.predictionDate || _fm.asOf || _fm.date)) || "";
    }
    if (_asOf && typeof filterEventsAsOf === "function") {
      unique = filterEventsAsOf(unique, _asOf);
    }
  } catch (_eAsOf) {}
  const strictFiltered = requiredVenue ? unique.filter((g) => g.venue === requiredVenue) : unique;
  const venueReliable = strictFiltered.filter(g => g.neutral !== true).length >= 5;
  const _h1Ok = (g) => g.regulationVerified === true && Number.isInteger(g.h1m) && Number.isInteger(g.h1o) &&
    g.h1m > 0 && g.h1o > 0 && g.h1m <= g.regulationMs && g.h1o <= g.regulationOs;
  const _activeLeagueKey = String(document.getElementById("leagueSelect")?.value || "");
  const _regulationPeriods = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(_activeLeagueKey) : null;
  const _needsFourQuarters = _regulationPeriods === 4;
  const _qOk = (g) => !!g && g.regulationVerified === true && Number.isInteger(g.regulationMs) && Number.isInteger(g.regulationOs) &&
    Array.isArray(g.qm) && g.qm.length === 4 && Array.isArray(g.qo) && g.qo.length === 4 &&
    g.qm.every((v) => Number.isInteger(v) && v >= 0) && g.qo.every((v) => Number.isInteger(v) && v >= 0) &&
    g.qm.reduce((a, v) => a + v, 0) === g.regulationMs && g.qo.reduce((a, v) => a + v, 0) === g.regulationOs;
  const eligiblePool = requiredVenue ? strictFiltered : unique;
  const chosen5 = eligiblePool.filter((g) => Number.isInteger(g.ms) && Number.isInteger(g.os) && g.ms > 0 && g.os > 0).slice(0, 5);
  const h1Chosen5 = eligiblePool.filter(_h1Ok).slice(0, 5);
  const chosen = chosen5.slice(0, 5);
  const h1Chosen = h1Chosen5.slice(0, 5);
  const qChosen = _needsFourQuarters ? eligiblePool.filter((g) => _qOk(g) && _h1Ok(g) &&
    g.h1m === g.qm[0] + g.qm[1] && g.h1o === g.qo[0] + g.qo[1]).slice(0, 5) : [];
  if (chosen.length < 2) return null;
  const scored = [];
  const allowed = [];
  const scoredDates = [];
  const allowedDates = [];
  const h1Scored = [];
  const h1Allowed = [];
  const h1ScoredDates = [];
  const h1AllowedDates = [];
  const eventIds = [];
  const overallGameRows = [];
  const qSc = [[], [], [], []], qAl = [[], [], [], []];
  let qGames = 0;
  chosen.forEach((g) => {
    scored.push(Math.round(g.ms));
    allowed.push(Math.round(g.os));
    scoredDates.push(g.date || null);
    allowedDates.push(g.date || null);
    eventIds.push(g.id || null);
    overallGameRows.push({
      eventId: String(g.id || ""), date: g.date || null,
      competitionId: g.competitionId || null, competitionName: g.competitionName || "", seasonId: g.seasonId || null,
      seasonCategory: g.seasonCategory || "", feedScopeProvider: g.feedScopeProvider || "", feedScopeKey: g.feedScopeKey || "", feedScopeVerified: g.feedScopeVerified === true,
      teamId: g.teamId || "", opponentId: g.opponentId || "", completed: g.completed === true, provider: g.provider || "",
      myFT: Math.round(g.ms), oppFT: Math.round(g.os), regulationScore: g.regulationVerified ? Math.round(g.regulationMs) : null, opponentRegulationScore: g.regulationVerified ? Math.round(g.regulationOs) : null, regulationScoreVerified: g.regulationVerified === true, overtime: typeof g.overtime === "boolean" ? g.overtime : null, venue: g.venue || null,
      h1: _h1Ok(g) ? g.h1m : null, oh1: _h1Ok(g) ? g.h1o : null,
      h2: Number.isInteger(g.h2m) ? g.h2m : null, oh2: Number.isInteger(g.h2o) ? g.h2o : null,
      q1: _qOk(g) ? g.qm[0] : null, q2: _qOk(g) ? g.qm[1] : null,
      q3: _qOk(g) ? g.qm[2] : null, q4: _qOk(g) ? g.qm[3] : null,
      oppQ1: _qOk(g) ? g.qo[0] : null, oppQ2: _qOk(g) ? g.qo[1] : null,
      oppQ3: _qOk(g) ? g.qo[2] : null, oppQ4: _qOk(g) ? g.qo[3] : null,
    });
  });
  const h1GameRows = h1Chosen.map((g) => ({
    eventId: String(g.id || ""), date: g.date || null, competitionId: g.competitionId || null,
    competitionName: g.competitionName || "", seasonId: g.seasonId || null, seasonCategory: g.seasonCategory || "",
    feedScopeProvider: g.feedScopeProvider || "", feedScopeKey: g.feedScopeKey || "", feedScopeVerified: g.feedScopeVerified === true,
    teamId: g.teamId || "", opponentId: g.opponentId || "", completed: g.completed === true, provider: g.provider || "",
    myFT: Math.round(g.ms), oppFT: Math.round(g.os), regulationScore: g.regulationVerified ? Math.round(g.regulationMs) : null, opponentRegulationScore: g.regulationVerified ? Math.round(g.regulationOs) : null,
    regulationScoreVerified: g.regulationVerified === true, overtime: typeof g.overtime === "boolean" ? g.overtime : null,
    h1: Math.round(g.h1m), oh1: Math.round(g.h1o), h2: Number.isInteger(g.h2m) ? g.h2m : null, oh2: Number.isInteger(g.h2o) ? g.h2o : null
  }));
  if (h1Chosen.length >= 5) h1Chosen.forEach((g) => {
    h1Scored.push(Math.round(g.h1m)); h1Allowed.push(Math.round(g.h1o));
    h1ScoredDates.push(g.date || null); h1AllowedDates.push(g.date || null);
  });
  qChosen.forEach((g) => { for (let _qi = 0; _qi < 4; _qi++) { qSc[_qi].push(Math.round(g.qm[_qi])); qAl[_qi].push(Math.round(g.qo[_qi])); } qGames++; });
  // Keep a separate hidden five-game pool; the existing Last-5-only input is used throughout.
  const scored5 = chosen5.map((g) => Math.round(g.ms));
  const allowed5 = chosen5.map((g) => Math.round(g.os));
  const scoredDates5 = chosen5.map((g) => g.date || null);
  const allowedDates5 = chosen5.map((g) => g.date || null);
  const eventIds5 = chosen5.map((g) => g.id || null);
  const overallGameRows5 = chosen5.map((g) => ({ eventId:String(g.id || ""), date:g.date || null, venue:g.venue || null,
    competitionId:g.competitionId || null, competitionName:g.competitionName || "", seasonId:g.seasonId || null, seasonCategory:g.seasonCategory || "",
    feedScopeProvider:g.feedScopeProvider || "", feedScopeKey:g.feedScopeKey || "", feedScopeVerified:g.feedScopeVerified === true,
    teamId:g.teamId || tCode, opponentId:g.opponentId || null, completed:g.completed === true, provider:g.provider || "kbl",
    myFT:Math.round(g.ms), oppFT:Math.round(g.os), regulationScore:g.regulationVerified ? Math.round(g.regulationMs) : null, opponentRegulationScore:g.regulationVerified ? Math.round(g.regulationOs) : null,
    regulationScoreVerified:g.regulationVerified === true, overtime:typeof g.overtime === "boolean" ? g.overtime : null,
    h1:_h1Ok(g) ? g.h1m : null, oh1:_h1Ok(g) ? g.h1o : null, h2:Number.isInteger(g.h2m) ? g.h2m : null, oh2:Number.isInteger(g.h2o) ? g.h2o : null,
    q1:_qOk(g) ? g.qm[0] : null, q2:_qOk(g) ? g.qm[1] : null,
    q3:_qOk(g) ? g.qm[2] : null, q4:_qOk(g) ? g.qm[3] : null,
    oppQ1:_qOk(g) ? g.qo[0] : null, oppQ2:_qOk(g) ? g.qo[1] : null,
    oppQ3:_qOk(g) ? g.qo[2] : null, oppQ4:_qOk(g) ? g.qo[3] : null }));
  const h1Scored5 = h1Chosen5.map((g) => Math.round(g.h1m));
  const h1Allowed5 = h1Chosen5.map((g) => Math.round(g.h1o));
  const h1ScoredDates5 = h1Chosen5.map((g) => g.date || null);
  const h1AllowedDates5 = h1Chosen5.map((g) => g.date || null);
  const h1GameRows5 = h1Chosen5.map((g) => ({ eventId: String(g.id || ""), date: g.date || null, h1: Math.round(g.h1m), oh1: Math.round(g.h1o), h2: Number.isInteger(g.h2m) ? g.h2m : null, oh2: Number.isInteger(g.h2o) ? g.h2o : null, competitionId: g.competitionId || null, seasonCategory: g.seasonCategory || "", feedScopeProvider: g.feedScopeProvider || "", feedScopeKey: g.feedScopeKey || "", feedScopeVerified: g.feedScopeVerified === true, teamId:g.teamId || tCode, opponentId:g.opponentId || null, completed:g.completed === true, provider: g.provider || "" }));
  return {
    scored: scored.slice(0, 5),
    allowed: allowed.slice(0, 5),
    scored5: scored.slice(0, 5),
    allowed5: allowed.slice(0, 5),
    scored5: scored5, allowed5: allowed5,
    scoredDates5: scoredDates5, allowedDates5: allowedDates5,
    ftScoredDates5: scoredDates5, ftAllowedDates5: allowedDates5,
    overallGameRows5: overallGameRows5, eventIds5: eventIds5,
    h1Scored5: h1Scored5, h1Allowed5: h1Allowed5,
    h1ScoredDates5: h1ScoredDates5, h1AllowedDates5: h1AllowedDates5, h1GameRows5: h1GameRows5,
    h1Scored: h1Scored.slice(0, 5),
    h1Allowed: h1Allowed.slice(0, 5),
    h1GameRows: h1GameRows,
    h1GamesFound: h1Chosen.length,
    eventIds: eventIds.slice(0, 5),
    overallGameRows: overallGameRows,
    inputIntegrity: {
      ok: overallGameRows.length === scored.length && scored.length === allowed.length && overallGameRows.length >= 5,
      overallAligned: overallGameRows.length === scored.length && scored.length === allowed.length,
      completeOverall: overallGameRows.length,
      overallGameRows: overallGameRows,
      h1Aligned: h1Scored.length === h1Allowed.length && (h1Scored.length === 0 || h1Scored.length === h1GameRows.length),
      h1GameRows: h1GameRows,
      h1GameRows5: h1GameRows5,
      completeH1: h1Chosen.length,
      completeQuarterGames: qGames,
    },
    scoredDates: scoredDates.slice(0, 5),
    ftScoredDates: scoredDates.slice(0, 5),
    allowedDates: allowedDates.slice(0, 5),
    ftAllowedDates: allowedDates.slice(0, 5),
    h1ScoredDates: h1ScoredDates.slice(0, 5),
    h1AllowedDates: h1AllowedDates.slice(0, 5),
    qScored: qSc.map((a) => a.slice(0, 5)),  
    qAllowed: qAl.map((a) => a.slice(0, 5)),
    qGames,
    ftGames: scored.length,
    regUnverified: _regUnverifiedCount,  
    ortg5: [],
    drtg5: [],
    pace5: [],
    venueReliable,
  };
}
function buildKblH2H(teamACode, teamBCode, allGames, league) {
  const tA = String(teamACode || "");
  const tB = String(teamBCode || "");
  if (!tA || !tB) return [];
  const _kblFeedIds = ["kbl:domestic-regular"];
  const _kblSelectedIds = bbH2HSelectedCompetitionIds(league || "korea_kbl", null, _kblFeedIds);
  const _kblOut = (allGames || [])
    .filter((g) => !bbH2HHasInvalidSettlementStatus(g) && (kblGameIsPlayed(g) || String(g?.status || "").toLowerCase() === "result"))
    .filter((g) => {
      const codes = new Set([String(g?.home?.code || ""), String(g?.away?.code || "")]);
      return codes.has(tA) && codes.has(tB);
    })
    .filter((g) =>
      typeof isGameOnOrAfter2022 === "function" ? isGameOnOrAfter2022(g?.date || g?.gameDate) : true,
    )
    .map((g) => {
      const hc = String(g?.home?.code || "");
      const homeIsA = hc === tA;
      const sideA = homeIsA ? g.home : g.away;
      const sideB = homeIsA ? g.away : g.home;
      const _kblActualId = bbH2HEventCompetitionId(g);
      const _kblScopeVerified = !_kblActualId && String(g.provider || "").toLowerCase() === "kbl" && g.feedScopeVerified === true &&
        g.feedScopeProvider === "kbl-official-domestic-regular" && g.feedScopeKey === "kbl:domestic-regular" &&
        ["R", "P", "PO", "PS"].includes(String(g.seasonCategory || "").toUpperCase());
      const _kblRegA = bbH2HRegScore(sideA, Number(sideA?.score));
      const _kblRegB = bbH2HRegScore(sideB, Number(sideB?.score));
      return {
        id: String(g.id || ""), eventId: String(g.id || ""),
        competition: "korea_kbl", league: "korea_kbl",
        competitionName: "korea_kbl",
        competitionClass: "domestic",
        competitionId: _kblActualId,
        competitionScoped: _kblActualId ? bbH2HVerifyEventCompetition(_kblActualId, _kblSelectedIds).verified : _kblScopeVerified,
        provider: "kbl", seasonCategory: String(g.seasonCategory || "").toUpperCase(),
        feedScopeVerified: _kblScopeVerified, feedScopeProvider: _kblScopeVerified ? "kbl-official-domestic-regular" : "",
        feedScopeKey: _kblScopeVerified ? "kbl:domestic-regular" : "",
        date: g.date || g.gameDate || "",
        teamAId: tA,
        teamBId: tB,
        scoreA: Number(sideA?.score), scoreB: Number(sideB?.score),
        regulationScoreA: Number.isInteger(_kblRegA.v) ? _kblRegA.v : null,
        regulationScoreB: Number.isInteger(_kblRegB.v) ? _kblRegB.v : null,
        regulationScoreVerified: _kblRegA.verified === true && _kblRegB.verified === true,
        overtime: _kblRegA.verified === true && _kblRegB.verified === true ? (Number(sideA?.score) > _kblRegA.v || Number(sideB?.score) > _kblRegB.v) : null,
        h1A: _kblRegA.verified && _kblRegB.verified ? (bbQuarterH1(sideA) ?? NaN) : NaN,
        h1B: _kblRegA.verified && _kblRegB.verified ? (bbQuarterH1(sideB) ?? NaN) : NaN,
        qA: _kblRegA.verified && _kblRegB.verified ? bbQuartersOf(sideA) : null,
        qB: _kblRegA.verified && _kblRegB.verified ? bbQuartersOf(sideB) : null,
      };
    })
    .filter((g) => Number.isFinite(g.scoreA) && Number.isFinite(g.scoreB) && g.scoreA > 0 && g.scoreB > 0 &&
      (bbH2HVerifyEventCompetition(g.competitionId, _kblSelectedIds).verified || g.feedScopeVerified === true))
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  return bbH2HAttachSelectedIds(_kblOut, _kblSelectedIds);
}
function resolveKblTeamCode(nameOrCode, clubs, allGames) {
  const raw = String(nameOrCode || "").trim(); if (!raw) return null;
  const upper = raw.toUpperCase();
  const norm = raw.toLowerCase().replace(/[^a-z0-9\uac00-\ud7a3]/g, "");
  const entries = new Map();
  const add = (code, names) => {
    if (!code) return;
    const k = String(code); if (!entries.has(k)) entries.set(k, new Set());
    (names || []).filter(Boolean).forEach((n) => entries.get(k).add(String(n)));
  };
  (clubs || []).forEach((c) => add(c.code, [c.code, c.name, c.nameEn, c.nameFullEn, c.nameFull, c.nameKo]));
  (allGames || []).forEach((g) => [g.home, g.away].forEach((t) => { if (t) add(t.code, [t.code, t.name, t.shortName]); }));
  const exactCode = Array.from(entries.keys()).filter((code) => code.toUpperCase() === upper);
  if (exactCode.length === 1) return exactCode[0];
  const exact = Array.from(entries.entries()).filter(([,names]) => Array.from(names).some((v) => {
    const vn = v.toLowerCase().replace(/[^a-z0-9\uac00-\ud7a3]/g, "");
    return vn && vn === norm;
  })).map(([code]) => code);
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return null;
  const ranked = Array.from(entries.entries()).map(([code,names]) => ({code, score: Math.max(0, ...Array.from(names).map((v) => (typeof bbSportyNameScore2 === "function" && typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(raw, v)) ? bbSportyNameScore2(raw, v) : 0))})).sort((a,b) => b.score-a.score);
  return ranked.length && ranked[0].score >= 0.92 && (!ranked[1] || ranked[0].score-ranked[1].score >= 0.12) ? ranked[0].code : null;
}
async function findKblGameByEventId(eventId, opts) {
  const eid = String(eventId || "");
  if (!eid) return null;
  const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 10000;
  const _rdTodayP = fetchKblTodayList({ maxAgeMs }).then((v) => ({ v }), (e) => ({ e }));
  const teamMap = await fetchKblTeamMap();
  const _rdToday = await _rdTodayP;
  try {
    if (_rdToday.e) throw _rdToday.e;
    const today = _rdToday.v;
    const hit = (today || []).find((g) => String(g?.gmkey || "") === eid);
    if (hit) {
      let norm = kblNormalizeGame(hit, teamMap);
      if (kblGameIsLive(hit) || kblGameIsPlayed(hit)) {
        const detail = await fetchKblMatchDetail(eid, { maxAgeMs });
        if (detail) norm = kblApplyDetailScoreStatus(norm, detail);
      }
      return norm;
    }
  } catch (_e) {}
  const _rdDetailP = fetchKblMatchDetail(eid, { maxAgeMs });
  try {
    const now = new Date();
    const from = new Date(now.getTime());
    from.setDate(from.getDate() - 20);
    const to = new Date(now.getTime());
    to.setDate(to.getDate() + 20);
    const rows = await fetchKblMatchList(kblYmd(from), kblYmd(to), "all", {
      seasonGrade: 1,
      maxAgeMs,
    });
    const hit = (rows || []).find((g) => String(g?.gmkey || "") === eid);
    if (hit) {
      let norm = kblNormalizeGame(hit, teamMap);
      const detail = await _rdDetailP;
      if (detail) norm = kblApplyDetailScoreStatus(norm, detail);
      return norm;
    }
  } catch (_e2) {}
  try {
    const detail = await _rdDetailP;
    if (detail && detail.game) {
      let norm = kblNormalizeGame(detail.game, teamMap);
      return kblApplyDetailScoreStatus(norm, detail);
    }
  } catch (_e3) {}
  return null;
}
async function fetchKblCompetitionForEvent(league, eventId) {
  const g = await findKblGameByEventId(eventId, { maxAgeMs: 10000 });
  return kblGameToEspnCompetition(g);
}
async function pollKblLiveForLeague(league, eventIds, signal) {
  if (!eventIds || !eventIds.size) return false;
  let didChange = false;
  const _rdTodayP = fetchKblTodayList({ maxAgeMs: 8000 }).catch(() => []);
  const teamMap = await fetchKblTeamMap();
  let todayRows = await _rdTodayP;
  const todayById = new Map((todayRows || []).map((g) => [String(g?.gmkey || ""), g]));
  for (const eid of eventIds) {
    if (signal && signal.aborted) break;
    let raw = todayById.get(String(eid)) || null;
    let norm = raw ? kblNormalizeGame(raw, teamMap) : null;
    if (!norm) {
      norm = await findKblGameByEventId(eid, { maxAgeMs: 8000 });
    }   else if (kblGameIsLive(raw) || kblGameIsPlayed(raw)) {
      const detail = await fetchKblMatchDetail(eid, { maxAgeMs: 8000 });
      if (detail) norm = kblApplyDetailScoreStatus(norm, detail);
    }
    if (!norm) continue;
    const comp = kblGameToEspnCompetition(norm);
    if (!comp) continue;
    const completed = !!comp.status?.type?.completed;
    if (completed) {
      g_liveGameStatus.delete(String(eid));
      didChange = true;
      if (typeof settlePendingPicksFromCompetition === "function") {
        if (settlePendingPicksFromCompetition(eid, comp, true)) didChange = true;
      }
      continue;
    }
    const _liveMeta = isEspnCompetitionLive(comp.status);
    bbLiveRemember(eid, comp);  
    if (_liveMeta.live) {
      const period = Number(comp.status?.period || 0);
      const clock = _liveMeta.half ? "HALF" : String(comp.status?.displayClock || "");
      const statusName = String(comp.status?.type?.name || "");
      const competitors = comp.competitors || [];
      const homeC = competitors.find((c) => c.homeAway === "home");
      const awayC = competitors.find((c) => c.homeAway === "away");
      const homeScore = homeC ? parseFloat(homeC.score) || 0 : null;
      const awayScore = awayC ? parseFloat(awayC.score) || 0 : null;
      const existing = g_liveGameStatus.get(String(eid));
      if (!existing || existing.period !== period || existing.clock !== clock) {
        g_liveGameStatus.set(String(eid), {
          period,
          clock,
          statusName,
          league,
          capturedAt: Date.now(),
          clockFrozen: false,
          clockSource: "last-play",  
          homeScore,
          awayScore,
          _expiredAt: existing?._expiredAt ?? null,
        });
        didChange = true;
      }   else {
        if (homeScore !== null && (existing.homeScore !== homeScore || existing.awayScore !== awayScore)) {
          existing.homeScore = homeScore;
          existing.awayScore = awayScore;
          didChange = true;
        }
        if (!existing.clockFrozen && clock !== "HALF" && existing.clockSource !== "last-play") {
          existing.clockFrozen = true;
          didChange = true;
        }
      }
      if (
        typeof settlePendingPicksFromCompetition === "function" &&
        (_liveMeta.half || Number(period || 0) >= 1)
      ) {
        if (settlePendingPicksFromCompetition(eid, comp, false)) didChange = true;
      }
    }   else if (String(comp.status?.type?.state || "") === "pre") {
      if (g_liveGameStatus.has(String(eid))) {
        g_liveGameStatus.delete(String(eid));
        didChange = true;
      }
    }
  }
  return didChange;
}
async function loadFixturesKbl(league, offset, myToken, absoluteDateKey) {
  const sel = document.getElementById("fixtureSelect");
  const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
  try {
    if (myToken !== _fixtureLoadToken) return;
    const teamMap = await fetchKblTeamMap();
    if (myToken !== _fixtureLoadToken) return;
    let rows = [];
    const todayKey = getLocalDateKey(0);
    if (targetLocalKey === todayKey) {
      try {
        rows = await fetchKblTodayList({ maxAgeMs: 60 * 1000 });
      } catch (_eToday) {
        rows = [];
      }
    }
    {
      let _rangeRows = [];
      const y = Number(String(targetLocalKey).slice(0, 4));
      const m = Number(String(targetLocalKey).slice(4, 6));
      const d = Number(String(targetLocalKey).slice(6, 8));
      const center = new Date(y, m - 1, d, 12, 0, 0, 0);
      const from = new Date(center.getTime());
      from.setDate(from.getDate() - 1);
      const to = new Date(center.getTime());
      to.setDate(to.getDate() + 1);
      try {
        _rangeRows = await fetchKblMatchList(kblYmd(from), kblYmd(to), "all", {
          seasonGrade: 1,
          maxAgeMs: 60 * 1000,
        });
      } catch (_eRange) {
        if (!rows.length) throw _eRange;
        _rangeRows = [];
      }
      rows = Array.isArray(rows) ? rows.slice() : [];  
      const _seenK = new Set(rows.map((r) => String(r?.gmkey || r?.gmKey || "")).filter(Boolean));
      (_rangeRows || []).forEach((r) => {
        const k = String(r?.gmkey || r?.gmKey || "");
        if (k && _seenK.has(k)) return;
        if (k) _seenK.add(k);
        rows.push(r);
      });
    }
    if (myToken !== _fixtureLoadToken) return;
    const events = (rows || [])
      .map((raw) => kblNormalizeGame(raw, teamMap))
      .filter((g) => {
        if (!g?.date || !bbIsFutureFixtureDate(g.date)) return false;
        if (!kblGameIsUpcoming(g) || kblGameIsLive(g)) return false;
        if (typeof kblIsDomesticRegular !== "function" || !kblIsDomesticRegular(g)) return false;
        if (getLocalDateKeyFromISO(g.date) !== targetLocalKey) return false;
        return !!(g.home && g.away);
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    if (!events.length) {
      sel.innerHTML = '<option value="">No upcoming matches</option>';
      return;
    }
    sel.innerHTML = '<option value="">— Select match —</option>';
    events.forEach((g) => {
      const homeName = g.home?.name || "Home";
      const awayName = g.away?.name || "Away";
      const homeId = String(g.home?.code || "");
      const awayId = String(g.away?.code || "");
      const tipoff = formatFixtureTime(g.date);
      const opt = document.createElement("option");
      opt.value = String(g.id || g.gmkey || "");
      opt.textContent = tipoff + " — " + homeName + " vs " + awayName;
      opt.dataset.home = homeName;
      opt.dataset.away = awayName;
      opt.dataset.homeId = homeId;
      opt.dataset.awayId = awayId;
      opt.dataset.eventDate = g.date || "";
      opt.dataset.eventTimestamp = "";
      opt.dataset.venueCity = "";
      opt.dataset.venueState = "";
      opt.dataset.source = "korea_kbl";
      opt.dataset.sourceProvider = "kbl-official-domestic-regular";
      opt.dataset.competitionId = "kbl:domestic-regular";
      opt.dataset.seasonCategory = String(g.seasonCategory || "").toUpperCase();
      sel.appendChild(opt);
    });
  } catch (e) {
    if (myToken !== _fixtureLoadToken) return;
    logDebug("loadFixturesKbl failed", e);
    sel.innerHTML = '<option value="">Unable to load matches</option>';
  }
}
async function fetchKblCore(league, teamAName, teamBName) {
  if (typeof window.__espnCoreFetchGen !== "number") window.__espnCoreFetchGen = 0;
  const _fetchGen = ++window.__espnCoreFetchGen;
  const _fetchLeague = String(league || "");
  const _nameA = String(teamAName || "").trim();
  const _nameB = String(teamBName || "").trim();
  const _stillValid = function (idA, idB) {
    if (window.__espnCoreFetchGen !== _fetchGen) return false;
    if (window.__abortSignal && window.__abortSignal.aborted) return false;
    const curLeague =
      (document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value) ||
      _fetchLeague;
    if (String(curLeague) !== _fetchLeague) return false;
    const curA = String(
      (document.getElementById("teamAName") && document.getElementById("teamAName").value) || "",
    ).trim();
    const curB = String(
      (document.getElementById("teamBName") && document.getElementById("teamBName").value) || "",
    ).trim();
    if (curA && _nameA && curA !== _nameA) return false;
    if (curB && _nameB && curB !== _nameB) return false;
    if (idA != null && selectedTeamIds && selectedTeamIds.A != null && String(selectedTeamIds.A) !== String(idA))
      return false;
    if (idB != null && selectedTeamIds && selectedTeamIds.B != null && String(selectedTeamIds.B) !== String(idB))
      return false;
    return true;
  };
  try {
    if (!_nameA || !_nameB) throw new Error("Enter both team names before fetching.");
    setStatusHTML('<span class="spinner"></span>Loading KBL schedule feeds...', "loading");
    const [allGames0, clubs] = await Promise.all([loadKblGamesForStats(), fetchKblTeams()]);
    try { bbQxIngestRows(allGames0, league, "kbl"); } catch (_qx) {}  
    let teamAId = selectedTeamIds.A || resolveKblTeamCode(_nameA, clubs, allGames0);
    let teamBId = selectedTeamIds.B || resolveKblTeamCode(_nameB, clubs, allGames0);
    teamAId = teamAId ? String(teamAId) : null;
    teamBId = teamBId ? String(teamBId) : null;
    if (!teamAId) throw new Error('Can\'t find "' + _nameA + '" in KBL clubs/games.');
    if (!teamBId) throw new Error('Can\'t find "' + _nameB + '" in KBL clubs/games.');
    if (String(teamAId) === String(teamBId))
      throw new Error("Team A and Team B cannot be the same team.");
    selectedTeamIds.A = String(teamAId);
    selectedTeamIds.B = String(teamBId);
    setStatusHTML('<span class="spinner"></span>Building recent games for last-five form from KBL match list...', "loading");
    const teamGames = (allGames0 || [])
      .filter((g) => {
        const hc = String(g?.home?.code || "");
        const ac = String(g?.away?.code || "");
        return (
          (hc === String(teamAId) || ac === String(teamAId) || hc === String(teamBId) || ac === String(teamBId)) &&
          (kblGameIsPlayed(g) || String(g?.status || "").toLowerCase() === "result")
        );
      })
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      .slice(0, 50);
    const _kblH2hIds = new Set(teamGames.map((g) => String(g.id)));
    (allGames0 || [])
      .filter((g) => {
        const codes = new Set([String(g?.home?.code || ""), String(g?.away?.code || "")]);
        return codes.has(String(teamAId)) && codes.has(String(teamBId)) &&
          (kblGameIsPlayed(g) || String(g?.status || "").toLowerCase() === "result");
      })
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      .slice(0, 5)
      .forEach((g) => { if (!_kblH2hIds.has(String(g.id))) { _kblH2hIds.add(String(g.id)); teamGames.push(g); } });
    const enrichedSlice = await enrichKblGamesWithDetails(teamGames, teamGames.length);
    const enrichById = new Map(enrichedSlice.map((g) => [String(g.id), g]));
    const allGames = (allGames0 || []).map((g) => enrichById.get(String(g.id)) || g);
    const selectedFixture = getSelectedFixtureOption();
    const _fallbackVenueRole = (side, fallback) => {
      try { const role = typeof getFixtureSideRole === "function" ? getFixtureSideRole(side) : ""; if (role === "home" || role === "away") return role; } catch (_eVenueRole) {}
      return fallback;
    };
    const teamAVenue =
      selectedFixture && String(selectedFixture.dataset.homeId || "") === String(teamAId)
        ? "home"
        : selectedFixture && String(selectedFixture.dataset.awayId || "") === String(teamAId)
          ? "away"
          : _fallbackVenueRole("A", "home");
    const teamBVenue =
      selectedFixture && String(selectedFixture.dataset.homeId || "") === String(teamBId)
        ? "home"
        : selectedFixture && String(selectedFixture.dataset.awayId || "") === String(teamBId)
          ? "away"
          : _fallbackVenueRole("B", "away");
    const aStats = buildKblTeamStats(teamAId, allGames, null);
    const bStats = buildKblTeamStats(teamBId, allGames, null);
    const aVenueStats = teamAVenue ? buildKblTeamStats(teamAId, allGames, teamAVenue) : null;
    const bVenueStats = teamBVenue ? buildKblTeamStats(teamBId, allGames, teamBVenue) : null;
    const aHomeVenueStats = teamAVenue === "home" ? aVenueStats : buildKblTeamStats(teamAId, allGames, "home");
    const aAwayVenueStats = teamAVenue === "away" ? aVenueStats : buildKblTeamStats(teamAId, allGames, "away");
    const bHomeVenueStats = teamBVenue === "home" ? bVenueStats : buildKblTeamStats(teamBId, allGames, "home");
    const bAwayVenueStats = teamBVenue === "away" ? bVenueStats : buildKblTeamStats(teamBId, allGames, "away");
    if (aStats?.scored?.length) updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
    if (bStats?.scored?.length) updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
    if (aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
    if (bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
    if (aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
    if (bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
    if (!aStats && !bStats) throw new Error("No recent KBL schedule data found for these teams.");
    AppState.injuries.A = defaultInjuryMeta();
    AppState.injuries.B = defaultInjuryMeta();
    g_fetchMeta = defaultFetchMeta();
    hideInjuryBox("A");
    hideInjuryBox("B");
    clearSideFields("A");
    clearSideFields("B");
    clearH2HFields();
    const messages = [];
    if (!_stillValid(teamAId, teamBId)) {
      engineDebug("fetchKblCore: stale/aborted before DOM write — skipping", {
        gen: _fetchGen,
        current: window.__espnCoreFetchGen,
      });
      return;
    }
    function _fillSide(prefix, stats, venueStats, venue, name) {
      if (!(stats?.scored?.length > 0)) {
        messages.push(safeText(name) + ": no data ❌");
        return;
      }
      document.getElementById(prefix + "FTScored").value = stats.scored.slice(0, 5).join(",");
      if (stats.allowed?.length > 0)
        document.getElementById(prefix + "FTAllowed").value = stats.allowed.slice(0, 5).join(",");
      if (venueStats?.scored?.length > 0 && document.getElementById(prefix + "FTScoredHome")) {
        const venueSection = document.getElementById(prefix + "VenueSplitSection");
        if (venueSection) venueSection.style.display = "block";
        const showHome = prefix === "a";
        const showAway = prefix === "b";
        document.getElementById(prefix + "FTScoredHome").parentElement.style.display = showHome
          ? "block"
          : "none";
        document.getElementById(prefix + "FTAllowedHome").parentElement.style.display = showHome
          ? "block"
          : "none";
        document.getElementById(prefix + "FTScoredAway").parentElement.style.display = showAway
          ? "block"
          : "none";
        document.getElementById(prefix + "FTAllowedAway").parentElement.style.display = showAway
          ? "block"
          : "none";
        if (showHome) {
          document.getElementById(prefix + "FTScoredHome").value = venueStats.scored.slice(0, 5).join(",");
          if (venueStats.allowed?.length > 0)
            document.getElementById(prefix + "FTAllowedHome").value = venueStats.allowed.slice(0, 5).join(",");
        }   else if (showAway) {
          document.getElementById(prefix + "FTScoredAway").value = venueStats.scored.slice(0, 5).join(",");
          if (venueStats.allowed?.length > 0)
            document.getElementById(prefix + "FTAllowedAway").value = venueStats.allowed.slice(0, 5).join(",");
        }
      }
      if (stats.h1Scored?.length > 0)
        document.getElementById(prefix + "1HScored").value = stats.h1Scored.slice(0, 5).join(",");
      if (stats.h1Allowed?.length > 0)
        document.getElementById(prefix + "1HAllowed").value = stats.h1Allowed.slice(0, 5).join(",");
      const tag = document.getElementById(prefix === "a" ? "aAutoTag" : "bAutoTag");
      if (tag) tag.style.display = stats.scored.length >= 5 ? "inline" : "none";
      messages.push(safeText(name) + ": " + stats.scored.length + " games ✅");
    }
    _fillSide("a", aStats, aVenueStats, teamAVenue, teamAName);
    _fillSide("b", bStats, bVenueStats, teamBVenue, teamBName);
    fillVenueMarketInputs("a", aVenueStats, teamAVenue);
    fillVenueMarketInputs("b", bVenueStats, teamBVenue);
    g_fetchMeta.A = {
      ft: { source: "korea_kbl", venueReliable: !!aVenueStats?.venueReliable },
      h1: { source: "korea_kbl", venueReliable: !!aVenueStats?.venueReliable },
    };
    g_fetchMeta.B = {
      ft: { source: "korea_kbl", venueReliable: !!bVenueStats?.venueReliable },
      h1: { source: "korea_kbl", venueReliable: !!bVenueStats?.venueReliable },
    };
    setStatusHTML('<span class="spinner"></span>Scanning KBL H2H...', "loading");
    try { window.__bbAutoH2H = null; } catch (_rstH2) {}  
    let h2hGames = [];
    try {
      h2hGames = buildKblH2H(teamAId, teamBId, allGames, league);
    } catch (e) {
      logDebug("KBL H2H failed", e);
    }
    {
      const _h2hRes = bbApplyAutoH2HToBoxes(h2hGames, teamAId, {
        isTeamA: (id) => String(id) === String(teamAId),
        isStillValid: () => _stillValid(teamAId, teamBId)
      });
      if (_h2hRes.stale) return;
      messages.push(_h2hRes.message);
      h2hGames = _h2hRes.sameGames;
    }
    {
      const _kblEventDate = String(selectedFixture?.dataset?.eventDate || "");
      const _kblRest = (st) => {
        const lastMs = Date.parse(st?.scoredDates?.[0] || "");
        const eventMs = Date.parse(_kblEventDate);
        if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
        const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 86400000) - 1);
        return rawDays <= 14 ? rawDays : null;
      };
      const _kblVenuePack = (vst) => vst ? { ftScored5: vst.scored5 || vst.scored || [], ftAllowed5: vst.allowed5 || vst.allowed || [],
      h1Scored5: vst.h1Scored5 || vst.h1Scored || [], h1Allowed5: vst.h1Allowed5 || vst.h1Allowed || [],
      eventIds5: vst.eventIds5 || vst.eventIds || [], gameRows5: vst.overallGameRows5 || vst.overallGameRows || [],
      completeOverall5: (vst.scored5 || vst.scored || []).length } : null;
    const _kblSide = (st, vst, homeVst, awayVst) => ({
        inputIntegrity: st?.inputIntegrity || null,
        overall: st
          ? { ...st, ftScored5: st.scored5 || st.scored || [], ftAllowed5: st.allowed5 || st.allowed || [],
              ftScoredDates5: st.scoredDates || [], ftAllowedDates5: st.allowedDates || [],
              ftScored5: st.scored5 || st.scored5 || st.scored || [], ftAllowed5: st.allowed5 || st.allowed5 || st.allowed || [],
              ftScoredDates5: st.scoredDates5 || st.scoredDates || [], ftAllowedDates5: st.allowedDates5 || st.allowedDates || [],
              eventIds5: st.eventIds5 || st.eventIds || [], gameRows5: st.overallGameRows5 || st.overallGameRows || [],
              h1Scored5: st.h1Scored5 || st.h1Scored || [], h1Allowed5: st.h1Allowed5 || st.h1Allowed || [],
              h1ScoredDates5: st.h1ScoredDates5 || st.h1ScoredDates || [], h1AllowedDates5: st.h1AllowedDates5 || st.h1AllowedDates || [] }
          : null,
        roster: [],
        venue: vst
          ? { ...vst, ftScored5: (vst.scored5 || []).slice(0, 5), ftAllowed5: (vst.allowed5 || []).slice(0, 5),
              ftScoredDates5: (vst.scoredDates || []).slice(0, 5), ftAllowedDates5: (vst.allowedDates || []).slice(0, 5),
              ftScored5: vst.scored5 || vst.scored5 || [], ftAllowed5: vst.allowed5 || vst.allowed5 || [],
              ftScoredDates5: vst.scoredDates5 || vst.scoredDates || [], ftAllowedDates5: vst.allowedDates5 || vst.allowedDates || [],
              h1Scored5: vst.h1Scored5 || vst.h1Scored || [], h1Allowed5: vst.h1Allowed5 || vst.h1Allowed || [],
              h1ScoredDates5: vst.h1ScoredDates5 || vst.h1ScoredDates || [], h1AllowedDates5: vst.h1AllowedDates5 || vst.h1AllowedDates || [], venueDataAvailable: true,
              homeHistory5: _kblVenuePack(homeVst), awayHistory5: _kblVenuePack(awayVst) }
          : { homeHistory5: _kblVenuePack(homeVst), awayHistory5: _kblVenuePack(awayVst) },
        ortg5: [], drtg5: [], pace5: [],
        lastGameDate: st?.scoredDates?.[0] || "",
        restDays: _kblRest(st),
      });
      AppState.context.data = {
        league,
        eventDate: _kblEventDate,
        A: _kblSide(aStats, aVenueStats, aHomeVenueStats, aAwayVenueStats),
        B: _kblSide(bStats, bVenueStats, bHomeVenueStats, bAwayVenueStats),
        h2hGames: Array.isArray(h2hGames) ? h2hGames.slice(0, 5) : [],
      };
    }
    try {
      const latestA = (aStats?.eventIds || []).find(Boolean);
      if (latestA) {
        const rec = await fetchKblTeamRecord(latestA);
        if (Array.isArray(rec)) {
          const mine = rec.find((r) => String(r?.tcode || "") === String(teamAId));
          const pace = Number(mine?.records?.pace);
          if (Number.isFinite(pace) && pace > 0 && typeof engineDebug === "function") {
            engineDebug("kbl pace sample", { team: teamAId, gmkey: latestA, pace });
          }
        }
      }
    } catch (_ePace) {}
    if (!_stillValid(teamAId, teamBId)) return;
    if (typeof updateCardExtraLabels === "function") updateCardExtraLabels();
    if (typeof applyAvailabilityLayer === "function") applyAvailabilityLayer();
    if (typeof renderQualityPaceCard === "function") renderQualityPaceCard();
    const fetchAuditIssues = typeof buildFetchAuditIssues === "function"
      ? buildFetchAuditIssues({
          league,
          teamAName,
          teamBName,
          aStats,
          bStats,
          h2hGames,
        })
      : [];
    setFetchAuditIssues(fetchAuditIssues);
    const aGameCount = Math.min(aStats?.scored?.length || 0, aStats?.allowed?.length || 0);
    const bGameCount = Math.min(bStats?.scored?.length || 0, bStats?.allowed?.length || 0);
    const allGood = aGameCount >= 5 && bGameCount >= 5;
    if (allGood) {
      g_lastFetchedTeams.A = normalizeTeamName(teamAName);
      g_lastFetchedTeams.B = normalizeTeamName(teamBName);
      updateSectionLocks();
    }   else {
      const missingMsg = "⚠️ " + safeText(teamAName) + " " + aGameCount + " · " + safeText(teamBName) + " " + bGameCount + " games";  
      if (!fetchAuditIssues.includes(missingMsg)) fetchAuditIssues.push(missingMsg);
      setFetchAuditIssues(fetchAuditIssues);
      if (!messages.includes(missingMsg)) messages.push(missingMsg);
    }
    const compactFetchStatus = buildCompactFetchStatus(messages, fetchAuditIssues);
    const statusClass = bbFetchStatusClass(allGood, messages, fetchAuditIssues);
    setStatusHTML(
      compactFetchStatus ? '<div style="font-weight:bold;">' + compactFetchStatus + "</div>" : "",
      statusClass,
    );
    try { bbQxSetDirect("A", teamAId, aStats, aVenueStats, teamAVenue); bbQxSetDirect("B", teamBId, bStats, bVenueStats, teamBVenue); } catch (_qd) {}  
    try { if (typeof bbQxFillQuarterInputs === "function") bbQxFillQuarterInputs(); } catch (_qfe) {}
    const _last5Issues = applyLast5SeriesAlert();
    if (_last5Issues.length) {
      setStatusText("⚠ Last-5 input validation: " + _last5Issues.length + " field(s) exceed five values.", "err");
    }
  } catch (e) {
    logDebug("fetchKblCore failed", e);
    setStatusText("❌ KBL fetch failed: " + (e?.message || String(e)), "err");
  }
}
// BB-SECTION-0017-F END | NAME=KBL FIXTURES MATCH DETAILS TEAM HISTORY AND H2H
// BB-SECTION-0017-G START | NAME=SPORTRADAR COMPETITION HISTORY QUARTERS AND FIXTURES
/* BB-FUNCTION-INVENTORY START | OWNER=BB-SECTION-0017-G | COUNT=53 */
/* F1881 | fetchSportradarCore | BB-SECTION-0017-G | lines 046237-046549 | function declaration | role=fetcher; async | inputs=(league, teamAName, teamBName) | output=no value returned; 3 bare return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=setStatusHTML, srLoadGamesForStats, srResolveTeam, getSelectedFixtureOption, _fallbackVenueRole, buildKblTeamStats, updateLeagueVolCache, plus 32 more */
/* F1882 | _stillValid | BB-SECTION-0017-G | lines 046272-046292 | function expression | role=utility | inputs=(idA, idB) | output=8 value return(s); 8 return statement(s) | called=YES, 9 static name-based call reference(s) | dependencies=none statically matched */
/* F1883 | _fallbackVenueRole | BB-SECTION-0017-G | lines 046333-046336 | arrow function | role=utility | inputs=(side, fallback) | output=2 value return(s); 2 return statement(s) | called=YES, 8 static name-based call reference(s) | dependencies=getFixtureSideRole */
/* F1884 | _fillSide | BB-SECTION-0017-G | lines 046352-046394 | function declaration | role=utility | inputs=(prefix, stats, venueStats, venue, name) | output=no value returned; 1 bare return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=push, safeText, join */
/* F1885 | isTeamA | BB-SECTION-0017-G | lines 046446-046446 | object function property | role=utility | inputs=(id) | output=implicit expression value | called=YES, 7 static name-based call reference(s) | dependencies=none statically matched */
/* F1886 | isStillValid | BB-SECTION-0017-G | lines 046447-046447 | object function property | role=utility | inputs=(none) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=_stillValid */
/* F1887 | _kblRest | BB-SECTION-0017-G | lines 046455-046461 | arrow function | role=utility | inputs=(st) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=parse, bbStrictFinite */
/* F1888 | _kblVenuePack | BB-SECTION-0017-G | lines 046462-046465 | arrow function | role=utility | inputs=(vst) | output=implicit expression value | called=YES, 8 static name-based call reference(s) | dependencies=none statically matched */
/* F1889 | _kblSide | BB-SECTION-0017-G | lines 046466-046498 | arrow function | role=utility | inputs=(st, vst, homeVst, awayVst, _selectedTeamId) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=_kblVenuePack, _kblRest */
/* F1890 | _verifiedHistoryCount | BB-SECTION-0017-G | lines 046525-046541 | arrow function | role=fetcher | inputs=(side, teamId, stats) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1891 | srGet | BB-SECTION-0017-G | lines 046553-046567 | function declaration | role=utility; async | inputs=(path, maxAgeMs) | output=2 value return(s); 2 return statement(s) | called=YES, 12 static name-based call reference(s) | dependencies=get, now, fetch, set */
/* F1892 | srMatchToEspnCompetition | BB-SECTION-0017-G | lines 046568-046608 | function declaration | role=utility | inputs=(m, league) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=_srScore, srIsCompletedMatchPayload, getLeagueRegulationPeriods, side */
/* F1893 | _srNum | BB-SECTION-0017-G | lines 046602-046602 | arrow function | role=utility | inputs=(v) | output=implicit expression value | called=YES, 3 static name-based call reference(s) | dependencies=bbStrictFinite */
/* F1894 | _srQSum | BB-SECTION-0017-G | lines 046603-046603 | arrow function | role=utility | inputs=(k) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1895 | _srScore | BB-SECTION-0017-G | lines 046604-046604 | arrow function | role=calculation | inputs=(k) | output=3 value return(s); 3 return statement(s) | called=YES, 8 static name-based call reference(s) | dependencies=_srNum, _srQSum */
/* F1896 | ls | BB-SECTION-0017-G | lines 046624-046629 | arrow function | role=utility | inputs=(side) | output=1 value return(s); 1 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1897 | side | BB-SECTION-0017-G | lines 046630-046631 | arrow function | role=utility | inputs=(k) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=_srScore, ls */
/* F1898 | fetchSportradarCompetitionForEvent | BB-SECTION-0017-G | lines 046609-046628 | function declaration | role=event handler; async | inputs=(league, eventId) | output=2 value return(s); 2 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=srGet, normalizeLeagueKey, find, srMatchToEspnCompetition */
/* F1899 | pollSportradarLiveForLeague | BB-SECTION-0017-G | lines 046629-046656 | function declaration | role=utility; async | inputs=(league, eventIds, signal) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=fetchSportradarCompetitionForEvent, settlePendingPicksFromCompetition, isEspnCompetitionLive, bbLiveRemember, get, set, now */
/* F1900 | isSportradarAutoFetchLeague | BB-SECTION-0017-G | lines 046657-046664 | function declaration | role=fetcher | inputs=(league) | output=5 value return(s); 5 return statement(s) | called=YES, 8 static name-based call reference(s) | dependencies=normalizeLeagueKey, isEspnAutoFetchLeague, isIncrowdEuroAutoFetchLeague, isKblAutoFetchLeague */
/* F1901 | srRegPeriodsForUtid | BB-SECTION-0017-G | lines 046666-046679 | function declaration | role=utility | inputs=(utid) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=get, set */
/* F1902 | srRegisteredUtidForSeason | BB-SECTION-0017-G | lines 046680-046695 | function declaration | role=utility | inputs=(league, seasonId) | output=4 value return(s); 4 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=normalizeLeagueKey */
/* F1903 | srMatchStatusText | BB-SECTION-0017-G | lines 046696-046705 | function declaration | role=calculation | inputs=(m) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=add, join */
/* F1904 | add | BB-SECTION-0017-G | lines 058128-058128 | arrow function | role=utility | inputs=(v) | output=no value returned; 1 bare return statement(s) | called=YES, 258 static name-based call reference(s) | dependencies=push */
/* F1905 | srIsCompletedMatchPayload | BB-SECTION-0017-G | lines 046706-046741 | function declaration | role=utility | inputs=(m) | output=10 value return(s); 10 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=srMatchStatusText, sumSide, now, srRegPeriodsForUtid */
/* F1906 | sumSide | BB-SECTION-0017-G | lines 046746-046756 | arrow function | role=utility | inputs=(side) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1907 | srNormalizeMatch | BB-SECTION-0017-G | lines 046742-046790 | function declaration | role=utility | inputs=(m, league, requestedSeasonId) | output=3 value return(s); 3 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=srRegisteredUtidForSeason, srRegPeriodsForUtid, srIsCompletedMatchPayload, bbStrictFinite, q */
/* F1908 | q | BB-SECTION-0017-G | lines 046782-046798 | arrow function | role=utility | inputs=(side) | output=4 value return(s); 4 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=push */
/* F1909 | srSeasonIds | BB-SECTION-0017-G | lines 046791-046795 | function declaration | role=utility; async | inputs=(league) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=normalizeLeagueKey */
/* F1910 | srSeasonMatches | BB-SECTION-0017-G | lines 046796-046811 | function declaration | role=utility; async | inputs=(league, preferredSeasonId) | output=1 value return(s); 1 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=srSeasonIds, srGet, srDiagNote */
/* F1911 | srResolveTeam | BB-SECTION-0017-G | lines 046812-046823 | function declaration | role=utility | inputs=(name, games) | output=5 value return(s); 5 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=none statically matched */
/* F1912 | srNegCacheActive | BB-SECTION-0017-G | lines 046826-046826 | function declaration | role=storage | inputs=(c, now) | output=1 value return(s); 1 return statement(s) | called=YES, 7 static name-based call reference(s) | dependencies=none statically matched */
/* F1913 | srPeriodsLoad | BB-SECTION-0017-G | lines 046827-046827 | function declaration | role=utility | inputs=(none) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=parse, getItem */
/* F1914 | srPeriodsSave | BB-SECTION-0017-G | lines 046828-046834 | function declaration | role=storage | inputs=(o) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 1 static name-based call reference(s) | dependencies=setItem, removeItem */
/* F1915 | srDiagNote | BB-SECTION-0017-G | lines 046835-046837 | function declaration | role=utility | inputs=(label, e) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 7 static name-based call reference(s) | dependencies=push */
/* F1916 | srNoResultsDiagnosis | BB-SECTION-0017-G | lines 046838-046851 | function declaration | role=utility | inputs=(games, idA, idB, nameA, nameB) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=one, push, join */
/* F1917 | one | BB-SECTION-0017-G | lines 046868-046873 | arrow function | role=event handler | inputs=(id, nm) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1918 | srSideHas4 | BB-SECTION-0017-G | lines 046852-046855 | function declaration | role=utility | inputs=(sd) | output=2 value return(s); 2 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=none statically matched */
/* F1919 | srQuartersFromPeriods | BB-SECTION-0017-G | lines 046856-046865 | function declaration | role=utility | inputs=(per) | output=3 value return(s); 3 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbStrictFinite, push */
/* F1920 | srEnrichQuarters | BB-SECTION-0017-G | lines 046866-046910 | function declaration | role=utility; async | inputs=(games, idA, idB, league) | output=2 value return(s); 2 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=getLeagueRegulationPeriods, srPeriodsLoad, now, all, worker, srPeriodsSave */
/* F1921 | worker | BB-SECTION-0017-G | lines 046892-046905 | function declaration | role=orchestration; async | inputs=(none) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 12 static name-based call reference(s) | dependencies=now, srGet, srQuartersFromPeriods */
/* F1922 | srLoadGamesForStats | BB-SECTION-0017-G | lines 046911-047034 | function declaration | role=calculation; async | inputs=(league, nameA, nameB) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=normalizeLeagueKey, getSelectedFixtureOption, srSeasonMatches, srResolveTeam, push, srGet, all, plus 4 more */
/* F1923 | _sameComp | BB-SECTION-0017-G | lines 046950-046950 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=NO direct name-based call found; may be callback/export/event/property | dependencies=none statically matched */
/* F1924 | mergeExactEvent | BB-SECTION-0017-G | lines 046955-046978 | arrow function | role=event handler | inputs=(prior, incoming) | output=3 value return(s); 3 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=mergeSide */
/* F1925 | mergeSide | BB-SECTION-0017-G | lines 046962-046968 | arrow function | role=utility | inputs=(a, b) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1926 | put | BB-SECTION-0017-G | lines 046979-046983 | arrow function | role=utility | inputs=(g) | output=no value returned; 1 bare return statement(s) | called=YES, 16 static name-based call reference(s) | dependencies=set, mergeExactEvent, get */
/* F1927 | add | BB-SECTION-0017-G | lines 058128-058128 | arrow function | role=utility | inputs=(list) | output=implicit expression value | called=YES, 258 static name-based call reference(s) | dependencies=none statically matched */
/* F1928 | _isPairGame | BB-SECTION-0017-G | lines 047017-047017 | arrow function | role=utility | inputs=(g) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1929 | countFor | BB-SECTION-0017-G | lines 047036-047041 | arrow function | role=utility | inputs=(id) | output=implicit expression value | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1930 | srBuildH2H | BB-SECTION-0017-G | lines 047035-047076 | function declaration | role=utility | inputs=(teamACode, teamBCode, allGames, league) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=normalizeLeagueKey, bbH2HSelectedCompetitionIds, bbH2HAttachSelectedIds */
/* F1931 | _h1Of | BB-SECTION-0017-G | lines 047088-047088 | arrow function | role=utility | inputs=(sd) | output=3 value return(s); 3 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=bbQuarterH1 */
/* F1932 | _h2Of | BB-SECTION-0017-G | lines 047089-047089 | arrow function | role=utility | inputs=(sd) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1933 | loadFixturesSportradar | BB-SECTION-0017-G | lines 047077-047113 | function declaration | role=fetcher; async | inputs=(league, offset, myToken, absoluteDateKey) | output=no value returned; 3 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=getLocalDateKey, srSeasonMatches, logDebug */
/* BB-FUNCTION-INVENTORY END | OWNER=BB-SECTION-0017-G */
async function fetchSportradarCore(league, teamAName, teamBName) {
  if (typeof window.__espnCoreFetchGen !== "number") window.__espnCoreFetchGen = 0;
  const _fetchGen = ++window.__espnCoreFetchGen;
  const _fetchLeague = String(league || "");
  const _nameA = String(teamAName || "").trim();
  const _nameB = String(teamBName || "").trim();
  const _stillValid = function (idA, idB) {
    if (window.__espnCoreFetchGen !== _fetchGen) return false;
    if (window.__abortSignal && window.__abortSignal.aborted) return false;
    const curLeague =
      (document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value) ||
      _fetchLeague;
    if (String(curLeague) !== _fetchLeague) return false;
    const curA = String(
      (document.getElementById("teamAName") && document.getElementById("teamAName").value) || "",
    ).trim();
    const curB = String(
      (document.getElementById("teamBName") && document.getElementById("teamBName").value) || "",
    ).trim();
    if (curA && _nameA && curA !== _nameA) return false;
    if (curB && _nameB && curB !== _nameB) return false;
    if (idA != null && selectedTeamIds && selectedTeamIds.A != null && String(selectedTeamIds.A) !== String(idA))
      return false;
    if (idB != null && selectedTeamIds && selectedTeamIds.B != null && String(selectedTeamIds.B) !== String(idB))
      return false;
    return true;
  };
  try {
    if (!_nameA || !_nameB) throw new Error("Enter both team names before fetching.");
    setStatusHTML('<span class="spinner"></span>Loading Sportradar stats feed...', "loading");
    const allGames0 = await srLoadGamesForStats(league, _nameA, _nameB);
    let teamAId = selectedTeamIds.A || srResolveTeam(_nameA, allGames0);
    let teamBId = selectedTeamIds.B || srResolveTeam(_nameB, allGames0);
    teamAId = teamAId ? String(teamAId) : null;
    teamBId = teamBId ? String(teamBId) : null;
    if (!teamAId) throw new Error('Can\'t find "' + _nameA + '" in this league\'s Sportradar teams/games.');
    if (!teamBId) throw new Error('Can\'t find "' + _nameB + '" in this league\'s Sportradar teams/games.');
    if (String(teamAId) === String(teamBId))
      throw new Error("Team A and Team B cannot be the same team.");
    selectedTeamIds.A = String(teamAId);
    selectedTeamIds.B = String(teamBId);
    setStatusHTML('<span class="spinner"></span>Building recent games for last-five form from Sportradar results...', "loading");
    const teamGames = (allGames0 || [])
      .filter((g) => {
        const hc = String(g?.home?.code || "");
        const ac = String(g?.away?.code || "");
        return (
          (hc === String(teamAId) || ac === String(teamAId) || hc === String(teamBId) || ac === String(teamBId)) &&
          (kblGameIsPlayed(g) || String(g?.status || "").toLowerCase() === "result")
        );
      })
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      .slice(0, 60);
    const _kblH2hIds = new Set(teamGames.map((g) => String(g.id)));
    (allGames0 || [])
      .filter((g) => {
        const codes = new Set([String(g?.home?.code || ""), String(g?.away?.code || "")]);
        return codes.has(String(teamAId)) && codes.has(String(teamBId)) &&
          (kblGameIsPlayed(g) || String(g?.status || "").toLowerCase() === "result");
      })
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      .slice(0, 5)
      .forEach((g) => { if (!_kblH2hIds.has(String(g.id))) { _kblH2hIds.add(String(g.id)); teamGames.push(g); } });
    const enrichedSlice = teamGames;  
    const enrichById = new Map(enrichedSlice.map((g) => [String(g.id), g]));
    const allGames = (allGames0 || []).map((g) => enrichById.get(String(g.id)) || g);
    const selectedFixture = getSelectedFixtureOption();
    const _fallbackVenueRole = (side, fallback) => {
      try { const role = typeof getFixtureSideRole === "function" ? getFixtureSideRole(side) : ""; if (role === "home" || role === "away") return role; } catch (_eVenueRole) {}
      return fallback;
    };
    const teamAVenue =
      selectedFixture && String(selectedFixture.dataset.homeId || "") === String(teamAId)
        ? "home"
        : selectedFixture && String(selectedFixture.dataset.awayId || "") === String(teamAId)
          ? "away"
          : _fallbackVenueRole("A", "home");
    const teamBVenue =
      selectedFixture && String(selectedFixture.dataset.homeId || "") === String(teamBId)
        ? "home"
        : selectedFixture && String(selectedFixture.dataset.awayId || "") === String(teamBId)
          ? "away"
          : _fallbackVenueRole("B", "away");
    const aStats = buildKblTeamStats(teamAId, allGames, null);
    const bStats = buildKblTeamStats(teamBId, allGames, null);
    const aVenueStats = teamAVenue ? buildKblTeamStats(teamAId, allGames, teamAVenue) : null;
    const bVenueStats = teamBVenue ? buildKblTeamStats(teamBId, allGames, teamBVenue) : null;
    const aHomeVenueStats = teamAVenue === "home" ? aVenueStats : buildKblTeamStats(teamAId, allGames, "home");
    const aAwayVenueStats = teamAVenue === "away" ? aVenueStats : buildKblTeamStats(teamAId, allGames, "away");
    const bHomeVenueStats = teamBVenue === "home" ? bVenueStats : buildKblTeamStats(teamBId, allGames, "home");
    const bAwayVenueStats = teamBVenue === "away" ? bVenueStats : buildKblTeamStats(teamBId, allGames, "away");
    const _srKeepSide = String(window.__bbSrFallbackKeepSide || "");  
    if (_srKeepSide !== "A" && aStats?.scored?.length) updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
    if (_srKeepSide !== "B" && bStats?.scored?.length) updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
    if (_srKeepSide !== "A" && aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
    if (_srKeepSide !== "B" && bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
    if (_srKeepSide !== "A" && aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
    if (_srKeepSide !== "B" && bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
    if (!aStats && !bStats) throw new Error("No recent Sportradar results found for these teams." + srNoResultsDiagnosis(allGames0, teamAId, teamBId, _nameA, _nameB));
    AppState.injuries.A = defaultInjuryMeta();
    AppState.injuries.B = defaultInjuryMeta();
    g_fetchMeta = defaultFetchMeta();
    hideInjuryBox("A");
    hideInjuryBox("B");
    clearSideFields("A");
    clearSideFields("B");
    clearH2HFields();
    const messages = [];
    if (!_stillValid(teamAId, teamBId)) {
      engineDebug("fetchSportradarCore: stale/aborted before DOM write — skipping", {
        gen: _fetchGen,
        current: window.__espnCoreFetchGen,
      });
      return;
    }
    function _fillSide(prefix, stats, venueStats, venue, name) {
      if (!(stats?.scored?.length > 0)) {
        messages.push(safeText(name) + ": no data ❌");
        return;
      }
      document.getElementById(prefix + "FTScored").value = stats.scored.slice(0, 5).join(",");
      if (stats.allowed?.length > 0)
        document.getElementById(prefix + "FTAllowed").value = stats.allowed.slice(0, 5).join(",");
      if (venueStats?.scored?.length > 0 && document.getElementById(prefix + "FTScoredHome")) {
        const venueSection = document.getElementById(prefix + "VenueSplitSection");
        if (venueSection) venueSection.style.display = "block";
        const showHome = prefix === "a";
        const showAway = prefix === "b";
        document.getElementById(prefix + "FTScoredHome").parentElement.style.display = showHome
          ? "block"
          : "none";
        document.getElementById(prefix + "FTAllowedHome").parentElement.style.display = showHome
          ? "block"
          : "none";
        document.getElementById(prefix + "FTScoredAway").parentElement.style.display = showAway
          ? "block"
          : "none";
        document.getElementById(prefix + "FTAllowedAway").parentElement.style.display = showAway
          ? "block"
          : "none";
        if (showHome) {
          document.getElementById(prefix + "FTScoredHome").value = venueStats.scored.slice(0, 5).join(",");
          if (venueStats.allowed?.length > 0)
            document.getElementById(prefix + "FTAllowedHome").value = venueStats.allowed.slice(0, 5).join(",");
        }   else if (showAway) {
          document.getElementById(prefix + "FTScoredAway").value = venueStats.scored.slice(0, 5).join(",");
          if (venueStats.allowed?.length > 0)
            document.getElementById(prefix + "FTAllowedAway").value = venueStats.allowed.slice(0, 5).join(",");
        }
      }
      if (stats.h1Scored?.length > 0)
        document.getElementById(prefix + "1HScored").value = stats.h1Scored.slice(0, 5).join(",");
      if (stats.h1Allowed?.length > 0)
        document.getElementById(prefix + "1HAllowed").value = stats.h1Allowed.slice(0, 5).join(",");
      const tag = document.getElementById(prefix === "a" ? "aAutoTag" : "bAutoTag");
      if (tag) tag.style.display = stats.scored.length >= 5 ? "inline" : "none";
      messages.push(safeText(name) + ": " + stats.scored.length + " games ✅");
    }
    _fillSide("a", aStats, aVenueStats, teamAVenue, teamAName);
    _fillSide("b", bStats, bVenueStats, teamBVenue, teamBName);
    fillVenueMarketInputs("a", aVenueStats, teamAVenue);
    fillVenueMarketInputs("b", bVenueStats, teamBVenue);
    g_fetchMeta.A = {
      ft: { source: "sportradar", venueReliable: !!aVenueStats?.venueReliable },
      h1: { source: "sportradar", venueReliable: !!aVenueStats?.venueReliable },
    };
    g_fetchMeta.B = {
      ft: { source: "sportradar", venueReliable: !!bVenueStats?.venueReliable },
      h1: { source: "sportradar", venueReliable: !!bVenueStats?.venueReliable },
    };
    setStatusHTML('<span class="spinner"></span>Scanning Sportradar H2H...', "loading");
    try { window.__bbAutoH2H = null; } catch (_rstH2) {}  
    let h2hGames = [];
    try {
      h2hGames = srBuildH2H(teamAId, teamBId, allGames, league);
    } catch (e) {
      logDebug("Sportradar H2H failed", e);
    }
    {
      const _h2hRes = bbApplyAutoH2HToBoxes(h2hGames, teamAId, {
        isTeamA: (id) => String(id) === String(teamAId),
        isStillValid: () => _stillValid(teamAId, teamBId)
      });
      if (_h2hRes.stale) return;
      messages.push(_h2hRes.message);
      h2hGames = _h2hRes.sameGames;
    }
    {
      const _kblEventDate = String(selectedFixture?.dataset?.eventDate || "");
      const _kblRest = (st) => {
        const lastMs = Date.parse(st?.scoredDates?.[0] || "");
        const eventMs = Date.parse(_kblEventDate);
        if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
        const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 86400000) - 1);
        return rawDays <= 14 ? rawDays : null;
      };
      const _kblVenuePack = (vst) => vst ? { ftScored5: vst.scored5 || vst.scored || [], ftAllowed5: vst.allowed5 || vst.allowed || [],
        h1Scored5: vst.h1Scored5 || vst.h1Scored || [], h1Allowed5: vst.h1Allowed5 || vst.h1Allowed || [],
        eventIds5: vst.eventIds5 || vst.eventIds || [], gameRows5: vst.overallGameRows5 || vst.overallGameRows || [],
        completeOverall5: (vst.scored5 || vst.scored || []).length } : null;
      const _kblSide = (st, vst, homeVst, awayVst, _selectedTeamId) => {
        const _identityRows = st && (st.overallGameRows5 || st.overallGameRows) || [];
        const _competitionIds = Array.from(new Set(_identityRows.map(r => String(r && r.competitionId || "").trim()).filter(Boolean)));
        const _teamId = String(_selectedTeamId || (_identityRows[0] && _identityRows[0].teamId) || "");
        return ({
        teamId: _teamId, selectedTeamId: _teamId, teamCompetitionId: _competitionIds.length === 1 ? _competitionIds[0] : null,
        provider: "sportradar", dataSource: "sportradar", dataSourceByMarket: { ft: "sportradar", h1: "sportradar" },
        p3HistoryIdentityStatus: _competitionIds.length > 1 ? "AMBIGUOUS_COMPETITION" : (_competitionIds.length === 1 ? "VERIFIED_SOURCE_COMPETITION" : "COMPETITION_ID_UNAVAILABLE"),
        inputIntegrity: st?.inputIntegrity || null,
        overall: st
          ? { ...st, ftScored5: st.scored5 || st.scored || [], ftAllowed5: st.allowed5 || st.allowed || [],
              ftScoredDates5: st.scoredDates || [], ftAllowedDates5: st.allowedDates || [],
              ftScored5: st.scored5 || st.scored5 || st.scored || [], ftAllowed5: st.allowed5 || st.allowed5 || st.allowed || [],
              ftScoredDates5: st.scoredDates5 || st.scoredDates || [], ftAllowedDates5: st.allowedDates5 || st.allowedDates || [],
              eventIds5: st.eventIds5 || st.eventIds || [], gameRows5: st.overallGameRows5 || st.overallGameRows || [],
              h1Scored5: st.h1Scored5 || st.h1Scored || [], h1Allowed5: st.h1Allowed5 || st.h1Allowed || [],
              h1ScoredDates5: st.h1ScoredDates5 || st.h1ScoredDates || [], h1AllowedDates5: st.h1AllowedDates5 || st.h1AllowedDates || [] }
          : null,
        roster: [],
        venue: vst
          ? { ...vst, ftScored5: (vst.scored5 || []).slice(0, 5), ftAllowed5: (vst.allowed5 || []).slice(0, 5),
              ftScoredDates5: (vst.scoredDates || []).slice(0, 5), ftAllowedDates5: (vst.allowedDates || []).slice(0, 5),
              ftScored5: vst.scored5 || vst.scored5 || [], ftAllowed5: vst.allowed5 || vst.allowed5 || [],
              ftScoredDates5: vst.scoredDates5 || vst.scoredDates || [], ftAllowedDates5: vst.allowedDates5 || vst.allowedDates || [],
              h1Scored5: vst.h1Scored5 || vst.h1Scored || [], h1Allowed5: vst.h1Allowed5 || vst.h1Allowed || [],
              h1ScoredDates5: vst.h1ScoredDates5 || vst.h1ScoredDates || [], h1AllowedDates5: vst.h1AllowedDates5 || vst.h1AllowedDates || [], venueDataAvailable: true,
              homeHistory5: _kblVenuePack(homeVst), awayHistory5: _kblVenuePack(awayVst) }
          : { homeHistory5: _kblVenuePack(homeVst), awayHistory5: _kblVenuePack(awayVst) },
        ortg5: [], drtg5: [], pace5: [],
        lastGameDate: st?.scoredDates?.[0] || "",
        restDays: _kblRest(st),
      });
      };
      AppState.context.data = {
        league,
        eventDate: _kblEventDate,
        A: _kblSide(aStats, aVenueStats, aHomeVenueStats, aAwayVenueStats, teamAId),
        B: _kblSide(bStats, bVenueStats, bHomeVenueStats, bAwayVenueStats, teamBId),
        h2hGames: Array.isArray(h2hGames) ? h2hGames.slice(0, 5) : [],
      };
    }
    if (!_stillValid(teamAId, teamBId)) return;
    if (typeof updateCardExtraLabels === "function") updateCardExtraLabels();
    if (typeof applyAvailabilityLayer === "function") applyAvailabilityLayer();
    if (typeof renderQualityPaceCard === "function") renderQualityPaceCard();
    const fetchAuditIssues = typeof buildFetchAuditIssues === "function"
      ? buildFetchAuditIssues({
          league,
          teamAName,
          teamBName,
          aStats,
          bStats,
          h2hGames,
        })
      : [];
    setFetchAuditIssues(fetchAuditIssues);
    const aGameCount = Math.min(aStats?.scored?.length || 0, aStats?.allowed?.length || 0);
    const bGameCount = Math.min(bStats?.scored?.length || 0, bStats?.allowed?.length || 0);
    const _historyCutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, AppState.context.data) : NaN;
    const _verifiedHistoryCount = (side, teamId, stats) => {
      const rows = stats && (stats.overallGameRows5 || stats.overallGameRows) || [];
      const sideData = AppState.context.data && AppState.context.data[side] || {};
      const expectedComp = String(sideData.teamCompetitionId || "");
      if (!expectedComp || !teamId || !Number.isFinite(_historyCutoff)) return 0;
      const seen = new Set();
      rows.forEach(row => {
        if (!row || row.completed !== true || !String(row.eventId || row.id || "").trim()) return;
        const dateMs = bbParseEventTimeMs(row.date);
        if (!Number.isFinite(dateMs) || dateMs >= _historyCutoff) return;
        if (String(row.teamId || "") !== String(teamId) || !String(row.opponentId || "") || String(row.opponentId) === String(teamId)) return;
        if (String(row.competitionId || "") !== expectedComp || String(row.provider || "").toLowerCase() !== "sportradar") return;
        if (!bbStrictFinite(row.myFT) || !bbStrictFinite(row.oppFT) || Number(row.myFT) <= 0 || Number(row.oppFT) <= 0) return;
        seen.add(String(row.eventId || row.id));
      });
      return seen.size;
    };
    const aVerifiedCount = _verifiedHistoryCount("A", teamAId, aStats);
    const bVerifiedCount = _verifiedHistoryCount("B", teamBId, bStats);
    const requiredVerifiedHistory = typeof BB_P2_THIN_SAMPLE_MIN_GAMES !== "undefined" ? Math.min(5, Number(BB_P2_THIN_SAMPLE_MIN_GAMES)) : 5;
    const allGood = aVerifiedCount >= requiredVerifiedHistory && bVerifiedCount >= requiredVerifiedHistory;
    if (!allGood) {
      const identityWarning = "⚠️ Scores downloaded, but verified history is A " + aVerifiedCount + "/" + requiredVerifiedHistory + " and B " + bVerifiedCount + "/" + requiredVerifiedHistory + ". Competition, event or team provenance is incomplete.";
      if (!messages.includes(identityWarning)) messages.push(identityWarning);
      if (!fetchAuditIssues.includes(identityWarning)) fetchAuditIssues.push(identityWarning);
      setFetchAuditIssues(fetchAuditIssues);
    }
    if (allGood) {
      g_lastFetchedTeams.A = normalizeTeamName(teamAName);
      g_lastFetchedTeams.B = normalizeTeamName(teamBName);
      updateSectionLocks();
    }   else {
      const missingMsg = "⚠️ " + safeText(teamAName) + " " + aVerifiedCount + "/" + requiredVerifiedHistory + " verified (" + aGameCount + " raw) · " + safeText(teamBName) + " " + bVerifiedCount + "/" + requiredVerifiedHistory + " verified (" + bGameCount + " raw)";  
      if (!fetchAuditIssues.includes(missingMsg)) fetchAuditIssues.push(missingMsg);
      setFetchAuditIssues(fetchAuditIssues);
      if (!messages.includes(missingMsg)) messages.push(missingMsg);
    }
    const compactFetchStatus = buildCompactFetchStatus(messages, fetchAuditIssues);
    const statusClass = bbFetchStatusClass(allGood, messages, fetchAuditIssues);
    setStatusHTML(
      compactFetchStatus ? '<div style="font-weight:bold;">' + compactFetchStatus + "</div>" : "",
      statusClass,
    );
    try { if (_srKeepSide !== "A") bbQxSetDirect("A", teamAId, aStats, aVenueStats, teamAVenue); if (_srKeepSide !== "B") bbQxSetDirect("B", teamBId, bStats, bVenueStats, teamBVenue); } catch (_qd) {}  
    try { if (typeof bbQxFillQuarterInputs === "function") bbQxFillQuarterInputs(); } catch (_qfe) {}
    const _last5Issues = applyLast5SeriesAlert();
    if (_last5Issues.length) {
      setStatusText("⚠ Last-5 input validation: " + _last5Issues.length + " field(s) exceed five values.", "err");
    }
  } catch (e) {
    logDebug("fetchSportradarCore failed", e);
    setStatusText("❌ Sportradar fetch failed: " + (e?.message || String(e)), "err");
  }
}
const SR_GISMO_BASE = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/";
const SR_LEAGUES = {"argentina_liga_argentina":{"ut":[34496],"sids":[146858,135927]},"argentina_super_20":{"ut":[22350],"sids":[140948]},"australia_nbl_1_wildcard_women":{"ut":[36291],"sids":[92185]},"australia_nbl1":{"ut":[28567],"sids":[145542,65539]},"australia_nbl1_wildcard":{"ut":[36459],"sids":[92173]},"australia_nbl1_women":{"ut":[28569],"sids":[145540,65541]},"austria_cup":{"ut":[1470],"sids":[144190]},"austria_super_cup":{"ut":[1498],"sids":[146966]},"austria_superliga_women":{"ut":[300],"sids":[145568,133965]},"belgium_beker_van_belgie":{"ut":[2098],"sids":[137300]},"bosnia_and_herzegovina_1_division_women":{"ut":[35512],"sids":[146804,135379]},"brazil_catarinense":{"ut":[37607],"sids":[145062,134265]},"brazil_catarinense_women":{"ut":[40587],"sids":[145088,134279]},"brazil_copa_super_8":{"ut":[39035],"sids":[138386]},"brazil_paulista_divisao_especial_a_1":{"ut":[34952],"sids":[144722,133090]},"brazil_paulista_divisao_especial_women":{"ut":[37609],"sids":[144724,133092]},"bulgaria_cup":{"ut":[36477],"sids":[139336]},"bulgaria_super_cup":{"ut":[38041],"sids":[147260]},"canada_nbl":{"ut":[27108],"sids":[101047]},"china_cba_club_cup":{"ut":[44965],"sids":[137138]},"chinese_taipei_sbl":{"ut":[31613],"sids":[138270]},"chinese_taipei_t1_league":{"ut":[41368],"sids":[112150]},"chinese_taipei_wsbl_women":{"ut":[32231],"sids":[138276]},"croatia_croatian_cup":{"ut":[14963],"sids":[136956]},"croatia_premijer_liga_women":{"ut":[580],"sids":[145724,133817]},"croatia_prva_liga":{"ut":[48345],"sids":[145610,134043]},"cyprus_super_cup":{"ut":[48937],"sids":[146824]},"czechia_1_liga":{"ut":[1482],"sids":[143718,131966]},"england_slb_cup":{"ut":[44377],"sids":[145562]},"england_slb_cup_women":{"ut":[48745],"sids":[146328,135141]},"england_slb_trophy":{"ut":[44379],"sids":[135105]},"england_slb_trophy_women":{"ut":[48747],"sids":[135151]},"finland_1_division":{"ut":[35416],"sids":[144444,134391]},"finland_1_division_b":{"ut":[35679],"sids":[144440,134393]},"finland_1_division_women":{"ut":[35438],"sids":[146758,134389]},"finland_korisliiga_women":{"ut":[35406],"sids":[144196,133737]},"finland_suomen_cup":{"ut":[36059],"sids":[146392]},"france_coupe_de_france_women":{"ut":[14895],"sids":[137700]},"france_leaders_cup_lnb":{"ut":[405],"sids":[138714]},"france_leaders_cup_lnb_elite_2":{"ut":[33153],"sids":[138886]},"france_match_des_champions":{"ut":[1155],"sids":[45322]},"france_match_des_champions_women":{"ut":[20098],"sids":[145342]},"france_nationale_1":{"ut":[48539],"sids":[145066,134465]},"france_supercoupe":{"ut":[47476],"sids":[145340]},"france_u21_espoirs_elite":{"ut":[39935],"sids":[146654,134467]},"germany_bbl_pokal_26_27":{"ut":[359],"sids":[144970]},"germany_champions_cup":{"ut":[575],"sids":[11150]},"germany_pro_b":{"ut":[48014],"sids":[143824,133070]},"greece_cup_women":{"ut":[45901],"sids":[146754]},"greece_elite_league":{"ut":[20154],"sids":[144572,132636]},"greece_greece_cup":{"ut":[608],"sids":[138260]},"greece_super_cup":{"ut":[35266],"sids":[146674]},"greece_super_cup_women":{"ut":[48763],"sids":[147078]},"greece_womens_basketball_league_1":{"ut":[14554],"sids":[144588,132638]},"hungary_magyar_kupa":{"ut":[39305],"sids":[138496]},"hungary_magyar_kupa_women":{"ut":[46141],"sids":[137864]},"hungary_nb_i_a_women":{"ut":[30396],"sids":[146038,133463]},"indonesia_ibl_all_indonesian":{"ut":[48471],"sids":[134203]},"international_aba_liga_2":{"ut":[26658],"sids":[145064,133154]},"international_alpe_adria_cup":{"ut":[2370],"sids":[109733]},"international_asean_basketball_league":{"ut":[1756],"sids":[101369]},"international_asia_ch_ship_w_level_i":{"ut":[933],"sids":[41854,11160]},"international_asia_ch_ship_w_level_ii":{"ut":[935],"sids":[41864,11162]},"international_asia_cup_women":{"ut":[30532],"sids":[129757]},"international_asian_games":{"ut":[1918],"sids":[145356]},"international_asian_games_women":{"ut":[26078],"sids":[145360]},"international_aswbl":{"ut":[1534],"sids":[46384]},"international_balkan_league":{"ut":[2003],"sids":[112942]},"international_baltic_basketball_league":{"ut":[582],"sids":[46642,9410,5533]},"international_basketball_supercup":{"ut":[941],"sids":[70198]},"international_basketball_international_u18_european_challengers_women":{"ut":[34738],"sids":[84950]},"international_centrobasket_championship_women":{"ut":[1814],"sids":[125415]},"international_champions_league_americas":{"ut":[30754],"sids":[136342]},"international_champions_league_asia_east":{"ut":[46157],"sids":[140294]},"international_commonwealth_games":{"ut":[24217],"sids":[51953]},"international_commonwealth_games_women":{"ut":[24219],"sids":[51955]},"international_czech_slovak_cup":{"ut":[42203],"sids":[128377]},"international_estonian_latvian_league":{"ut":[26696],"sids":[146304,134489]},"international_eurobasket_women_qualification":{"ut":[1070],"sids":[135107]},"international_eurochallenge":{"ut":[653],"sids":[8702,4999]},"international_eurocup_women":{"ut":[15037],"sids":[144222]},"international_euroleague_supercup_2026":{"ut":[52954],"sids":[145794]},"international_euroleague_women":{"ut":[1167],"sids":[144220,133034]},"international_european_north_basketball_league":{"ut":[41118],"sids":[146592,135115]},"international_fiba_afrobasket":{"ut":[931],"sids":[130745]},"international_fiba_afrobasket_women":{"ut":[2358],"sids":[130685]},"international_fiba_afrocan":{"ut":[29628],"sids":[107567]},"international_fiba_americas_league":{"ut":[1242],"sids":[62785,5974]},"international_fiba_americup_qualifiers":{"ut":[31999],"sids":[140606,97395]},"international_fiba_asia_champions_cup":{"ut":[949],"sids":[6461]},"international_fiba_asia_cup":{"ut":[943],"sids":[130871]},"international_fiba_europe_cup":{"ut":[2388],"sids":[144214,133056]},"international_fiba_oceania_championship":{"ut":[949],"sids":[6461]},"international_fiba_oceania_championship_women":{"ut":[951],"sids":[6463]},"international_fiba_s_american_ch_sh":{"ut":[1796],"sids":[32753]},"international_liga_aba_super_cup":{"ut":[26656],"sids":[110857]},"international_liga_sudamericana":{"ut":[1936],"sids":[146622,135471]},"international_olympic_tournament":{"ut":[276],"sids":[116851]},"international_olympic_tournament_women":{"ut":[440],"sids":[116849]},"international_olympic_tournament_women_qualification":{"ut":[663],"sids":[143150]},"international_pan_american_games":{"ut":[29650],"sids":[111978]},"international_pan_american_games_women":{"ut":[29652],"sids":[111980]},"international_sea_games":{"ut":[31309],"sids":[137394]},"international_south_american_championship_women":{"ut":[1816],"sids":[144938]},"international_the_asian_tournament":{"ut":[49334],"sids":[140976,137564]},"international_u17_world_cup":{"ut":[52158],"sids":[143260]},"international_u17_world_cup_women":{"ut":[52160],"sids":[143262]},"international_u18_eurobasket_div_a_women":{"ut":[898],"sids":[142172,4228]},"international_u18_eurobasket_div_b_women":{"ut":[899],"sids":[142166,130631]},"international_u18_european_challengers":{"ut":[34754],"sids":[85100]},"international_u18_fiba_americup":{"ut":[24722],"sids":[142132]},"international_u18_fiba_asia_cup":{"ut":[14003],"sids":[145276]},"international_u18_next_generation_tournament":{"ut":[42743],"sids":[141936]},"international_u19_world_championship":{"ut":[887],"sids":[128347]},"international_u19_world_championship_women":{"ut":[897],"sids":[128395,6151]},"international_u20_central_american_and_caribbean_games":{"ut":[25739],"sids":[144378,106957]},"international_u20_central_american_and_caribbean_games_women":{"ut":[25733],"sids":[144380,106955]},"international_u20_eurobasket_div_a_women":{"ut":[888],"sids":[142174,4202]},"international_u20_eurobasket_div_b_women":{"ut":[891],"sids":[142168]},"international_u20_european_challengers":{"ut":[34742],"sids":[84956]},"international_u20_european_challengers_women":{"ut":[34740],"sids":[84954]},"international_u22_torneo_interligas":{"ut":[44097],"sids":[120523]},"international_united_cup":{"ut":[48987],"sids":[146282,135685]},"international_united_league_super_cup":{"ut":[35262],"sids":[145362]},"international_waba_liga_women":{"ut":[48537],"sids":[145820,135491]},"international_wasl_final_8":{"ut":[41776],"sids":[146748]},"international_wasl_gulf_league":{"ut":[41774],"sids":[135883]},"international_wasl_west_asia":{"ut":[41772],"sids":[135891,113342]},"international_wbbl_women":{"ut":[36147],"sids":[147462,135489]},"international_william_jones_cup":{"ut":[29450],"sids":[145246]},"international_world_cup_women_qualification":{"ut":[36153],"sids":[122573,90759]},"israel_league_cup":{"ut":[1193],"sids":[145222]},"israel_national_league":{"ut":[26864],"sids":[146856,135473]},"israel_supercup":{"ut":[50808],"sids":[146414]},"italy_cup_women":{"ut":[14985],"sids":[138136]},"italy_final_eight":{"ut":[877],"sids":[138818]},"italy_serie_a2_lnp_cup":{"ut":[15011],"sids":[138816]},"italy_supercoppa":{"ut":[1157],"sids":[144200]},"italy_supercoppa_lnp":{"ut":[14339],"sids":[144266]},"italy_supercoppa_women":{"ut":[40987],"sids":[145028]},"japan_b_league_one":{"ut":[1516],"sids":[143918]},"kazakhstan_kazakhstan_cup":{"ut":[48719],"sids":[147220,135027]},"kazakhstan_national_league":{"ut":[48717],"sids":[135661]},"latvia_nbl":{"ut":[35338],"sids":[146750,135273]},"lithuania_king_mindaugas_cup":{"ut":[23877],"sids":[145942,135549]},"lithuania_nkl":{"ut":[26450],"sids":[147000]},"mexico_lnbpf_women":{"ut":[37003],"sids":[139914]},"moldova_divizia_nationala_women":{"ut":[49330],"sids":[136548]},"montenegro_i_a_zckl_women":{"ut":[49320],"sids":[136550]},"montenegro_i_b_mckl":{"ut":[49322],"sids":[146836]},"montenegro_montenegro_cup":{"ut":[49324],"sids":[139640]},"montenegro_montenegro_cup_women":{"ut":[49326],"sids":[139642]},"netherlands_basketball_cup":{"ut":[46089],"sids":[137714]},"netherlands_basketball_netherlands_super_cup":{"ut":[48793],"sids":[135225]},"netherlands_bnxt_dutch_league":{"ut":[1504],"sids":[141756]},"new_zealand_tauihi_league_women":{"ut":[48751],"sids":[144100,135155]},"north_macedonia_super_cup":{"ut":[38037],"sids":[146864]},"philippines_pba_on_tour":{"ut":[40131],"sids":[106527]},"poland_cup":{"ut":[31979],"sids":[138666]},"poland_superpuchar_women":{"ut":[48749],"sids":[145100]},"portugal_super_cup":{"ut":[14449],"sids":[146450]},"portugal_supertaca_women":{"ut":[35390],"sids":[146452]},"portugal_taca_da_liga_women":{"ut":[42293],"sids":[121125]},"portugal_taca_de_portugal":{"ut":[35647],"sids":[137310]},"portugal_taca_de_portugal_women":{"ut":[35649],"sids":[138060]},"republic_of_korea_kbl_cup":{"ut":[41117],"sids":[124445]},"romania_cup_women":{"ut":[35396],"sids":[146640]},"romania_cupa_romaniei":{"ut":[35394],"sids":[146062]},"romania_supercupa":{"ut":[37967],"sids":[135271]},"serbia_1_zls_women":{"ut":[35492],"sids":[146618,135381]},"serbia_2_mls":{"ut":[35494],"sids":[146866]},"serbia_2_zls_women":{"ut":[35496],"sids":[146868]},"serbia_serbian_cup_women":{"ut":[38049],"sids":[140566]},"slovakia_cup":{"ut":[1636],"sids":[139154]},"slovakia_extraliga_women":{"ut":[1412],"sids":[144086,132758,11504]},"slovenia_1_skl_women":{"ut":[48803],"sids":[145462,135289]},"slovenia_pokal":{"ut":[2500],"sids":[138030]},"slovenia_superpokal":{"ut":[2314],"sids":[145440]},"spain_copa_de_la_reina_women":{"ut":[42295],"sids":[138668]},"spain_copa_del_rey_2026":{"ut":[396],"sids":[139242]},"spain_liga_femenina_challenge_women":{"ut":[50618],"sids":[146316]},"spain_supercopa":{"ut":[581],"sids":[144446]},"spain_supercopa_women":{"ut":[30394],"sids":[144558]},"sweden_sbl_women":{"ut":[30438],"sids":[143312,131763]},"sweden_superettan":{"ut":[35330],"sids":[146322,131849]},"switzerland_nlb":{"ut":[37973],"sids":[145596,134493]},"switzerland_swiss_cup":{"ut":[35641],"sids":[137578]},"switzerland_swiss_cup_women":{"ut":[35645],"sids":[138292]},"turkiye_cup_women":{"ut":[36473],"sids":[138290]},"turkiye_federation_cup":{"ut":[35344],"sids":[138384]},"turkiye_super_cup":{"ut":[1500],"sids":[146312]},"turkiye_super_cup_women":{"ut":[37895],"sids":[137236]},"turkiye_turkiye_kupasi":{"ut":[1179],"sids":[139086]},"ukraine_acbu_superleague":{"ut":[2400],"sids":[11922]},"ukraine_fbu_superleague":{"ut":[2384],"sids":[146826,135355]},"uruguay_liga_de_ascenso":{"ut":[29075],"sids":[142262]},"usa_college_basketball_crown":{"ut":[46585],"sids":[140556]},"usa_college_basketball_invitational":{"ut":[28372],"sids":[129257]},"usa_college_insider_tournament":{"ut":[28374],"sids":[116831]},"usa_national_invitation_tournament":{"ut":[24135],"sids":[140548]},"usa_nba_g_league_tip_off_tournament":{"ut":[41126],"sids":[146422,134889]},"usa_ncaa_division_i_national_championship":{"ut":[28370],"sids":[129891]},"usa_ncaa_division_i_national_championship_women":{"ut":[33946],"sids":[129944]},"usa_ncaa_division_iii_national_championship":{"ut":[24129],"sids":[140324]},"usa_the_basketball_classic":{"ut":[36427],"sids":[92025]},"usa_wnba_commissioners_cup":{"ut":[34992],"sids":[141180]},"usa_women_s_basketball_invitation_tournament":{"ut":[40443],"sids":[140550]},"usa_womens_basketball_invitational":{"ut":[34006],"sids":[103693]},"usa_womens_national_invitation_tournament":{"ut":[34008],"sids":[140560]},"nba":{"ut":[132],"sids":[142074,131631]},"wnba":{"ut":[486],"sids":[135953]},"nba_summer":{"ut":[15822],"sids":[143296]},"cebl":{"ut":[34582],"sids":[138850]},"phil_mpbl":{"ut":[46391],"sids":[141064]},"china_nbl":{"ut":[47437],"sids":[137982]},"bleague":{"ut":[1502],"sids":[143904,132258]},"indonesia_ibl":{"ut":[14862],"sids":[137422]},"aus_nbl1_east":{"ut":[36457],"sids":[138564]},"aus_nbl1_south":{"ut":[34056],"sids":[138560]},"aus_nbl1_central":{"ut":[33984],"sids":[138562]},"aus_nbl1_north_w":{"ut":[34102],"sids":[138548]},"aus_nbl1_west_w":{"ut":[33990],"sids":[138556]},"aus_big_v":{"ut":[2525],"sids":[140272]},"nznbl":{"ut":[28543],"sids":[137888]},"argentina_lnb":{"ut":[1680],"sids":[146820,135275]},"chile_lnb2":{"ut":[36817],"sids":[139966]},"uruguay_lfb_w":{"ut":[46821],"sids":[141426,130239]},"eurocup":{"ut":[141],"sids":[144180,132244]},"acb":{"ut":[264],"sids":[144766,133541]},"bbl":{"ut":[227],"sids":[144386,132980]},"isl":{"ut":[1197],"sids":[146416,134753,123025]},"spain_primera":{"ut":[1514],"sids":[145230,133465]},"italy_a2":{"ut":[1520],"sids":[145032,133356]},"italy_a1_w":{"ut":[556],"sids":[145038,133294]},"germany_proa":{"ut":[1165],"sids":[143822,132230]},"france_lfb_w":{"ut":[1854],"sids":[145104,133469]},"turkey_tb2l":{"ut":[38919],"sids":[146144,135475]},"plk":{"ut":[263],"sids":[143852,132256]},"england_slb":{"ut":[44375],"sids":[145560]},"croatia_premier":{"ut":[579],"sids":[145606,133815,2485]},"bih_1st":{"ut":[30616],"sids":[146832,135257]},"austria_zweite":{"ut":[35466],"sids":[145106,134277]},"bulgaria_nbl":{"ut":[1920],"sids":[143692,133751]},"nbl_cz":{"ut":[250],"sids":[143712,132248]},"estonia_kml":{"ut":[973],"sids":[141104]},"georgia_super":{"ut":[44947],"sids":[146798,135565]},"iceland_urvalsdeild":{"ut":[14455],"sids":[143408,132250]},"lebanon_1st":{"ut":[30580],"sids":[136003]},"portugal_proliga":{"ut":[41115],"sids":[144294]},"sweden_sbl":{"ut":[277],"sids":[142580,131761]},"fiba_wc":{"ut":[441],"sids":[104911]},"fiba_u20eb_a":{"ut":[893],"sids":[142136,4176]},"fiba_ac":{"ut":[681],"sids":[130071]},"fiba_wc_q_americas":{"ut":[17324],"sids":[120795,84806]},"fiba_wc_q_europe":{"ut":[16882],"sids":[109975]},"aus_wnbl":{"ut":[1506],"sids":[143912]},"china_wcba":{"ut":[2408],"sids":[137302]},"dr_lnb":{"ut":[30142],"sids":[140910]},"germany_dbbl":{"ut":[251],"sids":[144202,133146]},"macedonia_superleague":{"ut":[34476],"sids":[146828,135385]},"norway_blno":{"ut":[26586],"sids":[143830,132182,108027]},"paraguay_lnb":{"ut":[46847],"sids":[140974]},"poland_blk":{"ut":[1916],"sids":[145102,133292]},"russia_premier_w":{"ut":[1201],"sids":[146388,135259,110661]},"slovakia_sbl":{"ut":[1410],"sids":[143894,131847]},"turkey_kbsl":{"ut":[1532],"sids":[145058,134247]},"ukraine_superleague":{"ut":[1528],"sids":[9318]},"fiba_eb_w":{"ut":[659],"sids":[129709]},"bolivia_libobasquet":{"ut":[29170],"sids":[130237]},"costarica_lsb":{"ut":[46431],"sids":[141182]},"czech_w":{"ut":[1484],"sids":[144078,132692,58396]},"korea_w":{"ut":[2402],"sids":[147416,135279]},"thailand_tbl":{"ut":[29184,13683],"sids":[147370,135713]},"czech_republic_cesky_pohar":{"ut":[38287],"sids":[136274]},"international_asia_cup_qualification":{"ut":[32001],"sids":[113314]},"international_u18_ec_div_a":{"ut":[895],"sids":[142134,4208]},"international_u18_ec_div_b":{"ut":[896],"sids":[142140]},"serbia_cup":{"ut":[14961],"sids":[139394]},"usa_nba_cup_2026":{"ut":[40401],"sids":[132444]},"proa":{"ut":[156],"sids":[146090,132978]},"bnxt":{"ut":[36321],"sids":[143220]},"portugal_lfb_w":{"ut":[35412],"sids":[144280,132566]},"el_salvador_lmb":{"ut":[34472],"sids":[140820,129711]},"montenegro_liga":{"ut":[44945],"sids":[146830,135493]},"kazakhstan_champ":{"ut":[48717],"sids":[135661]},"romania_w":{"ut":[35476],"sids":[146662,135499]},"sweden_w":{"ut":[30438],"sids":[143312,131763]},"israel_w":{"ut":[39351],"sids":[146796,135465]},"belarus_premier":{"ut":[35815],"sids":[146794,135285]},"ausnbl":{"ut":[1524],"sids":[142578]},"bcl":{"ut":[304],"sids":[144360,133539]},"euroleague":{"ut":[138],"sids":[143460,130981]},"champions_league":{"ut":[14051],"sids":[143864,132292]},"lba":{"ut":[262],"sids":[144998,133290]},"mexico_lnbp":{"ut":[1472],"sids":[142802]},"korea_kbl":{"ut":[1540],"sids":[145336,132632]},"aus_big_v_w":{"ut":[15121],"sids":[140274]},"aus_nbl1_central_w":{"ut":[33988],"sids":[138552]},"aus_nbl1_east_w":{"ut":[36461],"sids":[138554]},"aus_nbl1_south_w":{"ut":[34104],"sids":[138550]},"aus_nbl1_north":{"ut":[34098],"sids":[138558]},"aus_nbl1_west":{"ut":[33986],"sids":[138566]},"austria_superliga":{"ut":[297],"sids":[143774,132736]},"belgium_top":{"ut":[1492,1934],"sids":[141754,144072,132404]},"chile_lnb":{"ut":[14457],"sids":[140738,114483]},"cba":{"ut":[1566],"sids":[146860,136540]},"taipei_tpbl":{"ut":[35817,44675],"sids":[147344,135607,146862,135469]},"colombia_wplay":{"ut":[34474],"sids":[147098,141148]},"cyprus_div_a":{"ut":[14588],"sids":[146834,134491]},"denmark_bliga":{"ut":[843],"sids":[143820]},"england_slb_w":{"ut":[46865],"sids":[146326,132630]},"finland_koris":{"ut":[226],"sids":[143872,133449]},"prob":{"ut":[1189],"sids":[144442,133044]},"hungary_nb1":{"ut":[20132],"sids":[146040,133461]},"iceland_urvalsdeild_w":{"ut":[14453],"sids":[143410,132252]},"fiba_eb":{"ut":[285],"sids":[129691]},"fiba_eb_q":{"ut":[662],"sids":[88987,2590,1828]},"fiba_ac_w":{"ut":[730],"sids":[129749]},"fiba_intercontinental_cup":{"ut":[1512],"sids":[145274]},"fiba_wc_w":{"ut":[442],"sids":[141348]},"aba":{"ut":[235],"sids":[145818,133631]},"fiba_u20eb_b":{"ut":[894],"sids":[142138]},"united_league":{"ut":[1438],"sids":[145464,133827,121473]},"fiba_wc_q_africa":{"ut":[17304],"sids":[132254]},"iran_super_league":{"ut":[26882],"sids":[147374,124743]},"italy_a2_w":{"ut":[44855],"sids":[145034]},"italy_serb":{"ut":[30574],"sids":[145040]},"japan_w":{"ut":[38213],"sids":[146872,135889]},"jordan_premier":{"ut":[46809],"sids":[137908]},"latvia_lbl":{"ut":[982],"sids":[140946]},"norway_blno_w":{"ut":[48753],"sids":[143844,135281]},"pba":{"ut":[1656,1712,1956],"sids":[140260,143394,122377,135745]},"poland_1liga":{"ut":[26662],"sids":[145350,134019]},"portugal_lpb":{"ut":[1926],"sids":[144292,132568]},"puerto_rico_bsn":{"ut":[31943],"sids":[140514]},"puerto_rico_bsnf":{"ut":[35522],"sids":[146138,134041]},"qatar_league":{"ut":[49222],"sids":[145552,136350]},"romania_ln":{"ut":[1948],"sids":[145622,135559]},"russia_super":{"ut":[33321],"sids":[146324,135287]},"serbia_kls":{"ut":[754],"sids":[146880,134819]},"safrica_bnl":{"ut":[43191],"sids":[142640]},"spain_liga_femenina":{"ut":[1538],"sids":[144566,132790]},"spain_segunda":{"ut":[44949],"sids":[145114,133473]},"swiss_sbl":{"ut":[1938],"sids":[145592]},"swiss_w":{"ut":[35468],"sids":[145594]},"tunisia_champ":{"ut":[30881],"sids":[146752]},"turkey_bsl":{"ut":[519],"sids":[145092,134245]},"turkey_tbl":{"ut":[35430],"sids":[145138]},"uruguay_lub":{"ut":[19980],"sids":[147482,135757]},"ncaaw":{"ut":[21384],"sids":[143516,133208,105255]},"venezuela_sl":{"ut":[34024],"sids":[140076]},"vietnam_vba":{"ut":[34618],"sids":[141366]},"wnba_pre":{"ut":[14458],"sids":[40259]},"brazil_nbb":{"ut":[1562],"sids":[145584,135277]},"ncaa":{"ut":[648],"sids":[143502,132076,117435]},"fiba_wc_q_asia":{"ut":[17788],"sids":[132306]},"lkl":{"ut":[975],"sids":[145348,133717]},"greece_a1_w":{"ut":[14554],"sids":[144588,132638]},"serbia_w":{"ut":[35492],"sids":[146618,135381]},"slovenia_w":{"ut":[48803],"sids":[145462,135289]},"bih_w":{"ut":[35512],"sids":[146804,135379]},"portugal_taca":{"ut":[35647],"sids":[137310]},"china_cba_preseason":{"ut":[33285],"sids":[146288]},"aba_pre":{"ut":[49140],"sids":[145026]},"usa_nba_preseason":{"ut":[2382],"sids":[144932]}};
const _srCache = new Map();
async function srGet(path, maxAgeMs) {
  const hit = _srCache.get(path);
  if (hit && Date.now() - hit.at < (maxAgeMs || 120000)) return hit.data;
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const t = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
  try {
    const r = await fetch(SR_GISMO_BASE + path, ctrl ? { signal: ctrl.signal } : {});
    if (!r.ok) throw new Error("Sportradar HTTP " + r.status);
    const j = await r.json();
    const d = j && j.doc && j.doc[0];
    if (!d || d.event === "exception") throw new Error("Sportradar: " + ((d && d.data && d.data.message) || "no data"));
    _srCache.set(path, { at: Date.now(), data: d.data });
    return d.data;
  } finally { if (t) clearTimeout(t); }
}
function srMatchToEspnCompetition(m, league) {
  if (!m || !m.teams || !m.teams.home || !m.teams.away) return null;
  const st = m.status || {}, sid = Number(st._id), sname = String(st.name || "");
  const res = m.result || {}, per = m.periods || {};
  const notPlayed = !!(m.postponed || m.cancelled || m.canceled || m.abandoned || m.walkover) || /postpon|cancel|abandon|interrupt|delay/i.test(sname);
  const _srNum = (v) => (v === null || v === undefined || v === "" || !bbStrictFinite(v) ? null : Number(v));
  const _srQSum = (k) => { let t = 0, n = 0; Object.keys(per).forEach((pk) => { if (pk !== "ft" && per[pk] && _srNum(per[pk][k]) != null) { t += Number(per[pk][k]); n++; } }); return n ? t : null; };
  const _srScore = (k) => { const r = _srNum(res[k]); if (r != null) return r; const f = per.ft ? _srNum(per.ft[k]) : null; if (f != null) return f; return _srQSum(k); };
  const _srHasScore = _srScore("home") != null && _srScore("away") != null;
  const _srScoresWhole = _srHasScore && Number.isInteger(_srScore("home")) && Number.isInteger(_srScore("away")) && _srScore("home") >= 0 && _srScore("away") >= 0;
  const ended = !notPlayed && _srScoresWhole && srIsCompletedMatchPayload(m);
  const _srCancelled = !!(m.cancelled || m.canceled || m.abandoned || m.walkover) || /cancel|abandon/i.test(sname);
  const _srTerminalWording = String(m.matchstatus || "") === "result" || /\b(after|ended|final|finished|closed|complete|completed)\b/i.test(sname);
  const live = !ended && !notPlayed && !_srTerminalWording && (String(m.matchstatus || "") === "live" || /quarter|half|overtime|pause|break|period|interrupted/i.test(sname)) && sid !== 0;
  const half = live && /halftime|half time|^pause$/i.test(sname) && !/1st half|2nd half/i.test(sname);
  const period = Number(m.p) || 0;
  let clock = "";
  const ti = m.timeinfo || {}, plen = Number(m.periodlength) || 10, olen = Number(m.overtimelength) || 5;
  const feedPeriods = Number(m.numberofperiods);
  const configuredPeriods = (feedPeriods === 2 || feedPeriods === 4) ? feedPeriods : getLeagueRegulationPeriods(league || m.league || m.leagueKey || "");
  const nper = configuredPeriods === 2 || configuredPeriods === 4 ? configuredPeriods : 0;
  const played = Number(ti.played);
  if (live && (nper === 2 || nper === 4) && period > 0 && Number.isFinite(played) && ti.played != null) {  
    const endOfP = period <= nper ? period * plen * 60 : nper * plen * 60 + (period - nper) * olen * 60;
    const rem = endOfP - played;
    if (rem >= 0 && rem <= (period <= nper ? plen : olen) * 60) clock = Math.floor(rem / 60) + ":" + String(Math.floor(rem % 60)).padStart(2, "0");
  }
  /* FIX NOTE [SR-CLOCK-FALLBACK]: the clock was only produced when timeinfo.played was a plain number AND the league's period
     count was already registered, so many live SportRadar games displayed only "Q3" with no time. Accept "mm:ss" strings,
     use timeinfo.remaining when the feed provides it, treat played as in-period time when the cumulative reading is out of
     range, and fall back to four regulation periods when the format is unknown. */
  if (live && !half && !clock && period > 0) {
    const _srSecs = (v) => {
      if (v === null || v === undefined || v === "") return NaN;
      if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
      const t = String(v).trim();
      if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
      const mm = t.match(/^(\d+):(\d{1,2})(?:\.\d+)?$/);
      return mm ? Number(mm[1]) * 60 + Number(mm[2]) : NaN;
    };
    const regN = nper || 4;
    const lenSecs = (period <= regN ? plen : olen) * 60;
    let remSecs = NaN;
    const remainingSecs = _srSecs(ti.remaining);
    if (Number.isFinite(remainingSecs) && remainingSecs >= 0 && remainingSecs <= lenSecs) remSecs = remainingSecs;
    else {
      const pl = _srSecs(ti.played);
      if (Number.isFinite(pl) && pl >= 0) {
        const endOfP2 = period <= regN ? period * plen * 60 : regN * plen * 60 + (period - regN) * olen * 60;
        if (endOfP2 - pl >= 0 && endOfP2 - pl <= lenSecs) remSecs = endOfP2 - pl;
        else if (pl <= lenSecs) remSecs = lenSecs - pl;
      }
    }
    if (Number.isFinite(remSecs)) clock = Math.floor(remSecs / 60) + ":" + String(Math.floor(remSecs % 60)).padStart(2, "0");
  }
  const ls = (side) => {
    const out = [];
    ["p1", "p2", "p3", "p4"].forEach((k) => { if (per[k] && per[k][side] != null) out.push({ value: Number(per[k][side]) }); });
    Object.keys(per).filter((k) => /^(ot|p[5-9])/.test(k) && k !== "ft").sort().forEach((k) => { if (per[k] && per[k][side] != null) out.push({ value: Number(per[k][side]) }); });
    return out;
  };
  const side = (k) => { const t = m.teams[k]; return { homeAway: k, id: String(t.uid || t._id), score: _srScore(k) != null ? String(_srScore(k)) : null,
    team: { id: String(t.uid || t._id), displayName: t.mediumname || t.name || "", shortDisplayName: t.name || "" }, linescores: ls(k) }; };
  return { id: String(m._id), status: { displayClock: half ? "HALF" : clock, period: ended ? Math.max(period, nper) : period,
      type: { completed: ended, state: ended ? "post" : live ? "in" : "pre",
        name: notPlayed ? (_srCancelled ? "STATUS_CANCELED" : "STATUS_POSTPONED") : ended ? "STATUS_FINAL" : half ? "STATUS_HALFTIME" : live ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED",
        description: notPlayed ? (_srCancelled ? "Canceled" : "Postponed") : ended ? "Final" : half ? "Halftime" : live ? sname : "Scheduled", shortDetail: sname } },
    competitors: [side("home"), side("away")] };
}
async function fetchSportradarCompetitionForEvent(league, eventId) {
  const d = await srGet("match_info/" + encodeURIComponent(String(eventId)), 10000);
  const m = d && (d.match || d);
  try {
    const r = (m && m.result) || {};
    const st = String((m && m.matchstatus) || ""), sid = Number(m && m.status && m.status._id);
    if (m && (r.home == null || r.away == null) && (st === "result" || sid === 100 || sid === 110 || sid === 120)) {
      const seasons = [m._seasonid].concat((SR_LEAGUES[(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim())] || {}).sids || []).filter(Boolean);
      for (const sid2 of [...new Set(seasons.map(String))]) {
        let fx = null;
        try { fx = await srGet("stats_season_fixtures2/" + sid2 + "/1", 120000); } catch (_fx) { fx = null; }
        const hit = fx && Array.isArray(fx.matches) ? fx.matches.find((x) => String(x && x._id) === String(m._id || eventId)) : null;
        if (hit && hit.result && hit.result.home != null && hit.result.away != null) {
          return srMatchToEspnCompetition(Object.assign({}, m, { result: hit.result, periods: hit.periods || m.periods }), league);
        }
      }
    }
  } catch (_fb) {}
  return srMatchToEspnCompetition(m, league);
}
async function pollSportradarLiveForLeague(league, eventIds, signal) {
  let didChange = false;
  for (const eid of eventIds || []) {
    if (signal && signal.aborted) break;
    if (!/^\d+$/.test(String(eid))) continue;
    let comp = null;
    try { comp = await fetchSportradarCompetitionForEvent(league, eid); } catch (_e) { comp = null; }
    if (!comp) continue;
    if (comp.status.type.completed) {
      if (g_liveGameStatus.delete(String(eid))) didChange = true;
      if (settlePendingPicksFromCompetition(eid, comp, true)) didChange = true;
      continue;
    }
    const _liveMeta = isEspnCompetitionLive(comp.status);
    bbLiveRemember(eid, comp);
    if (!_liveMeta.live) { if (g_liveGameStatus.delete(String(eid))) didChange = true; continue; }
    const cs = comp.competitors, homeScore = parseFloat(cs[0].score) || 0, awayScore = parseFloat(cs[1].score) || 0;
    const period = Number(comp.status.period || 0), clock = _liveMeta.half ? "HALF" : String(comp.status.displayClock || "");
    const ex = g_liveGameStatus.get(String(eid));
    if (!ex || ex.period !== period || ex.clock !== clock || ex.homeScore !== homeScore || ex.awayScore !== awayScore) {
      g_liveGameStatus.set(String(eid), { period, clock, statusName: comp.status.type.name, league, capturedAt: Date.now(), clockFrozen: false,
        clockSource: "feed", homeScore, awayScore, _expiredAt: ex?._expiredAt ?? null });
      didChange = true;
    }
    if (_liveMeta.half || period >= 1) { if (settlePendingPicksFromCompetition(eid, comp, false)) didChange = true; }
  }
  return didChange;
}
function isSportradarAutoFetchLeague(league) {
  const k = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim());
  if (!SR_LEAGUES[k]) return false;
  if (typeof isEspnAutoFetchLeague === "function" && isEspnAutoFetchLeague(k)) return false;
  if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(k)) return false;
  if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(k)) return false;
  return true;
}
const __srRegPeriodsCache = new Map();
function srRegPeriodsForUtid(utid) {
  const u = String(utid);
  if (__srRegPeriodsCache.has(u)) return __srRegPeriodsCache.get(u);
  let out = null;
  try {
    if (typeof SR_LEAGUES === "object" && typeof getLeagueRegulationPeriods === "function") {
      const seen = new Set();
      Object.keys(SR_LEAGUES).forEach((k) => { if ((SR_LEAGUES[k].ut || []).some((x) => String(x) === u)) seen.add(getLeagueRegulationPeriods(k)); });
      out = seen.size === 1 ? Array.from(seen)[0] : null;  
    }
  } catch (_eRp) { out = null; }
  if (out !== null) __srRegPeriodsCache.set(u, out);  
  return out;
}
function srRegisteredUtidForSeason(league, seasonId) {
  const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
  const sid = String(seasonId == null ? "" : seasonId).trim();
  if (!key || !sid || typeof SR_LEAGUES !== "object" || !SR_LEAGUES[key]) return "";
  const spec = SR_LEAGUES[key], sids = Array.isArray(spec.sids) ? spec.sids.map(String) : [];
  const uts = Array.isArray(spec.ut) ? Array.from(new Set(spec.ut.map(String))) : [];
  if (!sids.includes(sid) || uts.length !== 1) return "";
  const ut = uts[0], utOwners = [], seasonOwners = [];
  Object.keys(SR_LEAGUES).forEach(function (k) {
    const v = SR_LEAGUES[k] || {};
    if ((v.ut || []).some(x => String(x) === ut)) utOwners.push(k);
    if ((v.sids || []).some(x => String(x) === sid)) seasonOwners.push(k);
  });
  if (utOwners.length !== 1 || utOwners[0] !== key || seasonOwners.length !== 1 || seasonOwners[0] !== key) return "";
  return ut;
}
function srMatchStatusText(m) {
  const vals = [];
  const add = (v) => {
    if (v == null) return;
    if (typeof v === "string" || typeof v === "number") vals.push(String(v));
    else if (typeof v === "object") [v.name, v.description, v.short_name, v.shortName, v.value, v.status, v.type].forEach(add);
  };
  add(m && m.status); add(m && m.match_status); add(m && m.matchStatus); add(m && m.matchstatus); add(m && m.status_name);
  return vals.join(" ").toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}
function srIsCompletedMatchPayload(m) {
  if (!m || m.canceled === true || m.cancelled === true || m.postponed === true || m.abandoned === true || m.interrupted === true || m.walkover === true || m.forfeit === true || m.retired === true) return false;
  const text = srMatchStatusText(m);
  if (/\b(cancelled|canceled|postponed|abandoned|interrupted|delayed|walkover|forfeit|retired|suspended|live|started|in progress|not started|scheduled|created|scout abandoned|quarter|half|halftime|half time|pause|break|period)\b/.test(text)) return false;
  const _sid = m.status && typeof m.status === "object" ? m.status._id : null;
  if (_sid !== null && _sid !== undefined && _sid !== "" && [100, 110, 120].indexOf(Number(_sid)) !== -1) return true;
  if (!text) {
    const res = m.result || {};
    const per = m.periods || {};
    const h = Number(res.home), a = Number(res.away);
    if (!(Number.isFinite(h) && Number.isFinite(a) && h > 0 && a > 0 && Number.isInteger(h) && Number.isInteger(a))) return false;
    const sumSide = (side) => {
      let s = 0, n = 0;
      for (let i = 1; i <= 8; i++) {
        const v = per["p" + i] && per["p" + i][side];
        if (v == null || String(v).trim() === "") break;
        const nV = Number(v);
        if (!Number.isFinite(nV) || nV < 0) return null;
        s += nV; n++;
      }
      return n >= 2 ? s : null;
    };
    const sh = sumSide("home"), sa = sumSide("away");
    if (!(sh === h && sa === a)) return false;
    if (m.timeinfo && m.timeinfo.running === true) return false;
    const _startMs = Number(m.time && m.time.uts) * 1000;
    if (Number.isFinite(_startMs) && _startMs > 0 && Date.now() - _startMs < 3 * 3600 * 1000) return false;
    let _nP = 0;
    for (let i = 1; i <= 8; i++) { const v = per["p" + i] && per["p" + i].home; if (v == null || String(v).trim() === "") break; _nP++; }
    let _regPn = null;
    try { _regPn = srRegPeriodsForUtid(m._utid); } catch (_eRp2) { _regPn = null; }
    if ((_regPn === 2 || _regPn === 4) && _nP < _regPn) return false;
    return true;
  }
  return /\b(ended|closed|complete|completed|finished|final|result|after extra time|after overtime|after ot|aet|aot|match after penalties)\b/.test(text);
}
function srNormalizeMatch(m, league, requestedSeasonId) {
  if (!m || !m.teams || !m.teams.home || !m.teams.away) return null;
  const res = m.result || {}, per = m.periods || {};
  const seasonIdRaw = m._seasonid ?? m.seasonId ?? m.season_id ?? requestedSeasonId ?? null;
  const seasonId = seasonIdRaw == null || String(seasonIdRaw).trim() === "" ? null : String(seasonIdRaw).trim();
  const explicitUtid = m._utid ?? m.utid ?? m.uniqueTournamentId ?? m.unique_tournament_id ?? null;
  const registeredUtid = explicitUtid == null || String(explicitUtid).trim() === ""
    ? srRegisteredUtidForSeason(league, seasonId) : String(explicitUtid).trim();
  const eventUtid = registeredUtid == null || String(registeredUtid).trim() === "" ? null : String(registeredUtid).trim();
  const payload = eventUtid == null ? m : Object.assign({}, m, { _utid: eventUtid });
  const _regP = eventUtid == null ? null : srRegPeriodsForUtid(eventUtid);
  const q = (side) => {
    const o = {};
    if (_regP === 2) {
      const vals = [];
      for (let i = 1; i <= 8; i++) { const x = per["p" + i] && per["p" + i][side]; if (x == null || String(x).trim() === "") break; vals.push(Number(x)); }
      if (vals.length < 2 || !vals.every((x) => Number.isFinite(x) && x >= 0)) return null;
      if (vals.length > 2) {
        const fin = Number(res[side]);
        if (!(Number.isFinite(fin) && vals.reduce((a, b) => a + b, 0) === fin)) return null;
        vals.slice(2).forEach((x, i) => { o["ot" + (i + 1)] = x; });
      }
      o.q1 = vals[0]; o.q2 = vals[1];
      return o;
    }
    ["p1", "p2", "p3", "p4"].forEach((p, i) => { if (per[p] && per[p][side] != null) o["q" + (i + 1)] = per[p][side]; });
    return Object.keys(o).length ? o : null;
  };
  const homeScore = res.home ?? (m.home && m.home.score) ?? null;
  const awayScore = res.away ?? (m.away && m.away.score) ?? null;
  const played = srIsCompletedMatchPayload(payload) && bbStrictFinite(homeScore) && bbStrictFinite(awayScore) &&
    Number.isInteger(Number(homeScore)) && Number.isInteger(Number(awayScore)) && Number(homeScore) > 0 && Number(awayScore) > 0;
  const uts = Number(m.time && m.time.uts);
  const venueRaw = m.venue || m.location || m.stadium || m.arena || {};
  const venueName = typeof venueRaw === "string" ? venueRaw : (venueRaw.name || venueRaw.fullName || venueRaw.fullname || venueRaw.title || venueRaw.stadiumName || "");
  const venueCity = typeof venueRaw === "object" && venueRaw ? (venueRaw.city?.name || venueRaw.city || venueRaw.town || "") : "";
  const venueState = typeof venueRaw === "object" && venueRaw ? (venueRaw.state?.name || venueRaw.state || venueRaw.region || "") : "";
  const venueCountry = typeof venueRaw === "object" && venueRaw ? (venueRaw.country?.name || venueRaw.country || "") : "";
  const id = m._id ?? m.id ?? m.eventId ?? m.matchId;
  if (id == null || String(id).trim() === "") return null;
  return {
    id: String(id), srMatchId: String(id), utid: eventUtid, seasonId: seasonId,
    date: Number.isFinite(uts) ? new Date(uts * 1000).toISOString() : (m.date || m.startTime || m.start_time || ""),
    status: played ? "result" : "not-completed", isStarted: played ? 1 : 0, isEnded: played ? 1 : 0,
    home: { code: String(m.teams.home.uid || m.teams.home._id || m.teams.home.id || ""), name: m.teams.home.mediumname || m.teams.home.name || "Home", shortName: m.teams.home.name || "", score: played ? Number(homeScore) : null, quarters: q("home"), regPeriods: _regP === 2 ? 2 : undefined },
    away: { code: String(m.teams.away.uid || m.teams.away._id || m.teams.away.id || ""), name: m.teams.away.mediumname || m.teams.away.name || "Away", shortName: m.teams.away.name || "", score: played ? Number(awayScore) : null, quarters: q("away"), regPeriods: _regP === 2 ? 2 : undefined },
    venue: { name: String(venueName || ""), city: String(venueCity || ""), state: String(venueState || ""), country: String(venueCountry || "") },
  };
}
async function srSeasonIds(league) {
  const spec = SR_LEAGUES[(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim())];
  if (!spec) return [];
  return spec.sids.slice();
}
async function srSeasonMatches(league, preferredSeasonId) {
  const out = [];
  const allIds = await srSeasonIds(league);
  const preferred = preferredSeasonId == null ? "" : String(preferredSeasonId).trim();
  const selectedIds = preferred && allIds.map(String).includes(preferred)
    ? [preferred]
    : allIds.slice(0, 2).map(String);
  for (const sid of selectedIds) {
    try {
      const d = await srGet("stats_season_fixtures2/" + sid, 60000);
      const matches = d && (d.matches || d.events || d.fixtures) || [];
      matches.forEach((m) => { const g = srNormalizeMatch(m, league, sid); if (g) out.push(g); });
    } catch (_e) { srDiagNote("season " + sid, _e); }
  }
  return out;
}
function srResolveTeam(name, games) {
  const raw = String(name || "").trim(); if (!raw) return null;
  if (/^\d+$/.test(raw)) return raw;
  const seen = new Map();
  (games || []).forEach((g) => [g.home, g.away].forEach((t) => { if (t && t.code) { const k = String(t.code); if (!seen.has(k)) seen.set(k, new Set()); [t.name, t.shortName].filter(Boolean).forEach((v) => seen.get(k).add(String(v))); } }));
  const rows = Array.from(seen.entries()).map(([code, names]) => ({ code, names: Array.from(names) }));
  const exact = rows.filter((r) => r.names.some((v) => normalizeTeamName(v) === normalizeTeamName(raw)));
  if (exact.length === 1) return exact[0].code;
  if (exact.length > 1) return null;
  const ranked = rows.map((r) => ({ code: r.code, score: Math.max(0, ...r.names.map((v) => (typeof bbSportyNameScore2 === "function" && typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(raw, v)) ? bbSportyNameScore2(raw, v) : 0)) })).sort((a,b) => b.score-a.score);
  return ranked.length && ranked[0].score >= 0.92 && (!ranked[1] || ranked[0].score-ranked[1].score >= 0.12) ? ranked[0].code : null;
}
var BB_SR_PERIODS_KEY = "BB_SR_PERIODS_V1";
var BB_SR_NONE_TTL_MS = 10 * 60 * 1000;
function srNegCacheActive(c, now) { return !!(c && c.none && Number.isFinite(c.at) && now - c.at >= 0 && now - c.at < BB_SR_NONE_TTL_MS); }
function srPeriodsLoad() { try { var o = JSON.parse(localStorage.getItem(BB_SR_PERIODS_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (_e) { return {}; } }
function srPeriodsSave(o) {
  try {
    var ks = Object.keys(o);
    if (ks.length > 2500) { ks.sort(function (a, b) { return ((o[a] && o[a].at) || 0) - ((o[b] && o[b].at) || 0); }); ks.slice(0, ks.length - 2000).forEach(function (k) { delete o[k]; }); }
    localStorage.setItem(BB_SR_PERIODS_KEY, JSON.stringify(o));
  } catch (_e) { try { localStorage.removeItem(BB_SR_PERIODS_KEY); } catch (_e2) {} }
}
function srDiagNote(label, e) {
  try { const d = window.__bbSrFetchDiag; if (d && Array.isArray(d.errors) && d.errors.length < 6) d.errors.push(label + ": " + String((e && e.message) || e || "failed").slice(0, 80)); } catch (_dn) {}
}
function srNoResultsDiagnosis(games, idA, idB, nameA, nameB) {
  const one = (id, nm) => {
    const mine = (games || []).filter((g) => g && g.home && g.away && id && (String(g.home.code) === String(id) || String(g.away.code) === String(id)));
    const ended = mine.filter((g) => g.isEnded);
    const q4 = ended.filter((g) => srSideHas4(g.home) && srSideHas4(g.away));
    return String(nm || "team") + ": " + mine.length + " loaded, " + ended.length + " finished, " + q4.length + " with Q1-Q4";
  };
  const parts = [one(idA, nameA), one(idB, nameB)];
  const e = window.__srQuarterEnrich;
  if (e && e.need) parts.push("quarter lookup: " + e.need + " needed, " + (e.filled || 0) + " filled, " + (e.failed || 0) + " failed, " + (e.none || 0) + " without quarters");
  const d = window.__bbSrFetchDiag;
  if (d && d.errors && d.errors.length) parts.push("request errors: " + d.errors.join("; "));
  return " (" + parts.join(" | ") + ")";
}
function srSideHas4(sd) {
  var q = sd && sd.quarters; if (!q) return false;
  return ["q1", "q2", "q3", "q4"].every(function (k) { return q[k] != null && String(q[k]).trim() !== "" && bbStrictFinite(q[k]) && Number(q[k]) >= 0; });
}
function srQuartersFromPeriods(per) {
  if (!per) return null;
  var h = [], a = [];
  for (var i = 1; i <= 4; i++) {
    var p = per["p" + i];
    if (!p || p.home == null || p.away == null || !bbStrictFinite(p.home) || !bbStrictFinite(p.away) || Number(p.home) < 0 || Number(p.away) < 0) return null;
    h.push(Number(p.home)); a.push(Number(p.away));
  }
  return { h: h, a: a };
}
async function srEnrichQuarters(games, idA, idB, league) {
  var stats = { need: 0, filled: 0, cached: 0, fetched: 0, failed: 0, none: 0 };
  try {
    if (typeof getLeagueRegulationPeriods === "function" && getLeagueRegulationPeriods(league) !== 4) return stats;  
    var A = String(idA || ""), B = String(idB || "");
    var played = (games || []).filter(function (g) { return g && g.isEnded && g.home && g.away && (g.home.code === A || g.away.code === A || g.home.code === B || g.away.code === B); })
      .sort(function (x, y) { return Date.parse(y.date || 0) - Date.parse(x.date || 0); });
    var want = new Map(), perTeam = { A: 0, B: 0 };
    played.filter(function (g) { return (g.home.code === A || g.away.code === A) && (g.home.code === B || g.away.code === B); }).slice(0, 8).forEach(function (g) { want.set(String(g.id), g); });
    played.forEach(function (g) {  
      var isA = g.home.code === A || g.away.code === A, isB = g.home.code === B || g.away.code === B;
      var takeA = isA && perTeam.A < 18, takeB = isB && perTeam.B < 18;
      if (takeA) perTeam.A++; if (takeB) perTeam.B++;
      if (takeA || takeB) want.set(String(g.id), g);
    });
    played.filter(function (g) { return (g.home.code === A || g.away.code === A) && (g.home.code === B || g.away.code === B); }).slice(0, 6).forEach(function (g) { want.set(String(g.id), g); });
    var cache = srPeriodsLoad(), todo = [], dirty = false, now = Date.now();
    want.forEach(function (g) {
      if (srSideHas4(g.home) && srSideHas4(g.away)) return;
      stats.need++;
      var c = cache[String(g.id)];
      if (c && c.h && c.a) { g.home.quarters = { q1: c.h[0], q2: c.h[1], q3: c.h[2], q4: c.h[3] }; g.away.quarters = { q1: c.a[0], q2: c.a[1], q3: c.a[2], q4: c.a[3] }; stats.cached++; stats.filled++; return; }
      if (srNegCacheActive(c, now)) { stats.none++; return; }
      todo.push(g);
    });
    var idx = 0, deadline = now + 30000;
    async function worker() {
      while (idx < todo.length && Date.now() < deadline) {
        var g = todo[idx++];
        try {
          var d = await srGet("match_info/" + encodeURIComponent(String(g.id)), 600000);
          var m = d && (d.match || d), qs = srQuartersFromPeriods(m && m.periods);
          stats.fetched++;
          if (qs) {
            g.home.quarters = { q1: qs.h[0], q2: qs.h[1], q3: qs.h[2], q4: qs.h[3] }; g.away.quarters = { q1: qs.a[0], q2: qs.a[1], q3: qs.a[2], q4: qs.a[3] };
            cache[String(g.id)] = { h: qs.h, a: qs.a, at: Date.now() }; dirty = true; stats.filled++;
          } else { cache[String(g.id)] = { none: 1, at: Date.now() }; dirty = true; stats.none++; }
        } catch (_one) { stats.failed++; }
      }
    }
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    if (dirty) srPeriodsSave(cache);
  } catch (_e) {}
  return stats;
}
async function srLoadGamesForStats(league, nameA, nameB) {
  const _requestedKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
  if (_requestedKey === "international_fiba_asia_champions_cup" || _requestedKey === "international_fiba_oceania_championship") {
    window.__bbSrCompetitionMappingError = "Sportradar mapping for " + _requestedKey + " is ambiguous: UT 949 / season 6461 is assigned to two distinct competitions. Verified mapping required; no games were loaded.";
    throw new Error(window.__bbSrCompetitionMappingError);
  }
  window.__bbSrCompetitionMappingError = null;
  window.__bbSrFetchDiag = { errors: [] };
  const spec = SR_LEAGUES[_requestedKey] || { ut: [] };
  const uts = new Set((spec.ut || []).map(String));
  const _sameComp = (g) => !!g && g.utid != null && uts.has(String(g.utid));
  const fx = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
  let idA = fx && fx.dataset && fx.dataset.source === "sportradar" ? (String(fx.dataset.home || "") === String(nameA) ? fx.dataset.homeId : String(fx.dataset.away || "") === String(nameA) ? fx.dataset.awayId : "") : "";
  let idB = fx && fx.dataset && fx.dataset.source === "sportradar" ? (String(fx.dataset.home || "") === String(nameB) ? fx.dataset.homeId : String(fx.dataset.away || "") === String(nameB) ? fx.dataset.awayId : "") : "";
  const byId = new Map();
  const mergeExactEvent = (prior, incoming) => {
    if (!prior) return incoming;
    const priorUt = prior.utid == null ? "" : String(prior.utid);
    const incomingUt = incoming.utid == null ? "" : String(incoming.utid);
    if (priorUt && incomingUt && priorUt !== incomingUt) {
      return Object.assign({}, prior, { utid: null, competitionIdentityConflict: true });
    }
    const mergeSide = (a, b) => {
      a = a || {}; b = b || {};
      const out = Object.assign({}, a, b);
      if (b.score == null && a.score != null) out.score = a.score;
      if (!b.quarters && a.quarters) out.quarters = a.quarters;
      return out;
    };
    return Object.assign({}, prior, incoming, {
      id: String(prior.id || incoming.id),
      srMatchId: String(prior.srMatchId || incoming.srMatchId || prior.id || incoming.id),
      utid: incomingUt || priorUt || null,
      seasonId: incoming.seasonId || prior.seasonId || null,
      date: incoming.date || prior.date || "",
      home: mergeSide(prior.home, incoming.home),
      away: mergeSide(prior.away, incoming.away)
    });
  };
  const put = (g) => {
    if (!g || !g.id) return;
    const key = String(g.id);
    byId.set(key, mergeExactEvent(byId.get(key), g));
  };
  const add = (list) => (list || []).forEach((m) => { const g = srNormalizeMatch(m, league); if (g) put(g); });
  let season = [];
  const _preferredSeasonId = fx && fx.dataset && (fx.dataset.seasonId || fx.dataset.seasonid) || "";
  if (!idA || !idB) {
    season = await srSeasonMatches(league, _preferredSeasonId);
    season.forEach(put);
    if (!idA) idA = srResolveTeam(nameA, season);
    if (!idB) idB = srResolveTeam(nameB, season);
  }
  const jobs = [];
  if (idA) jobs.push(srGet("stats_team_lastx/" + idA + "/5").then((d) => add(d && d.matches)).catch((e) => srDiagNote("last games A", e)));
  if (idB) jobs.push(srGet("stats_team_lastx/" + idB + "/5").then((d) => add(d && d.matches)).catch((e) => srDiagNote("last games B", e)));
  if (idA && idB) jobs.push(srGet("stats_team_versus/" + idA + "/" + idB).then((d) => add(d && d.matches)).catch((e) => srDiagNote("head-to-head", e)));
  if (!season.length) {
    jobs.push(srSeasonMatches(league, _preferredSeasonId).then(function (rows) {
      season = rows || [];
      season.forEach(put);
      try { bbQxIngestRows(season.filter(_sameComp), league, "sportradar-season"); } catch (_ingestSeason) {}
    }).catch(function (e) { srDiagNote("season identity enrichment", e); }));
  }
  await Promise.all(jobs);
  let games = Array.from(byId.values());
  try { window.__srQuarterEnrich = await srEnrichQuarters(games.filter(_sameComp), idA, idB, league); } catch (_qen) { window.__srQuarterEnrich = null; }  
  try { bbQxIngestRows(games.filter(_sameComp), league, "sportradar"); } catch (_qx) {}  
  try { bbQxIngestRows((season || []).filter(_sameComp), league, "sportradar-season"); } catch (_qx2) {}
  const leagueOnly = games.filter((g) => uts.has(String(g.utid)));
  const _tgtKey = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim());
  const _utOwners = {};
  Object.keys(SR_LEAGUES).forEach((k) => (SR_LEAGUES[k].ut || []).forEach((u) => { const id = String(u); if (!_utOwners[id]) _utOwners[id] = []; if (!_utOwners[id].includes(k)) _utOwners[id].push(k); }));
  const _utToKey = {};
  Object.keys(_utOwners).forEach((u) => { _utToKey[u] = _utOwners[u].length === 1 ? _utOwners[u][0] : "ambiguous competition ID " + u; });
  const _xl = { A: { scaled: 0, dropped: 0, from: {} }, B: { scaled: 0, dropped: 0, from: {} } };
  const _h2hExtra = [];
  const _isPairGame = (g) => !!(idA && idB && g && g.home && g.away && ((String(g.home.code) === String(idA) && String(g.away.code) === String(idB)) || (String(g.home.code) === String(idB) && String(g.away.code) === String(idA))));
  games = games.filter((g) => {
    const u = g && g.utid != null ? String(g.utid) : "";
    if (u && uts.has(u)) return true;
    if (_isPairGame(g)) {
      /* A meeting of these two teams is kept for H2H even if its competition id is missing or unmapped.
         Only meetings known to belong to a friendly / preseason style competition are left out. */
      const _k = u ? (_utToKey[u] || "") : "";
      const _bad = !!_k && ((typeof bbFixtureLeagueIsNonNormal === "function" && bbFixtureLeagueIsNonNormal(_k)) || (typeof BB_FIXTURE_NON_NORMAL_RE !== "undefined" && BB_FIXTURE_NON_NORMAL_RE.test(_k)));
      if (!_bad) { _h2hExtra.push(g); return false; }
    }
    const side = (g && (g.home && g.home.code === String(idA) || g.away && g.away.code === String(idA))) ? "A" : "B";
    const srcKey = u ? (_utToKey[u] || ("competition " + u)) : "missing competition ID";
    _xl[side].dropped++; _xl[side].from[srcKey] = (_xl[side].from[srcKey] || 0) + 1;
    return false;
  });
  window.__bbCrossLeague = (_xl.A.dropped + _xl.B.dropped) > 0 ? Object.assign(_xl, { target: _tgtKey }) : null;
  try { if (_h2hExtra.length) { await srEnrichQuarters(_h2hExtra, idA, idB, league); } } catch (_xe) {}
  window.__bbSrH2HExtra = { A: String(idA || ""), B: String(idB || ""), games: _h2hExtra };
  const countFor = (id) => games.filter((g) => {
    if (!g || !g.isEnded) return false;
    const isTarget = String(g.home && g.home.code) === String(id) || String(g.away && g.away.code) === String(id);
    const h = Number(g.home && g.home.score), a = Number(g.away && g.away.score);
    return isTarget && Number.isInteger(h) && Number.isInteger(a) && h > 0 && a > 0;
  }).length;
  const needMore = [];
  if (idA && countFor(idA) < 5) needMore.push(["A", idA]);
  if (idB && countFor(idB) < 5) needMore.push(["B", idB]);
  let _deepAdded = 0;
  if (needMore.length) {
    const deeper = await Promise.all(needMore.map(([side, id]) => srGet("stats_team_lastx/" + id + "/5").then((d) => ({ side, id, matches: (d && d.matches) || [] })).catch((e) => { srDiagNote("deep history " + side, e); return { side, id, matches: [] }; })));
    deeper.forEach(({ matches }) => {
      (matches || []).forEach((m) => {
        const g = srNormalizeMatch(m, league);
        if (!g) return;
        const u = g.utid != null ? String(g.utid) : "";
        if (u && uts.has(u) && !byId.has(String(g.id))) { put(g); games.push(g); _deepAdded++; }
      });
    });
    if (_deepAdded > 0) { try { window.__srQuarterEnrich = await srEnrichQuarters(games, idA, idB, league); } catch (_qen2) {} }
  }
  if (idA || idB) {
    games.forEach((g) => { if (fx && fx.dataset) { if (g.home.code === String(idA) || g.away.code === String(idA)) {} } });
  }
  window.__srResolvedIds = { A: idA || null, B: idB || null };
  return games;
}
function srBuildH2H(teamACode, teamBCode, allGames, league) {
  const tA = String(teamACode || ""), tB = String(teamBCode || "");
  if (!tA || !tB) return [];
  let _pool = (allGames || []).slice();
  try {
    const _ex = window.__bbSrH2HExtra;
    if (_ex && String(_ex.A) === tA && String(_ex.B) === tB) {
      const _seen = new Set(_pool.map((g) => String(g.id)));
      (_ex.games || []).forEach((g) => { if (!_seen.has(String(g.id))) _pool.push(g); });
    }
  } catch (_exE) {}
  let _srFeedIds = [];
  try { const _srK = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim(); _srFeedIds = ((SR_LEAGUES[_srK] || {}).ut || []).map(function (u) { return "sportradar:ut:" + String(u); }); } catch (_srE) {}
  const _srSelectedIds = bbH2HSelectedCompetitionIds(league || "", null, _srFeedIds);
  const _diag = { A: tA, B: tB, pair: 0, kept: 0, conflict: 0, unverified: 0 };
  try { window.__bbH2HDiag = _diag; } catch (_dg) {}
  const _res = _pool
    .filter((g) => g.isEnded && new Set([g.home.code, g.away.code]).has(tA) && new Set([g.home.code, g.away.code]).has(tB))
    .map((g) => {
      const homeIsA = g.home.code === tA, sA = homeIsA ? g.home : g.away, sB = homeIsA ? g.away : g.home;
      const _rA = bbH2HRegScore(sA, Number(sA.score)), _rB = bbH2HRegScore(sB, Number(sB.score));
      _diag.pair++; if (_rA.conflict || _rB.conflict) _diag.conflict++; else if (!(_rA.verified && _rB.verified)) _diag.unverified++;
      const _finalA = Number(sA.score), _finalB = Number(sB.score);
      const _h2hPeriods = getLeagueRegulationPeriods(league); const _halves = _h2hPeriods === 2;
      const _h1Of = (sd) => { if (_h2hPeriods !== 2 && _h2hPeriods !== 4) return null; if (!_halves) return bbQuarterH1(sd); const q = sd && (sd.quarters || sd.partials); const v = q ? Number(q.q1 ?? q.partials1) : NaN; return Number.isFinite(v) && v >= 0 ? v : null; };
      const _h2Of = (sd) => { if (!_halves) return null; const q = sd && (sd.quarters || sd.partials); const v = q ? Number(q.q2 ?? q.partials2) : NaN; return Number.isFinite(v) && v >= 0 ? v : null; };
      const h1A = _h1Of(sA), h1B = _h1Of(sB), h2A = _h2Of(sA), h2B = _h2Of(sB);
      const _srActualId = bbH2HEventCompetitionId(g);
      return { id: g.id, eventId: g.id, competition: league, league: league, competitionName: league, competitionClass: "domestic", provider: "sportradar",
        competitionId: _srActualId, competitionScoped: bbH2HVerifyEventCompetition(_srActualId, _srSelectedIds).verified, date: g.date, teamAId: tA, teamBId: tB, scoreA: _finalA, scoreB: _finalB, regUnverified: !(_rA.verified && _rB.verified),
        regulationScoreA: _rA.verified ? _rA.v : null, regulationScoreB: _rB.verified ? _rB.v : null,
        regulationScoreVerified: _rA.verified === true && _rB.verified === true,
        overtime: _rA.verified && _rB.verified ? (_finalA > _rA.v || _finalB > _rB.v) : null,
        h1A: _rA.verified && _rB.verified && h1A != null ? h1A : NaN, h1B: _rA.verified && _rB.verified && h1B != null ? h1B : NaN,
        h2A: _rA.verified && _rB.verified && h2A != null ? h2A : NaN, h2B: _rA.verified && _rB.verified && h2B != null ? h2B : NaN,
        qA: _rA.verified && _rB.verified && _h2hPeriods === 4 ? bbQuartersOf(sA) : null, qB: _rA.verified && _rB.verified && _h2hPeriods === 4 ? bbQuartersOf(sB) : null };
    })
    .filter((g) => Number.isFinite(g.scoreA) && Number.isFinite(g.scoreB) && g.scoreA > 0 && g.scoreB > 0)
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  _diag.kept = _res.length;
  return bbH2HAttachSelectedIds(_res, _srSelectedIds);
}
async function loadFixturesSportradar(league, offset, myToken, absoluteDateKey) {
  const sel = document.getElementById("fixtureSelect");
  const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
  try {
    const games = await srSeasonMatches(league);
    if (myToken !== _fixtureLoadToken) return;
    const events = games
      .filter((g) => !g.isEnded && !g.isStarted && g.date && bbIsFutureFixtureDate(g.date) && getLocalDateKeyFromISO(g.date) === targetLocalKey)
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    if (!events.length) {
      const next = games.filter((g) => !g.isEnded && g.date && Date.parse(g.date) > Date.now()).sort((a, b) => new Date(a.date) - new Date(b.date))[0];
      sel.innerHTML = '<option value="">No upcoming matches' + (next ? " (next: " + new Date(next.date).toLocaleDateString() + ")" : "") + "</option>";
      return;
    }
    sel.innerHTML = '<option value="">— Select match —</option>';
    events.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g.id;
      opt.textContent = formatFixtureTime(g.date) + " — " + g.home.name + " vs " + g.away.name;
      opt.dataset.home = g.home.name; opt.dataset.away = g.away.name;
      opt.dataset.homeId = g.home.code; opt.dataset.awayId = g.away.code;
      opt.dataset.eventDate = g.date; opt.dataset.eventTimestamp = String(Math.round(Date.parse(g.date) / 1000));
      opt.dataset.venueName = String(g.venue?.name || ""); opt.dataset.venueCity = String(g.venue?.city || "");
      opt.dataset.venueState = String(g.venue?.state || ""); opt.dataset.venueCountry = String(g.venue?.country || "");
      opt.dataset.srMatchId = g.srMatchId;
      opt.dataset.source = "sportradar";
      opt.dataset.sourceProvider = "sportradar";
      opt.dataset.competitionId = g.utid != null ? "sportradar:ut:" + String(g.utid) : "";
      opt.dataset.seasonId = g.seasonId != null ? String(g.seasonId) : "";
      sel.appendChild(opt);
    });
  } catch (e) {
    if (myToken !== _fixtureLoadToken) return;
    logDebug("loadFixturesSportradar failed", e);
    sel.innerHTML = '<option value="">Unable to load matches</option>';
  }
}
/* ===================================================================
   BB FIXTURE VERIFY GATE
   Runs after every fixture loader (ESPN / Sportradar / EuroLeague / KBL)
   and BEFORE the match list is shown. A game is only listed when:
     1. it is a normal match (not preseason / friendly / exhibition /
        summer league / all-star / virtual / training etc.), and
     2. it is found on SportyBet with the SAME kickoff time, and
     3. SportyBet has it with the SAME home/away order as the engine.
   Anything SportyBet lists with home and away flipped, anything not on
   SportyBet, anything ambiguous and any error => the game is skipped.
   If SportyBet itself cannot be reached nothing is shown (fail closed).
   Set BB_FIXTURE_VERIFY_ENABLED = false to turn the gate off.
   =================================================================== */
var BB_FIXTURE_VERIFY_ENABLED = true;
var BB_FIXTURE_MAX_KO_DIFF_MS = 90 * 60000;
var BB_FIXTURE_NON_NORMAL_RE = /pre[\s\-_]?season|friendl(?:y|ies)|exhibition|summer[\s\-_]?league|all[\s\-_]?stars?|rising[\s\-_]?stars|celebrity|skills? challenge|three[\s\-_]?point (?:contest|shootout)|slam[\s\-_]?dunk|training|practice|scrimmage|warm[\s\-_]?up|test (?:game|match)|charity|testimonial|virtual|simulated|\bsrl\b|e[\s\-_]?basketball|e[\s\-_]?sports?|\b3\s?x\s?3\b|\b4\s?x\s?4\b/i;
var BB_FIXTURE_NON_NORMAL_LEAGUES = { usa_nba_preseason: 1, wnba_pre: 1, china_cba_preseason: 1, aba_pre: 1, club_friendly: 1, intl_friendly: 1, international_club_friendly_games_women: 1, international_international_friendly_games_women: 1, nba_summer: 1 };
// BB-SECTION-0017-G END | NAME=SPORTRADAR COMPETITION HISTORY QUARTERS AND FIXTURES
// BB-SECTION-0017-H START | NAME=FIXTURE IDENTITY VALIDATION AND MULTI PROVIDER SCHEDULE ROUTING
/* BB-FUNCTION-INVENTORY START | OWNER=BB-SECTION-0017-H | COUNT=32 */
/* F1934 | bbFixtureKindText | BB-SECTION-0017-H | lines 047167-047173 | function declaration | role=fetcher | inputs=(ev, comp) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=join */
/* F1935 | bbFixtureLeagueIsNonNormal | BB-SECTION-0017-H | lines 047174-053356 | function declaration | role=fetcher | inputs=(league) | output=4 value return(s); 4 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=normalizeLeagueKey */
/* F1936 | bbFixtureLocalReject | BB-SECTION-0017-H | lines 047183-047192 | function declaration | role=fetcher | inputs=(o, leagueNonNormal) | output=7 value return(s); 7 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=join, bbNormTeam, parse */
/* F1937 | bbFixtureVerifyAgainstSporty | BB-SECTION-0017-H | lines 047193-047224 | function declaration | role=fetcher | inputs=(o, events, league) | output=11 value return(s); 11 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=parse, bbSportyMatchEvent, now, bbStrictTeamNameMatch, bbSportyNameScore2, join */
/* F1938 | bbVerifyFixtureList | BB-SECTION-0017-H | lines 047225-047293 | function declaration | role=fetcher; async | inputs=(league, sel, myToken) | output=no value returned; 7 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=call, bbFixtureLeagueIsNonNormal, finish, bbSportyGetList, logDebug */
/* F1939 | finish | BB-SECTION-0017-H | lines 047262-047271 | function expression | role=utility | inputs=(placeholder) | output=no value returned; 1 bare return statement(s) | called=YES, 19 static name-based call reference(s) | dependencies=now, engineDebug */
/* F1940 | bbLoadEuroFixturesFromSporty | BB-SECTION-0017-H | lines 047296-047479 | function declaration | role=fetcher; async | inputs=(league, targetLocalKey, myToken, sourceOptions) | output=9 value return(s); 9 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=getIncrowdEuroCompetition, bbSportyGetList, now, setFetchAuditIssues, setStatusHTML, escapeHtml, all, plus 3 more */
/* F1941 | sportBetMs | BB-SECTION-0017-H | lines 047345-047350 | function expression | role=utility | inputs=(raw) | output=2 value return(s); 2 return statement(s) | called=YES, 10 static name-based call reference(s) | dependencies=none statically matched */
/* F1942 | eventLabels | BB-SECTION-0017-H | lines 047351-047361 | function expression | role=event handler | inputs=(ev, detail) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=join */
/* F1943 | labelSummary | BB-SECTION-0017-H | lines 047362-047364 | function expression | role=utility | inputs=(ev) | output=1 value return(s); 1 return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=none statically matched */
/* F1944 | isWantedCompetition | BB-SECTION-0017-H | lines 047365-047370 | function expression | role=utility | inputs=(ev, detail) | output=1 value return(s); 1 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=eventLabels */
/* F1945 | window.bbEuroFixtureScanDownload | BB-SECTION-0017-H | lines 047510-047519 | assigned function expression | role=fetcher | inputs=(none) | output=1 value return(s); 1 return statement(s) | called=NO direct name-based call found; may be callback/export/event/property | dependencies=now */
/* F1946 | loadFixtures | BB-SECTION-0017-H | lines 047492-047534 | function declaration | role=fetcher; async | inputs=(offsetOrDate) | output=no value returned; 5 bare return statement(s) | called=YES, 4 static name-based call reference(s) | dependencies=dateStringToLocalKey, setFixtureDay, bbWipeMatchState, resetCardExtrasOnMatchChange, validateFetchSection, isIncrowdEuroAutoFetchLeague, bbLoadEuroFixturesFromSporty, plus 10 more */
/* F1947 | bbEspnScoreboardUrl | BB-SECTION-0017-H | lines 047535-047545 | function declaration | role=calculation | inputs=(base, dateStr, league) | output=1 value return(s); 1 return statement(s) | called=YES, 6 static name-based call reference(s) | dependencies=normalizeLeagueKey, push, join */
/* F1948 | loadFixturesESPN | BB-SECTION-0017-H | lines 047546-047679 | function declaration | role=fetcher; async | inputs=(league, offset, myToken, absoluteDateKey) | output=no value returned; 7 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=getEspnLeagueSlug, engineDebug, getLocalDateKey, bbShiftDateKey, isUsEspnLeague, proxyFetch, bbEspnScoreboardUrl, plus 1 more */
/* F1949 | bbLabelEligible | BB-SECTION-0017-H | lines 047681-047685 | function declaration | role=utility | inputs=(el) | output=3 value return(s); 3 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1950 | bbLabelCapture | BB-SECTION-0017-H | lines 047686-047696 | function declaration | role=utility | inputs=(none) | output=2 value return(s); 2 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1951 | bbLabelRestore | BB-SECTION-0017-H | lines 047697-047718 | function declaration | role=storage | inputs=(snap) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1952 | setAttr | BB-SECTION-0017-H | lines 047729-047729 | arrow function | role=utility | inputs=(el, a, v) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1953 | bbWipeMatchState | BB-SECTION-0017-H | lines 047719-047775 | function declaration | role=calculation | inputs=(reason) | output=1 value return(s); 1 return statement(s) | called=YES, 5 static name-based call reference(s) | dependencies=unlockFetchBtn, clearSideFields, clearH2HFields, closeDrop, defaultFetchMeta, defaultMassacreFetchContext, defaultInjuryMeta, plus 13 more */
/* F1954 | bbVisibleWipe | BB-SECTION-0017-H | lines 047777-047795 | function declaration | role=utility | inputs=(keepTeams) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 3 static name-based call reference(s) | dependencies=setStatusText, setFetchAuditIssues, resetResultsTable, applyLast5SeriesAlert, renderHeaderErrorState, openSection */
/* F1955 | bbAfterBlank | BB-SECTION-0017-H | lines 047796-047805 | function declaration | role=utility | inputs=(fn) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1956 | bbUpdateFixtureVenueDisplay | BB-SECTION-0017-H | lines 047806-047812 | function declaration | role=fetcher | inputs=(none) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1957 | onFixtureSelect | BB-SECTION-0017-H | lines 047813-047826 | function declaration | role=event handler | inputs=(none) | output=no value returned; 1 bare return statement(s) | called=INDIRECT/event entry; no direct name-based call found | dependencies=bbWipeMatchState, bbUpdateFixtureVenueDisplay, pickFixture, bbPackTouch */
/* F1958 | pickFixture | BB-SECTION-0017-H | lines 047827-047877 | function declaration | role=fetcher | inputs=(homeName, homeId, awayName, awayId, eventDate) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 1 static name-based call reference(s) | dependencies=bbWipeMatchState, fixtureIdentityKey, closeDrop, resetResultsTable, acknowledgeGlobalEngineAlert, setFetchAuditIssues, defaultMassacreFetchContext, plus 9 more */
/* F1959 | bbSettleFetchAlerts | BB-SECTION-0017-H | lines 047878-047888 | function declaration | role=fetcher | inputs=(none) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 1 static name-based call reference(s) | dependencies=triggerGlobalEngineAlert, applyGlobalEngineAlertState */
/* F1960 | fetchESPN | BB-SECTION-0017-H | lines 047889-047899 | function declaration | role=fetcher; async | inputs=(none) | output=1 value return(s); 1 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=bbFetchNoteShow, renderHeaderErrorState, bbFetchWithSporty, bbFetchNoteHide, bbSettleFetchAlerts */
/* F1961 | bbSrFallbackSnapshot | BB-SECTION-0017-H | lines 047900-047918 | function declaration | role=storage | inputs=(keepSide) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=none statically matched */
/* F1962 | bbSrFallbackRestore | BB-SECTION-0017-H | lines 047919-047957 | function declaration | role=storage | inputs=(snap) | output=no value returned; 1 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=split */
/* F1963 | fetchESPN_CORE | BB-SECTION-0017-H | lines 047958-048071 | function declaration | role=fetcher; async | inputs=(none) | output=no value returned; 5 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=defaultMassacreFetchContext, setStatusText, isAutoFetchLeague, isEspnAutoFetchLeague, unlockFetchBtn, setFetchAuditIssues, resetResultsTable, plus 16 more */
/* F1964 | _staleMatch | BB-SECTION-0017-H | lines 048038-048038 | arrow function | role=utility | inputs=(none) | output=implicit expression value | called=YES, 4 static name-based call reference(s) | dependencies=none statically matched */
/* F1965 | _d | BB-SECTION-0017-H | lines 048084-048084 | arrow function | role=utility | inputs=(sd, nm) | output=implicit expression value | called=YES, 2 static name-based call reference(s) | dependencies=join */
/* BB-FUNCTION-INVENTORY END | OWNER=BB-SECTION-0017-H */
function bbFixtureKindText(ev, comp) {
  try {
    var parts = [ev && ev.name, ev && ev.shortName, ev && ev.season && ev.season.slug, ev && ev.seasonType && ev.seasonType.name, comp && comp.type && comp.type.text, comp && comp.type && comp.type.abbreviation];
    [(ev && ev.notes), (comp && comp.notes)].forEach(function (arr) { (Array.isArray(arr) ? arr : []).forEach(function (n) { parts.push(n && (n.headline || n.text || n.shortHeadline)); }); });
    return parts.filter(Boolean).join(" | ").slice(0, 400);
  } catch (_e) { return ""; }
}
function bbFixtureLeagueIsNonNormal(league) {
  try {
    var k = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase();
    if (BB_FIXTURE_NON_NORMAL_LEAGUES[k]) return true;
    if (/preseason|_pre$|friendl|summer_league/.test(k)) return true;
    var o = document.querySelector('#leagueSelect option[value="' + String(league || "").replace(/"/g, "") + '"]');
    return !!(o && BB_FIXTURE_NON_NORMAL_RE.test(String(o.textContent || "")));
  } catch (_e) { return false; }
}
function bbFixtureLocalReject(o, leagueNonNormal) {
  var home = String(o.dataset.home || "").trim(), away = String(o.dataset.away || "").trim();
  if (leagueNonNormal) return "preseason / friendly / non-regular competition";
  if (!home || !away || /^(home|away)$/i.test(home) || /^(home|away)$/i.test(away)) return "team names missing";
  if (typeof bbNormTeam === "function" && bbNormTeam(home).join(" ") === bbNormTeam(away).join(" ")) return "both teams identical";
  if (!Number.isFinite(Date.parse(o.dataset.eventDate || ""))) return "no valid kickoff time";
  if (String(o.dataset.seasonType || "") === "1") return "preseason game (ESPN season type 1)";
  if (BB_FIXTURE_NON_NORMAL_RE.test(String(o.dataset.kindText || "") + " " + home + " " + away)) return "not a normal match (preseason / friendly / exhibition / special)";
  return "";
}
function bbFixtureVerifyAgainstSporty(o, events, league) {
  var home = String(o.dataset.home || ""), away = String(o.dataset.away || "");
  var startMs = Date.parse(o.dataset.eventDate || "");
  var m = bbSportyMatchEvent(events, home, away, startMs, { srMatchId: o.dataset.srMatchId || "", league: league });
  if (!m || !m.event) return { reason: "not listed on SportyBet" };
  if (m.ambiguous) return { reason: "several SportyBet games look alike" };
  var e = m.event, sh = String(e.homeTeamName || ""), sa = String(e.awayTeamName || "");
  var t = Number(e.estimateStartTime) || 0;
  if (!(t > 0)) return { reason: "SportyBet has no kickoff time" };
  if (t <= Date.now()) return { reason: "SportyBet shows it already started" };
  if (Math.abs(t - startMs) > BB_FIXTURE_MAX_KO_DIFF_MS) return { reason: "kickoff time differs from SportyBet" };
  /* Strict identity is mandatory and final. Similarity scores are only a tie-breaker for symmetric names; they can never turn a strict rejection into a match. */
  var strictD = bbStrictTeamNameMatch(home, sh) && bbStrictTeamNameMatch(away, sa);
  var strictR = bbStrictTeamNameMatch(home, sa) && bbStrictTeamNameMatch(away, sh);
  if (!strictD && !strictR) return { reason: "not listed on SportyBet (no team-name match)" };
  if (strictR && !strictD) return { reason: "SportyBet has home and away swapped" };
  if (strictD && strictR) {
    var _dS = Math.min(bbSportyNameScore2(home, sh), bbSportyNameScore2(away, sa)), _rS = Math.min(bbSportyNameScore2(home, sa), bbSportyNameScore2(away, sh));
    if (_rS > _dS + 0.02) return { reason: "SportyBet has home and away swapped" };
    if (!(_dS > _rS + 0.05) && _dS < 1) return { reason: "home/away order cannot be confirmed on SportyBet" };
  }
  var text = [e.__tn, e.__tcat, sh, sa].filter(Boolean).join(" ");
  if (BB_FIXTURE_NON_NORMAL_RE.test(text)) return { reason: "SportyBet lists it as a non-regular match (" + String(e.__tn || "special") + ")" };
  /* Preserve the exact sportsbook fixture identity established by this verification. */
  try {
    o.dataset.sportyEventId = String(e.eventId || "");
    o.dataset.sportyTournamentId = String(e.__tid || e.tournamentId || "");
    o.dataset.sportyTournamentName = String(e.__tn || e.tournamentName || e.competitionName || "");
    o.dataset.sourceProvider = o.dataset.sourceProvider || "cross-provider";
  } catch (_identityWriteError) {}
  return { ok: true, event: e };
}
async function bbVerifyFixtureList(league, sel, myToken) {
  if (!BB_FIXTURE_VERIFY_ENABLED || !sel) return;
  var opts = Array.prototype.filter.call(sel.options, function (o) { return o.value; });
  if (!opts.length) return;
  opts.forEach(function (o) { if (o.parentNode) o.parentNode.removeChild(o); });
  sel.innerHTML = '<option value="">Loading matches...</option>';
  sel.value = "";
  var skipped = [], kept = [];
  var finish = function (placeholder) {
    if (myToken !== _fixtureLoadToken) return;
    sel.innerHTML = "";
    var ph = document.createElement("option"); ph.value = ""; ph.textContent = placeholder; sel.appendChild(ph);
    kept.forEach(function (o) { sel.appendChild(o); });
    sel.value = "";
    try { window.__bbFixtureGate = { league: league, at: Date.now(), total: opts.length, kept: kept.length, skipped: skipped }; } catch (_g) {}
    try { if (typeof engineDebug === "function") engineDebug("Fixture gate: " + kept.length + " kept, " + skipped.length + " skipped", { league: league, skipped: skipped }); } catch (_d) {}
    try { console.info("[FixtureGate]", league, kept.length + " verified,", skipped.length + " skipped", skipped); } catch (_c) {}
  };
  try {
    var nonNormalLeague = bbFixtureLeagueIsNonNormal(league);
    var candidates = [];
    opts.forEach(function (o) {
      var why = bbFixtureLocalReject(o, nonNormalLeague);
      if (why) skipped.push({ match: o.textContent, reason: why }); else candidates.push(o);
    });
    if (!candidates.length) {
      finish("No upcoming matches");
      return;
    }
    var base = (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : "https://thebetceo-engine.ridwantunde636.workers.dev";
    var lst;
    try { lst = await bbSportyGetList(base, BB_SP_LOOKUP_PAGES, false); }
    catch (eList) {
      if (myToken !== _fixtureLoadToken) return;
      candidates.forEach(function (o) { skipped.push({ match: o.textContent, reason: "SportyBet unreachable" }); });
      finish("SportyBet unreachable, matches not verified. Tap Today/Tomorrow to retry");
      return;
    }
    if (myToken !== _fixtureLoadToken) return;
    var events = (lst && lst.events) || [], usedEvent = {}, results = [];
    candidates.forEach(function (o) {
      var r; try { r = bbFixtureVerifyAgainstSporty(o, events, league); } catch (eV) { r = { reason: "verification error" }; }
      results.push({ o: o, r: r });
      if (r && r.ok) { var id = String(r.event.eventId || ""); usedEvent[id] = (usedEvent[id] || 0) + 1; }
    });
    results.forEach(function (x) {
      var o = x.o, r = x.r;
      if (r && r.ok && usedEvent[String(r.event.eventId || "")] > 1) r = { reason: "two fixtures map to one SportyBet game" };
      if (!r || !r.ok) { skipped.push({ match: o.textContent, reason: (r && r.reason) || "failed verification" }); return; }
      o.dataset.sourceHome = String(o.dataset.home || "");
      o.dataset.sourceAway = String(o.dataset.away || "");
      o.dataset.sportyEventId = String(r.event.eventId || "");
      o.dataset.sportyHome = String(r.event.homeTeamName || "");
      o.dataset.sportyAway = String(r.event.awayTeamName || "");
      o.dataset.sportyVerified = "1";
      o.dataset.home = String(r.event.homeTeamName || o.dataset.home || "");
      o.dataset.away = String(r.event.awayTeamName || o.dataset.away || "");
      o.textContent = formatFixtureTime(new Date(Number(r.event.estimateStartTime)).toISOString()) + " — " + o.dataset.home + " vs " + o.dataset.away;
      kept.push(o);
    });
    var note = kept.length ? "— Select match —" : "No upcoming matches";
    finish(note);
  } catch (eGate) {
    if (myToken !== _fixtureLoadToken) return;
    try { logDebug("fixture gate failed", eGate); } catch (_l) {}
    kept.length = 0;
    finish("Could not verify matches on SportyBet. Tap Today/Tomorrow to retry");
  }
}
/* EuroLeague / EuroCup fixtures are enumerated from the complete SportyBet list first.
   Incrowd remains a history / team-code corroborator, never a fixture-list gate. */
async function bbLoadEuroFixturesFromSporty(league, targetLocalKey, myToken, sourceOptions) {
  const sel = document.getElementById("fixtureSelect");
  if (!sel) return { ok: false, count: 0 };
  const meta = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(league) : { competition: "E", label: "EuroLeague" };
  const wantedCode = String(meta.competition || "E").toUpperCase();
  const label = String(meta.label || (wantedCode === "U" ? "EuroCup" : "EuroLeague"));
  const base = (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : "https://thebetceo-engine.ridwantunde636.workers.dev";
  const sourceOpts = Array.isArray(sourceOptions) ? sourceOptions : [];
  try {
    const list = await bbSportyGetList(base, BB_SP_LOOKUP_PAGES, true);
    if (myToken !== _fixtureLoadToken) return { ok: false, stale: true, count: 0 };
    if (!list || !Array.isArray(list.events)) throw new Error("SportyBet returned no event list");
    window.__bbEuroFixtureScan = { version: "BB-SPORTY-EURO-SCAN-1", league: league, label: label, targetLocalDate: targetLocalKey, fetchedAt: Date.now(), pages: Number(list.pages || 0), total: Number(list.total || 0), complete: list.complete === true, rawEvents: list.events.length, labelledCompetitionEvents: 0, dateMatches: 0, futureMatches: 0, malformed: 0, eventDetailsChecked: 0, eventDetailsPassed: 0, eventDetailsFailed: [], loaded: 0, rejectedReasons: [], tournamentLabelCounts: {}, dateEventSamples: [], unscopedDateEventSamples: [], candidateSamples: [] };
    if (list.complete !== true) {
      const reason = "SportyBet's " + label + " fixture list is incomplete (" + Number(list.pages || 0) + " pages scanned; " + Number(list.events.length || 0) + " events). No partial slate was loaded.";
      sel.innerHTML = '<option value="">Incomplete SportyBet fixture list — review issue</option>';
      setFetchAuditIssues([reason]);
      setStatusHTML('<span style="color:#b42318;font-weight:700">⚠ ' + escapeHtml(reason) + '</span>', "err");
      return { ok: false, incomplete: true, count: 0 };
    }
    const sportBetMs = function (raw) {
      const n = Number(raw);
      if (!Number.isFinite(n) || n <= 0) return NaN;
      const ms = n < 100000000000 ? n * 1000 : n;
      return Number.isFinite(new Date(ms).getTime()) ? ms : NaN;
    };
    const eventLabels = function (ev, detail) {
      const objects = [ev || {}, detail || {}];
      const values = [];
      objects.forEach(function (x) {
        values.push(x.__tn, x.__tcat, x.__tsport, x.__tournamentLabel, x.tournamentName, x.competitionName, x.leagueName, x.categoryName,
          x.sportName, x.sport && (x.sport.name || x.sport.label), x.tournament && (x.tournament.name || x.tournament.label),
          x.category && (x.category.name || x.category.label), x.competition && (x.competition.name || x.competition.label),
          x.league && (x.league.name || x.league.label), x.displayTournamentName, x.displayCategoryName);
      });
      return values.filter(Boolean).map(String).join(" | ").toLowerCase();
    };
    const labelSummary = function (ev) {
      return { tournament: String(ev && (ev.__tn || ev.tournamentName || "") || ""), category: String(ev && (ev.__tcat || ev.categoryName || "") || ""), sport: String(ev && (ev.__tsport || ev.sportName || "") || "") };
    };
    const isWantedCompetition = function (ev, detail) {
      const labels = eventLabels(ev, detail);
      const isCup = /euro[\s_-]*cup/.test(labels);
      const isLeague = /euro[\s_-]*league/.test(labels);
      return wantedCode === "U" ? isCup : isLeague && !isCup;
    };
    const dateEvents = list.events.filter(function (ev) {
      if (!ev || BB_FIXTURE_NON_NORMAL_RE.test([ev.__tn, ev.__tcat, ev.__tsport, ev.homeTeamName, ev.awayTeamName].filter(Boolean).join(" "))) return false;
      const start = sportBetMs(ev.estimateStartTime);
      return Number.isFinite(start) && getLocalDateKeyFromISO(new Date(start).toISOString()) === targetLocalKey;
    });
    const scopedEvents = dateEvents.filter(function (ev) { return isWantedCompetition(ev); });
    const labelCounts = {};
    list.events.forEach(function (ev) { const x = labelSummary(ev); const k = [x.tournament || "(no tournament label)", x.category || "(no category label)", x.sport || "(no sport label)"].join(" | "); labelCounts[k] = (labelCounts[k] || 0) + 1; });
    window.__bbEuroFixtureScan.tournamentLabelCounts = labelCounts;
    window.__bbEuroFixtureScan.dateEventSamples = dateEvents.slice(0, 50).map(function (ev) { return { eventId: String(ev.eventId || ""), start: sportBetMs(ev.estimateStartTime), home: String(ev.homeTeamName || ""), away: String(ev.awayTeamName || ""), labels: labelSummary(ev) }; });
    window.__bbEuroFixtureScan.unscopedDateEventSamples = dateEvents.filter(function (ev) { return !isWantedCompetition(ev); }).slice(0, 30).map(function (ev) { return { eventId: String(ev.eventId || ""), home: String(ev.homeTeamName || ""), away: String(ev.awayTeamName || ""), labels: labelSummary(ev) }; });
    window.__bbEuroFixtureScan.labelledCompetitionEvents = scopedEvents.length;
    window.__bbEuroFixtureScan.dateMatches = dateEvents.length;
    window.__bbEuroFixtureScan.futureMatches = scopedEvents.filter(ev => sportBetMs(ev.estimateStartTime) > Date.now()).length;
    const malformed = scopedEvents.filter(function (ev) {
      return !String(ev.eventId || "").trim() || !String(ev.homeTeamName || "").trim() || !String(ev.awayTeamName || "").trim();
    });
    window.__bbEuroFixtureScan.malformed = malformed.length;
    const candidates = scopedEvents.filter(function (ev) {
      const start = sportBetMs(ev.estimateStartTime);
      return String(ev.eventId || "").trim() && String(ev.homeTeamName || "").trim() && String(ev.awayTeamName || "").trim() && Number.isFinite(start) && start > Date.now();
    }).sort(function (a, b) { return sportBetMs(a.estimateStartTime) - sportBetMs(b.estimateStartTime); });
    window.__bbEuroFixtureScan.candidateSamples = candidates.slice(0, 50).map(function (ev) { return { eventId: String(ev.eventId || ""), start: sportBetMs(ev.estimateStartTime), home: String(ev.homeTeamName || ""), away: String(ev.awayTeamName || ""), labels: labelSummary(ev) }; });
    if (malformed.length) {
      const reason = "SportyBet listed " + malformed.length + " " + label + " event(s) for the selected date without a verifiable event ID, both team names, or a future kickoff. No partial slate was loaded.";
      sel.innerHTML = '<option value="">SportyBet fixture identity incomplete — review issue</option>';
      setFetchAuditIssues([reason]); setStatusHTML('<span style="color:#b42318;font-weight:700">⚠ ' + escapeHtml(reason) + '</span>', "err");
      return { ok: false, incomplete: true, count: 0, reason: reason };
    }
    window.__bbEuroFixtureScan.candidateDetails = candidates.length;
    const detailChecks = await Promise.all(candidates.map(async function (ev) {
      const eventId = String(ev.eventId || "").trim();
      try {
        const response = await bbSportyJson(base + "/sporty/event?id=" + encodeURIComponent(eventId), { tries: 3, timeout: 12000 });
        const detail = response && response.data && typeof response.data === "object" ? response.data : null;
        if (!detail) throw new Error("event detail response has no data object");
        const homeList = String(ev.homeTeamName || "").trim(), awayList = String(ev.awayTeamName || "").trim();
        const homeDetail = String(detail.homeTeamName || "").trim(), awayDetail = String(detail.awayTeamName || "").trim();
        const startList = sportBetMs(ev.estimateStartTime), startDetail = sportBetMs(detail.estimateStartTime);
        if (!homeDetail || !awayDetail || !bbStrictTeamNameMatch(homeList, homeDetail) || !bbStrictTeamNameMatch(awayList, awayDetail))
          throw new Error("event detail team identity does not match the list entry");
        if (!Number.isFinite(startList) || !Number.isFinite(startDetail) || startDetail <= Date.now() || Math.abs(startDetail - startList) > 5 * 60 * 1000)
          throw new Error("event detail kickoff is missing, started, or differs from the list by more than five minutes");
        if (detail.eventId != null && String(detail.eventId) !== eventId) throw new Error("event detail ID does not match the requested SportyBet event ID");
        /* The tournament scope is established by the parent tournament of the SportyBet list entry.
           The detail endpoint independently verifies the requested event, both teams and kickoff.
           If the detail has its own explicit competition label, it must not contradict the selected competition. */
        const detailOnlyLabels = [detail.tournamentName, detail.competitionName, detail.leagueName, detail.categoryName, detail.sportName,
          detail.sport && detail.sport.name, detail.tournament && detail.tournament.name, detail.category && detail.category.name,
          detail.competition && detail.competition.name, detail.league && detail.league.name].filter(Boolean).map(String).join(" | ").toLowerCase();
        const detailContradicts = wantedCode === "E" ? /euro[\s_-]*cup/.test(detailOnlyLabels) : /euro[\s_-]*league/.test(detailOnlyLabels) && !/euro[\s_-]*cup/.test(detailOnlyLabels);
        if (!isWantedCompetition(ev, null) || detailContradicts)
          throw new Error("SportyBet list tournament scope or event-detail competition does not verify as " + label);
        _bbSpEventCache[eventId] = { at: Date.now(), js: response };
        return { ok: true, event: ev, detail: detail, eventId: eventId };
      } catch (verifyError) {
        return { ok: false, event: ev, eventId: eventId, reason: String(verifyError && verifyError.message || verifyError || "verification failed") };
      }
    }));
    const failedDetails = detailChecks.filter(function (x) { return !x.ok; });
    window.__bbEuroFixtureScan.eventDetailsChecked = detailChecks.length;
    window.__bbEuroFixtureScan.eventDetailsPassed = detailChecks.length - failedDetails.length;
    window.__bbEuroFixtureScan.eventDetailsFailed = failedDetails.map(x => ({ eventId: x.eventId, reason: x.reason }));
    if (failedDetails.length) {
      const reason = "SportyBet event-detail verification failed for " + failedDetails.length + " of " + candidates.length + " " + label + " fixture(s). No partial slate was loaded. " + failedDetails.slice(0, 4).map(function (x) { return x.eventId + ": " + x.reason; }).join(" | ");
      sel.innerHTML = '<option value="">SportyBet event verification incomplete — review issue</option>';
      setFetchAuditIssues([reason]); setStatusHTML('<span style="color:#b42318;font-weight:700">⚠ ' + escapeHtml(reason) + '</span>', "err");
      try { engineDebug("SportyBet Euro event-detail verification failed", { league: league, failed: failedDetails, candidates: candidates.length }); } catch (_d) {}
      return { ok: false, incomplete: true, count: 0, reason: reason };
    }
    const verifiedCandidates = detailChecks.map(function (x) {
      const ev = x.event;
      ev.__verifiedDetail = x.detail;
      return ev;
    });
    const seen = new Set(), rows = [];
    verifiedCandidates.forEach(function (ev) {
      const eventId = String(ev.eventId || "").trim();
      if (!eventId || seen.has(eventId)) return;
      seen.add(eventId);
      const detail = ev.__verifiedDetail || {};
      /* Use the bookmaker event-detail labels as canonical visible names. Keep list labels separately;
         team identity was already checked against the list entry and kickoff/event identity. */
      const listHome = String(ev.homeTeamName || "").trim(), listAway = String(ev.awayTeamName || "").trim();
      const detailHome = String(detail.homeTeamName || "").trim(), detailAway = String(detail.awayTeamName || "").trim();
      const home = detailHome, away = detailAway;
      const start = sportBetMs(detail.estimateStartTime), iso = new Date(start).toISOString();
      const option = document.createElement("option");
      option.value = eventId;
      option.textContent = formatFixtureTime(iso) + " — " + home + " vs " + away;
      option.dataset.home = home; option.dataset.away = away;
      option.dataset.sportyDetailHome = detailHome; option.dataset.sportyDetailAway = detailAway;
      option.dataset.sportyListHome = listHome; option.dataset.sportyListAway = listAway;
      option.dataset.eventDate = iso; option.dataset.eventTimestamp = String(start);
      option.dataset.source = "sportybet"; option.dataset.sourceProvider = "sportybet";
      option.dataset.sourceEventId = ""; option.dataset.sourceHome = ""; option.dataset.sourceAway = "";
      option.dataset.homeId = ""; option.dataset.awayId = "";
      option.dataset.sportyEventId = eventId; option.dataset.sportyHome = home; option.dataset.sportyAway = away;
      option.dataset.sportyTournamentId = String(ev.__tid || "");
      option.dataset.sportyTournamentName = String(ev.__tn || ""); option.dataset.sportyCategory = String(ev.__tcat || "");
      option.dataset.sportyVerified = "1"; option.dataset.incrowdFeedCompetitionCode = wantedCode;
      option.dataset.kindText = [ev.__tn, ev.__tcat, ev.__tsport].filter(Boolean).join(" | ");
      /* Attach Incrowd history codes only when BOTH team identities and kickoff match. */
      const source = sourceOpts.find(function (o) {
        const sourceStart = Date.parse(o.dataset.eventDate || "");
        return Number.isFinite(sourceStart) && Math.abs(sourceStart - start) <= BB_FIXTURE_MAX_KO_DIFF_MS &&
          (bbStrictTeamNameMatch(home, o.dataset.home || "") || bbEuroAliasMatch(home, o.dataset.home || "")) &&
          (bbStrictTeamNameMatch(away, o.dataset.away || "") || bbEuroAliasMatch(away, o.dataset.away || ""));
      });
      if (source) {
        option.dataset.sourceEventId = String(source.value || "");
        option.dataset.sourceHome = String(source.dataset.home || ""); option.dataset.sourceAway = String(source.dataset.away || "");
        option.dataset.homeId = String(source.dataset.homeId || ""); option.dataset.awayId = String(source.dataset.awayId || "");
      }
      rows.push(option);
    });
    if (myToken !== _fixtureLoadToken) return { ok: false, stale: true, count: 0 };
    sel.innerHTML = "";
    const ph = document.createElement("option"); ph.value = "";
    ph.textContent = rows.length ? "— Select match —" : "No upcoming SportyBet " + label + " fixtures";
    sel.appendChild(ph); rows.forEach(function (o) { sel.appendChild(o); }); sel.value = "";
    window.__bbFixtureGate = { league: league, at: Date.now(), total: verifiedCandidates.length, kept: rows.length, skipped: verifiedCandidates.length - rows.length, source: "sportybet-primary-and-event-detail", complete: true };
    window.__bbEuroFixtureScan.loaded = rows.length;
    window.__bbEuroFixtureScan.rejectedReasons = failedDetails.map(x => ({ eventId: x.eventId, reason: x.reason }));
    if (rows.length !== verifiedCandidates.length) setFetchAuditIssues(["Some verified SportyBet " + label + " entries had duplicate event IDs. Loaded " + rows.length + " of " + verifiedCandidates.length + "."]);
    else setFetchAuditIssues([]);
    setStatusText(rows.length ? (rows.length + " upcoming " + label + " fixtures loaded directly from the complete SportyBet list. Names, event IDs and kickoffs are bookmaker-confirmed.") : ("No upcoming SportyBet " + label + " fixtures for this date."), rows.length ? "ok" : "err");
    try { engineDebug("Euro fixture slate built from SportyBet", { league: league, sourceOptions: sourceOpts.length, candidates: candidates.length, detailVerified: verifiedCandidates.length, kept: rows.length, complete: true, pages: list.pages, total: list.total }); } catch (_d) {}
    return { ok: true, count: rows.length, candidates: candidates.length, complete: true };
  } catch (e) {
    if (myToken !== _fixtureLoadToken) return { ok: false, stale: true, count: 0 };
    const reason = "Could not retrieve a complete SportyBet " + label + " fixture list: " + String(e && e.message || e || "unknown error");
    sel.innerHTML = '<option value="">SportyBet fixture list unavailable</option>';
    setFetchAuditIssues([reason]); setStatusHTML('<span style="color:#b42318;font-weight:700">⚠ ' + escapeHtml(reason) + '</span>', "err");
    try { engineDebug("Euro fixture SportyBet-primary load failed", { league: league, error: reason }); } catch (_d) {}
    return { ok: false, error: reason, count: 0 };
  }
}
if (typeof window !== "undefined") {
  window.bbEuroFixtureScanDownload = function () {
    const report = window.__bbEuroFixtureScan || { version: "BB-SPORTY-EURO-SCAN-1", error: "No EuroLeague/EuroCup SportyBet scan is available in this session." };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "sportybet-euro-fixture-scan-" + Date.now() + ".json";
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return report;
  };
}
async function loadFixtures(offsetOrDate = 0) {
  const myToken = ++_fixtureLoadToken;
  const league = document.getElementById("leagueSelect")?.value || "";
  const toolbar = document.getElementById("fixtureToolbar");
  const sel = document.getElementById("fixtureSelect");
  if (!toolbar || !sel) return;
  const isAbs =
    typeof offsetOrDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(offsetOrDate);
  const offset = isAbs ? 0 : Number(offsetOrDate) || 0;
  const absoluteDateKey = isAbs ? dateStringToLocalKey(offsetOrDate) : "";
  toolbar.style.display = "flex";
  sel.style.display = "block";
  setFixtureDay(isAbs ? offsetOrDate : offset);
  sel.innerHTML = '<option value="">Loading matches...</option>';
  sel.value = "";
  bbWipeMatchState("fixture list reload (Today / Tomorrow / new list)");  
  if (typeof resetCardExtrasOnMatchChange === "function") resetCardExtrasOnMatchChange();
  _lastCardFixtureKey = "";
  validateFetchSection();
  const _isIncrowdEuro = typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league);
  if (_isIncrowdEuro) {
    /* The user-facing slate is obtained and individually re-verified on SportyBet first. Incrowd is fetched later for histories/team-code resolution, never as a fixture-list gate. */
    await bbLoadEuroFixturesFromSporty(league, absoluteDateKey || getLocalDateKey(offset), myToken, []);
    if (myToken !== _fixtureLoadToken) return;
  }   else if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) {
    await loadFixturesKbl(league, offset, myToken, absoluteDateKey);
  }   else if (isEspnAutoFetchLeague(league)) {
    await loadFixturesESPN(league, offset, myToken, absoluteDateKey);
  }   else if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) {
    await loadFixturesSportradar(league, offset, myToken, absoluteDateKey);
  }   else {
    if (myToken !== _fixtureLoadToken) return;
    toolbar.style.display = "none";
    sel.style.display = "none";
    return;
  }
  if (myToken !== _fixtureLoadToken) return;
  if (!_isIncrowdEuro) {
    try { bbPreloadSlate(league, sel); } catch (_bpl) {}        /* worker packs use source event IDs for non-Euro fixtures */
    await bbVerifyFixtureList(league, sel, myToken);
  }
  try { if (myToken === _fixtureLoadToken) bbSlateSporty(league, sel); } catch (_bsp) {}   /* warm the exact SportyBet IDs for every verified game */
}
function bbEspnScoreboardUrl(base, dateStr, league) {
  var urlBase = String(base || "").replace(/\/$/, "");
  var key = "";
  try { key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase(); } catch (_e) { key = String(league || "").toLowerCase(); }
  var isNcaaMen = key === "ncaa" || /\/mens-college-basketball(?:\/|$)/i.test(urlBase);
  var qs = [];
  if (dateStr) qs.push("dates=" + encodeURIComponent(String(dateStr)));
  if (isNcaaMen) qs.push("groups=50");
  qs.push("limit=500");
  return urlBase + "/scoreboard?" + qs.join("&");
}
async function loadFixturesESPN(league, offset, myToken, absoluteDateKey) {
  const sel = document.getElementById("fixtureSelect");
  const leagueSlug = getEspnLeagueSlug(league);
  if (!leagueSlug) {
    if (myToken !== _fixtureLoadToken) return;
    engineDebug("loadFixturesESPN: no ESPN slug for league", { league });
    return;
  }
  const base = "https://site.api.espn.com/apis/site/v2/sports/basketball/" + leagueSlug;
  const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
  const queryDates = [bbShiftDateKey(targetLocalKey, -1), targetLocalKey, bbShiftDateKey(targetLocalKey, 1)].filter(Boolean);
  try {
    if (myToken !== _fixtureLoadToken) return;
    const payloadResults = await Promise.allSettled(
      queryDates.map((dateStr) => {
        const cacheKey = "fixtures:" + league + ":" + dateStr;
        if (_fixtureCache.has(cacheKey)) return _fixtureCache.get(cacheKey);
        const p = proxyFetch(bbEspnScoreboardUrl(base, dateStr, league)).catch((err) => {
          _fixtureCache.delete(cacheKey);
          if (String(err?.message || "").includes("HTTP 400")) return { events: [] };
          throw err;
        });
        cacheSet(_fixtureCache, cacheKey, p);
        return p;
      }),
    );
    const payloads = payloadResults.filter((r) => r.status === "fulfilled").map((r) => r.value);
    if (!payloads.length) throw new Error("All fixture feeds failed");
    if (myToken !== _fixtureLoadToken) return;
    const seen = new Set();
    const merged = [];
    payloads.forEach((data) => {
      const _lgST = data?.leagues?.[0]?.season?.type?.type;
      (data?.events || []).forEach((ev) => {
        if (!ev?.id || seen.has(ev.id)) return;
        seen.add(ev.id);
        if (_lgST != null && ev.__bbLeagueSeasonType == null) { try { ev.__bbLeagueSeasonType = _lgST; } catch (_eLs) {} }
        merged.push(ev);
      });
    });
    const _isMainLeague = typeof isUsEspnLeague === "function" ? isUsEspnLeague(league) : ["nba", "wnba", "wnba_pre", "ncaa", "ncaaw", "nba_gl", "nba_summer"].includes(league);
    if (!merged.length && !_isMainLeague) {
      try {
        const _fbData = await proxyFetch(bbEspnScoreboardUrl(base, "", league)).catch(() => null);
        if (_fbData?.events) {
          _fbData.events.forEach((ev) => {
            if (!ev?.id || seen.has(ev.id)) return;
            seen.add(ev.id);
            merged.push(ev);
          });
        }
      } catch (_fbErr) {
        engineDebug("event merge fallback failed", { error: _fbErr?.message || String(_fbErr) });
      }
    }
    const events = merged
      .filter((ev) => {
        const comp = ev?.competitions?.[0];
        if (!comp || (comp.competitors || []).length < 2) return false;
        const eventTime = new Date(ev.date);
        if (isNaN(eventTime.getTime()) || eventTime.getTime() <= Date.now()) return false;
        if (getLocalDateKeyFromISO(ev.date) !== targetLocalKey) return false;
        {
          const _normalizedSeasonLeague = normalizeLeagueKey(league);
          const _st = Number(ev?.season?.type ?? ev?.__bbLeagueSeasonType);
          if (Number.isFinite(_st)) {
            if ((_normalizedSeasonLeague === "usa_nba_preseason" || _normalizedSeasonLeague === "wnba_pre") && _st !== 1) return false;
            if ((_normalizedSeasonLeague === "nba" || _normalizedSeasonLeague === "wnba") && _st === 1) return false;
          }
        }
        const state = String(comp?.status?.type?.state || "").toLowerCase();
        const statusName = String(comp?.status?.type?.name || "").toUpperCase();
        const isPreGame =
          state === "pre" || statusName === "STATUS_SCHEDULED" || statusName === "STATUS_PRE";
        return isPreGame;
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    if (myToken !== _fixtureLoadToken) return;
    if (!events.length) {
      sel.innerHTML = '<option value="">No upcoming matches</option>';
      return;
    }
    sel.innerHTML = '<option value="">— Select match —</option>';
    events.forEach((ev) => {
      const comp = ev.competitions[0];
      const competitors = comp.competitors || [];
      const home = competitors.find((c) => c.homeAway === "home") || competitors[0];
      const away = competitors.find((c) => c.homeAway === "away") || competitors[1];
      const homeName = home?.team?.displayName || "Home";
      const awayName = away?.team?.displayName || "Away";
      const homeId = home?.team?.id || "";
      const awayId = away?.team?.id || "";
      const tipoff = formatFixtureTime(ev.date);
      const opt = document.createElement("option");
      opt.value = String(ev.id || "");
      opt.textContent = tipoff + " — " + homeName + " vs " + awayName;
      opt.dataset.home = homeName;
      opt.dataset.away = awayName;
      opt.dataset.source = "espn";
      opt.dataset.sourceProvider = "espn";
      opt.dataset.homeId = homeId;
      opt.dataset.awayId = awayId;
      const _fixtureTs = extractSourceEventTimestamp(ev);
      if (_fixtureTs.value) {
        opt.dataset.eventDate = _fixtureTs.value;
        opt.dataset.eventTimestamp = String(ev.startTimestamp ?? ev.timestamp ?? "");
      }   else {
        opt.dataset.eventDate = "";
      }
      const _venueInfo = comp?.venue || ev?.venue || ev?.gameInfo?.venue || {};
      opt.dataset.venueName = _venueInfo?.fullName || _venueInfo?.displayName || _venueInfo?.shortName || _venueInfo?.name || "";
      opt.dataset.venueCity = _venueInfo?.address?.city || _venueInfo?.city?.name || _venueInfo?.city || "";
      opt.dataset.venueState = _venueInfo?.address?.state || _venueInfo?.state?.name || _venueInfo?.state || "";
      opt.dataset.venueCountry = _venueInfo?.address?.country || _venueInfo?.country?.name || _venueInfo?.country || _venueInfo?.address?.countryCode || "";
      opt.dataset.neutralSite = String(!!(ev?.neutralSite === true || comp?.neutralSite === true || comp?.neutralSite === 1 || String(comp?.neutralSite || "").toLowerCase() === "true" || comp?.venue?.neutralSite === true || comp?.venue?.neutral === true));
      const _fixST = bbCoerceSeasonType(ev?.season?.type ?? ev?.seasonType?.type ?? comp?.season?.type ?? ev?.__bbLeagueSeasonType);
      const _fixSeasonId = ev?.season?.id ?? ev?.season?.year ?? comp?.season?.id ?? comp?.season?.year ?? null;
      const _fixTournamentId = ev?.tournament?.id ?? ev?.tournament?.slug ?? ev?.competition?.id ?? ev?.competition?.slug ?? null;
      const _fixCompetitionId = typeof bbEspnCompetitionIdentity === "function"
        ? bbEspnCompetitionIdentity(ev, comp, league, { season: _fixSeasonId, stype: _fixST })
        : "";
      opt.dataset.seasonType = _fixST != null ? String(_fixST) : "";
      opt.dataset.seasonId = _fixSeasonId != null ? String(_fixSeasonId) : "";
      opt.dataset.tournamentId = _fixTournamentId != null ? String(_fixTournamentId) : "";
      opt.dataset.competitionId = _fixCompetitionId || "";
      opt.dataset.kindText = bbFixtureKindText(ev, comp);
      sel.appendChild(opt);
    });
  } catch (e) {
    if (myToken !== _fixtureLoadToken) return;
    logDebug("loadFixturesESPN failed", e);
    sel.innerHTML = '<option value="">Unable to load matches</option>';
  }
}
const BB_LABEL_FORM_SEL = "input,select,textarea,button,option,canvas";
function bbLabelEligible(el) {
  if (!el || el.nodeType !== 1 || el.matches(BB_LABEL_FORM_SEL + ",script,style")) return false;
  if (el.closest("#results,#syndicateDashboard,#dropA,#dropB,select,.team-drop,.dropdown-list,#bbLeaguePickBtn")) return false;
  return !el.querySelector(BB_LABEL_FORM_SEL);
}
function bbLabelCapture() {
  const root = document.querySelector(".wrapper"); if (!root) return null;
  const map = new Map();
  root.querySelectorAll("*").forEach((el) => {
    if (!bbLabelEligible(el)) return;
    if (el.parentElement && map.has(el.parentElement)) return;  
    map.set(el, { html: el.innerHTML, cls: el.getAttribute("class"), style: el.getAttribute("style"), title: el.getAttribute("title"), hidden: el.hidden });
  });
  const all = new Set(root.querySelectorAll("*"));
  return { map, all };
}
function bbLabelRestore(snap) {
  if (!snap) return 0;
  let n = 0;
  const setAttr = (el, a, v) => { if (v == null) { if (el.hasAttribute(a)) { el.removeAttribute(a); n++; } } else if (el.getAttribute(a) !== v) { el.setAttribute(a, v); n++; } };
  snap.map.forEach((d, el) => {
    if (!el.isConnected) return;
    if (el.innerHTML !== d.html) { el.innerHTML = d.html; n++; }
    setAttr(el, "class", d.cls); setAttr(el, "style", d.style); setAttr(el, "title", d.title);
    if (el.hidden !== d.hidden) { el.hidden = d.hidden; n++; }
  });
  const root = document.querySelector(".wrapper");
  if (root) root.querySelectorAll("*").forEach((el) => {  
    if (snap.all.has(el) || !el.isConnected) return;
    if (el.closest("#results,#syndicateDashboard,#dropA,#dropB,select,#bbLeaguePickBtn")) return;
    let p = el.parentElement, ownedByLabel = false;
    while (p && p !== root) { if (snap.map.has(p)) { ownedByLabel = true; break; } p = p.parentElement; }
    if (ownedByLabel) return;  
    if (el.querySelector(BB_LABEL_FORM_SEL) || el.matches(BB_LABEL_FORM_SEL)) return;
    el.remove(); n++;
  });
  return n;
}
function bbWipeMatchState(reason) {
  window.__bbMatchGen = (window.__bbMatchGen || 0) + 1;
  try { if (g_activeFetchController) { g_activeFetchController.abort(); g_activeFetchController = null; } } catch (_e) {}
  window.__espnCoreFetchGen = (window.__espnCoreFetchGen || 0) + 1;
  window.__bbSportyToken = (window.__bbSportyToken || 0) + 1;
  if (window.__engineRunInProgress) {  
    window.__bbRunSeq = (window.__bbRunSeq || 0) + 1;
    window.__engineRunInProgress = false;
    const _rb = document.getElementById("runBtn"); if (_rb) _rb.disabled = false;
  }
  try { unlockFetchBtn(); } catch (_e) {}
  ["teamAName", "teamBName", "ftMarket", "h1Market", "h2Market", "teamAQ1Market", "teamBQ1Market", "teamAMarket", "teamBMarket", "h1TeamAMarket", "h1TeamBMarket", "hqMarket", "lqMarket", "q1Market", "q2Market", "q3Market", "q4Market",
   "minutesOverrideA", "minutesOverrideB", "ssTeamAName", "ssTeamAId", "ssPasteA", "ssTeamBName", "ssTeamBId", "ssPasteB"].forEach((id) => {
    const el = document.getElementById(id); if (el) { el.value = ""; el.style.borderColor = ""; }
  });
  try { clearSideFields("A"); clearSideFields("B"); } catch (_e) {}
  try { clearH2HFields(); } catch (_e) {}
  ["aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag", "aIntegrityTag", "bIntegrityTag"].forEach((id) => { const el = document.getElementById(id); if (el) el.style.display = "none"; });
  try { closeDrop("dropA"); closeDrop("dropB"); } catch (_e) {}
  selectedTeamIds = { A: null, B: null };
  g_lastFetchedTeams = { A: "", B: "" };
  g_fetchMeta = defaultFetchMeta();
  AppState.context.data = defaultMassacreFetchContext();
  AppState.injuries.A = defaultInjuryMeta(); AppState.injuries.B = defaultInjuryMeta();
  try { g_injA = defaultInjuryMeta(); g_injB = defaultInjuryMeta(); } catch (_e) {}
  try { hideInjuryBox("A"); hideInjuryBox("B"); } catch (_e) {}
  try { _schedCache.clear(); _summaryCache.clear(); } catch (_e) {}
  try { _bbRdInflight.forEach((v, k) => { if (v && v.__bbSig && v.__bbSig.aborted) _bbRdInflight.delete(k); }); } catch (_e) {}
  try { _proxyFetchCache.forEach((v, k) => { if (!bbRdCacheable(k, v && v.data)) _proxyFetchCache.delete(k); }); } catch (_e) {}
  try { if (typeof _ssEventStatsCache !== "undefined" && _ssEventStatsCache && _ssEventStatsCache.clear) _ssEventStatsCache.clear(); } catch (_e) {}
  window.__seriesDateCache = {};
  window.__bbSportyLast = null; window.__bbCrossLeague = null; window.__bbSeasonInfo = {}; window.__bbH2HInfo = {};
  window.__lastRunParsed = null; window.__lastRunFinalPicks = null; window.__lastRunFinalLines = null;
  window.__lastRunLeague = null; window.__lastRunFixtureMeta = null;
  _lastCardFixtureKey = "";
  const _xl = document.getElementById("bbCrossLeagueNote"); if (_xl) { _xl.style.display = "none"; _xl.textContent = ""; }
  const _ss = document.getElementById("sportyStatus"); if (_ss) _ss.textContent = "Find the fixture and fill market line fields only.";
  try { resetCardExtrasOnMatchChange(); } catch (_e) {}
  try { acknowledgeGlobalEngineAlert(); } catch (_e) {}
  try { setFetchAuditIssues([]); } catch (_e) {}
  setStatusText("", "");
  resetResultsTable();
  const _dash = document.getElementById("syndicateDashboard"); if (_dash) _dash.remove();
  try { if (typeof applyLast5SeriesAlert === "function") applyLast5SeriesAlert(); } catch (_e) {}
  try { if (typeof updateCardExtraLabels === "function") updateCardExtraLabels(); } catch (_e) {}
  try { validateFetchSection(); } catch (_e) {}
  const _bm = document.getElementById("marketAutoStatus"); if (_bm) { _bm.textContent = ""; _bm.style.color = ""; }
  ["bbCrossLeagueNote", "bbH1EstNote"].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
  try {  
    const _snap = /league/.test(String(reason || "")) ? window.__bbLabelInit : (window.__bbLabelLeague || window.__bbLabelInit);
    window.__bbLabelRestored = bbLabelRestore(_snap);
  } catch (_e) {}
  try { if (window.bbLeaguePicker && typeof window.bbLeaguePicker.refresh === "function") window.bbLeaguePicker.refresh(); } catch (_e) {}
  try { if (typeof AppState !== "undefined" && AppState.ui) AppState.ui.alertNeedsReview = false; if (typeof renderHeaderErrorState === "function") renderHeaderErrorState(); } catch (_e) {}
  try { engineDebug("match state wiped", { reason: reason || "", gen: window.__bbMatchGen }); } catch (_e) {}
  return window.__bbMatchGen;
}
const BB_BLANK_HOLD_MS = 400;
function bbVisibleWipe(keepTeams) {
  const root = document.querySelector(".wrapper") || document;
  root.querySelectorAll("input, textarea").forEach((i) => {
    if (keepTeams && (i.id === "teamAName" || i.id === "teamBName")) return;
    if (i.id === "bbDisableStrictQualification") return;
    if (i.type === "checkbox" || i.type === "radio") i.checked = false; else i.value = "";
    i.style.borderColor = "";
  });
  document.querySelectorAll(".autofill-indicator").forEach((t) => { if (t.id !== "marketLinesOnlyTag") t.style.display = "none"; });
  ["bbCrossLeagueNote", "bbH1EstNote", "syndicateDashboard"].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
  try { setStatusText("", ""); } catch (_e) {}
  try { setFetchAuditIssues([]); } catch (_e) {}
  try { resetResultsTable(); } catch (_e) {}
  const t = document.getElementById("results"); if (t) t.style.display = "none";
  try { if (typeof applyLast5SeriesAlert === "function") applyLast5SeriesAlert(); } catch (_e) {}
  try { if (typeof renderHeaderErrorState === "function") renderHeaderErrorState(); } catch (_e) {}
  ["leagueSection", "marketSection", "teamASection", "teamBSection", "h2hSection", "sofascoreManualSection"].forEach((id) => { try { closeSection(id); } catch (_e) {} });
  try { openSection("espnSection"); } catch (_e) {}
}
function bbAfterBlank(fn) {
  const gen = window.__bbMatchGen || 0;
  const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => setTimeout(cb, 16);
  window.__bbBlankPending = gen;
  raf(() => raf(() => setTimeout(() => {
    if ((window.__bbMatchGen || 0) !== gen) return;  
    window.__bbBlankPending = null;
    try { fn(); } catch (e) { try { logDebug("after-blank loader failed", e); } catch (_e) {} }
  }, BB_BLANK_HOLD_MS)));
}
function bbUpdateFixtureVenueDisplay() {
  /* The visible "Venue:" label was removed on purpose. The engine reads venue / neutral-site data straight from the
     selected fixture option (dataset.venue*, dataset.neutralSite), so nothing needs to be shown or kept in sync here.
     Kept as a harmless no-op because older call sites still invoke it. */
  const stale = document.getElementById("fixtureVenueDisplay");
  if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
}
function onFixtureSelect() {
  const select = document.getElementById("fixtureSelect");
  const opt = select && select.options[select.selectedIndex];
  if (!opt || !opt.value) { bbWipeMatchState("select-match placeholder"); bbUpdateFixtureVenueDisplay(); return; }  
  pickFixture(
    opt.dataset.home || "",
    opt.dataset.homeId || "",
    opt.dataset.away || "",
    opt.dataset.awayId || "",
    opt.dataset.eventDate || "",
  );
  bbUpdateFixtureVenueDisplay();
  try { bbPackTouch(opt); } catch (_bpt) {}   /* top up just this game's pack if it is getting old */
}
function pickFixture(homeName, homeId, awayName, awayId, eventDate) {
  bbWipeMatchState("match change");  
  _lastCardFixtureKey = fixtureIdentityKey(homeName, awayName, eventDate);
  closeDrop("dropA");
  closeDrop("dropB");
  resetResultsTable();
  const _prevDash = document.getElementById("syndicateDashboard");
  if (_prevDash) _prevDash.remove();
  acknowledgeGlobalEngineAlert();
  setFetchAuditIssues([]);
  AppState.context.data = defaultMassacreFetchContext();
  AppState.injuries.A = defaultInjuryMeta();
  AppState.injuries.B = defaultInjuryMeta();
  g_fetchMeta = defaultFetchMeta();
  clearSideFields("A");
  clearSideFields("B");
  clearH2HFields();
  const _pFlds = [
    "ftMarket",
    "h1Market",
    "h2Market",
    "teamAQ1Market",
    "teamBQ1Market",
    "teamAMarket",
    "teamBMarket",
    "h1TeamAMarket",
    "h1TeamBMarket",
    "hqMarket",
    "lqMarket",
    "q1Market",
    "q2Market",
    "q3Market",
    "q4Market",
  ];
  _pFlds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  document.getElementById("teamAName").value = homeName;
  document.getElementById("teamBName").value = awayName;
  selectedTeamIds.A = String(homeId || "");
  selectedTeamIds.B = String(awayId || "");
  if (typeof updateCardExtraLabels === "function") updateCardExtraLabels();
  validateFetchSection();
  accordionOpen("espnSection");
  bbVisibleWipe(true);  
  bbAfterBlank(() => {
    setStatusHTML('<span class="spinner"></span>Match selected. Fetching stats...', "loading");
    window.__bbFixtureFetchP = withErrorBoundary(fetchESPN, "fetchESPN_pickFixture")();  
  });
}
function bbSettleFetchAlerts() {
  try {
    var deferred = window.__bbDeferredAlerts || []; window.__bbDeferredAlerts = [];
    var ok = ["aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed"].every(function (id) {
      var e = document.getElementById(id); return !!(e && String(e.value || "").trim());
    });
    if (!ok && deferred.length) triggerGlobalEngineAlert(deferred[deferred.length - 1]);
    else if (ok) { try { AppState.ui.alertNeedsReview = false; } catch (_a) {} }
    applyGlobalEngineAlertState();
  } catch (_e) {}
}
async function fetchESPN() {
  bbFetchNoteShow("Fetching stats… please wait");
  window.__bbFetchBusy = (window.__bbFetchBusy || 0) + 1;
  try { renderHeaderErrorState(); document.body.classList.remove("engine-alert"); } catch (_h) {}
  try { return await bbFetchWithSporty(fetchESPN_CORE, this, arguments); }
  finally {
    window.__bbFetchBusy = Math.max(0, (window.__bbFetchBusy || 1) - 1);
    bbFetchNoteHide();
    if (!(window.__bbFetchBusy > 0)) bbSettleFetchAlerts();
  }
}
function bbSrFallbackSnapshot(keepSide) {
  if (keepSide !== "A" && keepSide !== "B") return null;
  const lc = keepSide.toLowerCase();
  const dom = {};
  document.querySelectorAll("input[id^='" + lc + "'], textarea[id^='" + lc + "']").forEach((el) => { if (/^[ab][A-Z0-9]/.test(el.id)) dom[el.id] = el.value; });
  const ctx = (typeof AppState !== "undefined" && AppState.context) ? AppState.context.data : null;
  return {
    side: keepSide,
    dom: dom,
    ctxTop: ctx ? Object.assign({}, ctx) : null,
    ctxSide: ctx && ctx[keepSide] ? ctx[keepSide] : null,
    meta: g_fetchMeta && g_fetchMeta[keepSide] ? g_fetchMeta[keepSide] : null,
    injury: typeof AppState !== "undefined" && AppState.injuries ? AppState.injuries[keepSide] : null,
    teamId: selectedTeamIds ? selectedTeamIds[keepSide] : null,
    qxDirect: window.__bbQxDirect ? window.__bbQxDirect[keepSide] || null : null,  
    qxManual: window.__bbQxManual ? window.__bbQxManual[keepSide] : undefined,
    seriesDates: ["ft", "h1"].map((mk) => { const k = typeof _seriesDateCacheKey === "function" ? _seriesDateCacheKey(keepSide, mk, "scored") : ""; return { key: k, dates: k && window.__seriesDateCache ? window.__seriesDateCache[k] : undefined }; }),
  };
}
function bbSrFallbackRestore(snap) {
  if (!snap) return;
  const side = snap.side;
  Object.keys(snap.dom).forEach((id) => { const el = document.getElementById(id); if (el) el.value = snap.dom[id]; });
  if (typeof AppState !== "undefined" && AppState.context) {
    const merged = Object.assign({}, snap.ctxTop || {}, AppState.context.data || {});
    if (snap.ctxSide) merged[side] = snap.ctxSide;
    AppState.context.data = merged;
  }
  if (snap.meta && g_fetchMeta) g_fetchMeta[side] = snap.meta;
  if (snap.injury && typeof AppState !== "undefined" && AppState.injuries) AppState.injuries[side] = snap.injury;
  if (selectedTeamIds) selectedTeamIds[side] = snap.teamId;
  try {
    window.__bbQxDirect = window.__bbQxDirect || { A: null, B: null };
    window.__bbQxDirect[side] = snap.qxDirect || null;
    if (window.__bbQxManual && snap.qxManual !== undefined) window.__bbQxManual[side] = snap.qxManual;
    (snap.seriesDates || []).forEach((e) => { if (e && e.key && window.__seriesDateCache) { if (e.dates === undefined) delete window.__seriesDateCache[e.key]; else window.__seriesDateCache[e.key] = e.dates; } });
  } catch (_eQxRestore) {}
  try {
    const _xl = window.__bbCrossLeague;
    if (_xl && _xl[side]) {
      _xl[side] = { scaled: 0, dropped: 0, from: {} };
      if (!((_xl.A && _xl.A.dropped) || (_xl.B && _xl.B.dropped))) window.__bbCrossLeague = null;
    }
  } catch (_eXl) {}
  try {
    const box = document.getElementById(side === "A" ? "aFTScored" : "bFTScored");
    const domVals = String(box && box.value || "").split(",").map((x) => x.trim()).filter(Boolean).map(Number);
    const ctxArr = snap.ctxSide && snap.ctxSide.overall && Array.isArray(snap.ctxSide.overall.ftScored5) ? snap.ctxSide.overall.ftScored5.map(Number) : [];
    let agree = domVals.length > 0 && ctxArr.length >= domVals.length;
    for (let i = 0; agree && i < domVals.length; i++) if (!(domVals[i] === ctxArr[i])) agree = false;
    if (!agree && domVals.length) {
      const mk = g_fetchMeta[side] || (g_fetchMeta[side] = {});
      ["ft", "h1"].forEach((k) => { mk[k] = { source: "manual", venueReliable: (mk[k] && mk[k].venueReliable) !== false }; });
      const cs = AppState.context.data && AppState.context.data[side];
      if (cs) { cs.dataSourceByMarket = Object.assign({}, cs.dataSourceByMarket || {}, { ft: "manual", h1: "manual" }); cs.dataSource = "manual"; cs.inputIntegrity = null; }
    }
  } catch (_eAgree) {}
}
async function fetchESPN_CORE() {
  const league = document.getElementById("leagueSelect").value;
  const teamAName = document.getElementById("teamAName").value.trim();
  const teamBName = document.getElementById("teamBName").value.trim();
  AppState.context.data = defaultMassacreFetchContext();
  AppState.context.data.league = league;
  const marketFields = [
    "ftMarket",
    "h1Market",
    "h2Market",
    "teamAQ1Market",
    "teamBQ1Market",
    "teamAMarket",
    "teamBMarket",
    "h1TeamAMarket",
    "h1TeamBMarket",
    "hqMarket",
    "lqMarket",
    "q1Market",
    "q2Market",
    "q3Market",
    "q4Market",
  ];
  marketFields.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  if (!teamAName || !teamBName) {
    setStatusText("❌ Enter both team names first.", "err");
    return;
  }
  if (!(typeof isAutoFetchLeague === "function" ? isAutoFetchLeague(league) : isEspnAutoFetchLeague(league))) {
    setStatusText(
      "⛔ Auto-fetch is not available for this league. Use SofaScore / manual entry.",
      "err",
    );
    unlockFetchBtn();
    return;
  }
  const btn = document.getElementById("fetchBtn");
  btn.disabled = true;
  setFetchAuditIssues([]);
  resetResultsTable();
  window.__bbCrossLeague = null;  
  setStatusHTML('<span class="spinner"></span>Fetching stats...', "loading");
  if (g_activeFetchController) {
    g_activeFetchController.abort();
  }
  g_activeFetchController = new AbortController();
  window.__abortSignal = g_activeFetchController.signal;
  const _myMatchGen = window.__bbMatchGen || 0, _mySignal = window.__abortSignal;  
  const _staleMatch = () => (window.__bbMatchGen || 0) !== _myMatchGen || (_mySignal && _mySignal.aborted);
  if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league)) {
    await fetchEuroleagueCore(league, teamAName, teamBName);
  }   else if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) {
    await fetchKblCore(league, teamAName, teamBName);
  }   else if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) {
    await fetchSportradarCore(league, teamAName, teamBName);
  }   else {
    await fetchESPNCore(league, teamAName, teamBName);
    if (_staleMatch()) return;  
    try {
      const _aEmpty = !String((document.getElementById("aFTScored") || {}).value || "").trim();
      const _bEmpty = !String((document.getElementById("bFTScored") || {}).value || "").trim();
      if ((_aEmpty || _bEmpty) && typeof SR_LEAGUES === "object" && SR_LEAGUES[(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim())] && typeof fetchSportradarCore === "function") {
        setStatusHTML('<span class="spinner"></span>ESPN has no recent games for ' + safeText(_aEmpty ? teamAName : teamBName) + ' (exhibition/preseason opponent) — trying Sportradar…', "loading");
        const _keepSide = _aEmpty && !_bEmpty ? "B" : !_aEmpty && _bEmpty ? "A" : "";
        const _keepSnap = bbSrFallbackSnapshot(_keepSide);  
        selectedTeamIds = { A: null, B: null };
        window.__bbSrFallbackSide = _aEmpty && _bEmpty ? "AB" : _aEmpty ? "A" : "B";
        window.__bbSrFallbackKeepSide = _keepSide;  
        try {
          await fetchSportradarCore(league, teamAName, teamBName);
        } finally {
          window.__bbSrFallbackKeepSide = "";
          if (!_staleMatch()) bbSrFallbackRestore(_keepSnap);  
          window.__bbSrFallbackSide = null;
        }
        if (_staleMatch()) return;  
        const _a2 = String((document.getElementById("aFTScored") || {}).value || "").trim(), _b2 = String((document.getElementById("bFTScored") || {}).value || "").trim();
      }
    } catch (_eSrFb) { logDebug("Sportradar fallback failed", _eSrFb); }
  }
  if (_staleMatch()) return;  
  const _needDataIds = ["aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed"];
  const _hasCompleteFtHistory = _needDataIds.every(function (id) {
    const el = document.getElementById(id);
    return !!(el && String(el.value || "").trim());
  });
  const _oldMissingPanel = document.getElementById("bbAskInputs");
  if (_oldMissingPanel) _oldMissingPanel.remove();
  if (!_hasCompleteFtHistory) setStatusText("No data", "err");
  try {  
    let _xn = document.getElementById("bbCrossLeagueNote");
    if (!_xn) { const _fs = document.getElementById("fetchStatus"); if (_fs && _fs.parentNode) { _xn = document.createElement("div"); _xn.id = "bbCrossLeagueNote"; _xn.style.cssText = "font-size:11px;color:#d98a00;margin:4px 0;font-weight:700"; _fs.parentNode.insertBefore(_xn, _fs.nextSibling); } }
    const _x = window.__bbCrossLeague;
    if (_xn) {
      const _d = (sd, nm) => _x && _x[sd] && _x[sd].scaled ? nm + ": " + _x[sd].scaled + " games from other competitions scaled (" + Object.entries(_x[sd].from).map(([k, v]) => k + " x" + v).join(", ") + ")" + (_x[sd].dropped ? ", " + _x[sd].dropped + " dropped" : "") : "";
      const _t = _x ? [_d("A", teamAName), _d("B", teamBName)].filter(Boolean).join(" · ") : "";
      _xn.textContent = "";
      _xn.style.display = "none";
    }
  } catch (_eX) {}
  const _cooldownBtn = document.getElementById("fetchBtn");
  if (_cooldownBtn) {
    _cooldownBtn.disabled = true;
    setTimeout(() => {
      unlockFetchBtn();
    }, 2000);
  }   else {
    unlockFetchBtn();
  }
  window.__abortSignal = null;
}
// BB-SECTION-0017-H END | NAME=FIXTURE IDENTITY VALIDATION AND MULTI PROVIDER SCHEDULE ROUTING
// BB-SECTION-0017-I START | NAME=ESPN EVENT LOOKUP AND FINAL PROVIDER HISTORY FETCH
/* BB-FUNCTION-INVENTORY START | OWNER=BB-SECTION-0017-I | COUNT=11 */
/* F1966 | resolveAutoFetchEventMeta | BB-SECTION-0017-I | lines 048087-048127 | function declaration | role=event handler; async | inputs=(espnBase, teamAId, teamBId, leagueKey) | output=2 value return(s); 2 return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=getLocalDateKey, bbCoerceSeasonType, bbEspnCompetitionIdentity, logDebug */
/* F1967 | fetchESPNCore | BB-SECTION-0017-I | lines 048128-048732 | function declaration | role=fetcher; async | inputs=(league, teamAName, teamBName) | output=no value returned; 3 bare return statement(s) | called=YES, 1 static name-based call reference(s) | dependencies=normalizeLeagueKey, getEspnLeagueSlug, bbNCAAResolvePair, lookupTeamId, validateTeamId, searchTeamFromAPI, espnIntlSofaHint, plus 54 more */
/* F1968 | _espnFetchStillValid | BB-SECTION-0017-I | lines 048164-048176 | function expression | role=fetcher | inputs=(idA, idB) | output=8 value return(s); 8 return statement(s) | called=YES, 3 static name-based call reference(s) | dependencies=none statically matched */
/* F1969 | _fallbackVenueRole | BB-SECTION-0017-I | lines 048241-048244 | arrow function | role=utility | inputs=(side, fallback) | output=2 value return(s); 2 return statement(s) | called=YES, 8 static name-based call reference(s) | dependencies=getFixtureSideRole */
/* F1970 | _loadBothVenue5 | BB-SECTION-0017-I | lines 048288-048309 | arrow function | role=storage; async | inputs=(teamId, teamName, activeVenue, activeStats, fullStats) | output=1 value return(s); 1 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=push, fetchScheduleCore, all */
/* F1971 | isTeamA | BB-SECTION-0017-I | lines 048463-048463 | object function property | role=utility | inputs=(id) | output=implicit expression value | called=YES, 7 static name-based call reference(s) | dependencies=normalizeId */
/* F1972 | isStillValid | BB-SECTION-0017-I | lines 048464-048464 | object function property | role=utility | inputs=(none) | output=implicit expression value | called=YES, 1 static name-based call reference(s) | dependencies=_espnFetchStillValid */
/* F1973 | fetchRoster | BB-SECTION-0017-I | lines 048445-048480 | function declaration | role=fetcher; async | inputs=(teamId) | output=2 value return(s); 2 return statement(s) | called=YES, 2 static name-based call reference(s) | dependencies=proxyFetch */
/* F1974 | _fs | BB-SECTION-0017-I | lines 048480-048481 | arrow function | role=utility | inputs=(n) | output=implicit expression value | called=YES, 8 static name-based call reference(s) | dependencies=find */
/* F1975 | _bindP3SideIdentity | BB-SECTION-0017-I | lines 048645-048668 | arrow function | role=utility | inputs=(side, teamId, stats) | output=no explicit return detected; likely side-effect/callback or implicit external contract | called=YES, 2 static name-based call reference(s) | dependencies=none statically matched */
/* F1976 | _p3VenuePack | BB-SECTION-0017-I | lines 048678-048684 | arrow function | role=utility | inputs=(v) | output=implicit expression value | called=YES, 4 static name-based call reference(s) | dependencies=none statically matched */
/* BB-FUNCTION-INVENTORY END | OWNER=BB-SECTION-0017-I */
async function resolveAutoFetchEventMeta(espnBase, teamAId, teamBId, leagueKey) {
  try {
    const queryDates = [getLocalDateKey(-1), getLocalDateKey(0), getLocalDateKey(1)];
    const payloadResults = await Promise.allSettled(
      queryDates.map((dateStr) =>
        proxyFetch(bbEspnScoreboardUrl(espnBase, dateStr)).catch(() => null),
      ),
    );
    const payloads = payloadResults
      .filter((r) => r.status === "fulfilled" && r.value)
      .map((r) => r.value);
    for (const data of payloads) {
      for (const ev of data?.events || []) {
        const comp = ev?.competitions?.[0];
        const competitors = comp?.competitors || [];
        if (competitors.length < 2) continue;
        const ids = competitors.map((c) => String(c?.team?.id || ""));
        if (ids.includes(String(teamAId)) && ids.includes(String(teamBId))) {
          const seasonType = bbCoerceSeasonType(ev?.season?.type ?? ev?.seasonType?.type ?? comp?.season?.type ?? data?.leagues?.[0]?.season?.type?.type);
          const seasonId = ev?.season?.id ?? ev?.season?.year ?? comp?.season?.id ?? comp?.season?.year ?? null;
          const competitionId = typeof bbEspnCompetitionIdentity === "function"
            ? bbEspnCompetitionIdentity(ev, comp, leagueKey, { season: seasonId, stype: seasonType })
            : "";
          return {
            eventId: String(ev.id || ""),
            eventDate: ev.date || "",
            neutralSite: !!(ev?.neutralSite === true || comp?.neutralSite === true || comp?.neutralSite === 1 || String(comp?.neutralSite || "").toLowerCase() === "true" || comp?.venue?.neutralSite === true || comp?.venue?.neutral === true),
            seasonType,
            seasonId: seasonId == null ? null : String(seasonId),
            tournamentId: (ev?.tournament?.id ?? ev?.tournament?.slug ?? ev?.competition?.id ?? ev?.competition?.slug ?? null),
            competitionId: competitionId || null,
            competitionName: String(ev?.league?.name || ev?.league?.abbreviation || comp?.type?.text || ""),
          };
        }
      }
    }
  } catch (e) {
    logDebug("resolveAutoFetchEventMeta failed", e);
  }
  return null;
}
async function fetchESPNCore(league, teamAName, teamBName) {
  const btn = document.getElementById("fetchBtn");
  if (typeof window.__espnCoreFetchGen !== "number") window.__espnCoreFetchGen = 0;
  const _espnFetchGen = ++window.__espnCoreFetchGen;
  const _espnFetchLeague = String(league || "");
  const _espnFetchNameA = String(teamAName || "").trim();
  const _espnFetchNameB = String(teamBName || "").trim();
  const _espnFetchStillValid = function (idA, idB) {
    if (window.__espnCoreFetchGen !== _espnFetchGen) return false;
    if (window.__abortSignal && window.__abortSignal.aborted) return false;
    const curLeague = (document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value) || _espnFetchLeague;
    if (String(curLeague) !== _espnFetchLeague) return false;
    const curA = String((document.getElementById("teamAName") && document.getElementById("teamAName").value) || "").trim();
    const curB = String((document.getElementById("teamBName") && document.getElementById("teamBName").value) || "").trim();
    if (curA && _espnFetchNameA && curA !== _espnFetchNameA) return false;
    if (curB && _espnFetchNameB && curB !== _espnFetchNameB) return false;
    if (idA != null && selectedTeamIds && selectedTeamIds.A != null && String(selectedTeamIds.A) !== String(idA)) return false;
    if (idB != null && selectedTeamIds && selectedTeamIds.B != null && String(selectedTeamIds.B) !== String(idB)) return false;
    return true;
  };
  try {
    const isNcaa = normalizeLeagueKey(league) === "ncaa";
    const isNcaaW = normalizeLeagueKey(league) === "ncaaw";
    const isWnba = BB_WNBA_FAMILY.has(normalizeLeagueKey(league));
    const isGLeague = normalizeLeagueKey(league) === "nba_gl";
    const _nA = String(teamAName || "").trim();
    const _nB = String(teamBName || "").trim();
    if (!_nA || !_nB || _nA === "undefined" || _nB === "undefined") {
      throw new Error("Enter both team names before fetching.");
    }
    const leagueSlug = getEspnLeagueSlug(league);
    if (!leagueSlug) {
      throw new Error(
        `"${league}" has no ESPN auto-fetch source. Enter stats manually for this league.`,
      );
    }
    const espnBase = `https://site.api.espn.com/apis/site/v2/sports/basketball/${leagueSlug}`;
    let teamAId = null, teamBId = null;
    if (isNcaa || isNcaaW) {
      window.__bbResolvedCompetitionId = null;
      const _ncaaPair = await bbNCAAResolvePair(teamAName, teamBName, league);
      teamAId = _ncaaPair.A; teamBId = _ncaaPair.B;
    } else {
      teamAId = selectedTeamIds.A || lookupTeamId(teamAName, league);
      if (!validateTeamId(teamAId, league)) teamAId = await searchTeamFromAPI(espnBase, teamAName, league);
      if (!validateTeamId(teamAId, league)) teamAId = null;
      teamBId = selectedTeamIds.B || lookupTeamId(teamBName, league);
      if (!validateTeamId(teamBId, league)) teamBId = await searchTeamFromAPI(espnBase, teamBName, league);
      if (!validateTeamId(teamBId, league)) teamBId = null;
    }
    if (!teamAId)
      throw new Error(
        `Can't find "${teamAName}". Try a fuller team name.` + espnIntlSofaHint(league),
      );
    if (!teamBId)
      throw new Error(
        `Can't find "${teamBName}". Try a fuller team name.` + espnIntlSofaHint(league),
      );
    if (String(teamAId) === String(teamBId))
      throw new Error("Team A and Team B cannot be the same team.");
    selectedTeamIds.A = String(teamAId);
    selectedTeamIds.B = String(teamBId);
    window.__bbQxEspnIds = { A: String(teamAId), B: String(teamBId) };
    setStatusHTML('<span class="spinner"></span>Loading game stats...', "loading");
    window.__autoFetchEventMeta = (isNcaa || isNcaaW || getSelectedFixtureOption())
      ? null
      : await resolveAutoFetchEventMeta(espnBase, teamAId, teamBId, league);
    const selectedFixture = getSelectedFixtureOption();
    const _fixtureNeutralSite = !!(selectedFixture?.neutralSite === true || selectedFixture?.venue?.neutral === true || selectedFixture?.comp?.neutralSite === true || selectedFixture?.competition?.neutralSite === true || String(selectedFixture?.dataset?.neutralSite || "").toLowerCase() === "true" || String(selectedFixture?.dataset?.neutral || "").toLowerCase() === "true" || window.__autoFetchEventMeta?.neutralSite === true);
    try {
      window.__bbResolvedSeasonType = null;
      if (isNcaa || isNcaaW) throw new Error("NCAA division schedules carry their own competition identity.");
      let _bbST = bbCoerceSeasonType(selectedFixture?.dataset?.seasonType);
      if (_bbST == null) _bbST = bbCoerceSeasonType(window.__autoFetchEventMeta?.seasonType);
      if (_bbST == null) {
        const _bbTypes = getLeagueFetchRulesForLeague(league)?.h2hScheduleTypes;
        if (Array.isArray(_bbTypes) && _bbTypes.length === 1) _bbST = bbCoerceSeasonType(_bbTypes[0]);
      }
      if (_bbST == null) {
        const _bbSb = await proxyFetch(bbEspnScoreboardUrl(espnBase, "", league)).catch(() => null);
        _bbST = bbCoerceSeasonType(_bbSb?.leagues?.[0]?.season?.type?.type);
      }
      window.__bbResolvedSeasonType = _bbST;
    } catch (_eBbST) { window.__bbResolvedSeasonType = null; }
    const _fallbackVenueRole = (side, fallback) => {
      try { const role = typeof getFixtureSideRole === "function" ? getFixtureSideRole(side) : ""; if (role === "home" || role === "away") return role; } catch (_eVenueRole) {}
      return fallback;
    };
    const teamAVenue = _fixtureNeutralSite ? null : (
      selectedFixture && String(selectedFixture.dataset.homeId || "") === String(teamAId)
        ? "home"
        : selectedFixture && String(selectedFixture.dataset.awayId || "") === String(teamAId)
          ? "away"
          : _fallbackVenueRole("A", "home"));
    const teamBVenue = _fixtureNeutralSite ? null : (
      selectedFixture && String(selectedFixture.dataset.homeId || "") === String(teamBId)
        ? "home"
        : selectedFixture && String(selectedFixture.dataset.awayId || "") === String(teamBId)
          ? "away"
          : _fallbackVenueRole("B", "away"));
    const _useNcaaPath = isNcaa || isNcaaW;
    /* PARALLEL FETCH: the four schedule loads (A, B, A-venue, B-venue) and the H2H scan are independent of each
       other, so they run together instead of one after another. Identical requests are shared through the
       in-flight/promise caches (proxyFetch, _schedCache, _summaryCache). NCAA keeps its original one-at-a-time
       order because that API is rate limited. */
    try { window.__bbPrimedSched = null; window.__bbPrimedH2H = null; if (!_useNcaaPath) await bbPrimeFromWorker(espnBase, league, teamAId, teamBId); } catch (_ePrime) {}
    /* PERF: warm both roster requests now; proxyFetch shares the in-flight/cached promise with the later fetchRoster call. */
    if (!_useNcaaPath) { try { proxyFetch(`${espnBase}/teams/${teamAId}?enable=roster`).catch(() => {}); proxyFetch(`${espnBase}/teams/${teamBId}?enable=roster`).catch(() => {}); } catch (_eWarm) {} }
    let _h2hEarlyP = null;
    if (!_useNcaaPath) {
      _h2hEarlyP = bbFetchH2HWithRetry(espnBase, teamAId, teamBId, league).catch((e) => { logDebug("H2H fetch failed", e); return []; });
    }
    const [aStats, bStats, aVenueStats, bVenueStats] = await (_useNcaaPath
      ? (async () => {
          const _a = await fetchNcaaSchedule(espnBase, teamAId, null, true, league, teamAName);
          const _b = await fetchNcaaSchedule(espnBase, teamBId, null, true, league, teamBName);
          /* Venue split is a local projection of the full verified schedule. Do not
             re-download the same team's schedule for Home and Away subsets. */
          const _av = teamAVenue ? (_a?.venueHistories?.[teamAVenue] || null) : null;
          const _bv = teamBVenue ? (_b?.venueHistories?.[teamBVenue] || null) : null;
          return [_a, _b, _av, _bv];
        })()
      : Promise.all([
          fetchScheduleCore(espnBase, teamAId, league, null, true),
          fetchScheduleCore(espnBase, teamBId, league, null, true),
          teamAVenue ? fetchScheduleCore(espnBase, teamAId, league, teamAVenue, true) : null,
          teamBVenue ? fetchScheduleCore(espnBase, teamBId, league, teamBVenue, true) : null,
        ]));
    /* Last-5 policy: home and away venue histories are each limited to the newest five eligible games.
       Reuse the fixture-relevant venue sample already fetched; retrieve the other venue separately.
       For neutral-site fixtures both five-game venue pools are still collected for reference. */
    const _loadBothVenue5 = async (teamId, teamName, activeVenue, activeStats, fullStats = null) => {
      let home = activeVenue === "home" ? activeStats : null;
      let away = activeVenue === "away" ? activeStats : null;
      if (_useNcaaPath) {
        const venueSource = fullStats && fullStats.venueHistories ? fullStats.venueHistories : (activeStats && activeStats.venueHistories ? activeStats.venueHistories : null);
        /* NCAA's all-venue schedule was fetched once above. Reuse its locally
           filtered home/away ledgers rather than issuing two more provider fetches. */
        if (venueSource) {
          home = venueSource.home || null;
          away = venueSource.away || null;
        } else {
          if (!home) home = null;
          if (!away) away = null;
        }
      } else {
        const jobs = [];
        if (!home) jobs.push(fetchScheduleCore(espnBase, teamId, league, "home", true).then(v => { home = v; }).catch(() => {}));
        if (!away) jobs.push(fetchScheduleCore(espnBase, teamId, league, "away", true).then(v => { away = v; }).catch(() => {}));
        await Promise.all(jobs);
      }
      return { home, away };
    };
    const [aVenueHistory5, bVenueHistory5] = await Promise.all([
      _loadBothVenue5(teamAId, teamAName, teamAVenue, aVenueStats, aStats),
      _loadBothVenue5(teamBId, teamBName, teamBVenue, bVenueStats, bStats),
    ]);
    if (aStats?.scored?.length)
      updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
    if (bStats?.scored?.length)
      updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
    if (aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
    if (bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
    if (aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
    if (bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
    if (!aStats && !bStats)
      throw new Error("No recent schedule data found from ESPN." + bbSchedWhy([teamAId, teamBId]) + espnIntlSofaHint(league));
    AppState.injuries.A = defaultInjuryMeta();
    AppState.injuries.B = defaultInjuryMeta();
    g_fetchMeta = defaultFetchMeta();
    hideInjuryBox("A");
    hideInjuryBox("B");
    clearSideFields("A");
    clearSideFields("B");
    clearH2HFields();
    try {
      window.__bbFixtureNeutral = !!_fixtureNeutralSite;
      if (_fixtureNeutralSite) {
        bbVenueSkipNotice("A", "Neutral site – venue splits skipped");
        bbVenueSkipNotice("B", "Neutral site – venue splits skipped");
      } else {
        if (!(aVenueStats?.scored?.length > 0)) bbVenueSkipNotice("A", "Venue split: fewer than 2 games at this venue – skipped");
        if (!(bVenueStats?.scored?.length > 0)) bbVenueSkipNotice("B", "Venue split: fewer than 2 games at this venue – skipped");
      }
    } catch (_vsn2) {}
    const messages = [];
    if (!_espnFetchStillValid(teamAId, teamBId)) {
      engineDebug("fetchESPNCore: stale/aborted before DOM write — skipping", {
        gen: _espnFetchGen,
        current: window.__espnCoreFetchGen,
      });
      return;
    }
    if (aStats?.scored?.length > 0) {
      document.getElementById("aFTScored").value = aStats.scored.slice(0, 5).join(",");
      if (aStats.allowed?.length > 0)
        document.getElementById("aFTAllowed").value = aStats.allowed.slice(0, 5).join(",");
      if (aVenueStats?.scored?.length > 0 && document.getElementById("aFTScoredHome")) {
        const aVenueSection = document.getElementById("aVenueSplitSection");
        if (aVenueSection) aVenueSection.style.display = "block";
        document.getElementById("aFTScoredHome").parentElement.style.display =
          teamAVenue === "home" ? "block" : "none";
        document.getElementById("aFTAllowedHome").parentElement.style.display =
          teamAVenue === "home" ? "block" : "none";
        document.getElementById("aFTScoredAway").parentElement.style.display =
          teamAVenue === "away" ? "block" : "none";
        document.getElementById("aFTAllowedAway").parentElement.style.display =
          teamAVenue === "away" ? "block" : "none";
        if (teamAVenue === "home") {
          document.getElementById("aFTScoredHome").value = aVenueStats.scored.slice(0, 5).join(",");
          if (aVenueStats.allowed?.length > 0)
            document.getElementById("aFTAllowedHome").value = aVenueStats.allowed.slice(0, 5).join(",");
        }   else if (teamAVenue === "away") {
          document.getElementById("aFTScoredAway").value = aVenueStats.scored.slice(0, 5).join(",");
          if (aVenueStats.allowed?.length > 0)
            document.getElementById("aFTAllowedAway").value = aVenueStats.allowed.slice(0, 5).join(",");
        }
      }
      if (aStats.h1Scored?.length > 0)
        document.getElementById("a1HScored").value = aStats.h1Scored.slice(0, 5).join(",");
      if (aStats.h1Allowed?.length > 0)
        document.getElementById("a1HAllowed").value = aStats.h1Allowed.slice(0, 5).join(",");
      bbWriteH2InputSeries("a2HScored", Array.isArray(aStats.h2Scored) ? aStats.h2Scored.slice(0, 5) : []);
      bbWriteH2InputSeries("a2HAllowed", Array.isArray(aStats.h2Allowed) ? aStats.h2Allowed.slice(0, 5) : []);
      fillVenueMarketInputs("a", aVenueStats, teamAVenue);
    const aTag = document.getElementById("aAutoTag");
      if (aTag) aTag.style.display = aStats.scored.length >= 5 ? "inline" : "none";
      messages.push(`${safeText(teamAName)}: ${aStats.scored.length}/5 complete aligned games` + (Number.isFinite(aStats.completeGames) && aStats.completeGames < 5 ? ` ⚠ valid completed-game sample ${aStats.completeGames}/5 after checking ${aStats.summariesExamined} events` : " ✅"));
    }   else {
      messages.push(`${safeText(teamAName)}: no data ❌`);
    }
    if (bStats?.scored?.length > 0) {
      document.getElementById("bFTScored").value = bStats.scored.slice(0, 5).join(",");
      if (bStats.allowed?.length > 0)
        document.getElementById("bFTAllowed").value = bStats.allowed.slice(0, 5).join(",");
      if (bVenueStats?.scored?.length > 0 && document.getElementById("bFTScoredHome")) {
        const bVenueSection = document.getElementById("bVenueSplitSection");
        if (bVenueSection) bVenueSection.style.display = "block";
        document.getElementById("bFTScoredHome").parentElement.style.display =
          teamBVenue === "home" ? "block" : "none";
        document.getElementById("bFTAllowedHome").parentElement.style.display =
          teamBVenue === "home" ? "block" : "none";
        document.getElementById("bFTScoredAway").parentElement.style.display =
          teamBVenue === "away" ? "block" : "none";
        document.getElementById("bFTAllowedAway").parentElement.style.display =
          teamBVenue === "away" ? "block" : "none";
        if (teamBVenue === "home") {
          document.getElementById("bFTScoredHome").value = bVenueStats.scored.slice(0, 5).join(",");
          if (bVenueStats.allowed?.length > 0)
            document.getElementById("bFTAllowedHome").value = bVenueStats.allowed.slice(0, 5).join(",");
        }   else if (teamBVenue === "away") {
          document.getElementById("bFTScoredAway").value = bVenueStats.scored.slice(0, 5).join(",");
          if (bVenueStats.allowed?.length > 0)
            document.getElementById("bFTAllowedAway").value = bVenueStats.allowed.slice(0, 5).join(",");
        }
      }
      if (bStats.h1Scored?.length > 0)
        document.getElementById("b1HScored").value = bStats.h1Scored.slice(0, 5).join(",");
      if (bStats.h1Allowed?.length > 0)
        document.getElementById("b1HAllowed").value = bStats.h1Allowed.slice(0, 5).join(",");
      bbWriteH2InputSeries("b2HScored", Array.isArray(bStats.h2Scored) ? bStats.h2Scored.slice(0, 5) : []);
      bbWriteH2InputSeries("b2HAllowed", Array.isArray(bStats.h2Allowed) ? bStats.h2Allowed.slice(0, 5) : []);
      fillVenueMarketInputs("b", bVenueStats, teamBVenue);
    const bTag = document.getElementById("bAutoTag");
      if (bTag) bTag.style.display = (bStats.scored && bStats.scored.length >= 5) ? "inline" : "none";
      messages.push(`${safeText(teamBName)}: ${bStats.scored.length}/5 complete aligned games` + (Number.isFinite(bStats.completeGames) && bStats.completeGames < 5 ? ` ⚠ valid completed-game sample ${bStats.completeGames}/5 after checking ${bStats.summariesExamined} events` : " ✅"));
    }   else {
      messages.push(`${safeText(teamBName)}: no data ❌`);
    }
    g_fetchMeta.A = {
      ft: {
        source: _useNcaaPath ? "ncaa-api" : "espn",
        venueReliable: !!aVenueStats?.venueReliable,
      },
      h1: {
        source: _useNcaaPath ? "ncaa-api" : "espn",
        venueReliable: !!aVenueStats?.venueReliable,
      },
      h2: { source: _useNcaaPath ? "ncaa-api" : "espn", venueReliable: !!aVenueStats?.venueReliable,
        availableGames: Array.isArray(aStats?.h2Scored) ? aStats.h2Scored.length : 0 },
    };
    g_fetchMeta.B = {
      ft: {
        source: _useNcaaPath ? "ncaa-api" : "espn",
        venueReliable: !!bVenueStats?.venueReliable,
      },
      h1: {
        source: _useNcaaPath ? "ncaa-api" : "espn",
        venueReliable: !!bVenueStats?.venueReliable,
      },
      h2: { source: _useNcaaPath ? "ncaa-api" : "espn", venueReliable: !!bVenueStats?.venueReliable,
        availableGames: Array.isArray(bStats?.h2Scored) ? bStats.h2Scored.length : 0 },
    };
    setStatusHTML('<span class="spinner"></span>Scanning H2H (2024+ meetings used)...', "loading");
    try { window.__bbAutoH2H = null; } catch (_rstH2) {}  
    let h2hGames = [];
    try {
      const _useNcaaH2HPath = isNcaa || isNcaaW;
      h2hGames = _useNcaaH2HPath
        ? await fetchNcaaH2H(espnBase, teamAId, teamBId, league, aStats, bStats)
        : await _h2hEarlyP;
    } catch (e) {
      logDebug("H2H fetch failed", e);
    }
    {
      const _h2hRes = bbApplyAutoH2HToBoxes(h2hGames, teamAId, {
        isTeamA: (id) => normalizeId(id) === String(teamAId),
        isStillValid: () => _espnFetchStillValid(teamAId, teamBId)
      });
      if (_h2hRes.stale) return;
      messages.push(_h2hRes.message);
      h2hGames = _h2hRes.sameGames;
    }
    setStatusHTML('<span class="spinner"></span>Checking injuries...', "loading");
    const leagueAvgFallback = Math.round((LEAGUE_BASES[league] || LEAGUE_BASES.unknown || 160) / 2);
    const aAvg = aStats?.scored?.length ? avg(aStats.scored) : leagueAvgFallback;
    const bAvg = bStats?.scored?.length ? avg(bStats.scored) : leagueAvgFallback;
    async function fetchRoster(teamId) {
      try {
        const data = await proxyFetch(`${espnBase}/teams/${teamId}?enable=roster`);
        const athletes = data?.team?.athletes || data?.team?.roster || [];
        return athletes
          .map((a) => {
            const _fs = (n) =>
              parseFloat(a.statsSummary?.statistics?.find((s) => s.name === n)?.displayValue || 0);
            const fga = _fs("fieldGoalsAttempted"),
              fta = _fs("freeThrowsAttempted");
            const pts = _fs("points") || _fs("avgPoints");
            const tsa = fga + fta * BB_FT_POSSESSION_COEFFICIENT;
            return {
              name: a.displayName,
              ppg: parseFloat(
                a.statsSummary?.statistics?.find((s) => s.name === "points")?.displayValue || 0,
              ),
              rpg: parseFloat(
                a.statsSummary?.statistics?.find((s) => s.name === "rebounds")?.displayValue || 0,
              ),
              apg: parseFloat(
                a.statsSummary?.statistics?.find((s) => s.name === "assists")?.displayValue || 0,
              ),
              tpm: _fs("threePointFieldGoalsMade"),
              pos: a.position?.abbreviation || "G",
              tsPercent: tsa > 0 ? parseFloat((pts / (2 * tsa)).toFixed(3)) : null,
              minPG: _fs("avgMinutes") || _fs("minutes") || null,
              plusMinus: (function(){ const _pm = _fs("plusMinus"); return Number.isFinite(_pm) ? _pm : null; })(),
            };
          })
          .sort((a, b) => b.ppg - a.ppg)
          .slice(0, 8);
      } catch (e) {
        return [];
      }
    }
    const [rostA, rostB, injALive, injBLive] = await Promise.all([
      _useNcaaPath ? Promise.resolve([]) : fetchRoster(teamAId),
      _useNcaaPath ? Promise.resolve([]) : fetchRoster(teamBId),
      _useNcaaPath ? Promise.resolve(Object.assign(defaultInjuryMeta(), {fetchFailed:true,highUncertainty:true,minutesUnknownDTD:true,availabilityStatus:"NOT_FETCHED_NCAA_SOURCE",source:"unavailable"})) : fetchInjuryMeta(espnBase, teamAId, aAvg, league),
      _useNcaaPath ? Promise.resolve(Object.assign(defaultInjuryMeta(), {fetchFailed:true,highUncertainty:true,minutesUnknownDTD:true,availabilityStatus:"NOT_FETCHED_NCAA_SOURCE",source:"unavailable"})) : fetchInjuryMeta(espnBase, teamBId, bAvg, league),
    ]);
    if (!_espnFetchStillValid(teamAId, teamBId)) return;
    /* NCAA player availability is not supplied by this fetch path. A neutral multiplier
       is not evidence that every player is available. Preserve no point haircut, but
       explicitly carry unknown availability into diagnostics, confidence metadata and UI. */
    AppState.injuries.A = injALive || Object.assign(defaultInjuryMeta(), {fetchFailed:true,highUncertainty:true,minutesUnknownDTD:true,availabilityStatus:"UNAVAILABLE"});
    AppState.injuries.B = injBLive || Object.assign(defaultInjuryMeta(), {fetchFailed:true,highUncertainty:true,minutesUnknownDTD:true,availabilityStatus:"UNAVAILABLE"});
    AppState.context.data = {
      league,
      neutral: _fixtureNeutralSite,
      fixtureMeta: {
        neutralSite: _fixtureNeutralSite,
        eventId: String(selectedFixture?.value || window.__autoFetchEventMeta?.eventId || ""),
        homeTeam: String(selectedFixture?.dataset?.home || teamAName),
        awayTeam: String(selectedFixture?.dataset?.away || teamBName),
        competitionId: window.__bbResolvedCompetitionId || selectedFixture?.dataset?.competitionId || window.__autoFetchEventMeta?.competitionId || null,
        competitionName: window.__bbResolvedCompetitionId ? "NCAA division-verified fixture" : (selectedFixture?.dataset?.competitionName || window.__autoFetchEventMeta?.competitionName || null),
        seasonId: selectedFixture?.dataset?.seasonId || window.__autoFetchEventMeta?.seasonId || null,
        seasonType: selectedFixture?.dataset?.seasonType || window.__autoFetchEventMeta?.seasonType || null,
        tournamentId: selectedFixture?.dataset?.tournamentId || window.__autoFetchEventMeta?.tournamentId || null
      },
      eventDate: String(selectedFixture?.dataset?.eventDate || ""),
      A: {
        inputIntegrity: aStats?.inputIntegrity || null,
        overall: aStats
          ? {
              ...aStats,
              ftScored5: aStats.scored5 || aStats.scored || [],
              ftAllowed5: aStats.allowed5 || aStats.allowed || [],
              ftScoredDates5: (aStats.scoredDates || aStats.ftScoredDates || []).slice(0, 5),
              ftAllowedDates5: (aStats.allowedDates || aStats.ftAllowedDates || []).slice(0, 5),
              ftScored5: aStats.scored5 || aStats.scored || [], ftAllowed5: aStats.allowed5 || aStats.allowed || [],
              ftScoredDates5: aStats.scoredDates5 || aStats.scoredDates || [], ftAllowedDates5: aStats.allowedDates5 || aStats.allowedDates || [],
              eventIds5: aStats.eventIds5 || aStats.eventIds || [], gameRows5: aStats.overallGameRows5 || aStats.overallGameRows || [],
              h1Scored5: aStats.h1Scored5 || aStats.h1Scored || [], h1Allowed5: aStats.h1Allowed5 || aStats.h1Allowed || [],
              h1ScoredDates5: aStats.h1ScoredDates5 || aStats.h1ScoredDates || [], h1AllowedDates5: aStats.h1AllowedDates5 || aStats.h1AllowedDates || [],
            }
          : null,
        roster: rostA || [],
        rosterAvailabilityStatus: _useNcaaPath ? "NOT_FETCHED_NCAA_SOURCE" : (Array.isArray(rostA) && rostA.length ? "FETCHED" : "UNKNOWN_OR_EMPTY"),
        venue: aVenueStats
          ? {
              ...aVenueStats,
              ftScored5: aVenueStats.scored5 || [],
              ftAllowed5: aVenueStats.allowed5 || [],
              ftScoredDates5: (aVenueStats.scoredDates || aVenueStats.ftScoredDates || []).slice(0, 5),
              ftAllowedDates5: (aVenueStats.allowedDates || aVenueStats.ftAllowedDates || []).slice(0, 5),
              ftScored5: aVenueStats.scored5 || aVenueStats.scored || [], ftAllowed5: aVenueStats.allowed5 || aVenueStats.allowed || [],
              ftScoredDates5: aVenueStats.scoredDates5 || aVenueStats.scoredDates || [], ftAllowedDates5: aVenueStats.allowedDates5 || aVenueStats.allowedDates || [],
              h1Scored5: aVenueStats.h1Scored5 || aVenueStats.h1Scored || [], h1Allowed5: aVenueStats.h1Allowed5 || aVenueStats.h1Allowed || [],
              h1ScoredDates5: aVenueStats.h1ScoredDates5 || aVenueStats.h1ScoredDates || [], h1AllowedDates5: aVenueStats.h1AllowedDates5 || aVenueStats.h1AllowedDates || [],
              venueDataAvailable: !!aVenueStats,
              h1Scored5: aVenueStats.h1Scored5 || aVenueStats.h1Scored || [],
               h1ScoredDates5: aVenueStats.h1ScoredDates || [],
              h1Allowed5: aVenueStats.h1Allowed5 || aVenueStats.h1Allowed || [],
               h1AllowedDates5: aVenueStats.h1AllowedDates || [],
            }
          : null,
        ortg5: aStats?.ortg5 || [],
        drtg5: aStats?.drtg5 || [],
        pace5: aStats?.pace5 || [],
        ortg5_h1: aStats?.ortg5_h1 || [],
        drtg5_h1: aStats?.drtg5_h1 || [],
        pace5_h1: aStats?.pace5_h1 || [],
        lastGameDate: aStats?.lastGameDate || "",
        lastGameCity: aStats?.lastGameCity || null,
        lastGameState: aStats?.lastGameState || null,
        restDays: (() => {
          const lastMs = Date.parse(aStats?.lastGameDate || "");
          const eventMs = Date.parse(String(selectedFixture?.dataset?.eventDate || ""));
          if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
          const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 86400000) - 1);
          return rawDays <= 14 ? rawDays : null;
        })(),
      },
      B: {
        inputIntegrity: bStats?.inputIntegrity || null,
        overall: bStats
          ? {
              ...bStats,
              ftScored5: bStats.scored5 || bStats.scored || [],
              ftAllowed5: bStats.allowed5 || bStats.allowed || [],
              ftScoredDates5: (bStats.scoredDates || bStats.ftScoredDates || []).slice(0, 5),
              ftAllowedDates5: (bStats.allowedDates || bStats.ftAllowedDates || []).slice(0, 5),
              ftScored5: bStats.scored5 || bStats.scored || [], ftAllowed5: bStats.allowed5 || bStats.allowed || [],
              ftScoredDates5: bStats.scoredDates5 || bStats.scoredDates || [], ftAllowedDates5: bStats.allowedDates5 || bStats.allowedDates || [],
              eventIds5: bStats.eventIds5 || bStats.eventIds || [], gameRows5: bStats.overallGameRows5 || bStats.overallGameRows || [],
              h1Scored5: bStats.h1Scored5 || bStats.h1Scored || [], h1Allowed5: bStats.h1Allowed5 || bStats.h1Allowed || [],
              h1ScoredDates5: bStats.h1ScoredDates5 || bStats.h1ScoredDates || [], h1AllowedDates5: bStats.h1AllowedDates5 || bStats.h1AllowedDates || [],
            }
          : null,
        roster: rostB || [],
        rosterAvailabilityStatus: _useNcaaPath ? "NOT_FETCHED_NCAA_SOURCE" : (Array.isArray(rostB) && rostB.length ? "FETCHED" : "UNKNOWN_OR_EMPTY"),
        venue: bVenueStats
          ? {
              ...bVenueStats,
              ftScored5: bVenueStats.scored5 || [],
              ftAllowed5: bVenueStats.allowed5 || [],
              ftScoredDates5: (bVenueStats.scoredDates || bVenueStats.ftScoredDates || []).slice(0, 5),
              ftAllowedDates5: (bVenueStats.allowedDates || bVenueStats.ftAllowedDates || []).slice(0, 5),
              ftScored5: bVenueStats.scored5 || bVenueStats.scored || [], ftAllowed5: bVenueStats.allowed5 || bVenueStats.allowed || [],
              ftScoredDates5: bVenueStats.scoredDates5 || bVenueStats.scoredDates || [], ftAllowedDates5: bVenueStats.allowedDates5 || bVenueStats.allowedDates || [],
              h1Scored5: bVenueStats.h1Scored5 || bVenueStats.h1Scored || [], h1Allowed5: bVenueStats.h1Allowed5 || bVenueStats.h1Allowed || [],
              h1ScoredDates5: bVenueStats.h1ScoredDates5 || bVenueStats.h1ScoredDates || [], h1AllowedDates5: bVenueStats.h1AllowedDates5 || bVenueStats.h1AllowedDates || [],
              venueDataAvailable: !!bVenueStats,
              h1Scored5: bVenueStats.h1Scored5 || bVenueStats.h1Scored || [],
              h1ScoredDates5: bVenueStats.h1ScoredDates || [],
              h1Allowed5: bVenueStats.h1Allowed5 || bVenueStats.h1Allowed || [],
              h1AllowedDates5: bVenueStats.h1AllowedDates || [],
            }
          : null,
        ortg5: bStats?.ortg5 || [],
        drtg5: bStats?.drtg5 || [],
        pace5: bStats?.pace5 || [],
        ortg5_h1: bStats?.ortg5_h1 || [],
        drtg5_h1: bStats?.drtg5_h1 || [],
        pace5_h1: bStats?.pace5_h1 || [],
        lastGameDate: bStats?.lastGameDate || "",
        lastGameCity: bStats?.lastGameCity || null,
        lastGameState: bStats?.lastGameState || null,
        restDays: (() => {
          const lastMs = Date.parse(bStats?.lastGameDate || "");
          const eventMs = Date.parse(String(selectedFixture?.dataset?.eventDate || ""));
          if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
          const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 86400000) - 1);
          return rawDays <= 14 ? rawDays : null;
        })(),
      },
      h2hGames: Array.isArray(h2hGames) ? h2hGames.slice(0, 5) : [],
      competition: { seasonType: bbCoerceSeasonType(window.__bbResolvedSeasonType) },
    };
    /* Bind each fetched ledger to the selected team's provider ID and its own
       verified competition. A fixture-level competition can be broader than a
       team history (notably NCAA division-scoped schedules), so never silently
       substitute it for a unique team-history competition. */
    const _bindP3SideIdentity = (side, teamId, stats) => {
      const rows = Array.isArray(stats?.overallGameRows5) && stats.overallGameRows5.length
        ? stats.overallGameRows5 : (Array.isArray(stats?.overallGameRows) ? stats.overallGameRows : []);
      const rowTeamIds = Array.from(new Set(rows.map(r => String(r?.teamId || "").trim()).filter(Boolean)));
      /* Use the canonical verifier for every provider. Approved feed-scope identities
         (EuroLeague/EuroCup and KBL) are just as valid as event-owned tournament IDs,
         but must remain scoped keys rather than fabricated competitionId fields. */
      const rowCompetitionIds = Array.from(new Set(rows.map(r => {
        const identity = String((typeof bbPaceAuditCompetitionIdentity === "function" ? bbPaceAuditCompetitionIdentity(r, league) : r?.competitionId) || "").trim();
        if (!identity) return "";
        if (typeof bbLedgerRowHasVerifiedCompetition === "function" && !bbLedgerRowHasVerifiedCompetition(r, league)) return "";
        return identity;
      }).filter(Boolean)));
      const selectedId = String(teamId || "").trim();
      const uniqueRowTeam = rowTeamIds.length === 1 ? rowTeamIds[0] : "";
      const teamIdentity = selectedId && (!uniqueRowTeam || selectedId === uniqueRowTeam) ? selectedId : uniqueRowTeam;
      const sideData = AppState.context.data[side] || (AppState.context.data[side] = {});
      sideData.teamId = teamIdentity || null;
      sideData.teamCompetitionId = rowCompetitionIds.length === 1 ? rowCompetitionIds[0] : null;
      sideData.p3HistoryIdentityStatus = rowCompetitionIds.length > 1 ? "AMBIGUOUS_COMPETITION" :
        (rowCompetitionIds.length === 1 && teamIdentity ? "VERIFIED_SOURCE_COMPETITION" : "COMPETITION_ID_UNAVAILABLE");
      if (selectedId && typeof selectedTeamIds !== "undefined" && selectedTeamIds) selectedTeamIds[side] = selectedId;
      sideData.p3HistoryIdentityDiagnostics = { selectedTeamId:selectedId || null, rowTeamIds, rowCompetitionIds, rows:rows.length };
    };
    _bindP3SideIdentity("A", teamAId, aStats);
    _bindP3SideIdentity("B", teamBId, bStats);
    if (_useNcaaPath) {
      /* Do not wait for boxscore enrichment: FT/H1 histories are now committed
         and can be used immediately. Advanced possession stats enrich the same
         canonical game rows asynchronously and never block the Run calculation. */
      bbNCAAStartAdvancedEnrichment(aStats, teamAId, league);
      bbNCAAStartAdvancedEnrichment(bStats, teamBId, league);
    }
    const _p3VenuePack = (v) => v ? {
      ftScored5: (v.scored5 || v.scored || []).slice(0, 5), ftAllowed5: (v.allowed5 || v.allowed || []).slice(0, 5),
      h1Scored5: (v.h1Scored5 || v.h1Scored || []).slice(0, 5), h1Allowed5: (v.h1Allowed5 || v.h1Allowed || []).slice(0, 5),
      h2Scored5: (v.h2Scored5 || v.h2Scored || []).slice(0, 5), h2Allowed5: (v.h2Allowed5 || v.h2Allowed || []).slice(0, 5),
      h2GameRows5: (v.h2GameRows5 || v.h2GameRows || []).slice(0, 5), h2GameRows: (v.h2GameRows || v.h2GameRows5 || []).slice(0, 500),
      eventIds5: (v.eventIds5 || v.eventIds || []).slice(0, 5), gameRows5: (v.overallGameRows5 || v.overallGameRows || []).slice(0, 5),
      completeOverall5: Math.min(5, (v.scored5 || v.scored || []).length),
    } : null;
    AppState.context.data.A.venue = Object.assign({}, AppState.context.data.A.venue || {}, {
      homeHistory5: _p3VenuePack(aVenueHistory5.home), awayHistory5: _p3VenuePack(aVenueHistory5.away)
    });
    AppState.context.data.B.venue = Object.assign({}, AppState.context.data.B.venue || {}, {
      homeHistory5: _p3VenuePack(bVenueHistory5.home), awayHistory5: _p3VenuePack(bVenueHistory5.away)
    });
    {
      try { bbPrefillSecondHalfInputs(league, AppState.context?.data || null); }
      catch (_prefillH2) { engineDebug("Second-half prefill unavailable", String(_prefillH2 && _prefillH2.message || _prefillH2)); }
    }
    if (aStats?.sos != null) AppState.context.data.A.sos = aStats.sos;
    if (bStats?.sos != null) AppState.context.data.B.sos = bStats.sos;
    renderInjuryBox("injuryBoxA", "injuryContentA", AppState.injuries.A);
    renderInjuryBox("injuryBoxB", "injuryContentB", AppState.injuries.B);
    const _injEmptyWarn =
      !!(AppState.injuries.A && (AppState.injuries.A.emptyFeed || (AppState.injuries.A.confirmedNone && AppState.injuries.A.fetchFailed))) ||
      !!(AppState.injuries.B && (AppState.injuries.B.emptyFeed || (AppState.injuries.B.confirmedNone && AppState.injuries.B.fetchFailed)));
    window.__bbInjuryFeedEmptyWarning = !!_injEmptyWarn;
    if (typeof updateCardExtraLabels === "function") updateCardExtraLabels();
    if (typeof applyAvailabilityLayer === "function") applyAvailabilityLayer();
    if (typeof renderQualityPaceCard === "function") renderQualityPaceCard();
    const fetchAuditIssues = buildFetchAuditIssues({
      league,
      teamAName,
      teamBName,
      aStats,
      bStats,
      h2hGames,
    });
    setFetchAuditIssues(fetchAuditIssues);
    const aGameCount = Math.min(aStats?.scored?.length || 0, aStats?.allowed?.length || 0);
    const bGameCount = Math.min(bStats?.scored?.length || 0, bStats?.allowed?.length || 0);
    const allGood = aGameCount >= 5 && bGameCount >= 5;
    if (allGood) {
      g_lastFetchedTeams.A = normalizeTeamName(teamAName);
      g_lastFetchedTeams.B = normalizeTeamName(teamBName);
      updateSectionLocks();
    }   else {
      const missingMsg = `⚠️ ${safeText(teamAName)} ${aGameCount} · ${safeText(teamBName)} ${bGameCount} games`;  
      if (!fetchAuditIssues.includes(missingMsg)) fetchAuditIssues.push(missingMsg);
      setFetchAuditIssues(fetchAuditIssues);
      if (!messages.includes(missingMsg)) messages.push(missingMsg);
    }
    const compactFetchStatus = buildCompactFetchStatus(messages, fetchAuditIssues);
    const statusClass = bbFetchStatusClass(allGood, messages, fetchAuditIssues);
    setStatusHTML(
      compactFetchStatus ? `<div style="font-weight:bold;">${compactFetchStatus}</div>` : "",
      statusClass,
    );
    try { bbQxSetDirect("A", teamAId, aStats, aVenueStats, teamAVenue); bbQxSetDirect("B", teamBId, bStats, bVenueStats, teamBVenue); } catch (_qd) {}  
    try { if (typeof bbQxFillQuarterInputs === "function") bbQxFillQuarterInputs(); } catch (_qfe) {}
    const _last5Issues = applyLast5SeriesAlert();
    if (_last5Issues.length) {
      setStatusText("⚠ Last-5 input validation: " + _last5Issues.length + " field(s) exceed five values.", "err");
    }
    if (!allGood) {
      engineDebug("CRITICAL: Incomplete fetch - insufficient games retrieved", {
        teamA: teamAName,
        aGames: aGameCount,
        teamB: teamBName,
        bGames: bGameCount,
        aStatsScoredLen: aStats?.scored?.length,
        bStatsScoredLen: bStats?.scored?.length,
      });
    }
  } catch (e) {
    if (e.name !== "AbortError") {
      const _msg = e.message || String(e);
      setFetchAuditIssues([_msg]);
      const _hint = espnIntlSofaHint(league);
      const _out = _hint && _msg.indexOf("SofaScore") >= 0 ? _msg : _msg + _hint;
      setStatusText("❌ " + _out, "err");
    }
  } finally {
    btn.disabled = false;
  }
}
// BB-SECTION-0017-I END | NAME=ESPN EVENT LOOKUP AND FINAL PROVIDER HISTORY FETCH
// BB-SECTION-0048 START | NAME=EXTERNAL FETCH REQUEST HELPERS FOR TRACKER SETTLEMENT CLOUD SYNC AND WORKER LEARNER | TYPE=JavaScript
// Raw network calls lifted out of refreshTrackedPickResults, the cloud-sync IIFE, the worker-learner IIFE and fetchCompetitionFor.
// Callers pass in whatever they used to read from their own closure (token, base url, stamp) so behaviour is unchanged.

// Direct (no proxy) JSON GET with timeout. onNetErr() is called for 5xx / TypeError so the caller can decide to retry via proxy.
async function bbDirectJsonFetch(url, timeoutMs, onNetErr) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      cache: "no-store",
      mode: "cors",
      signal: ctrl.signal,
    });
    if (res.ok) return await res.json();
    if (res.status >= 500 && typeof onNetErr === "function") onNetErr();
    throw new Error("Direct fetch failed");
  } catch (e) {
    if (e && e.name === "TypeError" && typeof onNetErr === "function") onNetErr();
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// Cloud backup store request (Bearer token). 404 on GET resolves null; any other non-OK throws.
async function bbCloudRequest(baseUrl, token, method, path, body, ctype) {
  const r = await fetch(baseUrl + path, { method, headers: Object.assign({ Authorization: "Bearer " + token }, ctype ? { "Content-Type": ctype } : {}), body, cache: "no-store" });
  if (r.status === 404 && method === "GET") return null;
  if (!r.ok) throw new Error(method + " " + path + " failed (" + r.status + ")");
  return r;
}

// Worker learner request (Bearer token, 20 s timeout). Returns the raw Response.
async function bbWorkerRequest(method, path, body, extra, token, timeoutMs) {
  const ctrl = new AbortController();
  const tm = setTimeout(() => ctrl.abort(), timeoutMs || 20000);
  try {
    return await fetch(WORKER_BASE_URL + path, { method: method, headers: Object.assign({ Authorization: "Bearer " + token }, extra || {}), body: body, signal: ctrl.signal, cache: "no-store" });
  } finally { clearTimeout(tm); }
}

// ESPN-style /summary lookup for one event; resolves the first competition, or null when the response is not OK.
async function bbFetchEspnCompetition(base, id, stampMs, timeoutMs) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), timeoutMs || 8000);
  try {
    const r = await fetch(base + "/summary?event=" + id + "&_=" + stampMs, { cache: "no-store", mode: "cors", signal: ctl.signal });
    if (r.ok) { const d = await r.json(); return d && d.header && d.header.competitions && d.header.competitions[0] || null; }
    return null;
  } finally { clearTimeout(tm); }
}
// BB-SECTION-0048 END | NAME=EXTERNAL FETCH REQUEST HELPERS FOR TRACKER SETTLEMENT CLOUD SYNC AND WORKER LEARNER
// BB-SECTION-0049 START | NAME=EXTERNAL FETCH CALLER HELPERS MOVED FROM THE ENGINE SCRIPTS | TYPE=JavaScript
function bbQuartersOf(side) {
  try {
    if (side && side.regPeriods === 2) return null;  
    var q = side && (side.quarters || side.partials); if (!q) return null;
    var v = [q.q1 ?? q.partials1, q.q2 ?? q.partials2, q.q3 ?? q.partials3, q.q4 ?? q.partials4].map(function (x) { return x == null || String(x).trim() === "" ? NaN : Number(x); });
    if (!v.every(function (x) { return Number.isFinite(x) && x >= 0; })) return null;
    var sc = Number(side.score);
    if (Number.isFinite(sc) && sc > 0) {
      var s4 = v[0] + v[1] + v[2] + v[3], otp = (typeof bbSideOtPoints === "function") ? bbSideOtPoints(side) : 0;
      if (Math.abs(s4 - sc) >= 0.5 && !(otp > 0 && Math.abs(s4 + otp - sc) < 0.5)) return null;
    }
    return v;
  } catch (_eQ) { return null; }
}
function bbSportyChooser(list, memKey, opts) {
  var sel = document.getElementById("sportyPick"); if (!sel) return;
  if (!list || !list.length) { sel.style.display = "none"; sel.innerHTML = ""; return; }
  sel.innerHTML = '<option value="">Pick the SportyBet game…</option>' + list.map(function (e, i) { var t = e.estimateStartTime ? bbFmt12DateTime(Number(e.estimateStartTime)) : ""; return '<option value="' + i + '">' + String(e.homeTeamName || "").replace(/</g, "") + " v " + String(e.awayTeamName || "").replace(/</g, "") + (t ? " (" + t + ")" : "") + "</option>"; }).join("");
  sel.style.display = "";
  var chooserMatchGen = opts && opts.matchGen != null ? Number(opts.matchGen) : Number(window.__bbMatchGen || 0);
  sel.onchange = function () {
    if (chooserMatchGen !== Number(window.__bbMatchGen || 0)) return;
    var ev = list[Number(sel.value)]; if (!ev) return;
    var token = (window.__bbSportyToken = (window.__bbSportyToken || 0) + 1);
    bbSportyStatus("Fetching " + ev.homeTeamName + " v " + ev.awayTeamName + "…");
    bbSportyFetchEvent(ev, memKey).catch(function (e) { return { ok: false, reason: "fetch failed (" + String(e && e.message || e) + ")" }; })
      .then(function (r) { bbSportyApply(r, { token: token, keepLines: !!(opts && opts.keepLines), matchGen: chooserMatchGen }); });
  };
}
async function bbSportyRun(opts) {
  opts = opts || {};
  var pairs = bbSportyNamePairs();
  var token = (window.__bbSportyToken = (window.__bbSportyToken || 0) + 1);
  var matchGen = Number(window.__bbMatchGen || 0);
  if (!pairs.length && !opts.pending) return bbSportyApply({ ok: false, reason: "team names missing (fill Player A / Player B Name)" }, { token: token, matchGen: matchGen });
  if (pairs.length) bbMarketStatus("Market lookup: looking up " + pairs[0][0] + " v " + pairs[0][1] + "…");
  var res;
  var sMs = opts.startMs != null ? opts.startMs : (bbIsAutoLeague(bbCurLeague()) ? bbFixtureStartMs() : 0);
  try { res = await (opts.pending || bbSportyLookup(pairs, null, sMs, { forceRefresh: !!opts.forceRefresh })); }
  catch (e) { res = { ok: false, reason: "fetch failed (" + String(e && e.message || e) + ")" }; }
  return bbSportyApply(res, { token: token, keepLines: !!opts.keepLines, matchGen: matchGen, autoParlayProof: opts.autoParlayProof || null });
}
async function bbFetchWithSporty(core, self, args) {
  var lk = bbCurLeague();
  if (!bbIsAutoLeague(lk)) return core.apply(self, args);
  var home = String((document.getElementById("teamAName") || {}).value || "").trim(), away = String((document.getElementById("teamBName") || {}).value || "").trim();
  var root = window; var _pre = root.__bbAutoParlayLinePreflight, _preMatch = false;
  var _currentFixtureValue = String((document.getElementById("fixtureSelect") || {}).value || "");
  function _matchesAutoParlayPreflight(candidate) {
    if (!candidate || !candidate.result || Date.now() - Number(candidate.at || 0) < 0 || Date.now() - Number(candidate.at || 0) > 180000 || String(candidate.league) !== String(lk)) return false;
    if (String(candidate.key || "") !== String(lk + "|" + _currentFixtureValue)) return false;
    var sameDirect = typeof bbStrictTeamNameMatch === "function"
      ? (bbStrictTeamNameMatch(candidate.home, home) && bbStrictTeamNameMatch(candidate.away, away))
      : (String(candidate.home).toLowerCase() === home.toLowerCase() && String(candidate.away).toLowerCase() === away.toLowerCase());
    var sameReverse = typeof bbStrictTeamNameMatch === "function"
      ? (bbStrictTeamNameMatch(candidate.home, away) && bbStrictTeamNameMatch(candidate.away, home)) : false;
    var nowStart = bbFixtureStartMs();
    return (sameDirect || sameReverse) && Number(nowStart) > 0 && Number(candidate.startMs) > 0 && Math.abs(Number(nowStart) - Number(candidate.startMs)) <= 5 * 60 * 1000;
  }
  _preMatch = _matchesAutoParlayPreflight(_pre);
  var _autoParlayProof = _preMatch ? _pre : (_matchesAutoParlayPreflight(root.__bbAutoParlayActiveProof) ? root.__bbAutoParlayActiveProof : null);
  if (_preMatch) root.__bbAutoParlayActiveProof = _pre;
  var pending = _preMatch ? Promise.resolve(_pre.result) : (home && away ? bbSportyLookup(home, away, bbFixtureStartMs()).catch(function (e) { return { ok: false, reason: "fetch failed (" + String(e && e.message || e) + ")" }; }) : null);
  if (_preMatch) root.__bbAutoParlayLinePreflight = null;
  var out, _gen = window.__bbMatchGen || 0;
  var _lr, _linesP = new Promise(function (r) { _lr = r; });
  if (pending) window.__bbLinesPending = _linesP;
  /* PERF: market-line lookup/retries no longer hold up Fetch Stats. The stats return as soon as the core fetch is done;
     lines continue in the background (generation-checked inside bbSportyRun/bbSportyApply) and fill the form when ready. */
  var _lineJob = async function () {
    try {
      if (pending && (window.__bbMatchGen || 0) === _gen) {
        try { await bbSportyRun({ pending: pending, autoParlayProof: _autoParlayProof }); } catch (_e) {}
        try { await bbEnsureMarketLines(_gen, 3, _autoParlayProof); } catch (_e2) {}
      }
    } finally { if (window.__bbLinesPending === _linesP) window.__bbLinesPending = null; _lr(); }
  };
  try { out = await core.apply(self, args); }
  finally { try { _lineJob().catch(function () {}); } catch (_e3) { _lr(); } }
  return out;
}
function isAutoFetchLeague(league) {
  const k = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim());
  return (
    isEspnAutoFetchLeague(k) ||
    isIncrowdEuroAutoFetchLeague(k) ||
    (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(k)) ||
    (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(k))
  );
}
async function bbTk3GetManifest() {
  g_bbTk3Stats.manifestFetches++;
  const { res, data } = await fetchTrackerJson(BB_TK3_BASE + "/manifest", { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", headers: getTrackerHeaders(false) });
  if (!res.ok || !data || data.v !== 3 || data.notMigrated || typeof data.chunks !== "object") {
    g_bbTk3Mode = "legacy";
    return null;
  }
  g_bbTk3Mode = "v3";
  g_bbTk3Manifest = data;
  g_bbTk3ServerTomb = new Set(Array.isArray(data.tomb) ? data.tomb.map(String) : []);
  return data;
}
function bbIsGenericSrFallbackLeague(league) {
  try {
    const k = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
    if (!k || k === "unknown" || k === "default") return false;
    if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(k)) return false;
    if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(k)) return false;
    if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(k)) return false;
    if (typeof isEspnAutoFetchLeague === "function" && isEspnAutoFetchLeague(k)) return false;
    return !getTrackedLeagueApiBase(k);
  } catch (_genericSrErr) { return false; }
}
async function fetchLeagueStandings(league) {
  const lk = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim());
  if (lk === "euroleague" || lk === "eurocup") return;
  if (lk === "korea_kbl") return;
  const base = getTrackedLeagueApiBase(lk);
  if (!base) return;
  const existing = window._espnStandingsCache[lk];
  if (existing && existing.data && Date.now() - (existing.ts || 0) < 6 * 60 * 60 * 1000) return;
  try {
    const data = await proxyFetch(base + "/standings?_=" + Date.now(), 12000);
    const table = {};
    const groupEntries = Array.isArray(data?.children)
      ? data.children.flatMap((c) => c?.standings?.entries || [])
      : [];
    const flatEntries = Array.isArray(data?.standings?.entries) ? data.standings.entries : [];
    const entries = flatEntries.length ? flatEntries : groupEntries;
    entries.forEach((e) => {
      const teamId = String(e?.team?.id || "");
      if (!teamId) return;
      const stats = e?.stats || [];
      const pctStat = stats.find(
        (s) => s.name === "winPercent" || s.abbreviation === "PCT" || s.type === "winpercent",
      );
      const pct = pctStat ? parseFloat(pctStat.value ?? pctStat.displayValue ?? 0) : NaN;
      if (bbStrictFinite(pct)) table[teamId] = { pct };
    });
    window._espnStandingsCache[lk] = { data: table, ts: Date.now() };
    if (typeof engineDebug === "function") {
      engineDebug("fetchLeagueStandings cached", { league: lk, teams: Object.keys(table).length });
    }
  } catch (err) {
    if (typeof engineDebug === "function") {
      engineDebug("fetchLeagueStandings failed", {
        league: lk,
        error: err?.message || String(err),
      });
    }
  }
}
function applyAvailabilityLayer() {
  if (typeof AppState === "undefined" || !AppState.injuries) return;
  ["A", "B"].forEach(function (side) {
    const inj = AppState.injuries[side] || defaultInjuryMeta();
    if (inj.fetchFailed) {
      inj.highUncertainty = true;
      inj.minutesUnknownDTD = true;
    }
    if (!bbStrictFinite(inj.scoringMult)) inj.scoringMult = 1;
    AppState.injuries[side] = inj;
  });
  if (typeof renderInjuryBox === "function") {
    renderInjuryBox("injuryBoxA", "injuryContentA", AppState.injuries.A);
    renderInjuryBox("injuryBoxB", "injuryContentB", AppState.injuries.B);
  }
}
async function bbTmFetchCompetition(league, eventId) {
  if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league)) {
    return typeof fetchIncrowdEuroCompetitionForEvent === "function" ? await fetchIncrowdEuroCompetitionForEvent(league, eventId) : null;
  }
  if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) {
    return typeof fetchKblCompetitionForEvent === "function" ? await fetchKblCompetitionForEvent(league, eventId) : null;
  }
  const base = typeof getTrackedLeagueApiBase === "function" ? getTrackedLeagueApiBase(league) : "";
  if (!base || typeof proxyFetch !== "function") return null;
  if (!/^\d+$/.test(String(eventId || ""))) return null;  
  const data = await proxyFetch(base + "/summary?event=" + encodeURIComponent(eventId), 6000).catch(() => null);
  return (data && data.header && data.header.competitions && data.header.competitions[0]) || null;
}
// BB-SECTION-0049 END | NAME=EXTERNAL FETCH CALLER HELPERS MOVED FROM THE ENGINE SCRIPTS
