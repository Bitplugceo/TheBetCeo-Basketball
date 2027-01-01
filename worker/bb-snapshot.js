/* LOCKED INPUT FILE. Owner order (21 Dec 2026): this code fetches or reads stats, fixtures or market lines. No AI model or developer may
   change, rename, refactor or "fix" it unless the owner asks for that change in their own words.
   tests/locked-inputs.test.mjs fails, and the worker is not deployed, when it is changed. */

export const BBS_SPORT = "sr:sport:2";
export const BBS_MARKETS = ["219", "223", "225", "68", "90", "227", "228", "69", "70", "236", "756", "757", "1193", "1195"]; /* every page-box market, incl. quarter team totals and highest/lowest quarter: not asking SportyBet for them made them read "Not offered" (1 Jan 2027) */
/* Design (owner's orders of 30 and 31 Dec 2026: "All those markets are on sportybet"): the markets without a box of their own, under the numbers of SportyBet's own menu. They are asked for in the same question as the
   others, so no read is added. An answer to the longer question that is no list, or that lacks the usual markets, sets it off for a day and the short question is asked again. At most three lines of each are kept. */
export const BBS_MORE = ["292", "303", "66", "88", "849", "964", "1199", "1174", "1178", "1175", "900961", "900974", "900976", "900977"], BBS_MORE_LINES = 3, BBS_MORE_OFF_MS = 24 * 3600e3;
/* The owner's rule "If fetching breaks, stop and restore first": the longer question went live on 31 Dec 2026 at 00:29 UTC and SportyBet refused all four reads after it, so the question of before is asked again.
   Whether the longer one was the reason is not proven; it comes back only on the owner's word. */
export const BBS_LONG = false;
export const bbsMoreOn = (meta, now, long = BBS_LONG) => long === true && !(meta && now - (Number(meta.moreOffAt) || 0) < BBS_MORE_OFF_MS);
export const BBS_PAGE = 100;
/* Design (owner's order of 29 Dec 2026): every page is read again after 30 minutes. One page is asked for at a time, 10 minutes apart, so three pages are new within 30 minutes and, with a refusal in between, within the hour. A page stays until its next turn, also after a refusal; after refusals in a row the wait is 30 minutes at most. */
export const BBS_GAP_MS = 10 * 60e3, BBS_RENEW_MS = 30 * 60e3;
export const BBS_PAUSE0_MS = 10 * 60e3, BBS_PAUSE_MAX_MS = 30 * 60e3;
export const BBS_DAILY_CAP = 400;
/* later games are read less often since the reads go to the next hours, so their page stays longer; a game that starts within the next hours never keeps a copy of more than 4 hours */
export const BBS_PAGE_KEEP_MS = 8 * 3600e3, BBS_NEAR_KEEP_MS = 4 * 3600e3;
const young = (e, pageAt, at) => at - (Number(e.pgAt) || Number(pageAt[e.pg]) || 0) <= (e.estimateStartTime - at <= BBS_SOON_H * 3600e3 ? BBS_NEAR_KEEP_MS : BBS_PAGE_KEEP_MS);
export const BBS_PREFIX = "bb-sb-snapshot/v1/";
export const BBS_BUCKETS = 16;

/* Design (owner's order of 30 Dec 2026: "I just don't want a situation whereby the Snapshot lines will be too old"): when the list fills two pages or more, two of three reads ask only for the
   games of the next hours, which fit on one page. That page is called "soon". No read is added: there are as many as when every page is read once in 30 minutes, and the pauses and the daily cap stay as they are. */
export const BBS_SOON = "soon", BBS_SOON_H = 6, BBS_SOON_MIN_H = 1.5, BBS_SOON_PAGES = 2;
export function bbsListPath(page, size, hours, more) {
  if (page === BBS_SOON) return bbsListPath(1, size, 0, more) + "&timeline=" + (Number(hours) || BBS_SOON_H);
  return "pcUpcomingEvents?sportId=" + encodeURIComponent(BBS_SPORT) + "&marketId=" + (more ? BBS_MARKETS.concat(BBS_MORE) : BBS_MARKETS).join(",") + "&pageSize=" + (size || BBS_PAGE) + "&pageNum=" + page;
}

