/* PART of index.html. */
async function settleTrackedPick(signature, status) {
let pick = typeof findTrackedPickBySignature === "function" ? findTrackedPickBySignature(signature) : null;
if (!pick) {
const _sigMatch = p => p.signature === signature || typeof makeTrackedSignature === "function" && makeTrackedSignature(p) === signature;
pick = (AppState.tracker.state.activePicks || []).find(_sigMatch);
if (!pick) pick = (AppState.tracker.state.archivedPicks || []).find(_sigMatch);
}
if (!pick) {
trackerDebug("manual settle missed pick", {
signature: signature,
status: status
});
return false;
}
const score = await promptManualSettleValue(pick, status);
if (score === null) return false;
const _validation = bbValidateManualSettlementScore(pick, status, score);
if (!_validation.ok) {
alert(_validation.message);
return false;
}
return await applyManualSettlementToTrackedPick(signature, status, {
actualScore: String(score).trim()
});
}
async function settleTrackedPickManualFull(signature) {
const _sigMatch = p => p.signature === signature || typeof makeTrackedSignature === "function" && makeTrackedSignature(p) === signature;
let pick = AppState.tracker.state.activePicks.find(_sigMatch);
if (!pick) pick = AppState.tracker.state.archivedPicks.find(_sigMatch);
if (!pick) return;
const score = await promptManualSettleValue(pick, pick.resultStatus || "SETTLE");
if (score === null) return;
let _newClosing = null;
const _clvHint = pick.closingLine !== null && pick.closingLine !== undefined ? String(pick.closingLine) : "";
const closingLineInput = prompt(`Optional — Closing line for CLV tracking (leave blank to skip).\nPick line was: ${bbPublishedLine(pick)}`, _clvHint);
if (closingLineInput !== null && closingLineInput.trim() !== "") {
const _clText = closingLineInput.trim().replace(",", "."), _cl = /^[+-]?\d+(?:\.\d+)?$/.test(_clText) ? Number(_clText) : NaN;
if (!Number.isFinite(_cl) || _cl <= 0 && !/^(?:handicap|(?:q[1-4]|h[12])_hcp)$/.test(String(pick.marketKey || "").toLowerCase())) {
alert("The closing line must be a number, for example 164.5. Nothing was saved.");
return;
}
{
const _lp = bbPublishedLine(pick);
const _s = String(bbClvSide(pick) || "").toLowerCase();
_newClosing = { closingLine: _cl };
if (Number.isFinite(_lp) && typeof computeClv === "function") _newClosing.clv = computeClv(_s, _lp, _cl);
}
}
const rawResult = prompt("Type 'W' for Win, 'L' for Loss, 'P' for Push, or 'PENDING' to revert a mistake:", pick.resultStatus || "");
if (rawResult === null) return;
const result = rawResult.trim().toLowerCase();
if (!result) return;
const map = {
w: "win",
l: "loss",
p: "push",
win: "win",
loss: "loss",
push: "push",
pending: "pending"
};
let finalStatus = map[result];
if (!finalStatus) return alert("Invalid status.");
{
const _mk = String(pick.marketKey || pick.snapshot?.marketKey || "").toLowerCase();
const _scoreStr = String(score || "").trim();
const _hm = _scoreStr.match(/(-?\d+(?:\.\d+)?)\s*[-:]\s*(-?\d+(?:\.\d+)?)/);
if (_hm && _mk === "winner") {
const sHome = Number(_hm[1]), sAway = Number(_hm[2]);
const _side = String(pick.side || "").toLowerCase();
let autoGrade = null;
if (_side === "home" || _side === "away") {
if (sHome === sAway) autoGrade = "push"; else if (sHome > sAway) autoGrade = _side === "home" ? "win" : "loss"; else autoGrade = _side === "away" ? "win" : "loss";
}
if (autoGrade && finalStatus !== "pending" && autoGrade !== finalStatus) {
alert("Typed " + finalStatus.toUpperCase() + " contradicts score " + score + " (would be " + autoGrade.toUpperCase() + "). Settlement refused.");
return;
}
} else if ((finalStatus === "win" || finalStatus === "loss") && _scoreStr) {
const _act = typeof actualForMarket === "function" ? actualForMarket({
...pick,
actualScore: _scoreStr
}) : NaN;
const _line = Number(bbStrictFinite(pick.lineAtPick) ? pick.lineAtPick : pick.line);
const _side = String(pick.side || "").toLowerCase();
if (Number.isFinite(_act) && Number.isFinite(_line) && (_side === "over" || _side === "under")) {
let implied = "push";
if (_act > _line) implied = _side === "over" ? "win" : "loss"; else if (_act < _line) implied = _side === "under" ? "win" : "loss";
if (implied !== finalStatus) {
alert("Typed " + finalStatus.toUpperCase() + " contradicts score " + score + " vs line " + _line + " (would be " + implied.toUpperCase() + "). Settlement refused.");
return;
}
}
}
}
const _validation = bbValidateManualSettlementScore(pick, finalStatus, score);
if (!_validation.ok) {
alert(_validation.message);
return;
}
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
const reconciled = reconcileTrackerBucketConflicts(AppState.tracker.state.activePicks, AppState.tracker.state.archivedPicks);
AppState.tracker.state.activePicks = reconciled.activePicks;
AppState.tracker.state.archivedPicks = reconciled.archivedPicks;
if (normalizedStatus !== "pending") try { bbRecordSettledResults([ updatedPick ]); } catch (_ml) {}
if (normalizedStatus === "pending") try { bbForgetSettledResult(updatedPick); } catch (_ml2) {}
rebuildTrackerStats();
renderTrackedPicks();
trackerDebug("manual settle applied", {
league: touchedPick?.league || "",
eventId: touchedPick?.eventId || "",
market: touchedPick?.marketKey || "",
result: normalizedStatus,
line: touchedPick?.line,
retentionHours: TRACKER_SETTLED_VISIBLE_MS / (60 * 60 * 1e3),
bucket: "active_until_10h_after_settlement"
});
try {
clearTrackerFollowupRefresh();
if (g_trackerSaveTimer) {
clearTimeout(g_trackerSaveTimer);
g_trackerSaveTimer = null;
}
g_trackerSaveVersion = Math.max(g_trackerSaveVersion + 1, g_trackerPersistedVersion + 1);
} catch (_sv) {}
flushTrackerSave().then(() => renderTrackedPicks()).catch(err => {
console.error("[BB Engine] manual settle background sync failed", err);
trackerDebug("manual settle background sync failed — retry scheduled", {
result: normalizedStatus,
error: String(err?.message || err)
});
try {
scheduleTrackerSave(3e3);
} catch (_rs) {}
});
const _bbIdle = fn => typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, {
timeout: 3e3
}) : setTimeout(fn, 300);
if ([ "win", "loss", "push" ].includes(normalizedStatus) && updatedPick.snapshot) {
try {
_bbIdle(async () => {
try {
const _oosResult2 = runOutOfSampleValidation(updatedPick.league);
if (_oosResult2) {
persistOutOfSampleValidationResult(updatedPick.league, _oosResult2);
engineDebug("Out-of-sample validation result", _oosResult2);
}
if (typeof isTrackerConfigsView === "function" && isTrackerConfigsView()) renderConfigsPanel();
} catch (err) {
engineDebug("Retrospective analysis error", err.message);
}
});
} catch (_retroErr) {
engineDebug("Retrospective analysis outer error", {
error: _retroErr?.message || String(_retroErr)
});
}
}
return true;
}
