/* PART of index.html. Inside bbRunEngineImpl, piece 10 of 14. */
if (_unifiedSimulationForRun && _unifiedSimulationForRun.ok === true) {
finalPicksForDisplay.forEach(p => {
try {
bbUnifiedSimSyncPickProjection(p, _unifiedSimulationForRun);
bbApplyUnifiedSimulationToPick(p, _unifiedSimulationForRun);
} catch (_simApplyErr) {
var _simErrMarket = String(p && p.marketKey || "").toLowerCase();
if (p && p.pick !== "NO PLAY" && [ "ft", "team_a", "team_b", "h1", "h2", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "hq", "lq", "q1_team_a", "q1_team_b", "handicap", "w_ou", "winner" ].indexOf(_simErrMarket) >= 0) {
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Unified simulation application failed for this market; no old probability fallback was used.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
}
if (typeof engineDebug === "function") engineDebug("unified simulation market handoff failed", {
market: p && p.marketKey,
error: _simApplyErr && _simApplyErr.message || String(_simApplyErr)
});
}
});
engineDebug("unified simulation market handoff", {
simulations: _unifiedSimulationForRun.simulations,
marketCount: finalPicksForDisplay.filter(function(p) {
return p && p.fullMarketSimulation;
}).length,
selectedCount: finalPicksForDisplay.filter(function(p) {
return p && p.pick !== "NO PLAY" && p.fullMarketSimulation;
}).length
});
} else {
finalPicksForDisplay.forEach(p => {
if (!p || p.pick === "NO PLAY") return;
var _mkSimFail = String(p.marketKey || "").toLowerCase();
if ([ "ft", "team_a", "team_b", "h1", "h2", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "hq", "lq", "q1_team_a", "q1_team_b", "handicap", "w_ou", "winner" ].indexOf(_mkSimFail) >= 0) {
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Unified full-market simulation unavailable: " + String(_unifiedSimulationForRun && _unifiedSimulationForRun.reason || "missing team projections") + ". No generic-probability fallback was used.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
}
});
engineDebug("unified simulation unavailable; selected supported markets blocked", {
reason: _unifiedSimulationForRun && _unifiedSimulationForRun.reason || "missing simulation"
});
}
{
finalPicksForDisplay.forEach(p => {
if (!p || String(p.marketKey || "").toLowerCase() !== "w_ou" || p.pick === "NO PLAY") return;
if (!bbStrictFinite(p.winProbability) || !bbStrictFinite(p.pushProbability) || !bbStrictFinite(p.lossProbability)) {
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Joint winner/total probability unavailable; independent-leg probability withheld.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
return;
}
delete p.winProbabilityRaw;
});
}
finalPicksForDisplay.forEach(p => {
if (!p || p.pick === "NO PLAY") return;
if (!/^[ABC]/.test(String(p.confidence || ""))) {
const _g2 = bbStrictFinite(p.winProbability) && typeof resolveConfidenceGradeFromWinProbability === "function" ? resolveConfidenceGradeFromWinProbability(bbConditionalWinProbability(Number(p.winProbability), p.pushProbability), p.league || league, p.marketKey, p) : null;
bbSetFinalConfidenceGrade(p, _g2 && /^[ABC]$/.test(String(_g2)) ? _g2 : null);
} else if (p.confidenceFinalized !== true) {
bbSetFinalConfidenceGrade(p, p.confidence);
}
});
try { bbApplyMainLines(finalPicksForDisplay, league); } catch (_mainE) { console.warn("main line:", _mainE); }
const safely = (name, check) => {
try { check(); } catch (broken) {
engineDebug("check of the picks failed: " + name, { error: String(broken && broken.message || broken) });
finalPicksForDisplay.forEach(p => { if (p && p.pick !== "NO PLAY") forcePickNoPlayWithNote(p, "the check \"" + name + "\" failed"); });
}
};
safely("markets", () => { applyBBMarketGate(finalPicksForDisplay, rawMarketInputs, league, typeof parsed !== "undefined" ? parsed : null); });
safely("last five", () => { bbApplyL5CompletenessGate(finalPicksForDisplay); });
safely("other markets", () => { applySiblingMarketContradictionGate(finalPicksForDisplay, rawMarketInputs); });
safely("team totals", () => { applyTeamMarginConsistencyGate(finalPicksForDisplay, rawMarketInputs); });
safely("integrity", () => { bbMergeT6IntoIntegrity(finalPicksForDisplay); });
const netADisplay = bbStrictFinite(netA) ? (netA >= 0 ? "+" : "") + netA.toFixed(1) : "NaN";
const netBDisplay = bbStrictFinite(netB) ? (netB >= 0 ? "+" : "") + netB.toFixed(1) : "NaN";
const netAColor = !bbStrictFinite(netA) ? "var(--muted)" : netA >= 0 ? "#3a9c35" : "#c91920";
const netBColor = !bbStrictFinite(netB) ? "var(--muted)" : netB >= 0 ? "#3a9c35" : "#c91920";
const _bbProjRows = finalPicksForDisplay.filter(p => p && p.marketKey), _bbProjCount = _bbProjRows.filter(p => bbStrictFinite(p.proj)).length, _bbFullModel = !!ftCalc.ftFullModel && _bbProjRows.length > 0 && _bbProjCount === _bbProjRows.length;
let dashHtml = `\n        <div style="background: #333; color: #ffd700; padding: 8px 10px; font-weight: 800; font-size: 11px; display: flex; justify-content: space-between; border-bottom: 1px solid var(--panel-border);">\n          <span>SYNDICATE INSIGHT (LEVEL 2)</span>\n          <span style="color: ${_bbFullModel ? "#4CAF50" : "#ffa500"}">${_bbFullModel ? "🟢 FULL MODEL" : "🟡 LIMITED DATA (" + _bbProjCount + " of " + _bbProjRows.length + " markets)"}</span>\n        </div>\n        <div style="display: grid; grid-template-columns: 1fr 1fr; padding: 12px; text-align: center; gap: 5px;">\n          <div><div style="font-size: 9px; color: var(--muted); margin-bottom: 3px; text-transform: uppercase;">Team A Recency-Weighted Point Differential</div><div style="font-size: 18px; font-weight: 900; color: ${netAColor}">${netADisplay}</div></div>\n          <div><div style="font-size: 9px; color: var(--muted); margin-bottom: 3px; text-transform: uppercase;">Team B Recency-Weighted Point Differential</div><div style="font-size: 18px; font-weight: 900; color: ${netBColor}">${netBDisplay}</div></div>\n        </div>`;
