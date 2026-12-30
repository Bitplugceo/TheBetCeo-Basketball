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
return best;
};
/* Design: the list of meetings comes from its own request. Few games of one team this season, or a season list that did not load, say nothing about it. */
const _h2hMissing = () => !idA || !idB || providerFailures.includes("head-to-head");
const _untilVs = idA && idB ? (_srMutualEnd(idA, idB) || (_untilA && _untilB ? Math.min(_untilA, _untilB) : (_untilA || _untilB))) : 0;
if (idA) jobs.push(srGet("stats_team_lastx/" + idA + "/5", 36e5, _untilA).then(d => add(d && d.matches)).catch(e => {
providerFailures.push("last games A");
srDiagNote("last games A", e);
}));
if (idB) jobs.push(srGet("stats_team_lastx/" + idB + "/5", 36e5, _untilB).then(d => add(d && d.matches)).catch(e => {
providerFailures.push("last games B");
srDiagNote("last games B", e);
}));
if (idA && idB) jobs.push(srGet("stats_team_versus/" + idA + "/" + idB, 36e5, _untilVs).then(d => add(d && d.matches)).catch(e => {
providerFailures.push("head-to-head");
srDiagNote("head-to-head", e);
}));
if (!season.length) {
jobs.push(srSeasonMatches(league, _preferredSeasonId, {
minValidRows: 10,
maxSeasons: 4,
targetTeamNames: [ nameA, nameB ]
}).then(function(rows) {
season = rows || [];
season.forEach(put);
try {
bbQxIngestRows(season.filter(_sameComp), league, "sportradar-season");
} catch (_ingestSeason) {}
}).catch(function(e) {
providerFailures.push("season identity enrichment");
srDiagNote("season identity enrichment", e);
}));
}
await Promise.all(jobs);
let games = Array.from(byId.values());
const _srVenueNeed = (() => {
const _valid = g => !!(g && g.isEnded === 1 && Number.isSafeInteger(Number(g.home && g.home.score)) && Number.isSafeInteger(Number(g.away && g.away.score)) && Number(g.home.score) > 0 && Number(g.away.score) > 0);
const need = [];
[ [ "A", idA ], [ "B", idB ] ].forEach(pair => {
const side = pair[0], id = pair[1];
if (!id) return;
const counts = { home: 0, away: 0 };
games.forEach(g => {
if (!_valid(g) || !_sameComp(g)) return;
if (String(g.home && g.home.code) === String(id)) counts.home++;
else if (String(g.away && g.away.code) === String(id)) counts.away++;
});
if (counts.home < 10 || counts.away < 10) need.push({
side: side,
id: id,
counts: counts
});
});
return need;
})();
if (_srVenueNeed.length) {
try {
const _venueRows = await srSeasonMatches(league, _preferredSeasonId, {
minValidRows: 10,
maxSeasons: 4,
minValidRowsPerVenue: 10,
targetTeamNames: [ nameA, nameB ]
});
let _venueAdded = 0;
(_venueRows || []).forEach(g => {
if (!g || !g.id) return;
if (!byId.has(String(g.id))) {
put(g);
games.push(g);
_venueAdded++;
}
});
try {
if (typeof engineDebug === "function") engineDebug("sportradar venue depth top-up", {
league: _requestedKey,
shortSides: _srVenueNeed.map(n => ({ side: n.side, home: n.counts.home, away: n.counts.away })),
rowsAdded: _venueAdded
});
} catch (_eVd) {}
} catch (_eVenue) {
srDiagNote("venue depth season walk", _eVenue);
}
}
try {
window.__srQuarterEnrich = await srEnrichQuarters(games.filter(_sameComp), idA, idB, league);
} catch (_qen) {
window.__srQuarterEnrich = null;
}
try {
bbQxIngestRows(games.filter(_sameComp), league, "sportradar");
} catch (_qx) {}
try {
bbQxIngestRows((season || []).filter(_sameComp), league, "sportradar-season");
} catch (_qx2) {}
const _tgtKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
const _utOwners = {};
Object.keys(SR_LEAGUES).forEach(k => (SR_LEAGUES[k].ut || []).forEach(u => {
const id = String(u);
if (!_utOwners[id]) _utOwners[id] = [];
if (!_utOwners[id].includes(k)) _utOwners[id].push(k);
}));
const _utToKey = {};
Object.keys(_utOwners).forEach(u => {
_utToKey[u] = _utOwners[u].length === 1 ? _utOwners[u][0] : "ambiguous competition ID " + u;
});
const _xl = {
A: {
scaled: 0,
dropped: 0,
from: {}
},
B: {
scaled: 0,
dropped: 0,
from: {}
}
};
byId.forEach(g => bbKnowBoth(league, g, g.home, g.away, g.status === "result", !(g.utid != null && uts.has(String(g.utid)))));
const _h2hExtra = [];
const _isPairGame = g => !!(idA && idB && g && g.home && g.away && (String(g.home.code) === String(idA) && String(g.away.code) === String(idB) || String(g.home.code) === String(idB) && String(g.away.code) === String(idA)));
games = games.filter(g => {
const u = g && g.utid != null ? String(g.utid) : "";
if (u && uts.has(u)) return true;
if (_isPairGame(g)) {
const _k = u ? _utToKey[u] || "" : "";
const _bad = !!_k && (typeof bbFixtureLeagueIsNonNormal === "function" && bbFixtureLeagueIsNonNormal(_k) || typeof BB_FIXTURE_NON_NORMAL_RE !== "undefined" && BB_FIXTURE_NON_NORMAL_RE.test(_k));
if (!_bad) {
_h2hExtra.push(g);
return false;
}
}
const side = g && (g.home && g.home.code === String(idA) || g.away && g.away.code === String(idA)) ? "A" : "B";
const srcKey = u ? _utToKey[u] || "competition " + u : "missing competition ID";
_xl[side].dropped++;
_xl[side].from[srcKey] = (_xl[side].from[srcKey] || 0) + 1;
return false;
});
window.__bbCrossLeague = _xl.A.dropped + _xl.B.dropped > 0 ? Object.assign(_xl, {
target: _tgtKey
}) : null;
try {
if (_h2hExtra.length) {
await srEnrichQuarters(_h2hExtra, idA, idB, league);
}
} catch (_xe) {}
window.__bbSrH2HExtra = {
A: String(idA || ""),
B: String(idB || ""),
games: _h2hExtra,
incomplete: _h2hMissing(),
failedSeasons: season && season.bbFailedSeasons ? season.bbFailedSeasons.slice() : [],
failedRequests: providerFailures.slice(),
teamCoverage: season && season.bbTeamCoverage ? Object.assign({}, season.bbTeamCoverage) : {}
};
const countFor = id => games.filter(g => {
if (!g || !g.isEnded) return false;
const isTarget = String(g.home && g.home.code) === String(id) || String(g.away && g.away.code) === String(id);
const h = Number(g.home && g.home.score), a = Number(g.away && g.away.score);
return isTarget && Number.isInteger(h) && Number.isInteger(a) && h > 0 && a > 0;
}).length;
const needMore = [];
/* the first question brings five games; when ten are not there, twenty are asked for */
if (idA && countFor(idA) < 10) needMore.push([ "A", idA ]);
if (idB && countFor(idB) < 10) needMore.push([ "B", idB ]);
let _deepAdded = 0;
if (needMore.length) {
const deeper = await Promise.all(needMore.map(([side, id]) => srGet("stats_team_lastx/" + id + "/20", 36e5, _srGameEndFor(id)).then(d => ({
side: side,
id: id,
matches: d && d.matches || []
})).catch(e => {
providerFailures.push("deep history " + side);
srDiagNote("deep history " + side, e);
return {
side: side,
id: id,
matches: []
};
})));
deeper.forEach(({matches: matches}) => {
(matches || []).forEach(m => {
const g = srNormalizeMatch(m, league);
if (!g) return;
const u = g.utid != null ? String(g.utid) : "";
if (u && uts.has(u) && !byId.has(String(g.id))) {
put(g);
games.push(g);
_deepAdded++;
}
});
});
if (_deepAdded > 0) {
try {
window.__srQuarterEnrich = await srEnrichQuarters(games, idA, idB, league);
} catch (_qen2) {}
}
}
try {
const coverage = window.__bbSrH2HExtra;
if (coverage && String(coverage.A) === String(idA || "") && String(coverage.B) === String(idB || "")) {
coverage.incomplete = _h2hMissing();
coverage.failedRequests = providerFailures.slice();
}
} catch (_coverageUpdate) {}
return games;
}
/* END LOCKED INPUT */
