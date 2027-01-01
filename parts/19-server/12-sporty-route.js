/* PART of new-worker.js. */
/* LOCKED INPUT bbSportyRoute: owner order, do not change. */
async function bbSportyRoute(request, url, env, ctx) {
  const p = url.pathname;
  if (p === "/sporty/booking") return bbSportyBookingRoute(request, url, env);
  if (p === "/sporty/book") return bbSportyBookTranslated(request, env);
  if (p === "/sporty/cache-status") return sbCacheStatusRoute(request, url, env);
  if (p === "/sporty/snapshot-status") return bbSnapshotStatus(env);
  if (p === "/sporty/realid") {
    const N = await bbNamesLoad(env), ids = {};
    String(url.searchParams.get("ids") || "").split(",").slice(0, 60).forEach(function (x) { const n = /^(?:sr:match:)?\d+$/.test(x.trim()) ? bbIdNum(x) : "", r = n && bbRealIds(N, n); if (r) ids[n] = { sr: r.sr, espn: r.espn }; });
    return bbSportyJson({ ok: true, ids: ids, at: N.at }, 200, BB_SPORTY_CORS);
  }
  if (p !== "/sporty/list" && p !== "/sporty/event" && p !== "/sporty/events") return null;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  if (p === "/sporty/list") return bbGamesList(url, env);
  if (p === "/sporty/event") return bbLinesOne(url, env);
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
  /* A copy corrected to the 1 Jan 2027 rules beats an uncorrected copy of
     the same pick, whatever their stamps say; settlement and hand-made
     changes above still win first. */
  const rg = (p) => !!(p && p.regradeVersion && p.regradedPlayStatus);
  if (rg(cur) !== rg(inc)) return rg(inc) ? inc : cur;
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
