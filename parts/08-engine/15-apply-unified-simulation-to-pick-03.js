/* PART of index.html. */
var _isTeamA = null;
if (/TEAM\s*A/.test(ws)) _isTeamA = true;
else if (/TEAM\s*B/.test(ws)) _isTeamA = false;
else if ((_pickSide === "home" || _pickSide === "away") && (_roleA === "home" || _roleA === "away")) _isTeamA = _pickSide === _roleA;
if (_isTeamA === null) {
if (p.pick !== "NO PLAY" && typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Winner side could not be determined; probabilities withheld.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
return p;
}
selected = _isTeamA ? profile.over : profile.under;
opposite = _isTeamA ? profile.under : profile.over;
} else if (mk === "w_ou") {
profile = bbUnifiedSimJointWou(sim, p.line, p.side, p.wouDir);
if (!profile) {
if (p.pick !== "NO PLAY" && typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Unified simulation could not produce the same-game winner/total joint distribution.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
return p;
}
selected = profile.win;
push = profile.push;
opposite = profile.loss;
cond = profile.conditionalWin;
} else {
var _marketArray = sim.marketSamples && Array.isArray(sim.marketSamples[mk]) ? sim.marketSamples[mk] : sim.samples && sim.samples[mk];
profile = Array.isArray(_marketArray) && _marketArray.length ? bbUnifiedSimSummary(_marketArray, Number(p.line)) : sim.markets[mk] || null;
if (!profile) {
var _requiredSimMarkets = {
ft: 1,
team_a: 1,
team_b: 1,
h1: 1,
h2: 1,
h1_team_a: 1,
h1_team_b: 1,
q1: 1,
q2: 1,
q3: 1,
q4: 1,
hq: 1,
lq: 1,
q1_team_a: 1,
q1_team_b: 1,
winner: 1
};
if (p.pick !== "NO PLAY" && _requiredSimMarkets[mk] && typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Unified simulation distribution unavailable for this market; no old probability fallback was used.");
if (_requiredSimMarkets[mk]) {
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
}
return p;
}
var txt = String(p.pick || "").toUpperCase();
if (txt.indexOf("OVER") === 0) {
selected = profile.over;
opposite = profile.under;
} else if (txt.indexOf("UNDER") === 0) {
selected = profile.under;
opposite = profile.over;
} else return p;
}
if (!profile) return p;
if (!Number.isFinite(cond)) {
push = Number.isFinite(profile.push) ? profile.push : 0;
cond = selected != null && Number.isFinite(Number(selected)) ? Number(selected) / Math.max(1e-12, 1 - push) : NaN;
}
var decisiveN = Number.isFinite(Number(profile.decisiveN)) ? Math.max(0, Math.round(Number(profile.decisiveN))) : Number.isFinite(Number(profile.n)) ? Math.max(0, Math.round(Number(profile.n) * (1 - (Number.isFinite(Number(push)) ? Number(push) : 0)))) : Number(sim.simulations);
var conditionalLower = bbUnifiedWilsonLowerBound(cond, decisiveN);
var winnerN = mk === "w_ou" ? Number.isFinite(Number(profile.winnerN)) ? Number(profile.winnerN) : Number(profile.n || sim.simulations) : 0;
var totalN = mk === "w_ou" ? Number.isFinite(Number(profile.totalN)) ? Number(profile.totalN) : Math.max(0, Number(profile.n || sim.simulations) - Number(profile.totalPush || 0)) : 0;
var winnerLower = mk === "w_ou" ? bbUnifiedWilsonLowerBound(profile.winnerConditional, winnerN) : null;
var totalLower = mk === "w_ou" ? bbUnifiedWilsonLowerBound(profile.totalConditional, totalN) : null;
var conditionalSE = Number.isFinite(Number(cond)) && decisiveN > 0 ? Math.sqrt(Number(cond) * (1 - Number(cond)) / decisiveN) : NaN;
var winnerSE = mk === "w_ou" && Number.isFinite(Number(profile.winnerConditional)) && winnerN > 0 ? Math.sqrt(Number(profile.winnerConditional) * (1 - Number(profile.winnerConditional)) / winnerN) : NaN;
var totalSE = mk === "w_ou" && Number.isFinite(Number(profile.totalConditional)) && totalN > 0 ? Math.sqrt(Number(profile.totalConditional) * (1 - Number(profile.totalConditional)) / totalN) : NaN;
/* two legs that must both come are as good as their price: with the honest chance the price rule decides, not 55% for both together (owner's yes of 31 December 2026) */
var _byPrice = mk === "w_ou" && typeof bbMorePull === "function" && bbMorePull(sim.meta && sim.meta.league, mk) !== null;
