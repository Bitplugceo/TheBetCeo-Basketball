import fs from "node:fs";
const html = fs.readFileSync("index.html", "utf8");
let pass = 0, fail = 0;
function ok(name, condition) { if (condition) pass++; else { fail++; console.error("FAIL:", name); } }
function block(start, end) { const a = html.indexOf(start), b = a < 0 ? -1 : html.indexOf(end, a); return a < 0 ? "" : html.slice(a, b < 0 ? html.length : b); }
const warm = block("function bbWarmSportyList()", "/* Warm the stats provider feeds");
const repair = block("window.__bbInputRepairAutoTimer = setInterval", "async function bbALDeleteBatches");
const restore = block("async function bbALVaultRestore(force)", "let bbALVaultRetryTimer");
const restoreTimer = block("function bbALVaultScheduleRestore(delayMs)", "document.addEventListener(\"visibilitychange\"");
const remote = block("function bbRLStart()", "setTimeout(bbRLStart");
const run = block("async function runEngine()", "async function bbRunEngineImpl");
ok("mobile load repair marker exists", html.includes("BB-MOBILE-LOAD-SAFER-V1"));
ok("full fixture board is no longer fetched on a 90-second background timer", warm.includes("bbSportyGetList(bbWorkerBase()") && !warm.includes("setInterval(") && !html.includes("setTimeout(bbWarmSportyList, 1500)"));
ok("input repair scans only after material dataset growth", repair.includes("n <= doneN + 25") && repair.includes("bbIRStable >= 2") && !repair.includes("_noPending"));
ok("repaired batches and unresolved legacy rows are not rescanned every few minutes", repair.includes('st.phase === "DONE"') && repair.includes("n <= doneN + 25"));
ok("remote twin and settlement pulls are throttled to 10 minutes", repair.includes("10 * 60 * 1000") && repair.includes("bbIRLastRemoteSweepAt"));
ok("hidden app does not run local repair network work", repair.includes("if (document.hidden"));
ok("vault restore has a 20-minute cooldown unless explicitly forced", restore.includes("20 * 60 * 1000") && restore.includes("if (!force"));
ok("background vault restore interval is 30 minutes", restoreTimer.includes("30 * 60 * 1000"));
ok("remote learner state poll is 10 minutes, not 2 minutes", remote.includes("10 * 60 * 1000") && !remote.includes("12e4"));
ok("manual Run no longer waits up to 120 seconds for stats", run.includes("not_started_inputs_fetching") && run.includes("return false;") && !run.includes("while (window.__bbFetchBusy") && !run.includes("12e4"));
ok("Run attempt records the exact blocker for diagnostics", run.includes("window.__bbLastRunAttempt") && run.includes("fetchBusy"));
console.log("Mobile load and Run tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
