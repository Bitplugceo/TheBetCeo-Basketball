/* LOCKED NOTES of the second round: LOCKED #1567 (issue 1089) */
import fs from "node:fs";
const html = fs.readFileSync("index.html", "utf8");
let pass = 0, fail = 0;
function ok(name, condition) { if (condition) pass++; else { fail++; console.error("FAIL:", name); } }
function block(start, end) { const a = html.indexOf(start), b = a < 0 ? -1 : html.indexOf(end, a); return a < 0 ? "" : html.slice(a, b < 0 ? html.length : b); }
const repair = block("window.__bbInputRepairAutoTimer = setInterval", "async function bbALDeleteBatches");
const restore = block("async function bbALVaultRestore(force)", "let bbALVaultRetryTimer");
const restoreTimer = block("function bbALVaultScheduleRestore(delayMs)", "document.addEventListener(\"visibilitychange\"");
const run = block("function bbRunWhenInputsArrive()", "async function bbRunEngineImpl");
ok("no background warming of the fixture board is left", !html.includes("bbWarmSportyList"));
ok("input repair scans only after material dataset growth", repair.includes("n <= doneN + 25") && repair.includes("bbIRStable >= 2") && !repair.includes("_noPending"));
ok("repaired batches and unresolved legacy rows are not rescanned every few minutes", repair.includes('st.phase === "DONE"') && repair.includes("n <= doneN + 25"));
ok("remote twin and settlement pulls are throttled to 10 minutes", repair.includes("10 * 60 * 1000") && repair.includes("bbIRLastRemoteSweepAt"));
ok("hidden app does not run local repair network work", repair.includes("if (document.hidden"));
ok("vault restore has a 20-minute cooldown unless explicitly forced", restore.includes("20 * 60 * 1000") && restore.includes("if (!force"));
ok("background vault restore interval is 30 minutes", restoreTimer.includes("30 * 60 * 1000"));
ok("Run is accepted while stats arrive and starts by itself, without polling", run.includes("queued_until_inputs_arrive") && html.includes("bbRunReleaseQueued();") && !run.includes("while (window.__bbFetchBusy") && !run.includes("Run was not started"));
ok("Run attempt records the exact blocker for diagnostics", run.includes("window.__bbLastRunAttempt") && run.includes("fetchBusy"));
/* the real parts, run with made-up data */
{ let asked = 0; const src = html.slice(html.indexOf("async function bbALVaultRestore(force)")), cut = (() => { for (let e = src.indexOf("}"); e > 0; e = src.indexOf("}", e + 1)) { const t = src.slice(0, e + 1); try { new Function("return (" + t + ")"); return t; } catch (_e) {} } })();
  const go = new Function("ago", "force", "stub", "let bbALVaultRestoreBusy = false; const g_bbAL = { batches: [], vault: { lastRestoreAt: new Date(Date.now() - ago).toISOString() } }, bbALVaultUser = () => true, window = {}, bbALVaultFetch = stub, bbALRender = () => {}, bbALRenderSafe = () => {}, bbALSetNotice = () => {};" + cut + "; return bbALVaultRestore(force);"), stub = async () => { asked++; throw new Error("no"); }, run2 = async (...a) => { asked = 0; await go(...a, stub).catch(() => {}); return asked; };
  ok("the store of the server is left alone for 20 minutes, unless it is asked for by hand", await run2(19 * 6e4, false) === 0 && await run2(21 * 6e4, false) > 0 && await run2(6e4, true) > 0);
  const body = repair.slice(repair.indexOf("() => {"), repair.indexOf("}, 60000);") + 1), tick = (hidden, n, st) => { const did = []; const f = new Function("document", "window", "bbIRLoadState", "g_bbAL", "bbInputRepairRun", "bbIRPullTwins", "bbSettlePull", "BB_INPUT_REPAIR_VERSION", "let bbIRLastRemoteSweepAt = 0, bbIRLastCount = 0, bbIRStable = 0; return (" + body + ");")({ hidden }, {}, () => st, { batches: Array.from({ length: n }, () => ({ capturedAtMs: 5 })) }, () => did.push("search"), () => did.push("pull"), () => did.push("pull"), 1); for (let i = 0; i < 4; i++) f(); return did.join(); };
  const done = { phase: "DONE", version: 1, batchesAtDone: 100, newestAtDone: 9 };
  ok("a hidden page does no work", tick(true, 500, { phase: "" }) === ""); ok("a finished search starts again only after more than 25 new records", tick(false, 125, done) === "pull,pull" && /search/.test(tick(false, 126, done))); }
console.log("Mobile load and Run tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
