/* PART of index.html. */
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
