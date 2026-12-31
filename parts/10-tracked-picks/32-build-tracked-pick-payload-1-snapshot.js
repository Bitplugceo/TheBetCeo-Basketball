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
