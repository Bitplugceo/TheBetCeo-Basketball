/* PART of index.html. */
function _bbResolveTrackedPickCore(localPick, serverPick, ready) {
const A = ready === true ? localPick : ensureTrackedPickKeys(localPick || {});
const B = ready === true ? serverPick : ensureTrackedPickKeys(serverPick || {});
const mA = bbTrackedManualState(A), mB = bbTrackedManualState(B);
/* Design: a result that came after the pick was set back to open wins over the open copy. */
const settledAfter = (m, other) => m.kind === "reopen" && !!bbTrackedResultOf(other) && (safeParseDate(other.manualReopenedAt) || 0) >= m.ts && (safeParseDate(other.settledAt) || 0) > m.ts;
if (settledAfter(mA, B)) return B;
if (settledAfter(mB, A)) return A;
const undone = (m, other) => m.kind === "settle" && !!bbTrackedResultOf(other) && (safeParseDate(other.manualReopenedAt) || 0) > m.ts;
if (undone(mA, B)) return B;
if (undone(mB, A)) return A;
if (mA.ts || mB.ts) {
if (mA.ts > mB.ts) return A;
if (mB.ts > mA.ts) return B;
if (mA.kind === "reopen" && mB.kind !== "reopen") return A;
if (mB.kind === "reopen" && mA.kind !== "reopen") return B;
}
const rA = bbTrackedResultOf(A), rB = bbTrackedResultOf(B);
const cA = bbTrackedConflictOf(A), cB = bbTrackedConflictOf(B);
if (cA || cB) {
if (cA && cB) {
const cmp = bbCompareEvidenceArrays(cA.evidence || [], cB.evidence || []);
if (cmp > 0) return A;
if (cmp < 0) return B;
return bbTrackedMakeConflict(A, B, [].concat(cA.results, cB.results), cA.reason === cB.reason ? cA.reason : "equal_evidence", cA.evidence);
}
const C = cA ? A : B, other = cA ? B : A, cc = cA || cB, ro = cA ? rB : rA;
if (!ro) return C;
const cmp = bbCompareEvidenceArrays(bbTrackedEvidence(other), cc.evidence || []);
if (cmp > 0 && cc.reason !== "fixture_identity_mismatch") return other;
if (cmp > 0 && !bbTrackedFixtureConflict(C, other)) return other;
if (cmp < 0) return C;
return bbTrackedMakeConflict(C, other, cc.results.concat([ ro ]), cc.reason, cc.evidence);
}
if (rA && !rB) return A;
if (rB && !rA) return B;
const eA = bbTrackedEvidence(A), eB = bbTrackedEvidence(B);
const cmp = bbCompareEvidenceArrays(eA, eB);
if (!rA && !rB) return cmp > 0 ? A : cmp < 0 ? B : bbTrackedPickBase(A, B);
if (rA !== rB) {
if (bbTrackedFixtureConflict(A, B)) return bbTrackedMakeConflict(A, B, [ rA, rB ], "fixture_identity_mismatch", eA.length >= eB.length && cmp >= 0 ? eA : eB);
if (cmp > 0) return A;
if (cmp < 0) return B;
return bbTrackedMakeConflict(A, B, [ rA, rB ], "equal_evidence", eA);
}
if (cmp > 0) return A;
if (cmp < 0) return B;
return bbTrackedPickBase(A, B);
}
function bbTrackerStateCanonStamp(state) {
const parts = [];
[].concat(Array.isArray(state && state.activePicks) ? state.activePicks : [], Array.isArray(state && state.archivedPicks) ? state.archivedPicks : []).forEach(function(p) {
const q = ensureTrackedPickKeys(p || {});
parts.push((makeTrackerActiveMergeKey(q) || makeTrackedSignature(q)) + ":" + String(q.resultStatus || "pending").toLowerCase() + ":" + String(q.settledAt || "") + ":" + String(q.manualSettledAt || "") + ":" + String(q.manualReopenedAt || ""));
});
parts.sort();
return bbTrackerHash53(parts.join("|")) + ":" + parts.length;
}
let g_trackerDerivedState = defaultTrackerDerivedState();
let g_bbDerivedStale = false;
function makeDerivedBucket(label = "") {
const bucket = {
label: label,
picks: 0,
pending: 0,
settled: 0,
wins: 0,
losses: 0,
pushes: 0,
decisive: 0,
netWins: 0,
rawWinRate: null,
stabilizedWinRate: null,
reliabilityScore: 0,
reliabilityTier: "none",
signalStrength: null,
signalDirection: "neutral",
isActionable: false,
winRate: null
};
Object.defineProperty(bucket, "_eventOutcomeMap", {
value: new Map,
writable: true,
configurable: true,
enumerable: false
});
return bucket;
}
