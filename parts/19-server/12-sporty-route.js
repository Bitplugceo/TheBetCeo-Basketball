/* PART of new-worker.js. */
/* LOCKED INPUT bbSportyRoute: owner order, do not change. */
async function bbSportyRoute(request, url, env, ctx) {
  const p = url.pathname;
  if (p === "/sporty/booking") return bbSportyBookingRoute(request, url, env);
  if (p === "/sporty/book") return bbSportyBookTranslated(request, env);
  if (p === "/sporty/cache-status") return sbCacheStatusRoute(request, url, env);
  if (p === "/sporty/snapshot-status") return bbSnapshotStatus(env);
  if (p === "/sporty/realid") {
    const N = await cbNamesLoad(env), ids = {};
    String(url.searchParams.get("ids") || "").split(",").slice(0, 60).forEach(function (x) { const n = /^(?:sr:match:)?\d+$/.test(x.trim()) ? bbCbNum(x) : "", r = n && bbRealIds(N, n); if (r) ids[n] = { sr: r.sr, espn: r.espn }; });
    return bbSportyJson({ ok: true, ids: ids, at: N.at }, 200, BB_SPORTY_CORS);
  }
  if (p === "/sporty/cb/raw") {
    const m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(String(url.searchParams.get("id") || "").trim());
    if (!m) return bbSportyJson({ ok: false, error: "bad_id" }, 400, BB_SPORTY_CORS);
    const out = await cbFetch(env, "/events/" + m[1], cbCacheKey("event", m[1]), CB_EVENT_FRESH_MS, CB_STALE_MS);
    const ev = Object.assign({}, out.body || {}); delete ev.markets;
    return bbSportyJson({ ok: !out.error, error: out.error || null, event: ev }, 200, BB_SPORTY_CORS);
  }
  const cb = p.indexOf("/sporty/cb/") === 0, q = cb ? "/sporty/" + p.slice(11) : p;
  if (q !== "/sporty/list" && q !== "/sporty/event" && q !== "/sporty/events") return null;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  if (cb) {
    if (q === "/sporty/list") return cbListRoute(request, url, env);
    if (q === "/sporty/events") return cbEventsBatchRoute(request, url, env);
    return cbEventRoute(request, url, env);
  }
  if (q === "/sporty/list") {
    if (env && env.CLOUDBET_API_KEY) {
      const cloud = await bbCbListPage(request, url, env, "cloudbet_primary", async function (resp) { return resp; }).catch(function () { return null; });
      if (cloud) {
        try {
          const body = await cloud.clone().json();
          const count = Array.isArray(body.events) ? body.events.length : 0;
          if (count > 0 || body.partial === true || Number(body.totalNum) === 0) return cloud;
        } catch (_e) { return cloud; }
      }
    }
    const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1));
    const snap = await BBS.bbsListResponse(env, page).catch(function () { return null; });
    if (snap && snap.status === 200) return bbSportyJson(snap.body, 200, sbCacheHeaders("hit", snap.ageMs, { "X-Line-Fallback": "sportybet_snapshot_backup", "X-Sporty-Upstream": "sportybet-snapshot" }));
    return bbSportyJson({
      ok: false, error: "cloudbet_fixtures_unavailable",
      detail: "Cloudbet fixtures are unavailable and no cached SportyBet backup exists.",
      provider: "cloudbet", retryable: true
    }, 503, BB_SPORTY_CORS);
  }
  if (q === "/sporty/event") {
    const raw = String(url.searchParams.get("id") || "").trim(), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(raw);
    if (!m) return bbSportyJson({ ok: false, error: "bad_id" }, 400, BB_SPORTY_CORS);
    const id = m[1], cbFor = await sridCloudbetIdFor(env, id).catch(function () { return ""; });
    /* LOCKED NOTE #3: chosen by the owner, see LOCKED-NOTES.md. */
    /* Design (owner's order of 24 Dec 2026): Cloudbet's line first, whatever number the game is asked by; SportyBet's stored copy only when Cloudbet has no line for the game. */
    if (cbFor) {
      const snapOf = async function () { const snap = await BBS.bbsEventResponse(env, "sr:match:" + id).catch(function () { return null; }); return snap && snap.status === 200 ? bbSportyJson(snap.body, 200, sbCacheHeaders("hit", snap.ageMs, { "X-Line-Fallback": "sportybet_snapshot_backup" })) : null; };
      const u = new URL(url.toString()); u.searchParams.set("id", cbFor);
      const mapped = await cbEventRoute(request, u, env).catch(function () { return null; });
      if (!mapped || mapped.status !== 200) { const stored = await snapOf(); if (stored) return stored; }
      if (mapped && mapped.status === 200) {
        try {
          const body = bbFillMarkets(await mapped.clone().json(), await BBS.bbsEventResponse(env, "sr:match:" + id).catch(function () { return null; }));
          if (!(body.markets || []).length) { const stored = await snapOf(); if (stored) return stored; }
          if (body && body.data) body.data.sbEventId = "sr:match:" + id;
          body.sbEventId = "sr:match:" + id; body.requestedId = "sr:match:" + id;
          return bbSportyJson(body, 200, BB_SPORTY_CORS);
        } catch (_e) { return mapped; }
      }
    } else {
      const cloud = await cbEventRoute(request, url, env).catch(function () { return null; });
      if (cloud && cloud.status === 200) {
        try {
          const body = await cloud.clone().json();
          const M = await sridMapLoad(env).catch(function () { return null; });
          const known = M && sridMapGet(M, id);
          /* Cloudbet has no line and the number is not known yet: SportyBet's stored copy, when it is the same game */
          if (!(body.markets || []).length && body.data) {
            const snap = await BBS.bbsEventResponse(env, known || "sr:match:" + id).catch(function () { return null; }), d = snap && snap.status === 200 && snap.body.data;
            if (d && (snap.body.markets || []).length && bbSnapNameKey(d.homeTeamName, d.awayTeamName) === bbSnapNameKey(body.data.homeTeamName, body.data.awayTeamName) && Math.abs(Number(d.estimateStartTime) - Number(body.data.estimateStartTime)) <= 3 * 3600e3) return bbSportyJson(snap.body, 200, sbCacheHeaders("hit", snap.ageMs, { "X-Line-Fallback": "sportybet_snapshot_backup" }));
          }
          if (known && body && body.data) body.data.sbEventId = known;
          if (known) body.sbEventId = known;
          return bbSportyJson(body, 200, BB_SPORTY_CORS);
        } catch (_e) { return cloud; }
      }
    }
    const snap = await BBS.bbsEventResponse(env, "sr:match:" + id).catch(function () { return null; });
    if (snap && snap.status === 200) return bbSportyJson(snap.body, 200, sbCacheHeaders("hit", snap.ageMs, { "X-Line-Fallback": "sportybet_snapshot_backup" }));
    return bbSportyJson({ ok: false, error: "event_not_available", eventId: raw, retryable: true }, 404, BB_SPORTY_CORS);
  }

  const asked = [], seen = {}, refused = [];
  String(url.searchParams.get("ids") || "").split(",").forEach(function (v) {
    const t = String(v || "").trim(), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(t); if (!t || m && seen[m[1]]) return;
    if (m && asked.length < 15) { seen[m[1]] = 1; asked.push(m[1]); } else { const k = m ? "sr:match:" + m[1] : t.slice(0, 40); if (refused.indexOf(k) < 0 && refused.length < 60) refused.push(k); }
  });
  const events = {}, cloudIds = [], viaSporty = {}, missing = refused; /* numbers that were not asked are told as missing */
  for (const id of asked) {
    const cbFor = await sridCloudbetIdFor(env, id).catch(function () { return ""; });
    if (cbFor) {
      viaSporty[cbFor] = id; cloudIds.push(cbFor);
    } else {
      cloudIds.push(id);
    }
  }
  if (cloudIds.length) {
    const u = new URL(url.toString()); u.searchParams.set("ids", Array.from(new Set(cloudIds)).join(","));
    const batch = await cbEventsBatchRoute(request, u, env).catch(function () { return null; });
    let body = null;
    try { body = batch && batch.status === 200 ? await batch.json() : null; } catch (_e) {}
    if (body && body.events) for (const key of Object.keys(body.events)) {
      const n = bbCbNum(key), askedSporty = viaSporty[n], outKey = "sr:match:" + (askedSporty || n), item = body.events[key];
      if (askedSporty && item) bbFillMarkets(item, await BBS.bbsEventResponse(env, outKey).catch(function () { return null; }));
      if (askedSporty && item && item.data) { item.data.sbEventId = "sr:match:" + askedSporty; item.sbEventId = item.data.sbEventId; }
      events[outKey] = item;
    }
  }
  for (const id of asked) {
    const key = "sr:match:" + id;
    if (events[key] && (events[key].markets || []).length) continue;
    const snap = await BBS.bbsEventResponse(env, key).catch(function () { return null; });
    if (snap && snap.status === 200) events[key] = snap.body;
    else if (!events[key]) missing.push(key);
  }
  return bbSportyJson({ ok: true, route: "/sporty/events", provider: "cloudbet+optional-sportybet", events: events, missing: missing, count: Object.keys(events).length, at: Date.now() }, 200, BB_SPORTY_CORS);
}
/* END LOCKED INPUT */
__name(bbSportyRoute, "bbSportyRoute");