export function bbsBlocked(cat, tn) {
  const s = String(cat || "") + " " + String(tn || "");
  return /simulated|\bsrl\b|virtual|\bebasketball\b|e-basketball|esoccer|\b2k\d*\b/i.test(s);
}

const num = (x) => { const n = Number(x); return Number.isFinite(n) ? n : null; };

export function bbsMarket(m) {
  if (!m || m.id == null) return null;
  const id = String(m.id); if (!BBS_MARKETS.includes(id) && !BBS_MORE.includes(id)) return null;
  const outs = (Array.isArray(m.outcomes) ? m.outcomes : []).filter((o) => o && o.id != null).map((o) => ({ id: String(o.id), desc: String(o.desc || ""), odds: num(o.odds) != null ? String(o.odds) : null, isActive: Number(o.isActive) === 1 ? 1 : 0 }));
  const said = m.status == null || String(m.status).trim() === "" ? NaN : Number(m.status), open = said === 0;
  const live = outs.filter((o) => o.isActive === 1 && Number(o.odds) > 1).length;
  return {
    id, name: String(m.name || m.desc || ""), desc: String(m.desc || m.name || ""), title: m.title != null ? String(m.title) : undefined,
    group: m.group != null ? String(m.group) : undefined, specifier: String(m.specifier || "").split(/[|&]/).map((x) => { const i = x.indexOf("="); if (i < 0) return x.trim().toLowerCase(); const k = x.slice(0, i).trim().toLowerCase(), v = x.slice(i + 1).trim(), n = Number(v); return k + "=" + (v !== "" && Number.isFinite(n) ? String(n + 0 || 0) : v); }).filter(Boolean).sort((a, b) => { const rank = (x) => x.startsWith("quarternr=") ? 0 : x.startsWith("total=") ? 1 : x.startsWith("hcp=") ? 2 : 3; return rank(a) - rank(b) || a.localeCompare(b); }).join("|") /* canonical specifier */, status: Number.isFinite(said) ? said : 1,
    favourite: Number(m.favourite) === 1 ? 1 : 0, cbMain: Number(m.favourite) === 1, suspended: !(open && live >= 2), outcomes: outs, provider: "sportybet",
  };
}

/* of the markets without a box: the open lines first, SportyBet's own main line before the others, then the one whose sides stand closest together */
export function bbsFewLines(markets) {
  const wide = (m) => { const v = m.outcomes.filter((o) => Number(o.odds) > 1).map((o) => 1 / Number(o.odds)); return v.length > 1 ? Math.max(...v) - Math.min(...v) : 9; }, seen = {}, keep = new Set();
  markets.filter((m) => BBS_MORE.includes(m.id)).sort((a, b) => a.suspended - b.suspended || b.favourite - a.favourite || wide(a) - wide(b)).forEach((m) => { const k = m.id + "|" + ((/quarternr=(\d)/.exec(m.specifier) || [])[1] || ""); if ((seen[k] = (seen[k] || 0) + 1) <= BBS_MORE_LINES) keep.add(m); });
  return markets.filter((m) => !BBS_MORE.includes(m.id) || keep.has(m));
}
export function bbsEvent(e, t) {
  if (!e || !e.eventId) return { skip: "no id" };
  const c = (e.sport && e.sport.category) || {}, tour = c.tournament || {};
  const cat = String(c.name || (t && t.categoryName) || (t && t.category && t.category.name) || ""), tn = String(tour.name || (t && t.name) || ""), tid = String(tour.id || (t && t.id) || "");
  if (bbsBlocked(cat, tn)) return { skip: "simulated" };
  if (Number(e.status) !== 0) return { skip: "not pre-match" };
  const markets = bbsFewLines((Array.isArray(e.markets) ? e.markets : []).map(bbsMarket).filter(Boolean));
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
  return tours.reduce((s, t) => s + (t && Array.isArray(t.events) ? t.events.length : 0), 0);
}

