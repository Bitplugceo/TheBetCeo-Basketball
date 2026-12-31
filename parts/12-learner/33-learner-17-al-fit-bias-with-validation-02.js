/* PART of index.html. Inside installBBAutonomousLearner, piece 17 of 26. */
function bbALBuildSampleFromPick(p, league, meta) {
const mk = String(p && p.marketKey || "").toLowerCase();
return {
marketKey: mk,
league: String(p && p.league || league || "unknown"),
competitionId: String(p && (p.competitionId || p.competitionID) || meta?.competitionId || ""),
teamAName: String(p && (p.teamAName || p.teamA || p.team_a) || meta?.teamAName || document.getElementById("teamAName")?.value || ""),
teamBName: String(p && (p.teamBName || p.teamB || p.team_b) || meta?.teamBName || document.getElementById("teamBName")?.value || ""),
roleA: function() {
try {
return typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "unknown";
} catch (_e) {
return "unknown";
}
}()
};
}
function bbALRecalcProbability(p, league) {
try {
const mk = String(p.marketKey || "").toLowerCase();
const side = typeof getPickSideFromText === "function" ? getPickSideFromText(p.pick) : "";
if (!side || !bbALNum(p.edge)) return;
const isMargin = [ "winner", "handicap" ].includes(mk);
let authLine = null;
if (!isMargin) {
const shown = bbALNum(p.displayLineUsed), decided = bbALNum(p.line);
if (shown != null && decided != null && Math.abs(shown - decided) > 1e-9) {
p.probabilityRecalcStatus = "REJECTED_LINE_MISMATCH";
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "LINE_MISMATCH — displayed line " + shown + " differs from decision line " + decided + "; probability not recalculated.");
return;
}
authLine = shown != null ? shown : decided;
}
const selectedEdge = typeof selectedSideEdgeForProbability === "function" ? selectedSideEdgeForProbability(Number(p.edge), side) : Number(p.edge);
const result = typeof bbSignalOutcomeProbabilities === "function" ? bbSignalOutcomeProbabilities(selectedEdge, p.league || league, mk, authLine, side) : null;
if (result && Number.isFinite(Number(result.win))) {
p.winProbability = Number(result.win);
p.pushProbability = Number(result.push) || 0;
p.lossProbability = Number(result.loss);
p.probabilitySource = result.source || "BBAL corrected projection recalibration";
const grade = typeof resolveConfidenceGradeFromWinProbability === "function" ? resolveConfidenceGradeFromWinProbability(bbConditionalWinProbability(p.winProbability, p.pushProbability), p.league || league, mk, p) : null;
bbSetFinalConfidenceGrade(p, grade && /^[ABC]$/.test(String(grade)) ? grade : null);
}
} catch (_e) {}
}
function bbALBuildPickForEdge(p, edge, roleA) {
const mk = String(p && p.marketKey || "").toLowerCase();
if (mk === "winner") {
if (roleA === "home") return edge >= 0 ? "HOME" : "AWAY";
if (roleA === "away") return edge >= 0 ? "AWAY" : "HOME";
return edge >= 0 ? "TEAM A" : "TEAM B";
}
if (mk === "handicap") {
const line = bbALNum(p && (p.displayLineUsed != null ? p.displayLineUsed : p.line));
if (line == null) return edge >= 0 ? "TEAM A" : "TEAM B";
return edge >= 0 ? "TEAM A " + (line > 0 ? "+" : "") + line : "TEAM B " + (line > 0 ? "-" : "+") + Math.abs(line);
}
return edge >= 0 ? "OVER" : "UNDER";
}
function bbALCanReviveNoPlay(p) {
const reason = bbALReason(p).toLowerCase();
const pick = String(p && (p.pick || p.displayPick || "NO PLAY")).toUpperCase();
const hardBlock = !!(p && (p.dataErrorSuspect || p.marketIntegrity?.status === "BLOCKED" || p.lockRestricted || p.gameVolatilityBlock));
if (hardBlock || pick === "NO PLAY" && !reason) return false;
if (/implausible|data error|integrity|contradiction|missing\/invalid|probability unavailable|not supported|unverified|insufficient data|sample|injur(?:y|ies)|volatility|blowout|feed|stale|safety|lock|disabled|not allowed|not eligible|unsupported|confidence|grade gate|price gate|line unavailable|period format/.test(reason)) return false;
return /edge|threshold|did not clear|below required|absolute margin|minimum edge/.test(reason);
}
/* Design: The brain veto only watches; it never removes a live pick. */
const BB_BRAIN_VETO_MODE = "SHADOW";
function bbBrShadowEvaluate(picks, league, meta) {
if (!Array.isArray(picks) || !picks.length) return;
const copies = picks.map(p => p && typeof p === "object" ? Object.assign({}, p) : p);
bbBrApply(copies, league, meta);
copies.forEach((c, i) => {
const p = picks[i];
if (!p || !c || typeof p !== "object") return;
if (c.bbBrainVeto) {
p.bbBrShadowVeto = String(c.bbBrainVeto);
p.bbBrShadowMode = BB_BRAIN_VETO_MODE;
} else {
delete p.bbBrShadowVeto;
delete p.bbBrShadowMode;
}
});
}
