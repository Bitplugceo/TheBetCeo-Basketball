/* PART of index.html. */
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
