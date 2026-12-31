/* PART of index.html. */
const _srCache = new Map;
/* LOCKED INPUT srGet: owner order, do not change. */
async function srGet(path, maxAgeMs, untilMs) {
const hit = _srCache.get(path);
/* a copy may live until the end of the game, but never longer than an hour */
if (hit && Date.now() < (Number(hit.until) > 0 ? Math.min(Number(hit.until), hit.at + 36e5) : hit.at + (maxAgeMs || 12e4))) return hit.data;
const _srParse = j => {
const d = j && j.doc && j.doc[0];
if (!d || d.event === "exception") throw new Error("Sportradar: " + (d && d.data && d.data.message || "no data"));
if (d.data == null) throw new Error("Sportradar: no data"); /* a reason, never an empty fault */
return d.data;
};
const _srAttempt = async (url, timeoutMs) => {
const ctrl = typeof AbortController !== "undefined" ? new AbortController : null;
const t = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
try {
const r = await fetch(url, ctrl ? {
signal: ctrl.signal
} : {});
if (!r.ok) throw new Error("Sportradar HTTP " + r.status);
return _srParse(await r.json());
} finally {
if (t) clearTimeout(t);
}
};
try {
let data = null, lastErr = null;
for (let i = 0; i < 2 && data == null; i++) {
if (i) await new Promise(r => setTimeout(r, 800));
try { data = await _srAttempt(SR_GISMO_BASE + path, 15e3); } catch (e2) { lastErr = e2; }
}
if (data != null) {
_srCache.set(path, {
at: Date.now(),
data: data,
until: Number(untilMs) || 0
});
return data;
}
const _wb = typeof bbWorkerBase === "function" ? bbWorkerBase() : "";
if (!_wb) throw lastErr || new Error("Sportradar: no data");
for (let i = 0; i < 2 && data == null; i++) {
if (i) await new Promise(r => setTimeout(r, 800));
try { data = await _srAttempt(_wb.replace(/\/+$/, "") + "/?url=" + encodeURIComponent(SR_GISMO_BASE + path), 15e3); } catch (e2) { lastErr = e2; }
}
if (data == null) throw lastErr || new Error("Sportradar: no data");
_srCache.set(path, {
at: Date.now(),
data: data,
until: Number(untilMs) || 0
});
return data;
} finally {}
}
/* END LOCKED INPUT */
/* Design: the same Sportradar question asked at the same moment by two jobs (results and live games) is asked once; both wait for the one answer. */
