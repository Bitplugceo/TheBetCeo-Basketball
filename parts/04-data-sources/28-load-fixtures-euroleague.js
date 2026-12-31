/* PART of index.html. */
/* LOCKED INPUT bbEuroGameSideCode: owner order, do not change. */
function bbEuroGameSideCode(side) {
if (!side || typeof side !== "object") return "";
const nodes = typeof _euroSideIdentityNodes === "function" ? _euroSideIdentityNodes(side) : [ side ];
const raw = nodes.map(node => node && [ node.code, node.teamCode, node.clubCode, node.tlaCode, node.abbreviation, node.shortCode ].find(v => (typeof v === "string" || typeof v === "number") && String(v).trim() !== "")).find(v => v != null);
return raw == null ? "" : String(raw).trim().toUpperCase();
}
/* END LOCKED INPUT */
function buildEuroleagueH2H(teamACode, teamBCode, allGames, league) {
const tA = String(teamACode || "").toUpperCase();
const tB = String(teamBCode || "").toUpperCase();
if (!tA || !tB) return [];
const minTs = typeof BB_GAME_HISTORY_MIN_TS === "number" ? BB_GAME_HISTORY_MIN_TS : new Date(2022, 0, 1).getTime();
let _euFeedIds = [];
const _euSelectedIds = bbH2HSelectedCompetitionIds(league || "", null, _euFeedIds);
const games = (allGames || []).filter(g => euroleagueGameIsPlayed(g)).filter(g => {
const codes = new Set([ bbEuroGameSideCode(g?.home || g?.local), bbEuroGameSideCode(g?.away || g?.road) ]);
return codes.has(tA) && codes.has(tB);
}).map(g => {
const homeSide = g?.home || g?.local;
const awaySide = g?.away || g?.road;
const hc = bbEuroGameSideCode(homeSide);
const homeIsA = hc === tA;
const sideA = homeIsA ? homeSide : awaySide;
const sideB = homeIsA ? awaySide : homeSide;
const regulationA = bbH2HRegScore(sideA, Number(sideA?.score), g.overtime === true);
const regulationB = bbH2HRegScore(sideB, Number(sideB?.score), g.overtime === true);
const finalA = Number(sideA?.score);
const finalB = Number(sideB?.score);
const scoreA = regulationA.verified ? regulationA.v : NaN;
const scoreB = regulationB.verified ? regulationB.v : NaN;
const date = g.date || "";
if (typeof isGameOnOrAfter2022 === "function" ? !isGameOnOrAfter2022(date) : date && Date.parse(date) < minTs) return null;
if (!regulationA.verified || !regulationB.verified || !Number.isFinite(scoreA) || !Number.isFinite(scoreB) || scoreA <= 0 || scoreB <= 0 || finalA === finalB) return null;
const _euActualId = bbH2HEventCompetitionId(g);
const _euFeedScope = bbH2HVerifyIncrowdEuroFeedScope(g, league || "euroleague");
if (!_euFeedScope.verified) return null;
return {
eventId: String(g.id || g.identifier || ""),
competition: String(league || "euroleague"),
competitionName: String(league || "euroleague"),
competitionClass: "european",
competitionId: _euActualId,
competitionScoped: bbH2HVerifyEventCompetition(_euActualId, _euSelectedIds).verified,
feedScopeVerified: true,
feedScopeKey: _euFeedScope.key,
feedScopeProvider: "incrowd-euro:" + _euFeedScope.competitionCode,
feedCompetitionCode: _euFeedScope.competitionCode,
feedSeasonCode: _euFeedScope.seasonCode,
teamAId: tA,
teamBId: tB,
scoreA: Math.round(scoreA),
scoreB: Math.round(scoreB),
regulationScoreA: Number.isInteger(regulationA.v) ? regulationA.v : null,
regulationScoreB: Number.isInteger(regulationB.v) ? regulationB.v : null,
regulationScoreVerified: regulationA.verified === true && regulationB.verified === true,
overtime: regulationA.verified && regulationB.verified ? finalA > regulationA.v || finalB > regulationB.v : null,
h1A: bbQuarterH1(sideA) ?? NaN,
h1B: bbQuarterH1(sideB) ?? NaN,
qA: bbQuartersOf(sideA),
qB: bbQuartersOf(sideB),
date: date
};
}).filter(Boolean).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
return bbH2HAttachSelectedIds(games.slice(0, 20), _euSelectedIds);
}
