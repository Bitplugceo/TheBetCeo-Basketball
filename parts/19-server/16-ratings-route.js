/* PART of new-worker.js. */
__name(bbEvidenceBaseRoute, "bbEvidenceBaseRoute");

/* Design: The team ratings of the games still to come (tools/ratings-job.mjs makes them every day), handed to the app as they are stored: no computing time, and a
   browser that opens the app again within three hours does not ask again. */
async function bbRatingsRoute(request, env) {
  if (request.method !== "GET") return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
  if (new URL(request.url).searchParams.get("switches") === "1") { const sw = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("switches/v1/basketball.json") : null; return sw ? new Response(sw.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "no-store" } }) : learnJson({ ok: false, v: 1, error: "no_switches_yet" }, 404); }
  /* ?health=1: is everything alive, written every hour (tools/health-job.mjs) */
  if (new URL(request.url).searchParams.get("health") === "1") { const h = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("health/v1/basketball.json") : null; return h ? new Response(h.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "no-store" } }) : learnJson({ ok: false, v: 1, error: "no_health_yet" }, 404); }
  /* ?brain=1: how far the private brain is with its own test, totals only */
  if (new URL(request.url).searchParams.get("brain") === "1") { const b = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("brain/v1/basketball/status.json") : null; return b ? new Response(b.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=300" } }) : learnJson({ ok: false, v: 1, error: "no_status_yet" }, 404); }
  /* ?players=1: what the missing players of the coming games are worth, made every hour (tools/players-job.mjs) */
  if (new URL(request.url).searchParams.get("players") === "1") { const p = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("bb-seasons/v1/players-play.json.gz") : null; return p ? new Response(p.body.pipeThrough(new DecompressionStream("gzip")), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=600" } }) : learnJson({ ok: false, v: 1, error: "no_absences_yet" }, 404); }
  /* ?specials=1: the three stand-alone markets of the coming games, made every hour (tools/specials-job.mjs) */
  if (new URL(request.url).searchParams.get("specials") === "1") { const s = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("bb-seasons/v1/specials.json.gz") : null; return s ? new Response(s.body.pipeThrough(new DecompressionStream("gzip")), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=600" } }) : learnJson({ ok: false, v: 1, error: "no_specials_yet" }, 404); }
  const obj = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("bb-seasons/v1/next.json.gz") : null;
  if (!obj) return learnJson({ ok: false, v: 1, error: "no_ratings_yet" }, 404);
  return new Response(obj.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "Cache-Control": "private, max-age=10800" } });
}
__name(bbRatingsRoute, "bbRatingsRoute");

var HIST_V1_PREFIX = "hist/";
var HIST_MAX_BYTES = 24 * 1024 * 1024;
var HIST_KINDS = ["ledger", "repair", "picks", "samples", "configs", "probe"];
var HIST_REC_MAX_BYTES = 4 * 1024 * 1024;
var HIST_REC_KINDS = ["pick", "samples-batch", "config", "fixture", "score", "odds", "settlement", "experiment", "backtest", "champion", "approval", "rollback", "ledger-manifest", "probe"];
var HIST_KEY_RE = /^[A-Za-z0-9._:|-]{1,160}$/;
var HIST_SHA_RE = /^[0-9a-f]{64}$/;
function histJson(data, status = 200) {
  return jsonResponse(data, status, TRACKER_NO_STORE_HEADERS);
}
__name(histJson, "histJson");
async function histListAll(bucket, prefix, opts) {
  opts = opts || {};
  const maxPages = opts.maxPages || 50;
  const out = [];
  let cursor = undefined, truncated = false;
  for (let page = 0; page < maxPages; page++) {
    const arg = { prefix, limit: 1000 };
    if (cursor) arg.cursor = cursor;
    if (opts.include) arg.include = opts.include;
    const r = await bucket.list(arg);
    for (const o of (r && r.objects) || []) out.push(o);
    if (!r || !r.truncated) { truncated = false; break; }
    if (!r.cursor) { truncated = true; break; }
    cursor = r.cursor;
    truncated = true;
  }
  return { objects: out, truncated };
}
__name(histListAll, "histListAll");
function histListVersions(bucket, userKey, kind) {
  return histListAll(bucket, HIST_V1_PREFIX + userKey + "/" + kind + "/").then((r) => {
    const objs = r.objects.filter((o) => o && o.key && /\/\d{13}\.json$/.test(o.key));
    objs.sort((a, b) => a.key.localeCompare(b.key));
    return { objects: objs, truncated: !!r.truncated };
  });
}
__name(histListVersions, "histListVersions");
async function histPutVersion(bucket, base, makeText) {
  let ts = Date.now();
  for (let i = 0; i < 500; i++, ts++) {
    const text = makeText(ts);
    const put = await bucket.put(base + ts + ".json", text, { onlyIf: { etagDoesNotMatch: "*" } });
    if (put) return { ts, put, text };
  }
  throw new Error("version_key_exhausted");
}
__name(histPutVersion, "histPutVersion");
