/* PART of index.html. */
const _ck = "k:" + _dt + "|" + _tids + "|" + String(g?.scoreA) + "|" + String(g?.scoreB) + "|" + String(g?.h1A) + "|" + String(g?.h1B);
if (_seenH2HIds.has(_ck)) return false;
_seenH2HIds.add(_ck);
return true;
}
if (_seenH2HIds.has(id)) return false;
_seenH2HIds.add(id);
return true;
});
games.sort((a, b) => (bbParseEventTimeMs(b.date) || 0) - (bbParseEventTimeMs(a.date) || 0));
const h2hSampleWindow = BB_H2H_WINDOW;
if (_h2hTargetPair.verified) games = games.filter(g => bbH2HExactTeamPair(g, _h2hTargetPair.teamAId, _h2hTargetPair.teamBId)).slice(0, h2hSampleWindow);
const rawA = [];
const rawB = [];
const decayWeights = [];
games.forEach(g => {
if (rawA.length >= h2hSampleWindow) return;
if (!_h2hTargetPair.verified || !bbH2HExactTeamPair(g, _h2hTargetPair.teamAId, _h2hTargetPair.teamBId)) return;
const _h2hOrient = bbH2HCleanId(g.teamAId || g.homeId) === bbH2HCleanId(_h2hTargetPair.teamAId) ? "A" : "B";
const isTeamA = _h2hOrient === "A";
const _regPeriodsH2H = getLeagueRegulationPeriods(_h2hRoot.league || _h2hRoot.leagueKey || fixtureMeta?.league || "");
const _h2RawOk = v => v != null && typeof v !== "boolean" && String(v).trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0;
const _h2QNum = v => v != null && typeof v !== "boolean" && String(v).trim() !== "" && Number.isSafeInteger(Number(v)) ? Number(v) : NaN;
const _qaForH2 = Array.isArray(g.qA) ? g.qA.slice(0, 4).map(_h2QNum) : [];
const _qbForH2 = Array.isArray(g.qB) ? g.qB.slice(0, 4).map(_h2QNum) : [];
const _scoreAForH2 = Number.isSafeInteger(bbH2HStrictScoreInt(g.scoreA)) ? bbH2HStrictScoreInt(g.scoreA) : NaN, _scoreBForH2 = Number.isSafeInteger(bbH2HStrictScoreInt(g.scoreB)) ? bbH2HStrictScoreInt(g.scoreB) : NaN;
const _h1AForH2 = Number.isSafeInteger(bbH2HStrictScoreInt(g.h1A)) ? bbH2HStrictScoreInt(g.h1A) : NaN, _h1BForH2 = Number.isSafeInteger(bbH2HStrictScoreInt(g.h1B)) ? bbH2HStrictScoreInt(g.h1B) : NaN;
if (marketKey === "h1" && _regPeriodsH2H === 4 && Array.isArray(g.qA) && Array.isArray(g.qB)) {
const _h1QuarterPair = bbH2HValidatedQuarterPair(g.qA, g.qB, g.scoreA, g.scoreB);
if (!_h1QuarterPair || !Number.isSafeInteger(_h1AForH2) || !Number.isSafeInteger(_h1BForH2) || _h1QuarterPair.a[0] + _h1QuarterPair.a[1] !== _h1AForH2 || _h1QuarterPair.b[0] + _h1QuarterPair.b[1] !== _h1BForH2) return;
}
var _h2AForH2 = NaN, _h2BForH2 = NaN;
if (_regPeriodsH2H === 4 && _qaForH2.length === 4 && _qbForH2.length === 4 && _qaForH2.every(function(v) {
return Number.isFinite(v) && v >= 0;
}) && _qbForH2.every(function(v) {
return Number.isFinite(v) && v >= 0;
}) && Number.isFinite(_scoreAForH2) && Number.isFinite(_scoreBForH2) && Math.abs(_qaForH2.reduce(function(a, b) {
return a + b;
}, 0) - _scoreAForH2) < .5 && Math.abs(_qbForH2.reduce(function(a, b) {
return a + b;
}, 0) - _scoreBForH2) < .5) {
_h2AForH2 = _qaForH2[2] + _qaForH2[3];
_h2BForH2 = _qbForH2[2] + _qbForH2[3];
} else if (_regPeriodsH2H === 2 && bbStrictFinite(g.h2A) && bbStrictFinite(g.h2B) && Number(g.h2A) >= 0 && Number(g.h2B) >= 0 && Number.isSafeInteger(Number(g.h2A)) && Number.isSafeInteger(Number(g.h2B))) {
_h2AForH2 = Number(g.h2A);
_h2BForH2 = Number(g.h2B);
}
const valueA = marketKey === "ft" ? isTeamA ? g.scoreA : g.scoreB : marketKey === "h1" ? isTeamA ? g.h1A : g.h1B : marketKey === "h2" ? isTeamA ? _h2AForH2 : _h2BForH2 : NaN;
const valueB = marketKey === "ft" ? isTeamA ? g.scoreB : g.scoreA : marketKey === "h1" ? isTeamA ? g.h1B : g.h1A : marketKey === "h2" ? isTeamA ? _h2BForH2 : _h2AForH2 : NaN;
const vA = Number(valueA);
const vB = Number(valueB);
const _rawA = marketKey === "ft" ? isTeamA ? g.scoreA : g.scoreB : marketKey === "h1" ? isTeamA ? g.h1A : g.h1B : _h2AForH2;
const _rawB = marketKey === "ft" ? isTeamA ? g.scoreB : g.scoreA : marketKey === "h1" ? isTeamA ? g.h1B : g.h1A : _h2BForH2;
if (marketKey !== "h2" && (_h2RawOk(g.scoreA) && !Number.isSafeInteger(_scoreAForH2) || _h2RawOk(g.scoreB) && !Number.isSafeInteger(_scoreBForH2) || _h1AForH2 > _scoreAForH2 || _h1BForH2 > _scoreBForH2 || !Number.isSafeInteger(bbH2HStrictScoreInt(_rawA)) || !Number.isSafeInteger(bbH2HStrictScoreInt(_rawB)))) return;
const _okA = _h2RawOk(_rawA) && bbStrictFinite(vA) && vA >= 0;
const _okB = _h2RawOk(_rawB) && bbStrictFinite(vB) && vB >= 0;
if (_okA && _okB) {
rawA.push(vA);
rawB.push(vB);
decayWeights.push({
ms: bbParseEventTimeMs(g.date)
});
}
});
const _h2hTemporal = bbH2HTemporalDecayProfile(decayWeights, _h2hDecayRefMs);
return {
A: rawA,
B: rawB,
weights: rawA.length ? _h2hTemporal.weights : null,
temporalFactor: _h2hTemporal.temporalFactor,
halfLifeDays: _h2hTemporal.halfLifeDays,
contextContinuityFactor: 1,
contextContinuityStatus: _h2hTemporal.contextContinuityStatus,
competitionVerified: rawA.length >= BB_H2H_MIN_MEETINGS
};
}
