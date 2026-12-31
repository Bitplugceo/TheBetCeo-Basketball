/* PART of index.html. Inside fetchScheduleCore, piece 2 of 6. */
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
