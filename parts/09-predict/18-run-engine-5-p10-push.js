/* PART of index.html. Inside bbRunEngineImpl, piece 5 of 14. */
const q1TeamAQ = _q1TeamMarket("q1_team_a", finalLines.q1aLine, "A");
const q1TeamBQ = _q1TeamMarket("q1_team_b", finalLines.q1bLine, "B");
if (q1TeamAQ.reason) _liveNoPlayReasons.q1_team_a = q1TeamAQ.reason;
if (q1TeamBQ.reason) _liveNoPlayReasons.q1_team_b = q1TeamBQ.reason;
await bbRunYieldToBrowser(table, "Running the unified market simulation…", _bbRunId);
if (_bbRunAbandoned()) return;
let _simHandicapLine = NaN;
const _rawSimHandicapLine = finalLines.hcpLine;
_simHandicapLine = bbStrictFinite(_rawSimHandicapLine) ? Number(_rawSimHandicapLine) : NaN;
const _simPeriodCount = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(league)) : 0;
const _simFixtureId = fixtureMeta && (fixtureMeta.eventId || fixtureMeta.id) ? String(fixtureMeta.eventId || fixtureMeta.id) : "";
const _p10PreSimCandidates = [];
const _p10CandidateByKey = Object.create(null);
const _p10BaseVersion = function() {
try {
return String(typeof getCurrentPipelineCompatId === "function" ? getCurrentPipelineCompatId() : "").trim();
} catch (_e) {
return "";
}
}();
const _p10OTMargin = Number(ftCalc.projAFT) - Number(ftCalc.projBFT);
const _p10RegMinutes = typeof getLeagueRegulationMinutes === "function" ? Number(getLeagueRegulationMinutes(league)) : NaN;
const _p10OTFormatKnown = _p10RegMinutes === 40 || _p10RegMinutes === 48;
const _p10OTTeamA = _p10OTFormatKnown && typeof bbOtAllowance === "function" ? Number(bbOtAllowance(league, "team_a", _p10OTMargin)) || 0 : 0;
const _p10OTTeamB = _p10OTFormatKnown && typeof bbOtAllowance === "function" ? Number(bbOtAllowance(league, "team_b", _p10OTMargin)) || 0 : 0;
const _p10Push = (mk, proj, line, isMargin) => {
if (!marketAllowedForLeague(mk) || !bbStrictFinite(proj) || !isMargin && Number(proj) < 0) return null;
const o = {
marketKey: mk,
league: league,
modelVersion: _p10BaseVersion,
configFingerprint: typeof getLiveConfigFingerprint === "function" ? String(getLiveConfigFingerprint(league, mk) || "") : "",
proj: Number(proj),
projection: Number(proj),
bbP10RawProjection: Number(proj),
pick: "NO PLAY"
};
if (isMargin) o.marginProjection = Number(proj);
if (bbStrictFinite(line)) {
o.line = Number(line);
o.edge = Number(proj) + (isMargin ? Number(line) : -Number(line));
}
_p10CandidateByKey[mk] = o;
_p10PreSimCandidates.push(o);
return o;
};
if (_p10OTFormatKnown) {
_p10Push("ft", Number(ftCalc.projAFT) + Number(ftCalc.projBFT) + _p10OTTeamA + _p10OTTeamB, finalLines.ftLine, false);
_p10Push("team_a", Number(ftCalc.projAFT) + _p10OTTeamA, finalLines.aLine, false);
_p10Push("team_b", Number(ftCalc.projBFT) + _p10OTTeamB, finalLines.bLine, false);
}
_p10Push("h1", h1Calc && h1Calc.h1Proj, finalLines.h1Line, false);
_p10Push("h2", h2Calc && h2Calc.ok ? h2Calc.total : NaN, finalLines.h2Line, false);
_p10Push("h1_team_a", h1Calc && h1Calc.projA1H, finalLines.h1aLine, false);
_p10Push("h1_team_b", h1Calc && h1Calc.projB1H, finalLines.h1bLine, false);
[ "q1", "q2", "q3", "q4", "hq", "lq" ].forEach(_mk => _p10Push(_mk, qxRes && qxRes[_mk] && bbStrictFinite(qxRes[_mk].mean) ? Number(qxRes[_mk].mean) : NaN, finalLines[_mk + "Line"], false));
_p10Push("q1_team_a", q1TeamAQ && q1TeamAQ.model ? q1TeamAQ.proj : NaN, finalLines.q1aLine, false);
_p10Push("q1_team_b", q1TeamBQ && q1TeamBQ.model ? q1TeamBQ.proj : NaN, finalLines.q1bLine, false);
const _p10MarginBase = Number(ftCalc.projAFT) - Number(ftCalc.projBFT) + (_p10OTTeamA - _p10OTTeamB);
if (_p10OTFormatKnown) {
_p10Push("winner", _p10MarginBase, NaN, true);
_p10Push("handicap", _p10MarginBase, _simHandicapLine, true);
}
try {
const _advFt = ftCalc && ftCalc.advancedStatsChallengerFT, _advH1 = h1Calc && h1Calc.advancedStats1HMeta && h1Calc.advancedStats1HMeta.challengerProjection;
const _setAdv = (mk, v) => { const o = _p10CandidateByKey[mk]; if (o && bbStrictFinite(v) && Number(v) > 0) o.bbAdvProjection = Math.round(Number(v) * 1000) / 1000; };
if (_p10OTFormatKnown && _advFt && bbStrictFinite(_advFt.projA) && bbStrictFinite(_advFt.projB)) {
_setAdv("ft", Number(_advFt.projA) + Number(_advFt.projB) + _p10OTTeamA + _p10OTTeamB);
_setAdv("team_a", Number(_advFt.projA) + _p10OTTeamA);
_setAdv("team_b", Number(_advFt.projB) + _p10OTTeamB);
}
if (!(_advFt && bbStrictFinite(_advFt.projA)) && _p10CandidateByKey.ft && ftCalc && ftCalc.advancedStatsReason) _p10CandidateByKey.ft.bbAdvWhy = String(ftCalc.advancedStatsReason).slice(0, 600);
if (_advH1 && bbStrictFinite(_advH1.teamA) && bbStrictFinite(_advH1.teamB)) {
_setAdv("h1", Number(_advH1.teamA) + Number(_advH1.teamB));
_setAdv("h1_team_a", Number(_advH1.teamA));
_setAdv("h1_team_b", Number(_advH1.teamB));
}
} catch (_advErr) {}
const _p10PreSimMeta = fixtureMeta || (AppState.context && AppState.context.data && AppState.context.data.fixtureMeta || {});
window.__bbP10PreSimulationApplied = Object.create(null);
/* Design: The game's own inputs are kept, so the learner can work out the same numbers again. */
const _runForm = window.__bbEvRunForm = window.BBEvidence.formOfRun(ftCalc, h1Calc, h2Calc && h2Calc.ok ? h2Calc : null);
try {
if (_p10PreSimCandidates.length && window.bbEvPromotions && typeof window.bbEvPromotions.preSim === "function") window.bbEvPromotions.preSim(_p10PreSimCandidates, league, _p10PreSimMeta);
} catch (_evPreErr) {
engineDebug("Evidence promotion pre-simulation unavailable", {
error: String(_evPreErr && _evPreErr.message || _evPreErr)
});
}
const _p10OnlyDelta = mk => {
const v = _p10CandidateByKey[mk];
return v && bbStrictFinite(v.bbP10Correction) ? Number(v.bbP10Correction) : 0;
};
