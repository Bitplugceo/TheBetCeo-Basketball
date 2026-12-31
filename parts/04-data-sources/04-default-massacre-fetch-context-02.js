/* PART of index.html. */
function defaultMassacreFetchContext() {
try {
window.__bbAutoH2H = null;
window.__bbResolvedSeasonType = null;
} catch (_rstH) {}
return {
league: "",
eventDate: "",
A: {
dataSource: "manual",
inputIntegrity: null,
overall: null,
lastGameDate: "",
restDays: null,
ortg5: [],
drtg5: [],
pace5: [],
roster: [],
sos: null
},
B: {
dataSource: "manual",
inputIntegrity: null,
overall: null,
lastGameDate: "",
restDays: null,
ortg5: [],
drtg5: [],
pace5: [],
roster: [],
sos: null
},
h2hGames: [],
refTendency: null
};
}
let g_massacreFetchContext = defaultMassacreFetchContext();
const TRACKED_PICKS_LIMIT = BB_CONFIG.limits.activePicks;
const TRACKER_ARCHIVED_LIMIT = 3e3;
/* Design: Settled picks leave the Tracked Picks page after 10 hours. */
const TRACKER_SETTLED_VISIBLE_MS = 10 * 60 * 60 * 1e3;
/* a pick without a result: 72 hours when its result was really answered (a postponed game gives the stake back after 48), 7 days without an answer */
const BB_TRACKER_STALE_ANSWERED_MS = 72 * 36e5, BB_TRACKER_STALE_UNANSWERED_MS = 7 * 864e5;
const BB_RESULT_SEEN = new Map;
function bbResultKey(p) {
return (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p && p.league || "") : String(p && p.league || "").toLowerCase().trim()) + ":" + (p && p.eventId);
}
