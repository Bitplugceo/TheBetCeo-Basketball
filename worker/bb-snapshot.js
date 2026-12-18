/* BB-SB-SNAPSHOT-V1 (owner order 17 Dec 2026: "pause Cloudbet, use SportyBet the way the tennis engine does").

   SportyBet lines for the whole basketball slate come from ONE stored snapshot, built by the cron:
     - each cron run sends at most ONE SportyBet request: one page (100 matches) of
       factsCenter/pcUpcomingEvents?sportId=sr:sport:2&marketId=<the engine's markets>
     - SportyBet reads are at least 10 minutes apart (the tennis engine's evidence, 17 Dec 2026: every
       request sent 10 min or more after the previous one was answered; every refusal came sooner)
     - a refusal ("rate limit", bizCode 19411, HTTP 429) pauses all snapshot reads for 10 min, doubling up to 4 h,
       exactly the tennis engine's rule (BB-SB-SNAPSHOT-V3, owner order 18 Dec 2026: "exactly like tennis");
       one clean answer resets it. At most 400 SportyBet reads a day (tennis DAILY_CAP); the 10-min floor keeps it near 144.
     - headers (BB-SB-SNAPSHOT-V3): the worker keeps the headers it has always sent while SportyBet refuses basketball.
       The first read SportyBet answers with them is recorded (meta.liftedAt); from then on the reads go out with the
       tennis engine's plain read headers, so after the block is lifted basketball reads exactly like tennis.
       The headers are never changed to get an answer while SportyBet refuses.
       A request the worker's own gate held back (deps answer gateWait) reached nobody: no pause, no log entry. The request also goes through the worker's SportyBet gate, so a refusal
       anywhere stops every other SportyBet call too.
     - pages are merged: the page just read replaces what was stored from that page number, the other pages
       stay (dropped after 90 min), started matches are dropped. The snapshot's time is its OLDEST page.
   The page's line readers (/sporty/list, /sporty/event, /sporty/events) are answered from the stored snapshot:
   no user action ever sends a request to SportyBet for lines. Cloudbet stays in the worker, unused (paused).

   Market ids (the same ids the Cloudbet mapper produced, so the page reads them unchanged):
     219 winner · 223 handicap · 225 total · 68 1st half total · 90 2nd half total
     227 / 228 home / away team total · 69 / 70 home / away 1st half team total · 236 quarter total
   SportyBet's main line is the market with favourite:1; it is served as cbMain:true (the flag the page uses). */

export const BBS_SPORT = "sr:sport:2";
export const BBS_MARKETS = ["219", "223", "225", "68", "90", "227", "228", "69", "70", "236"];
export const BBS_PAGE = 100;
export const BBS_GAP_MS = 10 * 60e3;
export const BBS_PAUSE0_MS = 10 * 60e3, BBS_PAUSE_MAX_MS = 4 * 3600e3;
export const BBS_DAILY_CAP = 400;
export const BBS_PAGE_KEEP_MS = 90 * 60e3;
export const BBS_PREFIX = "bb-sb-snapshot/v1/";
export const BBS_BUCKETS = 16;

export function bbsListPath(page, size) {
  return "pcUpcomingEvents?sportId=" + encodeURIComponent(BBS_SPORT) + "&marketId=" + BBS_MARKETS.join(",") + "&pageSize=" + (size || BBS_PAGE) + "&pageNum=" + page;
}

/* Simulated / virtual / e-sport basketball is never part of the engine's slate. */
export function bbsBlocked(cat, tn) {
  const s = String(cat || "") + " " + String(tn || "");
  return /simulated|\bsrl\b|virtual|\bebasketball\b|e-basketball|esoccer|\b2k\d*\b/i.test(s);
}

const num = (x) => { const n = Number(x); return Number.isFinite(n) ? n : null; };

