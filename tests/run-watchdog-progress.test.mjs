import fs from "node:fs";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let pass = 0, fail = 0;
function ok(name, condition) {
  if (condition) pass++;
  else { fail++; console.error("FAIL:", name); }
}
function blockAfter(startText, endText) {
  const start = html.indexOf(startText);
  const end = start < 0 ? -1 : html.indexOf(endText, start);
  return start < 0 ? "" : html.slice(start, end < 0 ? html.length : end);
}
const watchdog = blockAfter("const BB_RUN_STALL_TIMEOUT_MS", "function bbRunRenderNaNTable");
const yieldFn = blockAfter("async function bbRunYieldToBrowser", "function bbQueueResultsAutoScroll");
const sim = blockAfter("window.__bbUnifiedMarketSimulation = await bbBuildUnifiedFullMarketSimulation", "engineDebug(\"unified full-market simulation\"");
const runFn = blockAfter("async function bbRunEngineImpl", "async function bbRunEngineImpl");
const finallyBlock = blockAfter("} finally {\nbbRunClearWatchdog(_bbRunId);", "function clearAll()");
ok("progress-aware watchdog repair marker exists", html.includes("BB-RUN-WATCHDOG-PROGRESS-V1"));
ok("watchdog measures inactivity (20 s without any progress), not total run time, and forgives a locked phone", watchdog.includes("const BB_RUN_STALL_TIMEOUT_MS = 20000") && watchdog.includes("document.hidden") && !html.includes("run stalled >45s"));
ok("watchdog renews by replacing the run's previous timer", watchdog.includes("bbRunClearWatchdog();") && watchdog.includes("state.timer = setTimeout"));
ok("watchdog checks run identity and active state before cancelling", watchdog.includes("window.__bbRunWatchdog !== state") && watchdog.includes("Number(window.__bbRunSeq) !== id") && watchdog.includes("!window.__engineRunInProgress"));
ok("watchdog failure records the stalled calculation stage", watchdog.includes("currentStage") && watchdog.includes("simulationProgress") && watchdog.includes("noProgressMs"));
ok("each major engine-stage yield renews the watchdog", yieldFn.includes("bbRunArmWatchdog(runId, message)"));
ok("unified simulation progress renews the watchdog", sim.includes('bbRunArmWatchdog(_bbRunId, "Unified market simulation " + pct + "%")'));
ok("completion clears only the current run's watchdog", html.includes("bbRunClearWatchdog(_bbRunId);"));
ok("old hard 45-second watchdog block is removed", !html.includes("let _runWatchdog = setTimeout") && !html.includes("}, 45e3);"));
ok("watchdog does not touch tracker persistence or prediction calculations", watchdog.includes("setStatusText") && !/pushTrackerStateToServer|computeFTProjection|bbBuildUnifiedFullMarketSimulation/.test(watchdog));
console.log("Run progress watchdog tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
