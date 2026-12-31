/* PART of index.html. */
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
/* the first question brings five games; when five are not there, twenty are asked for */
if (idA && countFor(idA) < 5) needMore.push([ "A", idA ]);
if (idB && countFor(idB) < 5) needMore.push([ "B", idB ]);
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