var TK3_PREFIX = "tk3:";
var TK3_CHUNK_ID_RE = /^[ar]:\d{4}-\d{2}-\d{2}$/;
var TK3_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function tk3Key(user, part) {
  return TK3_PREFIX + user + ":" + part;
}
__name(tk3Key, "tk3Key");
/* the 31st of February is no day */
function tk3RealDay(d) { const t = Date.parse(d + "T00:00:00Z"); return isFinite(t) && new Date(t).toISOString().slice(0, 10) === d ? d : "0000-00-00"; }
function tk3Day(p) {
  const s = String(p && (p.createdAt || p.eventDate) || "");
  if (/^\d{4}-\d{2}-\d{2}/.test(s))
    return tk3RealDay(s.slice(0, 10));
  const t = Date.parse(s);
  return isFinite(t) ? new Date(t).toISOString().slice(0, 10) : "0000-00-00";
}
__name(tk3Day, "tk3Day");
function tk3IsSettled(p) {
  const st = String(p && p.resultStatus || "").toLowerCase();
  return st !== "" && st !== "pending";
}
__name(tk3IsSettled, "tk3IsSettled");
function tk3PickKey(p) {
  if (!p)
    return "";
  if (p.pickId)
    return String(p.pickId);
  return String(p.signature || "");
}
__name(tk3PickKey, "tk3PickKey");
function tk3Stamp(p) {
  return Date.parse(p && p.updatedAt || "") || Date.parse(p && p.settledAt || "") || Date.parse(p && p.createdAt || "") || Date.parse(p && p.eventDate || "") || 0;
}
__name(tk3Stamp, "tk3Stamp");
function tk3Prefer(cur, inc) {
  if (!cur)
    return inc;
  if (!inc)
    return cur;
  const cs = tk3IsSettled(cur), is = tk3IsSettled(inc);
  /* Design: the last thing done by hand counts. A pick set back to open beats an older result, and a result that came after that beats the open copy. */
  const opened = (p) => Date.parse(p.manualReopenedAt || "") || 0, byHand = (p) => Math.max(Date.parse(p.manualSettledAt || "") || 0, opened(p));
  const settledAt = (p) => Math.max(Date.parse(p.settledAt || "") || 0, Date.parse(p.manualSettledAt || "") || 0);
  if (cs && !is)
    return opened(inc) > settledAt(cur) ? inc : cur;
  if (is && !cs)
    return opened(cur) > settledAt(inc) ? cur : inc;
  const cm = byHand(cur), im = byHand(inc);
  if ((cm || im) && cm !== im)
    return im > cm ? inc : cur;
  const ct = tk3Stamp(cur), it = tk3Stamp(inc);
  return it >= ct ? inc : cur;
}
__name(tk3Prefer, "tk3Prefer");
function tk3IsTomb(p, tombSet) {
  if (!tombSet || !tombSet.size || !p)
    return false;
  return p.pickId && tombSet.has(String(p.pickId)) || p.signature && tombSet.has(String(p.signature));
}
__name(tk3IsTomb, "tk3IsTomb");
function tk3ChunkMeta(picks, text, rev) {
  let w = 0, l = 0, pu = 0, pend = 0;
  for (const p of picks) {
    const st = String(p.resultStatus || "").toLowerCase();
    if (st === "win")
      w++;
    else if (st === "loss")
      l++;
    else if (st === "push")
      pu++;
    else if (!tk3IsSettled(p))
      pend++;
  }
  return { rev, n: picks.length, w, l, p: pu, pend, b: text.length };
}
__name(tk3ChunkMeta, "tk3ChunkMeta");
function tk3StatsFromManifest(m) {
  const s = { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0, pending: 0 };
  for (const id in m.chunks || {}) {
    const c = m.chunks[id];
    s.total += c.n;
    s.wins += c.w;
    s.losses += c.l;
    s.pushes += c.p;
    s.pending += c.pend;
    if (id.startsWith("r:"))
      s.settled += c.n;
  }
  return s;
}
__name(tk3StatsFromManifest, "tk3StatsFromManifest");
function tk3EmptyManifest() {
  return { v: 3, rev: 0, updatedAt: null, stats: { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0, pending: 0 }, chunks: {}, snaps: {}, tomb: [] };
}
__name(tk3EmptyManifest, "tk3EmptyManifest");
/* Design: Working data of a prediction is not kept in the synced tracker. */
const TK3_DROP = new Set(["windowIdentities", "resolvedConfig"]);
const TK3_SETTLED_DROP = new Set(["h2hCompetition", "phase1Qualification", "adjustmentDependence", "marketIntegrity"]);
function tk3Lean(p) {
  const o = {}, settled = tk3IsSettled(p);
  for (const k in p) {
    if (k === "snapshot" || TK3_DROP.has(k) || settled && TK3_SETTLED_DROP.has(k))
      continue;
    if (k.charCodeAt(0) === 95 && k !== "_hasSnap")
      continue;
    o[k] = p[k];
  }
  return o;
}
__name(tk3Lean, "tk3Lean");


