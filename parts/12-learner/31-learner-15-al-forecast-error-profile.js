/* PART of index.html. Inside installBBAutonomousLearner, piece 15 of 26. */
function bbALForecastFeatureValue(features, key) {
const f = features && typeof features === "object" ? features : {};
const fv = f.featureValues && typeof f.featureValues === "object" ? f.featureValues : {};
const d = f.diagnostics && typeof f.diagnostics === "object" ? f.diagnostics : {};
const advanced = d.advancedStats && typeof d.advancedStats === "object" ? d.advancedStats : {};
const pickNumeric = values => {
for (const v of values) {
const n = bbALNum(v);
if (n != null) return n;
}
return null;
};
if (key === "pace") return pickNumeric([ f.pace, fv.pace, d.pace, d.pacePer48, d.expectedPace, d.recentPacePer48 ]);
if (key === "net") {
const direct = pickNumeric([ f.net, fv.net, d.net, d.netRating ]);
if (direct != null) return direct;
const a = pickNumeric([ d.netA, advanced.netA ]), b = pickNumeric([ d.netB, advanced.netB ]);
return a != null && b != null ? (a + b) / 2 : null;
}
if (key === "ortg") {
const direct = pickNumeric([ f.ortg, f.offensiveRating, fv.ortg, fv.offensiveRating, d.ortg, d.offensiveRating, advanced.ortg ]);
if (direct != null) return direct;
const a = pickNumeric([ d.ortgA, d.teamAOrtg, advanced.ortgA ]), b = pickNumeric([ d.ortgB, d.teamBOrtg, advanced.ortgB ]);
return a != null && b != null ? (a + b) / 2 : null;
}
if (key === "drtg") {
const direct = pickNumeric([ f.drtg, f.defensiveRating, fv.drtg, fv.defensiveRating, d.drtg, d.defensiveRating, advanced.drtg ]);
if (direct != null) return direct;
const a = pickNumeric([ d.drtgA, d.teamADrtg, advanced.drtgA ]), b = pickNumeric([ d.drtgB, d.teamBDrtg, advanced.drtgB ]);
return a != null && b != null ? (a + b) / 2 : null;
}
return null;
}
function bbALForecastFeatureCorrelation(rows, key) {
const pairs = (Array.isArray(rows) ? rows : []).map(r => ({
x: bbALForecastFeatureValue(r && r.features, key),
y: bbALNum(r && r.error)
})).filter(p => p.x != null && p.y != null);
const n = pairs.length;
if (n < 8) return {
n: n,
correlation: null,
status: "INSUFFICIENT_VERIFIED_FEATURE_ROWS"
};
const mx = pairs.reduce((a, p) => a + p.x, 0) / n, my = pairs.reduce((a, p) => a + p.y, 0) / n;
let cov = 0, vx = 0, vy = 0;
pairs.forEach(p => {
const dx = p.x - mx, dy = p.y - my;
cov += dx * dy;
vx += dx * dx;
vy += dy * dy;
});
if (!(vx > 0 && vy > 0)) return {
n: n,
correlation: null,
status: "ZERO_VARIANCE"
};
return {
n: n,
correlation: cov / Math.sqrt(vx * vy),
status: "DESCRIPTIVE_ONLY_NOT_CAUSAL"
};
}
