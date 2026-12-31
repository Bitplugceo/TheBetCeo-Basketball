/* PART of index.html. */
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
