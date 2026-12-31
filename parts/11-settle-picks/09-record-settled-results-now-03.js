/* PART of index.html. */
const _learnLeague = i => {
const lg = _leaguesDone[i];
if (!lg) return;
g_bbLearnList = _list;
[ [ "tuner", () => runCoordinateAscentTuner(getAllTrackedPicksForReport(), lg) ], [ "check on later games", () => { const r = runOutOfSampleValidation(lg); if (r) persistOutOfSampleValidationResult(lg, r); } ], [ "health", () => checkModelHealth(lg) ] ].forEach(([ name, run ]) => {
try { run(); } catch (e) { engineDebug("retrain: " + name + " failed", { league: lg, error: e?.message || String(e) }); }
});
g_bbLearnList = null;
Promise.resolve(window.bbBreath && window.bbBreath(true)).then(() => setTimeout(() => _learnLeague(i + 1), 50));
};
_learnLeague(0);
try {
const _snapResult = refreshTrackerSignalSnapshot();
if (_snapResult) engineDebug("Tracker signal snapshot refresh result", {
frozenAt: _snapResult.frozenAt,
settledCountAtFreeze: _snapResult.settledCountAtFreeze,
validationZ: _snapResult.validationZ || null
});
} catch (e) {
engineDebug("refreshTrackerSignalSnapshot threw during retrain", e?.message || String(e));
}
localStorage.setItem("BB_RETRAIN_CHECKPOINT", JSON.stringify({
settledCount: _nowSettled,
ts: _countedAt
}));
engineDebug("Retraining pipeline fired", {
settled: _nowSettled,
prev: _prevSettled
});
}, 400);
}
} catch (_re) {
engineDebug("retrain scheduling block failed", {
error: _re?.message || String(_re)
});
}
} catch (_e) {
engineDebug("retrain pipeline outer block failed", {
error: _e?.message || String(_e)
});
}
}
