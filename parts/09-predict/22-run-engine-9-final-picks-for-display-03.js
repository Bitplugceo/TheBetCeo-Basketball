/* PART of index.html. Inside bbRunEngineImpl, piece 9 of 14. */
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
/* SportyBet market check first: bbPricePass stamps sportyListed from the line stash
   (exact line offered on SportyBet) and NO PLAYs that market only; full-close after it. */
try{if(typeof bbPricePass==="function")bbPricePass(finalPicksForDisplay,league);}catch(e){console.warn("sporty market check:",e);}
try{if(window.BBFullClose)BBFullClose.apply(finalPicksForDisplay,Date.now());}catch(e){}
