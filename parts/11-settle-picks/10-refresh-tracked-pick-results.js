/* PART of index.html. */
/* Design: the same game's summary asked at the same moment by two refreshes (background and raid) is asked once; a good answer stands for ten seconds, as in the fetch cache. */
const _bbSummaryOnce = new Map;
async function refreshTrackedPickResults(stageCtx) {
/* Design: The background predictor cannot save the tracker, so it never asks for the results of tracked picks. */
if (window.__bbShadowRun === true) return;
try {
if (stageCtx && stageCtx.signal && stageCtx.signal.aborted) return;
if (typeof bbTmBackfillGameScores === "function") {
if (stageCtx && stageCtx.skipBackfill) {} else if (stageCtx) await bbTmBackfillGameScores({
signal: stageCtx.signal,
force: true
});
}
} catch (_tmBf) {
if (stageCtx) throw _tmBf;
}
try {
const active = Array.isArray(g_trackerState.activePicks) ? g_trackerState.activePicks : [];
const archived = Array.isArray(g_trackerState.archivedPicks) ? g_trackerState.archivedPicks : [];
const allBuckets = [ ...active, ...archived ];
if (!allBuckets.length) {
renderTrackedPicks();
return;
}
let changed = false;
const changedPicks = [];
const _askNow = Date.now();
const pendingPicks = allBuckets.filter(p => p && p.eventId && (!p.resultStatus || p.resultStatus === "pending") && isTrackerSupportedLeague(p.league) && bbTrackerResultDue(p, _askNow, !!stageCtx));
pendingPicks.forEach(p => g_bbResultAskedAt.set(String(p.eventId), _askNow));
const earlyPicks = bbEarlyToCheck(allBuckets, _askNow), askPicks = pendingPicks.concat(earlyPicks, bbFinalToCheck(allBuckets, _askNow));
if (askPicks.length) {
const realOf = await bbRealGameIds(askPicks);
if (stageCtx && stageCtx.signal && stageCtx.signal.aborted) return;
const eventEntries = [ ...new Map(askPicks.map(p => {
if (!/^\d+$/.test(String(p.eventId || "")) && /^sr:match:/.test(String(p.eventId || ""))) {
const real = realOf(p) || {}, us = typeof isUsEspnLeague === "function" && isUsEspnLeague(p.league), espnBase = us && real.espn ? getTrackedLeagueApiBase(p.league) : "";
const entry = espnBase ? { source: "espn", base: espnBase, askId: real.espn } : real.sr ? { source: "sr", askId: real.sr } : null;
return entry ? [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, Object.assign(entry, { league: p.league, eventId: p.eventId }) ] : null;
}
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(p.league)) {
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, {
source: "incrowd",
league: p.league,
eventId: p.eventId
} ];
}
if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(p.league)) {
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, {
source: "kbl",
league: p.league,
eventId: p.eventId
} ];
}
if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(p.league) && /^\d+$/.test(String(p.eventId || ""))) {
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, {
source: "sr",
league: p.league,
eventId: p.eventId
} ];
}
if (typeof bbIsGenericSrFallbackLeague === "function" && bbIsGenericSrFallbackLeague(p.league) && /^\d+$/.test(String(p.eventId || ""))) {
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, {
source: "sr",
league: p.league,
eventId: p.eventId
} ];
}
const base = getTrackedLeagueApiBase(p.league);
if (!base) return null;
if (!/^\d+$/.test(String(p.eventId || ""))) return null;
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, {
source: "espn",
base: base,
league: p.league,
eventId: p.eventId
} ];
}).filter(Boolean)).values() ];
const _rdPool = bbRdLimiter(BB_RD_FETCH_POOL);
const eventResults = await Promise.all(eventEntries.map(entry => (entry.source === "espn" ? _rdPool : fn => fn())(async () => {
if (entry.source === "sr") {
let competition = null;
try {
competition = await fetchSportradarCompetitionForEvent(entry.league, entry.askId || entry.eventId);
} catch (_eSr) {
competition = null;
}
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(entry.league || "") : String(entry.league || "").toLowerCase().trim()}:${entry.eventId}`, competition ? {
header: {
competitions: [ competition ]
},
_sr: true
} : null ];
}
if (entry.source === "incrowd") {
let competition = null;
try {
if (typeof fetchIncrowdEuroCompetitionForEvent === "function") {
competition = await fetchIncrowdEuroCompetitionForEvent(entry.league, entry.eventId);
}
