/* PART of index.html. */
/* LOCKED INPUT srSeasonMatches: owner order, do not change. */
async function srSeasonMatches(league, preferredSeasonId, opts) {
const o = opts && typeof opts === "object" ? opts : {};
const minValidRows = Number.isFinite(o.minValidRows) ? Math.max(0, Number(o.minValidRows)) : 0;
const maxSeasonRequests = Number.isFinite(o.maxSeasons) && o.maxSeasons > 0 ? Number(o.maxSeasons) : 6;
const out = [];
const allIds = (await srSeasonIds(league)).map(String).filter((id, i, arr) => arr.indexOf(id) === i);
const preferred = preferredSeasonId == null ? "" : String(preferredSeasonId).trim();
const selectedIds = preferred && allIds.includes(preferred) ? [ preferred ].concat(allIds.filter(id => id !== preferred)) : allIds;
const targetNames = Array.from(new Set((Array.isArray(o.targetTeamNames) ? o.targetTeamNames : []).map(v => String(v || "").trim()).filter(Boolean).map(v => typeof normalizeTeamName === "function" ? normalizeTeamName(v) : v.toLowerCase())));
const targetCounts = Object.create(null);
const seenSeasonGameIds = new Map;
targetNames.forEach(name => {
targetCounts[name] = 0;
});
const minPerVenue = Number.isFinite(o.minValidRowsPerVenue) && o.minValidRowsPerVenue > 0 ? Number(o.minValidRowsPerVenue) : 0;
const targetVenueCounts = Object.create(null);
targetNames.forEach(name => {
targetVenueCounts[name] = { home: 0, away: 0 };
});
const isValidCompletedGame = g => !!(g && g.isEnded === 1 && Number.isSafeInteger(Number(g.home && g.home.score)) && Number.isSafeInteger(Number(g.away && g.away.score)) && Number(g.home.score) > 0 && Number(g.away.score) > 0);
const targetDepthReached = () => {
if (minValidRows <= 0) return false; /* no wish given: all asked seasons are read */
if (!targetNames.length) return false;
if (!targetNames.every(name => targetCounts[name] >= minValidRows)) return false;
if (minPerVenue > 0 && !targetNames.every(name => targetVenueCounts[name].home >= minPerVenue && targetVenueCounts[name].away >= minPerVenue)) return false;
return true;
};
const failedSeasons = [];
let seasonsQueried = 0;
for (const sid of selectedIds) {
if (targetDepthReached()) break;
if (seasonsQueried >= maxSeasonRequests) break;
seasonsQueried++;
try {
const d = await srGet("stats_season_fixtures2/" + sid, 6e4);
const matches = d && (d.matches || d.events || d.fixtures) || [];
matches.forEach(m => {
const g = srNormalizeMatch(m, league, sid);
if (!g) return;
const gid = String(g.id || g.srMatchId || "");
if (!gid) return;
/* a later copy of a game takes the place of the first one when only the later one is finished */
const had = seenSeasonGameIds.get(gid);
if (had !== undefined) {
if (isValidCompletedGame(out[had]) || !isValidCompletedGame(g)) return;
out[had] = g;
} else {
seenSeasonGameIds.set(gid, out.length);
out.push(g);
}
if (targetNames.length && isValidCompletedGame(g)) {
targetNames.forEach(name => {
const home = [ g.home && g.home.name, g.home && g.home.shortName ].filter(Boolean).some(v => (typeof normalizeTeamName === "function" ? normalizeTeamName(v) : String(v).toLowerCase()) === name);
const away = [ g.away && g.away.name, g.away && g.away.shortName ].filter(Boolean).some(v => (typeof normalizeTeamName === "function" ? normalizeTeamName(v) : String(v).toLowerCase()) === name);
if (home || away) targetCounts[name]++;
if (home) targetVenueCounts[name].home++; else if (away) targetVenueCounts[name].away++; /* one game, one place */
});
}
});
} catch (_e) {
failedSeasons.push(String(sid));
srDiagNote("season " + sid, _e);
}
}
const _coverageLimited = minValidRows > 0 && targetNames.length > 0 && !targetDepthReached();
const _teamCoverage = {};
targetNames.forEach(name => {
_teamCoverage[name] = {
validGames: targetCounts[name],
required: minValidRows,
complete: targetCounts[name] >= minValidRows,
homeGames: targetVenueCounts[name].home,
awayGames: targetVenueCounts[name].away,
requiredPerVenue: minPerVenue,
venueComplete: minPerVenue <= 0 || targetVenueCounts[name].home >= minPerVenue && targetVenueCounts[name].away >= minPerVenue
};
});
if (failedSeasons.length || _coverageLimited) {
try {
Object.defineProperty(out, "bbIncomplete", {
value: true,
enumerable: false,
configurable: true
});
Object.defineProperty(out, "bbFailedSeasons", {
value: failedSeasons.slice(),
enumerable: false,
configurable: true
});
Object.defineProperty(out, "bbTeamCoverage", {
value: _teamCoverage,
enumerable: false,
configurable: true
});
} catch (_flag) {}
if (!out.length && (failedSeasons.length === selectedIds.length || _coverageLimited)) throw new Error("Sportradar season history is incomplete for " + String(league || "") + " (" + failedSeasons.join(", ") + "); no complete target-team sample is available.");
}
return out;
}
