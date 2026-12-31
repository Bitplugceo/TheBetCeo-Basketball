/* PART of new-worker.js. */
async function sbSettleListRecent(bucket, prefix) {
  const out = [], seen = new Map();
  let cursor;
  for (let page = 0; ; page++) {
    if (page >= 200) throw new Error("the list of records is longer than can be read"); /* a part of it is never taken for the whole */
    const cur = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of cur && cur.objects || []) {
      const id = String(o.key || "").slice(prefix.length);
      if (id && LEARN_BATCH_ID_RE.test(id)) { const at = o.uploaded && o.uploaded.getTime ? o.uploaded.getTime() : 0, had = seen.get(id); if (had) had.at = Math.max(had.at, at); else { const row = { id: id, at: at }; seen.set(id, row); out.push(row); } }
    }
    if (!cur || !cur.truncated) break;
    if (!cur.cursor || cur.cursor === cursor) throw new Error("the list of records is longer than can be read");
    cursor = cur.cursor;
  }
  return out;
}
__name(sbSettleListRecent, "sbSettleListRecent");
function sbSettlePickScanIds(listed, openIds, scannedThrough, leftIds) {
  const left = new Set((Array.isArray(leftIds) ? leftIds : []).map(String)), rank = function (x) { return left.has(x.id) ? 2 : open.has(x.id) ? 1 : 0; };
  const seen = new Set(), open = new Set((Array.isArray(openIds) ? openIds : []).map(String));
  const since = scannedThrough > 0 ? scannedThrough - 10 * 60000 : 0;
  return listed.filter(function (x) { return rank(x) > 0 || !x.at || x.at >= since; })
    .sort(function (a, b) { return rank(b) - rank(a) || b.at - a.at; })
    .map(function (x) { return x.id; }).filter(function (id) { return seen.has(id) ? false : !!seen.add(id); });
}
__name(sbSettlePickScanIds, "sbSettlePickScanIds");
function sbSettleRetryLater(q, reason, now) {
  if (/not_final/.test(String(reason || "")) && now - (Number(q.k) || 0) < 12 * 3600000) { q.n = now + SB_SETTLE_NOT_FINAL_WAIT_MS; return; }
  q.a = (Number(q.a) || 0) + 1;
  q.n = now + Math.min(SB_SETTLE_RETRY_MAX_MS, SB_SETTLE_RETRY_BASE_MS * Math.pow(2, q.a - 1));
}
__name(sbSettleRetryLater, "sbSettleRetryLater");

/* LOCKED INPUT sbParseRetryAfter: owner order, do not change. */
function sbParseRetryAfter(v) {
  if (v == null) return null;
  const raw = String(v).trim();
  if (!raw) return null;
  const secs = Number(raw);
  if (isFinite(secs) && secs > 0) return Math.round(secs * 1000);
  const when = Date.parse(raw);
  if (!isNaN(when)) { const d = when - Date.now(); if (d > 0) return d; }
  return null;
}
/* END LOCKED INPUT */
__name(sbParseRetryAfter, "sbParseRetryAfter");

/* LOCKED INPUT sbClassifyUpstream: owner order, do not change. */
function sbClassifyUpstream(httpStatus, text) {
  let appCode = null;
  try { const j = text ? JSON.parse(text) : null; if (j && typeof j === "object" && j.bizCode != null) appCode = Number(j.bizCode); } catch (_e) {}
  return { appCode: appCode, rateLimited: httpStatus === 429 || appCode === 19411 || /rate limit exceeded/i.test(String(text || "")) };
}
/* END LOCKED INPUT */
__name(sbClassifyUpstream, "sbClassifyUpstream");