export function bbsMerge(prev, body, pageNum, at, size) {
  const d = body && body.data; const tours = Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []);
  const asked = size || BBS_PAGE, raw = bbsRawCount(body), totalNum = Number(d && d.totalNum) || raw;
  const pageSize = pageNum === 1 && raw > 0 && raw < asked && raw < totalNum ? raw : asked;
  const nPages = Math.max(1, Math.ceil(totalNum / pageSize));
  const old = prev && prev.v === 1 && prev.pageAt && (prev.pageSize || BBS_PAGE) === pageSize ? prev : null;
  const pageAt = {}; const skipped = {};
  if (old && old.pageAt[BBS_SOON] && at - old.pageAt[BBS_SOON] <= BBS_PAGE_KEEP_MS) pageAt[BBS_SOON] = old.pageAt[BBS_SOON];
  if (old) Object.keys(old.pageAt).forEach((p) => { if (+p !== pageNum && +p <= nPages && at - old.pageAt[p] <= BBS_PAGE_KEEP_MS) pageAt[p] = old.pageAt[p]; });
  pageAt[pageNum] = at;
  const byId = new Map();
  if (old) (old.events || []).forEach((e) => { if (pageAt[e.pg] && e.pg !== pageNum && e.estimateStartTime > at && young(e, old.pageAt, at)) byId.set(e.eventId, e); });
  tours.forEach((t) => (t && Array.isArray(t.events) ? t.events : []).forEach((e) => { const r = bbsEvent(e, t); if (r.skip) { skipped[r.skip] = (skipped[r.skip] || 0) + 1; return; } r.ev.pg = pageNum; byId.set(r.ev.eventId, r.ev); }));
  const events = [...byId.values()].sort((x, y) => x.estimateStartTime - y.estimateStartTime || (x.eventId < y.eventId ? -1 : 1));
  const times = Object.values(pageAt), have = Object.keys(pageAt).filter((p) => p !== BBS_SOON).length;
  return { ok: true, v: 1, at: Math.min(...times), newestAt: Math.max(...times), n: events.length, pages: have, nPages, pageSize, totalNum, pageAt,
    partial: have < nPages, next: pageNum >= nPages ? 1 : pageNum + 1, skipped, events };
}

/* is this answer really the games of the next hours? When SportyBet does not know the question it sends its ordinary first page */
export function bbsSoonFits(body, at, hours) {
  const d = body && body.data, tours = Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []), last = at + (hours + 1) * 3600e3; let n = 0;
  for (const t of tours) for (const e of t && Array.isArray(t.events) ? t.events : []) { const s = Number(e && e.estimateStartTime); if (!(s > 0)) continue; if (s > last) return false; n++; }
  return n > 0;
}
/* the games of the next hours take the place of their older copies; every other game stays as it was read */
export function bbsMergeSoon(prev, body, at, hours) {
  const d = body.data, tours = Array.isArray(d) ? d : d.tournaments, raw = bbsRawCount(body), end = at + hours * 3600e3, known = (prev.events || []).filter((e) => e.estimateStartTime > at && e.estimateStartTime < end).length,
    whole = raw >= (Number(d.totalNum) || raw) && raw * 2 >= known, /* an answer with less than half of the known games takes nothing off */ byId = new Map(), skipped = {};
  /* a game of these hours that is not in a whole answer was taken off */
  (prev.events || []).forEach((e) => { if (e.estimateStartTime > at && young(e, prev.pageAt, at) && !(whole && e.estimateStartTime < end - 10 * 60e3)) byId.set(e.eventId, e); });
  tours.forEach((t) => (t && Array.isArray(t.events) ? t.events : []).forEach((e) => { const r = bbsEvent(e, t); if (r.skip) { skipped[r.skip] = (skipped[r.skip] || 0) + 1; return; } if (!(r.ev.estimateStartTime > at)) return; r.ev.pg = BBS_SOON; r.ev.pgAt = at; byId.set(r.ev.eventId, r.ev); }));
  const events = [...byId.values()].sort((x, y) => x.estimateStartTime - y.estimateStartTime || (x.eventId < y.eventId ? -1 : 1)), pageAt = Object.assign({}, prev.pageAt, { [BBS_SOON]: at });
  return Object.assign({}, prev, { newestAt: at, n: events.length, pageAt, skipped, events });
}
/* an answer that did not fit is asked for again after a day */
const bbsAims = (snap, meta, now) => !!(snap && snap.pageAt && snap.nPages >= BBS_SOON_PAGES && !(meta && meta.soon && meta.soon.unknown && now - (Number(meta.soon.at) || 0) < 24 * 3600e3));
export const bbsWantsSoon = (snap, meta, now) => (bbsAims(snap, meta, now) && !snap.partial && (Number(meta && meta.turn) || 0) % 3 !== 2);
/* Design: The next page is the one whose last try is the longest ago. A page SportyBet refuses goes to the back and never keeps the others waiting. */
export function bbsNextPage(snap, meta) {
  const tried = {}; (Array.isArray(meta && meta.log) ? meta.log : []).forEach((x) => { if (x && x.page && x.page !== BBS_SOON) tried[x.page] = x.at; });
  let best = 1; for (let p = 2; p <= ((snap && snap.nPages) || 1); p++) if ((tried[p] || 0) < (tried[best] || 0)) best = p;
  return best;
}

