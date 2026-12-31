/* PART of index.html. */
function updateEnginePerformanceScore() {
try {
try {
refreshAllMarketECEFromTracker();
} catch (_e) {
if (typeof reportSoftFailure === "function") reportSoftFailure("updateEnginePerformanceScore", _e);
}
const MIN_N = 10;
let log = [];
try {
const saved = JSON.parse(localStorage.getItem("bb_engine_accuracy_log"));
log = (Array.isArray(saved) ? saved : []).filter(e => e && typeof e === "object");
} catch (_) {
engineDebug("bb_engine_accuracy_log parse failed", {
error: _?.message || String(_)
});
}
const decisive = log.filter(e => e.result === "win" || e.result === "loss").slice(-100);
const withProb = decisive.filter(e => e.brierContrib !== null && bbStrictFinite(e.brierContrib));
const badge = document.getElementById("enginePerfPct");
const fill = document.getElementById("enginePerfFill");
const enginePerfWrap = document.getElementById("engineHealthBatteryWrap");
if (decisive.length < MIN_N) {
try { localStorage.removeItem("BB_ENGINE_PERFORMANCE"); } catch (_) {}
if (enginePerfWrap) enginePerfWrap.style.display = "none";
if (badge) badge.textContent = "NaN";
if (fill) {
fill.style.width = "0%";
fill.style.background = "rgba(255,255,255,0.35)";
}
if (badge) badge.title = "Gathering data — needs " + MIN_N + "+ settled picks";
return null;
}
const wins = decisive.filter(e => e.result === "win").length;
const winRate = wins / decisive.length;
const brier = withProb.length >= MIN_N ? withProb.reduce((s, e) => s + e.brierContrib, 0) / withProb.length : null;
const winComponent = Math.max(0, Math.min(1, (winRate - .45) / .2)) * 100;
const brierComponent = brier === null ? winComponent : Math.max(0, Math.min(1, (.3 - brier) / .15)) * 100;
const score = Math.round(brier === null ? winComponent : .6 * winComponent + .4 * brierComponent);
if (enginePerfWrap) enginePerfWrap.style.display = "flex";
const batteryColor = score < 50 ? "#e0433a" : score < 80 ? "#ffffff" : "#49d45f";
if (badge) {
badge.textContent = score + "%";
badge.title = `Rolling ${decisive.length}-pick performance · win rate ${(winRate * 100).toFixed(0)}% · Brier ${brier !== null ? brier.toFixed(3) : "n/a"}`;
}
if (fill) {
fill.style.width = score + "%";
fill.style.background = batteryColor;
}
try {
localStorage.setItem("BB_ENGINE_PERFORMANCE", JSON.stringify({
score: score,
winRate: parseFloat(winRate.toFixed(3)),
brier: brier,
n: decisive.length,
ts: (new Date).toISOString()
}));
} catch (_) {
engineDebug("BB_ENGINE_PERFORMANCE save failed", {
error: _?.message || String(_)
});
}
return score;
} catch (e) {
engineDebug("updateEnginePerformanceScore failed", e);
return null;
}
}
