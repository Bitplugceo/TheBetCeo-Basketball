/* PART of index.html. */
function applyBBMarketGate(picks, rawMarketInputs, league, parsed) {
if (!Array.isArray(picks)) return picks;
picks.forEach(p => {
try {
if (!p || !p.marketKey || p.pick === "NO PLAY" || (p.pick === "—" || p.pick === "NaN")) return;
const originalCandidatePick = p.pick;
if (bbLast5ApplyGate(p, rawMarketInputs)) {
if (p.pick === "NO PLAY" || p.noPlay === true) {
p.blockedPick = p.blockedPick || originalCandidatePick;
p.marketIntegrityExpected = true;
p.marketIntegrity = {
status: "BLOCK",
side: String(originalCandidatePick || "").toUpperCase().startsWith("UNDER") ? "UNDER" : String(originalCandidatePick || "").toUpperCase().startsWith("OVER") ? "OVER" : "QUALIFICATION",
signals: [ {
id: "QUALIFICATION",
level: "BLOCK",
note: String(p.noPlayReason || p.whyPick || "Mandatory qualification gate blocked this candidate.")
} ],
baitAligned: false
};
}
return;
}
 /* also a pick that was checked before */
const mk = String(p.marketKey).toLowerCase();
p.marketIntegrityExpected = true;
const _volCapRaw = getParam("maxVolRatioOver", league, mk);
const _volCap = bbStrictFinite(_volCapRaw) ? Number(_volCapRaw) : 1.5;
const VOL_CAP = {
OVER: _volCap,
UNDER: _volCap
};
const txt = String(p.pick || "").toUpperCase();
const side = txt.startsWith("UNDER") ? "UNDER" : txt.startsWith("OVER") ? "OVER" : "";
if (!side) {
if (mk === "winner" || mk === "handicap") {
const _mktLabel = mk === "winner" ? "winner" : "handicap";
const wsig = [];
if (!bbStrictFinite(p.volatility) || !bbStrictFinite(p.volLimit) || Number(p.volLimit) <= 0) {
wsig.push({
id: "VOL",
level: "INFO",
note: _mktLabel + " volatility unavailable; missing values were not coerced to zero"
});
} else {
const wvr = Number(p.volatility) / Number(p.volLimit);
const wcap = Number(getParam("maxVolRatioOver", league, mk)) || 1.5;
if (bbStrictFinite(wvr) && wvr > wcap) wsig.push({
id: "VOL",
level: "BLOCK",
note: _mktLabel + " volatility ratio " + wvr.toFixed(2) + " > cap " + wcap
});
}
const wstatus = wsig.some(x => x.level === "BLOCK") ? "BLOCK" : "CLEAR";
p.marketIntegrity = {
status: wstatus,
side: mk.toUpperCase(),
signals: wsig,
baitAligned: false
};
if (wstatus === "BLOCK") {
const _why = mk.toUpperCase() + " VOL BLOCK: " + wsig.filter(x => x.level === "BLOCK").map(x => x.note).join("; ");
let _mi = null;
try { _mi = typeof bbLast5EvaluateMargin === "function" ? bbLast5EvaluateMargin(p, mk) : null; } catch (_miErr) {}
p.blockedPick = p.pick;
forcePickNoPlayWithNote(p, _why);
try {
const _team = _mi && _mi.info && _mi.info.pickTeam, _side = _team && typeof bbLast5ShadowMarginSide === "function" ? bbLast5ShadowMarginSide(_team) : "";
const _line = _team ? (_team === "A" ? 1 : -1) * Number(_mi.info.line || 0) : NaN;
if (_side && bbStrictFinite(_line) && typeof bbShadowLog === "function") bbShadowLog({
ts: Date.now(),
eventId: (typeof getCurrentFixtureMeta === "function" ? (getCurrentFixtureMeta() || {}).eventId : null) || null,
league: league,
marketKey: mk,
side: _side,
line: _line,
proj: p.proj,
reason: _why,
roleA: (typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "") || "",
pickTeam: _team,
marketIntegrity: p.marketIntegrity || null,
noPlayReason: p.noPlayReason || _why
});
} catch (_shadowVolErr) {}
}
}
return;
}
const L = Number(p.line);
const sig = [];
let blocks = 0;
let warns = 0;
let baitAligned = false;
const add = (id, level, note) => {
sig.push({
id: id,
level: level,
note: note
});
if (level === "BLOCK") blocks++; else if (level === "WARN") warns++;
};
if (!bbStrictFinite(p.volatility) || !bbStrictFinite(p.volLimit) || Number(p.volLimit) <= 0) {
add("VOL", "BLOCK", "missing/invalid volatility data for line-based market");
} else {
const vr = Number(p.volatility) / Number(p.volLimit);
if (bbStrictFinite(vr) && vr > VOL_CAP[side]) add("VOL", "BLOCK", "volatility ratio " + vr.toFixed(2) + " > cap " + VOL_CAP[side]);
}
const _smp = bbTrapSample(mk, parsed);
const S = bbSampleStats(_smp);
if (!_smp || S.n === 0) {
add("T8", "INFO", "no historical trap sample available; no direction-specific veto applied");
} else if (S.n < 5) {
add("T8", "INFO", "thin historical trap sample n=" + S.n + "; diagnostic only");
} else if (Number.isFinite(L) && L > 0) {
const win = side === "UNDER" ? S.share(x => x < L ? 1 : x === L ? .5 : 0) : S.share(x => x > L ? 1 : x === L ? .5 : 0);
if (side === "UNDER" && S.min >= L) add("T1", "BLOCK", "team never scored below " + L + " in sample");
if (side === "OVER" && S.max <= L) add("T1", "BLOCK", "team never scored above " + L + " in sample");
const bk = [ .45, .55 ];
if (win < bk[0]) add("T2", "BLOCK", side + " hit-rate " + (win * 100).toFixed(0) + "% at line " + L); else if (win < bk[1]) add("T2", "WARN", side + " hit-rate " + (win * 100).toFixed(0) + "% at line " + L);
const meta = typeof parseMarketRangeMeta === "function" ? parseMarketRangeMeta((rawMarketInputs || {})[p.marketKey] || "") : null;
const t3 = bbT3Bounds(meta && meta.isRange ? null : meta, L); /* a range is judged at its middle, like any line */
if (t3) {
const pBelowLow = S.share(x => x < t3.low ? 1 : 0), pAboveHigh = S.share(x => x > t3.high ? 1 : 0);
const pAboveMid = S.share(x => x > L ? 1 : 0), pBelowMid = 1 - pAboveMid;
const underBait = pBelowLow <= .1 && pAboveMid >= .7;
const overBait = pAboveHigh <= .1 && pBelowMid >= .7;
const t3Label = t3.isRange ? "range " + t3.low + "-" + t3.high : "line " + t3.low;
if (underBait && side === "UNDER") add("T3", "BLOCK", t3Label + " looks like Under bait (team rarely < " + t3.low + ")");
if (overBait && side === "OVER") add("T3", "BLOCK", t3Label + " looks like Over bait (team rarely > " + t3.high + ")");
if (underBait && side === "OVER" || overBait && side === "UNDER") baitAligned = true;
}
const adverse = (side === "UNDER" ? S.med - Number(p.proj) : Number(p.proj) - S.med) / S.sd;
if (Number.isFinite(adverse)) {
if (adverse >= 1.5) add("T4", "BLOCK", "projection disagrees with history by " + adverse.toFixed(1) + " SD"); else if (adverse >= 1) add("T4", "WARN", "projection disagrees with history by " + adverse.toFixed(1) + " SD");
}
}
{
const _RFP = BB_PROTECTED_EDGE_POLICY.recentForm;
const _isTeamMk = /^(team_a|team_b|h1_team_a|h1_team_b)$/.test(mk);
const _isCombinedMk = /^(ft|h1|h2|q[1-4]|hq|lq)$/.test(mk);
let _rfSample = _smp, _rfWin = _isTeamMk ? _RFP.window : _RFP.windowCombined, _rfMin = _isTeamMk ? _RFP.minValidTeam : undefined;
if (_isCombinedMk && _smp && _smp.__bbPerTeam && Array.isArray(_smp.__bbPerTeam.A) && Array.isArray(_smp.__bbPerTeam.B)) {
const firstA = Array.from(_smp.__bbPerTeam.A).slice(0, _RFP.window), dayA = (_smp.__bbPerTeam.A.__bbDayKeys || []).slice(0, _RFP.window), both = new Set(firstA.map((v, i) => dayA[i] ? dayA[i] + "|" + v : "").filter(Boolean)), dayB = _smp.__bbPerTeam.B.__bbDayKeys || [];
_rfSample = firstA.concat(Array.from(_smp.__bbPerTeam.B).slice(0, _RFP.window).filter((v, i) => !(dayB[i] && both.has(dayB[i] + "|" + v))));
_rfWin = _RFP.window * 2;
_rfMin = _RFP.minValidTeam * 2;
}
const _rf = bbRecentFormEvidence(_rfSample, L, side, _rfWin, _rfMin);
p.recentFormEvidence = _rf;
if (_isCombinedMk && _smp && _smp.__bbSampleAudit) {
} else if (_isCombinedMk && _smp && _smp.__bbPerTeam) {
}
const _rfTxt = _rf.support + "/" + _rf.n + " results " + (side === "OVER" ? "above " : "below ") + L + (_rf.push ? " (" + _rf.push + " push)" : "");
const _rfLbl = _isCombinedMk ? "recent form (Team A + Team B together) " : "recent form ";
if (_rf.status === "FAIL") sig.push({
id: "RF",
level: "INFO",
note: _rfLbl + _rfTxt + " is below historical support target; diagnostic only, no veto."
}); else if (_rf.status === "INSUFFICIENT") sig.push({
id: "RF",
level: "INFO",
note: _rfLbl + "evidence insufficient (" + _rf.n + " valid result(s), target " + _rf.minValid + "); diagnostic only, no veto."
}); else sig.push({
id: "RF",
level: "INFO",
note: _rfLbl + _rfTxt
});
}
if (/^(ft|h1|h2|q[1-4]|hq|lq)$/.test(mk) && _smp && _smp.__bbPerTeam) {
[ "A", "B" ].forEach(tk => {
const _tev = bbRecentFormEvidence(_smp.__bbPerTeam[tk], L, side, BB_PROTECTED_EDGE_POLICY.recentForm.window, BB_PROTECTED_EDGE_POLICY.recentForm.minValidTeam);
p["recentForm" + tk] = _tev;
const _tt = "Team " + tk + " " + _tev.support + "/" + _tev.n + " " + (side === "OVER" ? "above " : "below ") + L;
if (_tev.status === "FAIL") sig.push({
id: "RF",
level: "INFO",
note: _tt + " below support target; diagnostic only, no veto."
}); else if (_tev.status === "INSUFFICIENT") sig.push({
id: "RF",
level: "INFO",
note: "Team " + tk + " has only " + _tev.n + " valid game(s); target " + _tev.minValid + "; diagnostic only, no veto."
}); else sig.push({
id: "RF",
level: "INFO",
note: _tt
});
});
} else if (/^(ft|h1|h2|q[1-4]|hq|lq)$/.test(mk)) sig.push({
id: "RF",
level: "INFO",
note: "per-team recent-form evidence unavailable for " + side + "; diagnostic only, no veto."
});
{
const _h2h = bbH2HEvidence(mk, parsed, L, side, _smp && _smp.__bbH2H);
p.h2hEvidence = _h2h;
const _hTxt = _h2h.support + "/" + _h2h.n + " " + (side === "OVER" ? "above " : "below ") + L + (Number.isFinite(_h2h.avg) ? " (H2H avg " + _h2h.avg.toFixed(1) + (Number.isFinite(S.mean) ? " vs recent-form avg " + S.mean.toFixed(1) : "") + ")" : "");
if (_h2h.status === "CONFLICT") {
sig.push({
id: "H2H",
level: "INFO",
note: "H2H conflicts: " + _hTxt + " (supporting evidence only; grade is not capped)"
});
} else if (_h2h.status === "SUPPORT") sig.push({
id: "H2H",
level: "INFO",
note: "H2H supports: " + _hTxt
}); else sig.push({
id: "H2H",
level: "INFO",
note: "H2H " + _h2h.status.toLowerCase() + " (n=" + _h2h.n + "); no effect on eligibility"
});
}
try {
const _rm = typeof parseMarketRangeMeta === "function" ? parseMarketRangeMeta((rawMarketInputs || {})[p.marketKey] || "") : null;
if (_rm && _rm.isRange && bbStrictFinite(_rm.low) && bbStrictFinite(_rm.high)) {
sig.push({
id: "T5",
level: "INFO",
note: "range width " + (Number(_rm.high) - Number(_rm.low)).toFixed(1) + " points"
});
}
} catch (_t5) {}
try {
const _move = getLineMoveAgainstSide(league, mk, L, side);
if (_move?.available && _move.adverse) add("T7", "WARN", "line moved against this side from first-seen line (Δ " + Number(_move.delta).toFixed(2) + ")"); else if (_move?.available && Math.abs(Number(_move.delta || 0)) < .001) sig.push({
id: "T7",
level: "INFO",
note: "first-seen line (not verified market open)"
});
} catch (_t7) {}
if (side === "UNDER" && bbStrictFinite(p.preAdjustmentProj) && bbStrictFinite(p.line)) {
const preEdge = Number(p.preAdjustmentProj) - Number(p.line);
const requiredPreEdge = Number(computeEffectivePointThreshold(league, mk, -1, {}).effective);
if (preEdge >= 0 || Math.abs(preEdge) < requiredPreEdge) {
add("T10", "WARN", "Under depends on fatigue/intelligence adjustment; pre-adjustment edge " + preEdge.toFixed(2) + " vs " + requiredPreEdge.toFixed(2));
p.adjustmentDependence = {
detected: true,
preAdjustmentProjection: Number(p.preAdjustmentProj),
preAdjustmentEdge: Number(preEdge),
requiredEdge: Number(requiredPreEdge)
};
} else {
p.adjustmentDependence = {
detected: false,
preAdjustmentProjection: Number(p.preAdjustmentProj),
preAdjustmentEdge: Number(preEdge),
requiredEdge: Number(requiredPreEdge)
};
}
} else if (side === "UNDER") {
add("T10", "WARN", "adjustment dependence unverifiable (no pre-adjustment projection for " + mk + ")");
p.adjustmentDependence = {
detected: false,
unverifiable: true
};
}
const status = blocks > 0 || warns >= 2 ? "BLOCK" : warns ? "WARNING" : "CLEAR";
p.marketIntegrity = {
status: status,
side: side,
signals: sig,
baitAligned: baitAligned
};
if (status === "WARNING" && p.pick !== "NO PLAY") {
const _cetW = computeEffectivePointThreshold(league, mk, side === "UNDER" ? -1 : 1, {});
const baseThreshold = Number(_cetW.base);
const warningThreshold = Number(_cetW.effective) * 1.25;
if (bbStrictFinite(p.edge) && Math.abs(Number(p.edge)) < warningThreshold) {
p.integrityWarningNote = "Soft warning: edge " + Number(p.edge).toFixed(1) + " cleared " + baseThreshold.toFixed(1) + " but not the caution bar " + warningThreshold.toFixed(1) + ".";
if (p.isLock) p.isLock = false;
} else {
p.integrityWarningNote = "Integrity warning on this pick (grade is not capped).";
}
}
if (status === "BLOCK") {
const why = "TRAP BLOCK: " + sig.filter(x => x.level !== "INFO").map(x => "[" + x.level + "] " + x.note).join("; ");
p.blockedPick = p.pick;
forcePickNoPlayWithNote(p, why);
bbShadowLog({
ts: Date.now(),
eventId: (typeof getCurrentFixtureMeta === "function" ? (getCurrentFixtureMeta() || {}).eventId : null) || null,
league: league,
marketKey: mk,
side: side,
line: L,
proj: p.proj,
reason: why,
roleA: (typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "") || "",
marketIntegrity: p.marketIntegrity || null,
noPlayReason: p.noPlayReason || why
});
}
} catch (_ge) {
if (typeof engineDebug === "function") engineDebug("applyBBMarketGate failed", {
error: String(_ge && _ge.message || _ge)
});
try {
if (p && p.pick && p.pick !== "NO PLAY" && (p.pick !== "—" && p.pick !== "NaN")) {
const _t = String(p.pick).toUpperCase();
const _msg = "trap gate error: " + String(_ge && _ge.message || _ge);
p.marketIntegrity = {
status: "BLOCK",
side: _t.startsWith("UNDER") ? "UNDER" : _t.startsWith("OVER") ? "OVER" : _t,
signals: [ {
id: "GATE_ERROR",
level: "BLOCK",
note: _msg
} ],
baitAligned: false
};
p.blockedPick = p.pick;
forcePickNoPlayWithNote(p, "Market integrity check failed; pick blocked: " + _msg);
p.status = "NO PLAY";
p.noPlay = true;
p.lockRestricted = true;
p.isLock = false;
p.eligibility = false;
p.winProbability = null;
p.confidence = null;
p.confidenceGrade = null;
}
} catch (_ge2) {}
}
});
return picks;
}
function getRawMarketInputMap() {
return {
ft: document.getElementById("ftMarket")?.value || "",
h1: document.getElementById("h1Market")?.value || "",
h2: document.getElementById("h2Market")?.value || "",
h1_team_a: document.getElementById("h1TeamAMarket")?.value || "",
h1_team_b: document.getElementById("h1TeamBMarket")?.value || "",
q1_team_a: document.getElementById("teamAQ1Market")?.value || "",
q1_team_b: document.getElementById("teamBQ1Market")?.value || "",
team_a: document.getElementById("teamAMarket")?.value || "",
team_b: document.getElementById("teamBMarket")?.value || "",
hq: document.getElementById("hqMarket")?.value || "",
lq: document.getElementById("lqMarket")?.value || "",
q1: document.getElementById("q1Market")?.value || "",
q2: document.getElementById("q2Market")?.value || "",
q3: document.getElementById("q3Market")?.value || "",
q4: document.getElementById("q4Market")?.value || ""
};
}