export function bbsDue(snap, meta, now) {
  meta = meta || {};
  if (Number(meta.pausedUntil) > now) return { due: false, why: "paused" };
  if (Number(meta.lastAt) && now - Number(meta.lastAt) < BBS_GAP_MS - 30e3) return { due: false, why: "gap" };
  if (!snap || !snap.pageAt || snap.partial) return { due: true, page: bbsNextPage(snap, meta) };
  const times = Object.keys(snap.pageAt).filter((p) => p !== BBS_SOON).map((p) => snap.pageAt[p]).map((v) => (v == null || v === "" || typeof v === "boolean" ? NaN : Number(v)));
  if (times.length < (snap.nPages || 1) || times.some((v) => !Number.isFinite(v))) return { due: true, page: bbsNextPage(snap, meta) };
  if (bbsAims(snap, meta, now)) { if (now - Math.max(...Object.values(snap.pageAt).map((v) => Number(v) || 0)) < BBS_RENEW_MS / snap.nPages - 30e3) return { due: false, why: "fresh" }; return { due: true, page: bbsWantsSoon(snap, meta, now) ? BBS_SOON : bbsNextPage(snap, meta) }; }
  return now - Math.min(...times) >= BBS_RENEW_MS - 30e3 ? { due: true, page: bbsNextPage(snap, meta) } : { due: false, why: "fresh" };
}

export function bbsBucket(eventId) { const m = /(\d+)$/.exec(String(eventId || "")); return m ? Number(m[1].slice(-6)) % BBS_BUCKETS : 0; }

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
  files["index.json"] = { at: snap.at, soonAt: snap.pageAt && snap.pageAt[BBS_SOON] || null, newestAt: snap.newestAt, pageAt: snap.pageAt, n: ev.length, pages, nPages: snap.nPages, partial: snap.partial, totalNum: snap.totalNum };
  return files;
}

/* why an answer that calls itself good is not to be kept: its list is no list, or it says there are games and carries none */
export function bbsBadBody(body) {
  const d = body && body.data, tours = Array.isArray(d) ? d : d && typeof d === "object" ? d.tournaments : null;
  if (!Array.isArray(tours)) return "no_list";
  if (tours.some((t) => !t || typeof t !== "object" || t.events != null && !Array.isArray(t.events))) return "broken_list";
  return !bbsRawCount(body) && Number(d.totalNum) > 0 ? "empty_but_total" : "";
}

