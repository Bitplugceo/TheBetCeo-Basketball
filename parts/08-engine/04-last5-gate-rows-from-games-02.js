/* PART of index.html. */
function bbLast5GateRowsFromGames(games, isTeamA, selectionMeta) {
return (games || []).map(function(g, i) {
var A = isTeamA(g.teamAId), n = function(x) {
return bbStrictFinite(x) ? Number(x) : NaN;
};
var aFT = n(A ? g.scoreA : g.scoreB), bFT = n(A ? g.scoreB : g.scoreA);
var h1a = n(A ? g.h1A : g.h1B), h1b = n(A ? g.h1B : g.h1A);
var directH2A = n(A ? g.h2A : g.h2B), directH2B = n(A ? g.h2B : g.h2A);
var _quarterPair = bbH2HValidatedQuarterPair(A ? g.qA : g.qB, A ? g.qB : g.qA, A ? g.scoreA : g.scoreB, A ? g.scoreB : g.scoreA);
var aq = _quarterPair ? _quarterPair.a : null, bq = _quarterPair ? _quarterPair.b : null;
var quarterH2Valid = !!_quarterPair;
var aH2 = quarterH2Valid ? aq[2] + aq[3] : directH2A;
var bH2 = quarterH2Valid ? bq[2] + bq[3] : directH2B;
var otFlag = !!(g.ot === true || g.overtime === true || g.isOT === true || typeof bbIsOtEvent === "function" && bbIsOtEvent(g));
return {
id: String(g.eventId || g.id || "g" + i),
ts: h2hGameTimeMs(g),
aFT: aFT,
bFT: bFT,
aFull: n(A ? g.fullScoreA : g.fullScoreB),
bFull: n(A ? g.fullScoreB : g.fullScoreA),
ot: otFlag,
aH1: h1a,
bH1: h1b,
aH2: aH2,
bH2: bH2,
hasH1: h1a >= 0 && h1b >= 0,
aQ: aq,
bQ: bq,
competitionId: bbH2HEventCompetitionId(g),
teamAId: String(A ? g.teamAId || "" : g.teamBId || ""),
teamBId: String(A ? g.teamBId || "" : g.teamAId || ""),
eventStatus: String(g.status && (g.status.type || g.status.name) || g.status || g.statusName || g.statusText || ""),
h2hSelectionVerified: g.__bbH2HScopeVerified === true,
feedScopeVerified: g.feedScopeVerified === true,
feedScopeProvider: String(g.feedScopeProvider || ""),
feedScopeKey: String(g.feedScopeKey || ""),
feedCompetitionCode: String(g.feedCompetitionCode || ""),
feedSeasonCode: String(g.feedSeasonCode || ""),
seasonCategory: String(g.seasonCategory || "").toUpperCase(),
provider: String(g.provider || ""),
selectedLeague: String(g.__bbH2HSelectedLeague || selectionMeta && selectionMeta.league || "").toLowerCase(),
__bbH2HSelectedCompetitionIds: Array.isArray(g.__bbH2HSelectedCompetitionIds) ? g.__bbH2HSelectedCompetitionIds.slice() : selectionMeta && Array.isArray(selectionMeta.selectedCompetitionIds) ? selectionMeta.selectedCompetitionIds.slice() : []
};
});
}
