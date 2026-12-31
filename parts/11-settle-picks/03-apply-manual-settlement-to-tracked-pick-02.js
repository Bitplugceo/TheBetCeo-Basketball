/* PART of index.html. */
const _livePick = {}; /* written with the settling, not before it */
if (_newClosing) Object.assign(_livePick, _newClosing);
await applyManualSettlementToTrackedPick(signature, finalStatus, {
actualScore: String(score || "").trim(),
closing: _livePick
});
}
async function applyManualSettlementToTrackedPick(signature, resultStatus, extras) {
const normalizedStatus = String(resultStatus || "").toLowerCase();
if (!signature || ![ "win", "loss", "push", "pending" ].includes(normalizedStatus)) return false;
const nowIso = (new Date).toISOString();
const extraScore = extras && extras.actualScore != null ? String(extras.actualScore).trim() : "";
let touchedPick = typeof findTrackedPickBySignature === "function" ? findTrackedPickBySignature(signature) : null;
const matchesSig = p => {
if (!p) return false;
if (touchedPick && p === touchedPick) return true;
return collectTrackedPickKeys(p).includes(String(signature));
};
const active = (AppState.tracker.state.activePicks || []).filter(p => {
if (matchesSig(p)) {
touchedPick = touchedPick || p;
return false;
}
return true;
});
const archived = (AppState.tracker.state.archivedPicks || []).filter(p => {
if (matchesSig(p)) {
touchedPick = touchedPick || p;
return false;
}
return true;
});
if (!touchedPick) {
alert("This pick is no longer in your list (deleted, perhaps on another phone). Nothing was saved.");
trackerDebug("manual settle apply missed pick", {
signature: signature,
result: normalizedStatus
});
return false;
}
const _wantScore = extraScore || touchedPick.actualScore;
const _writeScore = () => {
if (extras && extras.closing) Object.assign(touchedPick, extras.closing);
if (!extraScore) return;
touchedPick.actualScore = extraScore;
const _pair = /^(\d+)\s*[-–:]\s*(\d+)$/.exec(extraScore), _pmk = String(touchedPick.marketKey || "").toLowerCase();
if (_pair && touchedPick.gameScore) {
if (/^(?:ft|team_[ab]|winner|handicap|w_ou)$/.test(_pmk)) touchedPick.gameScore = { ...touchedPick.gameScore, a: Number(_pair[1]), b: Number(_pair[2]) }; else if (/^h1/.test(_pmk)) touchedPick.gameScore = { ...touchedPick.gameScore, h1a: Number(_pair[1]), h1b: Number(_pair[2]) };
}
};
if (normalizedStatus !== "pending") {
const _manualScoreCheck = bbValidateManualSettlementScore({ ...touchedPick, actualScore: _wantScore }, normalizedStatus, _wantScore);
if (!_manualScoreCheck || _manualScoreCheck.ok !== true) {
try {
trackerDebug("manual settle refused — final persistence validation failed", {
signature: signature,
result: normalizedStatus,
market: touchedPick.marketKey,
reason: _manualScoreCheck && _manualScoreCheck.message
});
} catch (_e) {}
return false;
}
}
if ((normalizedStatus === "win" || normalizedStatus === "loss") && !String(_wantScore || "").trim()) {
trackerDebug("manual settle refused — score missing", {
signature: signature,
result: normalizedStatus,
market: touchedPick.marketKey
});
return false;
}
_writeScore();
const updatedPick = ensureTrackedPickKeys({
...touchedPick,
resultStatus: normalizedStatus,
engineResultStatus: touchedPick.engineResultStatus || "pending",
settledAt: normalizedStatus === "pending" ? null : nowIso,
updatedAt: nowIso,
settlementSource: normalizedStatus === "pending" ? null : "manual",
manualSettlement: normalizedStatus !== "pending",
manualSettledAt: normalizedStatus === "pending" ? null : nowIso,
manualReopenedAt: normalizedStatus === "pending" ? nowIso : null,
settledVersion: normalizedStatus === "pending" ? null : ENGINE_MODEL_VERSION,
...normalizedStatus === "pending" ? { actualScore: "", gameScore: null } : {}
});
active.unshift(updatedPick);
AppState.tracker.state.archivedPicks = archived;
const _split = bbSplitActive(active);
bbArchiveActiveOverflow(_split.over);
AppState.tracker.state.activePicks = _split.keep;
const _manualArchiveRetention = bbTrackerRetainArchive(AppState.tracker.state.archivedPicks, AppState.tracker.state.lifetimeLedger, {
age: false,
deleted: AppState.tracker.state.deletedSignatures
});
AppState.tracker.state.archivedPicks = _manualArchiveRetention.kept;
AppState.tracker.state.lifetimeLedger = _manualArchiveRetention.ledger;
AppState.tracker.state.updatedAt = nowIso;
archiveExpiredTrackedPicks();
