/* PART of index.html. */
}
const _extraAH2H = _ftOnlyH2H ? false : lA.length > _rpH2H, _extraBH2H = _ftOnlyH2H ? false : lB.length > _rpH2H;
const _otEvidenceH2H = _extraAH2H || _extraBH2H || _statusOtH2H;
if (_extraAH2H !== _extraBH2H) return _h2hLost(ref);
if (_extraAH2H) {
if (lA.length !== lB.length || lA.length <= _rpH2H || !lA.every(p => Number.isInteger(readVal(p)) && readVal(p) >= 0) || !lB.every(p => Number.isInteger(readVal(p)) && readVal(p) >= 0) || lA.reduce((a, p) => a + readVal(p), 0) !== sA || lB.reduce((a, p) => a + readVal(p), 0) !== sB) return _h2hLost(ref);
}
const gapA = sA - regA, gapB = sB - regB;
if (!_otEvidenceH2H && (gapA !== 0 || gapB !== 0) || gapA < 0 || gapB < 0) return _h2hLost(ref);
/* overtime needs a tie before it and a winner after it, by points of the overtime */
if (_otEvidenceH2H && (regA !== regB || sA === sB || gapA + gapB <= 0)) return _h2hLost(ref);
const _wentToOTH2H = _otEvidenceH2H;
const h1A = _rpH2H === 4 ? _regValsA[0] + _regValsA[1] : _regValsA[0];
const h1B = _rpH2H === 4 ? _regValsB[0] + _regValsB[1] : _regValsB[0];
const h2A = _rpH2H === 4 ? _regValsA[2] + _regValsA[3] : _regValsA[1];
const h2B = _rpH2H === 4 ? _regValsB[2] + _regValsB[3] : _regValsB[1];
const _h2hStage = bbCoerceSeasonType(ref.seasonType) ?? bbCoerceSeasonType(data?.header?.season?.type) ?? null;
const _h2hSeason = data?.header?.season || {};
const _h2hPayloadStage = bbCoerceSeasonType(ref.payloadSeasonType) ?? bbCoerceSeasonType(data?.header?.season?.type) ?? null;
const _h2hCompetitionId = _h2hPayloadStage == null ? "" : bbEspnCompetitionIdentity({
league: {
id: ref.leagueId || "",
slug: (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(leagueKey) : "") || leagueKey
},
season: {
id: ref.seasonId || _h2hSeason.id || _h2hSeason.year || "",
year: _h2hSeason.year || ref.seasonId || ""
},
seasonType: _h2hPayloadStage,
tournament: ref.tournamentId ? {
id: ref.tournamentId
} : undefined
}, {
season: {
id: ref.seasonId || _h2hSeason.id || _h2hSeason.year || ""
}
}, leagueKey, {
season: ref.seasonId || _h2hSeason.id || _h2hSeason.year || "",
stype: _h2hPayloadStage
});
const _h2hSelectedIds = bbH2HSelectedCompetitionIds(leagueKey, null, []);
return {
eventId: ref.id,
teamAId: tA,
teamBId: tB,
scoreA: Math.round(regA),
scoreB: Math.round(regB),
regulationScoreVerified: true,
overtime: _wentToOTH2H,
h1A: Math.round(h1A),
h1B: Math.round(h1B),
h2A: bbStrictFinite(h2A) ? Math.round(h2A) : NaN,
h2B: bbStrictFinite(h2B) ? Math.round(h2B) : NaN,
qA: _verifiedRegP === 4 && lA.length >= 4 ? bbQuartersFromArr([ 0, 1, 2, 3 ].map(i => readVal(lA[i])), regA) : null,
qB: _verifiedRegP === 4 && lB.length >= 4 ? bbQuartersFromArr([ 0, 1, 2, 3 ].map(i => readVal(lB[i])), regB) : null,
date: gameDate,
seasonType: _h2hStage,
seasonId: ref.seasonId || _h2hSeason.id || _h2hSeason.year || null,
competitionId: bbH2HCleanId(_h2hCompetitionId),
competition: String(leagueKey || ""),
competitionName: String(leagueKey || ""),
competitionScoped: bbH2HVerifyEventCompetition(_h2hCompetitionId, _h2hSelectedIds).verified
};
} catch (e) {
logDebug("fetchH2HCore summary failed", e);
return null;
}
};
let summaries = await Promise.all(refs.slice(0, 20).map(_h2hRead));
/* older meetings are read in the place of those that fell out, until there are 20 and ten of them belong to this competition, or none is left */
const _h2hOwn = g => _h2hUsable(g) && g.competitionScoped === true;
for (let at = 20; at < refs.length && !_h2hAbortedNow(); ) {
const need = Math.max(20 - summaries.filter(_h2hUsable).length, 10 - summaries.filter(_h2hOwn).length);
if (need <= 0) break;
const next = refs.slice(at, at + need);
at += next.length;
summaries = summaries.concat(await Promise.all(next.map(_h2hRead)));
}
const _h2hAll = summaries.filter(_h2hUsable).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)), _h2hKeep = new Set(_h2hAll.filter(_h2hOwn).slice(0, 5));
for (const g of _h2hAll) if (_h2hKeep.size < 20) _h2hKeep.add(g);
return _h2hFlag(_h2hAll.filter(g => _h2hKeep.has(g)));
}
/* END LOCKED INPUT */
function bbNCAANormalizeName(value) {
try {
return String(typeof normalizeTeamName === "function" ? normalizeTeamName(value) : value || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
} catch (_e) {
return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
}
function renderInjuryBox() {}
const EUROLEAGUE_FEEDS_BASE = "https://feeds.incrowdsports.com/provider/euroleague-feeds/v2";
const _euroleagueSeasonCache = new Map;
