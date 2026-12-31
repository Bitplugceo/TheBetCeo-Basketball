/* PART of new-worker.js. */
      if (outs.length) {
        await Promise.all(outs.map(([k, v]) => r2Store.put(k, v)));
        stored += outs.length;
      }
    }
    const shadowIndexed = indexedShadowRows.length ? await learnShadowIndexWrite(env, userKey, indexedShadowRows) : 0;
    return learnJson({ ok: true, v: 1, stored, skipped, shadowIndexed });
  }
  if (sub === "repair") {
    const enabled = body.enabled == null ? true : !!body.enabled;
    try {
      const r = await sbGateCall(env, { op: "repaircfg", enabled: enabled, userKey: userKey });
      return learnJson({ ok: true, v: 1, repair: r && r.repair ? r.repair : r });
    } catch (e) {
      return learnJson({ ok: false, v: 1, error: String(e && e.message || e) }, 503);
    }
  }
  if (sub === "settle") {
    const enabled = body.enabled == null ? true : !!body.enabled;
    try {
      const r = await sbGateCall(env, { op: "settlecfg", enabled: enabled, userKey: userKey });
      return learnJson({ ok: true, v: 1, settle: r && r.settle ? r.settle : r });
    } catch (e) {
      return learnJson({ ok: false, v: 1, error: String(e && e.message || e) }, 503);
    }
  }
  if (sub === "settleack") {
    const asked = Array.isArray(body.ids) ? body.ids.map(String) : [], ids = [...new Set(asked.filter((id) => LEARN_BATCH_ID_RE.test(id)))];
    if (!ids.length)
      return learnJson({ ok: false, v: 1, error: "no_ids" }, 400);
    if (ids.length > SB_SETTLE_ACK_MAX_IDS)
      return learnJson({ ok: false, v: 1, error: "too_many_ids", maxIds: SB_SETTLE_ACK_MAX_IDS }, 400);
    const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
    let deleted = 0;
    for (let i = 0; i < ids.length; i += 40)
      await Promise.all(ids.slice(i, i + 40).map(async (id) => { if (await r2Store.get(userKey + "/settle/" + id) == null) return; await r2Store.delete(userKey + "/settle/" + id); deleted++; }));
    return learnJson({ ok: true, v: 1, deleted, unusable: asked.filter((id) => !LEARN_BATCH_ID_RE.test(id)).length });
  }
  return learnJson({ ok: false, v: 1, error: "unknown_endpoint" }, 404);
}
__name(learnHandlePost, "learnHandlePost");


async function bbDayScores(day) {
  const r = await fetch(SB_SR_GISMO_BASE + "sport_matches/2/" + day + "/1", { signal: AbortSignal.timeout(20000), headers: { Accept: "application/json", Origin: "https://www.sportradar.com", Referer: "https://www.sportradar.com/", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" } });
  if (!r.ok) throw new Error("sr_http_" + r.status);
  return await r.json();
}
var BB_OWN_PAGE_RE = /^https:\/\/(([a-z0-9-]+\.)?thebetceo-(basketball|ice-hockey|american-football|tennis|baseball|football)\.pages\.dev|bitplugceo\.github\.io)$|^http:\/\/127\.0\.0\.1(:\d+)?$/; /* 127.0.0.1: the hourly robots open the page on their own machine */
function bbOwnPagesOnly(request, res) {
  const from = request.headers.get("Origin");
  if (!from || res.headers.get("Access-Control-Allow-Origin") !== "*") return res;
  const own = BB_OWN_PAGE_RE.test(from) || from === new URL(request.url).origin;
  const put = (r) => { if (own) r.headers.set("Access-Control-Allow-Origin", from); else r.headers.delete("Access-Control-Allow-Origin"); r.headers.append("Vary", "Origin"); return r; };
  try { return put(res); } catch (_e) { return put(new Response(res.body, res)); } /* an answer handed on as it came can not be changed in place */
}
