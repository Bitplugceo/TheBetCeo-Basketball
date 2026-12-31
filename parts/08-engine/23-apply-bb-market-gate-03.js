/* PART of index.html. */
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
