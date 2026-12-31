/* PART of index.html. */
function bbPreAdjustmentPair(baseA, baseB, h2hWeight, avgH2HA, avgH2HB) {
const a = bbStrictFinite(baseA) ? Number(baseA) : NaN, b = bbStrictFinite(baseB) ? Number(baseB) : NaN;
if (!Number.isFinite(a) || !Number.isFinite(b)) return {
a: NaN,
b: NaN,
total: NaN
};
const hw = Number(h2hWeight);
const tilt = Number.isFinite(hw) && hw > 0 && hw <= 1;
const pa = tilt && bbStrictFinite(avgH2HA) && Number(avgH2HA) >= 0 ? a * (1 - hw) + Number(avgH2HA) * hw : a;
const pb = tilt && bbStrictFinite(avgH2HB) && Number(avgH2HB) >= 0 ? b * (1 - hw) + Number(avgH2HB) * hw : b;
return {
a: pa,
b: pb,
total: Number.isFinite(pa) && Number.isFinite(pb) ? pa + pb : NaN
};
}
function bbPreAdjustmentForMarket(mk, c) {
if (!c || typeof c !== "object") return null;
const key = String(mk || "").toLowerCase();
const f = v => bbStrictFinite(v) ? Number(v) : null;
switch (key) {
case "ft":
return f(c.preAdjustmentFtProj);
case "h1":
return f(c.preAdjustmentH1Proj);
case "team_a":
return f(c.preAdjustmentProjAFT);
case "team_b":
return f(c.preAdjustmentProjBFT);
case "h1_team_a":
return f(c.preAdjustmentProjA1H);
case "h1_team_b":
return f(c.preAdjustmentProjB1H);
default:
return null;
}
}
function bbH2HRampShare(n, league, marketKey) {
const m = Math.min(Math.floor(Number(n)), typeof BB_H2H_WINDOW === "number" ? BB_H2H_WINDOW : 5);
if (!Number.isFinite(m) || m < 2) return 0;
let k = 5;
try {
const raw = typeof getTunableParam === "function" ? getTunableParam("h2hReliabilityK", league, marketKey) : null;
const num = raw == null ? NaN : Number(raw);
if (bbStrictFinite(num)) k = Math.min(20, Math.max(2, num));
} catch (_eK) {}
return m / (m + k);
}