/* ten games or more and hardly one of them with a total of the game: the usual markets got lost */
export function bbsLost(body) {
  const d = body && body.data, tours = Array.isArray(d) ? d : d && Array.isArray(d.tournaments) ? d.tournaments : []; let n = 0, has = 0;
  for (const t of tours) for (const e of t && Array.isArray(t.events) ? t.events : []) { if (!e || bbsBlocked("", t && t.name)) continue; n++; if ((Array.isArray(e.markets) ? e.markets : []).some((m) => m && BBS_MARKETS.includes(String(m.id)))) has++; }
  return n >= 10 && has < n * 0.2;
}
export async function bbsRefresh(env, deps, now) {
  now = now || Date.now();
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, error: "no_store" };
  const get = async (k, d) => { /* a read that breaks off is tried again, then the run ends: an empty list is never written over the real one */
    for (let i = 0; ; i++) { try { const o = await B.get(BBS_PREFIX + k), text = o ? await o.text() : ""; try { return text ? JSON.parse(text) : d; } catch (_p) { return d; } } catch (e) { if (i >= 2) throw e; } } };
  const put = (k, v) => B.put(BBS_PREFIX + k, JSON.stringify(v), { httpMetadata: { contentType: "application/json" } });
  const meta = await get("meta.json", {}); const snap = await get("snap.json", null);
  const due = bbsDue(snap, meta, now); if (!due.due) return { ok: true, job: null, why: due.why, at: snap && snap.at || null };
  let page = due.page || 1; const size = Number(meta.size) || BBS_PAGE;
  const day = new Date(now).toISOString().slice(0, 10);
  if (meta.day !== day) { meta.day = day; meta.dayCount = 0; }
  if ((meta.dayCount || 0) >= BBS_DAILY_CAP) return { ok: true, job: null, why: "daily_cap", at: snap && snap.at || null };
  const headers = meta.liftedAt ? "tennis" : "kept";
  meta.lastAt = now; meta.lastPage = page; const soon = page === BBS_SOON, hours = Number(meta.soon && meta.soon.h) || BBS_SOON_H;
  const wide = bbsMoreOn(meta, now, deps.long); let out; try { out = await deps.fetchPage(page, size, { headers, hours, more: wide }); } catch (e) { out = { status: 0, error: String(e && e.message || e) }; }
  if (out && out.gateWait) { meta.lastGateWait = { at: now, why: out.gateWait }; if (out.retryAfterMs > 0) meta.pausedUntil = Math.max(Number(meta.pausedUntil) || 0, now + Math.min(BBS_PAUSE_MAX_MS, out.retryAfterMs)); await put("meta.json", meta); return { ok: false, job: "snapshot", page, error: "gate_" + out.gateWait, waited: true }; }
  meta.dayCount = (meta.dayCount || 0) + 1; meta.headers = headers; meta.turn = ((Number(meta.turn) || 0) + 1) % 3;
  let body = null; try { body = out && out.text ? JSON.parse(out.text) : null; } catch (_e) { body = null; }
  const biz = body && body.bizCode != null ? Number(body.bizCode) : null;
  const limited = !!(out && (out.rateLimited || out.status === 429 || biz === 19411 || /rate limit exceeded/i.test(String(out.text || ""))));
  meta.log = (meta.log || []).slice(-119);
  if (limited) {
    meta.pauseMs = Math.min(BBS_PAUSE_MAX_MS, meta.pauseMs ? meta.pauseMs * 2 : BBS_PAUSE0_MS); meta.pausedUntil = now + meta.pauseMs;
    meta.limitedTotal = (meta.limitedTotal || 0) + 1; meta.lastLimitAt = now; meta.lastErr = "rate_limited";
    meta.log.push({ at: now, page, status: out && out.status, biz, limited: true, headers });
    await put("meta.json", meta); return { ok: false, job: "snapshot", page, error: "rate_limited", pausedMs: meta.pauseMs };
  }
  const broken = body && body.data && (biz === null || biz === 10000) ? bbsBadBody(body) : "", st = Number(out && out.status), refused = (st === 200 || st === 400 || st === 414 || st === 422) && (!body || (biz !== null && biz !== 10000) || !body.data || !!broken && !(page > 1 && broken === "empty_but_total"));
  /* the longer question was not understood, or the usual markets did not come with it: the short one is asked from now on */
  if (wide && (refused || body && !broken && bbsLost(body))) { meta.moreOffAt = now; if (!refused) { meta.lastErr = "usual_markets_missing"; meta.log.push({ at: now, page, status: out.status, error: meta.lastErr }); await put("meta.json", meta); return { ok: false, job: "snapshot", page, error: meta.lastErr }; } }
  if (!body || (biz !== null && biz !== 10000) || !body.data || broken && !(page > 1 && broken === "empty_but_total")) {
    if (biz === 19000 && size > 50) meta.size = 50;
    meta.lastErr = (out && out.error) || broken || ("http_" + (out && out.status) + (biz != null ? "_biz_" + biz : "")); meta.log.push({ at: now, page, status: out && out.status, biz, error: meta.lastErr });
    await put("meta.json", meta); return { ok: false, job: "snapshot", page, error: meta.lastErr };
  }
  meta.pauseMs = 0; meta.pausedUntil = 0; meta.lastErr = null; meta.lastOkAt = now;
  if (!meta.liftedAt) meta.liftedAt = now;
  let merged = null;
  try { /* a page that was read but could not be kept is written down, so the next run goes on */
  if (soon && !bbsRawCount(body)) { const known = snap.events.filter((e) => e.estimateStartTime > now && e.estimateStartTime < now + hours * 3600e3).length; meta.soon = known > 2 ? { unknown: true, at: now, h: hours } : { h: Math.min(24, hours * 2), at: now, n: 0 }; if (known > 2) meta.lastErr = "soon_empty"; merged = Object.assign({}, snap, { newestAt: now }); } /* nothing came: nothing is taken off */
  else if (soon && !bbsSoonFits(body, now, hours)) { meta.soon = { unknown: true, at: now, h: hours }; page = 1; merged = bbsMerge(snap, body, 1, now, size); } /* what came is the first page: it is kept as that */
  else if (soon) { const total = Number(body.data.totalNum) || 0, more = total > bbsRawCount(body); meta.soon = { h: more ? Math.max(BBS_SOON_MIN_H, hours / 2) : total < size / 2 ? Math.min(BBS_SOON_H, hours * 2) : hours, at: now, n: total }; merged = bbsMergeSoon(snap, body, now, hours); }
  else merged = bbsMerge(snap, body, page, now, size);
  meta.log.push({ at: now, page, status: out.status, rows: bbsRawCount(body), n: merged.n, nPages: merged.nPages, headers, more: wide ? merged.events.filter((e) => (Number(e.pgAt) || merged.pageAt[e.pg]) === now && e.markets.some((m) => BBS_MORE.includes(m.id))).length : null });
  const files = bbsFiles(merged, now);
  /* the lists are written beside the ones in use, and the index, which says which ones count, comes last: a reader never sees half of a run */
  const was = await get("index.json", null), gen = was && was.gen === "a/" ? "b/" : "a/", index = Object.assign(files["index.json"], { gen });
  await Promise.all(Object.keys(files).filter((k) => k !== "index.json").map((k) => put(gen + k, files[k])));
  await put("index.json", index);
  await put("snap.json", merged);
  meta.listPages = index.pages;
  } catch (e) {
    meta.lastErr = "not_kept: " + String(e && e.message || e).slice(0, 160); meta.log.push({ at: now, page, status: out.status, error: meta.lastErr });
    await put("meta.json", meta); return { ok: false, job: "snapshot", page, error: meta.lastErr };
  }
  await put("meta.json", meta);
  if (deps.onPage) deps.onPage({ body, page, at: now });
  return { ok: true, job: "snapshot", page, rows: bbsRawCount(body), n: merged.n, pages: merged.pages, nPages: merged.nPages, partial: merged.partial, next: merged.next, skipped: merged.skipped };
}

