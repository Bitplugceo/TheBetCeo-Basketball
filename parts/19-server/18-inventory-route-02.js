/* PART of new-worker.js. */
function bbInventorySummarize(keys) {
  const groups = new Map;
  for (const k of keys) {
    const ns = bbInventoryNamespaceOf(k);
    const g = groups.get(ns) || Object.assign({ namespace: ns, objects: 0 }, bbInventoryClassify(ns));
    g.objects++;
    groups.set(ns, g);
  }
  return Array.from(groups.values()).sort((a, b) => a.namespace.localeCompare(b.namespace));
}
__name(bbInventorySummarize, "bbInventorySummarize");
async function bbInventoryListAll(bucket, prefix, cap) {
  const keys = [];
  let cursor = undefined, pages = 0, truncated = false;
  do {
    const l = await bucket.list(cursor ? { prefix, cursor, limit: 1000 } : { prefix, limit: 1000 });
    pages++;
    for (const o of ((l && l.objects) || [])) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
    if (cap && keys.length >= cap) { truncated = !!cursor || keys.length > cap; keys.length = cap; break; }
  } while (cursor);
  return { keys: keys, pages: pages, truncated: truncated, cap: cap || null };
}
__name(bbInventoryListAll, "bbInventoryListAll");
async function bbInventoryRoute(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: { "Allow": "GET" } });
  const auth = bbAdminAuth(request, env);
  if (!auth.ok)
    return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (request.method !== "GET")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  const url = new URL(request.url);
  const userKey = sanitizeTrackerUser(url.searchParams.get("user")) || sanitizeTrackerUser(request.headers.get("X-Engine-User")) || "";
  const out = { ok: true, readOnly: true, at: Date.now(), maintenance: await bbMaintRead(env, true), bucket: "thebetceobrain", namespaces: [], ownership: {}, userDetail: null, durableObject: null, versioning: null, limitations: [] };
  try {
    const all = await bbInventoryListAll(env.BRAIN_BUCKET, "", BB_INV_SAFETY_CAP);
    out.totalObjects = all.keys.length;
    out.pagination = { pages: all.pages, truncated: all.truncated, cap: all.cap, complete: !all.truncated };
    out.namespaces = bbInventorySummarize(all.keys);
    if (userKey) {
      const detail = {};
      for (const p of ["hist/" + userKey + "/", "learn/" + userKey + "/b/", "learn/" + userKey + "/r/", "learn/" + userKey + "/settle/", "kv/tk3:" + userKey + ":", "kv/tracker_state_v2:" + userKey]) {
        const r = await bbInventoryListAll(env.BRAIN_BUCKET, p, BB_INV_SAFETY_CAP); if (bbIsLegacyTracker(p)) r.keys = r.keys.filter((k) => k === p);
        detail[p] = { count: r.keys.length, pages: r.pages, truncated: r.truncated, complete: !r.truncated };
      }
      out.userDetail = { user: userKey, counts: detail };
      const kvAll = await bbInventoryListAll(env.BRAIN_BUCKET, "kv/", BB_INV_SAFETY_CAP);
      const mine = kvAll.keys.filter(k => bbRedactKeyForViewer(k, userKey) === k);
      const other = kvAll.keys.filter(k => bbRedactKeyForViewer(k, userKey) !== k);
      out.kvKeys = { mine: mine, otherUsers: { count: other.length, note: "other tenants' key identities redacted; outside this owner's deletion scope" }, pagination: { pages: kvAll.pages, truncated: kvAll.truncated, complete: !kvAll.truncated } };
      const otherUserKeys = all.keys.filter(k => bbRedactKeyForViewer(k, userKey) !== k);
      out.otherTenantKeySummary = { count: otherUserKeys.length, namespaces: bbInventorySummarize(otherUserKeys.map(k => bbRedactKeyForViewer(k, userKey))) };
    }
    out.versioning = { bucketVersioning: "Cloudflare R2 has no S3-style object versioning; objects are single-version", lifecycleRules: "NOT VERIFIED FROM WORKER — actual bucket lifecycle rules must be read via the authenticated Cloudflare API/dashboard (see Phase C2 investigation report)" };
    try {
      out.durableObject = await sbGateCall(env, { op: "storageInventory", viewerUser: userKey });
    } catch (e) {
      out.durableObject = { ok: false, error: String(e && e.message || e) };
      out.limitations.push("durable_object_inventory_failed");
    }
    out.limitations.push("browser localStorage/sessionStorage/IndexedDB/service-worker caches are on-device only and cannot be counted from the Worker");
    out.limitations.push("the separate bb-engine Worker deployment is outside this repository; see the writer map for its status");
  } catch (e) {
    return jsonResponse({ ok: false, error: "inventory_failed", detail: String(e && e.message || e), pagination: out.pagination || null, note: "an enumeration error is never reported as a complete inventory" }, 500);
  }
  return jsonResponse(out, 200);
}
__name(bbInventoryRoute, "bbInventoryRoute");

