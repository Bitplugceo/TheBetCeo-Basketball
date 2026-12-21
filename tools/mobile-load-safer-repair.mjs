import fs from "node:fs";
const file = "index.html";
let page = fs.readFileSync(file, "utf8");
const marker = "BB-MOBILE-LOAD-SAFER-V1";
if (page.includes(marker)) { console.log("Mobile load repair already applied."); process.exit(0); }
function once(oldText, newText, label) {
  const n = page.split(oldText).length - 1;
  if (n !== 1) throw new Error(label + ": expected exactly one occurrence, found " + n);
  page = page.replace(oldText, newText);
}
function span(start, end, replacement, label) {
  const a = page.indexOf(start), b = a < 0 ? -1 : page.indexOf(end, a + start.length);
  if (a < 0 || b < 0 || page.indexOf(start, a + 1) >= 0) throw new Error(label + ": unique span missing or duplicated");
  page = page.slice(0, a) + replacement + page.slice(b + end.length);
}
once("try {\nsetTimeout(bbWarmSportyList, 1500);\nsetInterval(function() {\nif (!document.hidden) bbWarmSportyList();\n}, 90000);\n} catch (_e) {}", "/* BB-MOBILE-LOAD-SAFER-V1: SportyBet board is warmed lazily when an id-less selected fixture actually needs it. */", "remove periodic full fixture-list fetch");
span("try {\nif (!window.__bbInputRepairAutoTimer) {\nlet bbIRLastCount = -1, bbIRStable = 0;\nwindow.__bbInputRepairAutoTimer = setInterval(() => {", "}, 60000);\n}\n} catch (_autoErr) {}", "try {\nif (!window.__bbInputRepairAutoTimer) {\nlet bbIRLastCount = -1, bbIRStable = 0, bbIRLastRemoteSweepAt = 0;\nwindow.__bbInputRepairAutoTimer = setInterval(() => {\ntry {\nif (document.hidden || typeof window.bbBgOk === \"function\" && !window.bbBgOk()) return;\nconst st = bbIRLoadState();\nconst n = (g_bbAL.batches || []).length;\nconst nowMs = Date.now();\nif (st.phase === \"running\") {\nif (nowMs - Number(st.lastPersistAt || 0) > 3 * 60 * 1000) bbInputRepairRun({ force: true });\nreturn;\n}\n/* BB-MOBILE-LOAD-SAFER-V1: remote twin/settlement checks do not need a one-minute poll. */\nif (nowMs - bbIRLastRemoteSweepAt >= 10 * 60 * 1000) {\nbbIRLastRemoteSweepAt = nowMs;\ntry { bbIRPullTwins(); } catch (_twE) {}\ntry { if (typeof bbSettlePull === \"function\") bbSettlePull(); } catch (_spE) {}\n}\nif ((st.phase === \"DONE\" || st.phase === \"AUDITED\") && Number(st.version) >= BB_INPUT_REPAIR_VERSION) {\nconst doneN = Number(st.batchesAtDone || 0);\n/* Old records without kickoff times cannot be repaired by scanning the same unchanged dataset again. */\nif (n <= doneN + 25) return;\n}\nif (n < 20) return;\nif (n === bbIRLastCount) bbIRStable++; else {\nbbIRStable = 0;\nbbIRLastCount = n;\n}\nif (bbIRStable >= 2) {\nbbIRStable = 0;\nbbInputRepairRun({});\n}\n} catch (_e) {}\n}, 60000);\n}\n} catch (_autoErr) {}", "replace repeating full input-repair loop");
once("if (window.__engineRunInProgress || window.__bbRunQueuedForFetch) return;", "if (window.__engineRunInProgress) return;", "remove queued Run gate");
once("if (window.__bbFetchBusy > 0) {\nif (window.__bbRunQueuedForFetch) return;\nwindow.__bbRunQueuedForFetch = true;\ntry {\nbbRunShowProgress(\"Waiting for stats to finish loading…\", true);\nconst _t0 = Date.now();\nwhile (window.__bbFetchBusy > 0 && Date.now() - _t0 < 12e4) await new Promise(r => setTimeout(r, 250));\nawait new Promise(r => setTimeout(r, 150));\n} finally {\nwindow.__bbRunQueuedForFetch = false;\n}\n}", "if (window.__bbFetchBusy > 0) {\nconst _busyCount = Number(window.__bbFetchBusy) || 0;\nwindow.__bbLastRunAttempt = { at: Date.now(), status: \"not_started_inputs_fetching\", fetchBusy: _busyCount };\nengineDebug(\"Run not started: stats fetch is still active; refusing to wait and then calculate on incomplete inputs\", { fetchBusy: _busyCount });\nsetStatusText(\"Stats are still loading. Run was not started to avoid using incomplete inputs; tap Run when fetching finishes.\", \"err\");\nbbRunHideProgress();\nreturn false;\n}", "make Run fail fast during active stats fetch");
once("async function bbALVaultRestore(force) {\nif (bbALVaultRestoreBusy) return false;\nif (!bbALVaultUser()) return false;\nbbALVaultRestoreBusy = true;", "async function bbALVaultRestore(force) {\nif (bbALVaultRestoreBusy) return false;\nif (!bbALVaultUser()) return false;\nconst _lastRestoreMs = Date.parse(String(g_bbAL.vault && g_bbAL.vault.lastRestoreAt || \"\"));\nif (!force && Number.isFinite(_lastRestoreMs) && Date.now() - _lastRestoreMs < 20 * 60 * 1000) return true;\nbbALVaultRestoreBusy = true;", "add learner-vault cooldown");
once("if (!document.hidden) bbALVaultScheduleRestore(0);\n} catch (_e) {}\n}, 6e5);", "if (!document.hidden) bbALVaultScheduleRestore(0);\n} catch (_e) {}\n}, 30 * 60 * 1000);", "slow background vault restore interval");
once("if (!document.hidden) bbRLPull(false);\n}, 12e4);", "if (!document.hidden) bbRLPull(false);\n}, 10 * 60 * 1000);", "slow remote learner polling");
if (!page.includes("</body>")) throw new Error("HTML body close not found");
page = page.replace("</body>", "\n<!-- " + marker + " -->\n</body>");
fs.writeFileSync(file, page, "utf8");
console.log("Applied mobile data saver, scan-on-new-data repair loop, vault/learner polling throttles and fail-fast Run behavior.");
