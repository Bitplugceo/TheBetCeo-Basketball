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
const validation = validateExtractedInputs(_extracted, league);
if (!validation.ok) {
engineDebug("validation failed", {
league: league,
errorHtml: validation.errorHtml,
warnings: validation.warnings || []
});
showRunError(table, {
__html: validation.errorHtml
});
return;
}
_extracted.lineSanityWarnings = Array.isArray(validation.warnings) ? validation.warnings : [];
const integrity = validateInputIntegrityForRun(_extracted);
if (!integrity.ok) {
const msg = "⚠ <b>Input Integrity Failure:</b><br>" + integrity.errors.join("<br>");
engineDebug("input integrity failed", {
league: league,
errors: integrity.errors
});
showRunError(table, {
__html: msg
});
return;
}
const {parsed: parsed, lines: lines} = _extracted;
const fixtureMeta = _runSnapshot ? _runSnapshot.fixtureMeta : getCurrentFixtureMeta();
engineDebug("validation passed", {
league: league,
fixture: summarizeFixtureMetaForDebug(fixtureMeta),
sourceMeta: summarizeFetchMetaForDebug(),
rawLines: lines,
parsed: summarizeParsedForDebug(parsed)
});
const baseLines = Object.freeze({
ftLine: lines.ftLine,
h1Line: lines.h1Line,
aLine: lines.aLine,
bLine: lines.bLine
});
const _runFTWeights = bbResolveRecencyWeights(null, currentLeagueForRun, "ft");
const _runH1Weights = bbResolveRecencyWeights(null, currentLeagueForRun, "h1");
await bbRunYieldToBrowser(table, "Calculating full-game and half projections…", _bbRunId);
if (_bbRunAbandoned()) return;
const finalLines = Object.freeze({
ftLine: baseLines.ftLine,
h1Line: baseLines.h1Line,
h2Line: lines.h2Line,
hcpLine: lines.hcpLine,
q1aLine: lines.q1aLine,
q1bLine: lines.q1bLine,
aLine: baseLines.aLine,
bLine: baseLines.bLine,
h1aLine: lines.h1aLine,
h1bLine: lines.h1bLine,
hqLine: lines.hqLine,
lqLine: lines.lqLine,
q1Line: lines.q1Line,
q2Line: lines.q2Line,
q3Line: lines.q3Line,
q4Line: lines.q4Line
});
const rawMarketInputs = _runSnapshot && _runSnapshot.rawMarketInputs ? _runSnapshot.rawMarketInputs : getRawMarketInputMap();
const rangeStates = buildRangeState(rawMarketInputs);
try {
const _fmLine = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
const _lineEventId = _fmLine && _fmLine.eventId ? String(_fmLine.eventId) : "";
const _lineMap = {
ft: finalLines.ftLine,
h1: finalLines.h1Line,
h2: finalLines.h2Line,
team_a: finalLines.aLine,
team_b: finalLines.bLine,
h1_team_a: finalLines.h1aLine,
h1_team_b: finalLines.h1bLine,
q1_team_a: finalLines.q1aLine,
q1_team_b: finalLines.q1bLine,
hq: finalLines.hqLine,
lq: finalLines.lqLine,
q1: finalLines.q1Line,
q2: finalLines.q2Line,
q3: finalLines.q3Line,
q4: finalLines.q4Line
};
Object.keys(_lineMap).forEach(mk => {
const raw = rawMarketInputs && rawMarketInputs[mk];
const meta = typeof parseMarketRangeMeta === "function" ? parseMarketRangeMeta(raw) : null;
if (_lineEventId && bbStrictFinite(_lineMap[mk]) && Number(_lineMap[mk]) > 0 && (!meta || !meta.invalid && !meta.isRange)) {
rememberMarketLine(league, mk, Number(_lineMap[mk]), _lineEventId);
}
});
} catch (_lineRecordError) {
if (typeof engineDebug === "function") engineDebug("first-seen line recording skipped", {
error: _lineRecordError?.message || String(_lineRecordError)
});
}
const rangeBlocks = marketKey => isMarketInputBad(rangeStates, marketKey);
const _appliedCfg = o => ({
h2hFactor: bbStrictFinite(o && o.h2hFactor) ? Number(o.h2hFactor) : null,
injuryMult: bbStrictFinite(o && o.injuryMult) ? Number(o.injuryMult) : null
});
const ftCalc = computeFTProjection({
league: league,
parsed: parsed,
lines: finalLines,
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
config: {
teamWeight: .5,
oppWeight: .5,
recencyWeights: _runFTWeights
},
contextData: AppState.context?.data || null
});
ftCalc.volatilityBlock = !Number.isFinite(ftCalc.ftVolRatio);
if (!bbStrictFinite(ftCalc.ftProj) || !bbStrictFinite(ftCalc.projAFT) || !bbStrictFinite(ftCalc.projBFT)) {
const _ftInputDiag = validateRequiredPredictionData(league, "ft", parsed, AppState.context?.data || null);
ftCalc.projectionDiagnostic = {
ok: false,
reason: String(ftCalc.noPlayReason || _ftInputDiag && _ftInputDiag.reason || "FT projection returned non-finite team/total values"),
inputCheckOk: !!(_ftInputDiag && _ftInputDiag.ok),
counts: _ftInputDiag && _ftInputDiag.counts ? _ftInputDiag.counts : null
};
if (!ftCalc.noPlayReason) ftCalc.noPlayReason = ftCalc.projectionDiagnostic.reason;
engineDebug("FT projection diagnostic", ftCalc.projectionDiagnostic);
} else {
ftCalc.projectionDiagnostic = {
ok: true,
reason: "finite FT team and total projections",
inputCheckOk: true
};
}
let h1Calc;
try {
h1Calc = compute1HProjection({
league: league,
parsed: parsed,
lines: finalLines,
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
config: {
teamWeight: .5,
oppWeight: .5,
recencyWeights: _runH1Weights
},
contextData: AppState.context?.data || null
});
} catch (_h1Err) {
engineDebug("H1 projection failed; 1H markets NO PLAY", {
error: _h1Err?.message || String(_h1Err)
});
try {
window.__engineInvariantFailed = false;
} catch (_e) {}
h1Calc = {
h1Proj: NaN,
h1Edge: NaN,
aS1: NaN,
bS1: NaN,
projA1H: NaN,
projB1H: NaN,
h1SampleTier: "insufficient",
sampleTier1H: "invalid",
volatilityError: true
};
}
if (!h1Calc || typeof h1Calc !== "object") h1Calc = {
h1Proj: NaN,
h1Edge: NaN,
projA1H: NaN,
projB1H: NaN,
h1SampleTier: "insufficient",
volatilityError: true
};
if (!bbStrictFinite(h1Calc.h1Proj) && h1Calc.h1SampleTier !== "insufficient") h1Calc.h1SampleTier = "insufficient";
if (!bbStrictFinite(h1Calc.h1Proj) || !bbStrictFinite(h1Calc.projA1H) || !bbStrictFinite(h1Calc.projB1H)) {
const _h1InputDiag = validateRequiredPredictionData(league, "h1", parsed, AppState.context?.data || null);
h1Calc.projectionDiagnostic = {
ok: false,
reason: String(h1Calc.noPlayReason || _h1InputDiag && _h1InputDiag.reason || "1H projection returned non-finite team/total values"),
inputCheckOk: !!(_h1InputDiag && _h1InputDiag.ok),
counts: _h1InputDiag && _h1InputDiag.counts ? _h1InputDiag.counts : null
};
if (!h1Calc.noPlayReason) h1Calc.noPlayReason = h1Calc.projectionDiagnostic.reason;
engineDebug("1H projection diagnostic", h1Calc.projectionDiagnostic);
} else {
h1Calc.projectionDiagnostic = {
ok: true,
reason: "finite 1H team and total projections",
inputCheckOk: true
};
}
const _h1VolRatio = bbStrictFinite(h1Calc.h1VolRatio) ? Number(h1Calc.h1VolRatio) : NaN;
engineDebug("line resolution", {
resolvedLines: finalLines
});
const {ftLine: ftLine, h1Line: h1Line, h2Line: h2Line, aLine: aLine, bLine: bLine} = finalLines;
engineDebug("projection pass 2", {
ft: summarizeCalcForDebug(ftCalc),
h1: summarizeCalcForDebug(h1Calc)
});
await bbRunYieldToBrowser(table, "Building H2 and quarter projections…", _bbRunId);
if (_bbRunAbandoned()) return;
_currentRunMarket = "ft";
let ftPick = ftCalc.volatilityBlock ? "NO PLAY" : rangeBlocks("ft") ? "NO PLAY" : getPickForLeague(ftCalc.ftEdge, ftLine, "ft", {
aSc: ftCalc.aS,
bSc: ftCalc.bS,
aScScores: ftCalc.aScores,
bScScores: ftCalc.bScores,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (ftPick === "NO PLAY") _liveNoPlayReasons.ft = _policyNoPlayReason("ft", _liveNoPlayReasons.ft);
_currentRunMarket = "h1";
let h1Pick = !Number.isFinite(_h1VolRatio) ? "NO PLAY" : rangeBlocks("h1") ? "NO PLAY" : getPickForLeague(h1Calc.h1Edge, h1Line, "h1", {
aSc: h1Calc.aS1,
bSc: h1Calc.bS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (h1Pick === "NO PLAY") _liveNoPlayReasons.h1 = _policyNoPlayReason("h1", _liveNoPlayReasons.h1);
const h2Calc = bbComputeSecondHalfProjection(league, parsed, AppState.context?.data || null, bbInjMult(g_injA), bbInjMult(g_injB));
let h2ProjA = h2Calc.ok ? h2Calc.projA : NaN;
let h2ProjB = h2Calc.ok ? h2Calc.projB : NaN;
let h2Proj = h2Calc.ok ? h2Calc.total : NaN;
let h2Edge = bbStrictFinite(h2Line) && Number(h2Line) > 0 && Number.isFinite(h2Proj) ? h2Proj - Number(h2Line) : NaN;
let h2Pick = marketAllowedForLeague("h2") && h2Calc.ok && !rangeBlocks("h2") && Number.isFinite(h2Edge) && h2ProjA >= 0 && h2ProjB >= 0 ? getPickForLeague(h2Edge, h2Line, "h2", {
aSc: h2ProjA,
bSc: h2ProjB,
blowoutGap: Math.abs(h2ProjA - h2ProjB),
_edgeAlreadyScaled: true
}) : "NO PLAY";
if (h2Pick === "NO PLAY" && marketAllowedForLeague("h2")) _liveNoPlayReasons.h2 = _policyNoPlayReason("h2", _liveNoPlayReasons.h2);
_currentRunMarket = "team_a";
let aPick = ftCalc.volatilityBlock ? "NO PLAY" : rangeBlocks("team_a") ? "NO PLAY" : getPickForLeague(ftCalc.aEdge, aLine, "team_a", {
teamSc: ftCalc.aS,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (aPick === "NO PLAY") _liveNoPlayReasons.team_a = _policyNoPlayReason("team_a", _liveNoPlayReasons.team_a);
_currentRunMarket = "team_b";
let bPick = ftCalc.volatilityBlock ? "NO PLAY" : rangeBlocks("team_b") ? "NO PLAY" : getPickForLeague(ftCalc.bEdge, bLine, "team_b", {
teamSc: ftCalc.bS,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (bPick === "NO PLAY") _liveNoPlayReasons.team_b = _policyNoPlayReason("team_b", _liveNoPlayReasons.team_b);
let h1aEdge = marketAllowedForLeague("h1_team_a") && bbStrictFinite(h1Calc.projA1H) && bbStrictFinite(finalLines.h1aLine) && finalLines.h1aLine > 0 ? h1Calc.projA1H - finalLines.h1aLine : NaN;
let h1bEdge = marketAllowedForLeague("h1_team_b") && bbStrictFinite(h1Calc.projB1H) && bbStrictFinite(finalLines.h1bLine) && finalLines.h1bLine > 0 ? h1Calc.projB1H - finalLines.h1bLine : NaN;
let h1aPick = !Number.isFinite(_h1VolRatio) ? "NO PLAY" : rangeBlocks("h1_team_a") ? "NO PLAY" : getPickForLeague(h1aEdge, finalLines.h1aLine, "h1_team_a", {
teamSc: h1Calc.aS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
let h1bPick = !Number.isFinite(_h1VolRatio) ? "NO PLAY" : rangeBlocks("h1_team_b") ? "NO PLAY" : getPickForLeague(h1bEdge, finalLines.h1bLine, "h1_team_b", {
teamSc: h1Calc.bS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (h1aPick === "NO PLAY") _liveNoPlayReasons.h1_team_a = _policyNoPlayReason("h1_team_a", _liveNoPlayReasons.h1_team_a);
if (h1bPick === "NO PLAY") _liveNoPlayReasons.h1_team_b = _policyNoPlayReason("h1_team_b", _liveNoPlayReasons.h1_team_b);
let qxRes = null, qxPre = null, _qxBaseSnapshot = null;
const _qxIds = bbQxTeamIds();
