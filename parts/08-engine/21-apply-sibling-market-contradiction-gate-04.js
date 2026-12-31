/* PART of index.html. */
function bbRecentFormEvidence(sample, line, side, windowN, minValidOverride) {
const P = BB_PROTECTED_EDGE_POLICY.recentForm;
if (side !== "OVER" && side !== "UNDER") return { side: side, line: Number(line), n: 0, support: 0, push: 0, against: 0, share: NaN, required: P.minShare, minValid: 0, status: "INSUFFICIENT" };
const L = Number(line);
const win = Number.isFinite(windowN) && windowN > 0 ? windowN : P.window;
const vals = [];
if (Array.isArray(sample)) for (const x of sample) {
if (!bbStrictFinite(x)) continue;
const v = Number(x);
if (v >= 0) vals.push(v);
if (vals.length >= win) break;
}
let support = 0, push = 0, against = 0;
vals.forEach(v => {
if (v === L) push++; else if (side === "OVER" === v > L) support++; else against++;
});
const n = vals.length;
const decided = n - push, share = decided ? support / decided : NaN;
let status = "INSUFFICIENT";
const _mv = Number.isFinite(minValidOverride) && minValidOverride > 0 ? minValidOverride : P.minValid;
if (Number.isFinite(L) && L > 0 && decided >= _mv) status = share + 1e-9 >= P.minShare ? "PASS" : "FAIL";
return {
side: side,
line: L,
n: n,
support: support,
push: push,
against: against,
share: share,
required: P.minShare,
minValid: _mv,
status: status
};
}
