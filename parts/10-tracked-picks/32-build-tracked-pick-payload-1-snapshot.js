/* PART of index.html. Inside buildTrackedPickPayload, piece 1 of 2. */
function buildTrackedPickPayload({pickRow: pickRow, isLock: isLock, fixtureMeta: originalFixtureMeta, finalLines: finalLines, league: league, diagnostics: diagnostics}) {
if (!pickRow) return null;
const fixtureMeta = {
...originalFixtureMeta
};
const _bbTeamAIsAway = !!(originalFixtureMeta && originalFixtureMeta.homeAwayReversedWarning);
const _bbTeamAName = _bbTeamAIsAway ? fixtureMeta.awayTeam : fixtureMeta.homeTeam;
const _bbTeamBName = _bbTeamAIsAway ? fixtureMeta.homeTeam : fixtureMeta.awayTeam;
const _bbTeamAId = _bbTeamAIsAway ? fixtureMeta.awayId : fixtureMeta.homeId;
const _bbTeamBId = _bbTeamAIsAway ? fixtureMeta.homeId : fixtureMeta.awayId;
const rawEventId = String(fixtureMeta.eventId == null ? "" : fixtureMeta.eventId).trim().toLowerCase();
if ([ "unmatched", "unknown", "noevent", "null", "undefined" ].includes(rawEventId)) {
engineDebug("buildTrackedPickPayload skipped unresolved placeholder event identity", {
eventId: rawEventId,
marketKey: pickRow.marketKey || ""
});
return null;
}
const exoticNoLineMarkets = [ "w_ou", "other", "winner" ];
const isExoticNoLine = pickRow && (exoticNoLineMarkets.includes(pickRow.marketKey) || MoreMarkets.has(pickRow.marketKey));
if (!fixtureMeta.eventDate) {
fixtureMeta.eventDate = "";
}
const isActualPlay = !(pickRow.pick === "NO PLAY" || !bbStrictFinite(pickRow.line) && !isExoticNoLine);
if (!isActualPlay) return null;
const snapshot = function() {
if (!pickRow || !pickRow.marketKey) return null;
try {
const parsedSnapshot = {
aFTScored: readLooseSeries("aFTScored"),
bFTScored: readLooseSeries("bFTScored"),
a1HScored: readLooseSeries("a1HScored"),
b1HScored: readLooseSeries("b1HScored"),
aFTH2H: readLooseSeries("aFTH2H"),
bFTH2H: readLooseSeries("bFTH2H"),
a1HH2H: readLooseSeries("a1HH2H"),
b1HH2H: readLooseSeries("b1HH2H"),
...Object.fromEntries([ "a2HScored", "a2HAllowed", "b2HScored", "b2HAllowed", "a2HH2H", "b2HH2H" ].filter(k => document.getElementById(k)).map(k => [ k, readLooseSeries(k) ])),
aFTAllowed: readLooseSeries("aFTAllowed"),
bFTAllowed: readLooseSeries("bFTAllowed"),
a1HAllowed: readLooseSeries("a1HAllowed"),
b1HAllowed: readLooseSeries("b1HAllowed"),
...typeof bbQxSnapshotSeries === "function" ? bbQxSnapshotSeries() : {}
};
const linesSnapshot = {
ftLine: bbStrictFinite(finalLines?.ftLine) ? Number(finalLines.ftLine) : null,
h1Line: bbStrictFinite(finalLines?.h1Line) ? Number(finalLines.h1Line) : null,
h2Line: bbStrictFinite(finalLines?.h2Line) ? Number(finalLines.h2Line) : null,
aLine: bbStrictFinite(finalLines?.aLine) ? Number(finalLines.aLine) : null,
bLine: bbStrictFinite(finalLines?.bLine) ? Number(finalLines.bLine) : null,
h1aLine: bbStrictFinite(finalLines?.h1aLine) ? Number(finalLines.h1aLine) : null,
h1bLine: bbStrictFinite(finalLines?.h1bLine) ? Number(finalLines.h1bLine) : null,
q1aLine: bbStrictFinite(finalLines?.q1aLine) ? Number(finalLines.q1aLine) : null,
q1bLine: bbStrictFinite(finalLines?.q1bLine) ? Number(finalLines.q1bLine) : null,
hqLine: bbStrictFinite(finalLines?.hqLine) ? Number(finalLines.hqLine) : null,
lqLine: bbStrictFinite(finalLines?.lqLine) ? Number(finalLines.lqLine) : null,
q1Line: bbStrictFinite(finalLines?.q1Line) ? Number(finalLines.q1Line) : null,
q2Line: bbStrictFinite(finalLines?.q2Line) ? Number(finalLines.q2Line) : null,
q3Line: bbStrictFinite(finalLines?.q3Line) ? Number(finalLines.q3Line) : null,
q4Line: bbStrictFinite(finalLines?.q4Line) ? Number(finalLines.q4Line) : null
};
const fixtureMetaSnapshot = originalFixtureMeta && typeof originalFixtureMeta === "object" ? {
...originalFixtureMeta
} : {};
const paramRegistryValues = {};
Object.keys(TUNABLE_PARAM_REGISTRY).forEach(key => {
paramRegistryValues[key] = getParam(key, league, pickRow.marketKey);
});
paramRegistryValues.volatilityLimit = getMarketVolLimit(league, pickRow.marketKey);
let contextDataSnapshot = null;
try {
const _src = AppState.context?.data || {};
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
function getHasH2HForMarket(market, dx = {}) {
if (pickRow?.hasH2H !== undefined) return !!pickRow.hasH2H;
if (market === "ft" || market === "team_a" || market === "team_b") return !!dx.ftHasH2H;
if (market === "h1" || market === "h1_team_a" || market === "h1_team_b") return !!dx.h1HasH2H;
if (market === "winner") return !!dx.ftHasH2H;
return false;
}
function getVolatilityBucket(value) {
if (!bbStrictFinite(value)) return "unknown";
const v = Number(value);
if (v < .7) return "calm";
if (v < 1.3) return "normal";
if (v < 1.9) return "wild";
return "extremely wild";
}
function getInjuryBucketForPayload(market, dx = {}) {
const injA = Number(dx.injMultA ?? 1);
const injB = Number(dx.injMultB ?? 1);
const sides = /^(?:h1_|q1_)?team_a$/.test(market) ? [ injA ] : /^(?:h1_|q1_)?team_b$/.test(market) ? [ injB ] : [ injA, injB ];
if (!sides.every(v => Number.isFinite(v) && v > 0 && v <= 1)) return "unknown";
const target = Math.min(...sides);
if (target <= .75) return "severe";
if (target <= .85) return "high";
if (target <= .92) return "moderate";
if (target < .99) return "light";
return "clean";
}
function getEdgeBucket(edge, line) {
if (!bbStrictFinite(edge) || !bbStrictFinite(line) || !line) return "unknown";
const pct = Math.abs(edge / line);
if (pct < .03) return "micro";
if (pct < .05) return "small";
if (pct < .075) return "medium";
if (pct < .1) return "strong";
return "extreme";
}
function getLineBucket(market, line) {
if (!bbStrictFinite(line)) return "unknown";
const base = Number(getLeagueScoreBase(league));
if (!(base > 0)) return "unknown";
if (market === "ft") {
const r = Number(line) / base;
return r < .82 ? "ft_low" : r < .98 ? "ft_mid" : r < 1.14 ? "ft_high" : "ft_very_high";
}
if (market === "h1") {
const r = Number(line) / (base / 2);
return r < .82 ? "h1_low" : r < 1.12 ? "h1_mid" : "h1_high";
}
if (market === "h2") {
const r = Number(line) / (base / 2);
return r < .82 ? "h2_low" : r < 1.12 ? "h2_mid" : "h2_high";
}
if ([ "team_a", "team_b" ].includes(market)) {
const r = Number(line) / (base / 2);
return r < .82 ? "team_low" : r < 1.05 ? "team_mid" : r < 1.22 ? "team_high" : "team_very_high";
}
if ([ "h1_team_a", "h1_team_b" ].includes(market)) {
const r = Number(line) / (base / 4);
return r < .82 ? "h1team_low" : r < 1.05 ? "h1team_mid" : r < 1.22 ? "h1team_high" : "h1team_very_high";
}
if (market === "hq" || market === "lq" || /^q[1-4]$/.test(market)) {
const ratio = Number(line) / (base / 4);
return ratio < .9 ? market + "_low" : ratio < 1.1 ? market + "_mid" : market + "_high";
}
return "unknown";
}
