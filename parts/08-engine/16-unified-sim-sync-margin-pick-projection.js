/* PART of index.html. */
function bbUnifiedSimSyncPickProjection(p, sim) {
if (!p || !sim || sim.ok !== true || !sim.samples) return p;
var mk = String(p.marketKey || "").toLowerCase();
if (mk === "handicap" || mk === "w_ou") return bbUnifiedSimSyncMarginPickProjection(p, sim, mk);
var supported = {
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
q1_team_b: 1
};
if (!supported[mk] || !bbStrictFinite(p.line)) return p;
var otSensitive = mk === "ft" || mk === "team_a" || mk === "team_b" || mk === "h2";
var raw = sim.samples[mk], calibrated = sim.marketSamples && Array.isArray(sim.marketSamples[mk]) ? sim.marketSamples[mk] : raw;
if (!Array.isArray(raw) || !raw.length || !Array.isArray(calibrated) || !calibrated.length) return p;
var total = 0, n = 0;
for (var i = 0; i < calibrated.length; i++) {
var v = Number(calibrated[i]);
if (Number.isFinite(v)) {
total += v;
n++;
}
}
if (!n) return p;
var calibratedMean = total / n, line = Number(p.line);
var exact = sim.meta && { ft: sim.meta.analyticMeanTotal, team_a: sim.meta.analyticMeanTeamA, team_b: sim.meta.analyticMeanTeamB }[mk];
if (bbStrictFinite(exact)) calibratedMean = Number(exact);
if (p.preSimulationProjection === undefined) p.preSimulationProjection = bbStrictFinite(p.projection) ? Number(p.projection) : bbStrictFinite(p.proj) ? Number(p.proj) : null;
if (p.preSimulationEdge === undefined) p.preSimulationEdge = bbStrictFinite(p.edge) ? Number(p.edge) : null;
p.proj = calibratedMean;
p.projection = calibratedMean;
p.edge = calibratedMean - line;
p.rawEdge = calibratedMean - line;
p.displayEdge = p.edge;
p.simulationAlignedProjection = true;
{ const okRaw = raw.filter(bbStrictFinite).map(Number); p.simulationRawMean = okRaw.length ? okRaw.reduce((a, b) => a + b, 0) / okRaw.length : null; }
p.simulationSettlementMean = calibratedMean;
p.simulationProjectionScope = otSensitive ? "REGULATION_ONLY" : "REGULATION_PERIOD";
/* Design: the learner measures its miss against the engine's own number, without the points it added itself; measured with them the correction would stop halfway. */
var ownInput = (mk === "team_a" || mk === "team_b") && sim.meta && (sim.meta.forecastErrorMarketInputs || {})[mk];
p.forecastErrorProjection = calibratedMean - (ownInput && ownInput.calibrationApplied === true ? Number(ownInput.bias) || 0 : 0);
p.forecastErrorProjectionScope = p.simulationProjectionScope;
if (typeof bbEvalForPick === "function") {
var ev = bbEvalForPick(p, p.league), was = String(p.pick || "").toUpperCase(), now = ev && ev.ok ? String(ev.pick || "").toUpperCase() : "";
var oldReason = String(p.noPlayReason || p.whyPick || "").trim();
var edgeOnlyNoPlay = was === "NO PLAY" && /^(?:edge\s+[+-]?\d+(?:\.\d+)?\s+pts\s+below\s+required|absolute\s+edge\s+\d+(?:\.\d+)?\s+pts\s+below\s+\d+(?:\.\d+)?-point\s+floor|team\s+Q1\s+edge\s+did\s+not\s+clear)/i.test(oldReason);
if (ev && bbStrictFinite(ev.threshold)) p.effectiveThreshold = Number(ev.threshold);
if (edgeOnlyNoPlay) {
if (ev.ok && /^(?:OVER|UNDER)\b/i.test(String(ev.pick || ""))) {
p.pick = String(ev.pick);
p.displayPick = p.pick;
p.bufferedPickText = p.pick;
p.noPlayReason = null;
p.whyPick = null;
p.note = null;
} else {
p.pick = "NO PLAY";
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
p.noPlayReason = String(ev && ev.reason || "Simulation-aligned edge did not clear the market threshold.");
p.whyPick = p.noPlayReason;
}
} else if (was !== "NO PLAY") {
var same = was.indexOf("OVER") === 0 && now.indexOf("OVER") === 0 || was.indexOf("UNDER") === 0 && now.indexOf("UNDER") === 0;
if (!same) {
var note = ev && !ev.ok ? String(ev.reason || "Simulation-aligned edge no longer clears the market threshold.") : "Simulation-aligned edge " + (p.edge > 0 ? "+" : "") + Number(p.edge).toFixed(2) + " (projection " + Number(p.proj).toFixed(2) + " vs line " + Number(p.line).toFixed(2) + ") points to " + now + ", not the original " + was + "; the original side is not retained.";
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, note); else {
p.pick = "NO PLAY";
p.noPlayReason = note;
}
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
}
} else if (oldReason && /^edge\s|^absolute\s+edge/i.test(oldReason)) {
p.noPlayReason = String(ev && ev.reason || oldReason);
p.whyPick = p.noPlayReason;
}
}
return p;
}
function bbUnifiedSimSyncMarginPickProjection(p, sim, mk) {
if (!p || !sim || sim.ok !== true || !sim.meta || !sim.samples) return p;
if (!(sim.meta.overtimeModel && sim.meta.overtimeModel.formatKnown === true)) return p;
if (!bbStrictFinite(sim.meta.marginTarget) || !bbStrictFinite(p.line)) return p;
var target = Number(sim.meta.marginTarget), line = Number(p.line);
var marginKey = mk === "handicap" ? "handicap_margin" : "winner_margin";
var marginSamples = sim.marketSamples && Array.isArray(sim.marketSamples[marginKey]) ? sim.marketSamples[marginKey] : sim.samples[marginKey];
if (Array.isArray(marginSamples) && marginSamples.length) {
var msum = 0, mn = 0;
marginSamples.forEach(function(v) {
if (bbStrictFinite(v)) {
msum += Number(v);
mn++;
}
});
if (mn) target = msum / mn;
}
var otTotal = 0, regOnly = true;
var settlementMargin = target;
if (p.preSimulationProjection === undefined) p.preSimulationProjection = bbStrictFinite(p.projection) ? Number(p.projection) : bbStrictFinite(p.proj) ? Number(p.proj) : null;
if (p.preSimulationEdge === undefined) p.preSimulationEdge = bbStrictFinite(p.edge) ? Number(p.edge) : null;
if (mk === "handicap") {
p.proj = target;
p.marginProjection = target;
if (p.projection != null) p.projection = target;
p.edge = settlementMargin + line;
p.rawEdge = target + line;
p.simulationMarginSettlementMean = settlementMargin;
p.forecastErrorProjection = settlementMargin;
} else {
var ft = sim.samples.ft, sum = 0, n = 0;
if (!Array.isArray(ft)) return p;
for (var i = 0; i < ft.length; i++) {
if (bbStrictFinite(ft[i])) {
sum += Number(ft[i]);
n++;
}
}
if (!n) return p;
var rawFt = sum / n, regFt = rawFt - otTotal;
var settlementTotal = regOnly ? regFt : rawFt;
p.proj = regFt;
p.winnerMargin = settlementMargin;
p.simulationMarginSettlementMean = settlementMargin;
p.edge = settlementTotal - line;
p.rawEdge = regFt - line;
p.simulationSettlementMean = settlementTotal;
p.otAllowanceUsed = regOnly ? 0 : otTotal;
p.forecastErrorProjection = settlementTotal;
}
p.displayEdge = p.edge;
p.simulationAlignedProjection = true;
p.simulationProjectionScope = regOnly ? "REGULATION_ONLY" : "OVERTIME_INCLUDED";
p.forecastErrorProjectionScope = p.simulationProjectionScope;
if (mk === "handicap" && p.pick !== "NO PLAY" && typeof getMarginPick === "function") {
var dec = getMarginPick(p.edge, p.league, "handicap"), side = String(p.side || "").toLowerCase();
var same = !!dec && (dec.pick === "HOME" && side === "home" || dec.pick === "AWAY" && side === "away");
if (!same) {
var note = "Simulation-aligned margin no longer clears the handicap selection threshold." + (dec && dec.reason ? " Now: " + dec.reason + "." : "");
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, note); else {
p.pick = "NO PLAY";
p.noPlayReason = note;
}
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
} else if (dec && bbStrictFinite(dec.threshold)) p.effectiveThreshold = Number(dec.threshold);
}
if (mk === "handicap" && p.pick === "NO PLAY" && /^(?:absolute )?margin edge/.test(String(p.noPlayReason || "")) && typeof getMarginPick === "function") {
var decN = getMarginPick(p.edge, p.league, "handicap"), oldReason = p.noPlayReason;
if (decN && decN.pick === "NO PLAY" && decN.reason) {
p.noPlayReason = decN.reason;
if (p.whyPick === oldReason) p.whyPick = decN.reason;
}
}
if (mk === "w_ou" && p.pick !== "NO PLAY" && typeof getMarginPick === "function" && typeof bbEvalForPick === "function") {
var win = getMarginPick(settlementMargin, p.league, "winner"), tot = bbEvalForPick(Object.assign({}, p, { marketKey: "ft" }), p.league), dir = String(p.wouDir || "").toUpperCase();
var winOk = !!win && win.pick === (String(p.side || "").toLowerCase() === "home" ? "HOME" : "AWAY"), totOk = !!tot && tot.ok && !!dir && String(tot.pick || "").toUpperCase().indexOf(dir) === 0;
if (tot && bbStrictFinite(tot.threshold)) p.effectiveThreshold = Number(tot.threshold);
var now = "after the simulation: model margin " + (settlementMargin > 0 ? "+" : "") + settlementMargin.toFixed(1) + ", total edge " + (p.edge > 0 ? "+" : "") + p.edge.toFixed(1) + " vs " + line;
if (!winOk || !totOk) {
forcePickNoPlayWithNote(p, "Both legs must clear their gates; " + now + ". Winner: " + (winOk ? "clears" : "does not clear") + ". Over/Under: " + (totOk ? "clears" : "does not clear") + ".");
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
} else p.whyPick = "Both legs clear their gates " + now + ".";
}
return p;
}
