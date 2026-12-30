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
  if (q === "/sporty/list") return bbGamesList(url, env);
  if (q === "/sporty/event") return bbLinesOne(url, env);
  return bbLinesMany(url, env);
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
