/* PART of index.html. Inside bbRunEngineImpl, piece 9 of 14. */
picks.forEach(p => {
if (!p || !p.marketKey) return;
p.lineSanityWarnings = Array.isArray(_extracted.lineSanityWarnings) ? _extracted.lineSanityWarnings.slice() : [];
const edgeValue = p.edge !== null && p.edge !== undefined && String(p.edge).trim() !== "" ? Number(p.edge) : NaN;
const side = typeof getPickSideFromText === "function" ? getPickSideFromText(p.pick) : "";
const selectedEdge = Number.isFinite(edgeValue) ? selectedSideEdgeForProbability(edgeValue, side) : NaN;
const outcome = p.pick && p.pick !== "NO PLAY" && Number.isFinite(selectedEdge) ? bbSignalOutcomeProbabilities(selectedEdge, p.league || league, p.marketKey, p.line, side) : null;
p.winProbability = outcome && Number.isFinite(outcome.win) ? outcome.win : null;
p.pushProbability = outcome && Number.isFinite(outcome.push) ? outcome.push : null;
p.lossProbability = outcome && Number.isFinite(outcome.loss) ? outcome.loss : null;
p.probabilitySource = outcome?.source || "unavailable";
p.probabilityFittedN = outcome && Number.isFinite(outcome.fittedN) ? outcome.fittedN : 0;
p.forecastErrorSD = outcome && bbStrictFinite(outcome.forecastErrorSD) ? Number(outcome.forecastErrorSD) : null;
p.probabilitySigma = outcome && bbStrictFinite(outcome.probabilitySD) ? Number(outcome.probabilitySD) : null;
p.forecastErrorN = outcome && bbStrictFinite(outcome.forecastErrorN) ? Number(outcome.forecastErrorN) : 0;
p.forecastErrorMarketN = outcome && bbStrictFinite(outcome.forecastErrorMarketN) ? Number(outcome.forecastErrorMarketN) : 0;
p.forecastErrorLeagueN = outcome && bbStrictFinite(outcome.forecastErrorLeagueN) ? Number(outcome.forecastErrorLeagueN) : 0;
p.forecastErrorCompetitionN = outcome && bbStrictFinite(outcome.forecastErrorCompetitionN) ? Number(outcome.forecastErrorCompetitionN) : 0;
p.forecastErrorTeamN = outcome && bbStrictFinite(outcome.forecastErrorTeamN) ? Number(outcome.forecastErrorTeamN) : 0;
p.forecastErrorMatchupN = outcome && bbStrictFinite(outcome.forecastErrorMatchupN) ? Number(outcome.forecastErrorMatchupN) : 0;
p.forecastErrorBias = outcome && bbStrictFinite(outcome.forecastErrorBias) ? Number(outcome.forecastErrorBias) : null;
p.forecastErrorMae = outcome && bbStrictFinite(outcome.forecastErrorMae) ? Number(outcome.forecastErrorMae) : null;
p.forecastErrorRmse = outcome && bbStrictFinite(outcome.forecastErrorRmse) ? Number(outcome.forecastErrorRmse) : null;
p.forecastErrorScope = outcome?.forecastErrorScope || null;
p.forecastErrorSource = outcome?.forecastErrorSource || null;
p.probabilityModel = "bbSignalProbability";
if (!/^[ABC]$/.test(String(p.confidence || ""))) bbSetFinalConfidenceGrade(p, null);
});
if (ftCalc.ftSampleTier === "insufficient") {
const _ftWipeKeys = new Set([ "ft", "team_a", "team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4" ]);
picks.forEach(p => {
const mk = String(p && p.marketKey || "").toLowerCase();
if (!_ftWipeKeys.has(mk)) return;
const _ftReason = _policyNoPlayReason(mk, _liveNoPlayReasons[mk]);
forcePickNoPlayWithNote(p, _ftReason);
p.edge = NaN;
bbSetFinalConfidenceGrade(p, null);
p.note = _ftReason;
p.lockStrength = 0;
});
}
picks.forEach(p => {
if (!p) return;
const proj = Number(p.proj != null ? p.proj : p.projection);
const edge = bbStrictFinite(p.edge) ? Number(p.edge) : NaN;
const needsNumericProj = String(p.marketKey || "") !== "winner";
if (p.pick && p.pick !== "NO PLAY" && (needsNumericProj && !Number.isFinite(proj) || !Number.isFinite(edge))) {
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "non-finite projection/edge"); else {
p.pick = "NO PLAY";
p.noPlayReason = "non-finite projection/edge";
}
bbSetFinalConfidenceGrade(p, null);
}
p.modelStatus = {
fullModel: !!p.fullModel,
hardBlockReason: p.noPlayReason || null,
statusVersion: "model-status-v2"
};
p.fullModel = p.modelStatus.fullModel;
});
const finalPicks = picks.filter(p => marketAllowedForLeague(p && p.marketKey));
const mktOrderMap = isWnbaRun ? {
ft: 1,
h1: 2,
h2: 3,
team_a: 4,
team_b: 5,
q1_team_a: 6,
q1_team_b: 7,
q1: 8,
q2: 9,
q3: 10,
q4: 11,
hq: 12,
lq: 13
} : {
ft: 1,
h1: 2,
h2: 3,
team_a: 4,
team_b: 5,
h1_team_a: 6,
h1_team_b: 7,
q1_team_a: 8,
q1_team_b: 9,
q1: 10,
q2: 11,
q3: 12,
q4: 13,
hq: 14,
lq: 15
};
finalPicks.forEach(pick => {
if (!pick || typeof pick !== "object") return;
let otAllowance = typeof bbOtAllowance === "function" ? Number(bbOtAllowance(league, pick.marketKey)) : 0;
const _usedOt = pick.marketKey === "ft" ? ftCalc?.otAllowFt : pick.marketKey === "team_a" ? ftCalc?.otAllowA : pick.marketKey === "team_b" ? ftCalc?.otAllowB : undefined;
if (bbStrictFinite(_usedOt)) {
otAllowance = Number(_usedOt);
}
if (pick.marketKey === "ft" || pick.marketKey === "team_a" || pick.marketKey === "team_b") pick.otAllowanceUsed = Number.isFinite(otAllowance) ? otAllowance : 0;
pick.rawEdge = bbStrictFinite(pick.edge) ? Number(pick.edge) - (Number.isFinite(otAllowance) ? otAllowance : 0) : null;
});
finalPicks.sort((a, b) => (mktOrderMap[a.marketKey] || 99) - (mktOrderMap[b.marketKey] || 99));
const finalPicksForDisplay = finalPicks.map(p => applySmartLineToPick(p, rawMarketInputs[p.marketKey], league, rangeStates[p.marketKey])).map(p => {
if (p && p.pick === "NO PLAY") {
p.noPlayReason = p.noPlayReason || _liveNoPlayReasons[p.marketKey] || p.whyPick || (p.proj != null && bbStrictFinite(p.proj) ? typeof bbEvalForPick === "function" && bbEvalForPick(p, league).reason || "did not clear the edge/threshold gate" : "no projection (missing inputs)");
p.note = null;
p.intelligenceNote = null;
p.reconNote = null;
p.whyPick = p.noPlayReason;
}
return p;
}).filter(Boolean);
try {
const _marginPicks = bbBuildMarginMarketPicks({
ftCalc: ftCalc,
league: league,
fixtureMeta: fixtureMeta,
finalLines: finalLines,
marketAllowed: marketAllowedForLeague
});
_marginPicks.forEach(_mmPick => {
if (!_mmPick) return;
_mmPick.modelStatus = {
fullModel: !!_mmPick.fullModel,
hardBlockReason: _mmPick.noPlayReason || null,
statusVersion: "model-status-v2"
};
finalPicksForDisplay.push(_mmPick);
});
} catch (_mmEarlyErr) {
engineDebug("[MARGIN-MARKETS] early market generation failed", {
error: _mmEarlyErr && _mmEarlyErr.message
});
}
finalPicksForDisplay.forEach(p => {
if (!p) return;
const mk = String(p.marketKey || "").toLowerCase();
const calcMap = {
ft: ftCalc,
h1: h1Calc,
team_a: ftCalc,
team_b: ftCalc,
h1_team_a: h1Calc,
h1_team_b: h1Calc
};
const c = calcMap[mk];
if (p.effectiveThreshold == null && Number.isFinite(_liveEffectiveThresholds[p.marketKey])) p.effectiveThreshold = _liveEffectiveThresholds[p.marketKey];
const _q1Now = qxRes && qxRes.q1 && qxRes.q1.mean, _q1Pre = _qxPreOf("q1");
p.preAdjustmentProj = bbQxIsKey(mk) ? _qxPreOf(mk) : mk === "h2" ? h2Calc && h2Calc.ok ? h2Calc.preAdjustmentTotal : null : /^q1_team_[ab]$/.test(mk) ? _q1Now > 0 && bbStrictFinite(_q1Pre) && bbStrictFinite(p.proj) ? p.proj * _q1Pre / _q1Now : null : bbPreAdjustmentForMarket(mk, c);
});
finalPicksForDisplay.forEach(p => {
p.smartLineNoPlay = p.displayPick === "NO PLAY" && p.pick !== "NO PLAY";
});
finalPicksForDisplay.forEach(p => {
if (p.pick === "NO PLAY") {
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
}
});
applySoftTrackerInfluenceToPicks(finalPicksForDisplay);
finalPicksForDisplay.forEach(p => {
if (p.pick === "NO PLAY" && p.note) {
bbSetFinalConfidenceGrade(p, null);
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
return;
}
if (p.pick !== "NO PLAY") {
p.displayPick = p.pick;
p.bufferedPickText = p.pick;
} else {
bbSetFinalConfidenceGrade(p, null);
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
}
});
{
finalPicksForDisplay.forEach(p => {
if (!p) return;
const _modelProv = getConfidenceModelProvenance(p.league || league, p.marketKey || "ft");
p.modelType = _modelProv.modelType;
p.fallbackReason = _modelProv.fallbackReason;
p.settledResults = _modelProv.settledResults;
p.requiredResults = _modelProv.requiredResults;
p.modelScope = _modelProv.resolvedScope;
p.trapEffectMethod = _modelProv.modelType === "logistic" ? "confidence_model_feature" : "informational_only_for_fallback";
});
}
{
finalPicksForDisplay.forEach(p => {
if (!p || p.pick === "NO PLAY") return;
try {
const _store = typeof window !== "undefined" ? window.__BB_CONFIDENCE_SERVING : null;
const _served = _store && _store[String(p.marketKey || "ft").trim().toLowerCase()];
if (_served && bbStrictFinite(_served.winProbability)) {
p.winProbability = Number(_served.winProbability);
const _servedPush = bbStrictFinite(_served.pushProbability) ? Number(_served.pushProbability) : bbStrictFinite(p.pushProbability) ? Number(p.pushProbability) : null;
p.pushProbability = Math.min(Math.max(0, _servedPush), Math.max(0, 1 - p.winProbability));
p.lossProbability = Math.max(0, 1 - p.winProbability - p.pushProbability);
p.decisiveWinProbability = bbStrictFinite(_served.decisiveWinProbability) ? Math.min(1, Math.max(0, Number(_served.decisiveWinProbability))) : bbConditionalWinProbability(p.winProbability, p.pushProbability);
p.confidenceTrace = _served.confidenceTrace ? {
..._served.confidenceTrace
} : null;
if (p.confidenceTrace) p.confidenceTrace.finalWinProbability = p.winProbability;
if (_served.modelType) p.modelType = _served.modelType;
if (p.confidenceTrace && p.modelType) p.confidenceTrace.modelType = p.modelType;
if (_served.modelScope) p.modelScope = _served.modelScope;
if (bbStrictFinite(_served.fittedN)) p.fittedN = Number(_served.fittedN);
} else if (String(p.marketKey || "").toLowerCase() === "w_ou") {
} else {
const _edgeForCanonicalProb = Number(p.edge);
const _sideForCanonicalProb = typeof getPickSideFromText === "function" ? getPickSideFromText(p.pick) : "";
const _selectedEdgeForCanonicalProb = selectedSideEdgeForProbability(_edgeForCanonicalProb, _sideForCanonicalProb);
const _outcomeForCanonicalProb = Number.isFinite(_selectedEdgeForCanonicalProb) ? bbSignalOutcomeProbabilities(_selectedEdgeForCanonicalProb, p.league || league, p.marketKey, p.line, _sideForCanonicalProb) : null;
if (_outcomeForCanonicalProb && Number.isFinite(_outcomeForCanonicalProb.win)) {
p.winProbability = Number(_outcomeForCanonicalProb.win);
p.pushProbability = Number(_outcomeForCanonicalProb.push) || 0;
p.lossProbability = Number(_outcomeForCanonicalProb.loss);
p.probabilitySource = _outcomeForCanonicalProb.source;
p.probabilityFittedN = Number(_outcomeForCanonicalProb.fittedN) || 0;
p.probabilityModel = "bbSignalProbability";
p.modelType = "bb_signal_probability";
} else {
p.winProbability = NaN;
forcePickNoPlayWithNote(p, "probability unavailable");
}
}
} catch (_serveSync) {
p.winProbability = NaN;
forcePickNoPlayWithNote(p, "probability unavailable (confidence sync error)");
}
});
}
{
finalPicksForDisplay.forEach(p => {
const _isMarginMarketForWinProb = false;
const _hasUsableScaleForWinProb = _isMarginMarketForWinProb ? bbStrictFinite(p.marginEdgePoints) : bbStrictFinite(p.line) && p.line > 0;
if (p.pick !== "NO PLAY" && bbStrictFinite(p.proj) && _hasUsableScaleForWinProb) {
let _servedWinProb = bbStrictFinite(p.winProbability) ? Number(p.winProbability) : Number(p.confidenceTrace?.finalWinProbability);
if (!(_servedWinProb >= 0 && _servedWinProb <= 1)) {
p.winProbability = NaN;
forcePickNoPlayWithNote(p, Number.isFinite(_servedWinProb) ? "probability out of range" : "probability unavailable");
return;
}
p.winProbability = _servedWinProb;
p.pushProbability = bbStrictFinite(p.pushProbability) ? Math.min(Math.max(0, Number(p.pushProbability)), Math.max(0, 1 - _servedWinProb)) : 0;
p.lossProbability = Math.max(0, 1 - _servedWinProb - p.pushProbability);
p.decisiveWinProbability = bbConditionalWinProbability(p.winProbability, p.pushProbability);
if (!p.confidenceTrace || typeof p.confidenceTrace !== "object") p.confidenceTrace = {};
p.confidenceTrace.finalWinProbability = _servedWinProb;
if (typeof resolveConfidenceGradeFromWinProbability === "function") {
const _syncedGrade = resolveConfidenceGradeFromWinProbability(bbConditionalWinProbability(_servedWinProb, p.pushProbability), p.league || league, p.marketKey, p);
bbSetFinalConfidenceGrade(p, _syncedGrade && /^[ABC]$/.test(String(_syncedGrade)) ? _syncedGrade : null);
} else {
bbSetFinalConfidenceGrade(p, null);
}
}
});
}
const _unifiedSimulationForRun = window.__bbUnifiedMarketSimulation || null;
