/* PART of index.html. */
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
