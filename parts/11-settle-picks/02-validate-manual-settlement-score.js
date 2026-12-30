/* PART of index.html. */
function isTrackerSupportedLeague(league) {
const k = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
return (typeof isAutoFetchLeague === "function" ? isAutoFetchLeague(k) : false) || typeof bbIsGenericSrFallbackLeague === "function" && bbIsGenericSrFallbackLeague(k);
}
function isWinnerMarketKey(mk) {
return String(mk || "").toLowerCase() === "winner";
}
/* the markets of shared/more-markets.js settled by hand: the points of that part of the game, one number, or YES or NO */
function bbMoreManual(mk, text) {
const d = MoreMarkets.def(mk), s = String(text == null ? "" : text).trim(), pair = /^(\d{1,3})\s*[-–:]\s*(\d{1,3})$/.exec(s), q = /^q([1-4])$/.exec(d.part || "");
if (d.kind === "yes") return /^yes$/i.test(s) ? { q: [ [ 1, 0 ], [ 1, 0 ], [ 1, 0 ], [ 1, 0 ] ] } : /^no$/i.test(s) ? { q: [ [ 1, 0 ], [ 0, 1 ], [ 1, 0 ], [ 1, 0 ] ] } : null;
if (d.stat) return /^\d{1,3}$/.test(s) ? { stat: { [d.stat]: Number(s) } } : null;
if (!pair) return null;
const two = [ Number(pair[1]), Number(pair[2]) ];
return q ? { q: [ 0, 1, 2, 3 ].map(i => i === Number(q[1]) - 1 ? two : [ 0, 0 ]) } : { [d.part]: two };
}
function manualSettlePlaceholder(pick) {
const mk = String(pick && (pick.marketKey || pick.snapshot?.marketKey) || "").toLowerCase();
if (MoreMarkets.has(mk)) return MoreMarkets.def(mk).kind === "yes" ? "YES or NO" : MoreMarkets.def(mk).stat ? "12" : "25-20";
if (isWinnerMarketKey(mk)) return "HOME/AWAY";
if (mk === "team_a" || mk === "team_b") return "84-82";
if (mk === "h1" || mk === "h1_team_a" || mk === "h1_team_b") return "42-40";
if (/^q[1-4]$/.test(mk)) return "44";
if (mk === "h2") return "82";
if (/^q1_team_[ab]$/.test(mk)) return "22";
if (mk === "hq") return "52";
if (mk === "lq") return "37";
return "84-82";
}
function manualSettleMarketLabel(pick) {
const name = String(pick && pick.marketName || pick && pick.marketKey || "Pick").split("<")[0].trim();
const pred = String(pick && pick.predictionText || "").trim();
return pred ? name + " · " + pred : name;
}
function combineManualTeamScores(rawA, rawB) {
const a = String(rawA == null ? "" : rawA).trim(), b = String(rawB == null ? "" : rawB).trim();
if (!a && !b) return "";
if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return null;
const na = Number(a), nb = Number(b);
if (!Number.isSafeInteger(na) || !Number.isSafeInteger(nb) || na < 0 || nb < 0) return null;
return na + " - " + nb;
}
function normalizeManualSettleValue(pick, raw) {
const s = String(raw == null ? "" : raw).trim();
if (!s) return "";
const _singleMk = String(pick && (pick.marketKey || pick.snapshot?.marketKey) || "").toLowerCase();
if (MoreMarkets.has(_singleMk)) return bbMoreManual(_singleMk, s) ? s.toUpperCase().replace(/\s*[-–:]\s*/, " - ") : null;
if (/^\d+$/.test(s) && /^(?:h2|q[1-4]|hq|lq|q1_team_[ab])$/.test(_singleMk)) {
const n = Number(s);
return Number.isSafeInteger(n) ? String(n) : null;
}
if (/^\d+\s*[-–:]\s*\d+$/.test(s)) {
const m = s.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
const a = Number(m[1]), b = Number(m[2]);
if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0) return null;
return a + " - " + b;
}
if (isWinnerMarketKey(pick && (pick.marketKey || pick.snapshot?.marketKey))) {
const u = s.toUpperCase().replace(/\s+/g, "");
if (u === "H" || u === "HOME") return "HOME";
if (u === "A" || u === "AWAY") return "AWAY";
return null;
}
return null;
}
function bbSetManualSettlementViewportLock(locked) {
const meta = document.querySelector('meta[name="viewport"]');
if (!meta) return;
const savedAttr = "data-bb-settle-viewport-original";
if (locked) {
if (!meta.hasAttribute(savedAttr)) meta.setAttribute(savedAttr, meta.getAttribute("content") || "width=device-width, initial-scale=1, viewport-fit=cover");
meta.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover");
} else if (meta.hasAttribute(savedAttr)) {
const originalContent = meta.getAttribute(savedAttr);
meta.setAttribute("content", originalContent || "width=device-width, initial-scale=1, viewport-fit=cover");
meta.removeAttribute(savedAttr);
}
}
function promptManualSettleValue(pick, status) {
return new Promise(resolve => {
const overlay = document.getElementById("manualSettleOverlay");
const titleEl = document.getElementById("manualSettleTitle");
const matchEl = document.getElementById("manualSettleMatch");
const marketEl = document.getElementById("manualSettleMarket");
const inputEl = document.getElementById("manualSettleInput");
const okBtn = document.getElementById("manualSettleOkBtn");
const cancelBtn = document.getElementById("manualSettleCancelBtn");
if (!overlay || !inputEl) {
resolve(null);
return;
}
const home = pick.homeTeam && (pick.homeTeam !== "—" && pick.homeTeam !== "NaN") ? pick.homeTeam : "A";
const away = pick.awayTeam && (pick.awayTeam !== "—" && pick.awayTeam !== "NaN") ? pick.awayTeam : "B";
const winner = isWinnerMarketKey(pick.marketKey || pick.snapshot?.marketKey);
const _mk = String(pick.marketKey || pick.snapshot?.marketKey || "").toLowerCase();
if (titleEl) titleEl.textContent = winner ? String(status || "SETTLE").toUpperCase() + " — Enter winner" : String(status || "SETTLE").toUpperCase() + " — Enter " + (({ h2: "second-half", hq: "highest-quarter", lq: "lowest-quarter", h1: "first-half", h1_team_a: "first-half", h1_team_b: "first-half", q1_team_a: "Q1", q1_team_b: "Q1" })[_mk] || (/^q[1-4]$/.test(_mk) ? _mk.toUpperCase() : "final")) + " score";
if (titleEl && MoreMarkets.has(_mk)) titleEl.textContent = String(status || "SETTLE").toUpperCase() + " — " + MoreMarkets.def(_mk).name;
if (matchEl) matchEl.textContent = home + " vs " + away;
if (marketEl) marketEl.textContent = manualSettleMarketLabel(pick);
inputEl.value = "";
inputEl.removeAttribute("aria-invalid");
inputEl.style.removeProperty("border-color");
inputEl.placeholder = manualSettlePlaceholder(pick);
const inA = document.getElementById("manualSettleInputA");
const inB = document.getElementById("manualSettleInputB");
const labA = document.getElementById("manualSettleLabelA");
const labB = document.getElementById("manualSettleLabelB");
if (labA) labA.textContent = home;
if (labB) labB.textContent = away;
if (inA) {
inA.value = "";
inA.style.removeProperty("border-color");
inA.removeAttribute("aria-invalid");
}
if (inB) {
inB.value = "";
inB.style.removeProperty("border-color");
inB.removeAttribute("aria-invalid");
}
[ inputEl, inA, inB ].filter(Boolean).forEach(field => {
field.style.setProperty("font-size", "16px", "important");
field.style.setProperty("-webkit-text-size-adjust", "100%");
field.style.setProperty("text-size-adjust", "100%");
field.style.setProperty("transform", "none");
});
bbSetManualSettlementViewportLock(true);
overlay.classList.add("open");
overlay.setAttribute("aria-hidden", "false");
const cleanup = function() {
try {
if (document.activeElement && overlay.contains(document.activeElement)) document.activeElement.blur();
} catch (_e) {}
overlay.classList.remove("open");
overlay.setAttribute("aria-hidden", "true");
bbSetManualSettlementViewportLock(false);
okBtn && okBtn.removeEventListener("click", onOk);
cancelBtn && cancelBtn.removeEventListener("click", onCancel);
overlay.removeEventListener("click", onBackdrop);
inputEl.removeEventListener("keydown", onKey);
[ "manualSettleInputA", "manualSettleInputB" ].forEach(id => {
const el = document.getElementById(id);
el && el.removeEventListener("keydown", onKey);
});
};
const onCancel = function() {
cleanup();
resolve(null);
};
const onOk = function() {
const _inA = document.getElementById("manualSettleInputA");
const _inB = document.getElementById("manualSettleInputB");
let teams = combineManualTeamScores(_inA && _inA.value, _inB && _inB.value);
if (teams === null) {
if (_inA) _inA.setAttribute("aria-invalid", "true");
if (_inB) _inB.setAttribute("aria-invalid", "true");
if (titleEl) titleEl.textContent = "Enter a whole number for both teams";
return;
}
if (teams && (_mk === "hq" || _mk === "lq" || MoreMarkets.has(_mk) && !MoreMarkets.def(_mk).part || _mk === "sweep")) {
if (!String(inputEl.value || "").trim()) {
if (titleEl) titleEl.textContent = _mk === "sweep" ? "Enter YES or NO below" : MoreMarkets.has(_mk) ? "Enter the one number below, not both team scores" : "Enter the one number of that quarter below, not both team scores";
return;
}
teams = "";
}
if (teams) {
if (/^(?:h2|q[1-4]|hq|lq|q1_team_[ab])$/.test(_mk)) teams = String(actualForMarket({ marketKey: _mk, actualScore: teams }));
cleanup();
resolve(teams);
return;
}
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
