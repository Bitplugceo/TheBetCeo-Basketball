/* PART of index.html. */
const _schedCache = new Map;
const BB_SCHED_CACHE_TTL_MS = 60 * 1e3;
function bbSchedCacheEntry(key) {
try {
if (!_schedCache.has(key)) return null;
const hit = _schedCache.get(key);
if (hit && typeof hit === "object" && "p" in hit) {
if (Date.now() - Number(hit.at || 0) > BB_SCHED_CACHE_TTL_MS) {
_schedCache.delete(key);
return null;
}
return hit.p;
}
return hit;
} catch (_eSchedGet) {
return null;
}
}
function bbSchedCacheStore(key, p) {
cacheSet(_schedCache, key, {
at: Date.now(),
p: p
});
}
const _summaryCache = new Map;
/* Design: a match list is asked again after five minutes, so moved and added games show up. */
const _fixtureCache = new class extends Map {
has(key) {
if (Date.now() - ((this.at || {})[key] || 0) >= 3e5) this.delete(key);
return super.has(key);
}
set(key, value) {
(this.at = this.at || {})[key] = Date.now();
return super.set(key, value);
}
};
const _teamCatalogCache = new Map;
let g_activeFetchController = null;
let _fixtureLoadToken = 0;
let activeDropTeam = null;
let selectedTeamIds = {
A: null,
B: null
};
let g_teamSearchControllers = {
A: null,
B: null
};
let g_lastFetchedTeams = {
A: "",
B: ""
};
const defaultFetchMeta = () => ({
A: {
ft: {
source: "manual"
},
h1: {
source: "manual"
}
},
B: {
ft: {
source: "manual"
},
h1: {
source: "manual"
}
}
});
/* LOCKED NOTE #87: chosen by the owner, see LOCKED-NOTES.md. */
function defaultInjuryMeta() {
return {
scoringMult: 1,
notes: [],
outCount: 0,
dtdCount: 0,
unknownImpactCount: 0,
hasUnknownImpact: false,
highUncertainty: false,
fetchFailed: false
};
}
let g_fetchMeta = defaultFetchMeta();
let g_injA = defaultInjuryMeta();
let g_injB = defaultInjuryMeta();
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
