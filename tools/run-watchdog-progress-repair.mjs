import fs from "node:fs";

const file = "index.html";
let page = fs.readFileSync(file, "utf8");
const marker = "BB-RUN-WATCHDOG-PROGRESS-V1";
if (page.includes(marker)) {
  console.log("Run progress watchdog repair already applied.");
  process.exit(0);
}
function replaceExactly(oldText, newText, label) {
  const count = page.split(oldText).length - 1;
  if (count !== 1) throw new Error(label + ": expected exactly one occurrence, found " + count);
  page = page.replace(oldText, newText);
}
function insertAfter(anchor, addition, label) {
  const count = page.split(anchor).length - 1;
  if (count !== 1) throw new Error(label + ": expected one insertion anchor, found " + count);
  page = page.replace(anchor, anchor + addition);
}

/* A. Use a stall deadline, not a hard total-run deadline. The unified simulation reports
   progress every 250 samples; each callback and each engine-stage yield renews this timer.
   A long but advancing simulation therefore cannot be cancelled just because it took >45s. */
const paintClock = "function bbRunPaintClock() {\nreturn typeof performance !== \"undefined\" && typeof performance.now === \"function\" ? performance.now() : Date.now();\n}";
const watchdogHelpers = [
  "",
  "/* BB-RUN-WATCHDOG-PROGRESS-V1: cancel only after 180s without stage or simulation progress. */",
  "const BB_RUN_STALL_TIMEOUT_MS = 180000;",
  "function bbRunClearWatchdog(runId) {",
  "  const active = window.__bbRunWatchdog;",
  "  if (!active || runId != null && Number(active.runId) !== Number(runId)) return false;",
  "  if (active.timer) clearTimeout(active.timer);",
  "  window.__bbRunWatchdog = null;",
  "  return true;",
  "}",
  "function bbRunArmWatchdog(runId, stage) {",
  "  const id = Number(runId);",
  "  if (!Number.isFinite(id) || id !== Number(window.__bbRunSeq) || !window.__engineRunInProgress) return false;",
  "  bbRunClearWatchdog();",
  "  const state = { runId: id, stage: String(stage || \"Prediction calculation\"), armedAt: Date.now(), timer: null };",
  "  state.timer = setTimeout(function () {",
  "    if (window.__bbRunWatchdog !== state || Number(window.__bbRunSeq) !== id || !window.__engineRunInProgress) return;",
  "    window.__bbRunWatchdog = null;",
  "    const timing = window.__bbLastRunTiming && window.__bbLastRunTiming.runId === id ? window.__bbLastRunTiming : null;",
  "    const currentStage = String(timing && timing.currentStage || state.stage || \"Unknown stage\");",
  "    const noProgressMs = Math.max(0, Date.now() - state.armedAt);",
  "    window.__bbRunSeq = (window.__bbRunSeq || 0) + 1;",
  "    window.__engineRunInProgress = false;",
  "    const button = document.getElementById(\"runBtn\");",
  "    if (button) button.disabled = false;",
  "    const table = document.getElementById(\"results\");",
  "    if (table) { table.removeAttribute(\"aria-busy\"); showRunError(table, \"Run stopped because the engine made no progress for 180 seconds at: \" + currentStage + \". Check Debug before retrying.\"); }",
  "    engineDebug(\"run watchdog: no calculation progress for 180s; run safely abandoned\", { runId: id, stage: currentStage, noProgressMs: noProgressMs, lastProgressAt: timing && timing.lastStageAt || null, simulationProgress: timing && timing.simulationProgress || null });",
  "    setStatusText(\"⚠ Run stalled at \" + currentStage + \" — check Debug before retrying.\", \"err\");",
  "    bbRunHideProgress();",
  "  }, BB_RUN_STALL_TIMEOUT_MS);",
  "  window.__bbRunWatchdog = state;",
  "  return true;",
  "}"
].join("\n");
insertAfter(paintClock, watchdogHelpers, "run watchdog helper insertion");

/* B. Every major calculation stage renews the no-progress deadline. */
replaceExactly(
  'async function bbRunYieldToBrowser(table, message, runId) {\nif (runId != null && runId !== window.__bbRunSeq) return false;\nbbRunProgressRow(table, message);',
  'async function bbRunYieldToBrowser(table, message, runId) {\nif (runId != null && runId !== window.__bbRunSeq) return false;\nif (runId != null) bbRunArmWatchdog(runId, message);\nbbRunProgressRow(table, message);',
  "stage progress renews run watchdog"
);

/* C. Remove the unconditional 45-second abort that invalidated healthy runs. */
replaceExactly(
  'let _runWatchdog = setTimeout(() => {\n_runWatchdog = null;\ntry {\nwindow.__bbRunSeq = (window.__bbRunSeq || 0) + 1;\nwindow.__engineRunInProgress = false;\nconst _rb = document.getElementById("runBtn");\nif (_rb) _rb.disabled = false;\nengineDebug("run watchdog: run stalled >45s, Run button released");\nsetStatusText("⚠ Run stalled — button released. Tap Run again.", "err");\n} catch (_w) {}\n}, 45e3);',
  'bbRunArmWatchdog(_bbRunId, "Run clicked");',
  "remove hard 45-second run cancellation"
);

/* D. The expensive unified simulation reports every 250 samples. Treat each report as
   genuine forward progress, including when the simulation lasts several minutes. */
replaceExactly(
  'onProgress: function(progress) {\nif (_bbRunAbandoned()) return;\nvar pct = Math.max(0, Math.min(100, Math.round(Number(progress && progress.fraction || 0) * 100)));',
  'onProgress: function(progress) {\nif (_bbRunAbandoned()) return;\nvar pct = Math.max(0, Math.min(100, Math.round(Number(progress && progress.fraction || 0) * 100)));\nbbRunArmWatchdog(_bbRunId, "Unified market simulation " + pct + "%");',
  "simulation progress renews watchdog"
);

/* E. Clear only this run's timer on normal completion. Do not clear a newer run's timer. */
replaceExactly(
  'if (_runWatchdog) {\nclearTimeout(_runWatchdog);\n_runWatchdog = null;\n}',
  'bbRunClearWatchdog(_bbRunId);',
  "clear progress watchdog on completion"
);

/* F. Add an audit marker after successful replacements. */
if (!page.includes("</body>")) throw new Error("HTML closing body tag not found.");
page = page.replace("</body>", "\n<!-- " + marker + " -->\n</body>");
fs.writeFileSync(file, page, "utf8");
console.log("Applied progress-aware run watchdog: 180s inactivity timeout, stage heartbeats, simulation-progress heartbeats, safe run-specific cleanup.");
