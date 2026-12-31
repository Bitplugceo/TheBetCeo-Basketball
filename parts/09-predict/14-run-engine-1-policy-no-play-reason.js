/* PART of index.html. Inside bbRunEngineImpl, piece 1 of 14. */
try {
if (!table) return;
bbRunRenderNaNTable(table, league);
await bbRunYieldToBrowser(table, "Validating fixture and prediction inputs…", _bbRunId);
if (_bbRunAbandoned()) return;
let _localState = window.__bbTrackerHydratedState || null;
if (_localState) {
window.__bbTrackerHydratedState = null;
const _merged = mergeTrackerStates(g_trackerState, _localState);
normalizeTrackerState(_merged);
} else {
bbStartTrackerHydrationBackground();
}
if (_bbRunAbandoned()) return;
engineDebug("tracker hydration for run", {
stateReady: !!_localState,
deferredToNextRun: !_localState,
hydrationVersion: Number(window.__bbTrackerHydrationVersion || 0),
trackerState: getTrackerStateDebugScore(g_trackerState)
});
bbRunProgressRow(table, "Validating fixture and prediction inputs…");
const isWnbaRun = BB_WNBA_FAMILY.has(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim());
const leagueAllowedMarkets = getAllowedMarketsForLeague(league);
const marketAllowedForLeague = marketKey => leagueAllowedMarkets.has(marketKey);
const _liveNoPlayReasons = {};
const _runMinValidGames = Math.max(1, Number(BB_PROTECTED_EDGE_POLICY?.recentForm?.minValid) || 5);
const _policyNoPlayReason = (marketKey, existingReason = "") => {
const mk = String(marketKey || "").toLowerCase();
if (!marketAllowedForLeague(mk)) return "Market is not allowed for this league.";
if (typeof rangeBlocks === "function" && rangeBlocks(mk)) return "What was typed as the " + mk + " line is no number.";
const isH1Market = mk === "h1" || mk === "h1_team_a" || mk === "h1_team_b";
if (isH1Market) {
if (typeof h1Calc !== "undefined" && h1Calc?.volatilityError) return "1H projection/volatility computation failed; see engine diagnostics.";
if (typeof h1Calc !== "undefined" && h1Calc?.h1SampleTier === "insufficient") {
if (h1Calc?.noPlayReason && h1Calc.noPlayReason !== "insufficient_sample") return "1H required data unavailable: " + String(h1Calc.noPlayReason);
return "Insufficient 1H sample; policy requires at least " + _runMinValidGames + " valid games per team.";
}
if (h1Calc?.noPlayReason) return "1H required data unavailable: " + String(h1Calc.noPlayReason);
if (typeof _h1VolRatio !== "undefined" && !Number.isFinite(_h1VolRatio) && h1Calc?.h1SampleTier && h1Calc.h1SampleTier !== "insufficient") return "1H projection/volatility unavailable despite a valid sample; see engine diagnostics.";
} else if ([ "ft", "team_a", "team_b" ].includes(mk)) {
if (typeof ftCalc !== "undefined" && ftCalc?.ftSampleTier === "insufficient") {
if (ftCalc?.noPlayReason && ftCalc.noPlayReason !== "insufficient_sample") return "FT/team required data unavailable: " + String(ftCalc.noPlayReason);
return "Insufficient FT sample; policy requires at least " + _runMinValidGames + " valid games per team.";
}
if (typeof ftCalc !== "undefined" && ftCalc?.noPlayReason) return "FT/team required data unavailable: " + String(ftCalc.noPlayReason);
if (typeof ftCalc !== "undefined" && !Number.isFinite(ftCalc?.ftVolRatio) && ftCalc?.ftSampleTier && ftCalc.ftSampleTier !== "insufficient") return "FT/team volatility unavailable despite a valid sample; see engine diagnostics.";
}
if (!isH1Market && ![ "ft", "team_a", "team_b" ].includes(mk) && typeof ftCalc !== "undefined" && /required_full_statistics/.test(String(ftCalc?.noPlayReason || ""))) return "Required data unavailable: " + String(ftCalc.noPlayReason);
if (existingReason && !/insufficient (?:ft|1h) sample/i.test(String(existingReason))) return String(existingReason);
return "No play: " + mk + " did not clear the model's eligibility, edge, or threshold gate.";
};
const _liveEffectiveThresholds = {};
const getPickForLeague = (edge, line, marketKey, context = {}) => {
if (!marketAllowedForLeague(marketKey)) {
_liveNoPlayReasons[marketKey] = "market not allowed for league";
return "NO PLAY";
}
if (bbUnsupportedSplitSettlementLine(line)) {
_liveNoPlayReasons[marketKey] = "Quarter-point line settlement requires split-stake half-win/half-loss handling; this market is blocked rather than graded as binary.";
return "NO PLAY";
}
const eligibility = getLeagueMarketEligibility(league, marketKey);
if (!eligibility.playable) {
_liveNoPlayReasons[marketKey] = eligibility.reason;
return "NO PLAY";
}
delete _liveNoPlayReasons[marketKey];
const out = getPick(edge, line, league, marketKey, context);
if (context && Number.isFinite(context.effectiveThreshold)) _liveEffectiveThresholds[marketKey] = context.effectiveThreshold;
if (out === "NO PLAY") _liveNoPlayReasons[marketKey] = context.noPlayReason || "edge did not clear the " + String(marketKey || "") + " play threshold";
return out;
};
if (!league) {
engineDebug("run blocked missing league");
showRunError(table, "⚠ Select a league first.");
return;
}
const teamAId = String(_runSnapshot ? _runSnapshot.selectedTeamIds.A : selectedTeamIds.A || "");
const teamBId = String(_runSnapshot ? _runSnapshot.selectedTeamIds.B : selectedTeamIds.B || "");
const teamANameNorm = normalizeTeamName(_runSnapshot ? _runSnapshot.teamAName : document.getElementById("teamAName")?.value || "");
const teamBNameNorm = normalizeTeamName(_runSnapshot ? _runSnapshot.teamBName : document.getElementById("teamBName")?.value || "");
const isDuplicate = teamAId && teamAId === teamBId || teamANameNorm && teamANameNorm === teamBNameNorm;
if (isDuplicate) {
engineDebug("run blocked duplicate teams", {
teamAId: teamAId,
teamBId: teamBId,
teamANameNorm: teamANameNorm
});
showRunError(table, "⚠ Team A and Team B cannot be the same.");
return;
}
await bbRunYieldToBrowser(table, "Checking score histories and market lines…", _bbRunId);
if (_bbRunAbandoned()) return;
const _extracted = _runSnapshot && _runSnapshot.extracted ? _runSnapshot.extracted : extractInputs();
