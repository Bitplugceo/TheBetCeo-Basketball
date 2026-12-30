/* PART of new-worker.js. */

__name(tk3DeltaAttempt, "tk3DeltaAttempt");
async function tk3LegacyGet(env, userKey) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  const mText = await r2Store.get(tk3Key(userKey, "m"));
  if (mText == null) {
    const stored = await r2Store.get(getTrackerStateKey(userKey), { type: "stream" });
    if (!stored)
      return jsonResponse({ ok: true, state: cloneDefaultTrackerState() }, 200, TRACKER_NO_STORE_HEADERS);
    const ts2 = typeof IdentityTransformStream !== "undefined" ? new IdentityTransformStream() : new TransformStream();
    const enc2 = new TextEncoder();
    (async () => {
      const w1 = ts2.writable.getWriter();
      await w1.write(enc2.encode('{"ok":true,"state":'));
      w1.releaseLock();
      await stored.pipeTo(ts2.writable, { preventClose: true });
      const w2 = ts2.writable.getWriter();
      await w2.write(enc2.encode("}"));
      await w2.close();
    })();
    return new Response(ts2.readable, { status: 200, headers: TK3_JSON_HEADERS });
  }
  if (!TK3_LEGACY_GET_ENABLED) {
    return jsonResponse({ ok: false, error: "tracker_upgraded_v3", detail: "This app version is out of date. Reload the latest app to sync." }, 409, TRACKER_NO_STORE_HEADERS);
  }
  if (!tk3Whole(mText, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
  const m = JSON.parse(mText);
  const ids = Object.keys(m.chunks || {});
  const st = m.stats || {};
  const stats = { total: st.total || 0, settled: st.settled || 0, wins: st.wins || 0, losses: st.losses || 0, pushes: st.pushes || 0 };
  const groups = [ids.filter((id) => id.startsWith("a:")), ids.filter((id) => id.startsWith("r:"))];
  const ts = typeof IdentityTransformStream !== "undefined" ? new IdentityTransformStream() : new TransformStream();
  const enc = new TextEncoder();
  (async () => {
    const wr = ts.writable.getWriter();
    try {
      await wr.write(enc.encode('{"ok":true,"state":{"activePicks":['));
      for (let g = 0; g < 2; g++) {
        if (g === 1)
          await wr.write(enc.encode('],"archivedPicks":['));
        let first = true;
        for (const id of groups[g]) {
          const s = await r2Store.get(tk3Key(userKey, "c:" + id), { type: "stream" });
          if (!s) {
            if (Number(m.chunks[id] && m.chunks[id].n) > 0) throw new Error("chunk_missing:" + id);
            continue;
          }
          const rd = s.getReader();
          let held = null, started = false, wroteAny = false;
          for (; ; ) {
            const { value, done } = await rd.read();
            if (done)
              break;
            let buf = value;
            if (!started) {
              buf = buf.subarray(1);
              started = true;
            }
            if (held && held.byteLength) {
              if (!wroteAny && !first)
                await wr.write(enc.encode(","));
              await wr.write(held);
              wroteAny = true;
            }
            held = buf;
          }
          if (held && held.byteLength > 1) {
            if (!wroteAny && !first)
              await wr.write(enc.encode(","));
            await wr.write(held.subarray(0, held.byteLength - 1));
            wroteAny = true;
          }
          if (wroteAny)
            first = false;
        }
      }
      await wr.write(enc.encode('],"stats":' + JSON.stringify(stats) + ',"updatedAt":' + JSON.stringify(m.updatedAt || null) + '}}'));
      await wr.close();
    } catch (e) {
      try {
        await wr.abort(e);
      } catch (_) {
      }
    }
  })();
  return new Response(ts.readable, { status: 200, headers: TK3_JSON_HEADERS });
}
__name(tk3LegacyGet, "tk3LegacyGet");

var SB_SRGET_TTL_MS = 18e5;
var SB_SRGET_HISTORY_TTL_MS = 3e5;
var SB_SRGET_KEY_PREFIX = "srget/v1/";
var SB_SRGET_PREFIXES = ["stats_team_lastx/", "stats_team_versus/", "stats_season_fixtures2/", "unique_tournament_seasons/"];
function sbSrGetCacheKey(targetUrl) {
  try {
    const u = new URL(String(targetUrl || ""));
    if (u.hostname !== "stats.fn.sportradar.com") return null;
    const m = u.pathname.match(/gismo\/(.+)$/);
    if (!m) return null;
    const p = m[1];
    for (let i = 0; i < SB_SRGET_PREFIXES.length; i++) {
      if (p.indexOf(SB_SRGET_PREFIXES[i]) === 0) {
        const _hist = SB_SRGET_PREFIXES[i] === "stats_team_lastx/" || SB_SRGET_PREFIXES[i] === "stats_team_versus/";
        const usual = u.pathname === "/sportradar/en/Etc:UTC/gismo/" + p && !u.search;
        return { key: SB_SRGET_KEY_PREFIX + (usual ? "" : "q" + u.pathname.slice(0, -p.length)) + p + u.search, ttl: SB_SRGET_PREFIXES[i] === "stats_season_fixtures2/" ? 6e4 : _hist ? SB_SRGET_HISTORY_TTL_MS : SB_SRGET_TTL_MS };
      }
    }
    return null;
  } catch (_e) { return null; }
}
__name(sbSrGetCacheKey, "sbSrGetCacheKey");

/* LOCKED INPUT getAllowedProxyConfig: owner order, do not change. */
function getAllowedProxyConfig(targetUrl) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:")
    return null;
  const host = parsed.hostname.toLowerCase();
  if (host === "sofascore.com" || host.endsWith(".sofascore.com")) return null;
  if (host === "espn.com" || host.endsWith(".espn.com")) {
    return {
      origin: "https://www.espn.com",
      referer: "https://www.espn.com/",
      cookie: ""
    };
  }
  if (host === "api.kbl.or.kr") {
    return {
      origin: "https://www.kbl.or.kr",
      referer: "https://www.kbl.or.kr/",
      cookie: ""
    };
  }
  if (host === "feeds.incrowdsports.com" || host === "api-live.euroleague.net" || host === "live.euroleague.net") {
    return {
      origin: "https://www.euroleaguebasketball.net",
      referer: "https://www.euroleaguebasketball.net/",
      cookie: ""
    };
  }
if (host === "stats.fn.sportradar.com") {
    return {
      origin: "https://www.sportradar.com",
      referer: "https://www.sportradar.com/",
      cookie: ""
    };
  }
  if (host === "ncaa-api.henrygd.me") {
    return {
      origin: "https://ncaa-api.henrygd.me",
      referer: "https://ncaa-api.henrygd.me/",
      cookie: ""
    };
  }
  return null;
}
/* END LOCKED INPUT */
__name(getAllowedProxyConfig, "getAllowedProxyConfig");