/* One SportyBet market, trimmed to what the page reads. */
export function bbsMarket(m) {
  if (!m || m.id == null) return null;
  const id = String(m.id); if (!BBS_MARKETS.includes(id)) return null;
  const outs = (Array.isArray(m.outcomes) ? m.outcomes : []).map((o) => ({ id: String(o.id), desc: String(o.desc || ""), odds: num(o.odds) != null ? String(o.odds) : null, isActive: Number(o.isActive) === 1 ? 1 : 0 }));
  const open = Number(m.status) === 0;
  const live = outs.filter((o) => o.isActive === 1 && Number(o.odds) > 1).length;
  return {
    id, name: String(m.name || m.desc || ""), desc: String(m.desc || m.name || ""), title: m.title != null ? String(m.title) : undefined,
    group: m.group != null ? String(m.group) : undefined, specifier: String(m.specifier || ""), status: Number(m.status) || 0,
    favourite: Number(m.favourite) === 1 ? 1 : 0, cbMain: Number(m.favourite) === 1, suspended: !(open && live >= 2), outcomes: outs, provider: "sportybet",
  };
}

/* One SportyBet event -> the event shape /sporty/list served before (flat, with __tn / __tid / __tcat). */
export function bbsEvent(e, t) {
  if (!e || !e.eventId) return { skip: "no id" };
  const c = (e.sport && e.sport.category) || {}, tour = c.tournament || {};
  const cat = String(c.name || (t && t.categoryName) || (t && t.category && t.category.name) || ""), tn = String(tour.name || (t && t.name) || ""), tid = String(tour.id || (t && t.id) || "");
  if (bbsBlocked(cat, tn)) return { skip: "simulated" };
  if (Number(e.status) !== 0) return { skip: "not pre-match" };
  const markets = (Array.isArray(e.markets) ? e.markets : []).map(bbsMarket).filter(Boolean);
  return { ev: {
    eventId: String(e.eventId), gameId: e.gameId != null ? String(e.gameId) : undefined,
    homeTeamName: String(e.homeTeamName || ""), awayTeamName: String(e.awayTeamName || ""), homeTeamId: e.homeTeamId || null, awayTeamId: e.awayTeamId || null,
    estimateStartTime: Number(e.estimateStartTime) || 0, status: 0, matchStatus: String(e.matchStatus || "Not start"),
    sport: { id: BBS_SPORT, name: "Basketball", category: { id: String(c.id || ""), name: cat, tournament: { id: tid, name: tn } } },
    __tn: tn, __tid: tid, __tcat: cat, __tsport: "Basketball", totalMarketSize: Number(e.totalMarketSize) || null, markets,
  } };
}

export function bbsRawCount(body) {
  const d = body && body.data; const tours = Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []);
  return tours.reduce((s, t) => s + (Array.isArray(t.events) ? t.events.length : 0), 0);
}

/* One list page merged into the stored snapshot (same rules as the tennis engine's mergeSnapshotPage). */
export function bbsMerge(prev, body, pageNum, at, size) {
  const d = body && body.data; const tours = Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []);
  const asked = size || BBS_PAGE, raw = bbsRawCount(body), totalNum = Number(d && d.totalNum) || raw;
  const pageSize = pageNum === 1 && raw > 0 && raw < asked && raw < totalNum ? raw : asked;
  const nPages = Math.max(1, Math.ceil(totalNum / pageSize));
  const old = prev && prev.v === 1 && prev.pageAt && (prev.pageSize || BBS_PAGE) === pageSize ? prev : null;
  const pageAt = {}; const skipped = {};
  if (old) Object.keys(old.pageAt).forEach((p) => { if (+p !== pageNum && +p <= nPages && at - old.pageAt[p] <= BBS_PAGE_KEEP_MS) pageAt[p] = old.pageAt[p]; });
  pageAt[pageNum] = at;
  const byId = new Map();
  if (old) (old.events || []).forEach((e) => { if (pageAt[e.pg] && e.pg !== pageNum && e.estimateStartTime > at) byId.set(e.eventId, e); });
  tours.forEach((t) => (t.events || []).forEach((e) => { const r = bbsEvent(e, t); if (r.skip) { skipped[r.skip] = (skipped[r.skip] || 0) + 1; return; } r.ev.pg = pageNum; byId.set(r.ev.eventId, r.ev); }));
  const events = [...byId.values()].sort((x, y) => x.estimateStartTime - y.estimateStartTime || (x.eventId < y.eventId ? -1 : 1));
  const times = Object.values(pageAt), have = Object.keys(pageAt).length;
  return { ok: true, v: 1, at: Math.min(...times), newestAt: Math.max(...times), n: events.length, pages: have, nPages, pageSize, totalNum, pageAt,
    partial: have < nPages, next: pageNum >= nPages ? 1 : pageNum + 1, skipped, events };
}

