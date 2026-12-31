/* PART of index.html. */
function stripOTFromScores(scoreA, scoreB, linesA, linesB, regulationPeriods, context = {}) {
const refuse = reason => ({
a: NaN,
b: NaN,
refused: true,
reason: String(reason || "regulation_score_unverified")
});
const rp = Number(regulationPeriods);
if (rp !== 2 && rp !== 4) return refuse("unknown_regulation_period_format");
const la = Array.isArray(linesA) ? linesA : [];
const lb = Array.isArray(linesB) ? linesB : [];
if (la.length < rp || lb.length < rp) return refuse("missing_regulation_period_scores");
const valuesA = la.map(v => readVal(v)), valuesB = lb.map(v => readVal(v));
if (!valuesA.every(v => bbStrictFinite(v) && Number(v) >= 0 && Number.isInteger(Number(v))) || !valuesB.every(v => bbStrictFinite(v) && Number(v) >= 0 && Number.isInteger(Number(v)))) return refuse("invalid_period_score");
const regA = valuesA.slice(0, rp).reduce((a, b) => a + Number(b), 0);
const regB = valuesB.slice(0, rp).reduce((a, b) => a + Number(b), 0);
const finalA = Number(scoreA), finalB = Number(scoreB);
if (!(regA > 0 && regB > 0) || !Number.isInteger(finalA) || !Number.isInteger(finalB) || finalA < regA || finalB < regB) return refuse("invalid_or_conflicting_final_score");
const extraA = valuesA.slice(rp).map(Number), extraB = valuesB.slice(rp).map(Number);
const gapA = finalA - regA, gapB = finalB - regB;
if (extraA.length !== extraB.length) return refuse("overtime_period_count_mismatch");
if (extraA.length) {
const extraSumA = extraA.reduce((a, b) => a + b, 0), extraSumB = extraB.reduce((a, b) => a + b, 0);
if (gapA + gapB <= 0 || Math.abs(extraSumA - gapA) >= .5 || Math.abs(extraSumB - gapB) >= .5) return refuse("overtime_periods_do_not_reconcile");
} else if (gapA !== 0 || gapB !== 0) {
return refuse("unexplained_score_gap_without_overtime_period_data");
}
if (regA === regB && !extraA.length) return refuse("tied_regulation_without_overtime");
return {
a: regA,
b: regB,
refused: false,
regulationOnly: true
};
}
