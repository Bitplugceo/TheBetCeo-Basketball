/* PART of index.html. Inside fetchScheduleCore, piece 2 of 6. */
const _summarizeRef = async ref => {
let ms = NaN;
let os = NaN;
let isHome = null;
let h1m = 0, h1o = 0;
let gotLS = false;
let qMine = null;
let qOpp = null;
let advanced = null;
let advancedAudit = null;
let pacePlayerFallbackAttempted = false;
let paceWentToOT = false;
let onCourt = null;
try {
const key = `${base}:sum:${ref.id}`;
const summaryUrl = `${base}/summary?event=${encodeURIComponent(ref.id)}`;
let data = null;
const _maxSummaryAttempts = 2;
const _requiredLineCount = _verifiedRegP;
for (let _attempt = 1; _attempt <= _maxSummaryAttempts; _attempt++) {
try {
const _summaryPromise = _summaryCache.has(key) ? _summaryCache.get(key) : (() => {
const _p = proxyFetch(summaryUrl, 12e3).catch(err => {
_summaryCache.delete(key);
throw err;
});
cacheSet(_summaryCache, key, _p);
return _p;
})();
data = await _summaryPromise;
ref.summaryResponseReceived = !!data;
const _probeComp = data?.header?.competitions?.[0];
const _probeTeams = Array.isArray(_probeComp?.competitors) ? _probeComp.competitors : [];
const _probeMine = _probeTeams.find(c => matchesTeam(c, tId));
const _probeOpp = _probeTeams.find(c => c !== _probeMine);
if (!_probeComp || !_probeMine || !_probeOpp) {
throw new Error("summary response is missing the target team/opponent rows");
}
if (_requiredLineCount === 2 || _requiredLineCount === 4) {
const _periodCheck = stripOTFromScores(_probeMine?.score, _probeOpp?.score, _probeMine?.linescores, _probeOpp?.linescores, _requiredLineCount, {
provider: "espn_summary_retry",
eventId: String(ref.id || "")
});
if (!_periodCheck || _periodCheck.refused !== false || _periodCheck.regulationOnly !== true) {
throw new Error("summary response lacks valid regulation-period scores that reconcile to the official final" + (_periodCheck && _periodCheck.reason ? ": " + _periodCheck.reason : ""));
}
}
ref.summaryAttempts = _attempt;
ref.summaryFetchOk = true;
ref.summaryError = "";
break;
} catch (_summaryAttemptError) {
ref.summaryAttempts = _attempt;
ref.summaryError = String(_summaryAttemptError?.message || _summaryAttemptError || "summary request failed").slice(0, 240);
_summaryCache.delete(key);
try {
if (typeof _proxyFetchCache !== "undefined") _proxyFetchCache.delete(summaryUrl);
} catch (_proxyCacheDrop) {}
if (_attempt >= _maxSummaryAttempts || window.__abortSignal && window.__abortSignal.aborted) throw _summaryAttemptError;
engineDebug("fetchScheduleCore summary retry", {
teamId: tId,
eventId: String(ref.id),
date: ref.date || null,
attempt: _attempt,
reason: ref.summaryError
});
await new Promise(resolve => setTimeout(resolve, 350 * _attempt));
}
}
const hc = data?.header?.competitions?.[0];
const boxscore = data?.boxscore;
onCourt = bbPlayersOnCourt(boxscore, tId);
if (hc) {
const competitors = hc?.competitors || [];
const mine = competitors.find(c => matchesTeam(c, tId));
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
const _regMins = getLeagueRegulationMinutes(leagueKey);
/* a steal is none of the four things that are counted; its text often names the turnover of the other team */
const _plays = Array.isArray(data && data.plays) ? data.plays.filter(pl => !(/steal/i.test(String(pl?.type?.text || pl?.type || "")) && pl?.scoringPlay !== true)) : data && data.plays;
const _periodPbp = bbEspnReconstructPeriodBoxscoresFromPlays({ ...data, plays: _plays }, {
teamId: tId,
opponentId: String(opp?.team?.id || opp?.id || ref.oppId || ""),
league: leagueKey,
regulationPeriods: _verifiedRegP,
regulationMinutes: _regMins,
overtime: _wentToOT,
teamStats: sMapMine,
opponentStats: sMapOpp,
teamLineScores: lm.map(readVal).slice(0, _verifiedRegP),
opponentLineScores: lo.map(readVal).slice(0, _verifiedRegP),
pointsFor: ms,
pointsAgainst: os
});
if (_wentToOT) {
advanced = null;
} else {
advanced = calculateAdvancedMetrics(sMapMine, sMapOpp, ms, os, _regMins, leagueKey, ref.competitionId || "", ref.seasonId || "");
}
advancedAudit = bbBuildPaceAuditObservation({
eventId: ref.id,
date: ref.date || null,
competitionId: ref.competitionId || null,
seasonId: ref.seasonId || null,
competitionName: ref.competitionName || "",
league: leagueKey,
teamId: tId,
opponentId: ref.oppId || opp?.team?.id || opp?.id || "",
provider: "espn",
completed: ref.completed === true,
overtime: _wentToOT,
overtimeVerified: bbEspnOvertimePositivelyVerified(_verifiedRegP, lm, lo, ms, os, readVal),
regulationMinutes: _regMins,
pointsFor: ms,
pointsAgainst: os,
sMapMine: sMapMine,
sMapOpp: sMapOpp,
advanced: advanced,
playerFallbackAttempted: pacePlayerFallbackAttempted,
playerFallbackSkippedBecauseFgaPresent: pacePlayerFallbackSkippedBecauseFgaPresent,
periodBoxscores: _periodPbp.ok ? _periodPbp.periodBoxscores : null,
periodDataEvidence: _periodPbp,
boxscorePresent: !!boxscore,
teamRowsPresent: !!myBox && !!oppBox || _playerFallbackMapsComplete
});
}
}
}
} catch (e) {
qSummaryErrors++;
ref.summaryError = String(e?.message || e || "summary processing failed").slice(0, 240);
logDebug("fetchScheduleCore summary failed for event", {
teamId: tId,
eventId: String(ref.id),
date: ref.date || null,
attempts: Number(ref.summaryAttempts) || 0,
reason: ref.summaryError
});
}
if (!advancedAudit) {
advancedAudit = bbBuildPaceAuditObservation({
eventId: ref.id,
date: ref.date || null,
competitionId: ref.competitionId || null,
competitionName: ref.competitionName || "",
league: leagueKey,
teamId: tId,
opponentId: ref.oppId || "",
provider: "espn",
completed: ref.completed === true,
overtime: paceWentToOT,
regulationMinutes: getLeagueRegulationMinutes(leagueKey),
pointsFor: ms,
pointsAgainst: os,
boxscorePresent: false,
teamRowsPresent: false
});
}
if (isNaN(ms) || isNaN(os) || ms <= 0 || os <= 0) return null;
return {
ms: Math.round(ms),
os: Math.round(os),
regulationScoreVerified: true,
overtime: paceWentToOT === true,
gotLS: !!gotLS,
eventId: ref.id || null,
qMine: qMine,
qOpp: qOpp,
isHome: isHome === true ? true : isHome === false ? false : null,
h1m: gotLS && Number.isFinite(h1m) && h1m >= 0 ? Math.round(h1m) : null,
h1o: gotLS && Number.isFinite(h1o) && h1o >= 0 ? Math.round(h1o) : null,
advanced: advanced,
paceAudit: advancedAudit,
periodDataEvidence: advancedAudit && advancedAudit.periodDataEvidence || null,
onCourt: onCourt,
date: ref.date || null,
seasonType: ref.seasonType ?? null,
competitionId: ref.competitionId || null,
seasonId: ref.seasonId || null,
competitionName: ref.competitionName || null,
teamId: tId,
opponentId: String(ref.oppId || ""),
completed: ref.completed === true,
provider: "espn",
regulationPeriods: _verifiedRegP
};
};
