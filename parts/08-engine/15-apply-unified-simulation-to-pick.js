/* PART of index.html. */
function bbUnifiedWilsonLowerBound(probability, sampleSize) {
const n = Number(sampleSize), p = Number(probability), z = 1.96;
if (!(Number.isFinite(n) && n >= 1 && Number.isFinite(p) && p >= 0 && p <= 1)) return NaN;
const den = 1 + z * z / n, mid = (p + z * z / (2 * n)) / den;
const half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den;
return Math.max(0, mid - half);
}
function bbVerifyUnifiedSimulationProvenance(p) {
try {
const cfg = BB_UNIFIED_SIM_CONFIG;
const s = p && p.fullMarketSimulation;
const finite = v => typeof bbStrictFinite === "function" ? bbStrictFinite(v) : v !== null && v !== "" && Number.isFinite(Number(v));
const close = (a, b, tol) => finite(a) && finite(b) && Math.abs(Number(a) - Number(b)) <= tol;
const key = String(p && p.marketKey || "").toLowerCase();
if (!cfg || !s || !key) return {
ok: false,
reason: "missing_simulation_metadata"
};
if (String(p.modelType || "") !== "unified_full_market_simulation" || String(p.probabilityModel || "") !== "unified_full_market_simulation") {
return {
ok: false,
reason: "simulation_model_label_mismatch"
};
}
if (s.version !== cfg.version || p.simulationVersion !== cfg.version) return {
ok: false,
reason: "simulation_version_mismatch"
};
if (String(s.marketKey || "").toLowerCase() !== key) return {
ok: false,
reason: "simulation_market_mismatch"
};
const n = Number(s.simulations), validN = Number(s.validSimulations);
if (!Number.isInteger(n) || n !== Number(cfg.simulations) || !Number.isInteger(validN) || validN < Number(cfg.minValid) || validN > n || Number(p.simulationN) !== n) {
return {
ok: false,
reason: "simulation_sample_count_invalid"
};
}
if (typeof s.source !== "string" || !s.source.trim() || p.simulationSource !== s.source || p.probabilitySource !== s.source || typeof s.uncertaintySource !== "string" || !s.uncertaintySource.trim()) {
return {
ok: false,
reason: "simulation_source_provenance_missing"
};
}
if (!finite(p.winProbability) || !finite(p.pushProbability) || !finite(p.lossProbability) || Number(p.winProbability) < 0 || Number(p.winProbability) > 1 || Number(p.pushProbability) < 0 || Number(p.pushProbability) > 1 || Number(p.lossProbability) < 0 || Number(p.lossProbability) > 1 || !close(Number(p.winProbability) + Number(p.pushProbability) + Number(p.lossProbability), 1, 1e-8)) {
return {
ok: false,
reason: "simulation_probability_mass_invalid"
};
}
if (!close(s.selectedWin, p.winProbability, 1e-10) || !close(s.selectedConditionalWin, p.decisiveWinProbability, 1e-10)) {
return {
ok: false,
reason: "simulation_probability_handoff_mismatch"
};
}
if ("line" in s && "way" in s) {
const way = (/^(OVER|UNDER)\b/.exec(String(p.pick || "").toUpperCase()) || [ "" ])[0];
if ((s.line == null ? finite(p.line) : !close(s.line, p.line, 1e-9)) || s.side && p.side && String(s.side) !== String(p.side) || String(s.direction || "") !== String(p.wouDir || "") || s.way && way && s.way !== way) return { ok: false, reason: "simulation_line_mismatch" };
}
return {
ok: true,
reason: "verified_unified_full_market_simulation"
};
} catch (e) {
return {
ok: false,
reason: "simulation_provenance_check_failed:" + String(e && e.message || e)
};
}
}
/* Design: The basketball model is regulation-only. Overtime points are never added, even when the full-game line includes overtime. */ function bbApplyUnifiedSimulationToPick(p, sim) {
if (!p || !sim || sim.ok !== true) return p;
var mk = String(p.marketKey || "").toLowerCase(), profile = null, selected = NaN, opposite = NaN, push = 0, cond = NaN, source = "unified 6,000-outcome full-game simulation";
if ((mk === "ft" || mk === "team_a" || mk === "team_b" || mk === "h2" || mk === "winner" || mk === "handicap" || mk === "w_ou") && !(sim.meta && sim.meta.overtimeModel && sim.meta.overtimeModel.formatKnown === true)) {
if (p.pick !== "NO PLAY" && typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "The competition's regulation duration/period format is unverified; a regulation-only simulation cannot be calculated safely.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
p.overtimeSettlementScope = "UNVERIFIED_REGULATION_FORMAT";
p.simulationSettlementStatus = "BLOCKED_UNVERIFIED_REGULATION_FORMAT";
return p;
}
var _otSensitive = {
ft: 1,
team_a: 1,
team_b: 1,
h2: 1,
winner: 1,
handicap: 1,
w_ou: 1
};
var _scopeRaw = String(p.marketSettlementScope || "").trim().toLowerCase(), _scope = _scopeRaw || "unknown";
if (_otSensitive[mk]) {
p.simulationSettlementStatus = _scope === "overtime_included" ? "REGULATION_MODEL_VS_OFFICIAL_OT_INCLUSIVE_MARKET_LINE" : _scope === "regulation_only" ? "REGULATION_ONLY" : "REGULATION_MODEL_EXTERNAL_SETTLEMENT_SCOPE_UNVERIFIED";
p.simulationProjectionScope = "REGULATION_ONLY";
p.overtimeSettlementScope = _scope === "overtime_included" ? "OFFICIAL_MARKET_RULES_OT_INCLUDED" : _scope === "regulation_only" ? "OFFICIAL_MARKET_RULES_REGULATION_ONLY" : "EXTERNAL_SETTLEMENT_SCOPE_UNVERIFIED_NOT_A_MODEL_BLOCKER";
}
if (mk === "handicap") {
if (!Array.isArray(sim.samples.handicap_margin) || !bbStrictFinite(p.line)) {
if (p.pick !== "NO PLAY" && typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Unified simulation could not produce a valid handicap distribution.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
return p;
}
profile = bbUnifiedSimMarginSummary(sim.marketSamples && sim.marketSamples.handicap_margin || sim.samples.handicap_margin, Number(p.line));
var hs = String(p.side || "").trim().toLowerCase();
if (hs !== "home" && hs !== "away") {
if (p.pick !== "NO PLAY" && typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "The side of the handicap is not known.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
return p;
}
selected = hs === "home" ? profile.over : profile.under;
opposite = hs === "home" ? profile.under : profile.over;
} else if (mk === "winner") {
if ("winner" === mk) {
if (p.pick !== "NO PLAY" && typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "The market on the winner alone is not offered.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
return p;
}
profile = bbUnifiedSimSummary(sim.marketSamples && sim.marketSamples.winner_margin || sim.samples.winner_margin, 0);
var ws = String(p.pick || "").toUpperCase();
var _roleA = typeof getFixtureSideRole === "function" ? String(getFixtureSideRole("A") || "").toLowerCase() : "";
var _pickSide = String(p.side || "").toLowerCase();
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
var directionSupported = mk === "w_ou" ? Number.isFinite(winnerLower) && winnerLower > .5 + BB_UNIFIED_SIM_CONFIG.probabilityTolerance && Number.isFinite(totalLower) && totalLower > .5 + BB_UNIFIED_SIM_CONFIG.probabilityTolerance && Number.isFinite(cond) && (_byPrice || Number(cond) >= window.BB_MIN_WIN_RATE) : Number.isFinite(cond) && Number.isFinite(conditionalLower) && conditionalLower > .5 + BB_UNIFIED_SIM_CONFIG.probabilityTolerance && Number.isFinite(Number(selected)) && Number(selected) > Number(opposite || 0);
p.fullMarketSimulation = {
version: sim.version,
marketKey: mk,
line: bbStrictFinite(p.line) ? Number(p.line) : null,
side: String(p.side || ""),
direction: String(p.wouDir || ""),
way: (/^(OVER|UNDER)\b/.exec(String(p.pick || "").toUpperCase()) || [ "" ])[0],
simulations: sim.simulations,
validSimulations: Number(sim.meta && sim.meta.validSimulations) || 0,
mean: bbStrictFinite(profile.mean) ? Number(profile.mean) : null,
sd: bbStrictFinite(profile.sd) ? Number(profile.sd) : null,
pOver: bbStrictFinite(profile.over) ? Number(profile.over) : null,
pUnder: bbStrictFinite(profile.under) ? Number(profile.under) : null,
pPush: bbStrictFinite(profile.push) ? Number(profile.push) : 0,
selectedWin: bbStrictFinite(selected) ? Number(selected) : null,
selectedConditionalWin: bbStrictFinite(cond) ? Number(cond) : null,
conditionalWilsonLower95: bbStrictFinite(conditionalLower) ? conditionalLower : null,
winnerWilsonLower95: bbStrictFinite(winnerLower) ? winnerLower : null,
totalWilsonLower95: bbStrictFinite(totalLower) ? totalLower : null,
decisiveSampleN: decisiveN,
probabilitySE: bbStrictFinite(conditionalSE) ? conditionalSE : null,
winnerConditionalSE: bbStrictFinite(winnerSE) ? winnerSE : null,
totalConditionalSE: bbStrictFinite(totalSE) ? totalSE : null,
pOverSE: bbStrictFinite(profile.overSE) ? Number(profile.overSE) : null,
pUnderSE: bbStrictFinite(profile.underSE) ? Number(profile.underSE) : null,
pPushSE: bbStrictFinite(profile.pushSE) ? Number(profile.pushSE) : null,
source: source,
uncertaintySource: sim.meta.uncertaintySource,
settlementStatus: p.simulationSettlementStatus || null,
quarterMarketsEnabled: !!sim.meta.quarterMarketsEnabled,
periodCount: sim.meta.periodCount,
forecastErrorInputs: sim.meta.forecastErrorInputs || {},
forecastErrorSampleDetails: sim.meta.forecastErrorSampleDetails || {},
forecastErrorInput: mk === "w_ou" ? {
ft: (sim.meta.forecastErrorMarketInputs || {}).ft || null,
team_a: (sim.meta.forecastErrorMarketInputs || {}).team_a || null,
team_b: (sim.meta.forecastErrorMarketInputs || {}).team_b || null,
joint: true,
calibrationApplied: false,
calibrationNote: "joint winner/total uses canonical same-game samples; marginal bias/SD rescale is not applied"
} : (sim.meta.forecastErrorMarketInputs || {})[mk] || null
};
p.simulationProbability = bbStrictFinite(cond) ? Number(cond) : null;
p.simulationN = sim.simulations;
p.simulationSource = source;
p.simulationVersion = sim.version;
if (p.pick === "NO PLAY") return p;
if (!directionSupported) {
var failReason = "Unified full-game simulations did not support the selected direction";
if (mk === "w_ou") failReason += " (winner-leg " + (Number(profile.winnerConditional) * 100).toFixed(1) + "%, total-leg " + (Number(profile.totalConditional) * 100).toFixed(1) + "%, both together " + (Number(cond) * 100).toFixed(1) + "%, needed " + (window.BB_MIN_WIN_RATE * 100).toFixed(0) + "%)"; else if (Number.isFinite(cond)) failReason += " (conditional simulated win probability " + (cond * 100).toFixed(1) + "%)";
if (mk !== "w_ou" && Number.isFinite(conditionalSE)) failReason += " ±" + (conditionalSE * 100).toFixed(2) + "% SE";
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, failReason); else {
p.pick = "NO PLAY";
p.noPlayReason = failReason;
}
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
p.confidenceFinalized = false;
return p;
}
p.winProbability = Number(selected);
p.pushProbability = Number(push) || 0;
p.lossProbability = Math.max(0, 1 - p.winProbability - p.pushProbability);
p.decisiveWinProbability = cond;
p.probabilitySource = source;
p.probabilityModel = "unified_full_market_simulation";
p.modelType = "unified_full_market_simulation";
p.probabilityFittedN = 0;
p.confidenceFinalized = false;
p.confidence = null;
if (!p.confidenceTrace || typeof p.confidenceTrace !== "object") p.confidenceTrace = {};
p.confidenceTrace.finalWinProbability = p.winProbability;
p.confidenceTrace.simulationConditionalWin = cond;
p.confidenceTrace.simulationN = sim.simulations;
return p;
}
