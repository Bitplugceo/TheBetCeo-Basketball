/* PART of index.html. Inside fetchScheduleCore, piece 2 of 6. */
const opp = competitors.find(c => !matchesTeam(c, tId));
if (mine && opp) {
isHome = bbResolveTeamVenueIsHome(mine, ref, competitors, tId);
try {
/* only with both places known: a guess could turn the two teams round */
const _hh = competitors.find(c => c.homeAway === "home"), _aa = competitors.find(c => c.homeAway === "away");
if (_hh && _aa) bbQxIngestEspnGame({
id: ref.id,
date: ref.date,
league: leagueKey,
completed: ref.completed === true,
seasonType: ref.seasonType != null ? ref.seasonType : data?.header?.season?.type ?? null,
competitionId: ref.competitionId || null,
seasonId: ref.seasonId || null,
home: _hh,
away: _aa
});
} catch (_qxE) {}
if (bbStrictFinite(mine.score) && Number.isInteger(Number(mine.score))) ms = Number(mine.score); else {
ref.summaryError = "summary contains a missing or invalid team FT score";
return null;
}
if (bbStrictFinite(opp.score) && Number.isInteger(Number(opp.score))) os = Number(opp.score); else {
ref.summaryError = "summary contains a missing or invalid opponent FT score";
return null;
}
const lm = Array.isArray(mine?.linescores) ? mine.linescores : [];
const lo = Array.isArray(opp?.linescores) ? opp.linescores : [];
gotLS = lm.length >= _verifiedRegP && lo.length >= _verifiedRegP;
const _rp = _verifiedRegP;
if (_rp !== 2 && _rp !== 4) return null;
const _allM = lm.map(readVal), _allO = lo.map(readVal);
const _regM = _allM.slice(0, _rp), _regO = _allO.slice(0, _rp);
const _finalM = Number(mine.score), _finalO = Number(opp.score);
const _validRegM = _regM.length === _rp && _regM.every(v => Number.isInteger(v) && v >= 0);
const _validRegO = _regO.length === _rp && _regO.every(v => Number.isInteger(v) && v >= 0);
if (!_validRegM || !_validRegO || !Number.isInteger(_finalM) || !Number.isInteger(_finalO) || _finalM <= 0 || _finalO <= 0) return null;
const _regSumM = _regM.reduce((a, v) => a + v, 0);
const _regSumO = _regO.reduce((a, v) => a + v, 0);
if (_regSumM <= 0 || _regSumO <= 0 || _regSumM > _finalM || _regSumO > _finalO) return null;
const _hasExtraM = _allM.length > _rp;
const _hasExtraO = _allO.length > _rp;
const _statusOt = Number(ref.statusPeriod || 0) > _rp || /\b(?:OT|OVERTIME|AFTER EXTRA TIME|AFTER OVERTIME|AOT|AET)\b/i.test(String(ref.statusText || ""));
if (_hasExtraM !== _hasExtraO) return null;
const _explicitOtEvidence = _hasExtraM || _statusOt;
if (_hasExtraM) {
if (_allM.length !== _allO.length || !_allM.every(v => Number.isInteger(v) && v >= 0) || !_allO.every(v => Number.isInteger(v) && v >= 0)) return null;
if (_allM.reduce((a, v) => a + v, 0) !== _finalM || _allO.reduce((a, v) => a + v, 0) !== _finalO) return null;
}
const _gapM = _finalM - _regSumM, _gapO = _finalO - _regSumO;
if (_gapM < 0 || _gapO < 0) return null;
if (!_explicitOtEvidence && (_gapM !== 0 || _gapO !== 0)) return null;
paceWentToOT = _explicitOtEvidence;
const _wentToOT = _explicitOtEvidence;
ms = _regSumM;
os = _regSumO;
if (_rp === 4) {
qMine = _regM.slice();
qOpp = _regO.slice();
}
if (lm.length >= 1 && lo.length >= 1) {
if (_verifiedRegP === 4) {
const _h1m0 = readVal(lm[0]), _h1m1 = readVal(lm[1]);
const _h1o0 = readVal(lo[0]), _h1o1 = readVal(lo[1]);
if (Number.isFinite(_h1m0) && Number.isFinite(_h1m1) && Number.isFinite(_h1o0) && Number.isFinite(_h1o1)) {
h1m = _h1m0 + _h1m1;
h1o = _h1o0 + _h1o1;
} else {
h1m = null;
h1o = null;
}
} else if (_verifiedRegP === 2) {
[h1m, h1o] = extractFirstHalf(lm, lo);
} else {
h1m = null;
h1o = null;
}
}
if (boxscore && typeof boxscore === "object") {
const safeTeams = Array.isArray(boxscore.teams) ? boxscore.teams : [];
const myBox = safeTeams.find(t => matchesTeam(t, tId));
const oppBox = safeTeams.find(t => !matchesTeam(t, tId));
let sMapMine = _extractTeamBoxStatMap(myBox);
let sMapOpp = _extractTeamBoxStatMap(oppBox);
const _paceBeforeFallbackA = bbPaceAuditReadInputs(sMapMine);
const _paceBeforeFallbackB = bbPaceAuditReadInputs(sMapOpp);
const _paceAnyInputsMissing = !_paceBeforeFallbackA.complete || !_paceBeforeFallbackB.complete;
const pacePlayerFallbackSkippedBecauseFgaPresent = false;
let _playerFallbackMapsComplete = false;
if (_paceAnyInputsMissing && Array.isArray(boxscore.players)) {
pacePlayerFallbackAttempted = true;
const oppIdForBox = opp?.team?.id || opp?.id || null;
const _playerMine = _extractTeamBoxStatMapFromPlayers(boxscore.players, tId);
const _playerOpp = oppIdForBox != null ? _extractTeamBoxStatMapFromPlayers(boxscore.players, oppIdForBox) : {};
const _mergeMine = bbMergeMissingPaceComponents(sMapMine, _playerMine);
const _mergeOpp = bbMergeMissingPaceComponents(sMapOpp, _playerOpp);
sMapMine = _mergeMine.map;
sMapOpp = _mergeOpp.map;
_playerFallbackMapsComplete = _mergeMine.fallbackComplete && _mergeOpp.fallbackComplete;
}
