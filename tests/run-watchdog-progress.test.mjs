/* LOCKED NOTES of the second round: LOCKED #1534 (issue 840) */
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
ok("watchdog measures inactivity (20 s without any progress), not total run time, and forgives a locked phone", watchdog.includes("const BB_RUN_STALL_TIMEOUT_MS = 20000") && watchdog.includes("document.hidden") && !html.includes("run stalled >45s"));
ok("watchdog renews by replacing the run's previous timer", watchdog.includes("bbRunClearWatchdog();") && watchdog.includes("state.timer = setTimeout"));
ok("watchdog checks run identity and active state before cancelling", watchdog.includes("window.__bbRunWatchdog !== state") && watchdog.includes("Number(window.__bbRunSeq) !== id") && watchdog.includes("!window.__engineRunInProgress"));
ok("watchdog failure records the stalled calculation stage", watchdog.includes("currentStage") && watchdog.includes("simulationProgress") && watchdog.includes("noProgressMs"));
ok("each major engine-stage yield renews the watchdog", yieldFn.includes("bbRunArmWatchdog(runId, message)"));
ok("unified simulation progress renews the watchdog", sim.includes('bbRunArmWatchdog(_bbRunId, "Unified market simulation " + pct + "%")'));
ok("completion clears only the current run's watchdog", html.includes("bbRunClearWatchdog(_bbRunId);"));
ok("old hard 45-second watchdog block is removed", !html.includes("let _runWatchdog = setTimeout") && !html.includes("}, 45e3);"));
ok("watchdog does not touch tracker persistence or prediction calculations", watchdog.includes("setStatusText") && !/pushTrackerStateToServer|computeFTProjection|bbBuildUnifiedFullMarketSimulation/.test(watchdog));
/* the real watch, with a clock of its own */
const cut = (n) => { const i = html.search(new RegExp("(async )?function " + n + "\\(")); for (let e = html.indexOf("}", i); e > 0; e = html.indexOf("}", e + 1)) { const t = html.slice(i, e + 1); try { new Function("return (" + t + ")"); return t; } catch (_e) {} } throw new Error(n); };
const load = (names, env, pre) => new Function(...Object.keys(env), (pre || "") + "\n" + names.map(cut).join("\n") + "\nreturn { " + names.join(", ") + " };")(...Object.values(env));
{ let now = 1e6; const timers = [], said = [], doc = { hidden: false, getElementById: (id) => id === "runBtn" ? btn : table }, btn = { disabled: true }, table = { removeAttribute() {} }, w = { __bbRunSeq: 5, __engineRunInProgress: true };
  const W = load(["bbRunClearWatchdog", "bbRunArmWatchdog"], { window: w, document: doc, Date: { now: () => now }, setTimeout: (f, ms) => timers.push({ f, ms, on: true }), clearTimeout: (n) => { timers[n - 1].on = false; }, showRunError: (_t, x) => said.push(x), engineDebug() {}, setStatusText: (x) => said.push(x), bbRunHideProgress() {} }, "const BB_RUN_STALL_TIMEOUT_MS = " + /const BB_RUN_STALL_TIMEOUT_MS = (\d+)/.exec(html)[1] + ";");
  const fire = (t, ms) => { now += ms; t.f(); };
  ok("only the run of now gets a watch", W.bbRunArmWatchdog(4, "a") === false && W.bbRunArmWatchdog(5, "a") === true && timers.length === 1 && timers[0].ms === 20000);
  ok("progress takes the place of the last watch", W.bbRunArmWatchdog(5, "b") === true && timers[0].on === false && timers[1].on === true);
  doc.hidden = true; fire(timers[1], 20000); ok("a phone that was locked gets its time again", w.__engineRunInProgress === true && timers.length === 3 && !said.length); doc.hidden = false;
  fire(timers[2], 60000); ok("a clock that stood still gets its time again", w.__engineRunInProgress === true && timers.length === 4 && !said.length);
  w.__bbRunSeq = 6; fire(timers[3], 20000); ok("a newer run is not stopped by the old watch", w.__engineRunInProgress === true && !said.length); W.bbRunArmWatchdog(6, "sums");
  fire(timers.at(-1), 20000); ok("a run without progress for 20 seconds is stopped, the button works again and the stage is named", w.__engineRunInProgress === false && w.__bbRunSeq === 7 && btn.disabled === false && said.length === 2 && said.every((x) => x.includes("sums"))); }
console.log("Run progress watchdog tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
