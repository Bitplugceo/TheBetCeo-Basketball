/* PART of index.html. */
var ot = Number(bbOtAllowance(opts.league, "ft", Math.abs(Number(teamAProj) - Number(teamBProj)))) || 0;
var ftRef = Number(opts.ftLine) > 0 ? Number(opts.ftLine) - ot : lgMeanG;
var Gc = ftRef + kShr * (G - ftRef);
res.meta.sdG = sdG;
res.meta.k = kShr;
res.meta.ftRef = ftRef;
res.meta.Gcal = Gc;
var seed = bbQxSeedOf([ idA, idB, G.toFixed(2), lg.games.length ].join("|"));
var rng = bbQxRng(seed), N = BB_QX.sims;
var hqRaw = new Array(N), lqRaw = new Array(N), hqCal = new Array(N), lqCal = new Array(N);
var qRaw = [ new Array(N), new Array(N), new Array(N), new Array(N) ], qCal = [ new Array(N), new Array(N), new Array(N), new Array(N) ];
var gauss = function() {
var u = Math.max(1e-12, rng()), v = rng();
return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
for (var d = 0; d < N; d++) {
var z = zvecs[Math.floor(rng() * zvecs.length)], eps = gauss() * sdG;
var Gd = Math.max(60, G + eps), Gk = Math.max(60, Gc + eps);
var scR = Math.sqrt(Gd / lgMeanG), scC = Math.sqrt(Gk / lgMeanG);
var mxR = -1e9, mnR = 1e9, mxC = -1e9, mnC = 1e9, qr, qc;
for (i = 0; i < 4; i++) {
qr = Math.max(0, Math.round(Gd * shares[i] + z[i] * scR));
qc = Math.max(0, Math.round(Gk * shares[i] + z[i] * scC));
qRaw[i][d] = qr;
qCal[i][d] = qc;
if (qr > mxR) mxR = qr;
if (qr < mnR) mnR = qr;
if (qc > mxC) mxC = qc;
if (qc < mnC) mnC = qc;
}
hqRaw[d] = mxR;
lqRaw[d] = mnR;
hqCal[d] = mxC;
lqCal[d] = mnC;
}
/* Design: past meetings do not move the quarters. The simulation makes the final quarter numbers and does not know the meetings, so no quarter pick may say that they were used. */
res.meta.h2hBlend = {};
var hl = bbStrictFinite(opts.hqLine) ? Number(opts.hqLine) : NaN, ll = bbStrictFinite(opts.lqLine) ? Number(opts.lqLine) : NaN;
res.hq = bbQxSummarise(hqRaw, hl, hqCal);
res.lq = bbQxSummarise(lqRaw, ll, lqCal);
res.hq.line = Number.isFinite(hl) ? hl : null;
res.lq.line = Number.isFinite(ll) ? ll : null;
for (var qi = 0; qi < 4; qi++) {
var qk = "q" + (qi + 1), qlv = bbStrictFinite(opts[qk + "Line"]) ? Number(opts[qk + "Line"]) : NaN;
res[qk] = bbQxSummarise(qRaw[qi], qlv, qCal[qi]);
res[qk].line = Number.isFinite(qlv) ? qlv : null;
}
res.ok = true;
res.reason = "";
if (sA.n < BB_QX.minTeamGames || sB.n < BB_QX.minTeamGames) {
res.ok = false;
res.reason = "too few full-quarter games (Team A " + sA.n + ", Team B " + sB.n + ", need " + BB_QX.minTeamGames + " each)";
} else if (lg.tier === "pooled") {
res.ok = false;
res.reason = "too few games of this season; only games of several seasons together (" + lg.games.length + ") - projection only";
}
return res;
} catch (e) {
res.ok = false;
res.reason = "quarter model error: " + String(e && e.message || e);
return res;
}
}
