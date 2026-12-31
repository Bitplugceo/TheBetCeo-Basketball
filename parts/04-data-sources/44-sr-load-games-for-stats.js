/* PART of index.html. */
/* LOCKED INPUT srLoadGamesForStats: owner order, do not change. */
async function srLoadGamesForStats(league, nameA, nameB) {
const _requestedKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
window.__bbSrFetchDiag = {
errors: []
};
const spec = SR_LEAGUES[_requestedKey] || {
ut: []
};
const uts = new Set((spec.ut || []).map(String));
const _sameComp = g => !!g && g.utid != null && uts.has(String(g.utid));
const fx = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
let idA = fx && fx.dataset && fx.dataset.source === "sportradar" ? String(fx.dataset.home || "") === String(nameA) ? fx.dataset.homeId : String(fx.dataset.away || "") === String(nameA) ? fx.dataset.awayId : "" : "";
let idB = fx && fx.dataset && fx.dataset.source === "sportradar" ? String(fx.dataset.home || "") === String(nameB) ? fx.dataset.homeId : String(fx.dataset.away || "") === String(nameB) ? fx.dataset.awayId : "" : "";
const byId = new Map;
const mergeExactEvent = (prior, incoming) => {
if (!prior) return incoming;
const priorUt = prior.utid == null ? "" : String(prior.utid);
const incomingUt = incoming.utid == null ? "" : String(incoming.utid);
if (priorUt && incomingUt && priorUt !== incomingUt) {
return Object.assign({}, prior, {
utid: null,
competitionIdentityConflict: true
});
}
const mergeSide = (a, b) => {
a = a || {};
b = b || {};
const out = Object.assign({}, a, b);
if (b.score == null && a.score != null) out.score = a.score;
if (!b.quarters && a.quarters) out.quarters = a.quarters;
return out;
};
/* a finished copy is not turned back into a planned one, and a known hall is not lost */
const done = prior.isEnded === 1 && incoming.isEnded !== 1 ? { status: prior.status, isStarted: prior.isStarted, isEnded: prior.isEnded, overtime: prior.overtime, date: prior.date || incoming.date || "" } : {};
[ "venueId", "venue", "venueName", "venueCity", "venueCountry", "neutralSite" ].forEach(k => { if (incoming[k] == null && prior[k] != null) done[k] = prior[k]; });
return Object.assign({}, prior, incoming, {
id: String(prior.id || incoming.id),
srMatchId: String(prior.srMatchId || incoming.srMatchId || prior.id || incoming.id),
utid: incomingUt || priorUt || null,
seasonId: incoming.seasonId || prior.seasonId || null,
date: incoming.date || prior.date || "",
home: mergeSide(prior.home, incoming.home),
away: mergeSide(prior.away, incoming.away)
}, done);
};
const put = g => {
if (!g || !g.id) return;
const key = String(g.id);
byId.set(key, mergeExactEvent(byId.get(key), g));
};
const add = list => (list || []).forEach(m => {
const g = srNormalizeMatch(m, league);
if (g) put(g);
});
let season = [];
const _preferredSeasonId = fx && fx.dataset && (fx.dataset.seasonId || fx.dataset.seasonid) || "";
if (!idA || !idB) {
season = await srSeasonMatches(league, _preferredSeasonId, {
minValidRows: 10,
maxSeasons: 4,
targetTeamNames: [ nameA, nameB ]
});
season.forEach(put);
if (!idA) idA = srResolveTeam(nameA, season);
if (!idB) idB = srResolveTeam(nameB, season);
}
const jobs = [];
const providerFailures = [];
const _srGameEndFor = teamId => {
let best = 0;
const _fxTs = fx && fx.dataset && Number(fx.dataset.eventTimestamp) > 0 ? Number(fx.dataset.eventTimestamp) * 1e3 : 0;
if (_fxTs > Date.now() && (String(fx.dataset.homeId) === String(teamId) || String(fx.dataset.awayId) === String(teamId))) best = _fxTs + 126e5;
byId.forEach(g => {
const t = Date.parse(g && g.date || "");
if (!Number.isFinite(t) || t <= Date.now()) return;
if (String(g.home && g.home.code) === String(teamId) || String(g.away && g.away.code) === String(teamId)) {
const e = t + 126e5;
if (!best || e < best) best = e;
}
});
return best;
};
const _untilA = idA ? _srGameEndFor(idA) : 0;
const _untilB = idB ? _srGameEndFor(idB) : 0;
const _srMutualEnd = (a, b) => {
let best = 0;
const _fxH = fx && fx.dataset ? String(fx.dataset.homeId || "") : "";
const _fxW = fx && fx.dataset ? String(fx.dataset.awayId || "") : "";
const _fxTs = fx && fx.dataset && Number(fx.dataset.eventTimestamp) > 0 ? Number(fx.dataset.eventTimestamp) * 1e3 : 0;
if (_fxTs > Date.now() && ((_fxH === a && _fxW === b) || (_fxH === b && _fxW === a))) best = _fxTs + 126e5;
byId.forEach(g => {
const t = Date.parse(g && g.date || "");
if (!Number.isFinite(t) || t <= Date.now()) return;
const h = String(g.home && g.home.code || ""), w = String(g.away && g.away.code || "");
if ((h === a && w === b) || (h === b && w === a)) {
const e = t + 126e5;
if (!best || e < best) best = e;
}
});
