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
function bbPackTouch(opt) {
try {
const league = (document.getElementById("leagueSelect") || {}).value || "";
const lk = bbSlateEligible(league);
if (!lk || !opt || !opt.value || !opt.dataset) return;
const caps = bbWorkerCaps();
if (!caps || !caps.packs) return;
const id = String(opt.value), have = __bbPacks.get(lk + ":" + id);
if (have && have.__exp - Date.now() > 45e3) return;
bbSlateFetch(lk, [ {
id: id,
homeId: String(opt.dataset.homeId || ""),
awayId: String(opt.dataset.awayId || "")
} ], true);
} catch (_e) {}
}
/* LOCKED INPUT bbSlateTimer: owner order, do not change. */
function bbSlateTimer() {
if (__bbSlate.timer) return;
__bbSlate.timer = setInterval(function() {
try {
const cur = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey((document.getElementById("leagueSelect") || {}).value || "") : "";
if (cur !== __bbSlate.lk) {
clearInterval(__bbSlate.timer);
__bbSlate.timer = null;
return;
}
if (document.hidden) return;
if (typeof window.bbBgOk === "function" && !window.bbBgOk()) return;
const caps = bbWorkerCaps();
if (caps && caps.packs && __bbSlate.fx.length && __bbSlate.fxLeague === __bbSlate.lk) bbSlateFetch(__bbSlate.lk, __bbSlate.fx, false);
} catch (_e) {}
}, 9e4);
}
/* END LOCKED INPUT */
var __bbCacheDownUntil = 0, __bbCacheFails = 0;
/* Design: The background predictor asks ESPN directly; one college game needs more than a hundred answers, and each one sent
   through the server uses up the day's request limit. The server stays the second way when ESPN does not answer. */
function bbWorkerCacheOn() {
try {
if (window.__bbShadowRun === true) return false;
if (Date.now() < __bbCacheDownUntil) return false;
const c = bbWorkerCaps();
return !!(c && c.cache);
} catch (_e) {
return false;
}
}
function bbNeutralGame(g) {
return !!g && [ g.neutralSite, g.neutral, g.neutralVenue, g.isNeutralVenue ].includes(true);
}
function bbResolveTeamVenueIsHome(teamRow, scheduleRef, competitors, targetTeamId) {
if (bbNeutralGame(teamRow) || bbNeutralGame(scheduleRef)) return null;
const asFlag = value => {
if (value === true || value === false) return value;
const role = String(value == null ? "" : value).trim().toLowerCase();
if (role === "home") return true;
if (role === "away") return false;
return null;
};
const directRole = asFlag(teamRow && teamRow.homeAway);
if (directRole !== null) return directRole;
const scheduleRole = asFlag(scheduleRef && scheduleRef.homeAway);
if (scheduleRole !== null) return scheduleRole;
const rows = Array.isArray(competitors) ? competitors : [];
const homeRow = rows.find(row => asFlag(row && row.homeAway) === true);
if (homeRow && typeof matchesTeam === "function" && matchesTeam(homeRow, targetTeamId)) return true;
const awayRow = rows.find(row => asFlag(row && row.homeAway) === false);
if (awayRow && typeof matchesTeam === "function" && matchesTeam(awayRow, targetTeamId)) return false;
return null;
}
