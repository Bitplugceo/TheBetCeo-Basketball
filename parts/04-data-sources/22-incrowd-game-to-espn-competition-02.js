/* PART of index.html. */
function bbRegCore(side, full, eventOvertime) {
const F = Number(full);
const q = side && (side.quarters || side.partials) || null;
if (!q) {
window.__bbRegFallbackCount++;
return {
v: NaN,
ok: false,
reason: "missing_regulation_periods"
};
}
const n = v => v == null || String(v).trim() === "" ? NaN : Number(v);
const periods = Number(side && side.regPeriods) === 2 ? 2 : 4;
const v = periods === 2 ? [ n(q.q1 ?? q.partials1), n(q.q2 ?? q.partials2) ] : [ n(q.q1 ?? q.partials1), n(q.q2 ?? q.partials2), n(q.q3 ?? q.partials3), n(q.q4 ?? q.partials4) ];
if (!v.every(x => Number.isInteger(x) && x >= 0)) {
window.__bbRegFallbackCount++;
return {
v: NaN,
ok: false,
reason: "incomplete_regulation_periods"
};
}
const r = v.reduce((a, b) => a + b, 0);
if (!(r > 0) || !Number.isInteger(F) || !(F > 0)) {
window.__bbRegFallbackCount++;
return {
v: NaN,
ok: false,
reason: "missing_or_invalid_final_score"
};
}
const gap = F - r;
if (gap < 0) {
window.__bbRegImplausibleCount++;
return {
v: NaN,
ok: false,
reason: "regulation_periods_exceed_final"
};
}
const otValues = [];
let hole = false, torn = false;
for (let i = 1; i <= 8 - periods; i++) {
const raw = q["ot" + i] ?? q["extraPeriod" + i] ?? q["partials" + (periods + i)];
if (raw == null || String(raw).trim() === "") { hole = true; continue; }
if (hole) torn = true;
const value = n(raw);
if (!Number.isInteger(value) || value < 0) {
window.__bbRegImplausibleCount++;
return {
v: NaN,
ok: false,
reason: "invalid_overtime_period"
};
}
otValues.push(value);
}
if (torn || otValues.length && Math.abs(otValues.reduce((a, b) => a + b, 0) - gap) >= .5) {
window.__bbRegImplausibleCount++;
return {
v: NaN,
ok: false,
reason: "overtime_periods_do_not_reconcile"
};
}
const explicitOT = eventOvertime === true || side && side.overtime === true;
if (gap > 0 && !otValues.length && (!explicitOT || gap > 60)) {
window.__bbRegImplausibleCount++;
return {
v: NaN,
ok: false,
reason: "unexplained_score_gap_without_verified_overtime"
};
}
return {
v: r,
ok: true,
overtime: gap > 0 || explicitOT,
reason: "verified_regulation_periods"
};
}
function bbH2HRegScore(side, full, eventOvertime) {
const r = bbRegCore(side, full, eventOvertime);
return r.ok ? {
v: r.v,
verified: true,
overtime: r.overtime === true
} : {
v: NaN,
verified: false,
conflict: true,
reason: r.reason || "unverified_regulation_score"
};
}
/* the points of one period: a whole number, never below zero; anything else says nothing */
function bbPeriodPoints(v) { const n = typeof v === "number" || typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; return Number.isSafeInteger(n) && n >= 0 ? n : NaN; }
