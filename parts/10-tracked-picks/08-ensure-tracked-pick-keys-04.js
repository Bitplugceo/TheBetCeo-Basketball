/* PART of index.html. */
function rebuildTrackerStats() {
const all = getCanonicalTrackedPicksPool();
  /* a bet that was given back is no result */
  const _settledForDivergence = all.filter((p) =>
    ["win", "loss", "push"].includes(String(p.resultStatus || "").toLowerCase()) && !TableView.isVoid(p),
  );
const _divergent = _settledForDivergence.filter(p => p.engineResultStatus && String(p.engineResultStatus).toLowerCase() !== String(p.resultStatus).toLowerCase());
const _rec = bbTrackerRecord(all);
AppState.tracker.state.stats = {
total: all.length,
settled: _rec.settled,
wins: _rec.wins,
losses: _rec.losses,
pushes: _rec.pushes,
engineDivergenceCount: _divergent.length,
engineDivergenceRate: _settledForDivergence.length ? parseFloat((_divergent.length / _settledForDivergence.length * 100).toFixed(1)) : null
};
g_bbDerivedStale = true;
try {
const _timeOf = new Map(_settledForDivergence.map(p => [ p, getTrackedPickTimeMs(p) ]));
const _settledSorted = _settledForDivergence.slice().sort((a, b) => _timeOf.get(b) - _timeOf.get(a));
const _recentWindow = _settledSorted.slice(0, 30);
if (_recentWindow.length >= 30) {
const _recentWins = _recentWindow.filter(p => String(p.resultStatus).toLowerCase() === "win").length;
const _recentDecisive = _recentWindow.filter(p => String(p.resultStatus).toLowerCase() === "win" || String(p.resultStatus).toLowerCase() === "loss").length;
const _recentWinRate = _recentDecisive > 0 ? _recentWins / _recentDecisive * 100 : null;
if (bbStrictFinite(_recentWinRate) && _recentWinRate < 48) {
if (!window.g_winRateAlertFired) {
window.g_winRateAlertFired = true;
engineDebug("WARN: Win rate below 48% over last 30 settled picks", {
winRatePct: _recentWinRate.toFixed(1),
decisive: _recentDecisive
});
}
} else {
window.g_winRateAlertFired = false;
}
}
} catch (_alertErr) {
engineDebug("win-rate alert check failed", {
error: _alertErr?.message || String(_alertErr)
});
}
return AppState.tracker.state.stats;
}
