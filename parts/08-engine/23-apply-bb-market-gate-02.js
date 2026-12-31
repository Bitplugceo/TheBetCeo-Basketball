/* PART of index.html. */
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