var TK3_FIRST_WRITE_WILDCARD = true;
function r2KvAdapter(r2, prefix) {
  const p = prefix || "";
  return {
    async get(key, opts) {
      const obj = await r2.get(p + key);
      if (obj) {
        if (opts && opts.type === "json")
          return await obj.json();
        if (opts && opts.type === "stream")
          return obj.body;
        if (opts && opts.type === "arrayBuffer")
          return await obj.arrayBuffer();
        return await obj.text();
      }
      return null;
    },
    async getVersioned(key) {
      const obj = await r2.get(p + key);
      if (!obj)
        return null;
      return { text: await obj.text(), etag: obj.etag };
    },
    async putIf(key, value, etag) {
      const onlyIf = etag ? { etagMatches: etag } : TK3_FIRST_WRITE_WILDCARD ? { etagDoesNotMatch: "*" } : null;
      const res = await r2.put(p + key, value, onlyIf ? { onlyIf } : void 0);
      return !!res;
    },
    async put(key, value) {
      return await r2.put(p + key, value);
    },
    async delete(key) {
      return await r2.delete(p + key);
    }
  };
}
__name(r2KvAdapter, "r2KvAdapter");
var TRACKER_STATE_PREFIX = "tracker_state_v2:";
var CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Content-Encoding, X-Content-SHA256, X-Tracker-User, X-Engine-User, X-Engine-Proxy-Token, X-Engine-Call-Site, Accept",
  "Access-Control-Max-Age": "86400"
};
