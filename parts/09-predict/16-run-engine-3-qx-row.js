/* PART of index.html. Inside bbRunEngineImpl, piece 3 of 14. */
const _qxRow = (mk, line) => {
const out = {
pick: "NO PLAY",
edge: NaN,
proj: NaN,
vol: NaN,
model: null,
reason: "",
tier: "insufficient"
};
if (!marketAllowedForLeague(mk)) return out;
const sub = qxRes && qxRes[mk];
if (sub && Number.isFinite(sub.mean)) {
out.proj = Math.round(sub.mean * 100) / 100;
out.vol = sub.sd;
out.model = {
mean: sub.mean,
sd: sub.sd,
median: sub.median,
p10: sub.p10,
p90: sub.p90,
pOver: sub.pOver,
pUnder: sub.pUnder,
pOverCal: sub.pOverCal,
pUnderCal: sub.pUnderCal,
pushRate: sub.pushRate,
line: bbStrictFinite(line) ? Number(line) : null,
nA: qxRes.meta.nA,
nB: qxRes.meta.nB,
leagueGames: qxRes.meta.leagueGames,
leagueTier: qxRes.meta.leagueTier,
shares: qxRes.meta.shares,
ftProjUsed: qxRes.meta.G,
ids: _qxIds.via,
h2h: qxRes.meta.h2hBlend && qxRes.meta.h2hBlend[mk] || null,
p1QuarterProjectionStatus: (() => {
const b = qxRes.meta.p1QuarterProjectionBundle || null;
return !b ? "UNAVAILABLE" : b.selfDerived === true ? "SELF_DERIVED_NOT_INDEPENDENTLY_VALIDATED" : b.policy && b.policy.ok === true ? "INDEPENDENTLY_VALIDATED" : b.eligible === true ? "ELIGIBLE_VALIDATION_UNKNOWN" : "UNAVAILABLE";
})(),
p1QuarterProjectionProvenance: qxRes.meta.p1QuarterProjectionBundle && (qxRes.meta.p1QuarterProjectionBundle.provenance || qxRes.meta.p1QuarterProjectionBundle.policy && qxRes.meta.p1QuarterProjectionBundle.policy.provenance) || null,
p1QuarterProjectionValidated: !!(qxRes.meta.p1QuarterProjectionBundle && qxRes.meta.p1QuarterProjectionBundle.policy && qxRes.meta.p1QuarterProjectionBundle.policy.ok === true),
p1QuarterProjectionSelfDerived: !!(qxRes.meta.p1QuarterProjectionBundle && qxRes.meta.p1QuarterProjectionBundle.selfDerived === true),
teamAProjectionShare: bbStrictFinite(qxRes.meta.weightA) ? Number(qxRes.meta.weightA) : null,
componentProjectionA: bbStrictFinite(qxRes.meta.weightA) ? Number(sub.mean) * Number(qxRes.meta.weightA) : null,
componentProjectionB: bbStrictFinite(qxRes.meta.weightA) ? Number(sub.mean) * (1 - Number(qxRes.meta.weightA)) : null
};
}
const lineOk = bbStrictFinite(line) && Number(line) > 0;
if (lineOk && sub && Number.isFinite(sub.mean)) {
out.edge = sub.mean - Number(line);
}
out.tier = qxRes && qxRes.meta && (qxRes.meta.leagueTier === "season" || qxRes.meta.leagueTier === "tournament") && qxRes.meta.nA >= 5 && qxRes.meta.nB >= 5 ? "full" : qxRes && qxRes.tier !== "insufficient" ? "thin" : "insufficient";
if (!lineOk) {
out.reason = "no " + bbQxName(mk).toLowerCase() + " market line entered";
return out;
}
if (!qxRes || !sub) {
out.reason = qxRes && qxRes.reason || "quarter model unavailable";
return out;
}
const san = bbQxLineSanity(mk, line, finalLines.ftLine, ftCalc.ftProj, league);
if (!san.ok) {
out.reason = san.reason;
return out;
}
if (!qxRes.ok) {
out.reason = qxRes.reason;
return out;
}
if (rangeBlocks(mk)) {
out.reason = "market range gate";
return out;
}
out.pick = getPickForLeague(out.edge, Number(line), mk, {
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
return out;
};
