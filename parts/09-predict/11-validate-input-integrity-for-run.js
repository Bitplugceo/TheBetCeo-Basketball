/* PART of index.html. */
function validateInputIntegrityForRun(extracted) {
const errors = [];
const root = (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const parsed = extracted?.parsed || {};
const minGames = 5;
const series = key => Array.isArray(parsed[key]) ? parsed[key].filter(v => bbStrictFinite(v)) : [];
[ "A", "B" ].forEach(side => {
const pre = side === "A" ? "a" : "b";
const ctx = root?.[side] || {};
const integ = ctx.inputIntegrity;
const source = getResolvedInputSource(side, root);
const ftScored = series(pre + "FTScored");
const ftAllowed = series(pre + "FTAllowed");
if (!parsed[pre + "FTScored"]?.err && !parsed[pre + "FTAllowed"]?.err) {
if (ftScored.length !== ftAllowed.length) {
errors.push("Team " + side + ": FT scored and allowed series must have equal length (" + ftScored.length + " vs " + ftAllowed.length + ").");
}
if (Math.min(ftScored.length, ftAllowed.length) < minGames) {
errors.push("Team " + side + ": FT input requires at least 5 paired values; found " + Math.min(ftScored.length, ftAllowed.length) + ".");
}
}
const h1Scored = series(pre + "1HScored");
const h1Allowed = series(pre + "1HAllowed");
const h1Supplied = h1Scored.length > 0 || h1Allowed.length > 0 || Array.isArray(parsed[pre + "1HScored"]) || Array.isArray(parsed[pre + "1HAllowed"]);
if (h1Supplied && !parsed[pre + "1HScored"]?.err && !parsed[pre + "1HAllowed"]?.err) {
if (h1Scored.length !== h1Allowed.length) {
errors.push("Team " + side + ": 1H scored and allowed series must have equal length (" + h1Scored.length + " vs " + h1Allowed.length + ").");
}
if (Math.min(h1Scored.length, h1Allowed.length) < minGames) {
errors.push("Team " + side + ": 1H input requires at least 5 paired values when supplied; found " + Math.min(h1Scored.length, h1Allowed.length) + ".");
}
if ((source === "manual" || source === "user") && (h1Scored.length !== ftScored.length || h1Allowed.length !== ftAllowed.length)) {
errors.push("Team " + side + ": manual H1 and FT score lists must contain the same number of event-aligned values.");
} else if (h1Scored.length === ftScored.length && h1Allowed.length === ftAllowed.length && (h1Scored.some((v, i) => v > ftScored[i]) || h1Allowed.some((v, i) => v > ftAllowed[i]))) {
errors.push("Team " + side + ": a first-half score exceeds its corresponding full-game score.");
}
}
if (source !== "manual" && source !== "user" && source !== "mixed") {
const rows = Array.isArray(integ?.overallGameRows) ? integ.overallGameRows : Array.isArray(ctx?.overall?.gameRows5) ? ctx.overall.gameRows5 : [];
const hasCanonicalLedger = !!(integ && rows.length);
if (!hasCanonicalLedger) {
errors.push("Team " + side + ": fetched history is missing its required canonical event ledger.");
} else {
if (!integ.overallAligned) errors.push("Team " + side + ": fetched event alignment failed.");
if (Number(integ.completeOverall || 0) < minGames || rows.length < minGames) errors.push("Team " + side + ": fewer than " + minGames + " complete aligned games are available.");
const rowIds = new Set;
rows.forEach(r => {
if (r?.eventId) rowIds.add(String(r.eventId));
});
if (rowIds.size !== rows.length) errors.push("Team " + side + ": canonical game-row event IDs are missing or duplicated.");
const _sourceName = String(source || "").toLowerCase();
const _expectedProvider = _sourceName.includes("ncaa") ? "ncaa-api" : _sourceName.includes("espn") ? "espn" : _sourceName.includes("sportradar") ? "sportradar" : _sourceName.includes("kbl") ? "kbl" : _sourceName.includes("euro") ? "euroleague" : _sourceName.includes("sofa") ? "sofascore" : null;
const _competitionIds = new Set(rows.map(r => String(r?.competitionId || "").trim()).filter(Boolean));
const _teamIds = new Set(rows.map(r => String(r?.teamId || "").trim()).filter(Boolean));
const _selTeamId = String((typeof selectedTeamIds !== "undefined" && selectedTeamIds ? selectedTeamIds[side] : "") || ctx?.teamId || "").trim();
const _selLeagueKey = String((typeof document !== "undefined" && document.getElementById("leagueSelect") ? document.getElementById("leagueSelect").value : "") || "").trim();
const _leagueMatches = rows.map(r => bbLedgerRowHasVerifiedCompetition(r, _selLeagueKey));
const _rowHasIdentity = rows.map((r, i) => _leagueMatches[i] === true);
const _validMixedLeagueCompetitions = _competitionIds.size > 0 && rows.every((r, i) => _rowHasIdentity[i]);
if (_teamIds.size !== 1) errors.push("Team " + side + ": canonical rows mix team identities.");
if (rows.some((r, i) => !_rowHasIdentity[i])) errors.push("Team " + side + ": one or more canonical rows lack verified event competition identity or a valid competition-season feed scope."); else if (_competitionIds.size > 1 && !_validMixedLeagueCompetitions) errors.push("Team " + side + ": canonical rows mix competition identities outside the selected league.");
if (!_selTeamId) errors.push("Team " + side + ": no selected team ID is available to verify the fetched ledger against."); else if (!rows.every(r => String(r?.teamId || "").trim().toUpperCase() === _selTeamId.toUpperCase())) errors.push("Team " + side + ": the fetched ledger belongs to a different team than the one selected.");
if (!_selLeagueKey) errors.push("Team " + side + ": no selected league is available to verify the fetched ledger against."); else if (rows.some((r, i) => !_leagueMatches[i])) errors.push("Team " + side + ": the fetched ledger belongs to a different or unverified competition than the selected league.");
const rowComplete = rows.every((r, i) => {
const validDate = !!r?.date && Date.parse(r.date) <= Date.now();
const _rowProvider = String(r?.provider || "").toLowerCase();
const _providerAllowed = [ "espn", "sportradar", "kbl", "euroleague", "ncaa-api" ].includes(_rowProvider) || _rowProvider === "sofascore" && _sourceName === "sofascore";
const validIdentity = _rowHasIdentity[i] && !!r?.teamId && !!r?.opponentId && String(r.teamId) !== String(r.opponentId) && r.completed === true && _providerAllowed && (!_expectedProvider || _expectedProvider === _rowProvider);
const validFullScores = [ r?.myFT, r?.oppFT ].every(v => Number.isInteger(v) && v > 0 && v <= 250);
const validRegulation = r?.regulationScoreVerified === true ? [ r.regulationScore, r.opponentRegulationScore ].every(v => Number.isInteger(v) && v > 0) && r.regulationScore <= r.myFT && r.opponentRegulationScore <= r.oppFT : r.regulationScore == null && r.opponentRegulationScore == null || r.regulationScore === r.myFT && r.opponentRegulationScore === r.oppFT;
const validScores = validFullScores && validRegulation;
const validH1 = r.h1 == null && r.oh1 == null || Number.isInteger(r.h1) && Number.isInteger(r.oh1) && r.h1 > 0 && r.oh1 > 0 && r.h1 <= r.myFT && r.oh1 <= r.oppFT;
return !!r?.eventId && validDate && validIdentity && validScores && validH1;
});
if (!rowComplete) errors.push("Team " + side + ": at least one canonical game row lacks verified event/team/competition provenance or has an invalid score relationship.");
const rowFtAligned = rows.length === ftScored.length && rows.length === ftAllowed.length && rows.every((r, i) => r.myFT === ftScored[i] && r.oppFT === ftAllowed[i]);
if (!rowFtAligned) errors.push("Team " + side + ": canonical FT rows do not match the exact visible/model FT input order and values.");
const rowH1 = Array.isArray(integ?.h1GameRows) ? integ.h1GameRows : rows.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1));
if ((h1Scored.length || h1Allowed.length) && (h1Scored.length !== h1Allowed.length || rowH1.length !== h1Scored.length || rowH1.length !== h1Allowed.length || rowH1.some((r, i) => r.h1 !== h1Scored[i] || r.oh1 !== h1Allowed[i]) || new Set(rowH1.map(r => String(r?.eventId || ""))).size !== rowH1.length || rowH1.some(r => { const source = String(r?.provider || "").toLowerCase(); return !r?.eventId || !(Date.parse(r?.date || "") <= Date.now()) || !bbLedgerRowHasVerifiedCompetition(r, _selLeagueKey) || !r?.teamId || String(_selTeamId || "").trim() && String(r.teamId).trim().toUpperCase() !== String(_selTeamId).trim().toUpperCase() || !r?.opponentId || String(r.teamId) === String(r.opponentId) || r.completed !== true || !([ "espn", "sportradar", "kbl", "euroleague", "ncaa-api" ].includes(source) || source === "sofascore" && _sourceName === "sofascore") || !!_expectedProvider && _expectedProvider !== source; }))) {
const _h1MismatchAt = rowH1.findIndex((r, i) => !r || r.h1 !== h1Scored[i] || r.oh1 !== h1Allowed[i]);
const _h1Reason = _h1MismatchAt >= 0 ? " first mismatch at index " + _h1MismatchAt + ": ledger=" + String(rowH1[_h1MismatchAt]?.h1) + "/" + String(rowH1[_h1MismatchAt]?.oh1) + ", inputs=" + String(h1Scored[_h1MismatchAt]) + "/" + String(h1Allowed[_h1MismatchAt]) : " ledger rows=" + rowH1.length + ", input rows=" + h1Scored.length;
errors.push("Team " + side + ": independent canonical H1 rows do not match the exact H1 input order, identity and values;" + _h1Reason + ".");
}
}
}
});
return {
ok: errors.length === 0,
errors: errors
};
}
