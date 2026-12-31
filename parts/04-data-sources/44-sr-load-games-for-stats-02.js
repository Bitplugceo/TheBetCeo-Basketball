/* PART of index.html. */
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
if (counts.home < 5 || counts.away < 5) need.push({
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
