/* PART of index.html. */
/* LOCKED INPUT bbSlateFetch: owner order, do not change. */
async function bbSlateFetch(lk, fx, single) {
if (!fx || !fx.length) return;
if (!single && __bbSlate.busy) return;
if (!single) __bbSlate.busy = true;
try {
for (let i = 0; i < fx.length; i += 40) {
const part = fx.slice(i, i + 40).map(function(f) {
const have = __bbPacks.get(lk + ":" + f.id);
return {
id: f.id,
a: f.homeId,
b: f.awayId,
builtAt: have && have.builtAt ? have.builtAt : 0
};
});
const ctrl = new AbortController;
const tm = setTimeout(() => ctrl.abort(), 9e3);
try {
const r = await fetch(WORKER_BASE_URL + "/bb/packs", {
method: "POST",
headers: {
"Content-Type": "text/plain;charset=UTF-8"
},
body: JSON.stringify({
league: lk,
events: part
}),
signal: ctrl.signal,
cache: "no-store"
});
if (!r.ok) break;
const j = await r.json();
if (!j || !j.ok) break;
bbPackIngest(lk, j);
} finally {
clearTimeout(tm);
}
await new Promise(function(res) {
setTimeout(res, 0);
});
}
} catch (_e) {} finally {
if (!single) __bbSlate.busy = false;
}
}
/* END LOCKED INPUT */
async function bbPreloadSlate(league, sel) {
try {
const lk = bbSlateEligible(league);
bbSlateResetForLeague(lk);
if (!lk) return;
const fx = bbSlateCollect(sel);
__bbSlate.lk = lk;
__bbSlate.fx = fx;
__bbSlate.fxLeague = lk;
if (!fx.length) return;
const caps = await bbWorkerReady();
if (!caps || !caps.packs) return;
if (__bbSlate.lk !== lk || __bbSlate.fx !== fx) return;
await bbSlateFetch(lk, fx, false);
bbSlateTimer();
} catch (_e) {}
}