var LEARN_V1_PREFIX = "learn/";
var LEARN_BATCH_ID_RE = /^[A-Za-z0-9][A-Za-z0-9|_.:-]{0,127}$/;
var LEARN_META_MAX_BYTES = 512 * 1024;
var LEARN_POST_MAX_ROWS = 200;
var LEARN_POST_MAX_BYTES = 1536 * 1024;
var LEARN_LIST_MAX = 5000;
var LEARN_ALL_MAX = 3000;
var LEARN_IDS_MAX = 40;
var LEARN_RAW_IDS_MAX = 100;
function learnJson(data, status = 200) {
  return jsonResponse(data, status, TRACKER_NO_STORE_HEADERS);
}
__name(learnJson, "learnJson");

var BB_EVIDENCE_PREFIX = "evidence/v1/";
var BB_EVIDENCE_MAX_BYTES = 4 * 1024 * 1024;
async function bbEvidenceRoute(request, env, url) {
  if (!env || !env.BRAIN_BUCKET) return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey) return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
  const _mEv = await bbMaintRead(env);
  if (_mEv.state !== "disabled") return learnJson(Object.assign({ v: 1 }, bbMaintBlockedPayload("evidence", _mEv.state)), 503);
  const base = BB_EVIDENCE_PREFIX + userKey + "/";
  if (url.pathname === "/evidence/v1/promotions") {
    if (request.method !== "GET") return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
    const pobj = await env.BRAIN_BUCKET.get(base + "promotions.json");
    if (!pobj) return learnJson({ ok: true, v: 1, promotions: null });
    const ptext = await pobj.text();
    if (!tk3Whole(ptext, false)) return learnJson({ ok: false, v: 1, error: "evidence_unreadable", retryable: true }, 503);
    return new Response('{"ok":true,"v":1,"promotions":' + ptext + "}", {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS }
    });
  }
  if (request.method === "GET") {
    const obj = await env.BRAIN_BUCKET.get(base + "latest.json");
    if (!obj) return learnJson({ ok: true, v: 1, report: null });
    const text = await obj.text();
    if (!tk3Whole(text, false)) return learnJson({ ok: false, v: 1, error: "evidence_unreadable", retryable: true }, 503);
    return new Response('{"ok":true,"v":1,"report":' + text + "}", {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS }
    });
  }
  if (request.method === "POST" || request.method === "PUT") {
    const len = Number(request.headers.get("Content-Length") || 0);
    if (len > BB_EVIDENCE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_MAX_BYTES }, 413);
    const text = await request.text();
    if (bytesOf(text) > BB_EVIDENCE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_MAX_BYTES }, 413);
    let report = null;
    try { report = JSON.parse(text); } catch (_e) { report = null; }
    if (!report || typeof report !== "object" || !/^bb-evidence-v\d/.test(String(report.engine || "")) || !(Number(report.generatedAtMs) > 0) || !report.coverage)
      return learnJson({ ok: false, v: 1, error: "bad_report" }, 400);
    if (Number(report.generatedAtMs) > Date.now() + 36e5) return learnJson({ ok: false, v: 1, error: "bad_report" }, 400);
    let promotionsStored = false, promotionsArchived = null;
    const preg = report.promotions;
    if (preg && typeof preg === "object" && (preg.v === 1 || preg.v === 2) && preg.entries && typeof preg.entries === "object" && !Array.isArray(preg.entries)) {
      const curObj = await env.BRAIN_BUCKET.get(base + "promotions.json");
      let cur = null, curText = null;
      if (curObj) { curText = await curObj.text(); try { cur = JSON.parse(curText); } catch (_pe) { cur = null; } }
      const baseHdr = request.headers.get("X-Registry-Base");
      if (baseHdr != null) {
        const storedBase = cur && Number(cur.updatedAtMs) > 0 ? String(Math.floor(Number(cur.updatedAtMs))) : curObj ? "unreadable" : "none";
        if (String(baseHdr).trim() !== storedBase) return learnJson({ ok: false, v: 1, error: "registry_changed", stored: storedBase, base: String(baseHdr).trim() }, 409);
      }
      if (cur && cur.entries && typeof cur.entries === "object") {
        const dropped = Object.keys(cur.entries).filter((k) => !Object.prototype.hasOwnProperty.call(preg.entries, k));
        if (dropped.length) return learnJson({ ok: false, v: 1, error: "registry_would_drop_entries", dropped: dropped.slice(0, 20) }, 409);
      }
      if (curText) {
        const arcKey = base + "promotions-history/" + (cur && Number(cur.updatedAtMs) > 0 ? Math.floor(Number(cur.updatedAtMs)) : "unreadable-" + Date.now()) + ".json";
        if (!(await env.BRAIN_BUCKET.head(arcKey))) await env.BRAIN_BUCKET.put(arcKey, curText, { httpMetadata: { contentType: "application/json" } });
        promotionsArchived = arcKey.slice(base.length);
      }
      await env.BRAIN_BUCKET.put(base + "promotions.json", JSON.stringify(preg), { httpMetadata: { contentType: "application/json" } });
      promotionsStored = true;
    }
    let histKey = base + "history/" + Math.floor(Number(report.generatedAtMs)) + ".json";
    const prior = await env.BRAIN_BUCKET.head(histKey);
    if (!prior) await env.BRAIN_BUCKET.put(histKey, text, { httpMetadata: { contentType: "application/json" } });
    else {
      const old = await env.BRAIN_BUCKET.get(histKey);
      if ((old ? await old.text() : null) !== text) {
        const stem = histKey.slice(0, -5) + "-" + Date.now();
        for (let n = 0; ; n++) { histKey = stem + (n ? "-" + n : "") + ".json"; if (!(await env.BRAIN_BUCKET.head(histKey))) break; }
        await env.BRAIN_BUCKET.put(histKey, text, { httpMetadata: { contentType: "application/json" } });
      }
    }
    const now = await env.BRAIN_BUCKET.get(base + "latest.json");
    let newest = 0; if (now) { try { newest = Number(JSON.parse(await now.text()).generatedAtMs) || 0; } catch (_l) { newest = 0; } }
    if (newest > Date.now() + 36e5) newest = 0; /* a report from the future (a clock that ran ahead) stops nothing */
    const late = Number(report.generatedAtMs) < newest; /* a report that comes in late goes to the past ones, it does not replace a newer one */
    if (!late) await env.BRAIN_BUCKET.put(base + "latest.json", text, { httpMetadata: { contentType: "application/json" } });
    return learnJson({ ok: true, v: 1, stored: true, bytes: bytesOf(text), historyKey: histKey.slice(base.length), historyExisted: !!prior, promotionsStored: promotionsStored, promotionsArchived: promotionsArchived });
  }
  return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
}
__name(bbEvidenceRoute, "bbEvidenceRoute");