/* Due when a page is missing, or the oldest page is older than (pages x 10 min); never sooner than 10 min after
   the last request, and never while paused. */
export function bbsDue(snap, meta, now) {
  meta = meta || {};
  if (Number(meta.pausedUntil) > now) return { due: false, why: "paused" };
  if (Number(meta.lastAt) && now - Number(meta.lastAt) < BBS_GAP_MS - 30e3) return { due: false, why: "gap" };
  if (!snap || !snap.pageAt || snap.partial) return { due: true, page: snap && snap.next || 1 };
  const oldest = Math.min(...Object.values(snap.pageAt));
  return now - oldest >= (snap.nPages || 1) * BBS_GAP_MS - 30e3 ? { due: true, page: snap.next || 1 } : { due: false, why: "fresh" };
}

/* Which bucket file holds an event (so /sporty/event reads a small file, not the whole slate). */
export function bbsBucket(eventId) { const m = /(\d+)$/.exec(String(eventId || "")); return m ? Number(m[1].slice(-6)) % BBS_BUCKETS : 0; }

/* Pre-built answers, written once per refresh so a page request never parses the whole snapshot. */
export function bbsFiles(snap, now) {
  const files = {}; const ev = (snap.events || []).filter((e) => e.estimateStartTime > now);
  const pages = Math.max(1, Math.ceil(ev.length / BBS_PAGE));
  for (let p = 1; p <= pages; p++) {
    const slice = ev.slice((p - 1) * BBS_PAGE, p * BBS_PAGE), byT = {};
    slice.forEach((e) => { const k = e.__tid || e.__tn; (byT[k] = byT[k] || { id: e.__tid, name: e.__tn, category: { id: e.sport.category.id, name: e.__tcat }, sport: { id: BBS_SPORT, name: "Basketball" }, events: [] }).events.push(e); });
    files["list-" + p + ".json"] = { page: p, pageSize: BBS_PAGE, totalNum: ev.length, eventCount: slice.length, hasMore: p < pages, endOfData: p >= pages, events: slice, data: { tournaments: Object.values(byT) } };
  }
  const buckets = {}; for (let b = 0; b < BBS_BUCKETS; b++) buckets[b] = {};
  ev.forEach((e) => { buckets[bbsBucket(e.eventId)][e.eventId] = e; });
  for (let b = 0; b < BBS_BUCKETS; b++) files["ev-" + b + ".json"] = buckets[b];
  files["index.json"] = { at: snap.at, newestAt: snap.newestAt, n: ev.length, pages, nPages: snap.nPages, partial: snap.partial, totalNum: snap.totalNum };
  return files;
}

