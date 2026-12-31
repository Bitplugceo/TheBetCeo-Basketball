/* PART of index.html. */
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
