/* PART of index.html. */
const _wWentOver = _wTotal > marketLine;
if (Math.abs(_wTotal - marketLine) < 1e-9) {
if (_wWinnerWin) {
bbClearSideUnresolved(pick);
pick.actualScore = "Push (" + sHome + "-" + sAway + ")";
pick.engineResultStatus = "push";
return "push";
}
bbClearSideUnresolved(pick);
pick.actualScore = sHome + "-" + sAway + " (total " + _wTotal + ", line " + marketLine + ", winner leg lost on total push)";
pick.engineResultStatus = "loss";
return "loss";
}
const _wWin = _wWinnerWin && _wWentOver === _wOver;
bbClearSideUnresolved(pick);
pick.actualScore = sHome + "-" + sAway + " (total " + _wTotal + ", line " + marketLine + ")";
pick.engineResultStatus = _wWin ? "win" : "loss";
return _wWin ? "win" : "loss";
} else {
return "pending";
}
pick.actualScore = actual;
bbClearSideUnresolved(pick);
if (String(pick.side).toLowerCase() === "no_play") {
pick.engineResultStatus = "no_play_settled";
return "no_play_settled";
}
let pickSide = String(pick.side != null ? pick.side : "").toLowerCase();
if (pickSide.indexOf("over") < 0 && pickSide.indexOf("under") < 0) {
const fromText = typeof getPickSideFromText === "function" ? getPickSideFromText(pick.predictionText || pick.pick || "") : "";
if (fromText) pickSide = String(fromText).toLowerCase();
}
if (!Number.isFinite(actual) || !Number.isFinite(marketLine)) {
pick.engineResultStatus = "pending";
return "pending";
}
const said = /^(?:lean\s+)?(over|under)(?:\s*[+-]?\d+(?:\.\d+)?)?$/.exec(pickSide.trim());
const isOver = !!said && said[1] === "over";
const isUnder = !!said && said[1] === "under";
if (!isOver && !isUnder) {
pick.engineResultStatus = "invalid_side";
return "invalid_side";
}
let engineGrade = "push";
if (actual > marketLine) engineGrade = isOver ? "win" : "loss"; else if (actual < marketLine) engineGrade = isUnder ? "win" : "loss";
pick.engineResultStatus = engineGrade;
return engineGrade;
}