/* Design: A game learnt from once is saved and never learnt again. */
var BB_EVIDENCE_BASE_MAX_BYTES = 90 * 1024 * 1024;
async function bbEvidenceBaseRoute(request, env, url) {
  if (!env || !env.BRAIN_BUCKET) return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey) return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
  const key = BB_EVIDENCE_PREFIX + userKey + (url.pathname === "/evidence/v1/pack" ? "/pack.ndjson.gz" : "/base.json.gz");
  if (request.method === "GET") {
    const obj = await env.BRAIN_BUCKET.get(key);
    if (!obj) return learnJson({ ok: true, v: 1, base: null }, 404);
    return new Response(obj.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "X-Base-Saved": String(obj.uploaded && obj.uploaded.getTime ? obj.uploaded.getTime() : ""), ...TRACKER_NO_STORE_HEADERS } });
  }
  if (request.method === "PUT" || request.method === "POST") {
    const frozen = await bbMaintGate(env, "evidence_base"); if (frozen) return frozen;
    const len = Number(request.headers.get("Content-Length") || 0);
    if (!(len > 20)) return learnJson({ ok: false, v: 1, error: "length_required" }, 411);
    if (len > BB_EVIDENCE_BASE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_BASE_MAX_BYTES }, 413);
    const stream = request.body; if (!stream) return learnJson({ ok: false, v: 1, error: "no_body" }, 400);
    const fixed = new FixedLengthStream(len); request.body.pipeTo(fixed.writable).catch(function () {});
    await env.BRAIN_BUCKET.put(key, fixed.readable, { httpMetadata: { contentType: "application/gzip" } });
    return learnJson({ ok: true, v: 1, stored: true, bytes: len });
  }
  return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
}
