/* PART of index.html. Inside installBBOmega, piece 7 of 19. */
const res = {
at: nowMs(),
rows: N,
cut: cut,
memCoverage: N ? covered / N : 0,
factGames: F.games.length,
factTeams: F.byTeam.size,
factSources: F.sourceCounts || {},
factDiagnostics: F.diagnostics || {},
baseline: {
train: slim(trainBase),
hold: slim(holdBase)
},
best: null,
status: "GATHERING",
note: ""
};
if (N < 60) {
res.note = "Need at least 60 settled, pre-game rows with line + projection + threshold; have " + N + ".";
} else if (!best || best.e.diff <= 0) {
res.status = "OFF";
res.note = "No policy beat the plain engine on the training period — the engine is left alone.";
} else {
const th = best.th, hold = evalTheta(rows, info, mem, th, cut, N, true);
/* the markets of one game win and lose together: they count as one game */
const perGame = new Map;
hold.diffs.forEach((d, i) => {
const x = rows[cut + i], k = String(x.competitionId) + "|" + String(x.b && x.b.eventKey || "row" + i);
perGame.set(k, (perGame.get(k) || 0) + d);
});
S.lab.looks = S.lab.looks && typeof S.lab.looks === "object" ? S.lab.looks : {};
const ci = bootCI(Array.from(perGame.values()), 800, bbOmegaLookAlpha(S.lab.looks, "policy"));
const ab = {
blendOnly: slim(evalTheta(rows, info, mem, Object.assign({}, th, {
trapP: 0
}), cut, N)),
vetoOnly: slim(evalTheta(rows, info, mem, Object.assign({}, th, {
wm: 0,
ci: 4,
evK: 4
}), cut, N))
};
const enough = N - cut >= 30 && hold.diffN >= 8;
res.best = {
th: th,
train: slim(best.e),
hold: slim(hold),
ci: ci,
ablation: ab,
k: KS[Math.floor(th.ci / 3)],
half: HALVES[th.ci % 3]
};
if (enough && ci.low > 0) {
res.status = "ARMED";
res.note = "Beat the plain engine on unseen later games (units per game +" + ci.mean.toFixed(3) + ", 95% range " + ci.low.toFixed(3) + " to " + ci.high.toFixed(3) + ").";
} else if (ci.mean > 0) {
res.status = "PROMISING";
res.note = "Ahead on later games but not yet statistically proven (95% range " + ci.low.toFixed(3) + " to " + ci.high.toFixed(3) + "); not used, tested again with new results.";
} else {
res.status = "OFF";
res.note = "Looked good on the training period but did not hold up on unseen later games — rejected (overfit guard).";
}
}
return res;
}
const slim = e => ({
plays: e.plays,
wins: e.wins,
losses: e.losses,
units: +e.units.toFixed(2),
baseUnits: +e.baseUnits.toFixed(2),
basePlays: e.basePlays,
baseWins: e.baseWins,
baseLosses: e.baseLosses,
diff: +e.diff.toFixed(2),
diffN: e.diffN
});
