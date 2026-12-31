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
