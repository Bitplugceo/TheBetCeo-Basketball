/* PART of index.html. */
/* LOCKED INPUT fetchKblMatchDetail: owner order, do not change. */
async function fetchKblMatchDetail(gmkey, opts) {
const id = String(gmkey || "");
if (!id) return null;
const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 60 * 1e3;
const cacheKey = "kbl:detail:" + id;
if (_kblCache.has(cacheKey)) {
const hit = _kblCache.get(cacheKey);
if (hit && Date.now() - (hit.ts || 0) < maxAgeMs) return hit.detail || null;
}
try {
const data = await kblProxyGet("/match/" + encodeURIComponent(id), 2e4);
try {
const _g = data && data.game || {};
if (kblTruthy(_g.isStarted) && !kblTruthy(_g.isEnded)) {
const tc = await kblProxyGet("/match/" + encodeURIComponent(id) + "/text-cast", 8e3);
const rows = Array.isArray(tc) ? tc : Array.isArray(tc && tc.data) ? tc.data : [];
let last = null;
rows.forEach(r => {
if (r && bbStrictFinite(r.m) && bbStrictFinite(r.s) && (!last || Number(r.n) >= Number(last.n))) last = r;
});
if (last && data && typeof data === "object") data.__bbLiveClock = {
m: Number(last.m),
s: Number(last.s),
n: Number(last.n)
};
}
} catch (_tcErr) {
logDebug("fetchKblMatchDetail text-cast failed", {
gmkey: id,
error: String(_tcErr && _tcErr.message || _tcErr)
});
}
if (data && (data.game || data.teamrecords || data.teamRecords)) _kblCache.set(cacheKey, {
ts: Date.now(),
detail: data
});
return data;
} catch (e) {
logDebug("fetchKblMatchDetail failed", {
gmkey: id,
error: String(e && e.message || e)
});
return null;
}
}
/* END LOCKED INPUT */
