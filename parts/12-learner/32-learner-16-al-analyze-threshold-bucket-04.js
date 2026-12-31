/* PART of index.html. Inside installBBAutonomousLearner, piece 16 of 26. */
function bbALFitBias(rows) {
const residuals = rows.map(r => Number(r.actualValue) - Number(r.baseProjection)).filter(Number.isFinite);
const rawGlobal = bbALMean(residuals);
const model = {
version: "bias-2",
keyScope: "competition_scoped_v1",
enabled: false,
n: rows.length,
trainedAt: bbALNowIso(),
globalBias: bbALClamp(rawGlobal * rows.length / (rows.length + 30), -6, 6),
leagueBiases: {},
teamEffects: {},
matchupEffects: {},
validation: null
};
const byLeague = new Map;
rows.forEach(r => {
const lk = String(r.league || "unknown");
if (!byLeague.has(lk)) byLeague.set(lk, []);
byLeague.get(lk).push(r);
});
byLeague.forEach((list, lk) => {
if (list.length < 8) return;
const residual = bbALMean(list.map(r => Number(r.actualValue) - Number(r.baseProjection) - model.globalBias));
model.leagueBiases[lk] = {
value: bbALClamp(residual * list.length / (list.length + 18), -4, 4),
n: list.length
};
});
const teamAgg = new Map;
rows.forEach(r => {
const [keyA, keyB] = bbALTeamKeys(r);
const mk = String(r.marketKey || "").toLowerCase();
const leagueBias = model.leagueBiases[String(r.league || "unknown")]?.value || 0;
const baseResidual = Number(r.actualValue) - Number(r.baseProjection) - model.globalBias - leagueBias;
if (!Number.isFinite(baseResidual)) return;
const add = (name, value) => {
if (!name) return;
if (!teamAgg.has(name)) teamAgg.set(name, []);
teamAgg.get(name).push(value);
};
if (BB_AL_TOTAL_MARKETS.has(mk)) {
add(keyA, baseResidual / 2);
add(keyB, baseResidual / 2);
} else if (BB_AL_TEAM_MARKETS.has(mk)) {
const isA = mk.endsWith("team_a") || mk === "team_a";
add(isA ? keyA : keyB, baseResidual);
} else if (mk === "winner" || mk === "handicap") {
add(keyA, baseResidual / 2);
add(keyB, -baseResidual / 2);
}
});
teamAgg.forEach((list, name) => {
if (list.length < 6) return;
const mean = bbALMean(list);
model.teamEffects[name] = {
value: bbALClamp(mean * list.length / (list.length + 18), -3, 3),
n: list.length
};
});
const pairAgg = new Map;
rows.forEach(r => {
const pair = bbALPairKey(r);
if (!pair) return;
const mk = String(r.marketKey || "").toLowerCase();
const [a, b] = bbALTeamKeys(r);
const lb = model.leagueBiases[String(r.league || "unknown")]?.value || 0;
let predicted = model.globalBias + lb;
if (BB_AL_TOTAL_MARKETS.has(mk)) predicted += (model.teamEffects[a]?.value || 0) + (model.teamEffects[b]?.value || 0); else if (BB_AL_TEAM_MARKETS.has(mk)) predicted += model.teamEffects[mk.endsWith("team_a") || mk === "team_a" ? a : b]?.value || 0; else if (mk === "winner" || mk === "handicap") predicted += (model.teamEffects[a]?.value || 0) - (model.teamEffects[b]?.value || 0);
const remainder = Number(r.actualValue) - Number(r.baseProjection) - predicted;
if (!Number.isFinite(remainder)) return;
if (!pairAgg.has(pair)) pairAgg.set(pair, []);
pairAgg.get(pair).push(remainder);
});
pairAgg.forEach((list, pair) => {
if (list.length < 4) return;
model.matchupEffects[pair] = {
value: bbALClamp(bbALMean(list) * list.length / (list.length + 8), -3, 3),
n: list.length
};
});
return model;
}
