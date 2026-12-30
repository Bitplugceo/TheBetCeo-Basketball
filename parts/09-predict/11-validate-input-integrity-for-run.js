/* PART of index.html. */
function validateInputIntegrityForRun(extracted) {
const errors = [];
const root = (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const parsed = extracted?.parsed || {};
const minGames = 5;
const series = key => Array.isArray(parsed[key]) ? parsed[key].filter(v => bbStrictFinite(v)) : [];
[ "A", "B" ].forEach(side => {
const pre = side === "A" ? "a" : "b";
const ctx = root?.[side] || {};
const integ = ctx.inputIntegrity;
const source = getResolvedInputSource(side, root);
const ftScored = series(pre + "FTScored");
const ftAllowed = series(pre + "FTAllowed");
if (!parsed[pre + "FTScored"]?.err && !parsed[pre + "FTAllowed"]?.err) {
if (ftScored.length !== ftAllowed.length) {
errors.push("Team " + side + ": FT scored and allowed series must have equal length (" + ftScored.length + " vs " + ftAllowed.length + ").");
}
if (Math.min(ftScored.length, ftAllowed.length) < minGames) {
errors.push("Team " + side + ": FT input requires at least 5 paired values; found " + Math.min(ftScored.length, ftAllowed.length) + ".");
}
}
const h1Scored = series(pre + "1HScored");
const h1Allowed = series(pre + "1HAllowed");
const h1Supplied = h1Scored.length > 0 || h1Allowed.length > 0 || Array.isArray(parsed[pre + "1HScored"]) || Array.isArray(parsed[pre + "1HAllowed"]);
if (h1Supplied && !parsed[pre + "1HScored"]?.err && !parsed[pre + "1HAllowed"]?.err) {
if (h1Scored.length !== h1Allowed.length) {
errors.push("Team " + side + ": 1H scored and allowed series must have equal length (" + h1Scored.length + " vs " + h1Allowed.length + ").");
}
if (Math.min(h1Scored.length, h1Allowed.length) < minGames) {
errors.push("Team " + side + ": 1H input requires at least 5 paired values when supplied; found " + Math.min(h1Scored.length, h1Allowed.length) + ".");
}
if ((source === "manual" || source === "user") && (h1Scored.length !== ftScored.length || h1Allowed.length !== ftAllowed.length)) {
errors.push("Team " + side + ": manual H1 and FT score lists must contain the same number of event-aligned values.");
} else if (h1Scored.length === ftScored.length && h1Allowed.length === ftAllowed.length && (h1Scored.some((v, i) => v > ftScored[i]) || h1Allowed.some((v, i) => v > ftAllowed[i]))) {
errors.push("Team " + side + ": a first-half score exceeds its corresponding full-game score.");
}
}
if (source !== "manual" && source !== "user" && source !== "mixed") {
const rows = Array.isArray(integ?.overallGameRows) ? integ.overallGameRows : Array.isArray(ctx?.overall?.gameRows5) ? ctx.overall.gameRows5 : [];
const hasCanonicalLedger = !!(integ && rows.length);
if (!hasCanonicalLedger) {
errors.push("Team " + side + ": fetched history is missing its required canonical event ledger.");
} else {
if (!integ.overallAligned) errors.push("Team " + side + ": fetched event alignment failed.");
if (Number(integ.completeOverall || 0) < minGames || rows.length < minGames) errors.push("Team " + side + ": fewer than " + minGames + " complete aligned games are available.");
const rowIds = new Set;
rows.forEach(r => {
if (r?.eventId) rowIds.add(String(r.eventId));
});
if (rowIds.size !== rows.length) errors.push("Team " + side + ": canonical game-row event IDs are missing or duplicated.");
const _sourceName = String(source || "").toLowerCase();
const _expectedProvider = _sourceName.includes("ncaa") ? "ncaa-api" : _sourceName.includes("espn") ? "espn" : _sourceName.includes("sportradar") ? "sportradar" : _sourceName.includes("kbl") ? "kbl" : _sourceName.includes("euro") ? "euroleague" : _sourceName.includes("sofa") ? "sofascore" : null;
const _competitionIds = new Set(rows.map(r => String(r?.competitionId || "").trim()).filter(Boolean));
const _teamIds = new Set(rows.map(r => String(r?.teamId || "").trim()).filter(Boolean));
const _selTeamId = String((typeof selectedTeamIds !== "undefined" && selectedTeamIds ? selectedTeamIds[side] : "") || ctx?.teamId || "").trim();
const _selLeagueKey = String((typeof document !== "undefined" && document.getElementById("leagueSelect") ? document.getElementById("leagueSelect").value : "") || "").trim();
const _leagueMatches = rows.map(r => bbLedgerRowHasVerifiedCompetition(r, _selLeagueKey));
const _rowHasIdentity = rows.map((r, i) => _leagueMatches[i] === true);
const _validMixedLeagueCompetitions = _competitionIds.size > 0 && rows.every((r, i) => _rowHasIdentity[i]);
if (_teamIds.size !== 1) errors.push("Team " + side + ": canonical rows mix team identities.");
if (rows.some((r, i) => !_rowHasIdentity[i])) errors.push("Team " + side + ": one or more canonical rows lack verified event competition identity or a valid competition-season feed scope."); else if (_competitionIds.size > 1 && !_validMixedLeagueCompetitions) errors.push("Team " + side + ": canonical rows mix competition identities outside the selected league.");
if (!_selTeamId) errors.push("Team " + side + ": no selected team ID is available to verify the fetched ledger against."); else if (!rows.every(r => String(r?.teamId || "").trim().toUpperCase() === _selTeamId.toUpperCase())) errors.push("Team " + side + ": the fetched ledger belongs to a different team than the one selected.");
if (!_selLeagueKey) errors.push("Team " + side + ": no selected league is available to verify the fetched ledger against."); else if (rows.some((r, i) => !_leagueMatches[i])) errors.push("Team " + side + ": the fetched ledger belongs to a different or unverified competition than the selected league.");
const rowComplete = rows.every((r, i) => {
const validDate = !!r?.date && Date.parse(r.date) <= Date.now();
const _rowProvider = String(r?.provider || "").toLowerCase();
const _providerAllowed = [ "espn", "sportradar", "kbl", "euroleague", "ncaa-api" ].includes(_rowProvider) || _rowProvider === "sofascore" && _sourceName === "sofascore";
const validIdentity = _rowHasIdentity[i] && !!r?.teamId && !!r?.opponentId && String(r.teamId) !== String(r.opponentId) && r.completed === true && _providerAllowed && (!_expectedProvider || _expectedProvider === _rowProvider);
const validFullScores = [ r?.myFT, r?.oppFT ].every(v => Number.isInteger(v) && v > 0 && v <= 250);
const validRegulation = r?.regulationScoreVerified === true ? [ r.regulationScore, r.opponentRegulationScore ].every(v => Number.isInteger(v) && v > 0) && r.regulationScore <= r.myFT && r.opponentRegulationScore <= r.oppFT : r.regulationScore == null && r.opponentRegulationScore == null || r.regulationScore === r.myFT && r.opponentRegulationScore === r.oppFT;
const validScores = validFullScores && validRegulation;
const validH1 = r.h1 == null && r.oh1 == null || Number.isInteger(r.h1) && Number.isInteger(r.oh1) && r.h1 > 0 && r.oh1 > 0 && r.h1 <= r.myFT && r.oh1 <= r.oppFT;
return !!r?.eventId && validDate && validIdentity && validScores && validH1;
});
if (!rowComplete) errors.push("Team " + side + ": at least one canonical game row lacks verified event/team/competition provenance or has an invalid score relationship.");
const rowFtAligned = rows.length === ftScored.length && rows.length === ftAllowed.length && rows.every((r, i) => r.myFT === ftScored[i] && r.oppFT === ftAllowed[i]);
if (!rowFtAligned) errors.push("Team " + side + ": canonical FT rows do not match the exact visible/model FT input order and values.");
const rowH1 = Array.isArray(integ?.h1GameRows) ? integ.h1GameRows : rows.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1));
if ((h1Scored.length || h1Allowed.length) && (h1Scored.length !== h1Allowed.length || rowH1.length !== h1Scored.length || rowH1.length !== h1Allowed.length || rowH1.some((r, i) => r.h1 !== h1Scored[i] || r.oh1 !== h1Allowed[i]) || new Set(rowH1.map(r => String(r?.eventId || ""))).size !== rowH1.length || rowH1.some(r => { const source = String(r?.provider || "").toLowerCase(); return !r?.eventId || !(Date.parse(r?.date || "") <= Date.now()) || !bbLedgerRowHasVerifiedCompetition(r, _selLeagueKey) || !r?.teamId || String(_selTeamId || "").trim() && String(r.teamId).trim().toUpperCase() !== String(_selTeamId).trim().toUpperCase() || !r?.opponentId || String(r.teamId) === String(r.opponentId) || r.completed !== true || !([ "espn", "sportradar", "kbl", "euroleague", "ncaa-api" ].includes(source) || source === "sofascore" && _sourceName === "sofascore") || !!_expectedProvider && _expectedProvider !== source; }))) {
const _h1MismatchAt = rowH1.findIndex((r, i) => !r || r.h1 !== h1Scored[i] || r.oh1 !== h1Allowed[i]);
const _h1Reason = _h1MismatchAt >= 0 ? " first mismatch at index " + _h1MismatchAt + ": ledger=" + String(rowH1[_h1MismatchAt]?.h1) + "/" + String(rowH1[_h1MismatchAt]?.oh1) + ", inputs=" + String(h1Scored[_h1MismatchAt]) + "/" + String(h1Allowed[_h1MismatchAt]) : " ledger rows=" + rowH1.length + ", input rows=" + h1Scored.length;
errors.push("Team " + side + ": independent canonical H1 rows do not match the exact H1 input order, identity and values;" + _h1Reason + ".");
}
}
}
});
return {
ok: errors.length === 0,
errors: errors
};
}
function validateExtractedInputs(extracted, league) {
const errors = [];
if (!league) return {
ok: false,
errorHtml: "⚠ Select a league first."
};
const {parsed: parsed} = extracted;
const normA = normalizeTeamName(document.getElementById("teamAName")?.value || "");
const normB = normalizeTeamName(document.getElementById("teamBName")?.value || "");
const tAId = String(selectedTeamIds?.A || "");
const tBId = String(selectedTeamIds?.B || "");
if (tAId && tAId === tBId || normA && normA === normB) errors.push("Team A and Team B cannot be the same team.");
function chk(s, lbl) {
if (s?.err) {
const _esc = typeof escapeHtml === "function" ? escapeHtml(String(s.err)) : String(s.err).replace(/[&<>"']/g, function(c) {
return {
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;",
"'": "&#39;"
}[c];
});
errors.push(`<b>${lbl}:</b> ${_esc}`);
}
}
const prettySeriesLabel = key => {
const labels = {
aFTScored: "Team A FT Scored",
aFTAllowed: "Team A FT Allowed",
bFTScored: "Team B FT Scored",
bFTAllowed: "Team B FT Allowed",
a1HScored: "Team A 1H Scored",
a1HAllowed: "Team A 1H Allowed",
b1HScored: "Team B 1H Scored",
b1HAllowed: "Team B 1H Allowed",
aFTH2H: "Team A FT Head-to-Head",
bFTH2H: "Team B FT Head-to-Head",
a1HH2H: "Team A 1H Head-to-Head",
b1HH2H: "Team B 1H Head-to-Head",
a2HScored: "Team A 2H Scored",
a2HAllowed: "Team A 2H Allowed",
b2HScored: "Team B 2H Scored",
b2HAllowed: "Team B 2H Allowed"
};
return labels[String(key || "")] || "Input series " + String(key || "unknown");
};
Object.entries(parsed || {}).forEach(([key, value]) => chk(value, prettySeriesLabel(key)));
const lineWarnings = validateLinesFromExtracted(league, extracted.lines || {});
if (errors.length) return {
ok: false,
errorHtml: "⚠ <b>Input Errors:</b><br>" + errors.join("<br>"),
warnings: lineWarnings
};
return {
ok: true,
warnings: lineWarnings
};
}
try {
if (typeof computeFTProjection === "function") window.computeFTProjection = computeFTProjection;
if (typeof compute1HProjection === "function") window.compute1HProjection = compute1HProjection;
if (typeof getPick === "function") window.getPick = getPick;
if (typeof getConfidenceGrade === "function") window.getConfidenceGrade = getConfidenceGrade;
if (typeof getH2HWeight === "function") window.getH2HWeight = getH2HWeight;
if (typeof buildConfidenceFeatures === "function") window.buildConfidenceFeatures = buildConfidenceFeatures;
if (typeof resolveConfidenceGradeFromWinProbability === "function") window.resolveConfidenceGradeFromWinProbability = resolveConfidenceGradeFromWinProbability;
if (typeof filterEventsAsOf === "function") window.filterEventsAsOf = filterEventsAsOf;
} catch (_exposeErr) {}
function bbRunPaintClock() {
return typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
}
const BB_RUN_STALL_TIMEOUT_MS = 20000;
function bbRunClearWatchdog(runId) {
  const active = window.__bbRunWatchdog;
  if (!active || runId != null && Number(active.runId) !== Number(runId)) return false;
  if (active.timer) clearTimeout(active.timer);
  window.__bbRunWatchdog = null;
  return true;
}
function bbRunArmWatchdog(runId, stage) {
  const id = Number(runId);
  if (!Number.isFinite(id) || id !== Number(window.__bbRunSeq) || !window.__engineRunInProgress) return false;
  bbRunClearWatchdog();
  const state = { runId: id, stage: String(stage || "Prediction calculation"), armedAt: Date.now(), timer: null };
  state.timer = setTimeout(function () {
    if (window.__bbRunWatchdog !== state || Number(window.__bbRunSeq) !== id || !window.__engineRunInProgress) return;
    /* Design: a phone that was locked or in another app stops the page's clock; that is not a stalled run, so it is given its time again. */
    if (document.hidden || Date.now() - state.armedAt > BB_RUN_STALL_TIMEOUT_MS + 3000) { bbRunArmWatchdog(id, state.stage); return; }
    window.__bbRunWatchdog = null;
    const timing = window.__bbLastRunTiming && window.__bbLastRunTiming.runId === id ? window.__bbLastRunTiming : null;
    const currentStage = String(timing && timing.currentStage || state.stage || "Unknown stage");
    const noProgressMs = Math.max(0, Date.now() - state.armedAt);
    window.__bbRunSeq = (window.__bbRunSeq || 0) + 1;
    window.__engineRunInProgress = false;
    const button = document.getElementById("runBtn");
    if (button) button.disabled = false;
    const table = document.getElementById("results");
    if (table) { table.removeAttribute("aria-busy"); showRunError(table, "Run stopped because the engine made no progress for 20 seconds at: " + currentStage + ". Check Debug before retrying."); }
    engineDebug("run watchdog: no calculation progress for 20s; run safely abandoned", { runId: id, stage: currentStage, noProgressMs: noProgressMs, lastProgressAt: timing && timing.lastStageAt || null, simulationProgress: timing && timing.simulationProgress || null });
    setStatusText("⚠ Run stalled at " + currentStage + " — check Debug before retrying.", "err");
    bbRunHideProgress();
  }, BB_RUN_STALL_TIMEOUT_MS);
  window.__bbRunWatchdog = state;
  return true;
}
function bbRunRenderNaNTable(table, league) {
if (!table) return;
const labels = {
ft: "FT Total",
h1: "1H Total",
h2: "2H Total",
team_a: "Team A Total",
team_b: "Team B Total",
h1_team_a: "Team A 1H",
h1_team_b: "Team B 1H",
handicap: "FT Handicap",
w_ou: "Winner & Total",
q1: "Q1 Total O/U",
q2: "Q2 Total O/U",
q3: "Q3 Total O/U",
q4: "Q4 Total O/U",
q1_team_a: "Team A Q1",
q1_team_b: "Team B Q1",
hq: "Highest Quarter O/U",
lq: "Lowest Quarter O/U"
};
const order = {
ft: 1,
h1: 2,
team_a: 3,
team_b: 4,
h1_team_a: 5,
h1_team_b: 6,
h2: 7,
handicap: 8,
w_ou: 9,
q1: 10,
q1_team_a: 11,
q1_team_b: 12,
q2: 13,
q3: 14,
q4: 15,
hq: 16,
lq: 17
};
let marketKeys = [];
try {
const allowed = typeof getAllowedMarketsForLeague === "function" ? getAllowedMarketsForLeague(league) : null;
marketKeys = allowed && typeof allowed[Symbol.iterator] === "function" ? Array.from(allowed) : [ "ft", "h1", "team_a", "team_b" ];
} catch (_marketListError) {
marketKeys = [ "ft", "h1", "team_a", "team_b" ];
}
marketKeys = marketKeys.filter(marketKey => marketKey !== "q1_team_a" && marketKey !== "q1_team_b");
marketKeys.sort((a, b) => (order[a] || 99) - (order[b] || 99));
const header = document.createElement("tr");
[ "Pick", "Projection", "Edge", "Model Grade", "Prediction" ].forEach(label => {
const th = document.createElement("th");
th.textContent = label;
header.appendChild(th);
});
const fragment = document.createDocumentFragment();
fragment.appendChild(header);
marketKeys.forEach(marketKey => {
const row = document.createElement("tr");
row.setAttribute("data-bb-market-key", String(marketKey));
const pickCell = document.createElement("td");
pickCell.textContent = labels[marketKey] || String(marketKey || "").toUpperCase();
row.appendChild(pickCell);
[ "Projection", "Edge", "Model Grade", "Prediction" ].forEach(label => {
const cell = document.createElement("td");
cell.textContent = "NaN";
row.appendChild(cell);
});
fragment.appendChild(row);
});
table.replaceChildren(fragment);
table.classList.add("bb-run-pending");
table.style.display = "table";
table.setAttribute("aria-busy", "true");
}
function bbRunProgressRow(table) {
if (!table || typeof table.querySelector !== "function") return;
const stale = table.querySelector("tr[data-bb-run-progress='1']");
if (stale && typeof stale.remove === "function") stale.remove();
}
async function bbRunYieldToBrowser(table, message, runId) {
if (runId != null && runId !== window.__bbRunSeq) return false;
if (runId != null) bbRunArmWatchdog(runId, message);
bbRunProgressRow(table, message);
const timing = window.__bbLastRunTiming;
const now = bbRunPaintClock();
if (timing && timing.runId === runId) {
if (timing.lastStageAt != null) timing.stages.push({
name: timing.currentStage || "previous",
durationMs: Math.max(0, now - timing.lastStageAt)
});
timing.currentStage = String(message || "stage");
timing.lastStageAt = now;
}
await new Promise(resolve => {
if (typeof MessageChannel === "function") {
try {
const ch = new MessageChannel;
ch.port1.onmessage = () => {
try {
ch.port1.close();
} catch (_c) {}
resolve();
};
ch.port2.postMessage(0);
} catch (_mc) {
setTimeout(resolve, 0);
}
} else setTimeout(resolve, 0);
});
return runId == null || runId === window.__bbRunSeq;
}
function bbQueueResultsAutoScroll(behavior) {
try {
const target = document.querySelector(".table-wrap") || document.getElementById("results");
if (!target) return;
const moveToResults = () => {
try {
target.scrollIntoView({
behavior: behavior || "smooth",
block: "start",
inline: "nearest"
});
} catch (_scrollOptionsError) {
try {
target.scrollIntoView(true);
} catch (_scrollFallbackError) {}
}
};
if (typeof requestAnimationFrame === "function") requestAnimationFrame(moveToResults); else setTimeout(moveToResults, 0);
} catch (_queueScrollError) {}
}
function bbRunShowProgress() {
try {
if (window.__bbRunNoteTimer) {
clearTimeout(window.__bbRunNoteTimer);
window.__bbRunNoteTimer = null;
}
const t = document.getElementById("results");
const league = document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value || typeof AppState !== "undefined" && AppState.context && AppState.context.data && AppState.context.data.league || "";
if (t) {
bbRunRenderNaNTable(t, league);
bbQueueResultsAutoScroll("smooth");
}
} catch (_e) {}
}
function bbRunHideProgress() {
try {
const _t = document.getElementById("results");
if (_t) { _t.removeAttribute("aria-busy"); _t.classList.remove("bb-run-pending"); }
if (window.__bbRunNoteTimer) {
clearTimeout(window.__bbRunNoteTimer);
window.__bbRunNoteTimer = null;
}
} catch (_e) {}
}