async function readText(env, k) { try { const o = await env.BRAIN_BUCKET.get(BBS_PREFIX + k); return o ? await o.text() : null; } catch (_e) { return null; } }
export async function bbsIndex(env) { const t = await readText(env, "index.json"); try { return t ? JSON.parse(t) : null; } catch (_e) { return null; } }
export async function bbsMeta(env) { const t = await readText(env, "meta.json"); try { return t ? JSON.parse(t) : {}; } catch (_e) { return {}; } }

export async function bbsListResponse(env, page, now) {
  const idx = await bbsIndex(env);
  if (!idx) return { status: 503, body: { ok: false, error: "snapshot_not_ready", provider: "sportybet-snapshot", detail: "The SportyBet line snapshot has not been built yet (the cron builds it page by page, one every 30 minutes)." } };
  const t = page <= (Number(idx.pages) || 1) ? await readText(env, (idx.gen || "") + "list-" + page + ".json") : null;
  let kept = null; try { kept = t ? JSON.parse(t) : null; } catch (_e) { return { status: 503, body: { ok: false, error: "snapshot_not_ready", provider: "sportybet-snapshot", detail: "The stored list could not be read." } }; }
  const L = kept && typeof kept === "object" ? kept : { page, pageSize: BBS_PAGE, totalNum: idx.n, eventCount: 0, hasMore: false, endOfData: true, events: [], data: { tournaments: [] } };
  const ageMs = Math.max(0, (now || Date.now()) - Number(idx.at || 0));
  return { status: 200, ageMs, body: Object.assign({ bizCode: 10000, ok: true, route: "/sporty/list", provider: "sportybet-snapshot", partial: !!idx.partial, errors: [], cached: true, stale: ageMs > 15 * 60e3, staleAgeMs: ageMs > 15 * 60e3 ? ageMs : 0, snapshotAt: idx.at, snapshotAgeMs: ageMs, at: Date.now() }, L) };
}

