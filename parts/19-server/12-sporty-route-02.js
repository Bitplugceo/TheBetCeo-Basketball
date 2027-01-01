/* PART of new-worker.js. */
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
/* Owner 1 Jan 2027: odds/price are deleted from decisions, so no price field
   is kept in the synced tracker, whichever copy of a pick arrives. The page
   regrades play/NO PLAY (it holds the league bases); the worker strips the
   price fields and, in tk3Prefer, never lets an unregraded copy overwrite a
   corrected one. */
const BB_REGRADE_PRICE_FIELDS = new Set(["paidAtPick", "paid", "price", "priceReceipt", "closingReceipt", "closingComparisonReceipt", "shadowPrice", "closingPrice", "closingOppPrice", "closingPriceCapturedAt", "priceClvPct", "clv", "evPerUnit", "noVigProb", "closingNoVigProb", "clvNoVig", "displayPrice", "priceShown"]);
const TK3_SETTLED_DROP = new Set(["h2hCompetition", "phase1Qualification", "adjustmentDependence", "marketIntegrity"]);
function tk3Lean(p) {
  const o = {}, settled = tk3IsSettled(p);
  for (const k in p) {
    if (k === "snapshot" || TK3_DROP.has(k) || BB_REGRADE_PRICE_FIELDS.has(k) || settled && TK3_SETTLED_DROP.has(k))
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