/* The cron step. deps.fetchPage(page, size) -> { status, text, rateLimited, error }. Sends at most one request. */
export async function bbsRefresh(env, deps, now) {
  now = now || Date.now();
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, error: "no_store" };
  const get = async (k, d) => { try { const o = await B.get(BBS_PREFIX + k); return o ? JSON.parse(await o.text()) : d; } catch (_e) { return d; } };
  const put = (k, v) => B.put(BBS_PREFIX + k, JSON.stringify(v), { httpMetadata: { contentType: "application/json" } });
  const meta = await get("meta.json", {}); const snap = await get("snap.json", null);
  const due = bbsDue(snap, meta, now); if (!due.due) return { ok: true, job: null, why: due.why, at: snap && snap.at || null };
  const page = due.page || 1, size = Number(meta.size) || BBS_PAGE;
  const day = new Date(now).toISOString().slice(0, 10);
  if (meta.day !== day) { meta.day = day; meta.dayCount = 0; }
  if ((meta.dayCount || 0) >= BBS_DAILY_CAP) return { ok: true, job: null, why: "daily_cap", at: snap && snap.at || null };
  const headers = meta.liftedAt ? "tennis" : "kept";
  meta.lastAt = now; meta.lastPage = page;
  let out; try { out = await deps.fetchPage(page, size, { headers }); } catch (e) { out = { status: 0, error: String(e && e.message || e) }; }
  if (out && out.gateWait) { meta.lastGateWait = { at: now, why: out.gateWait }; if (out.retryAfterMs > 0) meta.pausedUntil = Math.max(Number(meta.pausedUntil) || 0, now + Math.min(BBS_PAUSE_MAX_MS, out.retryAfterMs)); await put("meta.json", meta); return { ok: false, job: "snapshot", page, error: "gate_" + out.gateWait, waited: true }; }
  meta.dayCount = (meta.dayCount || 0) + 1; meta.headers = headers;
  let body = null; try { body = out && out.text ? JSON.parse(out.text) : null; } catch (_e) { body = null; }
  const biz = body && body.bizCode != null ? Number(body.bizCode) : null;
  const limited = !!(out && (out.rateLimited || out.status === 429 || biz === 19411 || /rate limit exceeded/i.test(String(out.text || ""))));
  meta.log = (meta.log || []).slice(-19);
  if (limited) {
    meta.pauseMs = Math.min(BBS_PAUSE_MAX_MS, meta.pauseMs ? meta.pauseMs * 2 : BBS_PAUSE0_MS); meta.pausedUntil = now + meta.pauseMs;
    meta.limitedTotal = (meta.limitedTotal || 0) + 1; meta.lastLimitAt = now; meta.lastErr = "rate_limited";
    meta.log.push({ at: now, page, status: out && out.status, biz, limited: true, headers });
    await put("meta.json", meta); return { ok: false, job: "snapshot", page, error: "rate_limited", pausedMs: meta.pauseMs };
  }
  if (!body || (biz !== null && biz !== 10000) || !body.data) {
    if (biz === 19000 && size > 50) meta.size = 50;
    meta.lastErr = (out && out.error) || ("http_" + (out && out.status) + (biz != null ? "_biz_" + biz : "")); meta.log.push({ at: now, page, status: out && out.status, biz, error: meta.lastErr });
    await put("meta.json", meta); return { ok: false, job: "snapshot", page, error: meta.lastErr };
  }
  meta.pauseMs = 0; meta.pausedUntil = 0; meta.lastErr = null; meta.lastOkAt = now;
  if (!meta.liftedAt) meta.liftedAt = now; /* SportyBet answered basketball: from the next read on, tennis headers */
  const merged = bbsMerge(snap, body, page, now, size);
  meta.log.push({ at: now, page, status: out.status, rows: bbsRawCount(body), n: merged.n, nPages: merged.nPages, headers });
  const files = bbsFiles(merged, now);
  await put("snap.json", merged);
  await Promise.all(Object.keys(files).map((k) => put(k, files[k])));
  /* list pages beyond the new count are stale: replace with empty end-of-data pages */
  const pagesNow = files["index.json"].pages; for (let p = pagesNow + 1; p <= (Number(meta.listPages) || 0); p++) await put("list-" + p + ".json", { page: p, pageSize: BBS_PAGE, totalNum: files["index.json"].n, eventCount: 0, hasMore: false, endOfData: true, events: [], data: { tournaments: [] } });
  meta.listPages = pagesNow;
  await put("meta.json", meta);
  return { ok: true, job: "snapshot", page, rows: bbsRawCount(body), n: merged.n, pages: merged.pages, nPages: merged.nPages, partial: merged.partial, next: merged.next, skipped: merged.skipped };
}

