/* PART of index.html. Inside bbRunEngineImpl, piece 14 of 14. */
if (window.__bbLastRunTiming && window.__bbLastRunTiming.runId === _bbRunId) window.__bbLastRunTiming.outputBuiltAt = bbRunPaintClock();
engineDebug("run finished successfully", {
trackerState: getTrackerStateDebugScore(g_trackerState),
resultsShown: finalPicksForDisplay.length
});
} catch (err) {
if (_bbRunAbandoned()) {
console.error("[BB Engine] abandoned run failed", err);
return;
}
if (err && err.name === "EngineInvariantError") {
console.error("[BB Engine] invariant safety stop", err);
engineDebug("CRITICAL: Engine invariant failed; prediction suppressed.", {
error: String(err?.message || err)
});
const _invariantMsg = String(err?.message || err);
if (table) {
table.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>";
table.style.display = "table";
table.removeAttribute("aria-busy");
showRunError(table, "NO RESULTS — model safety stop: " + _invariantMsg);
}
setStatusText("Model safety stop — " + _invariantMsg, "err");
triggerGlobalEngineAlert("Model safety stop: " + _invariantMsg);
return;
}
console.error("[BB Engine] runEngine failed", err);
const _runFailureLeague = currentLeagueForRun || "";
const _runFailureMarket = _currentRunMarket || "";
let _runFailureSample = null;
try {
_runFailureSample = _runFailureLeague && _runFailureMarket ? getTotalSettledCountForLeagueMarket(_runFailureLeague, _runFailureMarket) : null;
} catch (_eSample) {}
let _runFailureProposal = null;
try { _runFailureProposal = _runFailureLeague ? getTunerProposalStatus(_runFailureLeague) : null; } catch (_eProposal) {}
engineDebug("run failed", {
timestamp: (new Date).toISOString(),
build: typeof APP_BUILD_VERSION !== "undefined" ? APP_BUILD_VERSION : "unknown",
scope: _runFailureLeague || "unknown",
market: _runFailureMarket || "unknown",
league: _runFailureLeague || "unknown",
sample: _runFailureSample,
requiredSample: TUNER_REQUIRED_SAMPLE,
configVersion: _runFailureLeague && typeof getLiveConfigFingerprint === "function" ? getLiveConfigFingerprint(_runFailureLeague, _runFailureMarket || "ft") : "unknown",
proposalId: _runFailureProposal?.proposalId || null,
error: String(err?.message || err),
stack: err?.stack || "no stack"
});
if (table) {
table.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>";
table.style.display = "table";
table.removeAttribute("aria-busy");
showRunError(table, "NO RESULTS — Run failed — see Debug");
}
setStatusText("Run failed — see Debug", "err");
throw err;
} finally {
bbRunClearWatchdog(_bbRunId);
if (!_bbRunAbandoned()) {
window.__engineRunInProgress = false;
if (runBtn) runBtn.disabled = false;
}
engineDebug("run finally", {
trackerState: getTrackerStateDebugScore(g_trackerState),
abandoned: _bbRunAbandoned()
});
}
}
