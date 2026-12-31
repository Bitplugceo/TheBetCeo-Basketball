/* PART of index.html. */
/* LOCKED INPUT bbPackFetchPair: owner order, do not change. */
async function bbPackFetchPair(lk, a, b) {
try {
const caps = bbWorkerCaps();
if (!caps || !caps.packs) return null;
const ctrl = new AbortController;
const tm = setTimeout(() => ctrl.abort(), 2e3);
try {
const r = await fetch(WORKER_BASE_URL + "/bb/pack?league=" + encodeURIComponent(lk) + "&a=" + encodeURIComponent(a) + "&b=" + encodeURIComponent(b), {
signal: ctrl.signal,
cache: "no-store"
});
if (!r.ok) return null;
const j = await r.json();
if (!j || !j.ok) return null;
bbPackIngest(lk, j);
} finally {
clearTimeout(tm);
}
return bbPackGet(lk, a, b);
} catch (_e) {
return null;
}
}
/* END LOCKED INPUT */
var __bbSlate = {
lk: "",
fx: [],
fxLeague: "",
sporty: [],
timer: null,
busy: false
};
/* LOCKED INPUT bbSlateResetForLeague: owner order, do not change. */
function bbSlateResetForLeague(lk) {
if (__bbSlate.lk === lk) return false;
__bbSlate.lk = lk;
__bbSlate.fx = [];
__bbSlate.fxLeague = "";
__bbSlate.sporty = [];
if (__bbSlate.timer) {
try {
clearInterval(__bbSlate.timer);
} catch (_slClr) {}
__bbSlate.timer = null;
}
return true;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSlateCollect: owner order, do not change. */
function bbSlateCollect(sel) {
const out = [];
try {
Array.prototype.forEach.call(sel && sel.options || [], function(o) {
if (!o || !o.value || !o.dataset || !o.dataset.homeId || !o.dataset.awayId) return;
out.push({
id: String(o.value),
homeId: String(o.dataset.homeId),
awayId: String(o.dataset.awayId)
});
});
} catch (_e) {}
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSlateEligible: owner order, do not change. */
function bbSlateEligible(league) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
if (!lk || lk === "ncaa" || lk === "ncaaw") return "";
if (typeof isEspnAutoFetchLeague !== "function" || !isEspnAutoFetchLeague(league)) return "";
try {
if (typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null)) return "";
} catch (_e) {}
return lk;
}
/* END LOCKED INPUT */