/* ---------- reads for the page (R2 only, never SportyBet) ---------- */
async function readText(env, k) { try { const o = await env.BRAIN_BUCKET.get(BBS_PREFIX + k); return o ? await o.text() : null; } catch (_e) { return null; } }
export async function bbsIndex(env) { const t = await readText(env, "index.json"); try { return t ? JSON.parse(t) : null; } catch (_e) { return null; } }
export async function bbsMeta(env) { const t = await readText(env, "meta.json"); try { return t ? JSON.parse(t) : {}; } catch (_e) { return {}; } }

/* GET /sporty/list?page=N : the stored list page, wrapped in the envelope the page already reads. */
export async function bbsListResponse(env, page, now) {
  const idx = await bbsIndex(env);
  if (!idx) return { status: 503, body: { ok: false, error: "snapshot_not_ready", provider: "sportybet-snapshot", detail: "The SportyBet line snapshot has not been built yet (the cron builds it within ~10 minutes)." } };
  const t = await readText(env, "list-" + page + ".json");
  const L = t ? JSON.parse(t) : { page, pageSize: BBS_PAGE, totalNum: idx.n, eventCount: 0, hasMore: false, endOfData: true, events: [], data: { tournaments: [] } };
  const ageMs = Math.max(0, (now || Date.now()) - Number(idx.at || 0));
  return { status: 200, ageMs, body: Object.assign({ bizCode: 10000, ok: true, route: "/sporty/list", provider: "sportybet-snapshot", partial: !!idx.partial, errors: [], cached: true, stale: ageMs > 15 * 60e3, staleAgeMs: ageMs > 15 * 60e3 ? ageMs : 0, snapshotAt: idx.at, snapshotAgeMs: ageMs, at: Date.now() }, L) };
}

/* GET /sporty/event?id= : one match from the snapshot, in the envelope the page already reads. */
export async function bbsEventResponse(env, rawId, now) {
  const m = /^(?:sr:match:)?(\d{1,12})$/.exec(String(rawId || ""));
  if (!m) return { status: 400, body: { ok: false, error: "bad_id", hint: "id must be numeric or sr:match:12345", provider: "sportybet-snapshot" } };
  const id = "sr:match:" + m[1];
  const idx = await bbsIndex(env);
  if (!idx) return { status: 503, body: { ok: false, error: "snapshot_not_ready", provider: "sportybet-snapshot" } };
  const t = await readText(env, "ev-" + bbsBucket(id) + ".json"); const all = t ? JSON.parse(t) : {};
  const e = all[id];
  if (!e) return { status: 404, body: { ok: false, error: "event_not_in_snapshot", provider: "sportybet-snapshot", detail: "This match is not in the SportyBet line snapshot (it has started, or SportyBet does not list it).", eventId: id, snapshotAt: idx.at } };
  const ageMs = Math.max(0, (now || Date.now()) - Number(idx.at || 0));
  const data = Object.assign({}, e, { tournament: { id: e.__tid, name: e.__tn }, category: { id: e.sport.category.id, name: e.__tcat }, sportId: BBS_SPORT, startTime: new Date(e.estimateStartTime).toISOString() });
  return { status: 200, ageMs, body: { bizCode: 10000, ok: true, route: "/sporty/event", provider: "sportybet-snapshot", data, markets: e.markets, marketsUnavailable: !e.markets.length, stale: ageMs > 15 * 60e3, staleAgeMs: ageMs > 15 * 60e3 ? ageMs : 0, quoteAgeMs: ageMs, quoteFetchedAt: idx.at, snapshotAt: idx.at, at: Date.now() } };
}
