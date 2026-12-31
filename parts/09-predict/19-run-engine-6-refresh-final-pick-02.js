/* PART of index.html. Inside bbRunEngineImpl, piece 6 of 14. */
if (qxRes && qxRes.ok === true && _qxBaseSnapshot) {
let qxFinalRes = qxRes;
try {
if (marketAllowedForLeague("hq") || marketAllowedForLeague("lq") || marketAllowedForLeague("q1") || marketAllowedForLeague("q1_team_a") || marketAllowedForLeague("q1_team_b")) {
const _qxFinalBase = Object.assign({}, _qxBaseSnapshot, {
teamAProj: ftCalc.projAFT,
teamBProj: ftCalc.projBFT,
p1QuarterProjectionBundle: bbPaceAuditBuildQuarterProjectionBundle(league, AppState.context?.data || {}, ftCalc.projAFT, ftCalc.projBFT, "score_fallback")
});
qxFinalRes = bbQxModel(Object.assign({
ftProj: ftCalc.ftProj
}, _qxFinalBase));
}
} catch (_qxFinalErr) {
qxFinalRes = {
ok: false,
reason: "final quarter model error: " + String(_qxFinalErr && _qxFinalErr.message || _qxFinalErr)
};
}
if (!qxFinalRes || qxFinalRes.ok !== true) {
const _why = String(qxFinalRes && qxFinalRes.reason || "final quarter model unavailable");
[ [ "hq", hqQ ], [ "lq", lqQ ], [ "q1", qQ.q1 ], [ "q2", qQ.q2 ], [ "q3", qQ.q3 ], [ "q4", qQ.q4 ], [ "q1_team_a", q1TeamAQ ], [ "q1_team_b", q1TeamBQ ] ].forEach(([ k, r ]) => {
if (!r) return;
r.pick = "NO PLAY";
r.edge = NaN;
r.reason = _why;
_liveNoPlayReasons[k] = _why;
});
hqPick = lqPick = "NO PLAY";
hqEdge = lqEdge = NaN;
}
if (qxFinalRes && qxFinalRes.ok === true && qxFinalRes !== qxRes) {
qxRes = qxFinalRes;
hqQ = _qxRow("hq", finalLines.hqLine);
lqQ = _qxRow("lq", finalLines.lqLine);
[ "q1", "q2", "q3", "q4" ].forEach(k => {
qQ[k] = _qxRow(k, finalLines[k + "Line"]);
if (qQ[k].reason) _liveNoPlayReasons[k] = qQ[k].reason;
});
if (hqQ.reason) _liveNoPlayReasons.hq = hqQ.reason;
if (lqQ.reason) _liveNoPlayReasons.lq = lqQ.reason;
hqPick = hqQ.pick;
lqPick = lqQ.pick;
hqEdge = hqQ.edge;
lqEdge = lqQ.edge;
const _q1TeamA_final = _q1TeamMarket("q1_team_a", finalLines.q1aLine, "A");
const _q1TeamB_final = _q1TeamMarket("q1_team_b", finalLines.q1bLine, "B");
if (_q1TeamA_final && bbStrictFinite(_q1TeamA_final.proj)) {
Object.assign(q1TeamAQ, _q1TeamA_final);
q1TeamAQ.proj = Number(q1TeamAQ.proj) + Number(window.__bbP10QuarterTeamOutputDeltas && window.__bbP10QuarterTeamOutputDeltas.teamA[0] || 0);
q1TeamAQ.edge = bbStrictFinite(finalLines.q1aLine) ? q1TeamAQ.proj - Number(finalLines.q1aLine) : NaN;
q1TeamAQ.pick = bbStrictFinite(q1TeamAQ.edge) && Number(q1TeamAQ.vol) > 0 && !rangeBlocks("q1_team_a") ? getPickForLeague(q1TeamAQ.edge, finalLines.q1aLine, "q1_team_a", {
teamSc: q1TeamAQ.proj,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
}) : "NO PLAY";
if (q1TeamAQ.reason) _liveNoPlayReasons.q1_team_a = q1TeamAQ.reason;
}
if (_q1TeamB_final && bbStrictFinite(_q1TeamB_final.proj)) {
Object.assign(q1TeamBQ, _q1TeamB_final);
q1TeamBQ.proj = Number(q1TeamBQ.proj) + Number(window.__bbP10QuarterTeamOutputDeltas && window.__bbP10QuarterTeamOutputDeltas.teamB[0] || 0);
q1TeamBQ.edge = bbStrictFinite(finalLines.q1bLine) ? q1TeamBQ.proj - Number(finalLines.q1bLine) : NaN;
q1TeamBQ.pick = bbStrictFinite(q1TeamBQ.edge) && Number(q1TeamBQ.vol) > 0 && !rangeBlocks("q1_team_b") ? getPickForLeague(q1TeamBQ.edge, finalLines.q1bLine, "q1_team_b", {
teamSc: q1TeamBQ.proj,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
}) : "NO PLAY";
if (q1TeamBQ.reason) _liveNoPlayReasons.q1_team_b = q1TeamBQ.reason;
}
}
}
await bbRunYieldToBrowser(table, "Applying simulated probabilities and market gates…", _bbRunId);
if (_bbRunAbandoned()) return;
engineDebug("quarter extremes", {
ok: !!(qxRes && qxRes.ok),
reason: qxRes && qxRes.reason,
tier: qxRes && qxRes.tier,
meta: qxRes && qxRes.meta,
hq: {
line: finalLines.hqLine,
proj: hqQ.proj,
edge: hqQ.edge,
pick: hqQ.pick,
why: hqQ.reason
},
lq: {
line: finalLines.lqLine,
proj: lqQ.proj,
edge: lqQ.edge,
pick: lqQ.pick,
why: lqQ.reason
}
});
