/* PART of index.html. */
const _ei = _log.findIndex(e => e && (e.pickId === _sig || e.pickId === _oldSig && String(e.side || "") === String(p.side || "")));
if (_ei >= 0) _log[_ei] = _entry; else _log.push(_entry);
});
if (_log.length > 2e3) _log = _log.slice(-2e3);
try {
localStorage.setItem(_ACCLOG, JSON.stringify(_log));
} catch (_) {
engineDebug("bb_engine_accuracy_log save failed", {
error: _?.message || String(_)
});
}
try {
const share = v => typeof v === "number" && v >= 0 && v <= 1;
const _bEntries = _log.filter(e => share(e.brierContrib) && share(e.decWinProb));
if (_bEntries.length >= 20) {
const _recent = _bEntries.slice(-100);
const _brier = _recent.reduce((s, e) => s + e.brierContrib, 0) / _recent.length;
const _bins = Array.from({
length: 10
}, () => ({
sp: 0,
so: 0,
n: 0
}));
_recent.forEach(e => {
const bi = Math.min(9, Math.floor(e.decWinProb * 10));
_bins[bi].sp += e.decWinProb;
_bins[bi].so += e.result === "win" ? 1 : 0;
_bins[bi].n++;
});
const _ece = _bins.filter(b => b.n > 0).reduce((s, b) => s + b.n / _recent.length * Math.abs(b.sp / b.n - b.so / b.n), 0);
localStorage.setItem("BB_CALIBRATION_METRICS", JSON.stringify({
brierScore: parseFloat(_brier.toFixed(4)),
ece: parseFloat(_ece.toFixed(4)),
n: _recent.length,
probabilityBasis: "decisive",
ts: (new Date).toISOString()
}));
}
} catch (_ce) {
engineDebug("global calibration metrics computation failed", {
error: _ce?.message || String(_ce)
});
}
try {
updateEnginePerformanceScore();
} catch (_pe) {
engineDebug("updateEnginePerformanceScore failed (post-calibration)", {
error: _pe?.message || String(_pe)
});
}
try {
let _ckpt = {};
try { _ckpt = JSON.parse(localStorage.getItem("BB_RETRAIN_CHECKPOINT") || "{}"); } catch (_ck) {}
if (!_ckpt || typeof _ckpt !== "object") _ckpt = {};
const _settledNow = getAllSettledTrackedPicks(), _nowSettled = _settledNow.length, _countedAt = (new Date).toISOString();
const _prevSettled = Number(_ckpt.settledCount || 0);
/* Design: results since the last start are counted by their time; the list itself holds at most 3,000. */
const _newSettled = _ckpt.ts ? _settledNow.filter(p => safeParseDate(p.settledAt) > safeParseDate(_ckpt.ts)).length : _nowSettled;
let _retrainEvery = 25;
try {
const _perf = JSON.parse(localStorage.getItem("BB_ENGINE_PERFORMANCE") || "null");
if (_perf && bbStrictFinite(_perf.score) && _perf.score < 60) _retrainEvery = 10;
} catch (_pf) {
engineDebug("BB_ENGINE_PERFORMANCE read failed (retrain interval check)", {
error: _pf?.message || String(_pf)
});
}
if (_newSettled >= _retrainEvery) {
setTimeout(() => {
bbClearOldLearnerLists();
/* Design: every league with results learns, not only the one on the screen; one after the other with a pause, so the phone stays quick */
const _leaguesDone = [...new Set(getAllTrackedPicksForReport().filter(p => p && (p.resultStatus === "win" || p.resultStatus === "loss")).map(p => normalizeLeagueKey(p.league)).filter(Boolean))];
const _list = { report: getAllTrackedPicksForReport(), learn: getLearningTrackedPicks() };
