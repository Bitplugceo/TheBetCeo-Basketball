/* PART of index.html. */
const side = String(pick && pick.side || "").toLowerCase();
if ([ "over", "under" ].includes(side)) {
if (Number.isFinite(actual) && !Number.isFinite(line)) return {
ok: false,
message: "The stored line is missing; the settlement cannot be verified."
};
if (!Number.isFinite(actual) || !Number.isFinite(line)) {
if (finalStatus === "push") return {
ok: false,
message: "Enter a numeric final score so the PUSH can be verified against the line."
};
} else {
let implied = "push";
if (actual > line) implied = side === "over" ? "win" : "loss"; else if (actual < line) implied = side === "under" ? "win" : "loss";
if (implied !== finalStatus) return {
ok: false,
message: `Entered ${finalStatus.toUpperCase()} contradicts score ${scoreText} vs line ${line}; score implies ${implied.toUpperCase()}.`
};
}
}
if (mk === "handicap" || mk === "w_ou") {
const sideToken = String(pick && pick.side || "").toLowerCase();
if (![ "home", "away" ].includes(sideToken)) return {
ok: false,
message: "This pick has no verifiable Team A/Team B side; use full re-settle with the fixture loaded."
};
const lineVal = bbStrictFinite(pick && pick.lineAtPick) ? Number(pick.lineAtPick) : bbStrictFinite(pick && pick.line) ? Number(pick.line) : NaN;
if (mk === "handicap") {
if (!pair) return {
ok: false,
message: "Enter the final score as Team A - Team B so the handicap settlement can be verified."
};
if (!Number.isFinite(lineVal)) return {
ok: false,
message: "The stored handicap line is missing; the settlement cannot be verified."
};
const teamAMargin = Number(pair[1]) - Number(pair[2]);
const cover = teamAMargin + lineVal;
const implied = cover === 0 ? "push" : cover > 0 === (sideToken === "home") ? "win" : "loss";
if (implied !== finalStatus) return {
ok: false,
message: `Entered ${finalStatus.toUpperCase()} contradicts the score: cover margin ${cover > 0 ? "+" : ""}${cover} vs line ${lineVal} implies ${implied.toUpperCase()}.`
};
return {
ok: true
};
}
if (!pair) return {
ok: false,
message: "Enter the final score as Team A - Team B so the Winner & Total settlement can be verified."
};
if (!Number.isFinite(lineVal)) return {
ok: false,
message: "The stored total line is missing; the settlement cannot be verified."
};
const teamAMargin = Number(pair[1]) - Number(pair[2]);
const total = Number(pair[1]) + Number(pair[2]);
const winnerWins = teamAMargin !== 0 && teamAMargin > 0 === (sideToken === "home");
const pickText = String(pick && (pick.predictionText || pick.displayPick || pick.pick) || "").toUpperCase();
const dirMatch = /\b(OVER|UNDER)\b/.exec(pickText);
const saved = String(pick && pick.wouDir || "").toUpperCase(), two = /\bOVER\b/.test(pickText) && /\bUNDER\b/.test(pickText);
const dir = saved === "OVER" || saved === "UNDER" ? saved : dirMatch && !two ? dirMatch[1] : "";
if (dir !== "OVER" && dir !== "UNDER") return {
ok: false,
message: "This pick has no verifiable Over/Under direction; the settlement cannot be checked."
};
let implied;
if (!winnerWins) implied = "loss"; else if (total === lineVal) implied = "push"; else {
const wentOver = total > lineVal;
implied = wentOver === (dir === "OVER") ? "win" : "loss";
}
if (implied !== finalStatus) return {
ok: false,
message: `Entered ${finalStatus.toUpperCase()} contradicts the score: winner leg ${winnerWins ? "wins" : "loses"}, total ${total} vs ${lineVal} with ${dir} implies ${implied.toUpperCase()}.`
};
return {
ok: true
};
}
return {
ok: true
};
}
