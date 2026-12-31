/* PART of index.html. */
const norm = normalizeManualSettleValue(pick, inputEl.value);
if (norm === null) {
inputEl.setAttribute("aria-invalid", "true");
inputEl.placeholder = manualSettlePlaceholder(pick);
if (titleEl) titleEl.textContent = "\u201c" + inputEl.value.trim() + "\u201d cannot be used. Enter " + manualSettlePlaceholder(pick);
return;
}
cleanup();
resolve(norm);
};
const onBackdrop = function(e) {
if (e.target === overlay) onCancel();
};
const onKey = function(e) {
if (e.key === "Enter") onOk();
if (e.key === "Escape") onCancel();
};
okBtn && okBtn.addEventListener("click", onOk);
cancelBtn && cancelBtn.addEventListener("click", onCancel);
overlay.addEventListener("click", onBackdrop);
inputEl.addEventListener("keydown", onKey);
[ "manualSettleInputA", "manualSettleInputB" ].forEach(id => {
const el = document.getElementById(id);
el && el.addEventListener("keydown", onKey);
});
});
}
function bbValidateManualSettlementScore(pick, status, score) {
const finalStatus = String(status || "").toLowerCase();
if (![ "win", "loss", "push" ].includes(finalStatus)) return {
ok: true
};
const mk = String(pick && (pick.marketKey || pick.snapshot?.marketKey) || "").toLowerCase();
const scoreText = String(score == null ? "" : score).trim();
if (MoreMarkets.has(mk)) {
const game = bbMoreManual(mk, scoreText), res = game ? MoreMarkets.result(mk, MoreMarkets.words(pick), game) : undefined, implied = res === true ? "win" : res === false ? "loss" : res === null ? "push" : "";
if (!implied) return { ok: false, message: "Enter " + manualSettlePlaceholder(pick) + (MoreMarkets.def(mk).part && mk !== "sweep" ? ": the points of that part of the game, Team A first." : ".") };
return implied === finalStatus ? { ok: true } : { ok: false, message: `Entered ${finalStatus.toUpperCase()} contradicts ${scoreText}; it implies ${implied.toUpperCase()}.` };
}
const isSingleScoreMarket = /^(?:h2|q[1-4]|hq|lq|q1_team_[ab])$/.test(mk);
const isPairScoreMarket = /^(?:ft|h1|team_a|team_b|h1_team_a|h1_team_b|winner)$/.test(mk);
const isWinnerAlias = mk === "winner" && /^(?:home|away|h|a)$/i.test(scoreText);
if (isSingleScoreMarket && (!/^\d+$/.test(scoreText) || !Number.isSafeInteger(Number(scoreText)))) return {
ok: false,
message: "Enter one non-negative whole-number score for this period market."
};
if (isPairScoreMarket && !/^\d+\s*[-–:]\s*\d+$/.test(scoreText) && !isWinnerAlias) return {
ok: false,
message: "Enter two non-negative whole-number scores separated by a hyphen, or HOME/AWAY for a winner market."
};
if (mk === "winner" && isWinnerAlias) {
const enteredSide = /^(?:home|h)$/i.test(scoreText) ? "home" : "away";
const selectedSide = String(pick && pick.side || "").toLowerCase();
if (![ "home", "away" ].includes(selectedSide)) return {
ok: false,
message: "The selected winner side is unresolved; manual settlement is rejected until the fixture side is verified."
};
if (finalStatus === "push") return {
ok: false,
message: "A HOME/AWAY winner alias cannot verify a PUSH; enter the final score."
};
const implied = enteredSide === selectedSide ? "win" : "loss";
if (implied !== finalStatus) return {
ok: false,
message: `Entered ${finalStatus.toUpperCase()} contradicts winner selection ${scoreText}.`
};
return {
ok: true
};
}
const pair = scoreText.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
if (pair && !(Number.isSafeInteger(Number(pair[1])) && Number.isSafeInteger(Number(pair[2])))) return { ok: false, message: "Enter two whole-number scores." };
if (pair && Number(pair[1]) === Number(pair[2]) && [ "winner", "handicap", "w_ou" ].includes(mk)) return { ok: false, message: "A basketball game never ends in a tie. Enter the final score." };
if (mk === "winner" && pair) {
const h = Number(pair[1]), a = Number(pair[2]);
const side = String(pick.side || "").toLowerCase();
if (!Number.isFinite(h) || !Number.isFinite(a)) return {
ok: false,
message: "The winner score is invalid; enter two non-negative whole-number scores."
};
if (![ "home", "away" ].includes(side)) return {
ok: false,
message: "The selected winner side is unresolved; manual settlement is rejected until the fixture side is verified."
};
const implied = h === a ? "push" : h > a === (side === "home") ? "win" : "loss";
if (implied !== finalStatus) return {
ok: false,
message: `Entered ${finalStatus.toUpperCase()} contradicts score ${scoreText}; score implies ${implied.toUpperCase()}.`
};
return {
ok: true
};
}
const actual = typeof actualForMarket === "function" ? actualForMarket({
...pick,
actualScore: scoreText
}) : NaN;
const line = bbStrictFinite(pick && pick.lineAtPick) ? Number(pick.lineAtPick) : bbStrictFinite(pick && pick.line) ? Number(pick.line) : NaN;