export async function bbsEventResponse(env, rawId, now) {
  const m = /^(?:sr:match:)?(\d{1,12})$/.exec(String(rawId || ""));
  if (!m) return { status: 400, body: { ok: false, error: "bad_id", hint: "id must be numeric or sr:match:12345", provider: "sportybet-snapshot" } };
  const id = "sr:match:" + m[1];
  const idx = await bbsIndex(env);
  if (!idx) return { status: 503, body: { ok: false, error: "snapshot_not_ready", provider: "sportybet-snapshot" } };
  const t = await readText(env, (idx.gen || "") + "ev-" + bbsBucket(id) + ".json");
  let all = null; try { all = t ? JSON.parse(t) : {}; } catch (_e) { all = null; }
  if (!all || typeof all !== "object") return { status: 503, body: { ok: false, error: "snapshot_not_ready", provider: "sportybet-snapshot", detail: "The stored lines could not be read." } };
  const e = all[id];
  if (!e || typeof e !== "object" || !Array.isArray(e.markets) || !e.sport || !e.sport.category || !(Number(e.estimateStartTime) > 0)) return { status: 404, body: { ok: false, error: "event_not_in_snapshot", provider: "sportybet-snapshot", detail: "This match is not in the SportyBet line snapshot (it has started, or SportyBet does not list it).", eventId: id, snapshotAt: idx.at } };
  /* the age of the page this game stands on, not of the oldest page */
  const own = Number(e.pgAt) || Number(idx.pageAt && idx.pageAt[e.pg]) || Number(idx.at || 0), ageMs = Math.max(0, (now || Date.now()) - own);
  const data = Object.assign({}, e, { tournament: { id: e.__tid, name: e.__tn }, category: { id: e.sport.category.id, name: e.__tcat }, sportId: BBS_SPORT, startTime: new Date(e.estimateStartTime).toISOString() });
  return { status: 200, ageMs, body: { bizCode: 10000, ok: true, route: "/sporty/event", provider: "sportybet-snapshot", data, markets: e.markets, marketsUnavailable: !e.markets.length, stale: ageMs > 15 * 60e3, staleAgeMs: ageMs > 15 * 60e3 ? ageMs : 0, quoteAgeMs: ageMs, quoteFetchedAt: own, snapshotAt: own, at: Date.now() } };
}
