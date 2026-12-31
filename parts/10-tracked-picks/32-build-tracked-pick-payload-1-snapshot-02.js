/* PART of index.html. Inside buildTrackedPickPayload, piece 1 of 2. */
const _slimSide = function(sideObj) {
if (!sideObj || typeof sideObj !== "object") return {};
return {
teamId: sideObj.teamId != null ? sideObj.teamId : null,
overall: sideObj.overall ? {
h2Scored5: Array.isArray(sideObj.overall.h2Scored5) ? sideObj.overall.h2Scored5.slice(0, 20) : [],
h2Allowed5: Array.isArray(sideObj.overall.h2Allowed5) ? sideObj.overall.h2Allowed5.slice(0, 20) : [],
ftScored5: Array.isArray(sideObj.overall.ftScored5) ? sideObj.overall.ftScored5.slice(0, 20) : [],
ftAllowed5: Array.isArray(sideObj.overall.ftAllowed5) ? sideObj.overall.ftAllowed5.slice(0, 20) : [],
h1Scored5: Array.isArray(sideObj.overall.h1Scored5) ? sideObj.overall.h1Scored5.slice(0, 20) : [],
h1Allowed5: Array.isArray(sideObj.overall.h1Allowed5) ? sideObj.overall.h1Allowed5.slice(0, 20) : [],
ftScoredDates5: Array.isArray(sideObj.overall.ftScoredDates5) ? sideObj.overall.ftScoredDates5.slice(0, 20) : [],
h1ScoredDates5: Array.isArray(sideObj.overall.h1ScoredDates5) ? sideObj.overall.h1ScoredDates5.slice(0, 20) : Array.isArray(sideObj.overall.h1ScoredDates) ? sideObj.overall.h1ScoredDates.slice(0, 20) : []
} : null,
ortg5: Array.isArray(sideObj.ortg5) ? sideObj.ortg5.slice(0, 20) : [],
drtg5: Array.isArray(sideObj.drtg5) ? sideObj.drtg5.slice(0, 20) : [],
pace5: Array.isArray(sideObj.pace5) ? sideObj.pace5.slice(0, 20) : []
};
};
contextDataSnapshot = {
fixtureMeta: fixtureMetaSnapshot,
league: _src.league || league,
A: _slimSide(_src.A),
B: _slimSide(_src.B),
h2hGames: Array.isArray(_src.h2hGames) ? _src.h2hGames.slice(0, 12).map(function(g) {
return {
eventId: g.eventId,
date: g.date,
scoreA: g.scoreA,
scoreB: g.scoreB,
h1A: g.h1A,
h1B: g.h1B,
h2A: g.h2A,
h2B: g.h2B,
qA: Array.isArray(g.qA) ? g.qA.slice(0, 4) : undefined,
qB: Array.isArray(g.qB) ? g.qB.slice(0, 4) : undefined,
teamAId: g.teamAId,
teamBId: g.teamBId
};
}) : []
};
} catch (_ctxErr) {
contextDataSnapshot = null;
}
return {
league: league,
marketKey: pickRow.marketKey,
integrityBuild: typeof window !== "undefined" && window.__BB_INTEGRITY_BUILD__ || (typeof APP_BUILD_VERSION !== "undefined" ? APP_BUILD_VERSION : ""),
buildVersion: typeof APP_BUILD_VERSION !== "undefined" ? APP_BUILD_VERSION : "",
side: getPickSideFromText(pickRow.pick) || (bbStrictFinite(pickRow.edge) && pickRow.edge !== 0 ? pickRow.edge > 0 ? "over" : "under" : "no_play"),
parsed: parsedSnapshot,
lines: linesSnapshot,
fixtureMeta: fixtureMetaSnapshot,
injMultA: bbInjMult(AppState?.injuries?.A),
injMultB: bbInjMult(AppState?.injuries?.B),
injFetchFailedA: !!AppState?.injuries?.A?.fetchFailed,
injFetchFailedB: !!AppState?.injuries?.B?.fetchFailed,
paramRegistryValues: paramRegistryValues,
contextData: contextDataSnapshot,
configSnapshot: {
recencyWeights: Array.isArray(diagnostics?.recencyWeightsByMarket?.[pickRow.marketKey]) ? diagnostics.recencyWeightsByMarket[pickRow.marketKey].slice() : null,
h2hFactor: function() {
const _ap = diagnostics?.appliedConfig?.[[ "h1", "h1_team_a", "h1_team_b" ].includes(pickRow.marketKey) ? "h1" : "ft"];
return bbStrictFinite(_ap?.h2hFactor) ? Number(_ap.h2hFactor) : Number((typeof getParam === "function" ? getParam("h2hFactor", league, pickRow.marketKey) : null) ?? 1);
}(),
injuryMult: function() {
const _ap = diagnostics?.appliedConfig?.[[ "h1", "h1_team_a", "h1_team_b" ].includes(pickRow.marketKey) ? "h1" : "ft"];
return bbStrictFinite(_ap?.injuryMult) ? Number(_ap.injuryMult) : 1;
}(),
injuryOppBoostFactor: Number((typeof getParam === "function" ? getParam("injuryOppBoostFactor", league, pickRow.marketKey) : null) ?? INJURY_OPPONENT_BOOST_FACTOR)
}
};
} catch (e) {
engineDebug("Pick snapshot build failed — this pick will be untunable later", {
error: e?.message || String(e)
});
return null;
}
}();
const marketKey = pickRow.marketKey;
let side = getPickSideFromText(pickRow.pick);
if (!side) {
if (isExoticNoLine) side = "exotic"; else return null;
}
const grade = bbNormalizeGradeLabel(pickRow.confidence || "NaN");
const isABQualified = grade === "A" || grade === "B";
function getSampleTierForMarket(market, dx = {}) {
if (pickRow?.sampleTier) return pickRow.sampleTier;
if (market === "ft" || market === "team_a" || market === "team_b") return dx.ftSampleTier || "unknown";
if (market === "h1" || market === "h1_team_a" || market === "h1_team_b") return dx.h1SampleTier || "unknown";
return "unknown";
}
function getProjectionOnlyForMarket(market, dx = {}) {
if (pickRow?.projectionOnly !== undefined) return !!pickRow.projectionOnly;
if (market === "ft" || market === "team_a" || market === "team_b") return !!dx.ftProjectionOnly;
if (market === "h1" || market === "h1_team_a" || market === "h1_team_b") return !!dx.h1ProjectionOnly;
if (market === "winner") return !!dx.ftProjectionOnly;
return false;
}
