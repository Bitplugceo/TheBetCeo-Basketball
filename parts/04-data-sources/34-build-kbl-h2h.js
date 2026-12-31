/* PART of index.html. */
function buildKblH2H(teamACode, teamBCode, allGames, league) {
const tA = String(teamACode || "");
const tB = String(teamBCode || "");
if (!tA || !tB || tA === tB) return [];
const _kblFeedIds = [ "kbl:domestic-regular" ];
const _kblSelectedIds = bbH2HSelectedCompetitionIds(league || "korea_kbl", null, _kblFeedIds);
const _kblOut = (allGames || []).filter(g => g && !(Date.parse(g.date || "") > Date.now())).filter(g => !bbH2HHasInvalidSettlementStatus(g) && (kblGameIsPlayed(g) || String(g?.status || "").toLowerCase() === "result")).filter(g => {
const codes = new Set([ String(g?.home?.code || ""), String(g?.away?.code || "") ]);
return codes.has(tA) && codes.has(tB);
}).filter(g => typeof isGameOnOrAfter2022 === "function" ? isGameOnOrAfter2022(g?.date || g?.gameDate) : true).map(g => {
const hc = String(g?.home?.code || "");
const homeIsA = hc === tA;
const sideA = homeIsA ? g.home : g.away;
const sideB = homeIsA ? g.away : g.home;
const _kblActualId = bbH2HEventCompetitionId(g);
const _kblScopeVerified = !_kblActualId && String(g.provider || "").toLowerCase() === "kbl" && g.feedScopeVerified === true && g.feedScopeProvider === "kbl-official-domestic-regular" && g.feedScopeKey === "kbl:domestic-regular" && [ "R", "P", "PO", "PS" ].includes(String(g.seasonCategory || "").toUpperCase());
const _kblRegA = bbH2HRegScore(sideA, Number(sideA?.score), g.overtime === true);
const _kblRegB = bbH2HRegScore(sideB, Number(sideB?.score), g.overtime === true);
return {
id: String(g.id || ""),
eventId: String(g.id || ""),
competition: "korea_kbl",
league: "korea_kbl",
competitionName: "korea_kbl",
competitionClass: "domestic",
competitionId: _kblActualId,
competitionScoped: _kblActualId ? bbH2HVerifyEventCompetition(_kblActualId, _kblSelectedIds).verified : _kblScopeVerified,
provider: "kbl",
seasonCategory: String(g.seasonCategory || "").toUpperCase(),
feedScopeVerified: _kblScopeVerified,
feedScopeProvider: _kblScopeVerified ? "kbl-official-domestic-regular" : "",
feedScopeKey: _kblScopeVerified ? "kbl:domestic-regular" : "",
date: g.date || g.gameDate || "",
teamAId: tA,
teamBId: tB,
scoreA: _kblRegA.verified ? _kblRegA.v : NaN,
scoreB: _kblRegB.verified ? _kblRegB.v : NaN,
regulationScoreA: Number.isInteger(_kblRegA.v) ? _kblRegA.v : null,
regulationScoreB: Number.isInteger(_kblRegB.v) ? _kblRegB.v : null,
regulationScoreVerified: _kblRegA.verified === true && _kblRegB.verified === true,
overtime: _kblRegA.verified === true && _kblRegB.verified === true ? Number(sideA?.score) > _kblRegA.v || Number(sideB?.score) > _kblRegB.v : null,
h1A: _kblRegA.verified && _kblRegB.verified ? bbQuarterH1(sideA) ?? NaN : NaN,
h1B: _kblRegA.verified && _kblRegB.verified ? bbQuarterH1(sideB) ?? NaN : NaN,
qA: _kblRegA.verified && _kblRegB.verified ? bbQuartersOf(sideA) : null,
qB: _kblRegA.verified && _kblRegB.verified ? bbQuartersOf(sideB) : null
};
}).filter(g => g.regulationScoreVerified === true && Number.isFinite(g.scoreA) && Number.isFinite(g.scoreB) && g.scoreA > 0 && g.scoreB > 0 && (bbH2HVerifyEventCompetition(g.competitionId, _kblSelectedIds).verified || g.feedScopeVerified === true)).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
const _kblRes = bbH2HAttachSelectedIds(_kblOut, _kblSelectedIds);
/* Design: a meeting whose quarters could not be asked for is a gap in the list, not a game that was never played */
if (bbMeetingFailed(allGames, tA, tB)) Object.defineProperty(_kblRes, "bbIncomplete", { value: true, enumerable: false, configurable: true });
return _kblRes;
}
function bbMeetingFailed(games, a, b) {
return (games || []).some(g => g && g.detailFailed === true && Date.parse(g.date || g.gameDate || "") >= bbLast5H2HFromMs() && [ g.home && g.home.code, g.away && g.away.code ].map(String).sort().join() === [ a, b ].map(String).sort().join());
}
function resolveKblTeamCode(nameOrCode, clubs, allGames) {
const raw = String(nameOrCode || "").trim();
if (!raw) return null;
const upper = raw.toUpperCase();
const norm = raw.toLowerCase().replace(/[^a-z0-9\uac00-\ud7a3]/g, "");
const entries = new Map;
const add = (code, names) => {
if (!code) return;
const k = String(code);
if (!entries.has(k)) entries.set(k, new Set);
(names || []).filter(Boolean).forEach(n => entries.get(k).add(String(n)));
};
(clubs || []).forEach(c => add(c.code, [ c.code, c.name, c.nameEn, c.nameFullEn, c.nameFull, c.nameKo ]));
(allGames || []).forEach(g => [ g.home, g.away ].forEach(t => {
if (t) add(t.code, [ t.code, t.name, t.shortName ]);
}));
const exactCode = Array.from(entries.keys()).filter(code => code.toUpperCase() === upper);
if (exactCode.length === 1) return exactCode[0];
const exact = Array.from(entries.entries()).filter(([, names]) => Array.from(names).some(v => {
const vn = v.toLowerCase().replace(/[^a-z0-9\uac00-\ud7a3]/g, "");
return vn && vn === norm;
})).map(([code]) => code);
if (exact.length === 1) return exact[0];
if (exact.length > 1) return null;
const ranked = Array.from(entries.entries()).map(([code, names]) => ({
code: code,
score: Math.max(0, ...Array.from(names).map(v => typeof bbSportyNameScore2 === "function" && typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(raw, v) ? bbSportyNameScore2(raw, v) : 0))
})).sort((a, b) => b.score - a.score);
return ranked.length && ranked[0].score >= .92 && (!ranked[1] || ranked[0].score - ranked[1].score >= .12) ? ranked[0].code : null;
}
